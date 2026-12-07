import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";
import ts from "typescript";

function source(name) {
  const filename = new URL(name, import.meta.url).pathname;
  const { descriptor, errors } = parse(readFileSync(new URL(name, import.meta.url), "utf8"), { filename });
  assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id: name });
  assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename, id: name, compilerOptions: { bindingMetadata: script.bindings } }).errors, []);
  return ts.transpileModule(script.content, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
}

const flowExports = {};
vm.runInNewContext(source("BProductFlow.vue"), {
  exports: flowExports,
  require: name => name.endsWith(".svg") ? name : {
    default: {},
    ProductType: { FILE: { code: "FILE" } },
    ProductStatus: {},
    BusinessModel: {},
    SubscriptionMode: {},
    LoginModes: [],
  },
});
const flowSteps = flowExports.default.computed.flowSteps;
function steps(overrides = {}) {
  return flowSteps.call({
    $product: { type: "PHYSICAL", icon: "product.png" },
    $t: key => key, getShopImagePath: value => `/images/${value}`,
    getProductTypeImage: value => `/types/${value}.svg`,
    isMarketplace: false, has_valuation: false, isService: false, isSubscription: false,
    ribbon_link_type: null, connect: null, ...overrides,
  });
}
const ids = values => Array.from(values, step => step.id);
assert.deepEqual(ids(steps()), ["purchase", "cart", "pricing", "incentives", "tax", "checkout", "payment", "fulfillment"]);
assert.deepEqual(ids(steps({ isService: true })).slice(-3), ["confirmation", "payment", "fulfillment"]);
assert.deepEqual(ids(steps({ isMarketplace: true, has_valuation: true })).slice(0, 5), ["purchase", "cart", "vendor", "pricing", "valuation"]);
const linked = steps({ isSubscription: true, ribbon_link_type: { image: "physical.svg" }, connect: { name: "Channel", icon: "channel.png" } });
assert.deepEqual(ids(linked).slice(-3), ["recurring", "linked", "connect"]);
assert.equal(linked.at(-1).backward, true);
assert.equal(linked.at(-1).title, "Channel");
assert.equal(linked.at(-2).image, "physical.svg");
assert.equal(steps({ $product: { type: "FILE" } })[1].image, undefined);

// Product-specific settings show on their step: its own sales locations, then per-order limits.
const t = (key, values) => values ? `${key} ${JSON.stringify(values)}` : key;
const located = steps({ $t: t, getCountryName: iso => `name:${iso}`, $product: { type: "PHYSICAL", locations: { DE: ["10115", "10117"], FR: [] }, limit_min: "2", limit_max: 0 } });
assert.deepEqual(ids(located).slice(0, 3), ["purchase", "locations", "cart"]);
assert.deepEqual([...located[1].flags], ["DE", "FR"]);
assert.equal(located[1].note, undefined);
assert.match(located[1].help, /^b_product_dashboard\.flow\.help\.locations b_product_dashboard\.flow\.locations_allowed /);
assert.match(located[1].help, /name:DE\\",\\"count\\":2}, .*name:FR\\",\\"count\\":0}/);
assert.equal(located[2].note, 'b_product_dashboard.flow.limit_min {"count":2}');
assert.equal(located[2].help, 'b_product_dashboard.flow.help.cart b_product_dashboard.flow.limit_help_min {"min":2}');
const unlocated = steps({ $t: t, $product: { type: "PHYSICAL", locations: {}, limit_min: 2, limit_max: 10 } });
assert.equal(unlocated[1].note, "b_product_inventory.locations.scope.product_none");
assert.equal(unlocated[2].note, 'b_product_dashboard.flow.limit_min {"count":2} · b_product_dashboard.flow.limit_max {"count":10}');
assert.match(unlocated[2].help, /limit_help_range \{"min":2,"max":10\}$/);
assert.match(steps({ $t: t, $product: { type: "PHYSICAL", limit_max: 5 } })[1].help, /limit_help_max \{"max":5\}$/);
assert.ok(steps().every(step => step.help === `b_product_dashboard.flow.help.${step.id}`));

