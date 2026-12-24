import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { build } from "esbuild";
import { parse, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";
import { JSDOM } from "jsdom";
import chroma from "chroma-js";
import { debounce, isString } from "lodash-es";

// The real cart template/styles and native array selection run without any application HTTP.
const calls = [];
const context = vm.createContext({});
function evaluate(source, require = () => ({})) {
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      ignoreDeprecations: "6.0",
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    reportDiagnostics: true,
  });
  assert.deepEqual(result.diagnostics, []);
  const exports = {};
  Object.assign(context, { exports, require });
  vm.runInContext(
    `(function(exports, require) { ${result.outputText}\n})(exports, require)`,
    context,
  );
  return exports;
}
const readCore = (path) =>
  readFileSync(new URL(`../../../../core-js/${path}`, import.meta.url), "utf8");
evaluate(readCore("prototypes/ArrayPrototypes.ts"));
evaluate(readCore("prototypes/StringPrototypes.ts"));
const Basket = evaluate(
  readCore("models/shop/order/basket/basket.model.ts"),
  (name) => ({ default: name, Product: { ProductType: {} } }),
).Basket;
const BasketItemReturn = evaluate(
  readCore("models/shop/order/basket/basket_item_return.model.ts"),
).BasketItemReturn;
const ProductType = evaluate(
  readCore("enums/product/ProductType.ts"),
  (name) => (name.endsWith(".svg") ? { default: name } : { Basket }),
).ProductType;
const BillingPeriod = evaluate(
  readCore("enums/subscription/BillingPeriod.ts"),
).default;
const { OrderTypeCode } = evaluate(readCore("enums/order/OrderTypeCode.ts"));
const { BusinessModel } = evaluate(readCore("enums/shop/BusinessModel.ts"));
const productVariants = evaluate(readCore("enums/product/ProductVariants.ts"));
const colorHelper = evaluate(readCore("helper/color/ColorHelper.ts"), (name) =>
  name === "chroma-js" ? { default: chroma } : { isString },
);
const valuationChoiceImage = evaluate(readFileSync(new URL(
  "../../../storefront/product/section/valuation/getValuationChoiceImage.ts",
  import.meta.url,
), "utf8"));

const leaf = (name) =>
  Vue.defineComponent({
    name,
    inheritAttrs: false,
    setup:
      (_, { attrs, slots }) =>
      () => {
        calls.push({ name, attrs });
        if (name === "v-dialog" && !attrs.modelValue) return null;
        if (name === "v-tooltip") {
          const id = `fixture-tooltip-${Vue.getCurrentInstance().uid}`;
          return Vue.h(Vue.Fragment, [
            slots.activator?.({ props: { "aria-describedby": id } }),
            Vue.h("span", { id, role: "tooltip" }, slots.default?.()),
          ]);
        }
        if (name === "v-data-table") {
          const headers = attrs["show-select"] && !attrs.headers.some((header) =>
            (header.key || header.value) === "data-table-select")
            ? [
                { key: "data-table-select", value: "data-table-select" },
                ...attrs.headers,
              ]
            : attrs.headers;
          return Vue.h(
            "div",
            { class: ["v-data-table", attrs.class] },
            Vue.h("div", { class: "v-table__wrapper" }, [
              Vue.h(
                "table",
                null,
                [Vue.h("thead", null, headers.map(({ key, value, title, ...column }) => slots[`header.${key || value}`]?.({
                  column: { ...column, key, title }, getSortIcon: () => "sort",
                  allSelected: attrs.modelValue.length === attrs.items.length, someSelected: !!attrs.modelValue.length,
                  selectAll: (all) => attrs["onUpdate:modelValue"](all ? [...attrs.items] : []),
                }))),
                Vue.h(
                  "tbody",
                  null,
                  attrs.items.map((item, index) => [
                    Vue.h(
                      "tr",
                      {
                        class: [
                          "v-data-table__tr--mobile",
                          attrs["row-props"]({ item }).class,
                        ],
                      },
                      headers.map((header) => {
                        const column = {
                          ...header,
                          key: header.key || header.value,
                        };
                        const cell =
                          attrs["cell-props"]?.({ item, column }) || {};
                        return Vue.h(
                          "td",
                          {
                            ...cell,
                            class: [
                              cell.class,
                              {
                                "v-data-table__td--select-row":
                                  column.key === "data-table-select",
                              },
                            ],
                          },
                          [
                            Vue.h(
                              "div",
                              { class: "v-data-table__td-title" },
                              header.title,
                            ),
                            Vue.h(
                              "div",
                              { class: "v-data-table__td-value" },
                              slots[`item.${column.key}`]?.({ item, index }),
                            ),
                          ],
                        );
                      }),
                    ),
                    attrs.expanded?.includes(item) ? slots["expanded-row"]({ item, columns: headers }) : null,
                  ]),
                )],
              ),
              slots.bottom?.(),
            ]),
          );
        }
        const tag = name === "v-btn" ? "button" : name === "RouterLink" ? "a" :
          name === "v-dialog" ? "div" : "span";
        return Vue.h(
          tag,
          {
            class: attrs.class,
            role: name === "v-dialog" ? "dialog" : undefined,
            "aria-label": attrs["aria-label"],
            "aria-expanded": attrs["aria-expanded"],
            "aria-pressed": attrs["aria-pressed"],
            onClick: attrs.onClick,
          },
          [
            slots.activator?.({ props: {} }),
            slots.label?.(),
            slots.default?.(),
            name === "UTextDecimal" ? String(attrs.value) : null,
          ],
        );
      },
  });
