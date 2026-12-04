import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createI18n } from "vue-i18n";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const filename = new URL("./SStorefrontRetrieveShareOrder.vue", import.meta.url).pathname;
const { descriptor, errors } = parse(read("./SStorefrontRetrieveShareOrder.vue"));
const template = compileTemplate({
  source: descriptor.template.content,
  filename,
  id: "shared-cart-test",
  transformAssetUrls: { includeAbsolute: true },
});
assert.deepEqual([...errors, ...template.errors], []);

function evaluate(source, require, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText, { exports, require, ...globals });
  return exports;
}

const messages = Object.fromEntries(["en", "fa"].map((locale) => [
  locale,
  {
    ...evaluate(read(`../../../../translate/shop/${locale}.ts`)).default,
    global: { actions: { close: locale === "fa" ? "بستن" : "Close" } },
  },
]));
const { render } = evaluate(template.code, () => Vue);
const token = "a".repeat(32);
const signature = "b".repeat(64);
const cartShare = `${token}.1800000000.${signature}`;
const xapiUrl = `/xapi/shops/@sample-store/cart-shares/${token}?expires=1800000000&signature=${signature}`;
const item = {
  id: "10-7",
  product_id: 10,
  variant_id: 7,
  count: 2,
  product: { title: "Linen shirt", icon: "main.png" },
  variant: { id: 7, image: "variant.png" },
};

function fixture(query, { guest = false, user = null } = {}) {
  const requests = [];
  const events = [];
  const notices = [];
  const headers = {};
  const request = (method, url, body) => new Promise((resolve, reject) =>
    requests.push({ method, url, body, resolve: (data) => resolve({ data }), reject }),
  );
  const notificationMethods = ["showLaravelError", "showErrorAlert", "showSuccessAlert"];
  const notifications = Object.fromEntries(notificationMethods.map((key) => [
    key, (...args) => notices.push([key, ...args]),
  ]));
  const authMixin = evaluate(read("../../../mixin/auth/AuthMixin.ts"), () => ({
    EventBus: { $emit: (...event) => events.push(event) },
  })).default;
  const currencyMixin = evaluate(read("../../../mixin/currency/CurrencyMixin.ts"), () => ({
    CurrencyHelper: { GetUserSelectedCurrency: () => ({ code: "USD" }) },
  })).default;
  const component = evaluate(descriptor.script.content, (name) => {
    if (name.endsWith("AuthMixin.ts")) return { default: authMixin };
    if (name.endsWith("CurrencyMixin.ts")) return { default: currencyMixin };
    if (name.endsWith("NotificationService.ts")) return { default: notifications };
    if (name.endsWith("ShopOptionsHelper")) return { ShopOptionsHelper: { HasGuestCheckout: () => guest } };
    return { default: { render: () => Vue.h("span") } };
  }, {
    axios: {
      defaults: { headers: { common: headers } },
      get: (url) => request("GET", url),
      post: (url, body) => request("POST", url, body),
      isAxiosError: (error) => !!error.isAxiosError,
    },
    window: {
      XAPI: {
        selldone_xapi_url: "/xapi",
        POST_BASKET_IMPORT: (shop, type) => `/xapi/shops/@${shop}/basket/${type}/import`,
      },
      $storefront: {
        currency: { code: "EUR" },
        routes: { BASKET_PAGE: "basket-page", PRODUCT_PAGE: "product-page" },
      },
    },
  }).default;

  const shop = { id: 1, name: "sample-store", icon: "shop.png" };
  const state = {
    ...component.data(),
    ...component.mixins[1].data(),
    $t: (key) => key,
    $shop: shop,
    $route: { query },
    $router: { push: (route) => events.push(["navigate", route.name, route.params.type]) },
    $store: { getters: { getBusyShop: false, getBusyUser: false, getForceHideNavigation: false } },
    $localstorage_base_path: () => "sample-store",
    USER: () => user,
    fetchBasketAndShop: () => events.push(["refresh"]),
  };
  for (const mixin of [...component.mixins, component]) {
    for (const [name, method] of Object.entries(mixin.methods)) {
      state[name] = method.bind(state);
    }
  }
  for (const [name, computed] of Object.entries(component.computed)) {
    Object.defineProperty(state, name, { get: () => computed.call(state) });
  }
  return { component, state, requests, events, notices, headers };
}

