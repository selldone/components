import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import numeral from "numeral";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { JSDOM } from "jsdom";
import { select } from "d3-selection";
import { parse, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";
import createSankey from "../../../../ui/chart/sankey/svg/sankey.js";
import createChartFrame from "../../../../ui/chart/sankey/util/chartFrame.js";

// Exercise the real presentation model and currency mixin without a shop connection.
const repository = new URL("../../../../../", import.meta.url);
function evaluate(source, require) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: {
        esModuleInterop: false,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    { exports, require },
  );
  return exports;
}
const read = (path) => readFileSync(new URL(path, repository), "utf8");
const { Currency } = evaluate(
  read("core-js/enums/payment/Currency.ts"),
  (path) => ({ default: path }),
);
const { Basket } = evaluate(
  read("core-js/models/shop/order/basket/basket.model.ts"),
  (path) => ({ default: path }),
);
const { ProductType } = evaluate(
  read("core-js/enums/product/ProductType.ts"),
  (path) => (path.endsWith("/models") ? { Basket } : { default: path }),
);
const { TransactionStatus } = evaluate(
  read("core-js/enums/payment/TransactionStatus.ts"),
  (path) => ({ default: path }),
);
const objectHelpers = {
  isObject: (value) => value !== null && typeof value === "object",
  isString: (value) => typeof value === "string",
};
const { CurrencyHelper } = evaluate(
  read("core-js/helper/currency/CurrencyHelper.ts"),
  (path) => {
    if (path.includes("/Currency")) return { Currency };
    if (path === "lodash-es") return objectHelpers;
    return {};
  },
);
const currencyMixin = evaluate(
  read("components-vue/mixin/currency/CurrencyMixin.ts"),
  (path) => {
    if (path.includes("/Currency")) return { Currency };
    if (path === "@selldone/core-js/helper") return { CurrencyHelper };
    if (path === "lodash-es") return objectHelpers;
    if (path === "numeral") return { default: numeral };
    return {};
  },
).default;
const file = new URL("./BOrderDashboardPayment.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"));
assert.deepEqual(errors, []);
const template = compileTemplate({
  source: descriptor.template.content,
  filename: file.pathname,
  id: "payment-sankey-test",
});
assert.deepEqual(template.errors, []);
for (const block of descriptor.styles) {
  const result = await compileStyleAsync({
    source: block.content,
    filename: file.pathname,
    id: "payment-sankey-test",
    scoped: block.scoped,
    preprocessLang: block.lang,
  });
  assert.deepEqual(result.errors, []);
}
const component = evaluate(descriptor.script.content, (path) => {
  if (path.endsWith("/CurrencyMixin.ts")) return { default: currencyMixin };
  if (path.endsWith("/CurrencyHelper")) return { CurrencyHelper };
  if (path.endsWith("/Currency")) return { Currency };
  if (path.endsWith("/ProductType")) return { ProductType };
  if (path.endsWith("/TransactionStatus")) return { TransactionStatus };
  if (path.endsWith("/core/sankey.js")) return { default: () => ({}) };
  if (path === "@selldone/core-js")
    return {
      Basket,
      Bill: { Status: {} },
      ShopOptionsHelper: { GetCheckout: () => ({}) },
    };
  return { default: {} };
}).default;
function fixture(overrides = {}, modern = true, translate = (key) => key === "global.currency.IRR_alt" ? "Toman" : key) {
  const order = {
    price: 100,
    discount: 0,
    delivery_price: 0,
    tax: 5,
    tax_shipping: 0,
    currency: "USD",
    items: [],
    gift_cards: [],
    payment: { amount: 100 },
    ...overrides,
  };
  if (order.bills) {
    // The application installs this Array extension; sorting does not change the paid sum.
    Object.defineProperty(order.bills, "sortByKey", {
      value: () => order.bills,
    });
  }
  const state = {
    modern,
    order,
    shop: {},
    $vuetify: { display: { xs: false } },
    $t: translate,
    ...objectHelpers,
  };
  for (const mixin of component.mixins) {
    for (const [name, method] of Object.entries(mixin.methods ?? {}))
      state[name] = method.bind(state);
  }
  // Isolate the saved user preference; real formatting must still use the order's currency.
  state.GetUserSelectedCurrency = () => Currency.EUR;
  for (const [name, method] of Object.entries(component.methods))
    state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed)) {
    if (name !== "payment_sankey_data")
      Object.defineProperty(state, name, { get: () => getter.call(state) });
  }
  state.payment_sankey_data =
    component.computed.payment_sankey_data.call(state);
  return state;
}
const name = (key) => `global.commons.${key}`;
const numericLinks = (data) =>
  Array.from(data.links, ({ source, target, value }) => ({
    source,
    target,
    value,
  }));