function dependency(name) {
  if (name === "vue") return Vue;
  if (name === "./BOrderCartItemDetails.vue") return { default: CartItemDetails };
  if (itemParts[name]) return itemParts[name];
  if (name.endsWith("getValuationChoiceImage")) return valuationChoiceImage;
  if (name.endsWith("/valuation/SProductSectionValuation.vue")) return { default: ProductValuation };
  if (name === "lodash-es") return { debounce };
  if (name.includes('NotificationService')) return { default: { showErrorAlert() {}, showLaravelError() {}, showSuccessAlert() {} } };
  if (name.endsWith(".svg")) return { default: name };
  if (name === "@selldone/core-js") return { Basket, BasketItemReturn };
  if (name.includes("ProductType")) return { ProductType };
  if (name.includes("/ProductVariants")) return productVariants;
  if (name.includes("/ColorHelper")) return colorHelper;
  if (name.includes("BillingPeriod")) return { default: BillingPeriod };
  if (name.includes("OrderTypeCode")) return { OrderTypeCode };
  if (name.includes("BusinessModel")) return { BusinessModel };
  if (name.includes("ShopOptionsHelper"))
    return {
      ShopOptionsHelper: { GetSizeUnit: () => "cm", GetMassUnit: () => "kg" },
    };
  if (name.includes("BasketHelper"))
    return {
      BasketHelper: {
        GetBasketItemWeight: (item) => item.product.weight,
        GetBasketItemSize: (item) => [
          item.product.width,
          item.product.length,
          item.product.height,
        ],
      },
    };
  return {
    default: name.endsWith(".vue")
      ? leaf(name.split("/").at(-1).replace(".vue", ""))
      : {},
  };
}
context.axios = new Proxy(
  {},
  { get: () => () => assert.fail("Role cart must not call an HTTP mutation") },
);
context.window = {
  $tm: () => ({ "#123456": "Fixture Blue" }),
  CDN: { GET_PUBLIC_FILE_PATH: (path) => `/cdn-storage-public/${path}` },
  API: new Proxy(
    {},
    {
      get: () => () =>
        assert.fail("Role cart must not construct a shop mutation URL"),
    },
  ),
};
let css = "";
async function loadCartComponent(name, id) {
  const file = new URL(name, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(file, "utf8"), {
    filename: file.pathname,
  });
  assert.deepEqual(errors, []);
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: file.pathname,
    id,
  });
  assert.deepEqual(template.errors, []);
  for (const block of descriptor.styles) {
    const result = await compileStyleAsync({
      source: block.content,
      filename: file.pathname,
      id,
      scoped: block.scoped,
      preprocessLang: block.lang,
    });
    assert.deepEqual(result.errors, []);
    css += result.code;
  }
  return {
    ...evaluate(descriptor.script.content, dependency).default,
    __scopeId: id,
    render: evaluate(template.code, dependency).render,
  };
}
// The row and its details have their own tests with real copy; here they only prove what the table gives them.
const itemPart = (name) => ({
  default: { name, inheritAttrs: false, setup: (_, { attrs }) => () => { calls.push({ name, attrs }); return Vue.h("section", { class: name }, attrs.product?.title); } },
});
const itemParts = {
  "./item/BOrderCartItemHeading.vue": itemPart("BOrderCartItemHeading"),
  "./item/BOrderCartItemPanel.vue": itemPart("BOrderCartItemPanel"),
  "./item/basket-item": {
    customSize: (item) => item.preferences?.dim_unit ? { mode: "area", unit: item.preferences.dim_unit } : null,
    lineSaving: (item) => Number(item.offer_amount) || null,
  },
  "../dashboard/service/service-order": { serviceFormat: () => ({ money: (amount, currency) => `${amount} ${currency}` }) },
};
const ProductValuation = await loadCartComponent("../../../storefront/product/section/valuation/SProductSectionValuation.vue", "data-v-cart-valuation-test");
const CartItemDetails = await loadCartComponent("./BOrderCartItemDetails.vue", "data-v-cart-item-test");
itemParts["./item/BOrderCartItemVendor.vue"] = { default: await loadCartComponent("./item/BOrderCartItemVendor.vue", "data-v-cart-vendor-test") };
const Cart = await loadCartComponent("./BOrderCart.vue", "data-v-cart-role-test");
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>");
const document = dom.window.document;
const style = document.createElement("style");
style.textContent = css;
document.head.append(style);
const renderer = Vue.createRenderer({
  createElement: (tag) => document.createElement(tag),
  createText: (text) => document.createTextNode(text),
  createComment: (text) => document.createComment(text),
  insert: (element, parent, anchor = null) =>
    parent.insertBefore(element, anchor),
  remove: (element) => element.parentNode?.removeChild(element),
  setText: (element, text) => {
    element.nodeValue = text;
  },
  setElementText: (element, text) => {
    element.textContent = text;
  },
  parentNode: (element) => element.parentNode,
  nextSibling: (element) => element.nextSibling,
  setScopeId: (element, id) => element.setAttribute(id, ""),
  patchProp: (element, key, previous, value) => {
    if (key.startsWith("on") && typeof value === "function") {
      if (previous)
        element.removeEventListener(key.slice(2).toLowerCase(), previous);
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "style" && typeof value === "object")
      Object.assign(element.style, value);
    else if (value !== undefined && value !== null)
      element.setAttribute(key, String(value));
  },
});
const fixtures = [
  {
    id: 31,
    check: true,
    count: 2,
    count_adjustment: -0.5,
    price: 0.00002884,
    offer_amount: 0.00000005,
    vendor_price: 0.00001234,
    currency: "BTC",
    tax: { amount: 0.00000002, shipping: 0.00000001, included: true },
    preferences: { dim_1: 12, dim_2: 34, dim_3: 56 },
    variant: {
      id: 41,
      sku: "VARIANT-SKU",
      mpn: "VARIANT-MPN",
      color: "#123456",
      style: "Fixture style",
      size: "Large",
    },
    subscription_price: {
      title: "Care plan",
      description: "Full care plan",
      price: 0.0000001,
      currency: "BTC",
      period: "Monthly",
    },
    return_request: { state: "Pending", count: 1 },
    product: {
      id: 51,
      title: "Complete product title",
      title_en: "Complete secondary product title",
      icon: "/fixture-product.svg",
      sku: "PRODUCT-SKU",
      mpn: "PRODUCT-MPN",
      unit: "kg",
      unit_float: true,
      weight: 1.25,
      width: 5,
      length: 6,
      height: 7,
      original: true,
      warranty: "Full twenty four month manufacturer warranty",
      return_warranty: 14,
      price_input: "volume",
    },
  },
  {
    id: 32,
    check: false,
    count: 1,
    price: 0,
    currency: "USD",
    preferences: {
      valuation: { text: "Engrave this exact text", enabled: false },
    },
    product: {
      id: 52,
      title: "Personalized product",
      title_en: "Personalized secondary title",
      icon: null,
      sku: "CUSTOM-SKU",
      mpn: "CUSTOM-MPN",
      unit: "piece",
      weight: 0.5,
      width: 2,
      length: 3,
      height: 4,
      return_warranty: 0,
      price_input: "custom",
      valuation: {
        structure: [
          {
            name: "text",
            title: "Engraving",
            placeholder: "Exact customer engraving",
          },
          {
            name: "enabled",
            title: "Gift wrap",
            placeholder: "Requested wrapping",
          },
        ],
      },
    },
  },
];
function mount(overrides = {}, data = {}, route = { params: {}, matched: [] }, translate, prepare) {
  calls.length = 0;
  context.fixtureJson = JSON.stringify(fixtures);
  const items = vm.runInContext("JSON.parse(fixtureJson)", context);
  const props = {
    modern: true,
    isRolePanel: true,
    type: ProductType.PHYSICAL.code,
    shop: { id: 3, model: BusinessModel.NORMAL.code },
    basket: {
      id: 21,
      type: ProductType.PHYSICAL.code,
      status: Basket.Status.Payed.code,
      delivery_state: Basket.PhysicalOrderStates.CheckQueue.code,
    },
    items,
    checkable: true,
    ...overrides,
  };
  const app = renderer.createApp(
    {
      ...Cart,
      mixins: [],
      data() {
        return { ...Cart.data.call(this), ...data };
      },
    },
    props,
  );
  for (const name of [
    "v-data-table",
    "v-btn",
    "v-icon",
    "v-img",
    "v-avatar",
    "v-chip",
    "v-tooltip",
    "v-scale-transition",
    "v-expand-transition",
    "v-row",
    "v-dialog",
    "v-bottom-sheet",
    "v-card",
    "v-card-title",
    "v-card-text",
    "v-card-actions",
    "v-pagination",
    "u-price",
    "u-check",
  ])
    app.component(name, leaf(name));
  app.component("v-checkbox-btn", {
    props: { modelValue: Boolean, disabled: Boolean },
    emits: ["update:modelValue"],
    setup: (props, { attrs, emit }) => () => Vue.h("input", {
      ...attrs,
      type: "checkbox",
      checked: props.modelValue || null,
      disabled: props.disabled || null,
      onChange: (event) => emit("update:modelValue", event.target.checked),
    }),
  });
  app.component("v-text-field", {
    props: { label: String, modelValue: [String, Number, Boolean], readonly: Boolean },
    setup: (props) => () => Vue.h("input", {
      "aria-label": props.label,
      value: props.modelValue,
      readonly: props.readonly || null,
    }),
  });
  app.component("router-link", leaf("RouterLink"));
  prepare?.(app);
  Object.assign(app.config.globalProperties, {
    $t: translate || ((key, values = {}) => key + (values.count ? ` ${values.count}` : "")),
    $route: route,
    IMAGE_SIZE_SMALL: 64,
    getShopImagePath: (path) => path,
    isBoolean: (value) => typeof value === "boolean",
    $n: (value) => String(value),
    getCurrentLanguage: () => ({ full_locale: "en-US" }),
  });
  const target = document.createElement("div");
  document.body.append(target);
  return { app, instance: app.mount(target), target, props };
}
const click = async (element) => {
  assert.ok(element);
  element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  await Vue.nextTick();
};
const cell = (row, key) =>
  row.querySelector(`.b-order-cart-role__cell--${key}`);