test("manual cart keeps native login and adds the signed selection with current currency", async () => {
  const { state, requests, events } = fixture({ cart_share: cartShare });
  const preview = state.fetch();
  assert.equal(requests[0].method, "GET");
  assert.equal(requests[0].url, xapiUrl);
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;
  assert.equal(state.itemImage(item), "variant.png");
  await state.importOrder();
  assert.deepEqual(events, [["need-login", true]]);
  assert.equal(requests.length, 1);

  state.$store.getters.getForceHideNavigation = true;
  assert.equal(state.import_blocked, true);
  await state.importOrder();
  assert.equal(requests.length, 1);
  state.$store.getters.getForceHideNavigation = false;

  state.USER = () => ({ id: 1 });
  state.$store.getters.getBusyShop = true;
  assert.equal(state.import_blocked, true);
  await state.importOrder();
  assert.equal(requests.length, 1);
  state.$store.getters.getBusyShop = false;

  const adding = state.importOrder();
  await state.importOrder();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].method, "POST");
  assert.equal(requests[1].url, xapiUrl);
  assert.deepEqual(JSON.parse(JSON.stringify(requests[1].body)), { currency: "EUR" });
  requests[1].resolve({ success: true, basket: { type: "PHYSICAL" } });
  await adding;
  assert.deepEqual(events.slice(1), [["navigate", "basket-page", "PHYSICAL"], ["refresh"]]);
});

test("rejects malformed links and clears a stale preview after navigation", async () => {
  const { state, requests } = fixture({ cart_share: cartShare });
  const preview = state.fetch();
  state.$route.query = { cart_share: "malformed" };
  await state.fetch();
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;
  assert.equal(requests.length, 1);
  assert.equal(state.items, null);
  assert.equal(state.preview_error, true);
  await state.importOrder();
  assert.equal(requests.length, 1);

  state.$route.query = { cart_share: cartShare };
  for (const status of [403, 404, 410, 422]) {
    const unavailable = state.fetch();
    requests.at(-1).reject({ isAxiosError: true, response: { status } });
    await unavailable;
    assert.equal(state.preview_error, true);
    assert.equal(state.show, true);
  }
});

test("forwards the signed email source on preview and add and rejects other sources", async () => {
  const { state, requests } = fixture({
    cart_share: cartShare,
    cart_share_source: "email",
  }, { guest: true });
  const signedEmailUrl = `/xapi/shops/@sample-store/cart-shares/${token}?expires=1800000000&source=email&signature=${signature}`;

  const preview = state.fetch();
  assert.equal(requests[0].method, "GET");
  assert.equal(requests[0].url, signedEmailUrl);
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;

  const adding = state.importOrder();
  assert.equal(requests[1].method, "POST");
  assert.equal(requests[1].url, signedEmailUrl);
  assert.deepEqual(JSON.parse(JSON.stringify(requests[1].body)), { currency: "EUR" });
  requests[1].resolve({ success: true, basket: { type: "PHYSICAL" } });
  await adding;

  for (const source of ["Email", "", null, ["email", "email"]]) {
    state.$route.query = { cart_share: cartShare, cart_share_source: source };
    await state.fetch();
    assert.equal(requests.length, 2);
    assert.equal(state.preview_error, true);
  }
});

test("manual cart keeps the selection and shows an actionable error after failed add", async () => {
  const { state, requests, events } = fixture({ cart_share: cartShare }, { guest: true });
  const preview = state.fetch();
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;
  const adding = state.importOrder();
  requests[1].reject({
    isAxiosError: true,
    response: { status: 422, data: { errors: { items: ["Check the available quantity."] } } },
  });
  await adding;
  assert.equal(state.import_error, "Check the available quantity.");
  assert.equal(state.items[0], item);
  assert.equal(state.import_blocked, false);
  assert.deepEqual(events, []);

  const retry = state.importOrder();
  assert.equal(state.import_error, null);
  requests[2].reject({ isAxiosError: true, response: { status: 410 } });
  await retry;
  assert.equal(state.preview_error, true);
  assert.equal(state.items, null);
  assert.equal(state.show, true);
});

const guestValidationError = {
  isAxiosError: true,
  response: { status: 422, data: { errors: { "S-Guest": ["Refresh the cart and try again."] } } },
};

test("manual cart retries once with a renewed guest session", async () => {
  const { state, requests, events, headers } = fixture({ cart_share: cartShare }, { guest: true });
  const preview = state.fetch();
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;

  headers["S-Guest"] = "expired-guest";
  state.fetchBasketAndShop = () => {
    headers["S-Guest"] = "refreshed-guest";
    events.push(["refresh"]);
  };
  const adding = state.importOrder();
  requests[1].reject(guestValidationError);
  await new Promise(setImmediate);
  await state.importOrder();
  assert.equal(requests.length, 3);
  assert.equal(requests[2].url, xapiUrl);
  assert.equal(requests[2].body.currency, "EUR");
  requests[2].reject(guestValidationError);
  await adding;
  assert.deepEqual(events, [["refresh"]]);
  assert.equal(state.import_error, "Refresh the cart and try again.");
  assert.equal(state.items[0], item);
});

