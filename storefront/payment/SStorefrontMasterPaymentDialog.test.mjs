import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parse } from "@vue/compiler-sfc";
import ts from "typescript";
import { compile, createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

const file = new URL("./SStorefrontMasterPaymentDialog.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"));
assert.deepEqual(errors, []);
const { outputText } = ts.transpileModule(descriptor.script.content, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: false },
});

async function buyBasket(data, user = null, gateway = "dir_usd", params = null, checkout = {}) {
  const history = [];
  const completed = [];
  const redirects = [];
  const errorAlerts = [];
  const submissions = [];
  const notification = {
    showSuccessAlert() {},
    showErrorAlert: (_title, message) => errorAlerts.push(message),
    showLaravelError: (error) => errorAlerts.push(error),
  };
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require(name) {
      if (name.includes("NotificationService")) return { default: notification };
      if (name.includes("StorefrontLocalStorages")) {
        return {
          StorefrontLocalStorages: {
            GetShopGuestCode: () => "active-basket-code",
            GetShopHistoryGuestCodeOfOrder: id => "order-" + id,
            AddCurrentGuestCodeToHistory: (...args) => history.push(args),
          },
        };
      }
      return { default: {} };
    },
    window: { XAPI: {
      POST_BUY_BASKET: () => "/checkout",
      POST_PAY_BILL: (_shop, order, bill) => "/orders/" + order + "/bills/" + bill,
    } },
    axios: {
      async post(_url, payload) {
        assert.equal(_url, checkout.shop_bill ? "/orders/21/bills/7" : "/checkout");
        assert.equal(payload.code, user ? undefined : checkout.shop_bill ? "order-21" : "active-basket-code");
        submissions.push(payload);
        return { data };
      },
    },
  });

  const dialog = {
    $shop: { name: "example-shop" },
    $t: (key) => key,
    type: data.order_type,
    order: { id: 21 },
    bill: { order_id: 21, delivery_price: 0 },
    ...checkout,
    currency: { code: "USD" },
    USER: () => user,
    GetCurrentShopUrl: () => "https://shop.example.test",
    $nextTick: (callback) => queueMicrotask(callback),
    $refs: {
      form_payment_internal: { submit: () => redirects.push([...history]) },
    },
    fillPaymentForm: exports.default.methods.fillPaymentForm,
    delayedHide() {},
    onFinishPayment(result) {
      completed.push({ result, history: [...history] });
    },
  };
  exports.default.methods.buyBasketProduct.call(dialog, gateway, checkout.amount ?? 10, [], params);
  await new Promise(setImmediate);
  assert.equal(dialog.busy_buy, false);
  return { history, completed, redirects, errorAlerts, submissions };
}

test("saves the submitted guest order code before Bank Transfer completes", async () => {
  for (const type of ["VIRTUAL", "SERVICE"]) {
    const response = { dir: true, basket_id: 21, order_type: type, code: "submitted-order-code" };
    const { completed, errorAlerts } = await buyBasket(response);
    assert.deepEqual(errorAlerts, []);
    assert.deepEqual(completed, [{ result: response, history: [[type, 21, response.code]] }]);
  }
});

test("keeps guest order access before redirecting to the hosted payment page", async () => {
  const response = {
    method: "GET", link: "https://payment.example.test/invoice",
    basket_id: 21, order_type: "VIRTUAL", code: "submitted-order-code",
  };
  const { redirects, errorAlerts } = await buyBasket(response, null, "xendit_php");
  assert.deepEqual(errorAlerts, []);
  assert.deepEqual(redirects, [[["VIRTUAL", 21, response.code]]]);
});

test("keeps authenticated and failed checkouts out of guest order history", async () => {
  const response = { dir: true, basket_id: 21, order_type: "VIRTUAL", code: "submitted-order-code" };
  const authenticated = await buyBasket(response, { id: 7 });
  assert.deepEqual(authenticated.history, []);
  assert.deepEqual(authenticated.errorAlerts, []);
  assert.equal(authenticated.completed.length, 1);

  const rejected = await buyBasket({ ...response, error: true, error_msg: "Checkout rejected" });
  assert.deepEqual(rejected.history, []);
  assert.deepEqual(rejected.completed, []);
  assert.deepEqual(rejected.errorAlerts, ["Checkout rejected"]);
});