const display = (element) => dom.window.getComputedStyle(element).display;

test("compact rows retain the exact native fields and disclose each product independently", async () => {
  const mounted = mount();
  const rows = mounted.target.querySelectorAll(".b-order-cart-role-row");
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(display(cell(row, "variant")), "none");
    assert.equal(display(cell(row, "product-original")), "none");
    assert.equal(
      display(row.querySelector(".b-order-cart-table-modern__metadata")),
      "none",
    );
    assert.notEqual(display(cell(row, "count")), "none");
    assert.notEqual(display(cell(row, "price")), "none");
    assert.equal(
      row.querySelector("[aria-expanded]").getAttribute("aria-expanded"),
      "false",
    );
    assert.notEqual(
      display(
        row.querySelector(".b-order-cart-table-modern__price > .text-h4"),
      ),
      "none",
    );
  }
  const vendorDetails = rows[0].querySelector(
    ".b-order-cart-table-modern__price > div",
  );
  assert.equal(display(vendorDetails), "none");
  await click(rows[0].querySelector("[aria-expanded]"));
  assert.equal(rows[0].classList.contains("is-expanded"), true);
  assert.equal(rows[1].classList.contains("is-expanded"), false);
  assert.notEqual(display(cell(rows[0], "variant")), "none");
  assert.notEqual(display(cell(rows[0], "product-original")), "none");
  assert.notEqual(
    display(rows[0].querySelector(".b-order-cart-table-modern__metadata")),
    "none",
  );
  assert.notEqual(display(vendorDetails), "none");
  assert.equal(display(cell(rows[1], "variant")), "none");
  const text = rows[0].textContent;
  for (const value of [
    "Complete secondary product title",
    "P-51",
    "SVP-41",
    "VARIANT-SKU",
    "VARIANT-MPN",
    "1.25",
    "5 × 6 × 7",
    "12",
    "34",
    "56",
    "Care plan",
    "global.billing_period.Monthly",
    "global.commons.original",
    "Full twenty four month manufacturer warranty",
    "14",
    "global.commons.adjusted",
    "global.commons.available",
    "global.basket_list.return_count 1",
  ])
    assert.ok(text.includes(value), value);
  assert.ok(
    calls.some(
      ({ name, attrs }) =>
        name === "VariantItemViewMicro" &&
        attrs["product-variant"].size === "Large",
    ),
  );
  await click(rows[0].querySelector("[aria-expanded]"));
  assert.equal(display(cell(rows[0], "variant")), "none");
  assert.equal(
    rows[0].querySelector("[aria-expanded]").getAttribute("aria-expanded"),
    "false",
  );
  mounted.app.unmount();
});