const node = (data, key) => data.nodes.find((item) => item.name === name(key));
const incentives = {
  discount: 25,
  delivery_price: 15,
  tax: -2,
  tax_shipping: -1,
  discount_order: { amount_discount: 4 },
  coupon_order: { amount_discount: 3 },
  club_order: { amount_discount: 2 },
  lottery_order: { amount_discount: 1 },
  offer_orders: [{ amount_discount: 2 }],
  items: [{ cross_dis: 5 }],
};
for (const values of [
  { price: 0, tax: 0, payment: null },
  { delivery_price: 10, tax_shipping: 2 },
  { ...incentives, payment: null },
  incentives,
  {
    payment: { amount: 999 },
    bills: [
      { id: 1, payment: { amount: 40 } },
      { id: 2, payment: { amount: 60 } },
      { id: 3 },
    ],
    gift_cards: [{ amount: 7 }, { amount: 3 }],
  },
  { payment: { amount: 10 }, tax: 20 },
  { payment: { amount: -10 }, tax: -2 },
]) {
  const state = fixture(values);
  const legacy = state.payment_sankey_data;
  const before = JSON.stringify(legacy);
  const shown = state.payment_sankey_chart_data;
  assert.deepEqual(
    numericLinks(shown),
    numericLinks(legacy),
    "Presentation preserves every endpoint and numeric link, including existing negative values",
  );
  assert.deepEqual(
    Array.from(shown.nodes, (item) => item.name),
    Array.from(legacy.nodes, (item) => item.name),
  );
  assert.equal(
    JSON.stringify(legacy),
    before,
    "The legacy graph is never recolored or annotated in place",
  );
  for (const link of shown.links) {
    const target = shown.nodes.find((item) => item.name === link.target);
    assert.equal(link.sourceColor, target.color);
    assert.equal(link.targetColor, target.color);
  }
  state.modern = false;
  assert.equal(
    state.payment_sankey_chart_data,
    legacy,
    "Legacy callers receive their original graph object",
  );
}
const unpaid = fixture({ price: 0, tax: 0, payment: null });
assert.equal(unpaid.payment_sankey_data.links[0].value, 0.001);
assert.equal(
  node(unpaid.payment_sankey_chart_data, "items").amount,
  0,
  "Layout epsilon is excluded from displayed amounts",
);
const paid = fixture({ delivery_price: 10, tax_shipping: 2 });
assert.equal(node(paid.payment_sankey_chart_data, "payment").amount, 100);
assert.equal(node(paid.payment_sankey_chart_data, "you").amount, 93);
assert.equal(
  node(
    fixture({ payment: { amount: 10 }, tax: 20 }).payment_sankey_chart_data,
    "you",
  ).amount,
  0,
);
const optional = fixture(incentives).payment_sankey_chart_data;
for (const [key, amount] of Object.entries({
  tax: 2,
  shipping_tax: 1,
  delivery: 15,
  discount: 8,
  discount_code: 4,
  coupon: 3,
  club: 2,
  lottery: 1,
  cross_sell: 5,
  incentives: 23,
})) {
  assert.equal(node(optional, key).amount, amount);
}
const bills = fixture({
  payment: { amount: 999 },
  bills: [{ payment: { amount: 40 } }, { payment: { amount: 60 } }],
  gift_cards: [{ amount: 10 }],
});
assert.equal(bills.total_payed, 110);
assert.equal(node(bills.payment_sankey_chart_data, "payment").amount, 110);

// Historical POS records can contain a payment in a different currency.
const posMixedAmounts = {
  type: "POS",
  currency: "IRR",
  price: 11779000,
  discount: 1221000,
  tax: 0,
  payment: { amount: 100.5, currency: "GBP", risk: 0, livemode: true },
  discount_order: { amount_discount: 650000 },
  coupon_order: { amount_discount: 51000 },
  club_order: { amount_discount: 520000 },
};
const posMixed = fixture(posMixedAmounts);
assert.equal(posMixed.has_payment_currency_mismatch, true);
assert.equal(posMixed.total_payed, null, "Never add amounts across recorded currencies");
const composition = posMixed.payment_sankey_chart_data;
assert.equal(node(composition, "items").amount, 13000000);
assert.equal(node(composition, "incentives").amount, 1221000);
assert.equal(composition.nodes.find((item) => item.name === "process_center.modern.flow_order_total").amount, 11779000);
assert.equal(node(composition, "payment"), undefined);
assert.equal(node(composition, "you"), undefined);
assert.deepEqual(numericLinks(composition), [
  { source: name("items"), target: "process_center.modern.flow_order_total", value: 11779000 },
  { source: name("items"), target: name("incentives"), value: 1221000 },
  { source: name("incentives"), target: name("discount_code"), value: 650000 },
  { source: name("incentives"), target: name("coupon"), value: 51000 },
  { source: name("incentives"), target: name("club"), value: 520000 },
]);
assert.equal(posMixed.formatSankeyAmount(node(composition, "items").amount), "Toman1,300,000");
assert.equal(posMixed.order.payment.amount, 100.5);
assert.equal(posMixed.order.payment.currency, "GBP", "Keep the actual payment currency and amount untouched");
for (const values of [
  { payment: { amount: 0, currency: "GBP" } },
  { gift_cards: [{ amount: 1, currency: "EUR" }] },
  { bills: [{ payment: { amount: 1, currency: "GBP" } }] },
  { payment: { amount: 1, currency: "GBP" }, bills: [{ payment: { amount: 100, currency: "USD" } }] },
  { bills: [{ gift_cards: [{ amount: 1, currency: "GBP" }] }] },
]) {
  const mixed = fixture(values);
  assert.equal(mixed.has_payment_currency_mismatch, true);
  assert.equal(mixed.total_payed, null);
  assert.equal(node(mixed.payment_sankey_chart_data, "payment"), undefined);
}
assert.equal(fixture({ payment: { amount: 100, currency: "USD" }, gift_cards: [{ amount: 2, currency: "USD" }] }).total_payed, 102);
const taxedMixed = fixture({ payment: { amount: 1, currency: "GBP" }, tax: 5, tax_shipping: 2 });
assert.equal(taxedMixed.payment_sankey_chart_data.nodes.find((item) => item.name === "process_center.modern.flow_order_total").amount, 107);
assert.equal(node(taxedMixed.payment_sankey_chart_data, "tax").amount, 5);
assert.equal(node(taxedMixed.payment_sankey_chart_data, "shipping_tax").amount, 2);
assert.equal(node(fixture({ payment: { amount: 1, currency: "GBP" }, tax_included: true }).payment_sankey_chart_data, "tax"), undefined);

