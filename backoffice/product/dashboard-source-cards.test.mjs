import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parse, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import ts from "typescript";

// Source cards of the product Overview: vendor, dropshipping and Connect, plus the summary's source rows.
const root = new URL("../../", import.meta.url);
const files = {
  vendor: "backoffice/product/vendor/abstract-view/BProductVendorAbstractView.vue",
  vendorItem: "backoffice/product/vendor/abstract-view/item/BProductVendorAbstractViewItem.vue",
  dropshipping: "backoffice/product/dropshipping/abstract-view/BProductDropshippingAbstractView.vue",
  connect: "backoffice/product/connect/abstract-view/BProductConnectAbstractView.vue",
  info: "backoffice/product/info/abstract-view/BProductInfoAbstractView.vue",
};
const descriptor = (file) => parse(readFileSync(new URL(file, root), "utf8")).descriptor;
const plain = (value) => JSON.parse(JSON.stringify(value));

// Evaluates only the `export default` object; imports become the supplied stand-ins. `prelude` runs first in the same realm.
function component(file, supplied = {}, prelude = "") {
  const source = descriptor(file).script.content;
  const syntax = ts.createSourceFile(file + ".ts", source, ts.ScriptTarget.Latest, true);
  const globals = { console, ...supplied };
  for (const statement of syntax.statements.filter(ts.isImportDeclaration)) {
    const clause = statement.importClause;
    if (clause?.name) globals[clause.name.text] ??= {};
    for (const binding of clause?.namedBindings?.elements || []) globals[binding.name.text] ??= {};
  }
  const expression = syntax.statements.find(ts.isExportAssignment).expression.getText(syntax);
  const exports = {};
  const compiled = ts.transpileModule("export default " + expression, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  vm.runInNewContext(prelude + compiled.outputText, { exports, ...globals, defineComponent: (options) => options });
  return exports.default;
}
function fixture(options, props = {}) {
  const state = { $t: (key) => key, $route: { params: {}, matched: [] }, ...options.data?.call({}), ...props };
  for (const [name, method] of Object.entries(options.methods || {})) state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(options.computed || {})) Object.defineProperty(state, name, { get: () => getter.call(state) });
  return state;
}

test("source card templates, styles and scripts compile", () => {
  for (const file of Object.values(files)) {
    const sfc = descriptor(file);
    assert.deepEqual(compileTemplate({ source: sfc.template.content, filename: file, id: "source" }).errors, [], file);
    for (const style of sfc.styles)
      assert.deepEqual(compileStyle({ source: style.content, filename: file, id: "source", scoped: style.scoped, preprocessLang: style.lang }).errors, [], file);
  }
});

test("a vendor row states its review status, keeps a disabled vendor neutral and lists only known contact facts", () => {
  const options = component(files.vendorItem);
  const row = (vendor) => fixture(options, { vendor, getLocalDateString: (value) => `date:${value}` });

  assert.deepEqual(plain(row({ id: 1, name: "lex", status: "ACCEPTED" }).statusInfo), { dot: "sd-modern-status__dot--success", label: "b_product_dashboard.identity.vendor_accepted" });
  assert.equal(row({ id: 1, status: "PENDING" }).statusInfo.dot, "sd-modern-status__dot--warning");
  assert.equal(row({ id: 1, status: "ACCEPTED", enable: false }).statusInfo.label, "b_product_dashboard.identity.status_disabled");
  assert.equal(row({ id: 1, status: "UNKNOWN" }).statusInfo, null);
  assert.equal(row({ id: 1, name: " lex" }).initial, "L");

  const facts = row({ id: 1, address: "Main st", tel: "+1 555", payment_at: "2026-12-01" }).facts;
  assert.deepEqual(plain(facts).map((fact) => [fact.key, fact.value]), [["address", "Main st"], ["tel", "+1 555"], ["payout", "date:2026-12-01"]]);

  // The header link to vendor management is hidden inside the vendor panel.
  const card = component(files.vendor);
  assert.ok(fixture(card, { $route: { params: { vendor_id: 4 }, matched: [{ meta: { vendor: true } }] } }).IS_VENDOR_PANEL);
  assert.match(descriptor(files.vendor).template.content, /v-if="!IS_VENDOR_PANEL" :to="\{ name: 'BPageMarketplaceVendors' \}"/);
});