test("exact line amounts, tax, vendor, offer and fractional quantity stay native", () => {
  const mounted = mount();
  const prices = calls
    .filter(({ name }) => name === "u-price")
    .map(({ attrs }) => ({ amount: attrs.amount, currency: attrs.currency }));
  for (const amount of [
    2 * fixtures[0].price - fixtures[0].offer_amount,
    fixtures[0].vendor_price,
    fixtures[0].offer_amount,
    fixtures[0].tax.amount,
    fixtures[0].tax.shipping,
    fixtures[0].subscription_price.price,
  ])
    assert.ok(
      prices.some(
        (price) => price.amount === amount && price.currency === "BTC",
      ),
      String(amount),
    );
  assert.ok(
    prices.some(({ amount, currency }) => amount === 0 && currency === "USD"),
  );
  assert.ok(
    calls.some(
      ({ name, attrs }) =>
        name === "UTextDecimal" && attrs.value === 1.5 && attrs.decimals === 3,
    ),
  );
  mounted.app.unmount();
});

test("item selection stays separate from disclosure and role quantity writes stay unavailable", async () => {
  const mounted = mount(),
    state = mounted.instance;
  const rows = mounted.target.querySelectorAll(".b-order-cart-role-row");
  assert.deepEqual(
    Array.from(state.getCheckedItems(), ({ id }) => id),
    [31],
  );
  await click(rows[1].querySelector("[aria-pressed]"));
  assert.deepEqual(
    Array.from(state.getCheckedItems(), ({ id }) => id),
    [31, 32],
  );
  assert.equal(rows[1].classList.contains("is-expanded"), false);
  await click(rows[1].querySelector("[aria-expanded]"));
  assert.deepEqual(
    Array.from(state.getCheckedItems(), ({ id }) => id),
    [31, 32],
  );
  await click(rows[0].querySelector("[aria-pressed]"));
  await click(rows[1].querySelector("[aria-pressed]"));
  assert.equal(state.getCheckedItems().length, 0);
  assert.equal(state.can_set_count_adjustment, false);
  state.showCountAdjustmentDialog(fixtures[0]);
  state.setCountAdjustment();
  assert.equal(state.count_adjustment_dialog, false);
  assert.equal(state.busy_set_count_adjustment, false);
  assert.ok(!calls.some(({ name }) => name === "v-bottom-sheet"));
  mounted.app.unmount();
});

test("custom preferences and booleans remain available through readonly valuation details", async () => {
  const mounted = mount(),
    state = mounted.instance;
  const row = mounted.target.querySelectorAll(".b-order-cart-role-row")[1];
  assert.equal(
    display(row.querySelector(".b-order-cart-table-modern__valuation")),
    "none",
  );
  await click(row.querySelector("[aria-expanded]"));
  assert.notEqual(
    display(row.querySelector(".b-order-cart-table-modern__valuation")),
    "none",
  );
  for (const value of [
    "CUSTOM-SKU",
    "CUSTOM-MPN",
    "Personalized secondary title",
    "Engraving",
    "Engrave this exact text",
    "Gift wrap",
    "global.no_return_warranty",
  ])
    assert.ok(row.textContent.includes(value), value);
  assert.equal(row.querySelector(".b-order-cart-item-details__check")?.textContent.trim(), "close");
  assert.equal(row.querySelector(".b-order-cart-item-details__choice .d-sr-only")?.textContent.trim(), "global.actions.no");
  const activator = row.querySelector(".b-order-cart-table-modern__valuation button");
  await click(activator);
  const dialog = mounted.target.querySelector('[role="dialog"]');
  assert.equal(state.valuation_activator, activator);
  assert.match(dialog.textContent, /Personalized product/);
  assert.match(dialog.textContent, /Engrave this exact text/);
  assert.match(dialog.textContent, /global.actions.no/);
  assert.doesNotMatch(dialog.textContent, /global.actions.yes/);
  assert.equal(dialog.querySelector("input, select, textarea"), null);
  await click(dialog.querySelector(".b-order-cart-valuation__close"));
  assert.equal(mounted.target.querySelector('[role="dialog"]'), null);
  mounted.app.unmount();
});