function readComponentScript(relativePath, imports = {}, globals = {}) {
  const file = new URL(relativePath, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(file, "utf8"));
  assert.deepEqual(errors, []);
  const { outputText } = ts.transpileModule(descriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: false },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => imports[name] ?? {}, ...globals });
  return exports.default;
}

test("a service reservation charges only the quoted amount and pays its balance through the bill", async () => {
  const master = readComponentScript("./SStorefrontMasterPaymentDialog.vue");
  const form = readComponentScript("../../ui/payment/form/UPaymentForm.vue");
  const quote = { amount: 20, remaining: 75, currency: "USD", gateways: ["stripe_usd"] };
  const bill = { sum: 95, delivery_price: 0, service_deposit: quote };
  const stripe = { code: "stripe_usd", enable: true, currency: "USD" };
  const dialog = {
    bill, type: "SERVICE", order: { id: 21, items: [{ product: { pricing: "FIX" } }] },
    $shop: { gateways: [stripe, { code: "cod_usd", cod: true }, { code: "dir_usd", dir: true }, { code: "other_usd" }] },
  };
  for (const [name, getter] of Object.entries(master.computed)) {
    Object.defineProperty(dialog, name, { get: () => getter.call(dialog) });
  }
  assert.deepEqual(dialog.available_gateways, [stripe]);
  const selections = [];
  const checkout = {
    ...form.data(), ...form.methods, bill,
    availableGateways: dialog.available_gateways, currency: { code: "USD" },
    $emit: (_event, payload) => selections.push(payload), $nextTick() {},
  };
  for (const [name, getter] of Object.entries(form.computed)) {
    Object.defineProperty(checkout, name, { get: () => getter.call(checkout) });
  }
  assert.equal(checkout.total_amount_remain_for_pay, 20);
  checkout.selectGateway(stripe);
  assert.equal(selections[0].amount_check, 20);
  const response = { method: "GET", link: "https://payment.example.test/pay", basket_id: 21, order_type: "SERVICE" };
  const first = await buyBasket(response, null, stripe.code, null, { bill, amount: selections[0].amount_check });
  assert.equal(first.submissions[0].amount_check, 20);
  assert.equal(first.submissions[0].service_total_check, 95);
  assert.equal("service_deposit_check" in first.submissions[0], false);
  assert.equal(bill.sum, 95);

  Object.assign(quote, { deposit_amount: 15, cancel_refund: 7.5, no_show_refund: 0 });
  const { submissions: [purchase] } = await buyBasket(response, null, stripe.code, null, { bill, amount: 20 });
  assert.equal(purchase.amount_check, 20);
  assert.equal(purchase.service_total_check, 95);
  assert.equal(purchase.service_deposit_check, 15);
  assert.equal(purchase.service_cancel_refund_check, 7.5);
  assert.equal(purchase.service_no_show_refund_check, 0);

  dialog.order.service_deposit = { ...quote, paid: true, bill_id: 7, gateways: [] };
  dialog.shop_bill = { id: 7, order_id: 21, price: 75 };
  dialog.bill = checkout.bill = { sum: dialog.shop_bill.price };
  assert.deepEqual(dialog.available_gateways, []);
  dialog.order.service_deposit.gateways.push(stripe.code);
  assert.deepEqual(dialog.available_gateways, [stripe]);
  assert.equal(checkout.final_payment, 75);
  const balance = await buyBasket(response, null, stripe.code, null, { ...dialog, amount: checkout.final_payment });
  assert.equal(balance.submissions[0].amount_check, 75);
  assert.equal("service_total_check" in balance.submissions[0], false);
  assert.equal("service_deposit_check" in balance.submissions[0], false);
});

