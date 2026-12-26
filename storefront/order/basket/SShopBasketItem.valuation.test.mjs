import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import { nextTick, shallowRef, watch } from "vue";
import ts from "typescript";

const ProductType = Object.fromEntries(
  ["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map((code) => [code, { code }]),
);
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadModule(source, context = {}, allExports = false) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports,
    require(name) {
      if (name.endsWith("/number/NumberHelper")) return loadModule(
        readFileSync(new URL(import.meta.resolve("@selldone/core-js/helper/number/NumberHelper.ts")), "utf8"), {}, true,
      );
      if (name.endsWith("/service-appointment")) return loadModule(
        readFileSync(new URL("../../product/service/service-appointment.ts", import.meta.url), "utf8"), {}, true,
      );
      if (name.endsWith("/withValuationDefaults.ts")) return loadModule(
        readFileSync(new URL("../../product/section/valuation/withValuationDefaults.ts", import.meta.url), "utf8"), {}, true,
      );
      if (name.includes("ProductType")) return { ProductType };
      if (name.includes("ShopOptionsHelper")) return { ShopOptionsHelper: { HasGuestCheckout: () => true } };
      if (name === "lodash-es") return { debounce: (method) => method, delay: () => {} };
      if (name.includes("NotificationService")) return { default: { showSuccessAlert() {}, showErrorAlert() {}, showLaravelError(error) { throw error; } } };
      return { default: {} };
    },
    ...context,
  });
  return allExports ? exports : exports.default;
}

function component(path, context = {}) {
  const { descriptor, errors } = parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  assert.deepEqual(errors, []);
  assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: path, id: "cart" }).errors, []);
  return loadModule(descriptor.script.content, context);
}

const structure = [{ name: "sauce", title: "Sauce", type: "switch", default: false }];
const product = { id: 7, type: "PHYSICAL", price_input: "custom", valuation: { structure } };

test("the stock badge uses only the selected physical inventory and distinguishes a shortage from zero", () => {
  const { computed } = component("./SShopBasketItem.vue");
  function stock(line, product = { type: "PHYSICAL", quantity: 20 }) {
    const state = { product, basketItem: line, variant: line.variant, vendor_product: line.vendor_product };
    state.available_quantity = computed.available_quantity.call(state);
    return computed.stockStatus.call(state)?.label;
  }
  assert.equal(stock({ count: 1 }), "global.variant_filter.only_available");
  assert.equal(stock({ count: 1, variant: { quantity: 0 } }), "global.commons.out_of_stock");
  assert.equal(stock({ count: 1.5, variant: { quantity: 20 }, vendor_product: { quantity: "1.25" } }), "global.commons.not_in_stock");
  assert.equal(stock({ count: 1, vendor_product_id: 3 }), undefined);
  assert.equal(stock({ count: 1, variant_id: 5 }), undefined);
  assert.equal(stock({ count: 1 }, { type: "PHYSICAL" }), undefined);
  for (const type of ["VIRTUAL", "FILE", "SUBSCRIPTION", "SERVICE"]) {
    assert.equal(stock({ count: 1 }, { type, quantity: 10 }), undefined);
  }
});

test("service quantity edits respect the current capacity, fractional units and pending writes", () => {
  const control = component("./SShopBasketItemCountSelect.vue");
  const changes = [];
  const state = {
    modelValue: 1, min: 0, max: 2, decimal: 0, pending: false,
    correctValue: control.methods.correctValue,
    $emit(event, count) { changes.push([event, count]); },
  };
  for (const key of ["smallestQuantity", "stepperDisabled"]) {
    Object.defineProperty(state, key, { get: () => control.computed[key].call(state) });
  }
  const submit = value => control.methods.submitQuantity.call(state, value);
  submit("۹"); submit(0); submit(""); submit("invalid");
  assert.deepEqual(changes, [["change", 2]]);
  state.pending = true;
  submit(2);
  state.pending = false;
  state.max = 0;
  submit(1);
  assert.equal(changes.length, 1);
  state.max = 10; state.decimal = 3;
  submit("۲.۵");
  assert.deepEqual(changes.at(-1), ["change", 2.5]);
});

