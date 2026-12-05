import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const ProductType = Object.fromEntries(
  ["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map((code) => [code, { code }]),
);
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadModule(source, context = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports,
    require(name) {
      if (name.includes("ProductType")) return { ProductType };
      if (name.includes("ShopOptionsHelper")) return { ShopOptionsHelper: { HasGuestCheckout: () => true } };
      if (name === "lodash-es") return { debounce: (method) => method, delay: () => {} };
      if (name.includes("NotificationService")) return { default: { showSuccessAlert() {}, showErrorAlert() {}, showLaravelError(error) { throw error; } } };
      return { default: {} };
    },
    ...context,
  });
  return exports.default;
}

function component(path, context = {}) {
  const { descriptor, errors } = parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  assert.deepEqual(errors, []);
  assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: path, id: "cart" }).errors, []);
  return loadModule(descriptor.script.content, context);
}

const structure = [{ name: "sauce", title: "Sauce", type: "switch", default: false }];
const product = { id: 7, type: "PHYSICAL", price_input: "custom", valuation: { structure } };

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