test("a percentage deposit is shown as a rate, never as a fixed price", () => {
  const { computed } = readComponentScript("../product/section/price/SProductSectionPrice.vue", {
    "@selldone/core-js/enums/product/PricingTypes": { PricingTypes: { FIX: { code: "FIX" } } },
  });
  const state = {
    isService: true, service_price: 180, $product: { pricing: "FIX" },
    outputs: { service_deposit_type: "percent", service_deposit: 12.75 },
  };
  assert.equal(computed.reservation_deposit.call(state).percent, 12.75);
  state.outputs.service_deposit = 100;
  assert.equal(computed.reservation_deposit.call(state), null);
});

test("withdrawal sends the confirmed total including zero and blocks ineligible or unconfirmed requests", async () => {
  const requests = [];
  const { computed, methods, watch } = readComponentScript("../order/payment/withdraw/SShopCustomerOrderWithdraw.vue", {
    vue: { defineComponent: component => component },
    axios: { default: { async post(url, body) { requests.push({ url, body }); return { data: { success: true } }; } } },
    "@selldone/core-js/helper/local-storage/StorefrontLocalStorages": {
      StorefrontLocalStorages: { GetShopHistoryGuestCodeOfOrder: id => "guest-" + id },
    },
    "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: { showSuccessAlert() {} } },
  }, { window: { XAPI: { POST_ORDER_BASKET_WITHDRAW: (shop, id) => "/" + shop + "/" + id } } });
  const terms = { enabled: true, eligible: true, payment_supports_auto_refund: true };
  const state = {
    order: { id: 21, service_deposit: { deposit_amount: 20 }, withdraw_order: terms },
    getShop: () => ({ name: "store" }), USER: () => null, $t: key => key, $emit() {},
    confirmed: true, ...methods,
  };
  for (const [key, get] of Object.entries(computed)) Object.defineProperty(state, key, { get: () => get.call(state) });
  state.submitWithdrawOrder();
  terms.service_refund = 0;
  terms.eligible = false;
  state.submitWithdrawOrder();
  assert.equal(requests.length, 0);
  terms.eligible = true;
  state.submitWithdrawOrder();
  state.submitWithdrawOrder();
  await new Promise(setImmediate);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/store/21");
  assert.equal(requests[0].body.code, "guest-21");
  assert.equal(requests[0].body.service_refund_check, 0);
  terms.service_refund = 85;
  watch.serviceRefund.call(state);
  state.submitWithdrawOrder();
  assert.equal(requests.length, 1);
  state.confirmed = true;
  state.USER = () => ({ id: 9 });
  state.submitWithdrawOrder();
  await new Promise(setImmediate);
  assert.equal(requests[1].body.code, undefined);
  assert.equal(requests[1].body.service_refund_check, 85);
  terms.expired = true;
  assert.equal(state.canWithdraw, false);
});

test("paid means both service payments have cleared, and a pending balance has only one payment action", () => {
  const { computed, methods } = readComponentScript("../order/payment/SShopCustomerOrderPaymentWidget.vue", {
    "@selldone/core-js": { Basket: { Status: { Canceled: { code: "Canceled" } } } },
  });
  const deposit = { amount: 20, remaining: 75, paid: true, settled: false, bill_id: 7, gateways: [] };
  const bill = { id: 7, status: "PENDING" };
  const order = { status: "Payed", payment: { amount: 20 }, service_deposit: deposit, transactions_pending: [] };
  const widget = { order, ...methods, bills: [bill] };
  for (const [name, getter] of Object.entries(computed)) {
    if (name !== "bills") Object.defineProperty(widget, name, { get: () => getter.call(widget) });
  }
  assert.equal(widget.isSucceeded, false);
  assert.equal(widget.balanceBlocked(bill), true);
  deposit.gateways.push("stripe_usd");
  assert.equal(widget.balanceBlocked(bill), false);
  order.transactions_pending = [{ status: "RequireAction" }];
  assert.equal(widget.balanceBlocked(bill), true);
  order.transactions_pending = [];
  order.reject = "Declined";
  assert.equal(widget.balanceBlocked(bill), true);
  delete order.reject;
  bill.status = "PAYED";
  bill.payment = { amount: 75 };
  deposit.settled = true;
  assert.equal(widget.balanceBlocked(bill), true);
  assert.equal(widget.isSucceeded, true);
  assert.equal(widget.total_payed, 95);
});