test("the product and cart use whole units and the lowest limit for a managed reservation", () => {
  const button = component("../../product/button/SShopBuyButton.vue");
  const row = component("./SShopBasketItem.vue");
  const service = { type: "SERVICE", unit_float: true, quantity: 11, limit_min: 1.5, limit_max: 8, outputs: { capacity: { hourly: 2 } } };
  const state = { product: service, isServiceProduct: true, vendorProduct: { quantity: 5 }, serviceCapacityLimit: 2 };
  state.vendor_product = state.vendorProduct;
  for (const [view, name] of [[button, "quantity"], [row, "available_quantity"]]) {
    state.managedCapacity = view.computed.managedCapacity.call(state);
    state.serviceCapacityLimit = 2;
    assert.equal(view.computed[name].call(state), 2);
    state.serviceCapacityLimit = 0;
    assert.equal(view.computed[name].call(state), 0);
    state.serviceCapacityLimit = null;
    assert.equal(view.computed[name].call(state), 5);
  }
  assert.equal(button.computed.unit_float.call(state), false);
  assert.equal(row.computed.minimumCount.call(state), 2);
  state.minimumServiceCount = button.computed.minimumServiceCount.call(state);
  state.quantity = 3;
  assert.deepEqual(plain(button.computed.order_counts.call(state)), [0, 2, 3]);
  state.product = { ...service, outputs: {} };
  state.managedCapacity = button.computed.managedCapacity.call(state);
  assert.equal(button.computed.unit_float.call(state), true);
  assert.equal(row.computed.minimumCount.call(state), 1.5);
});

test("the product form never adopts the preferences of an existing configured line", () => {
  const overview = component("../../product/overview/SProductOverview.vue");
  const basketItem = { id: 30, product_id: 7, variant_id: null, preferences: { valuation: { sauce: true } } };
  const state = { $product: product, current_variant: null, basket: { items: [basketItem] }, structure, preferences: {} };
  Object.defineProperty(state, "corresponding_basket_item", { get: () => overview.computed.corresponding_basket_item.call(state) });

  overview.methods.assignValuesByCurrentItemInBasket.call(state);
  assert.equal(state.corresponding_basket_item, null);
  assert.equal(state.preferences.valuation.sauce, false);
  state.preferences.valuation.sauce = true;
  overview.methods.assignValuesByCurrentItemInBasket.call(state);
  assert.equal(state.preferences.valuation.sauce, true);
  state.preferences.valuation.sauce = false;
  assert.equal(basketItem.preferences.valuation.sauce, true);

  state.$product = { ...product, type: "VIRTUAL" };
  assert.equal(state.corresponding_basket_item, basketItem, "other product types retain the existing line lookup");
});

test("refreshing the current service retains its seat limit without transferring answers to another vendor", () => {
  const overview = component("../../product/overview/SProductOverview.vue");
  const visit = { id: 7, shop_id: 1, type: "SERVICE", inputs: [{ name: "notes" }] };
  const state = {
    ...overview.data(), $product: visit, canBuy: true, isService: true, serviceCapacityLimit: 1,
    resetToDefault() { Object.assign(this, overview.data()); },
    init() {},
  };
  assert.equal(overview.computed.serviceInputs.call(state), true);
  overview.watch.$product.call(state, { ...visit }, visit);
  assert.equal(state.serviceCapacityLimit, 1);
  state.corresponding_basket_item = { message: { notes: false } };
  assert.equal(overview.computed.hasServiceAnswers.call(state), true);
  state.corresponding_basket_item = { files: [{ key: "reference" }] };
  assert.equal(overview.computed.hasServiceAnswers.call(state), true);
  state.corresponding_basket_item = { message: {}, files: [] };
  assert.equal(overview.computed.hasServiceAnswers.call(state), false);
  overview.watch.$product.call(state, { ...visit, shop_id: 2 }, visit);
  assert.equal(state.serviceCapacityLimit, null);
});

