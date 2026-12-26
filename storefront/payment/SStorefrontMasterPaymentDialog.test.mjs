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

async function buyBasket(data, user = null, gateway = "dir_usd", params = null) {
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
            AddCurrentGuestCodeToHistory: (...args) => history.push(args),
          },
        };
      }
      if (name.includes("BasketHelper")) {
        return { BasketHelper: { IsServiceAndNeedPricing: () => false } };
      }
      return { default: {} };
    },
    window: { XAPI: { POST_BUY_BASKET: () => "/checkout" } },
    axios: {
      async post(_url, payload) {
        assert.equal(payload.code, user ? undefined : "active-basket-code");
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
  exports.default.methods.buyBasketProduct.call(dialog, gateway, 10, [], params);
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

function readComponentScript(relativePath, imports = {}) {
  const file = new URL(relativePath, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(file, "utf8"));
  assert.deepEqual(errors, []);
  const { outputText } = ts.transpileModule(descriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: false },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => imports[name] ?? {} });
  return exports.default;
}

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