// Height follows the visible fan-in/fan-out, never money or purchased-unit counts.
const simpleFlow = fixture({ tax: 0 });
assert.equal(simpleFlow.payment_sankey_height, 120);
assert.equal(fixture().payment_sankey_height, 152);
assert.equal(fixture({ payment: { amount: 10 }, tax: 20 }).payment_sankey_height, 120,
  "A zero-value You branch removed by the renderer needs no extra space");
assert.equal(fixture(incentives).payment_sankey_height, 408);
assert.equal(fixture({ ...incentives, payment: null }).payment_sankey_height, 408,
  "Unpaid input branches need the same room as paid output branches");
assert.equal(fixture({ payment: { amount: 1000000 }, tax: 0, items: [{ count: 10000 }] }).payment_sankey_height, 120);
assert.equal(simpleFlow.payment_sankey_chart_data.size.height, 76,
  "D3 receives the target plot height independently of Vue's style-patch timing");
simpleFlow.$vuetify.display.xs = true;
assert.equal(simpleFlow.payment_sankey_height, 144);
assert.equal(simpleFlow.payment_sankey_chart_data.size.height, 100);
const manyBranches = fixture();
manyBranches.payment_sankey_data = {
  nodes: [{ name: "root" }, ...Array.from({ length: 20 }, (_, i) => ({ name: `branch-${i}` }))],
  links: Array.from({ length: 20 }, (_, i) => ({ source: "root", target: `branch-${i}`, value: 1 })),
};
assert.equal(manyBranches.payment_sankey_height, 420, "Keep embedded charts bounded");
assert.equal(fixture({}, false).payment_sankey_chart_data.size, undefined);

// Resize the native frame and SVG while the DOM still reports its old size.
const flowDom = new JSDOM('<div id="flow"></div>', { pretendToBeVisual: true });
flowDom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 600, height: 999 });
const flowRoot = flowDom.window.document.getElementById("flow");
const flowFrame = createChartFrame().legendEnabled(false).breadcrumbsEnabled(false)
  .padding(0).chartPadding(0).size((data) => data.size);
const flowRenderer = createSankey();
fixture().configurePaymentSankey({ sankey: () => flowRenderer });
for (const values of [incentives, { tax: 0 }, {}, { ...incentives, payment: null }, posMixedAmounts]) {
  const flow = fixture(values);
  select(flowRoot).datum(flow.payment_sankey_chart_data).call(flowFrame);
  const graphRoot = flowRoot.querySelector('.d2b-chart-container');
  select(graphRoot).datum(flow.payment_sankey_chart_data)
    .call(flowRenderer.size(graphRoot.__size__));
  assert.equal(flowRoot.querySelector('.d2b-chart-frame').style.height,
    `${flow.payment_sankey_height - 44}px`);
  const renderedNodes = [...flowRoot.querySelectorAll('.d2b-sankey-node')];
  assert(renderedNodes.length > 0);
  for (const renderedNode of renderedNodes) {
    assert(Number.isFinite(renderedNode.__data__.y0));
    assert(renderedNode.__data__.y1 <= flow.payment_sankey_height - 44 + 0.001);
    assert(renderedNode.__data__.y1 - renderedNode.__data__.y0 <= 76.001,
      "Main bands stay compact while new branches receive their own spacing");
  }
  const columns = Map.groupBy(renderedNodes, (node) => node.__data__.x0);
  for (const column of columns.values()) {
    const centers = column.map(({ __data__: node }) => (node.y0 + node.y1) / 2)
      .sort((a, b) => a - b);
    for (let i = 1; i < centers.length; i++) {
      assert(centers[i] - centers[i - 1] >= 28,
        "Adjacent branch labels and values retain readable vertical separation");
    }
  }
}