test("previews an online advance, then submits the reviewed split through the COD checkout", async () => {
  const { data, computed, methods } = readComponentScript("../../ui/payment/form/UPaymentForm.vue");
  const cod = { code: "cod_usd", currency: "USD", enable: true, cod: true };
  const online = { code: "stripe_usd", currency: "USD", enable: true };
  const emitted = [];
  const quote = { amount: 2, remaining: 8, currency: "USD", available: true, gateways: [online.code] };
  const checkout = {
    ...data(), ...methods,
    acceptCOD: true,
    availableGateways: [cod, online],
    bill: { sum: 10, cod_deposit: quote },
    currency: { code: "USD" },
    $emit: (event, payload) => emitted.push({ event, payload }),
    $nextTick() {},
  };
  for (const [name, getter] of Object.entries(computed)) {
    Object.defineProperty(checkout, name, { get: () => getter.call(checkout) });
  }

  checkout.selectGateway(cod);
  assert.equal(checkout.selected_deposit_gateway, online.code);
  assert.equal(emitted.length, 0);

  checkout.selected_gift_cards = [{ number: "example-gift-card" }];
  checkout.payDeposit();
  assert.equal(emitted.length, 0);
  checkout.selected_gift_cards = [];

  checkout.payDeposit();
  assert.equal(emitted.length, 1);
  const [{ event, payload }] = emitted;
  assert.equal(event, "select-gateway");
  assert.equal(payload.gateway, cod.code);
  assert.equal(payload.amount_check, 10);
  assert.equal(payload.params.deposit_amount_check, 2);
  assert.equal(payload.params.deposit_gateway_code, online.code);

  const { submissions, errorAlerts } = await buyBasket({
    method: "GET", link: "https://payment.example.test/invoice", basket_id: 21, order_type: "PHYSICAL",
  }, null, payload.gateway, payload.params);
  assert.deepEqual(errorAlerts, []);
  assert.equal(submissions[0].deposit_amount_check, 2);
  assert.equal(submissions[0].deposit_gateway_code, online.code);

  checkout.bill.cod_deposit.available = false;
  assert.equal(checkout.gateways.some((gateway) => gateway.cod), false);
  checkout.bill.cod_deposit = { ...quote, amount: 0, available: true };
  checkout.busy = false;
  checkout.selectGateway(cod);
  assert.equal(emitted[1].payload.params, null);
});

test("shows only the pending leg and never offers to pay a canceled split order", () => {
  const { computed } = readComponentScript("../order/payment/SShopCustomerOrderPaymentWidget.vue", {
    "@selldone/core-js": { Basket: { PhysicalOrderStates: {}, Status: { Canceled: { code: "Canceled" } } } },
  });
  const advance = { id: 1, cod: false, status: "RequireAction" };
  const balance = { id: 2, cod: true, status: "RequireAction" };
  const order = { status: "Reserved", cod_deposit: { paid: false }, transactions_pending: [advance, balance] };
  const paymentWidget = { order };
  for (const [name, getter] of Object.entries(computed)) {
    Object.defineProperty(paymentWidget, name, { get: () => getter.call(paymentWidget) });
  }

  assert.deepEqual(paymentWidget.transactions_pending, [advance]);
  advance.status = "Succeeded";
  order.cod_deposit.paid = true;
  order.status = "COD";
  assert.deepEqual(paymentWidget.transactions_pending, [balance]);
  order.status = "Canceled";
  assert.equal(paymentWidget.transactions_pending.length, 0);
  assert.equal(paymentWidget.isCanceled, true);
  order.cod_deposit = null;
  assert.equal(paymentWidget.transactions_pending, order.transactions_pending);
});

