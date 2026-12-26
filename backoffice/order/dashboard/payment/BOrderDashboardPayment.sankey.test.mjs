import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import numeral from "numeral";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { JSDOM } from "jsdom";
import { select } from "d3-selection";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";
import createSankey, { SANKEY_ANNOTATION_HEIGHT } from "../../../../ui/chart/sankey/svg/sankey.js";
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
  if (path === "./orderPaymentProgress") return evaluate(readFileSync(new URL("./orderPaymentProgress.ts", import.meta.url), "utf8"), () => ({}));
  if (path.endsWith("/CurrencyMixin.ts")) return { default: currencyMixin };
  if (path.endsWith("/CurrencyHelper")) return { CurrencyHelper };
  if (path.endsWith("/Currency")) return { Currency };
  if (path.endsWith("/ProductType")) return { ProductType };
  if (path.endsWith("/TransactionStatus")) return { TransactionStatus };
  if (path.endsWith("/core/sankey.js")) return { default: () => ({}) };
  if (path.endsWith("/svg/sankey.js")) return { SANKEY_ANNOTATION_HEIGHT };
  if (path === "@selldone/core-js")
    return {
      Basket,
      Bill: { Status: {} },
      ShopOptionsHelper: { GetCheckout: () => ({}) },
    };
  return { default: {} };
}).default;
const stepFile = new URL("../../icon/BOrderStepStatus.vue", import.meta.url);
const { descriptor: stepDescriptor, errors: stepErrors } = parse(readFileSync(stepFile, "utf8"));
assert.deepEqual(stepErrors, []);
const stepTemplate = compileTemplate({ source: stepDescriptor.template.content, filename: stepFile.pathname, id: "payment-step-test" });
assert.deepEqual(stepTemplate.errors, []);
const orderStep = evaluate(compileScript(stepDescriptor, { id: "payment-step-test" }).content, () => Vue).default;
orderStep.render = evaluate(stepTemplate.code, () => Vue).render;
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
  const nonzeroLinks = numericLinks(legacy).filter((link) => link.value !== 0);
  assert.deepEqual(
    numericLinks(shown),
    nonzeroLinks,
    "Presentation preserves nonzero paths and their recorded values, including negative values",
  );
  const connected = new Set(nonzeroLinks.flatMap(({ source, target }) => [source, target]));
  assert.deepEqual(
    Array.from(shown.nodes, (item) => item.name),
    Array.from(legacy.nodes, (item) => item.name).filter((id) => connected.has(id)),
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
const unpaid = fixture({ price: 0, tax: 0, payment: null }, false);
assert.equal(unpaid.payment_sankey_data.links[0].value, 0.001);
const emptyFlow = fixture({ price: 0, tax: 0, payment: null }).payment_sankey_chart_data;
assert.equal(emptyFlow.nodes.length, 0, "An unpaid zero amount has no chart nodes");
assert.equal(emptyFlow.links.length, 0);
const paid = fixture({ delivery_price: 10, tax_shipping: 2 });
assert.equal(node(paid.payment_sankey_chart_data, "payment").amount, 100);
assert.equal(node(paid.payment_sankey_chart_data, "you").amount, 93);

const approvedCommission = { amount: "8.35", status: "ACCEPT", affiliate: { id: 21, currency: "EUR" } };
const withCommission = fixture({ delivery_price: 10, tax_shipping: 2, affiliate_order: approvedCommission });
const commissionFlow = withCommission.payment_sankey_chart_data;
const commissionLabel = "process_center.modern.payment_affiliate_payout";
const commissionNode = commissionFlow.nodes.find(node => node.name === commissionLabel);
const commissionLink = commissionFlow.links.find(link => link.annotation);
assert.deepEqual([commissionLink.source, commissionLink.target, commissionLink.value], [name("you"), commissionLabel, 0]);
assert.equal(commissionNode.amount, 8.35);
assert.equal(commissionNode.currency, "EUR");
assert.equal(withCommission.formatSankeyAmount(commissionNode.amount, commissionNode.currency), "€8.35 EUR");
assert.match(node(commissionFlow, "tax").icon.path, /^M/);
assert.notEqual(node(commissionFlow, "shipping_tax").icon.path, node(commissionFlow, "tax").icon.path);
assert.equal(commissionFlow.size.height, paid.payment_sankey_chart_data.size.height + SANKEY_ANNOTATION_HEIGHT);
assert.deepEqual(numericLinks({ links: commissionFlow.links.filter(link => !link.annotation) }), numericLinks(paid.payment_sankey_chart_data));
assert.equal(node(commissionFlow, "you").amount, 93);
for (const values of [
  { affiliate_order: { ...approvedCommission, status: "PENDING" } },
  { affiliate_order: { ...approvedCommission, status: "REJECT" } },
  { affiliate_order: { ...approvedCommission, amount: 0 } },
  { affiliate_order: { ...approvedCommission, affiliate: null } },
  { affiliate_order: approvedCommission, payment: null },
  { affiliate_order: approvedCommission, tax: 100 },
]) {
  assert.ok(!fixture(values).payment_sankey_chart_data.links.some(link => link.annotation));
}
assert.ok(!fixture({ affiliate_order: approvedCommission }, false).payment_sankey_chart_data.links.some(link => link.annotation));

const vendorOrder = (vendorId, name, fields = {}) => ({
  vendor_id: vendorId, vendor: { id: vendorId, name }, status: "Payed", currency: "USD",
  price: 20, delivery_price: 0, ...fields,
});
const marketplacePayment = {
  amount: 100, currency: "USD", status: "Succeeded", payment_at: "2026-01-03T12:00:00Z",
  payment_refunds: {
    records: [
      { status: "succeeded", amount: 10, currency: "USD" },
      { status: "pending", amount: 4, currency: "USD" },
    ],
    incomplete: false,
  },
};
const marketplaceOrder = {
  status: "Payed", delivery_price: 10, tax_shipping: 2, payment: marketplacePayment,
  vendor_orders: [
    vendorOrder(21, "North Studio", { transactions: [
      { source: "ORDER", amount: "40.00", currency: "USD" },
      { source: "ORDER", amount: -3, currency: "USD" },
      { source: "ORDER", amount: 2, currency: "USD" },
      { source: "PAYOUT", amount: -39, currency: "USD" },
    ] }),
    vendorOrder(21, "North Studio", { price: 5 }),
    vendorOrder(22, "North Studio", { delivery_price: 5 }),
  ],
};
const vendorOrdersBefore = JSON.stringify(marketplaceOrder.vendor_orders);
const marketplaceFlow = fixture(marketplaceOrder).payment_sankey_chart_data;
const allocation = (data) => Object.fromEntries(data.links
  .filter(link => link.source === name("payment"))
  .map(link => [link.target, link.value]));
assert.deepEqual(allocation(marketplaceFlow), {
  [name("you")]: 14, "vendor:21": 44, "vendor:22": 25,
  "process_center.modern.progress_refunded": 10, [name("tax")]: 5, [name("shipping_tax")]: 2,
});
assert.equal(node(marketplaceFlow, "payment").amount, 100);
assert.deepEqual(Array.from(marketplaceFlow.nodes.filter(node => node.key), node => node.name),
  ["North Studio #21", "North Studio #22"], "Vendors sharing a name remain identifiable");
assert.equal(JSON.stringify(marketplaceOrder.vendor_orders), vendorOrdersBefore);

const collective = fixture({ ...marketplaceOrder, vendor_orders: [
  ...marketplaceOrder.vendor_orders.slice(0, 2), vendorOrder(22, "North Studio"),
] }).payment_sankey_chart_data;
assert.equal(allocation(collective)[name("delivery")], 10);
assert.equal(allocation(collective)[name("you")], 9);

for (const [price, expected] of [[95, 0], [100, -5]]) {
  const data = fixture({ vendor_orders: [vendorOrder(21, "North Studio", { price })] }).payment_sankey_chart_data;
  assert.equal(data.valueNodes.find(node => node.name === name("you")).amount, expected);
  assert.equal(data.links.find(link => link.source === name("you"))?.value, expected < 0 ? -expected : undefined);
}
const unresolved = fixture({ vendor_orders: [
  vendorOrder(21, "North Studio", { currency: "EUR", transactions: [
    { source: "ORDER", amount: 20, currency: "EUR" },
  ] }),
  vendorOrder(22, "South Studio"),
] }).payment_sankey_chart_data;
assert.equal(unresolved.valueNodes.find(node => node.name === name("you")).amount, null);
assert.equal(allocation(unresolved)["vendor:21"], undefined);
assert.equal(allocation(unresolved)["vendor:22"], 20);
assert.equal(allocation(unresolved)["process_center.modern.payment_unallocated"], 75);
assert(!fixture({ ...marketplaceOrder, payment: null }).payment_sankey_chart_data.marketplace);
assert(!fixture(marketplaceOrder, false).payment_sankey_chart_data.marketplace);
const denseMarketplace = { vendor_orders: Array.from({ length: 16 }, (_, index) =>
  vendorOrder(index + 1, `Studio ${index + 1}`, { price: 2 }),
) };
assert(fixture(denseMarketplace).payment_sankey_chart_data.height > 420,
  "Vendor branches retain label spacing inside the scrollable chart");

const relatedResources = fixture({
  id: 12,
  discount_order: { amount_discount: 2, discount_code: { id: 31 } },
  coupon_order: { amount_discount: 3, coupon: { id: 32 } },
  club_order: { amount_discount: 4, club: { id: 33 } },
  affiliate_order: approvedCommission,
});
relatedResources.shop.id = 2;
relatedResources.$route = { params: { shop_id: 2, basket_id: 12 }, matched: [] };
relatedResources.getShop = () => ({ id: 2 });
const permissions = new Set(["INCENTIVES", "CUSTOMERS", "MARKETING"]);
relatedResources.readShopAccess = region => permissions.has(region);
assert.equal(relatedResources.incentiveRoutes.discountCode.params.discount_code_id, 31);
assert.equal(relatedResources.incentiveRoutes.coupon.params.coupon_id, 32);
assert.equal(relatedResources.incentiveRoutes.club.params.club_id, 33);
assert.equal(relatedResources.affiliateDashboardRoute.params.affiliate_id, 21);
permissions.delete("INCENTIVES");
assert.equal(relatedResources.incentiveRoutes.discountCode, null);
assert.equal(relatedResources.incentiveRoutes.coupon, null);
assert.equal(relatedResources.incentiveRoutes.club.name, "BPageClubDashboard");
relatedResources.getShop = () => ({ id: 9 });
assert.equal(relatedResources.incentiveRoutes.club, null);
assert.equal(relatedResources.affiliateDashboardRoute, null);

relatedResources.getShop = () => ({ id: 2 });
relatedResources.order.delivery_info = { type: "Global" };
relatedResources.shop.transportations = [{ id: 41, type: "Post" }, { id: 42, type: "Global" }];
permissions.add("LOGISTIC");
assert.equal(relatedResources.shippingMethodRoute.name, "BPageTransportationRates");
assert.equal(relatedResources.shippingMethodRoute.params.shop_id, 2);
assert.equal(relatedResources.shippingMethodRoute.params.transportation_id, 42);
relatedResources.isRolePanel = true;
assert.equal(relatedResources.shippingMethodRoute, null);
relatedResources.isRolePanel = false;
permissions.delete("LOGISTIC");
assert.equal(relatedResources.shippingMethodRoute, null);
permissions.add("LOGISTIC");
relatedResources.getShop = () => ({ id: 9 });
assert.equal(relatedResources.shippingMethodRoute, null);
relatedResources.getShop = () => ({ id: 2 });
relatedResources.shop.transportations.pop();
assert.equal(relatedResources.shippingMethodRoute, null);
relatedResources.order.delivery_info = null;
assert.equal(relatedResources.shippingMethodRoute, null);

const advanceLabel = "global.payment_form.cod_advance.advance";
const codLabel = name("cod");
const splitOrder = {
  price: 989.72, tax: 100.96, discount: 129.24,
  cod_deposit: { paid: true, amount: 218.14, remaining: 872.54, currency: "USD" },
  payment: { amount: 872.54, currency: "USD", cod: true },
};
const splitFixture = fixture(splitOrder);
const split = splitFixture.payment_sankey_chart_data;
assert.equal(splitFixture.formatSankeyAmount(node(split, "payment").amount), "$1,090.68");
assert.deepEqual(
  numericLinks(split).filter(link => [advanceLabel, codLabel].includes(link.source) || [advanceLabel, codLabel].includes(link.target)),
  [
    { source: name("order"), target: advanceLabel, value: 218.14 },
    { source: advanceLabel, target: name("payment"), value: 218.14 },
    { source: name("order"), target: codLabel, value: 872.54 },
    { source: codLabel, target: name("payment"), value: 872.54 },
  ],
);
assert(!split.links.some(link => link.source === name("order") && link.target === name("payment")));
assert.equal(split.valueNodes.find(item => item.name === advanceLabel).amount, 218.14);
assert.equal(node(split, "cod").amount, 872.54);
const paymentBranchLinks = split.links.filter(link =>
  [advanceLabel, codLabel].includes(link.source) || [advanceLabel, codLabel].includes(link.target),
);
assert(paymentBranchLinks.every(link => {
  const target = split.nodes.find(item => item.name === link.target);
  return link.sourceColor === target.color && link.targetColor === target.color;
}));
assert.notEqual(node(split, "payment").color, split.nodes.find(item => item.name === advanceLabel).color);
assert.equal(node(split, "cod").color, split.nodes.find(item => item.name === advanceLabel).color);
assert.equal(splitFixture.formatSankeyAmount(node(split, "you").amount), "$989.72");
assert.equal(node(split, "tax").amount, 100.96);

const advanceOnly = fixture({
  ...splitOrder, tax: 250, payment: null, cod_balance_payment: { amount: 872.54, status: "RequireAction" },
  vendor_orders: marketplaceOrder.vendor_orders,
}).payment_sankey_chart_data;
assert.equal(node(advanceOnly, "payment").amount, 218.14);
assert.equal(node(advanceOnly, "cod"), undefined);
assert(!advanceOnly.links.some(link => link.source === name("payment")));
assert(!advanceOnly.marketplace);
const awaitingAdvance = fixture({
  ...splitOrder, payment: null, cod_deposit: { ...splitOrder.cod_deposit, paid: false },
}).payment_sankey_chart_data;
assert(!awaitingAdvance.nodes.some(item => item.name === advanceLabel || item.name === codLabel));

const fullCash = fixture({ ...splitOrder, cod_deposit: null, payment: { amount: 1090.68, currency: "USD", cod: true } })
  .payment_sankey_chart_data;
assert(numericLinks(fullCash).some(link => link.source === name("order") && link.target === name("payment") && link.value === 1090.68));
assert(!fullCash.nodes.some(item => item.name === advanceLabel || item.name === codLabel));

assert.equal(
  node(
    fixture({ payment: { amount: 10 }, tax: 20 }).payment_sankey_chart_data,
    "you",
  ),
  undefined,
);
const roundingResidual = fixture({
  discount: 0.3,
  discount_order: { amount_discount: 0.1 },
  coupon_order: { amount_discount: 0.2 },
  tax_shipping: -0.1,
});
assert.notEqual(roundingResidual.items_discount, 0, "The synthetic order has a floating-point residual");
const roundedFlow = roundingResidual.payment_sankey_chart_data;
assert.equal(node(roundedFlow, "discount"), undefined);
assert(!roundedFlow.valueNodes.some(item => item.name === name("discount")));
assert.equal(node(roundedFlow, "discount_code").amount, 0.1);
assert.equal(node(roundedFlow, "coupon").amount, 0.2);
assert.equal(node(roundedFlow, "shipping_tax").amount, 0.1);
for (const [currency, unit] of [["USD", 0.01], ["BTC", 0.000001], ["IRR", 10]]) {
  const flow = fixture({ currency, discount: unit, tax_shipping: -unit / 10 }).payment_sankey_chart_data;
  assert.equal(node(flow, "discount").amount, unit, `Retain visible ${currency} discounts`);
  assert.equal(node(flow, "shipping_tax"), undefined, `Omit ${currency} amounts that display as zero`);
}
const zeroQuoteWithTax = { type: "AVO", price: 0.1, tax: 0, tax_shipping: -0.1, payment: null };
const quoteFlow = fixture(zeroQuoteWithTax).payment_sankey_chart_data;
assert.equal(node(quoteFlow, "order").amount, undefined, "Keep the connected order label without a zero amount");
assert.equal(node(quoteFlow, "shipping_tax").amount, -0.1, "Keep a signed quote adjustment");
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
assert.equal(simpleFlow.payment_sankey_chart_data.height, 112);
assert.equal(fixture().payment_sankey_chart_data.height, 144);
assert.equal(fixture({ payment: { amount: 10 }, tax: 20 }).payment_sankey_chart_data.height, 112,
  "A zero-value You branch needs no extra space");
assert.equal(roundedFlow.height, 240, "A sub-cent discount residual consumes no branch height");
assert.equal(fixture(incentives).payment_sankey_chart_data.height, 400);
assert.equal(fixture({ ...incentives, payment: null }).payment_sankey_chart_data.height, 400,
  "Unpaid input branches need the same room as paid output branches");
assert.equal(fixture({ payment: { amount: 1000000 }, tax: 0, items: [{ count: 10000 }] }).payment_sankey_chart_data.height, 112);
assert.equal(simpleFlow.payment_sankey_chart_data.size.height, 68,
  "D3 receives the target plot height independently of Vue's style-patch timing");
simpleFlow.$vuetify.display.xs = true;
assert.equal(simpleFlow.payment_sankey_chart_data.height, 136);
assert.equal(simpleFlow.payment_sankey_chart_data.size.height, 92);
const manyBranches = fixture();
manyBranches.payment_sankey_data = {
  nodes: [{ name: "root" }, ...Array.from({ length: 20 }, (_, i) => ({ name: `branch-${i}` }))],
  links: Array.from({ length: 20 }, (_, i) => ({ source: "root", target: `branch-${i}`, value: 1 })),
};
assert.equal(manyBranches.payment_sankey_chart_data.height, 420, "Keep embedded charts bounded");
assert.equal(fixture({}, false).payment_sankey_chart_data.size, undefined);

// Resize the native frame and SVG while the DOM still reports its old size.
const flowDom = new JSDOM('<div id="flow"></div>', { pretendToBeVisual: true });
flowDom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 600, height: 999 });
const flowRoot = flowDom.window.document.getElementById("flow");
const flowFrame = createChartFrame().legendEnabled(false).breadcrumbsEnabled(false)
  .padding(0).chartPadding(0).size((data) => data.size);
