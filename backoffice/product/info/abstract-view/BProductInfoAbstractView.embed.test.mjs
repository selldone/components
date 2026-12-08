import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileStyleAsync, compileTemplate, parse } from "@vue/compiler-sfc";
import { ArrowRight, Barcode, QrCode } from "@lucide/vue";
import ts from "typescript";

const transpile = (source) => ts.transpileModule(source, {
  compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const helperExports = {};
vm.runInNewContext(transpile(readFileSync(new URL("../../../../../core-js/helper/embed/ProductEmbedHelper.ts", import.meta.url), "utf8")), {
  exports: helperExports, URL,
  window: { location: { origin: "https://dashboard.example" }, URLS: { ProductIframeUrl: (shop, product) => `/iframe/embed/@${shop.name}/product/${product.id}` } },
});
const { descriptor, errors } = parse(readFileSync(new URL("./BProductInfoAbstractView.vue", import.meta.url), "utf8"));
assert.deepEqual(errors, []);
const source = ts.createSourceFile("product-info.ts", descriptor.script.content, ts.ScriptTarget.Latest, true);
const options = source.statements.find(ts.isExportAssignment).expression.getText(source);
// Module-level constants (the file-type palette) run with the component, as in the real module.
const constants = source.statements.filter(ts.isVariableStatement).map((statement) => statement.getText(source)).join(";");
const exports = {};
vm.runInNewContext(transpile(`${constants};export default ${options}`), {
  exports, URL, ProductEmbedHelper: helperExports.ProductEmbedHelper,
  DateMixin: {}, ProductMixin: {}, UChipDiscount: {}, UAvatarFolder: {}, BProductBreadcrumbs: {}, SFilesGroup: {},
  BProductTagsDialog: {}, BNoteDialog: {}, SCountrySelect: {}, BProductVariantsTable: {}, UTimeProgressBar: {}, SWidgetBox: {},
  BProductLocationsSummary: {}, BProductOverviewTitle: {},
  ArrowRight, Barcode, QrCode,
  ProductType: { FILE: { code: "FILE" } }, ProductStatus: {}, MapHelper: {}, defineAsyncComponent: (loader) => loader,
});
const component = exports.default;
function fixture() {
  const state = {
    ...component.data(), shop: { name: "demo" }, product: { id: 31, title: 'Plant "one"' },
    $i18n: { locale: "fa" }, dark: true,
  };
  state.USER = () => ({ preferences: { dark: state.dark } });
  for (const [name, getter] of Object.entries(component.computed)) Object.defineProperty(state, name, { get: () => getter.call(state) });
  return state;
}

test("dashboard preview uses the current locale and appearance without adding them to copied code", () => {
  const state = fixture();
  const preview = new URL(state.iframe_preview_src);
  assert.equal(preview.searchParams.get("lang"), "fa");
  assert.equal(preview.searchParams.get("theme"), "dark");
  assert.ok(state.iframe_code.includes('src="https://dashboard.example/iframe/embed/@demo/product/31"'));
  assert.ok(!state.iframe_code.includes("lang=") && !state.iframe_code.includes("theme="));
  state.$i18n.locale = { value: "en" };
  state.dark = false;
  assert.equal(new URL(state.iframe_preview_src).searchParams.get("lang"), "en");
  assert.equal(new URL(state.iframe_preview_src).searchParams.get("theme"), "light");
});

test("Desktop/Mobile preview width is local and opening the dialog resets only that width", () => {
  const state = fixture();
  const code = state.iframe_code, url = state.iframe_preview_src;
  state.embed_preview = "mobile";
  assert.equal(state.iframe_code, code);
  assert.equal(state.iframe_preview_src, url);
  component.methods.showEmbedCode.call(state);
  assert.equal(state.embed_preview, "desktop");
  assert.equal(state.show_iframe_code, true);
  assert.equal(state.iframe_code, code);
});

test("preview and copied code follow the current product instead of retaining a stale opened snapshot", () => {
  const state = fixture();
  state.product = { id: 44, title: "New & <safe> title" };
  assert.equal(new URL(state.iframe_preview_src).pathname, "/iframe/embed/@demo/product/44");
  assert.ok(state.iframe_code.includes('/product/44"'));
  assert.ok(state.iframe_code.includes('title="New &amp; &lt;safe&gt; title"'));
});

test("the product overview template and scoped styles compile", async () => {
  const { errors } = compileTemplate({
    source: descriptor.template.content,
    filename: "BProductInfoAbstractView.vue",
    id: "product-info",
    scoped: true,
    transformAssetUrls: { includeAbsolute: true },
  });
  assert.deepEqual(errors, []);
  const style = descriptor.styles[0];
  const result = await compileStyleAsync({
    source: style.content,
    filename: "BProductInfoAbstractView.vue",
    id: "product-info",
    scoped: style.scoped,
    preprocessLang: style.lang,
  });
  assert.deepEqual(result.errors, []);
});

test("the files overview totals completed files, splits size by type and lists the largest files", () => {
  const state = fixture();
  state.product = {
    type: "FILE",
    files: [
      { id: 1, name: "lesson.PNG", size: 1024, downloads: 2 },
      { id: 2, name: "practice.png", size: 2048, sample: true },
      { id: 3, name: "README", size: 0 },
      { id: 4, name: "pending.pdf", size: 4096, uploading: true },
    ],
  };
  assert.equal(state.showDownloadPricing, true);
  const files = JSON.parse(JSON.stringify(state.downloadFiles));
  assert.deepEqual([files.count, files.bytes, files.bySize, files.downloads, files.samples, files.more], [3, 3072, true, 2, 1, 0]);
  assert.deepEqual(files.parts.map(({ key, count, bytes, share, color }) => [key, count, bytes, share, color]), [
    ["PNG", 2, 3072, 1, "#257de0"],
    ["", 1, 0, 0, "#f47230"],
  ]);
  assert.deepEqual(files.largest.map((file) => file.name), ["practice.png", "lesson.PNG", "README"]);

  // An unknown size switches the split to file counts.
  state.product.files = [{ name: "guide.pdf", size: null }, { name: "notes.pdf", size: 10 }, { name: "cover.jpg", size: 5 }];
  assert.deepEqual([state.downloadFiles.bytes, state.downloadFiles.bySize], [null, false]);
  assert.deepEqual(JSON.parse(JSON.stringify(state.downloadFiles.parts.map((part) => [part.key, part.value, part.share]))), [["PDF", 2, 2 / 3], ["JPG", 1, 1 / 3]]);

  // Four hues in fixed order; one leftover type keeps its name in the neutral color, more fold into "Other".
  const types = (list) => list.map((extension, index) => ({ id: index, name: `f.${extension}`, size: 100 - index }));
  state.product.files = types(["a", "b", "c", "d", "e"]);
  assert.deepEqual(JSON.parse(JSON.stringify(state.downloadFiles.parts.map((part) => [part.key, part.color]).slice(3))), [["D", "#f2a600"], ["E", "#8f8f8f"]]);
  state.product.files = types(["a", "b", "c", "d", "e", "f", "g"]);
  const other = state.downloadFiles.parts.at(-1);
  assert.deepEqual([state.downloadFiles.parts.length, other.key, other.extension, other.count, other.bytes], [5, "other", null, 3, 96 + 95 + 94]);
  assert.equal(state.downloadFiles.largest.length, 5);
  assert.equal(state.downloadFiles.more, 2);

  state.product.files = [];
  assert.equal(state.downloadFiles.count, 0);
  state.product.files = null;
  assert.equal(state.downloadFiles, null);

  state.product.product_variants = [{ id: 1 }];
  assert.equal(state.showDownloadPricing, false);
  state.product = { type: "PHYSICAL" };
  assert.equal(state.showDownloadPricing, false);
});

test("the summary names an active or upcoming product discount and hides an ended one", () => {
  const state = fixture();
  const day = 24 * 60 * 60 * 1000;
  state.product = { price: "67000", commission: "0", discount: "1500" };
  assert.deepEqual(JSON.parse(JSON.stringify(state.discount)), { rate: 1500 / 67000, upcoming: false, date: null });
  state.product.dis_end = new Date(Date.now() + day).toISOString();
  assert.equal(state.discount.date, state.product.dis_end);
  state.product.dis_start = new Date(Date.now() + day / 2).toISOString();
  assert.deepEqual([state.discount.upcoming, state.discount.date], [true, state.product.dis_start]);
  state.product.dis_end = new Date(Date.now() - day).toISOString();
  assert.equal(state.discount, null);
  state.product = { price: 100, discount: 10, product_variants: [{ id: 1 }] };
  assert.equal(state.discount, null);
  state.product = { price: 100, discount: 0 };
  assert.equal(state.discount, null);

  const template = descriptor.template.content;
  assert.match(template, /<u-price v-if="!product\.product_variants\?\.length" :amount="priceProductByCurrency\(shop, product, null, product\.currency, null, product\.valuation\)"/);
  assert.doesNotMatch(template, /global\.commons\.customer_price'\) \}\}<\/h3>/);
});