test("replacing a preloaded product preserves early photo choices only on the same product and form", async () => {
  const overview = component("../../product/overview/SProductOverview.vue");
  const first = { id: 11, product_id: 7, enable: true };
  const second = { id: 12, product_id: 7, enable: true };
  const form = { id: 4, structure, updated_at: "2025-01-01" };
  const preload = { ...product, shop_id: 1, valuation: form, product_variants: [first, second] };
  const current = shallowRef(preload);
  const state = {
    ...overview.data(), ...overview.methods, basket: null, AvailableProductVariants: [],
    get $product() { return current.value; },
    get structure() { return current.value.valuation.structure; },
    get product_variants() { return current.value.product_variants; },
    get photoValuation() { return overview.computed.photoValuation.call(this); },
    resetToDefault() { Object.assign(this, overview.data()); },
  };
  state.init();
  const stop = watch(current, overview.watch.$product.bind(state));
  try {
    state.current_variant = second;
    state.preferences.valuation.sauce = true;
    const freshSecond = { ...second, quantity: 18 };
    current.value = { ...preload, product_variants: [{ ...first }, freshSecond] };
    await nextTick();
    assert.equal(state.preferences.valuation.sauce, true);
    assert.equal(state.current_variant, freshSecond);

    current.value = { ...current.value, product_variants: [first] };
    await nextTick();
    assert.equal(state.current_variant, first);
    assert.equal(state.preferences.valuation.sauce, true);

    for (const changes of [
      { valuation: { ...form, updated_at: "2025-01-02" } }, { valuation: { ...form, id: 5 } },
      { shop_id: 2 }, { id: 8 },
    ]) {
      state.preferences.valuation.sauce = true;
      current.value = { ...current.value, ...changes };
      await nextTick();
      assert.equal(state.preferences.valuation.sauce, false);
    }
  } finally {
    stop();
  }
});

test("the purchase control sends the current choices and an increment with no inferred line ID", () => {
  const button = component("../../product/button/SShopBuyButton.vue");
  const requests = [];
  const state = {
    product, isPhysical: true, custom_mode: true, is_marketplace: true, vendorProduct: { id: 14 },
    currentVariant: { id: 12 }, USER: () => null, getShop: () => ({}),
    basket: { items: [{ id: 30 }] }, preferences: { valuation: { sauce: true } },
    AddToBasket: (...args) => requests.push(args),
  };
  for (const name of ["hasValuationChoices", "find_existed_in_basket"]) {
    Object.defineProperty(state, name, { get: () => button.computed[name].call(state) });
  }
  state.buyAddAction = button.methods.buyAddAction.bind(state);

  button.methods.physicalBuyAction.call(state, 2);
  assert.equal(state.find_existed_in_basket, undefined);
  assert.equal(requests[0][3], 2);
  assert.deepEqual(requests[0][6], { valuation: { sauce: true } });
  assert.equal(requests[0][7].id, 14);
  assert.equal(requests[0][9], undefined);
  assert.equal(requests[0][10], true);
  requests[0][4]();
  state.preferences = { valuation: { sauce: false } };
  button.methods.physicalBuyAction.call(state, 1);
  assert.deepEqual(requests[1][6], { valuation: { sauce: false } });
  assert.equal(requests[1][10], true);

  const addItem = loadModule(readFileSync(new URL("../../../../sdk-storefront/basket/add-item/XapiBasketAddItem.ts", import.meta.url), "utf8"), {
    window: { $storefront: { currency: { code: "USD" } }, XAPI: { PUT_PHYSICAL_ITEM_IN_BASKET: () => "/basket/7" } },
  });
  const payload = addItem.call({ putNow: (_, data) => plain(data) }, 7, 12, 2, {
    preferences: requests[0][6], vendor_product_id: 14, add_quantity: requests[0][10],
  });
  assert.deepEqual(payload, { currency: "USD", variant_id: 12, count: 2, preferences: { valuation: { sauce: true } }, vendor_product_id: 14, add_quantity: true });
});

