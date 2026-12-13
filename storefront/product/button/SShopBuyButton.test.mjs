import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const filename = "SShopBuyButton.vue";
const { descriptor, errors } = parse(readFileSync(new URL(filename, import.meta.url), "utf8"));
assert.deepEqual(errors, []);
assert.deepEqual(compileTemplate({ filename, id: "buy", source: descriptor.template.content }).errors, []);
const compiled = ts.transpileModule(descriptor.script.content, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const ProductType = Object.fromEntries(["PHYSICAL", "SERVICE", "FILE", "SUBSCRIPTION"].map(code => [code, { code }]));
const context = vm.createContext({ window: {} });
function load(file, dependencies = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInContext("(function(exports, require) {" + outputText + "})", context)(exports, () => dependencies);
  return exports;
}
load("../../../../core-js/prototypes/ArrayPrototypes.ts");
const { ExtraPricingHelper } = load("../../../../core-js/helper/shop/ExtraPricingHelper.ts");
const { PriceHelper } = load("../../../../core-js/helper/price/PriceHelper.ts", {
  Currency: { USD: { floats: 2 } },
  DateConverter: { inBetweenDates: () => true, convertToLocalTime: value => value },
});
const productMixin = load("../../../mixin/product/ProductMixin.ts", { PriceHelper });
const exports = {};
vm.runInContext("(function(exports, require) {" + compiled + "})", context)(exports, name =>
  name.includes("/ProductMixin") ? productMixin :
    { ProductType, ExtraPricingHelper, BusinessModel: { MARKETPLACE: { code: "MARKETPLACE" } }, debounce: fn => fn });
const component = exports.default;

function fixture(mode, measurement, sizes, line = null) {
  const calls = [];
  const state = {
    ...component.data(), sizes, USER: () => true, getShop: () => ({}), find_existed_in_basket: line,
    $productEmbedCurrency: { code: "USD" },
    product: { type: "PHYSICAL", quantity: 10, price_input: mode, extra: { measurement } },
    AddToBasket: (...args) => calls.push(args), preferences: { note: "matte" }, $t: key => key,
  };
  for (const mixin of [...component.mixins, component]) {
    for (const [name, method] of Object.entries(mixin?.methods ?? {})) state[name] = method.bind(state);
  }
  for (const [key, get] of Object.entries(component.computed)) {
    if (!(key in state)) Object.defineProperty(state, key, { get: get.bind(state) });
  }
  return { state, calls };
}

test("estimated total follows measured size, minimum, variant, discount, quantity tier and vendor", () => {
  const { state } = fixture("area", { unit: "mm", minimum: 1 }, { dim_1: 1000, dim_2: 2000 });
  assert.equal(state.measuredTotal, null);
  Object.assign(state.product, { currency: "USD", price: 25 });
  assert.equal(state.measuredTotal, 50);
  state.sizes.dim_2 = 250;
  assert.equal(state.measuredTotal, 25);
  state.currentVariant = { id: 8, pricing: true, price: 32, discount: 2, currency: "USD", quantity: 10 };
  assert.equal(state.measuredTotal, 30);
  state.product.extra_pricings = vm.runInContext("[{ variant_id: 8, min: 2, price: 23 }]", context);
  state.sizes.dim_2 = 2000;
  assert.equal(state.measuredTotal, 46);
  state.vendorProduct = { id: 9, price: 21, currency: "USD", quantity: 5 };
  assert.equal(state.measuredTotal, 42);
  state.sizes.dim_2 = 0;
  assert.equal(state.measuredTotal, null);
});

test("first add sends metric quantity with raw cut dimensions and original preferences", () => {
  const { state, calls } = fixture("area", { unit: "mm" }, { dim_1: 1000, dim_2: 2000 });
  state.physicalBuyAction(1);
  assert.equal(calls[0][3], 2);
  assert.deepEqual({ ...calls[0][6] }, { note: "matte", dim_unit: "mm", dim_1: 1000, dim_2: 2000 });
  assert.deepEqual(state.preferences, { note: "matte" });
});

test("bounds, blank inputs, insufficient stock and minimum billing work before buying", () => {
  const { state, calls } = fixture("area", { unit: "mm", max_width: 5000, min_length: 300, minimum: 1 }, {});
  for (const [dim_1, dim_2] of [[500, ""], [5001, 300], [500, 299], [5000, 3000], [-1, 400]]) {
    state.sizes = { dim_1, dim_2 };
    state.physicalBuyAction();
  }
  assert.equal(calls.length, 0);
  state.sizes = { dim_1: 500, dim_2: 300 };
  assert.equal(state.measuredCount, 1);
  state.product.limit_min = 2;
  assert.equal(state.measuredCount, 2);
});

test("volume, equal-area edits, legacy dimensions and custom prices remain distinct", () => {
  const volume = fixture("volume", { unit: "cm" }, { dim_1: 30, dim_2: 50, dim_3: 200 });
  assert.equal(volume.state.measuredCount, 0.3);
  const area = fixture("area", { unit: "m" }, { dim_1: 1, dim_2: 2 },
    { count: 2, preferences: { dim_unit: "m", dim_1: 2, dim_2: 1 } });
  assert.equal(area.state.sizeChanged, true);
  area.state.sizes = { dim_1: 2, dim_2: 1 };
  assert.equal(area.state.sizeChanged, false);
  for (const mode of ["custom", "default"]) assert.equal(fixture(mode, { unit: "m" }, {}).state.measurement, null);
  const legacy = fixture("area", undefined, {});
  legacy.state.dim_1 = 2;
  legacy.state.dim_2 = 3;
  legacy.state.buyAddAction();
  assert.equal(legacy.calls[0][3], 6);
});
