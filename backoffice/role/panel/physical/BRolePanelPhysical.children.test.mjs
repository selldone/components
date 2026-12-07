import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createMemoryHistory, createRouter } from "vue-router";
import { JSDOM } from "jsdom";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";

// Isolated role contexts: no application session, HTTP calls or provider access.
const root = new URL("../../../../", import.meta.url);
const Basket = {
  Status: { Payed: { code: "Payed" }, COD: { code: "COD" } },
  PhysicalOrderStates: Object.fromEntries(
    ["CheckQueue", "OrderConfirm", "PreparingOrder", "SentOrder", "ToCustomer"].map(
      (code) => [code, { code }],
    ),
  ),
};
const ProductType = Object.fromEntries(["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map(code => [code, { code }]));
const components = new Map();
const templates = new Map();
const paths = [
  "backoffice/order/cart/BOrderCart.vue",
  "backoffice/order/dashboard/cart/BOrderDashboardCart.vue",
  "backoffice/order/dashboard/payment/BOrderDashboardPayment.vue",
  "backoffice/order/dashboard/delivery/BOrderDashboardDelivery.vue",
  "backoffice/order/dashboard/tracking/BOrderDashboardTrackingDetails.vue",
  "backoffice/order/dashboard/preparing/BOrderDashboardPreparing.vue",
  "backoffice/order/payment/table/BOrderPaymentTable.vue",
  "backoffice/order/payment/row/pending/BOrderPaymentRowPending.vue",
  "backoffice/order/payment/row/payment/BOrderPaymentRowPayment.vue",
  "backoffice/order/payment/row/cashback/BOrderPaymentRowCashback.vue",
  "backoffice/order/payment/row/giftcard/BOrderPaymentRowGiftcard.vue",
  "storefront/order/delivery/DeliveryTimeline.vue",
  "storefront/order/delivery/DeliveryTimelineTransportationOrder.vue",
];
for (const path of paths) {
  const filename = new URL(path, root);
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"));
  assert.deepEqual(errors, [], path);
  compileScript(descriptor, { id: path });
  const template = compileTemplate({ source: descriptor.template.content, filename: filename.pathname, id: path });
  assert.deepEqual(template.errors, [], path);
  for (const style of descriptor.styles) {
    const compiled = await compileStyleAsync({
      source: style.content, filename: filename.pathname, id: path,
      scoped: style.scoped, preprocessLang: style.lang,
    });
    assert.deepEqual(compiled.errors, [], path);
  }
  const exports = {};
  const unknownModule = new Proxy({ default: {}, Basket, ProductType,
    VendorMemberTypes: { VendorMemberRegionCode: { ORDERS: "ORDERS" } },
    ShopTransportations: { Pickup: { code: "Pickup" }, Post: { code: "Post" } },
    ETA: Object.fromEntries(["weekday_timeframe", "weekday", "timeframe", "date_time", "date"].map(code => [code, { code }])),
    BusinessModel: { MARKETPLACE: { code: "MARKETPLACE" } },
    PriceHelper: { FixPrecisionForCurrency: (value) => value }, ShopOptionsHelper: {
    GetCheckout: (shop) => shop.checkout,
    AskShippingAddress: () => true, GetSizeUnit: () => "cm", GetMassUnit: () => "kg",
  }, BasketHelper: { GetTotalBasketItemsWeight: () => 1 } }, {
    get: (target, key) => key in target ? target[key] : {},
  });
  vm.runInNewContext(ts.transpileModule(descriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports,
    URL,
    require: () => unknownModule,
    axios: new Proxy({}, { get: () => () => assert.fail("Role context must not call a shop API") }),
  });
  components.set(exports.default.name, exports.default);
  templates.set(exports.default.name, template.code);
}

function roleContext(overrides = {}) {
  return {
    isRolePanel: true, modern: true,
    $emit: () => assert.fail("Unsupported role event"),
    ...overrides,
  };
}

const cart = components.get("BOrderCart");
assert.equal(cart.computed.can_set_count_adjustment.call(roleContext()), false);
for (const method of ["showCountAdjustmentDialog", "setCountAdjustment"]) {
  const context = roleContext();
  cart.methods[method].call(context);
  assert.equal(context.count_adjustment_dialog, undefined);
  assert.equal(context.busy_set_count_adjustment, undefined);
}
assert.equal(cart.computed.can_set_count_adjustment.call({
  isRolePanel: false, modern: true, readonly: false,
  basket: { type: "PHYSICAL", delivery_state: "CheckQueue", status: "Payed" },
}), true, "Shop quantity adjustment remains available");

const payment = components.get("BOrderDashboardPayment");
const roleCheckout = { form: { name: true } };
assert.equal(payment.computed.checkout.call({ shop: { checkout: roleCheckout }, $shop: null }), roleCheckout,
  "The role page's explicit shop supplies checkout without a shop injection");
const legacyCheckout = { form: { phone: true } };
assert.equal(payment.computed.checkout.call({ shop: null, $shop: { checkout: legacyCheckout } }), legacyCheckout);
for (const method of ["checkPaymentStatus", "confirmCODPaymentCompleted"]) {
  const context = roleContext();
  payment.methods[method].call(context);
  assert.equal(context.busy_pay, undefined);
  assert.equal(context.busy_check, undefined);
}

const ledger = components.get("BOrderPaymentTable");
for (const method of [
  "showConfirmPaymentDir", "checkPaymentStatus", "confirmDIRPaymentCompleted",
  "updateAffiliateStatus", "showAddPayment", "addBill", "editBillPrice",
  "updateBillStatus", "showEditBill", "deleteBill", "showManuallyPayment",
  "confirmCashPaymentForBill",
]) {
  const context = roleContext();
  ledger.methods[method].call(context);
  assert.deepEqual(Object.keys(context).sort(), ["$emit", "isRolePanel", "modern"], method);
}
assert.equal(ledger.computed.can_add_pending_transaction.call({ isRolePanel: true, isService: true }), false);
assert.equal(ledger.computed.can_add_pending_transaction.call({ isRolePanel: false, isService: true }), true);
const shopLedger = { isRolePanel: false };
ledger.methods.showAddPayment.call(shopLedger);
assert.equal(shopLedger.add_bill_dialog, true, "Shop payment flow remains available");

const row = components.get("BOrderPaymentRowPayment");
row.methods.capturePayment.call({ readonly: true });
const readonlyRow = { readonly: true, gateway: { actions: ["refund", "delivery"] } };
assert.equal(row.computed.has_refund_action.call(readonlyRow), false);
assert.equal(row.computed.has_delivery_action.call(readonlyRow), false);
assert.equal(row.computed.action_items.call(readonlyRow).length, 0);
assert.equal(row.computed.has_refund_action.call({ ...readonlyRow, readonly: false }), true);
assert.equal(row.computed.has_delivery_action.call({ ...readonlyRow, readonly: false }), true);

const delivery = components.get("BOrderDashboardDelivery");
assert.equal(delivery.computed.modernVendorPanel.call({ modern: true, IS_VENDOR_PANEL: true }), true);
assert.equal(delivery.computed.modernVendorPanel.call({ modern: false, IS_VENDOR_PANEL: true }), false);
assert.equal(delivery.computed.vendorReadOnly.call({ modernVendorPanel: false }), false);
for (const context of [
  { vendor: null }, { vendor: { id: 7 } },
  { vendor: { id: 7 }, writeVendorAccess: () => false },
]) assert.equal(delivery.computed.vendorReadOnly.call({ modernVendorPanel: true, ...context }), true);
const vendor = { id: 7 };
assert.equal(delivery.computed.vendorReadOnly.call({ modernVendorPanel: true, vendor,
  writeVendorAccess: (received, region) => { assert.equal(received, vendor); assert.equal(region, "ORDERS"); return true; },
}), false);
for (const [state, expected] of [["CheckQueue", false], ["OrderConfirm", false], ["PreparingOrder", true], ["SentOrder", true], ["ToCustomer", true]]) {
  assert.equal(delivery.computed.vendorDeliveryExpanded.call({ vendor_details_expanded: null, basket: { delivery_state: state } }), expected);
}
assert.equal(delivery.computed.vendorDeliveryExpanded.call({ vendor_details_expanded: false, basket: { delivery_state: "PreparingOrder" } }), false);
assert.equal(delivery.computed.vendorDeliveryExpanded.call({ vendor_details_expanded: true, basket: { delivery_state: "CheckQueue" } }), true);
for (const overrides of [{ vendorReadOnly: true }, { basket: { status: "Reserved" } }, { basket: { status: "Payed", reject: { reason: "fixture" } } }]) {
  assert.equal(delivery.computed.vendorProcessingBlocked.call({ modernVendorPanel: true, vendorReadOnly: false, basket: { status: "Payed" }, ...overrides }), true);
}
assert.equal(delivery.computed.vendorProcessingBlocked.call({ modernVendorPanel: true, vendorReadOnly: false, basket: { status: "COD" } }), false);
for (const method of ["sentOrder", "toCustomer", "returnDelivery", "setTracking", "editAddress", "autoSelectService", "refreshDeliveryServiceOrder"]) {
  const context = { modern: true, modernVendorPanel: true, isRolePanel: false, vendorProcessingBlocked: true,
    isDeliveryActionDisabled: true, $emit: () => assert.fail("Denied vendor delivery action: " + method),
  };
  delivery.methods[method].call(context);
  assert.equal(context.busy_sentOrder, undefined);
  assert.equal(context.busy_toCustomer, undefined);
  assert.equal(context.busy_return, undefined);
  assert.equal(context.busy_set_tracking, undefined);
}
for (const overrides of [
  { is_current_receipt_step: false, accept_action: true },
  { is_current_receipt_step: true, accept_action: false },
  { is_current_receipt_step: true, accept_action: true, busy_toCustomer: true, busy_return: true },
]) for (const method of ["toCustomer", "returnDelivery"]) {
  delivery.methods[method].call({ modernVendorPanel: true, vendorProcessingBlocked: false, ...overrides,
    $emit: () => assert.fail("Unverified vendor receipt/return: " + method),
  });
}
delivery.methods.setTracking.call({ modernVendorPanel: true, vendorProcessingBlocked: false, active_track: false,
  $emit: () => assert.fail("Delivered tracking must stay readonly"),
});
for (const [method, event] of [["sentOrder", "confirm-send"], ["toCustomer", "confirm-received"], ["returnDelivery", "returned-delivery"]]) {
  const context = { modern: true, modernVendorPanel: true, isRolePanel: false, vendorProcessingBlocked: false,
    isDeliveryActionDisabled: false, is_current_receipt_step: true, accept_action: true,
    onDeleteLogisticSendingOrderQue: () => assert.fail("Vendor handoff must not mutate the shop batch queue"),
    $emit: (actual, { callback }) => { assert.equal(actual, event); callback(); },
  };
  delivery.methods[method].call(context);
  assert.equal(context[{ sentOrder: "busy_sentOrder", toCustomer: "busy_toCustomer", returnDelivery: "busy_return" }[method]], false);
}
for (const watch of ["basket.id", "basket.delivery_state"]) {
  const context = { vendor_details_expanded: true, accept_action: true };
  delivery.watch[watch].call(context);
  assert.equal(context.vendor_details_expanded, null);
  assert.equal(context.accept_action, false);
}
const revoked = { accept_action: true, dialog_received_by_customer: true, dialog_returned_by_customer: true };
delivery.watch.vendorReadOnly.call(revoked, true);
assert.deepEqual(revoked, { accept_action: false, dialog_received_by_customer: false, dialog_returned_by_customer: false });
for (const method of ["returnDelivery", "refreshDeliveryServiceOrder", "setTracking", "editAddress", "autoSelectService"]) {
  const context = roleContext();
  delivery.methods[method].call(context);
  assert.deepEqual(Object.keys(context).sort(), ["$emit", "isRolePanel", "modern"], method);
}
for (const overrides of [
  { isDeliveryActionDisabled: true },
]) delivery.methods.sentOrder.call(roleContext(overrides));
for (const overrides of [
  { is_current_receipt_step: false, accept_action: true, busy_toCustomer: false },
  { is_current_receipt_step: true, accept_action: false, busy_toCustomer: false },
  { is_current_receipt_step: true, accept_action: true, busy_toCustomer: true },
]) delivery.methods.toCustomer.call(roleContext(overrides));

const sent = roleContext({
  isDeliveryActionDisabled: false,
  onDeleteLogisticSendingOrderQue: () => assert.fail("Role handoff must not mutate the shop shipping queue"),
  $emit: (event, { callback }) => { assert.equal(event, "confirm-send"); callback(); },
});
delivery.methods.sentOrder.call(sent);
assert.equal(sent.busy_sentOrder, false);
const received = roleContext({
  is_current_receipt_step: true, accept_action: true, busy_toCustomer: false,
  $emit: (event, { callback }) => { assert.equal(event, "confirm-received"); callback(); },
});
delivery.methods.toCustomer.call(received);
assert.equal(received.busy_toCustomer, false);
assert.equal(received.dialog_received_by_customer, false);

function renderChild(name) {
  const code = templates.get(name), exports = {};
  vm.runInNewContext(ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (path) => path === "vue" ? Vue : "/fixture/icon.svg" });
  return exports.render;
}
async function childScreen(name, props, globals = {}) {
  const component = components.get(name);
  const passthrough = { inheritAttrs: false, setup: (_, { slots, attrs }) => () => Vue.h("div", attrs,
    [slots.title?.(), slots.actions?.(), slots.default?.()]) };
  const button = { setup: (_, { slots, attrs }) => () => Vue.h("button", {
    ...attrs, "data-route": attrs.to ? JSON.stringify(attrs.to) : undefined,
  }, slots.default?.()) };
  const locals = Object.fromEntries(Object.keys(component.components ?? {}).map((key) => [key, passthrough]));
  if (locals.BOrderStepStatus) {
    locals.UWidgetHeader = { props: ["title"], setup: (props, { slots }) => () => Vue.h("header", [
      Vue.h("h2", [slots.icon?.(), slots.title?.(), props.title]), slots.actions?.(), slots["append-actions"]?.(),
    ]) };
    locals.BOrderStepStatus = { props: ["status"], setup: (props) => () => props.status
      ? Vue.h("span", { "data-step-status": props.status }) : null };
  }
  locals.BBoxInput = { render: () => Vue.h("span", { "data-package-picker": "true" }) };
  locals.BOrderPaymentActionsRefundButton = { render: () => Vue.h("button", { "data-refund-action": "true" }) };
  locals.UNumberInput = { props: ["label"], setup: (props) => () => Vue.h("span", { "data-manual-input": "true" }, props.label) };
  locals.UPrice = { props: ["amount"], setup: (props) => () => Vue.h("output", { "data-amount": props.amount }, String(props.amount)) };
  locals.BTransportationServiceLabels = { render: () => Vue.h("span", { "data-carrier-booking": "true" }) };
  locals.SOrderBillCard = { setup: (_, { slots }) => () => Vue.h("details", [
    slots.summary?.({ finalPrice: 40 }), slots["billing-header"]?.(), slots.append?.(),
  ]) };
  locals.BOrderDashboardTrackingDetails = {
    ...components.get("BOrderDashboardTrackingDetails"), render: renderChild("BOrderDashboardTrackingDetails"),
  };
  const app = Vue.createSSRApp({ ...component, mixins: [], components: locals, render: renderChild(name),
    methods: { ...component.methods, formatCard: (value) => String(value), getLocalDateString: () => "fixture date",
      getFromNowString: () => "fixture elapsed", getLocalTimeString: () => "fixture time",
      getShopImagePath: (value) => value, getUserAvatar: (id) => `/fixture/avatar/${id}` },
  }, props);
  const router = name === "BOrderPaymentRowGiftcard" ? createRouter({
    history: createMemoryHistory(),
    routes: [{
      path: "/gift-card/:gift_card_type_id/list",
      name: "AdminGiftCardManagementPage",
      component: passthrough,
    }],
  }) : null;
  if (router) app.use(router);
  const code = templates.get(name) + templates.get("BOrderDashboardTrackingDetails");
  for (const name of new Set(Array.from(code.matchAll(/resolveComponent\("([^"]+)"/g), (match) => match[1]))) {
    if (router && name === "router-link") continue;
    app.component(name, name === "v-btn" ? button : name === "v-tooltip" ? {
      setup: (_, { slots }) => () => Vue.h("span", slots.activator?.({ props: {} })),
    } : passthrough);
  }
  Object.assign(app.config.globalProperties, {
    $t: (key) => key, $tm: () => [],
    ...(router ? {} : { $route: { params: {}, matched: [] } }),
    $store: { getters: { getOrderSendingQue: [] } },
    GlobalRules: { url: () => () => true },
    ...globals,
  });
  app.directive("copy", { getSSRProps: () => ({}) });
  app.directive("intersect", { getSSRProps: () => ({}) });
  app.provide("$vendor", null);
  return new JSDOM(await renderToString(app)).window.document;
}
for (const state of ["CheckQueue", "PreparingOrder", "SentOrder", "ToCustomer"]) for (const canWrite of [true, false]) {
  const document = await childScreen("BOrderDashboardDelivery", {
    modern: true, isRolePanel: false, shop: { id: 1 },
    vendor: { id: 7, warehouse: {}, transportations: [{ type: "Post", title: "Fixture courier", transportation_services: [{ id: 3, delivery_service: { name: "Fixture service", icon: "/fixture/service.svg" } }] }] },
    basket: { id: 2, status: "Payed", delivery_state: state, reserved_at: "2026-10-29", buyer: { id: 3 },
      delivery_info: { type: "Post", tracking_code: "TRACK-FIXTURE", tracking_url: "https://courier.example.test/track" },
      receiver_info: { name: "Fixture receiver" }, billing: {}, items: [] },
  }, { $route: { params: { vendor_id: 7 }, matched: [{ meta: { vendor: true } }] }, writeVendorAccess: () => canWrite,
    $vuetify: { display: { xs: false, smAndUp: true }, locale: { isRtl: false } },
  });
  const toggle = document.querySelector(".b-order-delivery-vendor__toggle");
  assert.ok(toggle, "Vendor delivery has a named disclosure");
  assert.equal(toggle.getAttribute("aria-expanded"), String(state !== "CheckQueue"));
  assert.ok(document.body.textContent.includes("vendor_fulfillment.delivery.title"));
  const marker = document.querySelector(".b-order-delivery-vendor__heading h2 > [data-step-status]");
  assert.equal(marker?.dataset.stepStatus, state === "ToCustomer" ? "complete" : state !== "CheckQueue" && canWrite ? "active" : undefined);
  assert.ok(document.body.textContent.includes("process_center.modern.bill_summary"), "Bill remains available while delivery details collapse");
  assert.ok(document.body.textContent.includes("Fixture receiver"), "Receiver remains available while delivery details collapse");
  assert.equal(document.querySelectorAll("[data-carrier-booking]").length, state === "PreparingOrder" && canWrite ? 1 : 0);
  const canEditTracking = canWrite && ["PreparingOrder", "SentOrder"].includes(state);
  assert.equal(Array.from(document.querySelectorAll("button")).some((button) =>
    button.textContent.includes("process_center.modern.tracking_edit")), canEditTracking);
  assert.ok(Array.from(document.querySelectorAll("button")).some((button) =>
    button.textContent.includes("process_center.modern.tracking_copy_code")));
  assert.equal(document.querySelector('a[href="https://courier.example.test/track"]')?.target, "_blank");
  assert.equal(document.querySelector('[label="order_delivery.tracking.code"]'), null, "Saved tracking is readable without opening its editor");
  if (state === "CheckQueue") assert.equal(document.querySelector(".b-order-delivery-modern__location").style.display, "none");
}
for (const modern of [true, false]) for (const isRolePanel of [true, false]) {
  const document = await childScreen("BOrderDashboardPreparing", {
    modern, isRolePanel, shop: { transportations: [] },
    basket: { type: "PHYSICAL", status: "Payed", delivery_state: "OrderConfirm", items: [],
      delivery_info: { type: null, weight: 1, volume: { width: 10, height: 10, length: 10 } } },
  }, { writeShopAccess: (region) => region === "ORDERS" });
  assert.equal(document.querySelectorAll("[data-package-picker]").length, isRolePanel ? 0 : 1,
    "Shop box picker must not mount in either role presentation");
  assert.equal(document.querySelectorAll("[data-manual-input]").length, 4,
    "Role packing retains manual weight and dimensions");
  assert.equal(document.querySelector("h2 > [data-step-status]")?.dataset.stepStatus, modern ? "active" : undefined);
}
const preparation = components.get("BOrderDashboardPreparing");
const merchantStatus = (state, status = "Payed", write = true, extraBasket = {}) => ({
  basket: { delivery_state: state, status, ...extraBasket }, writeShopAccess: (region) => region === "ORDERS" && write,
});
const preparationStatus = (context) => preparation.computed.preparationStepStatus.call({ ...context,
  checked: preparation.computed.checked.call(context), in_this_step: preparation.computed.in_this_step.call(context),
  is_ready_action_disabled: false,
});
assert.equal(preparationStatus(merchantStatus("OrderConfirm", "COD", false)), null);
assert.equal(preparationStatus(merchantStatus("PreparingOrder", "COD", false)), "complete");
assert.equal(preparationStatus(merchantStatus("ToCustomer", "Canceled")), null);
assert.equal(preparationStatus(merchantStatus("OrderConfirm", "Reserved")), null);
const deliveryStatus = (context) => delivery.computed.deliveryStepStatus.call({ ...context,
  isDelivered: delivery.computed.isDelivered.call(context), in_this_step: delivery.computed.in_this_step.call(context),
  isDeliveryActionDisabled: false, is_current_receipt_step: delivery.computed.is_current_receipt_step.call(context),
});
assert.equal(deliveryStatus(merchantStatus("PreparingOrder", "COD", false)), null);
assert.equal(deliveryStatus(merchantStatus("PreparingOrder", "COD")), "active");
assert.equal(deliveryStatus(merchantStatus("SentOrder", "COD")), "active");
assert.equal(deliveryStatus(merchantStatus("ToCustomer", "COD", false)), "complete");
assert.equal(deliveryStatus(merchantStatus("ToCustomer", "Payed", true, { reject: "ShopOwnerFault" })), null);
for (const readonly of [true, false]) {
  const cashback = await childScreen("BOrderPaymentRowCashback", { readonly, modern: true,
    order: { cashback_order: { amount_cashback: 3, currency: "USD", cashback: { id: 11, title: "Fixture cashback", description: "Fixture reward" } } },
  });
  assert.ok(cashback.body.textContent.includes("Fixture cashback"));
  assert.equal(cashback.querySelectorAll("[data-route]").length, readonly ? 0 : 1);
  const giftcard = await childScreen("BOrderPaymentRowGiftcard", { readonly, modern: true,
    giftcard: { number: "fixture-card", amount: 3, currency: "USD", type_id: 12, expire_at: "2026-01-08" },
  });
  assert.ok(giftcard.body.textContent.includes("fixture-card"));
  const management = giftcard.querySelector('a[href="/gift-card/12/list"]');
  if (readonly) {
    assert.equal(giftcard.querySelector("a"), null);
  } else {
    assert.equal(management?.target, "_blank");
    assert.equal(management?.rel, "noopener noreferrer");
    assert.ok(management.textContent.includes("global.commons.management"));
  }
}

for (const modern of [true, false]) for (const isRolePanel of [true, false]) {
  const giftCards = [];
  giftCards.sumByKey = () => 0;
  const document = await childScreen("BOrderDashboardCart", {
    modern, isRolePanel, shop: { model: "RETAIL", title: "Fixture shop" },
    basket: { type: "PHYSICAL", status: "Payed", delivery_state: "OrderConfirm", currency: "USD",
      price: 100, tax: 5, gift_cards: giftCards, items: [{ id: 1, price: 100, count: 1, check: false }],
      payment: { currency: "USD", refund_amount: 0, gateway: { actions: ["refund"] } } },
  });
  assert.equal(document.querySelectorAll("[data-refund-action]").length, isRolePanel ? 0 : 1,
    "Native refund operation must not mount in either role presentation");
  for (const key of ["process_center.basket_list.need_to_refund.title",
    "process_center.basket_list.need_to_refund.message", "process_center.basket_list.total_refund.title",
    "process_center.basket_list.need_to_refund.calculated_approximately"]) {
    assert.ok(document.body.textContent.includes(key), `Readonly refund context retained: ${key}`);
  }
  assert.ok(document.querySelector('output[data-amount="105"]'), "Calculated refund amount remains visible");
}

console.log("Role child guards, supported delivery actions, native packing/refund/reward rendering and all twelve SFC compilations passed.");