test("ordinary shop carts retain their existing row behavior and selection initialization", () => {
  const mounted = mount({ isRolePanel: false, selectAll: true });
  assert.equal(
    mounted.target.querySelectorAll(".b-order-cart-role-row").length,
    0,
  );
  assert.equal(mounted.target.querySelector("[aria-expanded]"), null);
  assert.equal(mounted.instance.can_set_count_adjustment, true);
  assert.deepEqual(
    Array.from(mounted.instance.getCheckedItems(), ({ id }) => id),
    [31, 32],
  );
  mounted.app.unmount();
});

/** The last attributes the table gave a row part, by item. */
const given = (name) => new Map(calls.filter((call) => call.name === name).map(({ attrs }) => [attrs.item.id, attrs]));

test("processing rows open one by one or all at once, and stay open when the order loads again", async () => {
  const { app, target, instance } = mount({ isRolePanel: false });
  const panels = () => Array.from(target.querySelectorAll(".b-order-cart-table-modern__opened .BOrderCartItemPanel"), (panel) => panel.textContent);
  try {
    assert.equal(instance.modern_headers.some(({ key }) => key === "variant"), false);
    assert.deepEqual(panels(), []);
    const selected = Array.from(instance.getCheckedItems(), ({ id }) => id);
    given("BOrderCartItemHeading").get(32).onToggle();
    await Vue.nextTick();
    assert.deepEqual(panels(), ["Personalized product"]);
    assert.equal(target.querySelector(".b-order-cart-table-modern__opened > td").getAttribute("colspan"), "4", "The details use the whole table width");
    assert.equal(target.querySelectorAll(".b-order-cart-table-modern__row--open").length, 1);
    assert.deepEqual([31, 32].map((id) => given("BOrderCartItemHeading").get(id).open), [false, true]);

    const all = target.querySelector(".b-order-cart-table-modern__all");
    assert.equal(all.textContent.trim(), "process_center.modern.basket_expand_all");
    await click(all);
    assert.deepEqual(panels(), ["Complete product title", "Personalized product"]);
    assert.equal(all.textContent.trim(), "process_center.modern.basket_collapse_all");
    instance.items.splice(0, 2, ...instance.items.map((item) => ({ ...item })));
    await Vue.nextTick();
    assert.equal(panels().length, 2);
    await click(all);
    assert.deepEqual(panels(), []);
    assert.deepEqual(Array.from(instance.getCheckedItems(), ({ id }) => id), selected, "Opening rows never changes the availability choice");
  } finally {
    app.unmount();
  }
});

test("quantity, total and availability follow the adjustment, the reader and the choice", async () => {
  const [product, custom] = fixtures;
  const items = [
    { ...product, currency: "USD", price: 10, offer_amount: 4 },
    { ...custom, count: 1.5, preferences: { dim_unit: "cm" }, check: true, price: null },
  ];
  const text = (row, key) => cell(row, key).querySelector(".v-data-table__td-value").textContent.trim();
  const { app, target, instance } = mount({ isRolePanel: false, items });
  try {
    const [first, second] = target.querySelectorAll("tr.v-data-table__tr--mobile");
    assert.match(text(first, "count"), /1\.5 kg/);
    assert.match(text(first, "count"), /basket_of_ordered 2/);
    assert.match(text(second, "count"), /basket_in_area/);
    assert.doesNotMatch(text(second, "count"), /basket_of_ordered/);
    assert.ok(calls.some(({ name, attrs }) => name === "u-price" && attrs.amount === 16));
    assert.match(text(first, "price"), /basket_off/);
    assert.equal(text(second, "price"), "—", "A missing price is never shown as zero");

    await Vue.nextTick();
    assert.equal(given("BOrderCartItemHeading").get(31).excluded, false);
    const checkbox = first.querySelector('input[type="checkbox"]');
    assert.match(checkbox.getAttribute("aria-label"), /deselect_item: Complete product title/);
    checkbox.click();
    await Vue.nextTick();
    assert.equal(given("BOrderCartItemHeading").get(31).excluded, true);
    assert.ok(first.querySelector(".b-order-cart-table-modern__number--excluded"));
    assert.deepEqual(Array.from(instance.getCheckedItems(), ({ id }) => id), [32]);
    await click(first.querySelector(".b-order-cart-table-modern__adjust"));
    assert.equal(instance.count_adjustment_dialog, true);
  } finally {
    app.unmount();
  }

  const basket = { id: 21, type: "PHYSICAL", status: "Payed", delivery_state: "SentOrder" };
  const sent = mount({ isRolePanel: false, items: [items[0], { ...items[1], check: false }], basket, checkable: false });
  try {
    const states = Array.from(sent.target.querySelectorAll(".b-order-cart-table-modern__recorded"), (state) => state.textContent.trim());
    assert.deepEqual(states, ["process_center.modern.basket_item_included", "process_center.modern.basket_item_excluded"]);
    assert.equal(sent.target.querySelector('input[type="checkbox"], .b-order-cart-table-modern__adjust'), null, "A sent order is read only");
    assert.deepEqual([31, 32].map((id) => given("BOrderCartItemHeading").get(id).excluded), [false, true]);
  } finally {
    sent.app.unmount();
  }
});