// A 219px mobile plot uses two columns while the exact disclosure retains the subtotal.
const englishComposition = {
  "global.commons.items": "Items",
  "global.commons.incentives": "Incentives",
  "global.commons.discount_code": "Discount code",
  "global.commons.coupon": "Coupon",
  "global.commons.club": "Club",
  "process_center.modern.flow_order_total": "Order total",
  "global.currency.IRR_alt": "Toman",
};
const narrowMixed = fixture(posMixedAmounts, true, (key) => englishComposition[key] || key);
narrowMixed.$vuetify.display.xs = true;
const narrowData = narrowMixed.payment_sankey_chart_data;
assert(narrowMixed.payment_sankey_data.nodes.some((item) => item.name === "Incentives"));
assert(narrowData.valueNodes.some((item) => item.name === "Incentives" && item.amount === 1221000));
assert.equal(narrowData.nodes.some((item) => item.name === "Incentives"), false);
assert(narrowData.links.every((item) => item.source === "Items"));
const narrowRoot = flowDom.window.document.createElement("div");
const narrowRenderer = createSankey();
narrowMixed.configurePaymentSankey({ sankey: () => narrowRenderer });
select(narrowRoot).datum(narrowData).call(narrowRenderer.size({ width: 219, height: narrowMixed.payment_sankey_height - 44 }));
const narrowNodes = [...narrowRoot.querySelectorAll(".d2b-sankey-node")];
assert.equal(new Set(narrowNodes.map((item) => item.__data__.x0)).size, 2);
const labelBoxes = narrowNodes.map((element) => {
  const datum = element.__data__;
  const text = element.querySelector("text");
  const x = datum.x0 + Number(text.getAttribute("x"));
  // A conservative 7px character advance at the native 11px label size.
  const width = datum.label.length * 7;
  return { x: x - (text.classList.contains("d2b-text-anchor-end") ? width : 0),
    y: datum.y0 + Number(text.getAttribute("y")), width };
});
for (let i = 0; i < labelBoxes.length; i++) {
  for (let j = i + 1; j < labelBoxes.length; j++) {
    const a = labelBoxes[i], b = labelBoxes[j];
    assert(Math.abs(a.y - b.y) >= 20 || a.x + a.width <= b.x || b.x + b.width <= a.x,
      "Mobile branch labels occupy separate rows or non-overlapping columns");
  }
}

// Real CurrencyMixin precision, symbols, alternative units and merchant placement rules.
const money = fixture();
assert.equal(money.formatSankeyAmount(1234.5), "$1,234.50");
assert.equal(money.formatSankeyAmount(0), "$0.00");
assert.equal(money.formatSankeyAmount(-12.5), "$-12.50");
money.order.currency = "BTC";
assert.equal(money.formatSankeyAmount(0.123456), "₿0.123456");
money.order.currency = "IRR";
assert.equal(money.formatSankeyAmount(12340), "Toman1,234");
money.shop.theme = { reverse_currency: true };
assert.equal(money.formatSankeyAmount(12340), "1,234 Toman");

const modernRenderer = createSankey();
paid.configurePaymentSankey({ sankey: () => modernRenderer });
assert.equal(modernRenderer.sankey().nodeWidth(), 7);
assert.equal(modernRenderer.sankey().nodePadding(), 32);
assert.equal(modernRenderer.sankey().nodeSort(), null);
assert.equal(modernRenderer.nodeDraggableY()({}), true);
assert.equal(
  modernRenderer.nodeValueLabel()(
    node(paid.payment_sankey_chart_data, "payment"),
  ),
  "$100.00",
);
const legacyRenderer = createSankey();
fixture({}, false).configurePaymentSankey({ sankey: () => legacyRenderer });
assert.equal(legacyRenderer.nodeValueLabel()({ amount: 100 }), null);
assert.equal(legacyRenderer.sankey().nodePadding(), 7);

const compiledRender = evaluate(template.code, (path) =>
  path === "vue" ? Vue : "/static/user.svg",
).render;

const taxFile = new URL("../../payment/row/tax/BOrderPaymentRowTax.vue", import.meta.url);
const taxBreakdown = parse(readFileSync(taxFile, "utf8")).descriptor;
const taxTemplate = compileTemplate({
  source: taxBreakdown.template.content,
  filename: taxFile.pathname,
  id: "payment-tax-details-test",
});
assert.deepEqual(taxTemplate.errors, []);
const taxRow = {
  ...evaluate(taxBreakdown.script.content, () => ({ default: { render: () => null } })).default,
  render: evaluate(taxTemplate.code, () => Vue).render,
};

