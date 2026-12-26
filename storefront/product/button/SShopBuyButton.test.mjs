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
const { NumberHelper } = load("../../../../core-js/helper/number/NumberHelper.ts");
const { ShopOptionsHelper } = load("../../../../core-js/helper/shop/ShopOptionsHelper.ts");
const { PriceHelper } = load("../../../../core-js/helper/price/PriceHelper.ts", {
  Currency: { USD: { floats: 2 } },
  DateConverter: { inBetweenDates: () => true, convertToLocalTime: value => value },
});
const productMixin = load("../../../mixin/product/ProductMixin.ts", { PriceHelper });
const loginEvents = [];
const authMixin = load("../../../mixin/auth/AuthMixin.ts", {
  EventBus: { $emit: (...event) => loginEvents.push(event) },
});
const exports = {};
vm.runInContext("(function(exports, require) {" + compiled + "})", context)(exports, name =>
  name.includes("/ProductMixin") ? productMixin :
  name.includes("/AuthMixin") ? authMixin :
    { ProductType, ExtraPricingHelper, NumberHelper, ShopOptionsHelper, BusinessModel: { MARKETPLACE: { code: "MARKETPLACE" } }, debounce: fn => fn, delay: () => {} });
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

test("correcting a cut enables the sale without changing the requested size or keeping cleared values", () => {
  const { state, calls } = fixture("area", {
    unit: "mm", min_width: 300, max_width: 5000, min_length: 300, max_length: 5000, minimum: 1,
  }, { dim_1: "20", dim_2: "20" });
  state.vendorProduct = { id: 8, price: 25, currency: "USD", quantity: 100 };
  assert.ok(state.dimensionFields.every(field => field.error === "buy_button.min_dimension"));
  state.physicalBuyAction();
  state.sizes.dim_1 = "5001";
  assert.equal(state.dimensionFields[0].error, "buy_button.max_dimension");
  state.sizes = { dim_1: "۳۰۰", dim_2: "٣٠٠" };
  assert.equal(state.measuredTotal, 25);
  state.sizes = { dim_1: "1000", dim_2: "2000" };
  assert.equal(state.measuredTotal, 50);
  for (const invalid of ["", null, " ", "2e3", "1000mm", "1,000", "0x400"]) {
    state.sizes.dim_1 = invalid;
    state.physicalBuyAction();
    assert.equal(state.measuredTotal, null);
  }
  assert.equal(calls.length, 0);
  state.sizes.dim_1 = "۱۰۰۰";
  state.physicalBuyAction();
  assert.equal(calls[0][3], 2);
  assert.equal(calls[0][6].dim_1, 1000);
  assert.equal(calls[0][6].dim_2, 2000);
});

test("a valid first click requests login only when the shop requires it", () => {
  const { state, calls } = fixture("area", { unit: "mm", min_width: 300 }, { dim_1: 20, dim_2: 2000 });
  state.USER = () => null;
  state.physicalBuyAction();
  assert.equal(loginEvents.length, 0);
  state.sizes.dim_1 = 1000;
  state.physicalBuyAction();
  assert.deepEqual(loginEvents, [["need-login", true]]);
  assert.equal(calls.length, 0);
  state.getShop = () => ({ options: [{ code: "checkout", value: { mode: "on-checkout" } }] });
  state.physicalBuyAction();
  assert.equal(calls[0][3], 2);
  assert.equal(loginEvents.length, 1);
});

test("volume requires three dimensions and accepts fractional lengths", () => {
  const { state, calls } = fixture("volume", { unit: "m" }, { dim_1: "۱٫۵", dim_2: "2" });
  state.physicalBuyAction();
  assert.equal(calls.length, 0);
  state.sizes.dim_3 = ".5";
  state.physicalBuyAction();
  assert.equal(calls[0][3], 1.5);
  assert.equal(calls[0][6].dim_3, 0.5);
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

test("the product quantity stepper updates an existing service without resubmitting its answers", () => {
  const { state, calls } = fixture("default", undefined, {}, { id: 7, count: 1 });
  state.product.type = "SERVICE";
  state.prepareServiceInputs = () => assert.fail("quantity is not a new order");
  state.product.outputs = { capacity: { hourly: 2 } };
  state.preferences = { appointment: { date: "2026-11-02", hour: 13 } };
  assert.equal(state.awaitingSlotCapacity, true);
  state.changeServiceCount(2);
  assert.equal(calls.length, 0);
  state.serviceCapacityLimit = 2;
  assert.equal(state.awaitingSlotCapacity, false);
  state.lock = true;
  state.changeServiceCount(2);
  assert.equal(calls.length, 0);
  state.lock = false;
  state.changeServiceCount(2);
  assert.equal(calls[0][3], 2);
  state.changeServiceCount(3);
  assert.equal(calls.length, 1);
});

test("quick buy waits for the explicit service answers before opening the cart", async () => {
  const { state, calls } = fixture("default");
  state.product.type = "SERVICE";
  state.quickBuyMode = true;
  const events = [];
  state.OpenCartSideMenu = (show, type) => events.push([show, type]);
  const basket = { type: "SERVICE", id: 7 };
  let settle;
  state.prepareServiceInputs = () => (result) => {
    events.push(result);
    return new Promise((resolve) => { settle = resolve; });
  };
  state.physicalBuyAction(1, true);
  const saved = calls[0][5](basket);
  assert.deepEqual(events, [basket]);
  assert.equal(state.busy, true);
  settle(true);
  await saved;
  assert.deepEqual(events, [basket, [true, "SERVICE"]]);
  assert.equal(state.busy, false);

  state.physicalBuyAction(1, true);
  const failed = calls[1][5](basket);
  settle(false);
  await failed;
  assert.equal(state.busy, false);
  assert.deepEqual(events, [basket, [true, "SERVICE"], basket]);
});

test("an invalid service draft blocks a direct add, never runs on vendor updates, quantity or other products", () => {
  const { state, calls } = fixture("default");
  let attempts = 0;
  state.prepareServiceInputs = () => { attempts++; return false; };
  state.product.type = "SERVICE";
  state.physicalBuyAction(1, true);
  assert.equal(calls.length, 0);
  state.physicalBuyAction(1);
  state.buyAddAction();
  state.product.type = "PHYSICAL";
  state.physicalBuyAction(1, true);
  assert.equal(calls.length, 3);
  assert.equal(attempts, 1);
});