test("a marketplace order lists its items under their vendor, and only for the shop", async () => {
  // Grouping, sorting and pages belong to the installed table, so this test mounts that one.
  const bundle = await build({
    stdin: { contents: 'export { createVuetify } from "vuetify"; export { VDataTable } from "vuetify/components/VDataTable";', resolveDir: process.cwd() },
    bundle: true, write: false, format: "cjs", platform: "node", loader: { ".css": "empty" }, external: ["vue"], logLevel: "silent",
  });
  const native = { exports: {} };
  vm.runInNewContext(bundle.outputFiles[0].text, { module: native, exports: native.exports, require: createRequire(import.meta.url), console, process, setTimeout, clearTimeout });
  const { createVuetify, VDataTable } = native.exports;

  const item = (id, vendor_id, price) => ({ ...fixtures[0], id, vendor_id, price, count: 1, count_adjustment: 0, offer_amount: 0, currency: "USD", product: { ...fixtures[0].product, id, title: `Item ${id}` } });
  const items = [item(1, 11, 30), item(2, 9, 20), item(3, null, 50), item(4, 11, 10), item(5, 12, 5)];
  const vendor_orders = [{ id: 71, vendor_id: 9, vendor: { name: "Lex", icon: "lex.webp" } }, { id: 72, vendor_id: 11, vendor: { name: "Maximaro" } }];
  const basket = { id: 21, type: "PHYSICAL", status: "Payed", delivery_state: "CheckQueue" };
  const open = (overrides, route) => mount({ isRolePanel: false, items, shop: { id: 3, title: "Trade Sphere", model: BusinessModel.MARKETPLACE.code }, ...overrides }, {}, route, undefined, (app) => {
    app.use(createVuetify({ ssr: { clientWidth: 1200 } }));
    app._context.components["v-data-table"] = VDataTable;
  });
  const lines = ({ target }) => Array.from(target.querySelectorAll("tbody > tr"), (row) =>
    row.classList.contains("b-order-cart-item-vendor") ? `# ${row.querySelector("strong").textContent}`
      : row.classList.contains("b-order-cart-table-modern__opened") ? `> ${row.textContent.trim()}` : row.querySelector(".BOrderCartItemHeading").textContent);
  const grouped = ["# Trade Sphere", "Item 3", "# Lex", "Item 2", "# Maximaro", "Item 1", "Item 4", "# VND-12", "Item 5"];

  const market = open({ basket: { ...basket, vendor_orders } });
  try {
    await Vue.nextTick();
    assert.deepEqual(lines(market), grouped, "The shop's own items come first, then every vendor with its items");
    assert.equal(market.target.querySelectorAll(".b-order-cart-item-vendor img").length, 1, "A vendor without a logo gets its first letter");
    assert.equal(market.instance.getCheckedItems().length, 5);

    given("BOrderCartItemHeading").get(1).onToggle();
    await Vue.nextTick();
    assert.deepEqual(lines(market).slice(5, 8), ["Item 1", "> Item 1", "Item 4"]);
    const width = market.target.querySelectorAll("thead th").length;
    for (const row of market.target.querySelectorAll("tbody > tr")) {
      assert.equal(Array.from(row.children).reduce((sum, { colSpan }) => sum + colSpan, 0), width, "Every row fills the table");
    }

    const total = Array.from(market.target.querySelectorAll("thead th")).find((head) => head.textContent.includes("basket_line_total"));
    await click(total);
    assert.deepEqual(lines(market).slice(4), ["# Maximaro", "Item 4", "Item 1", "> Item 1", "# VND-12", "Item 5"], "Sorting stays inside a vendor");

    market.instance.itemsPerPage = 3;
    await Vue.nextTick();
    market.instance.page = 2;
    await Vue.nextTick();
    assert.deepEqual(lines(market), ["# Maximaro", "Item 1", "> Item 1", "# VND-12", "Item 5"], "A vendor is named again on the next page");
  } finally {
    market.app.unmount();
  }

  const plain = ["Item 1", "Item 2", "Item 3", "Item 4", "Item 5"];
  for (const [reader, overrides, route] of [
    ["ordinary shop", { basket }],
    ["marketplace order without vendors", { basket: { ...basket, vendor_orders: [] } }],
    ["vendor panel", { basket: { ...basket, vendor_orders } }, { params: { vendor_id: 9 }, matched: [{ meta: { vendor: true } }] }],
    ["supplier", { basket: { ...basket, vendor_orders }, type: OrderTypeCode.Fulfillment, items: items.map((entry) => ({ ...entry, product: { parent: entry.product } })) }],
  ]) {
    const mounted = open(overrides, route);
    try {
      await Vue.nextTick();
      assert.deepEqual(lines(mounted), plain, reader);
      assert.equal(mounted.target.querySelector(".b-order-cart-role__cell--data-table-group"), null, reader);
    } finally {
      mounted.app.unmount();
    }
  }
});