test("parent variants show wholesale cost without the reseller commission, this store's price and profit", () => {
  // The app's String helper drops the `(asset)` part of a variant value.
  const prelude = String.raw`String.prototype.removeVariantAsset = function () { return this.replace(/\(.*\)/, ""); };`;
  const options = component(files.dropshipping, { GetNameOfColor: (color) => `color ${color}` }, prelude + "\n");
  // Price stand-in: the variant's own price, else the product price.
  const priceProductByCurrency = (shop, product, variant) => (variant ? variant.price : product.price);
  const parent = {
    title: "Planter", price: 30, commission: 2, currency: "USD", quantity: 9, status: "Open", shop: { id: 7 }, shipping: { DE: 4, FR: 6 },
    product_variants: [
      { id: 11, price: 10, quantity: 5, color: "#000", style: "Cobra", weight: "100gr" },
      { id: 12, price: 20, quantity: 0, style: "(asset.png)", weight: "200gr" },
      { id: 13, price: 15, quantity: 3, color: "#fff" },
    ],
  };
  const product = { currency: "USD", price: 40, parent, product_variants: [{ id: 91, parent_id: 11, price: 14 }, { id: 92, parent_id: 12, price: 25 }] };
  const card = fixture(options, { product, shop: { id: 3 }, selected_shipping_country: "FR", priceProductByCurrency });

  assert.deepEqual(plain(card.parentRows).map(({ label, wholesale, price, profit, stock }) => [label, wholesale, price, profit, stock]), [
    ["Cobra · 100gr", 8, 14, 6, 5],
    ["200gr", 18, 25, 7, 0],
    ["color #fff", 13, null, null, 3],
  ]);
  assert.equal(card.shippingCost, 6);

  const single = fixture(options, { product: { ...product, parent: { ...parent, product_variants: [] } }, shop: { id: 3 }, priceProductByCurrency });
  assert.deepEqual(plain(single.parentRows), [{ key: "product", label: "Planter", wholesale: 28, price: 40, profit: 12, stock: 9 }]);

  const state = (values) => fixture(options, { product: { ...product, parent: { ...parent, ...values } } }).parentState.label;
  assert.equal(state({ deleted_at: "2026-12-01", status: "Close" }), "b_product_dashboard.identity.parent_deleted");
  assert.equal(state({ status: "Close" }), "b_product_dashboard.identity.parent_closed");
  assert.equal(state({ status: "Open" }), "b_product_dashboard.identity.parent_open");
  assert.equal(state({ status: "Pending" }), "b_product_dashboard.identity.parent_pending");
});

test("the Connect card is one row whose sync note and Re-sync action follow the provider's read access", () => {
  const template = descriptor(files.connect).template.content;
  const modern = template.slice(0, template.indexOf("<s-widget-box"));
  assert.match(modern, /connect\.read_products \? 'b_product_dashboard\.identity\.connect_note' : 'b_product_dashboard\.identity\.connect_note_static', \{ name: connect\.name \}/);
  assert.match(modern, /<v-btn v-if="connect\.read_products"[^>]*@click="resync"/);
  assert.doesNotMatch(modern, /<header|u-avatar-folder/);
  assert.match(modern, /:is="IS_VENDOR_PANEL \? 'span' : 'router-link'"/);
});

test("summary chips count form fields only for field lists, and the reselling row follows the wholesaler data", () => {
  const options = component(files.info, { defineAsyncComponent: () => ({}) });
  const info = (product) => fixture(options, { product });
  assert.deepEqual(plain(info({ inputs: [{}, {}, {}], outputs: { type: "booking" } }).formFields), { inputs: 3, outputs: 0 });
  assert.deepEqual(plain(info({ inputs: null, outputs: [{}] }).formFields), { inputs: 0, outputs: 1 });
  assert.deepEqual(plain(info({ shipping: { DE: 1, FR: 2 } }).shippingArea), ["DE", "FR"]);
  assert.deepEqual(plain(info({ shipping: null }).shippingArea), []);

  const template = descriptor(files.info).template.content;
  assert.match(template, /\$t\('b_product_dashboard\.overview\.resold_by', product\.reselling_shops \|\| 0\)/);
  assert.match(template, /\$t\('b_product_dashboard\.overview\.resold_units', product\.reselling_count \|\| 0\)/);
  assert.match(template, /'Vendor_ProductDropShippingPage' : 'BPageProductDropshipping'/);
  // The copy hint must not stretch the SKU/MPN chip: its underline padding is removed for the code.
  assert.match(descriptor(files.info).styles.map((style) => style.content).join("\n"), /&__code\.animate-underline \{\s*padding-bottom: 0;/);
});