function options(name) {
  const exports = {};
  vm.runInNewContext(source(name), { exports, require: () => ({ defineComponent: value => value, ProductType: {} }) });
  return exports.default;
}
const taxRow = options("row/tax/BProductFlowRowTax.vue").computed;
const tax = taxRow.taxEnabled;
assert.equal(taxRow.current_tax_profile.call({ $product: { tax_id: 7 }, tax_profiles: undefined }), undefined);
assert.equal(tax.call({ isSubscription: false, current_tax_profile: { enable: false }, $shop: { tax: { enable: true } } }), false);
assert.equal(tax.call({ isSubscription: false, current_tax_profile: null, $shop: { tax: { enable: true } } }), true);
assert.equal(tax.call({ isSubscription: false, current_tax_profile: null, $shop: {} }), undefined);
assert.equal(tax.call({ isSubscription: true, current_tax_profile: null, $shop: { tax: { enable: true } } }), undefined);
const location = options("errors/location/BProductFlowErrorsLocation.vue").computed.subtitle;
assert.equal(location.call({ no_location_error: false, invalid_location_error: true, $t: key => key }), "product_flow.location_errors.invalid_location_error_subtitle");
assert.equal(location.call({ no_location_error: true, invalid_location_error: false, $t: key => key }), "product_flow.location_errors.no_location_error_subtitle");

// The modern diagram is the shared SArticleFlow: one linear block, compact, never stored in an article.
const flowBlock = flowExports.default.computed.flowBlock;
const located2 = steps({ $t: t, getCountryName: iso => iso, $product: { type: "PHYSICAL", locations: { CA: [], DK: [], US: [], AR: [], AM: [] }, limit_min: 10 } });
const block = flowBlock.call({ flowSteps: located2, flowDetails: {}, $t: key => key });
assert.equal(block.type, "flow");
assert.equal(block.animated, true);
assert.deepEqual(Array.from(block.nodes, node => node.id), ["purchase", "locations", "cart", "pricing", "incentives", "tax", "checkout", "payment", "fulfillment"]);
assert.equal(block.nodes[1].caption, 'b_product_dashboard.flow.locations_more {"count":2}');
assert.equal(block.nodes[2].caption, 'b_product_dashboard.flow.limit_min {"count":10}');
assert.equal(block.nodes[3].caption, "");
assert.ok(block.nodes.every(node => node.description && node.outcome === null));
assert.equal(JSON.stringify(block.edges), JSON.stringify(located2.slice(1).map((step, index) => ({ from: located2[index].id, to: step.id, label: "" }))));
const connected = steps({ $t: t, connect: { name: "Channel", icon: "channel.png" } });
assert.equal(connected.at(-1).note, "b_product_dashboard.flow.two_way");

const overview = flowExports.default.computed;
const label = key => `b_product_dashboard.flow.overview.${key}`;
function details(product = {}, shop = {}, flags = {}) {
  const context = {
    $i18n: { locale: "en" },
    $n: (number, options) => new Intl.NumberFormat("en", options).format(number),
    $t: t,
    $product: { type: "PHYSICAL", ...product },
    $shop: shop,
    flowStepById: {},
    isPhysical: true,
    getProductTypeName: () => "Physical",
    readShopAccess: () => true,
    ...flags,
  };
  return overview.flowDetails.call(context);
}
const dedicated = details({ tax_id: 7, quantity: 0 }, {
  countries: ["DE", "FR"],
  tax: { enable: false },
  tax_profiles: [{ id: 7, name: "Test profile", enable: true, fix: true, fix_vat: 0 }],
});
assert.equal(dedicated.purchase.summary, t(label("countries_count"), { count: 2 }));
assert.equal(dedicated.cart.summary, "global.commons.out_of_stock");
assert.equal(dedicated.tax.summary, "0%");
assert.equal(dedicated.tax.facts[0].value, "Test profile");
assert.equal(dedicated.tax.links[1].to.hash, "#profile-7");
assert.equal(details({}, { tax: { enable: false } }).tax.summary, label("tax_disabled"));
assert.equal(details({}, { tax: { enable: true, fix: false } }).tax.summary, label("location_based"));
assert.equal(details().tax.summary, undefined);
assert.equal(details().cart.summary, label("stock_unavailable"));
assert.equal(details({ tax_id: 7 }, { tax: { enable: true, fix: true, fix_vat: 12 } }).tax.summary, label("product_override"));
assert.equal(details({ type: "FILE", files: [] }, {}, { isPhysical: false }).fulfillment.links[0].to.name, "BPageProductInventory");