test("row identity falls back per identifier and the details get the recorded form choices", async () => {
  const [product, custom] = fixtures;
  const file = "https://example.test/fixture-upload.pdf";
  const imagePath = (digit) => `shops/1/valuations/1/options/${digit.repeat(64)}.webp`;
  const wrapImage = imagePath("a");
  const matteImage = imagePath("b");
  const customizableProduct = {
    ...custom.product,
    valuation: {
      structure: [
        custom.product.valuation.structure[0],
        { name: "enabled", title: "Gift wrap", type: "switch", false_title: "Plain packaging", option_images: { true: imagePath("c"), false: wrapImage } },
        { name: "quantity", title: "Extra copies", type: "number" },
        { name: "finishes", title: "Finishes", type: "select", multiple: true, selects: ["Matte", "Satin", "Gloss"], option_images: { Matte: matteImage, Satin: "https://example.test/untrusted.webp", Gloss: imagePath("d") } },
        { name: "artwork", title: "Artwork", type: "file" },
        { name: "emptyChoices", title: "Empty choices", type: "select", multiple: true },
      ],
    },
  };
  const items = [
    { ...product, variant: { ...product.variant, mpn: " " } },
    {
      ...custom, product: customizableProduct,
      preferences: { valuation: { text: " ", enabled: false, quantity: 0, finishes: ["Matte", "Satin"], artwork: file } },
    },
    {
      ...custom, id: 33, product: customizableProduct,
      preferences: { valuation: { text: " ", emptyChoices: [], removedField: "stale value" } },
    },
    {
      ...custom, id: 34, product: customizableProduct,
      preferences: { valuation: { enabled: "0" } },
    },
    {
      ...custom, id: 35, product: customizableProduct,
      preferences: { valuation: { enabled: true } },
    },
  ];
  const { app, target, instance } = mount({ isRolePanel: false, items });
  try {
    const rows = given("BOrderCartItemHeading");
    assert.deepEqual([rows.get(31).sku, rows.get(31).mpn], ["VARIANT-SKU", "PRODUCT-MPN"]);
    assert.deepEqual([31, 32, 33, 34, 35].map((id) => rows.get(id).valuation), [0, 4, 1, 1, 1], "Only answered questions are counted");
    await click(target.querySelector(".b-order-cart-table-modern__all"));
    const details = given("BOrderCartItemPanel");
    const answers_of = (id) => Object.fromEntries(details.get(id).valuation.map(({ title, choices }) => [title, choices.map(({ label, image }) => [label, image])]));
    const cdn = (path) => `/cdn-storage-public/${path}`;
    const plain = (value) => JSON.parse(JSON.stringify(value));
    const none = { Engraving: [], "Gift wrap": [], "Extra copies": [], Finishes: [], Artwork: [], "Empty choices": [] };
    const recorded = plain(answers_of(32));
    assert.deepEqual(Object.keys(recorded), Object.keys(none), "Every question of the form is listed, answered or not");
    assert.deepEqual(recorded["Gift wrap"], [["Plain packaging", cdn(wrapImage)]]);
    assert.deepEqual(recorded["Extra copies"].map(([label]) => label), ["0"]);
    assert.deepEqual(recorded.Finishes.map(([label, image]) => [label, image || null]), [["Matte", cdn(matteImage)], ["Satin", null]], "Only pictures from the form's own storage are shown");
    assert.deepEqual(recorded.Artwork.map(([label]) => label), ["process_center.modern.basket_customization_file"]);
    assert.deepEqual(plain(answers_of(33)).removedField.map(([label]) => label), ["stale value"]);
    assert.deepEqual(plain(answers_of(34))["Gift wrap"], [["Plain packaging", cdn(wrapImage)]], "Older orders stored a switch as text");
    assert.deepEqual(plain(answers_of(35))["Gift wrap"].map(([label]) => label), ["global.actions.yes"]);
    assert.equal(details.get(31).valuation.length, 0);

    instance.showCustomizeDetail(instance.items[1]);
    await Vue.nextTick();
    const dialog = target.querySelector('[role="dialog"]');
    const answers = new Map(Array.from(dialog.querySelectorAll(".b-order-cart-valuation__answers > div"), (field) =>
      [field.querySelector("dt").textContent.trim(), Array.from(field.querySelectorAll("dd"))]));
    assert.equal(answers.get("Gift wrap")[0].querySelector("bdi").textContent, "Plain packaging");
    assert.equal(answers.get("Extra copies")[0].textContent.trim(), "0");
    assert.deepEqual(answers.get("Finishes").map((answer) => answer.querySelector("bdi").textContent), ["Matte", "Satin"]);
    assert.equal(answers.get("Artwork")[0].textContent.trim(), "process_center.modern.basket_customization_file");
    assert.equal(answers.get("Empty choices")[0].textContent.trim(), "process_center.modern.basket_valuation_no_answer");
    assert.equal(dialog.textContent.includes(file), false);

    const thumbnail = dialog.querySelector(".b-order-cart-valuation__thumbnail");
    assert.equal(thumbnail.querySelector("img").getAttribute("src"), `/cdn-storage-public/${wrapImage}`);
    await click(thumbnail);
    const preview = target.querySelector('[aria-label="Plain packaging"][role="dialog"]');
    assert.equal(preview.querySelector("img").getAttribute("src"), thumbnail.querySelector("img").getAttribute("src"));
    await click(preview.querySelector(".b-order-cart-valuation__close"));
    assert.equal(target.querySelector('[aria-label="Plain packaging"][role="dialog"]'), null);
    thumbnail.querySelector("img").dispatchEvent(new document.defaultView.Event("error"));
    await Vue.nextTick();
    assert.equal(answers.get("Gift wrap")[0].querySelector(".b-order-cart-valuation__thumbnail"), null);
    assert.match(answers.get("Gift wrap")[0].textContent, /Plain packaging/);

    instance.showCustomizeDetail(instance.items[2]);
    await Vue.nextTick();
    assert.match(dialog.textContent, /removedField.*stale value/s);
  } finally {
    app.unmount();
  }
});

const vendorRoute = { params: { vendor_id: 9, vendor_order_id: 90 }, matched: [{ meta: { vendor: true } }] };

test("vendor header captions follow a live locale switch without changing native columns or selection", async () => {
  const locale = Vue.ref('en');
  const captions = {
    'product.title': ['global.basket_list.table.product_name', 'Product', 'محصول'],
    count: ['process_center.modern.basket_quantity', 'Qty', 'تعداد'],
    price: ['process_center.modern.basket_vendor_line_total', 'Vendor line total', 'مبلغ ردیف فروشنده'],
    'data-table-select': ['process_center.modern.fulfillment_availability', 'Availability', 'موجودی'],
  };
  const translate = key => {
    const caption = Object.values(captions).find(([name]) => key === name);
    return caption ? caption[locale.value === 'fa' ? 2 : 1] : key;
  };
  const mounted = mount({ isRolePanel: false }, {}, vendorRoute, translate);
  try {
    const columns = Array.from(mounted.instance.modern_headers, ({ key, sortable }) => ({ key, sortable }));
    const selected = Array.from(mounted.instance.getCheckedItems(), ({ id }) => id);
    const renderedCaption = key => mounted.target.querySelector(`.b-order-cart-role__cell--${key.replace('.', '-')} > .v-data-table__td-title`).textContent;
    for (const [key, [, english]] of Object.entries(captions)) assert.equal(renderedCaption(key), english);
    locale.value = 'fa';
    await Vue.nextTick();
    for (const [key, [, , persian]] of Object.entries(captions)) assert.equal(renderedCaption(key), persian);
    assert.deepEqual(Array.from(mounted.instance.modern_headers, ({ key, sortable }) => ({ key, sortable })), columns);
    assert.deepEqual(Array.from(mounted.instance.getCheckedItems(), ({ id }) => id), selected);
  } finally {
    mounted.app.unmount();
  }
});