test("cart quantity, deletion, and editing target the selected line independently", async () => {
  const row = component("./SShopBasketItem.vue");
  const requests = [];
  const otherItem = { id: 30, product_id: 7, variant_id: 12, preferences: { valuation: { sauce: false, cheese: true } } };
  const basketItem = { id: 31, product_id: 7, variant_id: 12, vendor_product_id: 14, price: 18, tax: { amount: 1.84 }, preferences: { valuation: { sauce: true } } };
  const basket = { id: 3, items: [otherItem, basketItem] };
  let displayedBasket = basket;
  let removedByRepricing = false;
  const state = {
    $shop: { name: "test-shop" }, product, variant: { id: 12 }, basketItem, hasValuationChoices: true,
    preferences: basketItem.preferences,
    AddToBasket: (...args) => requests.push(args), RemoveFromBasket: (...args) => requests.push(args),
  };

  row.methods.buyAddAction.call(state, 2);
  assert.equal(requests[0][6], null);
  assert.equal(requests[0][9], 31);
  row.methods.buyRemoveAction.call(state);
  assert.equal(requests[1][4], 31);

  row.methods.openValuationEditor.call(state);
  state.editPreferences.valuation.sauce = false;
  assert.equal(basketItem.preferences.valuation.sauce, true);
  const form = component("../../product/section/valuation/SProductSectionValuation.vue", {
    window: { XAPI: { PUT_BASKET_ITEM_PREFERENCES: () => "/basket/7/preferences" } },
    axios: { put: (url, data) => {
      requests.push(data);
      if (removedByRepricing) {
        return Promise.resolve({ data: { item: null, basket: { id: 3, items: [otherItem] }, bill: { total: 38 } } });
      }
      const savedItem = { ...basketItem, price: 32, tax: { amount: 3.26 }, preferences: data.preferences };
      return Promise.resolve({ data: { item: savedItem, basket: { id: 3, items: [otherItem, savedItem] }, bill: { total: 70, tax: 7.14 } } });
    } },
  });
  const currentForm = {
    $shop: state.$shop, basket, valuationProduct: product, currentVariant: state.variant,
    correspondingBasketItem: basketItem, preferences: state.editPreferences, manualSave: true,
    $t: (key) => key, setBasketBill: (target, bill) => { displayedBasket = { ...target, bill }; },
    saveBasketItemPreferences: form.methods.saveBasketItemPreferences,
  };
  form.methods.debounceSavePreferences.call(currentForm);
  assert.equal(requests.length, 2, "typing in the form does not send an edit");
  assert.equal(await currentForm.saveBasketItemPreferences(), true);
  assert.deepEqual(plain(requests[2]), { basket_id: 3, basket_item_id: 31, variant_id: 12, vendor_product_id: 14, preferences: { valuation: { sauce: false } } });
  assert.equal(displayedBasket.items[1].preferences.valuation.sauce, false);
  assert.equal(displayedBasket.items[1].price, 32);
  assert.equal(displayedBasket.items[1].tax.amount, 3.26);
  assert.equal(displayedBasket.items[0], otherItem);
  assert.equal(displayedBasket.bill.tax, 7.14);

  removedByRepricing = true;
  assert.equal(await currentForm.saveBasketItemPreferences(), true);
  assert.deepEqual(plain(displayedBasket.items), [otherItem]);
  assert.equal(displayedBasket.bill.total, 38);
});

test("the cart quantity editor accepts localized fractions and never removes a line on empty or invalid input", () => {
  const control = component("./SShopBasketItemCountSelect.vue");
  const events = [];
  const state = {
    ...control.methods, min: 0, max: 8, decimal: 2, customOpen: true,
    $emit: (event, quantity) => events.push([event, quantity]),
    $refs: { self: { blur() {} } },
  };
  Object.defineProperty(state, "validCustomQuantity", { get: () => control.computed.validCustomQuantity.call(state) });
  for (const value of ["", "invalid", "9", "2.345"]) {
    state.customQuantity = value;
    state.applyCustomQuantity();
  }
  for (const value of [null, "", "invalid"]) state.selectQuantity(value);
  assert.deepEqual(events, []);
  assert.equal(state.customOpen, true);

  state.customQuantity = "۲.۵";
  state.applyCustomQuantity();
  assert.equal(state.customOpen, false);
  assert.deepEqual(events, [["change", 2.5], ["update:modelValue", 2.5]]);
  state.selectQuantity(0);
  assert.deepEqual(events.at(-1), ["update:modelValue", 0]);
});