async function paymentScreen(
  overrides = {},
  {
    modern = true,
    role = false,
    vendor = false,
    brokenAvatars = false,
    codEnable = false,
    fulfillment = false,
    orderRoute = false,
    shopRoute = 2,
    openTaxDetails = false,
    shopGateways = [],
    activeShopId = 2,
    accountingAccess = false,
  } = {},
) {
  const order = {
    id: 17,
    type: ProductType.PHYSICAL.code,
    status: "Payed",
    delivery_state: "OrderConfirm",
    price: 100,
    discount: 0,
    delivery_price: 0,
    tax: 5,
    tax_shipping: 0,
    currency: "USD",
    items: [],
    gift_cards: [],
    transactions_pending: [],
    payment: {
      amount: 100,
      currency: "USD",
      status: "Succeeded",
      livemode: true,
      risk: 0,
    },
    ...overrides,
  };
  const passthrough = {
    inheritAttrs: false,
    setup:
      (_, { slots, attrs }) =>
      () =>
        Vue.h("div", attrs, [
          slots.title?.(),
          slots.actions?.(),
          slots.default?.(),
        ]),
  };
  const button = {
    inheritAttrs: false,
    props: ["to"],
    setup:
      (props, { attrs, slots }) =>
      () =>
        Vue.h(
          props.to ? "a" : "button",
          {
            ...attrs,
            "data-route": props.to ? JSON.stringify(props.to) : undefined,
          },
          slots.default?.(),
        ),
  };
  const components = Object.fromEntries(
    Object.keys(component.components).map((key) => [
      key,
      { render: () => null },
    ]),
  );
  components.UWidgetHeader = passthrough;
  components.UPaymentRiskIndicator = {
    props: ["risk"],
    setup: (props) => () =>
      Vue.h("output", { "data-risk": String(props.risk) }, String(props.risk)),
  };
  components.BOrderPaymentRowTax = taxRow;
  components.BOrderPaymentTable = {
    props: ["taxDetailsOutsideLedger"],
    setup: (props) => () => Vue.h("div", { "data-external-tax-details": String(props.taxDetailsOutsideLedger) }),
  };
  // The invoice picker and the credit note request have separate native flow tests.
  components.BProcessCenterPrintReceiptButton = {
    props: ["basket", "pos"],
    setup: (props, { slots }) => () => Vue.h("div", { "data-invoice": props.pos ? "pos" : "online" },
      slots.activator?.({ props: { "data-order-id": props.basket.id } })),
  };
  components.BOrderCreditNotes = {
    props: { shopId: Number, orderId: Number, embedded: Boolean },
    setup: (props) => () => Vue.h("div", {
      "data-credit-note-order": `${props.shopId}:${props.orderId}`,
      "data-embedded": String(props.embedded),
    }),
  };
  const app = Vue.createSSRApp(
    {
      ...component,
      components,
      render: compiledRender,
      data() { return { ...component.data.call(this), tax_details_open: openTaxDetails }; },
      methods: {
        ...component.methods,
        GetUserSelectedCurrency: () => Currency.EUR,
        getUserAvatar: (id) => `/avatar/${id}.png`,
        getShopImagePath: (path) => (path ? `/gateway/${path}` : undefined),
        getLocalTimeString: (value) => value ?? "",
        getFromNowString: (value) => value ?? "",
      },
    },
    {
      order,
      modern,
      isRolePanel: role,
      isFulfillment: fulfillment,
      codEnable,
      shop: { id: 2, shop_gateways: shopGateways, accounts: [] },
    },
  );
  const image = {
    inheritAttrs: false,
    props: ["src", "alt"],
    setup:
      (props, { slots }) =>
      () =>
        brokenAvatars
          ? Vue.h("span", { "data-image-error": props.src }, slots.error?.())
          : Vue.h("img", { src: props.src, alt: props.alt }),
  };
  const special = {
    "v-btn": button,
    "router-link": button,
    "v-dialog": { setup: () => () => null },
    "v-img": image,
    "v-table": { setup: (_, { slots }) => () => Vue.h("table", slots.default?.()) },
    "u-price": {
      props: ["amount", "currency"],
      setup: (props) => () => Vue.h("bdi", { amount: props.amount, currency: props.currency }, String(props.amount)),
    },
  };
  const names = new Set([
    ...Array.from(
      (template.code + taxTemplate.code).matchAll(/resolveComponent\("([^"]+)"/g),
      (match) => match[1],
    ),
    ...Object.keys(special),
  ]);
  for (const name of names) app.component(name, special[name] ?? passthrough);
  app.directive("copy", { getSSRProps: () => ({}) });
  app.provide("$shop", { id: 2 });
  Object.assign(app.config.globalProperties, {
    $t: (key) => key,
    $tm: () => [],
    getShop: () => ({ id: activeShopId }),
    readShopAccess: (region) => region === "ACCOUNTING" && accountingAccess,
    $route: {
      params: { shop_id: shopRoute, ...(vendor ? { vendor_id: 9 } : {}), ...(orderRoute ? { basket_id: orderRoute === true ? "17" : orderRoute } : {}) },
      matched: [{ meta: { vendor } }],
    },
    $vuetify: { display: { smAndDown: false, xs: false } },
    require: () => "/static/user.svg",
    getProductImage: () => "/static/product.svg",
    numeralFormat: (value, format) => numeral(value).format(format),
    ...objectHelpers,
  });
  return new JSDOM(await renderToString(app)).window.document;
}