test("vendor availability retains zero selections, native metadata and the exact vendor amount", async () => {
  const mounted = mount({ isRolePanel: false }, {}, vendorRoute);
  assert.equal(mounted.instance.modernVendorPanel, true);
  assert.ok(mounted.target.querySelector('.b-order-cart-table-modern--vendor'));
  assert.match(mounted.target.textContent, /Complete product title/);
  assert.equal(given("BOrderCartItemHeading").get(31).sku, "VARIANT-SKU");
  assert.equal(given("BOrderCartItemHeading").get(31).pricing, false, "Vendors do not get the customer's prices");
  assert.ok(calls.some(({ name, attrs }) => name === 'u-price' && attrs.amount === fixtures[0].vendor_price && attrs.currency === 'BTC'));
  await Vue.nextTick();
  const selected = mounted.target.querySelector('input[type="checkbox"]:checked');
  assert.ok(selected);
  selected.click();
  await Vue.nextTick();
  assert.equal(mounted.instance.getCheckedItems().length, 0);
  assert.equal(mounted.target.querySelector('input[type="checkbox"]:checked'), null);
  assert.equal(mounted.instance.items[0].vendor_price, fixtures[0].vendor_price);
  mounted.app.unmount();
});

test("vendor virtual and file orders show the vendor amount only and have no quantity to adjust", async () => {
  for (const type of ['VIRTUAL', 'FILE']) {
    const mounted = mount({ isRolePanel: false, basket: { id: 21, type, status: 'Payed', delivery_state: 'CheckQueue' } }, {}, vendorRoute);
    assert.equal(mounted.instance.modernVendorPanel, true);
    assert.equal(mounted.instance.can_set_count_adjustment, false);
    const amounts = calls.filter(({ name }) => name === 'u-price').map(({ attrs }) => attrs.amount);
    assert.ok(amounts.includes(fixtures[0].vendor_price));
    assert.ok(!amounts.includes(fixtures[0].price), `${type}: the customer's price stays out`);
    mounted.app.unmount();
  }
});

test("vendor signed quantity sheet preserves original/final quantities and its bounded VAPI payload", async () => {
  const originalAxios = context.axios, originalWindow = context.window;
  const writes = [];
  context.window = { ...originalWindow, VAPI: { PUT_MY_VENDOR_ORDER_ITEM_SET_COUNT_ADJUSTMENT: (...ids) => `/test/vendors/${ids.join('/')}/quantity` } };
  context.axios = { put: (url, body) => { writes.push({ url, body }); return Promise.resolve({ data: { item: { count_adjustment: body.count_adjustment } } }); } };
  const mounted = mount({ isRolePanel: false }, {}, vendorRoute);
  try {
    const state = mounted.instance, item = state.items[0];
    state.showCountAdjustmentDialog(item);
    state.count_adjustment_input = -0.75;
    await Vue.nextTick();
    const values = calls.filter(({ name }) => name === 'UTextDecimal').map(({ attrs }) => attrs.value);
    assert.ok(values.includes(2));
    assert.ok(values.includes(-0.75));
    assert.ok(values.includes(1.25));
    assert.match(mounted.target.textContent, /vendor_fulfillment\.original_quantity/);
    assert.match(mounted.target.textContent, /vendor_fulfillment\.final_quantity/);
    assert.equal(calls.findLast(({ name }) => name === 'UNumberInput').attrs.min, -2);
    state.setCountAdjustment();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(writes.length, 1);
    assert.equal(writes[0].url, '/test/vendors/9/90/31/quantity');
    assert.equal(writes[0].body.count_adjustment, -0.75);
    assert.equal(Object.keys(writes[0].body).length, 1);
    assert.equal(item.vendor_price, fixtures[0].vendor_price);
    assert.equal(item.count, 2);
    assert.equal(item.count_adjustment, -0.75);
  } finally {
    mounted.app.unmount();
    context.axios = originalAxios;
    context.window = originalWindow;
  }
});

test("vendor readonly, rejected, unpaid and sent states keep quantity writes unavailable", async () => {
  for (const change of [{ readonly: true }, { basket: { reject: 'OTHER' } }, { basket: { status: 'Open' } }, { basket: { delivery_state: 'SentOrder' } }]) {
    const overrides = { isRolePanel: false, ...change };
    if (change.basket) overrides.basket = { id: 21, type: 'PHYSICAL', status: 'Payed', delivery_state: 'CheckQueue', ...change.basket };
    const mounted = mount(overrides, {}, vendorRoute);
    assert.equal(mounted.instance.can_set_count_adjustment, false);
    mounted.instance.showCountAdjustmentDialog(mounted.instance.items[0]);
    mounted.instance.setCountAdjustment();
    assert.equal(mounted.instance.count_adjustment_dialog, false);
    assert.equal(mounted.instance.busy_set_count_adjustment, false);
    assert.equal(mounted.target.querySelector('input[type="checkbox"]'), null);
    mounted.app.unmount();
  }
});