test("a cash receipt awaiting review blocks payment without making the next bill payable", async () => {
  const file = "../order/payment/SShopCustomerOrderPaymentWidget.vue";
  const status = code => ({ code });
  const { data, computed, methods } = readComponentScript(file, {
    "@selldone/core-js": {
      Basket: {},
      Bill: { Status: { PENDING: status("PENDING"), PAYED: status("PAYED"), CANCELED: status("CANCELED") } },
    },
    "@selldone/core-js/enums/product/ProductType": { ProductType: { SUBSCRIPTION: status("SUBSCRIPTION") } },
    "@selldone/core-js/enums/payment/TransactionStatus": { TransactionStatus: { RequireCapture: status("RequireCapture") } },
    "../../../plugins/gtag/GtagEcommerce": { GtagEcommerce: { MeasuringCheckoutSteps() {} } },
  });
  const { descriptor } = parse(readFileSync(new URL(file, import.meta.url), "utf8"));
  const row = descriptor.template.content.match(/<tr\b[^>]*class="s-order-pay__bill"[\s\S]*?<\/tr>/)?.[0];
  assert.ok(row);
  const render = compile(`<table><tbody><template v-for="bill in bills">${row}</template></tbody></table>`);
  const order = { type: "SERVICE", code: "fixture" };
  const first = { id: 1, status: "PENDING", cash_review_pending: true };
  const second = { id: 2, status: "PENDING" };
  const opened = [];
  const widget = { order, ...methods, ShowPaymentDialogBill: (_code, _order, bill) => opened.push(bill.id) };
  async function rows(bills) {
    const app = createSSRApp({
      render, methods,
      data: () => ({ ...data(), order, bills }),
      computed: { isSubscription: computed.isSubscription, current_bill_waiting: computed.current_bill_waiting },
    });
    app.config.globalProperties.$t = key => key;
    app.component("v-btn", (_, { slots }) => h("button", slots.default()));
    app.component("v-icon", () => null);
    app.component("u-price", () => null);
    return (await renderToString(app)).match(/<tr\b[\s\S]*?<\/tr>/g);
  }

  const [review, later] = await rows([first, second]);
  assert.match(review, /order_page\.payment\.cash_review_pending/);
  assert.doesNotMatch(review, /not_paid_yet|pay_now|<button/);
  assert.doesNotMatch(later, /settle_the_earlier_bill_first|cash_review_pending|<button/);
  widget.goToPaymentBill(first);
  assert.deepEqual(opened, []);
  assert.equal(widget.isCashReviewPending({ ...first, status: "PAYED" }), false);
  assert.equal(widget.isCashReviewPending({ ...first, cash_review_pending: "true" }), false);

  first.cash_review_pending = false;
  first.cash_receipt_status = "pending";
  order.bills = [second, first];
  const [unrelated, reported] = await rows(order.bills);
  assert.doesNotMatch(unrelated, /<button|pay_now|earlier_bill/);
  assert.match(reported, /cash_review_pending/);
  widget.goToPaymentBill(second);
  assert.deepEqual(opened, []);
  first.cash_receipt_status = "received";
  first.status = "PAYED";
  const [paid] = await rows([first]);
  assert.match(paid, /global\.actions\.cash_payment.*order_page\.payment\.payment_completed/);
  assert.doesNotMatch(paid, /<button|not_paid_yet|cash_review_pending/);
  widget.goToPaymentBill(first);
  assert.deepEqual(opened, []);
  first.status = "PENDING";
  first.cash_receipt_status = "declined";
  const [declined] = await rows([first]);
  assert.match(declined, /global\.actions\.cash_payment.*global\.status\.rejected/);
  assert.match(declined, /global\.actions\.pay_now/);
  delete first.cash_receipt_status;
  assert.match((await rows([first, second]))[1], /settle_the_earlier_bill_first/);
  for (const bill of [first, second]) {
    const [normal] = await rows([bill]);
    assert.match(normal, /not_paid_yet/);
    assert.match(normal, /global\.actions\.pay_now/);
    widget.goToPaymentBill(bill);
  }
  assert.deepEqual(opened, [1, 2]);
  order.type = "SUBSCRIPTION";
  const [subscription] = await rows([second]);
  assert.doesNotMatch(subscription, /cash_review_pending|pay_now|<button/);
});