const taxSection = ".b-order-payment__tax-documents";
for (const type of [ProductType.PHYSICAL, ProductType.FILE, ProductType.VIRTUAL, ProductType.SERVICE, ProductType.SUBSCRIPTION]) {
  const document = await paymentScreen({ type: type.code }, { orderRoute: true });
  assert.ok(document.querySelector(`${taxSection} [data-invoice='online'] button[data-order-id='17']`), type.code);
  assert.ok(document.querySelector(`${taxSection} [data-credit-note-order='2:17'][data-embedded='true']`), type.code);
  assert.ok(document.querySelector("[data-external-tax-details='true']"), type.code);
}
const posInvoice = await paymentScreen({ type: "POS" }, { orderRoute: true });
assert.ok(posInvoice.querySelector(`${taxSection} [data-invoice='pos']`));
assert.equal(posInvoice.querySelector("[data-credit-note-order]"), null);
for (const [type, context] of [
  ["AVO", { orderRoute: true }], ["HYP", { orderRoute: true }],
  [ProductType.PHYSICAL.code, { orderRoute: true, fulfillment: true }],
  [ProductType.PHYSICAL.code, { orderRoute: true, role: true }],
  [ProductType.PHYSICAL.code, { orderRoute: true, vendor: true }],
  [ProductType.PHYSICAL.code, { orderRoute: "18" }],
  [ProductType.PHYSICAL.code, { orderRoute: true, shopRoute: 3 }],
]) {
  const document = await paymentScreen({ type }, context);
  assert.ok(document.querySelector(taxSection), type);
  assert.equal(document.querySelector("[data-invoice]"), null, type);
  assert.equal(document.querySelector("[data-credit-note-order]"), null, type);
}
const legacyTax = await paymentScreen({}, { modern: false, orderRoute: true });
assert.equal(legacyTax.querySelector(taxSection), null);
assert.ok(legacyTax.querySelector("[data-credit-note-order='2:17'][data-embedded='false']"));
assert.ok(legacyTax.querySelector("[data-external-tax-details='false']"));
const notRecorded = await paymentScreen({ type: "HYP", tax: null, tax_shipping: "0.00" });
assert.equal(notRecorded.querySelector(taxSection), null);
const taxSnapshots = { type: "HYP", tax: null, tax_shipping: 0.6, items: [
  { id: 20, product_id: 2, tax: { amount: null, shipping: 0.6, tax_rate: null } },
  { id: 21, product_id: 3, tax: { amount: 0, tax_rate: 0, included: false } },
] };
const taxCollapsed = await paymentScreen(taxSnapshots);
assert.ok(taxCollapsed.querySelector(`${taxSection} details > summary`));
assert.equal(taxCollapsed.querySelector(`${taxSection} details table`), null);
const taxExpanded = await paymentScreen(taxSnapshots, { openTaxDetails: true });
const cells = taxExpanded.querySelectorAll(`${taxSection} details table table tbody > tr`);
assert.equal(cells[0].cells[1].textContent.trim(), "—");
assert.equal(cells[0].cells[2].textContent.trim(), "—");
assert.equal(cells[1].cells[1].textContent.trim(), "0%");
assert.equal(cells[1].cells[2].textContent.trim(), "0");
assert.equal(taxExpanded.querySelector(`${taxSection} dl bdi`).textContent, "0.6");

const buyer = {
  id: 11,
  name: "Same name",
  email: "buyer@example.test",
  phone: "1100",
};
const customer = {
  id: 42,
  user_id: 22,
  name: "Same name",
  email: "customer@example.test",
  phone: "2200",
};
const identities = { buyer, customer, customer_id: 42 };
const profiles = (document) =>
  document.querySelectorAll(".b-order-payment__identity a[data-route]");
const full = await paymentScreen(identities);
const [customerProfile] = profiles(full);
assert.equal(profiles(full).length, 1);
assert.equal(customerProfile.getAttribute("aria-label"), "process_center.modern.open_customer_profile");
assert.deepEqual(JSON.parse(customerProfile.getAttribute("data-route")), {
  name: "BPageCustomerDashboard",
  params: { customer_id: 42 },
});
assert.equal(customerProfile.getAttribute("target"), "_blank");
assert.equal(customerProfile.getAttribute("rel"), "noopener noreferrer");
for (const identity of ["buyer", "customer"]) {
  const help = full.querySelector(`button[aria-label="global.commons.${identity}"]`);
  assert.ok(help.closest("small").textContent.includes(`global.commons.${identity}`));
  assert.ok(help.textContent.includes(`process_center.modern.${identity}_profile_help`));
}
for (const id of [11, 22])
  assert(full.querySelector(`img[src="/avatar/${id}.png"]`));