const flowRenderer = createSankey();
fixture().configurePaymentSankey({ sankey: () => flowRenderer });
for (const values of [
  incentives, { tax: 0 }, {}, { ...incentives, payment: null }, posMixedAmounts, zeroQuoteWithTax,
  marketplaceOrder, denseMarketplace,
]) {
  const data = fixture(values).payment_sankey_chart_data;
  select(flowRoot).datum(data).call(flowFrame);
  const graphRoot = flowRoot.querySelector('.d2b-chart-container');
  select(graphRoot).datum(data)
    .call(flowRenderer.size(graphRoot.__size__));
  assert.equal(flowRoot.querySelector('.d2b-chart-frame').style.height,
    `${data.size.height}px`);
  const renderedNodes = [...flowRoot.querySelectorAll('.d2b-sankey-node')];
  assert.equal(renderedNodes.length, data.nodes.length);
  for (const renderedNode of renderedNodes) {
    assert(Number.isFinite(renderedNode.__data__.y0));
    assert(renderedNode.__data__.y1 <= data.size.height + 0.001);
    if (values !== denseMarketplace) {
      assert(renderedNode.__data__.y1 - renderedNode.__data__.y0 <= 76.001,
        "Main bands stay compact while new branches receive their own spacing");
    }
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
const subtotalOnly = fixture({
  price: 0, tax: 0, discount: 0.012, payment: { amount: 1, currency: "GBP" },
  coupon_order: { amount_discount: 0.004 },
  club_order: { amount_discount: 0.004 },
  discount_order: { amount_discount: 0.004 },
});
subtotalOnly.$vuetify.display.xs = true;
assert.equal(node(subtotalOnly.payment_sankey_chart_data, "incentives").amount, 0.012,
  "Keep a visible subtotal when every individual branch displays as zero");
const narrowRoot = flowDom.window.document.createElement("div");
const narrowRenderer = createSankey();
narrowMixed.configurePaymentSankey({ sankey: () => narrowRenderer });
select(narrowRoot).datum(narrowData).call(narrowRenderer.size({ width: 219, height: narrowData.size.height }));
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
    writeRegions = ["ORDERS", "ACCOUNTING"],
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
  components.BOrderStepStatus = orderStep;
  components.UPaymentRiskIndicator = {
    props: ["risk"],
    setup: (props) => () =>
      Vue.h("output", { "data-risk": String(props.risk) }, String(props.risk)),
  };
  components.UPaymentBillingDetails = {
    props: ["billingDetail"],
    setup: (props) => () => Vue.h("span", { "data-billing-country": props.billingDetail.country }),
  };
  components.UMapCountriesHeatmap = {
    props: ["countryData"],
    setup: (props) => () => Vue.h("div", { "data-map-countries": Object.keys(props.countryData).sort().join(",") }),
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
        getCountryName: (code) => code,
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
    "v-tooltip": {
      inheritAttrs: false,
      setup: (_, { attrs, slots }) => {
        const id = `payment-tooltip-${Vue.useId()}`;
        return () => Vue.h(Vue.Fragment, [
          slots.activator?.({ props: { "aria-describedby": id } }),
          Vue.h("div", { id, role: "tooltip", ...attrs }, slots.default?.()),
        ]);
      },
    },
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
    writeShopAccess: (region) => writeRegions.includes(region),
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

const zeroAmounts = { price: 0, tax: 0, discount: 0, delivery_price: 0, payment: null };
for (const [order, options] of [[zeroAmounts, {}], [{ ...zeroAmounts, type: "AVO" }, {}], [zeroAmounts, { fulfillment: true }]]) {
  const document = await paymentScreen(order, options);
  assert.equal(document.querySelector(".b-order-payment__sankey"), null,
    "Do not mount D3 for an order with no visible branches");
}
const visibleAmounts = await paymentScreen(roundingResidual.order);
const amountRows = [...visibleAmounts.querySelectorAll(".b-order-payment__flow-values tbody th")].map(row => row.textContent);
assert(!amountRows.includes(name("discount")));
assert(amountRows.includes(name("shipping_tax")));
const vendorAmounts = await paymentScreen(marketplaceOrder);
assert.deepEqual(
  [...vendorAmounts.querySelectorAll(".b-order-payment__flow-values--marketplace tbody tr")]
    .filter(row => row.querySelector("th").textContent.startsWith("North Studio"))
    .map(row => [row.querySelector("th").textContent, row.querySelector("td").textContent]),
  [["North Studio #21", "$44.00"], ["North Studio #22", "$25.00"]],
);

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
const collapsedTaxSummary = taxCollapsed.querySelector(`${taxSection} details > summary`);
const collapsedTaxRegion = taxCollapsed.getElementById(collapsedTaxSummary.getAttribute("aria-controls"));
assert.equal(collapsedTaxSummary.parentElement.open, false);
assert.equal(collapsedTaxRegion.hidden, true);
assert.equal(collapsedTaxRegion.querySelector("table"), null);
const collapsedTaxHint = taxCollapsed.querySelector(`${taxSection} [role="tooltip"][text$="payment_show_item_tax_details"]`);
assert.equal(collapsedTaxHint.getAttribute("activator"), `#${collapsedTaxSummary.id}`);
const taxExpanded = await paymentScreen(taxSnapshots, { openTaxDetails: true });
const expandedTaxSummary = taxExpanded.querySelector(`${taxSection} details > summary`);
const expandedTaxRegion = taxExpanded.getElementById(expandedTaxSummary.getAttribute("aria-controls"));
assert.equal(expandedTaxSummary.parentElement.open, true);
assert.equal(expandedTaxRegion.hidden, false);
assert.equal(expandedTaxRegion.previousElementSibling, expandedTaxSummary.parentElement);
const expandedTaxHint = taxExpanded.querySelector(`${taxSection} [role="tooltip"][text$="payment_hide_item_tax_details"]`);
assert.equal(expandedTaxHint.getAttribute("activator"), `#${expandedTaxSummary.id}`);
const cells = expandedTaxRegion.querySelectorAll("table table tbody > tr");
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

const stripe = { name: "Stripe", code: "stripe_usd", icon: "stripe.svg" };
const cod = { name: "Cash on delivery", code: "cod_usd", icon: "cod.svg" };
for (const [advanceRisk, balanceRisk] of [[37, 0], [0, null], [null, 64]]) {
  const document = await paymentScreen({
    ...splitOrder,
    payment: { ...splitOrder.payment, gateway: cod, risk: 99 },
    cod_advance_payment: { gateway: stripe, risk: advanceRisk },
    cod_balance_payment: { gateway: cod, risk: balanceRisk },
  });
  const rows = [...document.querySelectorAll(".b-order-payment__split-risks > li")];
  assert.equal(rows.length, 2);
  for (const [row, name, risk] of [[rows[0], stripe.name, advanceRisk], [rows[1], cod.name, balanceRisk]]) {
    assert.equal(row.querySelector("bdi").textContent, name);
    if (risk === null) {
      assert.equal(row.querySelector("output[data-risk]"), null);
      assert.match(row.textContent, /risk_not_recorded/);
    } else {
      assert.equal(row.querySelector("output[data-risk]").textContent, String(risk));
    }
  }
  assert.equal(document.querySelector("output[data-risk='99']"), null);
}

const separateCountries = {
  ...splitOrder,
  payment: { ...splitOrder.payment, gateway: cod },
  cod_advance_payment: { gateway: stripe, card: { country: "IL" }, billing_details: { country: "CA" } },
  cod_balance_payment: { gateway: cod, handover_country: "US" },
};
const splitGatewaySummary = await paymentScreen(separateCountries, {
  orderRoute: true,
  accountingAccess: true,
  shopGateways: [{ gateway: stripe }, { gateway: cod }],
});
const splitGatewayList = splitGatewaySummary.querySelector(".b-order-payment__split-gateways");
assert.deepEqual([...splitGatewayList.querySelectorAll("a")].map(link => JSON.parse(link.dataset.route).params.gateway_code), [stripe.code, cod.code]);
assert.deepEqual([...splitGatewayList.querySelectorAll(".sd-modern-subtitle")].map(label => label.textContent), [
  "global.payment_form.cod_advance.advance",
  "global.payment_form.cod_advance.at_delivery",
]);
const paymentCountries = await paymentScreen(separateCountries);
assert.equal(paymentCountries.querySelector("[data-map-countries]").getAttribute("data-map-countries"), "IL,US");
assert.equal(paymentCountries.querySelector("[data-billing-country]").getAttribute("data-billing-country"), "CA");
assert.match(paymentCountries.querySelector(".b-order-payment__split-billing").textContent, /Stripe/);
const countryRows = [...paymentCountries.querySelectorAll(".b-order-payment__split-countries li")].map(row => row.textContent);
assert.match(countryRows[0], /IL.*card_country/);
assert.match(countryRows[1], /US.*cod_handover_country/);
const sameCountry = await paymentScreen({
  ...separateCountries, cod_balance_payment: { gateway: cod, handover_country: "IL" },
});
assert.equal(sameCountry.querySelector("[data-map-countries]"), null);
assert.equal(sameCountry.querySelectorAll(".b-order-payment__split-countries li").length, 1);
assert.match(sameCountry.querySelector(".b-order-payment__split-countries li").textContent, /IL.*card_country.*cod_handover_country/);
const onlyBilling = await paymentScreen({
  ...separateCountries, cod_advance_payment: { gateway: stripe, billing_details: { country: "CA" } },
  cod_balance_payment: { gateway: cod },
});
assert.equal(onlyBilling.querySelector("[data-map-countries]"), null);

const splitProgress = '.b-order-payment__summary > .b-order-payment__progress';
const stagePrices = `${splitProgress} .b-order-payment__progress-stages bdi`;
const receivedPrice = `${splitProgress} .b-order-payment__progress-received bdi`;
const segmentTooltip = (segment) => segment.ownerDocument.getElementById(segment.getAttribute("aria-describedby"));
const depositSchedule = { amount: 25.25, remaining: 74.75, currency: 'USD' };
const cashReceipt = { amount: 74.75, currency: 'USD', status: 'Succeeded', payment_at: '2026-01-03T12:00:00Z' };
for (const [status, paid, balance, expectedReceived, paidSegments, help] of [
  ['Reserved', false, null, 0, 0, 'advance'],
  ['COD', true, null, 25.25, 1, 'balance'],
  ['COD', true, { ...cashReceipt, payment_at: null }, 25.25, 1, 'balance'],
  ['COD', true, { ...cashReceipt, currency: 'EUR' }, 25.25, 1, 'balance'],
  ['Payed', true, cashReceipt, 100, 2, 'complete'],
  ['Canceled', true, null, 25.25, 1, 'canceled'],
]) {
  const document = await paymentScreen({
    ...splitOrder,
    status,
    cod_deposit: { ...depositSchedule, paid },
    cod_balance_payment: balance,
  });
  assert.equal(Number(document.querySelector(receivedPrice).getAttribute('amount')), expectedReceived);
  assert.deepEqual([...document.querySelectorAll(stagePrices)].map(price => Number(price.getAttribute('amount'))), [25.25, 74.75]);
  assert.equal(document.querySelectorAll(`${splitProgress} .b-order-payment__progress-segment--recorded`).length, paidSegments);
  assert.match(document.querySelector(splitProgress).textContent, new RegExp(`cod_progress_${help}_help`));
}
assert.ok((await paymentScreen({ cod_deposit: null })).querySelector(splitProgress));

const captured = { amount: 105, currency: 'USD', status: 'Succeeded', payment_at: '2026-01-03T12:00:00Z' };
const { orderPaymentProgress } = evaluate(readFileSync(new URL("./orderPaymentProgress.ts", import.meta.url), "utf8"), () => ({}));
const placed = { price: 100, tax: 5, currency: 'USD', status: 'Payed', payment: captured };
for (const [refund, pending, net] of [[25, 10, 80], [105, 0, 0], [0, 20, 105]]) {
  const records = [
    { status: 'succeeded', amount: refund, currency: 'USD' },
    { status: 'pending', amount: pending, currency: 'USD' },
  ];
  const order = { ...placed, payment: { ...captured, payment_refunds: { records, incomplete: false } } };
  const model = orderPaymentProgress(order, 'order', false);
  assert.equal(model.net, net);
  assert.equal(model.refunded, refund);
  assert.equal(model.pendingRefund, pending);
  assert.equal(model.ledgerReceived, 105);
  assert.equal(model.basis, 105);
  const document = await paymentScreen(order);
  assert.equal(Number(document.querySelector(receivedPrice).getAttribute('amount')), net);
  const refundSegment = document.querySelector('.b-order-payment__progress-segment--refund');
  assert.equal(Boolean(refundSegment), refund > 0);
  if (refundSegment) {
    const tip = segmentTooltip(refundSegment);
    assert.match(tip.textContent, /progress_refunded/);
    assert.equal(Number(tip.querySelector("bdi").getAttribute("amount")), refund);
  }
}
const authorization = { ...placed, payment: { ...captured, status: 'RequireCapture', payment_at: null } };
assert.equal(orderPaymentProgress(authorization, 'order', false).received, 0);
assert.equal(orderPaymentProgress(authorization, 'order', false).stages[0].phase, 'authorized');
assert.equal(fixture(authorization).total_payed, 0);
const paymentMarker = ".b-order-payment__title-line > .b-order-step-status";
const settledTitle = (await paymentScreen(placed)).querySelector(paymentMarker);
assert.equal(settledTitle?.dataset.stepStatus, "complete");
assert.equal(settledTitle.previousElementSibling.textContent.trim(), "process_center.payment_widget.title");
const giftOnly = { ...placed, payment: null, gift_cards: [{ currency: 'USD', amount: 105, pivot: { amount: 105 } }] };
assert.equal((await paymentScreen(giftOnly)).querySelector(paymentMarker)?.dataset.stepStatus, "complete");

const hold = { ...authorization.payment, id: 8, shop_id: 2, gateway: { code: 'stripe_usd' } };
const heldBills = [{ id: 2, price: 105, currency: 'USD', status: 'PENDING', payment: hold }];
Object.defineProperty(heldBills, "sortByKey", { value: () => heldBills });
const direct = { dir: true, gateway_code: 'dir_usd', status: 'Processing', billing_details: { receipt: 'fixture.webp' } };
const awaitingPayment = { ...placed, status: 'Reserved', payment: null };
for (const [order, options, expected] of [
  [{ ...placed, payment: hold }, {}, 'active'],
  [{ ...placed, payment: hold }, { writeRegions: ["ORDERS"] }, null],
  [{ ...placed, payment: hold }, { role: true }, null],
  [{ ...awaitingPayment, type: ProductType.SERVICE.code, bills_count: 1, bills: heldBills }, {}, 'active'],
  [{ ...awaitingPayment, transactions_pending: [direct] }, {}, 'active'],
  [{ ...awaitingPayment, transactions_pending: [direct] }, { writeRegions: ["ACCOUNTING"] }, null],
  [{ ...awaitingPayment, transactions_pending: [{ ...direct, billing_details: {} }] }, {}, null],
  [{ ...awaitingPayment, transactions_pending: [{ ...direct, status: 'RequireAction' }] }, {}, null],
  [{ ...awaitingPayment, transactions_pending: [{ ...direct, dir: false }] }, {}, null],
  [{ ...placed, reject: 'fixture' }, {}, null],
  [{ ...placed, status: 'Canceled' }, {}, null],
  [{ ...placed, payment: { ...captured, refund_amount: 10 } }, {}, null],
  [{ ...placed, payment: { ...captured, payment_refunds: {
    records: [{ status: 'pending', amount: 10, currency: 'USD' }], incomplete: false,
  } } }, {}, null],
  [{ ...placed, payment: { ...captured, payment_at: null } }, {}, null],
  [placed, { modern: false }, null],
]) {
  const document = await paymentScreen(order, options);
  assert.equal(document.querySelector(paymentMarker)?.dataset.stepStatus ?? null, expected);
}
const partHold = orderPaymentProgress({ ...authorization, payment: { ...authorization.payment, amount: 80 } }, 'order', false);
assert.deepEqual(Array.from(partHold.stages, stage => [stage.phase, stage.amount]), [['authorized', 80], ['due', 25]]);
const unverifiedRefund = orderPaymentProgress({ ...placed, payment: { ...captured, refund_amount: 15 } }, 'order', false);
assert.equal(unverifiedRefund.net, null);
assert.equal(unverifiedRefund.basis, null);
const mixedProgress = orderPaymentProgress({ ...placed, payment: { ...captured, currency: 'EUR' } }, 'order', false);
assert.equal(mixedProgress.mixed, true);
assert.equal(mixedProgress.basis, null);
assert.equal(mixedProgress.recorded[0].amount, 105);
const shortfallOrder = { ...placed, price: 447.97, tax: 0, payment: { ...captured, amount: 447.87 } };
const shortfall = orderPaymentProgress(shortfallOrder, 'order', false);
assert.equal(shortfall.basis, 447.97);
assert.equal(shortfall.difference, 0.1);
assert.deepEqual(Array.from(shortfall.stages, stage => [stage.phase, stage.amount]), [['recorded', 447.87]]);
assert.deepEqual(Array.from(shortfall.segments, segment => [segment.phase, segment.amount]), [['recorded', 447.87], ['difference', 0.1]]);
const shortfallScreen = await paymentScreen(shortfallOrder);
const differenceTip = segmentTooltip(shortfallScreen.querySelector("button.b-order-payment__progress-segment--difference"));
assert.match(differenceTip.textContent, /progress_difference/);
assert.equal(Number(differenceTip.querySelector("bdi").getAttribute("amount")), 0.1);
assert.equal(shortfallScreen.querySelector(".b-order-payment__progress-track--neutral"), null);
assert.equal(shortfallScreen.querySelectorAll(".b-order-payment__progress-difference").length, 1);
assert.equal(Number(shortfallScreen.querySelector(".b-order-payment__progress-difference bdi").getAttribute("amount")), 0.1);
assert.equal(shortfallScreen.querySelector(".b-order-payment__progress-segment--due"), null);

const adjustedShippingTax = orderPaymentProgress({
  ...placed,
  price: 250,
  tax: 20,
  tax_shipping: -0.10,
  wallet_transaction: { type: 'subtract', currency: 'USD', amount: 5 },
  gift_cards: [{ currency: 'USD', pivot: { amount: 50 } }],
  status: 'Payed',
  payment: { ...captured, amount: 219.90 },
}, 'order', false);
assert.equal(adjustedShippingTax.payable, 269.90);
assert.equal(adjustedShippingTax.basis, 274.90);
assert.equal(adjustedShippingTax.received, 274.90);
assert.equal(adjustedShippingTax.difference, null);

const excessOrder = { ...shortfallOrder, payment: { ...captured, amount: 448.07 } };
const excess = orderPaymentProgress(excessOrder, 'order', false);
assert.equal(excess.basis, null);
assert.equal(excess.difference, 0.1);
assert.equal(excess.segments.length, 0);
const unknownCurrency = orderPaymentProgress({ ...placed, currency: undefined }, 'order', false);
assert.equal(unknownCurrency.total, null);
assert.equal(unknownCurrency.basis, null);
assert.equal(unknownCurrency.recorded[0].currency, 'USD');
for (const order of [excessOrder, { ...placed, price: null },
  { ...placed, payment: { ...captured, currency: 'EUR' } }, { ...placed, payment: { ...captured, refund_amount: 15 } }]) {
  const document = await paymentScreen(order);
  const neutral = document.querySelector(".b-order-payment__progress-track--neutral");
  assert.ok(neutral);
  assert.equal(neutral.querySelectorAll("button").length, 1);
  assert.ok(segmentTooltip(neutral.querySelector("button")).textContent.trim());
}
const serviceBills = [
  { id: 21, price: 105, currency: 'USD', status: 'PAYED', payment: captured },
  { id: 22, price: 60, currency: 'USD', status: 'PENDING' },
  { id: 23, price: 35, currency: 'USD', status: 'CANCELED' },
];
const service = { ...placed, payment: captured, bills: serviceBills, bills_count: 3 };
assert.equal(orderPaymentProgress(service, 'service', false).basis, 165);
assert.equal(orderPaymentProgress(service, 'service', false).received, 105);
assert.equal(orderPaymentProgress({ ...service, bills_count: 7 }, 'service', false).basis, null);
for (const [issued, settled] of [[false, false], [true, false], [true, true]]) {
  const order = {
    ...placed, type: ProductType.SERVICE.code, price: 95, tax: 0, payment: { ...captured, amount: 20 },
    service_deposit: { amount: 20, remaining: 75, currency: 'USD', paid: true, settled, bill_id: issued ? 42 : null },
    bills_count: issued ? 1 : 0,
    bills: issued ? [{ id: 42, currency: 'USD', price: 75, status: settled ? 'PAYED' : 'PENDING',
      payment: settled ? { ...captured, amount: 75 } : null }] : [],
  };
  const paymentCard = fixture(order);
  const progress = orderPaymentProgress(order, 'service', false);
  assert.equal(progress.basis, 95, 'Issuing a balance bill never adds to the order value');
  assert.equal(progress.received, settled ? 95 : 20);
  assert.equal(progress.ledgerReceived, progress.received);
  assert.equal(paymentCard.total_payed, progress.received);
  assert.equal(node(paymentCard.payment_sankey_chart_data, "payment").amount, progress.received);
  assert.deepEqual(Array.from(progress.stages, stage => stage.amount), [20, 75]);
  const screen = await paymentScreen(order);
  assert.equal(screen.querySelector(paymentMarker)?.dataset.stepStatus ?? null, settled ? 'complete' : null);
  assert.equal(screen.querySelector('.b-order-payment__progress-stages').children.length, 2);
}
const walletOrder = { ...placed, wallet_transaction: { type: 'subtract', currency: 'USD', amount: 10 } };
assert.equal(orderPaymentProgress(walletOrder, 'order', false).received, 115);
assert.equal(orderPaymentProgress(walletOrder, 'order', false).ledgerReceived, 105);
assert.equal(orderPaymentProgress({ ...walletOrder, wallet_transaction: { type: 'add', currency: 'USD', amount: 10 } }, 'order', false).received, 105);
const creditsOrder = {
  ...walletOrder,
  payment: { ...captured, amount: 100 },
  gift_cards: [{ amount: 5, pivot: { amount: 5 }, currency: 'USD' }],
};
const credits = orderPaymentProgress(creditsOrder, 'order', false);
assert.deepEqual(Array.from(credits.segments, segment => [segment.phase, segment.amount]), [['credit', 10], ['credit', 5], ['recorded', 100]]);
const creditsScreen = await paymentScreen(creditsOrder);
assert.equal(creditsScreen.querySelectorAll(".b-order-payment__progress-segment--credit").length, 2);
const paymentSegments = creditsScreen.querySelectorAll(".b-order-payment__progress-track > button");
assert.deepEqual(Array.from(paymentSegments, button => {
  const tooltip = segmentTooltip(button);
  const price = tooltip.querySelector("bdi");
  assert.equal(tooltip.getAttribute("content-class"), "sd-modern-tooltip text-start");
  assert.ok(tooltip.hasAttribute("open-on-hover") && tooltip.hasAttribute("open-on-focus") && tooltip.hasAttribute("open-on-click"));
  return [button.getAttribute("aria-label"), tooltip.querySelector("span").textContent, Number(price.getAttribute("amount")), price.getAttribute("currency")];
}), [
  ["process_center.modern.progress_wallet", "process_center.modern.progress_phase_credit", 10, "USD"],
  ["process_center.modern.progress_gift_card", "process_center.modern.progress_phase_credit", 5, "USD"],
  ["process_center.modern.progress_online", "process_center.modern.progress_phase_recorded", 100, "USD"],
]);

const gateway = {
  name: "Sample provider",
  icon: "sample-icon.svg",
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
assert.equal(provider.querySelector(":scope > img")?.getAttribute("src"), "/gateway/sample-icon.svg");
const gatewayName = provider.querySelector(":scope > .b-order-payment__gateway-name");
assert.equal(gatewayName.querySelector(":scope > bdi")?.textContent.trim(), gateway.name);
assert.ok([...gatewayName.children].some(child => child.getAttribute("aria-hidden") === "true" &&
  child.textContent.trim() === "north_east"));
assert.ok(provider.parentElement.classList.contains("b-order-payment__gateway-line"));
assert.match(provider.nextElementSibling.textContent, /global\.commons\.online/);
const logoOnlyGateway = await paymentScreen({
  payment: { ...paidThroughGateway.payment, gateway: { ...gateway, icon: null } },
}, gatewayAccess);
assert.equal(logoOnlyGateway.querySelector(`${providerSelector} > img`)?.getAttribute("src"), "/gateway/sample.svg");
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
  const identity = document.querySelector(providerSelector);
  assert.equal(identity.tagName, "DIV");
  assert.equal(identity.querySelector(":scope > .b-order-payment__gateway-name > bdi")?.textContent.trim(), gateway.name);
  assert.equal(identity.querySelector(":scope > img")?.getAttribute("src"), "/gateway/sample-icon.svg");
  assert.doesNotMatch(identity.textContent, /north_east/);
}
const disabledGateway = { ...gateway, enable: false };
const withDisabledGateway = await paymentScreen(
  { payment: { ...paidThroughGateway.payment, gateway: disabledGateway } },
  { ...gatewayAccess, shopGateways: [{ gateway: disabledGateway, enable: false }] },
);
assert(withDisabledGateway.querySelector(`a${providerSelector}`), "Configured disabled gateways still have an overview");
assert.equal(withGateway.body.textContent.includes(gateway.code), false);
assert.equal(withGateway.body.textContent.includes("process_center.modern.gateway_code"), false);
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
const legacyGateway = await paymentScreen(paidThroughGateway, { ...gatewayAccess, modern: false });
const legacyProvider = legacyGateway.querySelector(providerSelector);
assert.equal(legacyProvider.tagName, "DIV");
assert.equal(legacyProvider.querySelector("img")?.getAttribute("src"), "/gateway/sample.svg");
assert.equal(legacyProvider.querySelector("p")?.textContent.trim(), gateway.name);
assert.equal(legacyProvider.querySelector(".b-order-payment__gateway-name"), null);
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
const splitGuideReceipt = {
  gateway: { code: "cod_usd", name: "Cash on delivery" },
  amount: 80,
  currency: "USD",
  status: "Succeeded",
  payment_at: "2026-11-25 15:07:00",
};
const splitGuideOrder = {
  ...codOrder,
  type: ProductType.PHYSICAL.code,
  status: "Reserved",
  cod_deposit: { amount: 20, remaining: 80, currency: "USD", paid: false },
};
for (const [status, delivery_state, advancePaid, payment, tones] of [
  ["Reserved", "CheckQueue", false, null, ["success", "warning", "neutral", "neutral", "neutral"]],
  ["COD", "CheckQueue", true, null, ["success", "success", "warning", "neutral", "neutral"]],
  ["COD", "SentOrder", true, null, ["success", "success", "success", "warning", "neutral"]],
  ["COD", "ToCustomer", true, null, ["success", "success", "success", "success", "warning"]],
  ["Payed", "ToCustomer", true, splitGuideReceipt, ["success", "success", "success", "success", "success"]],
  ["Payed", "SentOrder", true, splitGuideReceipt, ["success", "success", "success", "warning", "success"]],
  ["Canceled", "CheckQueue", true, null, ["success", "success", "error", "error", "error"]],
]) {
  const { cod_flow: flow, show_cod_guide } = fixture({
    ...splitGuideOrder,
    status,
    delivery_state,
    payment,
    cod_balance_payment: payment,
    cod_deposit: { ...splitGuideOrder.cod_deposit, paid: advancePaid },
  });
  assert.equal(show_cod_guide, true);
  const ids = [...flow.nodes].map((step) => step.id);
  assert.deepEqual(ids, ["placed", "advance", "ship", "delivered", "confirm"]);
  assert.deepEqual([...flow.nodes].map((step) => step.outcome.tone), tones, `${status} / ${delivery_state}`);
  assert.deepEqual([...flow.edges].map(({ from, to }) => `${from}:${to}`), ids.slice(1).map((id, index) => `${ids[index]}:${id}`));
}
for (const balance of [
  null,
  { ...splitGuideReceipt, status: "RequireAction" },
  { ...splitGuideReceipt, payment_at: null },
  { ...splitGuideReceipt, amount: 79.99 },
  { ...splitGuideReceipt, currency: "EUR" },
]) {
  const order = fixture({
    ...splitGuideOrder,
    status: "Payed",
    delivery_state: "ToCustomer",
    payment: splitGuideReceipt,
    cod_balance_payment: balance,
    cod_deposit: { ...splitGuideOrder.cod_deposit, paid: true },
  });
  assert.equal(order.cod_cash_recorded, false);
  assert.equal(order.cod_flow.nodes.at(-1).outcome.tone, "neutral");
}
const codAdvancePending = await paymentScreen(splitGuideOrder, { codEnable: true });
assert(codAdvancePending.querySelector(".b-order-payment__cod-guide"), "The guide explains a pending advance");
assert.equal(codAdvancePending.querySelector(".b-order-payment__cod-trigger"), null, "The guide never unlocks the cash action");
const codCashRecorded = await paymentScreen({ ...codOrder, status: "Payed", delivery_state: "ToCustomer", payment: splitGuideReceipt });
assert(codCashRecorded.querySelector(".b-order-payment__cod-guide"), "Recorded COD still shows its delivery guide");
assert.equal(codCashRecorded.querySelector(".b-order-payment__cod-trigger"), null);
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
const codOptions = { codEnable: true, shopGateways: [{ gateway: { ...cod, cod: true, currency: 'USD' } }] };
assert.equal((await paymentScreen(codOrder, codOptions)).querySelector(paymentMarker), null);
assert.equal(codReady.querySelector(paymentMarker), null);
assert.equal((await paymentScreen({ ...codOrder, delivery_state: 'ToCustomer' }, codOptions))
  .querySelector(paymentMarker)?.dataset.stepStatus, 'active');
assert.equal((await paymentScreen({ ...codOrder, delivery_state: 'ToCustomer' }, { ...codOptions, role: true }))
  .querySelector(paymentMarker), null);
assert.equal((await paymentScreen({ ...codOrder, type: 'POS' }, codOptions))
  .querySelector(paymentMarker)?.dataset.stepStatus, 'active');
const codLegacy = await paymentScreen(codOrder, { codEnable: true, modern: false });
assert.equal(codLegacy.querySelectorAll(".b-order-payment__cod").length, 0);
assert(codLegacy.body.textContent.includes("process_center.payment_widget.cod_pay_info"));

console.log(
  "Payment: adaptive Sankey/currency formatting, separate mixed-currency order composition, gated identities, cash metadata, zero/missing risk and delivery-gated COD confirmation passed.",
);