const vendorDetails = details({}, {}, { IS_VENDOR_PANEL: true });
const visibleLinks = (panel, options = {}) => overview.activeStep.call({
  selectedStep: panel,
  flowStepById: { [panel]: { id: panel } },
  flowDetails: options.IS_VENDOR_PANEL ? vendorDetails : dedicated,
  $router: { hasRoute: () => true },
  readShopAccess: () => false,
  ...options,
}).links;
assert.equal(visibleLinks("tax").length, 0);
assert.equal(visibleLinks("tax", { readShopAccess: () => true }).length, 2);
assert.equal(visibleLinks("fulfillment", {
  IS_VENDOR_PANEL: true, $vendor: {}, readVendorAccess: () => false,
}).length, 0);
assert.equal(visibleLinks("fulfillment", {
  IS_VENDOR_PANEL: true, $vendor: {}, readVendorAccess: (_, region) => region === "ORDERS",
})[0].to.name, "Vendor_ProductOrdersPage");

console.log("Product flow: native branches, live summaries, and permission-scoped settings links passed.");

// Ready to sell counts each red row once as a blocker; a missing image is the only warning.
// A single assigned vendor satisfies the marketplace check.
const readiness = flowExports.default.computed.readiness;
const status = (product, extra = {}) => readiness.call({
  $product: { type: "PHYSICAL", quantity: 3, icon: "a.png", price: 10, ...product },
  isSubscription: false, isMarketplace: false, IS_VENDOR_PANEL: false, ...extra,
});
const issues = (product, extra) => status(product, extra).blockers;
assert.equal(JSON.stringify(status({})), JSON.stringify({ blockers: 0, warnings: 0 }));
assert.equal(JSON.stringify(status({ quantity: 0, icon: null, price: 0 })), JSON.stringify({ blockers: 2, warnings: 1 }));
assert.equal(issues({ type: "FILE", quantity: 0, files: [] }), 1);
assert.equal(issues({ type: "FILE", quantity: 0, files: [{ id: 1 }] }), 0);
assert.equal(issues({ locations: { DE: [] } }), 1);
assert.equal(issues({ locations: {}, location_rules: [] }), 1);
assert.equal(issues({ locations: {}, location_rules: [{ id: 1 }] }), 0);
assert.equal(issues({}, { isSubscription: true }), 1);
assert.equal(issues({}, { isMarketplace: true }), 1);
assert.equal(issues({ vendor: { id: 2 } }, { isMarketplace: true }), 0);
assert.equal(issues({}, { isMarketplace: true, IS_VENDOR_PANEL: true }), 0);

const readyLabel = (value) => flowExports.default.computed.readinessLabel.call({
  readiness: value,
  $t: (key, count) => `${key.split(".").at(-1)}${count === undefined ? "" : `:${count}`}`,
});
assert.equal(readyLabel({ blockers: 0, warnings: 0 }), "ready_ok");
assert.equal(readyLabel({ blockers: 3, warnings: 1 }), "ready_blockers:3 · ready_warnings:1");
assert.equal(readyLabel({ blockers: 0, warnings: 1 }), "ready_warnings:1");

// Diagram tiles: a short plan count, two-line labels and captions, and a readable rail that scrolls past nine steps.
const flowFile = readFileSync(new URL("BProductFlow.vue", import.meta.url), "utf8");
assert.match(flowFile, /\$t\("b_product_dashboard\.flow\.overview\.plans_count", plans\.length\)/);
assert.doesNotMatch(flowFile, /product_flow\.pricing\.subscription_pricing_msg/);
assert.match(flowFile, /\.api-doc-content__tile-head strong\) \{[^}]*-webkit-line-clamp: 2;[^}]*overflow-wrap: normal;/);
assert.match(flowFile, /\.b-product-flow__node-summary \{[^}]*-webkit-line-clamp: 2;/);
assert.match(flowFile, /min-inline-size: calc\(var\(--product-flow-columns\) \* 106px - 14px\);/);