assert.equal(
  (full.body.textContent.match(/Same name/g) ?? []).length,
  2,
  "Modern buyer and customer names remain readable even when identical",
);
for (const restrictions of [{ role: true }, { vendor: true }]) {
  assert.equal(
    profiles(await paymentScreen(identities, restrictions)).length,
    0,
  );
}
assert.equal(
  profiles(await paymentScreen({ buyer })).length,
  0,
  "A buyer user ID never becomes a shop customer route",
);
const customerOnly = await paymentScreen({ customer, customer_id: 42 });
assert.equal(profiles(customerOnly).length, 1);
assert.equal(
  customerOnly.body.textContent.includes("global.commons.guest"),
  false,
);
assert(customerOnly.querySelector('img[src="/avatar/22.png"]'));
const guest = await paymentScreen({ guest_email: "guest@example.test" });
assert(guest.body.textContent.includes("global.commons.guest"));
assert(guest.body.textContent.includes("guest@example.test"));
assert(guest.querySelector('img[src="/static/user.svg"]'));
assert.equal(guest.querySelector('button[aria-label="global.commons.buyer"]'), null);
const missingAvatar = await paymentScreen({
  customer: { ...customer, user_id: null },
  customer_id: 42,
});
assert.equal(missingAvatar.querySelectorAll('img[src^="/avatar/"]').length, 0);
assert(missingAvatar.body.textContent.includes("person_outline"));
const failedAvatar = await paymentScreen(identities, { brokenAvatars: true });
assert.equal(failedAvatar.querySelectorAll("[data-image-error]").length, 2);
assert.equal(
  (failedAvatar.body.textContent.match(/person_outline/g) ?? []).length,
  2,
);
for (const risk of [0, 45, null, undefined]) {
  const document = await paymentScreen({
    payment: {
      amount: 100,
      currency: "USD",
      status: "Succeeded",
      livemode: true,
      risk,
    },
  });
  assert.equal(
    document.querySelectorAll("output[data-risk]").length,
    risk == null ? 0 : 1,
  );
  if (risk != null)
    assert.equal(
      document.querySelector("output[data-risk]").textContent,
      String(risk),
    );
  assert(
    document.body.textContent.includes(
      risk == null
        ? "process_center.modern.risk_not_recorded"
        : "process_center.modern.risk_review",
    ),
  );
}
const gateway = {
  name: "Sample provider",
  logo: "sample.svg",
  code: "SAMPLE-USD",
  enable: true,
  currency: "USD",
};
const paidThroughGateway = {
  payment: {
    amount: 100,
    currency: "USD",
    status: "Succeeded",
    livemode: true,
    gateway,
  },
};
const gatewayAccess = {
  orderRoute: true,
  accountingAccess: true,
  shopGateways: [{ gateway, enable: true }],
};
const withGateway = await paymentScreen(paidThroughGateway, gatewayAccess);
const providerSelector = ".b-order-payment__gateway-provider";
const provider = withGateway.querySelector(`a${providerSelector}`);
assert.deepEqual(JSON.parse(provider.dataset.route), {
  name: "BPageGatewayDashboard",
  params: { shop_id: 2, gateway_code: gateway.code },
});
assert.equal(provider.target, "_blank");
assert.equal(provider.rel, "noopener noreferrer");
assert.equal(provider.getAttribute("aria-label"), "process_center.modern.open_gateway_dashboard");
assert.equal(provider.querySelector("img").getAttribute("src"), "/gateway/sample.svg");
for (const restrictions of [
  { accountingAccess: false },
  { activeShopId: 3 },
  { shopRoute: 3 },
  { role: true },
  { vendor: true },
  { fulfillment: true },
  { shopGateways: [] },
]) {
  const document = await paymentScreen(paidThroughGateway, { ...gatewayAccess, ...restrictions });
  assert.equal(document.querySelector(providerSelector).tagName, "DIV");
  assert(document.querySelector(providerSelector).textContent.includes(gateway.name));
}
const disabledGateway = { ...gateway, enable: false };
const withDisabledGateway = await paymentScreen(
  { payment: { ...paidThroughGateway.payment, gateway: disabledGateway } },
  { ...gatewayAccess, shopGateways: [{ gateway: disabledGateway, enable: false }] },
);
assert(withDisabledGateway.querySelector(`a${providerSelector}`), "Configured disabled gateways still have an overview");
assert(withGateway.body.textContent.includes("SAMPLE-USD"));
assert(withGateway.body.textContent.includes("global.commons.online"));
assert(
  withGateway
    .querySelector('span[tabindex="0"]')
    ?.textContent.includes("global.commons.online"),
  "The gateway-status explanation remains reachable by keyboard focus",
);
assert(
  withGateway.body.textContent.includes(
    "process_center.modern.gateway_enabled",
  ),
);
const withoutCode = await paymentScreen({
  payment: {
    amount: 100,
    currency: "USD",
    status: "Succeeded",
    gateway: { ...gateway, code: null, enable: false },
  },
});
assert.equal(
  withoutCode.body.textContent.includes("process_center.modern.gateway_code"),
  false,
);
assert(
  withoutCode.body.textContent.includes(
    "process_center.modern.gateway_disabled",
  ),
);
const oldScreen = await paymentScreen(identities, { modern: false });
assert.equal(profiles(oldScreen).length, 0);
assert.equal((oldScreen.body.textContent.match(/Same name/g) ?? []).length, 1);
assert.equal(
  oldScreen.body.textContent.includes("process_center.modern.risk_review"),
  false,
);
const posScreen = await paymentScreen({
  ...posMixedAmounts,
  payment: { ...posMixedAmounts.payment, gateway: { ...gateway, cash: true, currency: "GBP" } },
});
assert(posScreen.querySelector(".b-order-payment--pos"));
assert(posScreen.querySelector(".b-order-payment__recorded-payment").textContent.includes("GBP"));
assert(posScreen.querySelector(".b-order-payment__recorded-payment [currency='GBP'][amount='100.5']"),
  "The recorded payment fact uses the payment currency, independently of the order currency");