test("manual cart cancels the guest retry when the link, shop, or customer changes", async () => {
  for (const change of [
    (state) => { state.$route.query = { cart_share: "changed" }; },
    (state) => { state.$shop = { ...state.$shop, id: 2 }; },
    (state) => { state.USER = () => ({ id: 1 }); },
  ]) {
    const { state, requests, headers } = fixture({ cart_share: cartShare }, { guest: true });
    const preview = state.fetch();
    requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
    await preview;

    state.fetchBasketAndShop = () => {
      headers["S-Guest"] = "refreshed-guest";
      change(state);
    };
    const adding = state.importOrder();
    requests[1].reject(guestValidationError);
    await adding;
    assert.equal(requests.length, 2);
    assert.equal(state.import_error, null);
  }
});

test("manual cart shows business errors and requires an explicit success response", async () => {
  const { state, requests, events, notices } = fixture({ cart_share: cartShare }, { guest: true });
  const preview = state.fetch();
  requests[0].resolve({ shared_cart: true, type: "PHYSICAL", items: [item] });
  await preview;
  for (const [response, error] of [
    [{ error: true, error_msg: "Sign in again to continue." }, "Sign in again to continue."],
    [{ basket: { type: "PHYSICAL" } }, "share_order.shared_cart_add_failed"],
  ]) {
    const adding = state.importOrder();
    requests.at(-1).resolve(response);
    await adding;
    assert.equal(state.import_error, error);
    assert.equal(state.show, true);
  }
  assert.deepEqual(events, []);
  assert.deepEqual(notices, []);

  state.$router.push = () => Promise.reject(new Error("Navigation failed"));
  const adding = state.importOrder();
  requests.at(-1).resolve({ success: true, basket: { type: "PHYSICAL" } });
  await adding;
  assert.equal(state.import_error, null);
  assert.equal(state.show, false);
  assert.deepEqual(events, [["refresh"]]);
  assert.deepEqual(notices.map(([key]) => key), ["showSuccessAlert", "showLaravelError"]);
});

test("existing shared orders still use the original import payload", async () => {
  const { state, requests } = fixture({ retrieve: "https:__store.example_retrieve~expires=1|signature=a" }, { guest: true });
  const preview = state.fetch();
  assert.equal(requests[0].url, "https://store.example/retrieve?expires=1&signature=a");
  const address = { name: "Sample recipient" };
  requests[0].resolve({ type: "PHYSICAL", items: [item], receiver_info: address });
  await preview;
  const adding = state.importOrder();
  assert.equal(requests[1].url, "/xapi/shops/@sample-store/basket/PHYSICAL/import");
  assert.equal(requests[1].body.currency, "USD");
  assert.equal(requests[1].body.items[0], item);
  assert.equal(requests[1].body.receiver_info, address);
  requests[1].resolve({ success: true, basket: { type: "PHYSICAL" } });
  await adding;
});

test("renders populated manual shares in English and Persian", async () => {
  for (const locale of ["en", "fa"]) {
    const { component, state } = fixture({ cart_share: cartShare });
    const app = Vue.createSSRApp({
      ...component,
      render,
      watch: {},
      data: () => ({ ...component.data(), show: true, items: [item] }),
    });
    app.use(createI18n({ legacy: false, messages, locale }));
    app.provide("$shop", state.$shop);
    app.config.globalProperties.$route = state.$route;
    app.config.globalProperties.$store = state.$store;
    app.config.globalProperties.$vuetify = { display: { xs: true } };
    app.config.globalProperties.getShopImagePath = (path) => `/sample-assets/${path}`;
    app.config.warnHandler = (message) => assert.fail(message);
    const content = {
      props: ["modelValue"],
      setup: (_, { slots }) => () => Vue.h("div", [slots.prepend?.(), slots.default?.()]),
    };
    for (const name of ["VDialog", "VCard", "VCardTitle", "VAvatar", "VCardText", "VContainer",
      "VList", "VListItem", "VListItemTitle", "VListItemSubtitle", "VIcon", "VCardActions",
      "VBtn", "VProgressLinear", "VRow", "VCol", "UPrice", "RouterLink"]) {
      app.component(name, content);
    }
    app.component("VImg", { props: ["src"], setup: (props) => () => Vue.h("img", { src: props.src }) });
    const html = await renderToString(app);
    assert.ok(html.includes(messages[locale].share_order.shared_cart_title));
    assert.ok(html.includes(messages[locale].share_order.shared_cart_action));
    assert.ok(html.includes(messages[locale].share_order.shared_cart_quantity.replace("{count}", "2")));
    assert.ok(html.includes("Linen shirt"));
    assert.ok(html.includes("/sample-assets/variant.png"));
    assert.ok(!html.includes(messages[locale].share_order.import_order_action));
  }
});