assert(posScreen.querySelector(".b-order-payment__currency-notice").textContent.includes("process_center.modern.payment_currency_mismatch"));
assert(posScreen.querySelector(".b-order-payment__flow-heading h3").textContent.includes("process_center.modern.order_composition"));
assert(posScreen.body.textContent.includes("process_center.modern.pos_payment_review"));
assert.equal(posScreen.querySelectorAll(".b-order-payment__check").length, 0,
  "Cash records without a transaction identifier do not get a Check action");
assert.equal(full.querySelectorAll(".b-order-payment__currency-notice").length, 0);

// Cash on delivery: confirmation unlocks once the order is delivered; POS orders confirm at any time.
const codStages = [
  ["CheckQueue", ["success", "warning", "neutral", "neutral"]],
  ["PreparingOrder", ["success", "warning", "neutral", "neutral"]],
  ["SentOrder", ["success", "success", "warning", "neutral"]],
  ["ToCustomer", ["success", "success", "success", "warning"]],
];
for (const [delivery_state, tones] of codStages) {
  const cod = fixture({ type: ProductType.PHYSICAL.code, status: "COD", payment: null, delivery_state });
  assert.equal(cod.cod_locked, delivery_state !== "ToCustomer", delivery_state);
  assert.deepEqual([...cod.cod_flow.nodes].map((step) => step.outcome.tone), tones, delivery_state);
  assert.deepEqual([...cod.cod_flow.nodes].map((step) => step.id), ["placed", "ship", "delivered", "confirm"]);
}
assert.equal(fixture({ type: "POS", status: "COD", payment: null, delivery_state: "CheckQueue" }).cod_locked, false);
const codOrder = {
  id: 7,
  status: "COD",
  payment: null,
  delivery_state: "CheckQueue",
  transactions_pending: [{ status: "RequireAction", cod: true, unique_id: null, name: "Cash on delivery", gateway_code: "cod_usd" }],
};
const codLocked = await paymentScreen(codOrder, { codEnable: true });
const lockedAction = codLocked.querySelector(".b-order-payment__cod-trigger > button");
assert(lockedAction.hasAttribute("disabled"), "The COD confirmation stays disabled before delivery");
assert.equal(lockedAction.getAttribute("variant"), "outlined");
assert.equal(lockedAction.classList.contains("sd-modern-button--x-large"), false);
const lockedReason = codLocked.querySelector(".b-order-payment__cod-action > .sd-modern-status");
assert.equal(lockedAction.getAttribute("aria-describedby"), lockedReason.id, "The visible reason describes the disabled button");
assert(lockedReason.textContent.includes("process_center.modern.cod_locked"));
assert(codLocked.querySelector(".b-order-payment__cod-trigger").textContent.includes("process_center.modern.cod_locked_help"));
assert(codLocked.querySelector(".b-order-payment__cod-guide > summary").textContent.includes("process_center.modern.cod_guide"));
assert.equal(codLocked.querySelectorAll(".b-order-payment__check").length, 0, "COD has no provider status to check");
assert.equal(codLocked.body.textContent.includes("process_center.payment_widget.cod_pay_info"), false);
assert.equal(codLocked.querySelectorAll(".b-order-payment__facts").length, 0, "An unpaid order has no empty payment-facts band");
assert(full.querySelector(".b-order-payment__facts"), "Recorded payments keep their facts");
assert(codLocked.querySelector(".b-order-payment-cod-dialog [role='alert']").textContent.includes("process_center.modern.cod_no_gateway"),
  "A missing COD gateway is explained with translated copy");
const codReady = await paymentScreen({ ...codOrder, delivery_state: "ToCustomer" }, { codEnable: true });
const readyAction = codReady.querySelector(".b-order-payment__cod-trigger > button");
assert.equal(readyAction.hasAttribute("disabled"), false);
assert(readyAction.classList.contains("sd-modern-button--x-large"), "The delivered COD confirmation is the current X-large action");
assert.equal(readyAction.getAttribute("color"), "primary");
assert(readyAction.textContent.includes("process_center.modern.cod_ready_help"));
assert.equal(codReady.querySelectorAll(".b-order-payment__cod-action > .sd-modern-status").length, 0);
const codPos = await paymentScreen({ ...codOrder, type: "POS" }, { codEnable: true });
assert.equal(codPos.querySelector(".b-order-payment__cod-trigger > button").hasAttribute("disabled"), false);
assert.equal(codPos.querySelectorAll(".b-order-payment__cod-guide").length, 0, "POS COD has no delivery steps");
assert.equal((await paymentScreen(codOrder, { codEnable: true, role: true })).querySelectorAll(".b-order-payment__cod").length, 0);
assert.equal((await paymentScreen(codOrder)).querySelectorAll(".b-order-payment__cod").length, 0);
const codLegacy = await paymentScreen(codOrder, { codEnable: true, modern: false });
assert.equal(codLegacy.querySelectorAll(".b-order-payment__cod").length, 0);
assert(codLegacy.body.textContent.includes("process_center.payment_widget.cod_pay_info"));

console.log(
  "Payment: adaptive Sankey/currency formatting, separate mixed-currency order composition, gated identities, cash metadata, zero/missing risk and delivery-gated COD confirmation passed.",
);
