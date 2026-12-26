import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { parse, compileScript, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import ts from "typescript";

// Vue's DOM renderer reads `document` when it loads, so the DOM comes first.
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document });
for (const name of ["Node", "Element", "Document", "HTMLElement", "SVGElement", "MathMLElement", "ShadowRoot", "Event"]) globalThis[name] = dom.window[name];
const require = createRequire(import.meta.url);
const Vue = require("vue");
const { createI18n } = require("vue-i18n");

const NOW = Date.parse("2026-11-04T08:00:00Z");
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [NOW])); }
  static now() { return NOW; }
}
function evaluate(source, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, Date: Clock, Intl, Math, Number, Array, Object, console, ...globals,
    require: (name) => {
      if (dependencies[name]) return dependencies[name];
      throw new Error(`Unresolved test dependency: ${name}`);
    },
  });
  return exports;
}
const read = (relative) => readFileSync(new URL(relative, import.meta.url), "utf8");
const rates = { rate: null };
const rental = evaluate(read("./service-rental.ts"), {
  "@selldone/core-js/helper/price/PriceHelper": { PriceHelper: { getBuyRateValue: () => rates.rate } },
});
const terms = evaluate(read("../../../backoffice/product/service/manage/rental-terms.ts"));

function compileSetup(relative, dependencies, globals) {
  const { descriptor, errors } = parse(read(relative), { filename: relative });
  assert.deepEqual(errors, []);
  for (const style of descriptor.styles)
    assert.deepEqual(compileStyle({ source: style.content, filename: relative, id: "rental", scoped: style.scoped, preprocessLang: style.lang }).errors, []);
  const script = compileScript(descriptor, { id: "rental", inlineTemplate: true });
  return evaluate(script.content, { vue: Vue, "vue-i18n": require("vue-i18n"), ...dependencies }, globals).default;
}
const catalogs = Object.fromEntries(["en", "fa"].map((language) => [language, {
  global: evaluate(read(`../../../../translate/global/${language}.ts`), {
    [`./colors/${language}`]: evaluate(read(`../../../../translate/global/colors/${language}.ts`)),
  }).default,
  ...evaluate(read(`../../../../translate/dashboard/${language}.ts`)).default,
}]));

// Vuetify stand-ins that expose what the tests read.
const select = Vue.defineComponent({
  props: ["modelValue", "items", "itemProps", "label", "disabled"],
  emits: ["update:modelValue"],
  setup: (props, { emit }) => () => Vue.h("label", { "data-select": props.label }, [
    props.label,
    Vue.h("select", {
      disabled: props.disabled,
      value: props.modelValue ?? "",
      onChange: (event) => emit("update:modelValue", event.target.value === "" ? null : (Number.isNaN(Number(event.target.value)) ? event.target.value : Number(event.target.value))),
    }, [Vue.h("option", { value: "" }), ...(props.items ?? []).map((item) => Vue.h("option", {
      value: item.value ?? item.id, disabled: props.itemProps?.(item)?.disabled ?? false,
    }, item.title))]),
  ]),
});
const pass = Vue.defineComponent({ inheritAttrs: false, setup: (_, { slots }) => () => Vue.h("span", slots.default?.()) });
const button = Vue.defineComponent({
  inheritAttrs: false,
  props: ["loading", "disabled", "type"],
  setup: (props, { slots, attrs }) => () => Vue.h("button", { type: props.type ?? "button", disabled: props.disabled, onClick: attrs.onClick }, slots.default?.()),
});
const price = Vue.defineComponent({ props: ["amount", "currency"], setup: (props) => () => Vue.h("span", { "data-price": `${props.amount} ${props.currency}` }) });

function mount(component, props, language = "en", locale = language === "fa" ? "fa-IR" : "en-US") {
  const host = document.createElement("div");
  document.body.append(host);
  // A root that re-renders the component when a reactive `props` changes, as a parent would.
  const app = Vue.createApp({ render: () => Vue.h(component, { ...props }) });
  app.use(createI18n({ legacy: false, locale: language, missingWarn: false, fallbackWarn: false, messages: { [language]: catalogs[language] } }));
  // Formatting uses the full locale, as `getCurrentLanguage().full_locale` does in the app.
  app.config.globalProperties.$i18n.locale = language;
  for (const name of ["v-icon", "v-expand-transition", "v-list-item"]) app.component(name, pass);
  app.component("v-select", select);
  app.component("v-btn", button);
  app.component("u-price", price);
  const warnings = [];
  app.config.warnHandler = (warning) => warnings.push(warning);
  app.mount(host);
  return { host, app, warnings, locale };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
// Values made inside the evaluated modules come from another realm.
const plain = (value) => JSON.parse(JSON.stringify(value));

test("rental length counts whole days, or clock hours across days", () => {
  const daily = { type: "RENTAL", rental: { unit: "day", min: 3 } };
  const hourly = { type: "RENTAL", rental: { unit: "hour", hours: [9, 18], min: 2, max: 8 } };
  assert.equal(rental.rentalUnits(daily, { dates: ["2026-11-03", "2026-11-05"] }), 2);
  assert.equal(rental.rentalLengthProblem(daily, { dates: ["2026-11-03", "2026-11-05"] }), "short");
  assert.equal(rental.rentalUnits(daily, { dates: ["2026-11-03"] }), null);
  assert.equal(rental.rentalUnits(hourly, { dates: ["2026-11-03", "2026-11-03"], times: [10, 13] }), 3);
  assert.equal(rental.rentalUnits(hourly, { dates: ["2026-11-03", "2026-11-04"], times: [17, 10] }), 17);
  assert.equal(rental.rentalUnits(hourly, { dates: ["2026-11-03", "2026-11-03"] }), null);
  assert.equal(rental.rentalLengthProblem(hourly, { dates: ["2026-11-03", "2026-11-03"], times: [10, 11] }), "short");
  assert.equal(rental.rentalLengthProblem(hourly, { dates: ["2026-11-03", "2026-11-03"], times: [9, 18] }), "long");
  assert.equal(rental.rentalLengthProblem(hourly, { dates: ["2026-11-03", "2026-11-03"], times: [9, 12] }), null);
  assert.deepEqual([...rental.rentalHours({ type: "RENTAL" })], [0, 24]);
  assert.equal(rental.isHourlyRental({ type: "BOOKING", rental: { unit: "hour" } }), false);
});

test("return times convert to the service timezone, with midnight as hour 24 of the day before", () => {
  const at = (iso) => new Date(iso);
  assert.deepEqual(plain(rental.localRentalEnd(at("2026-11-03T20:00:00Z"), "UTC", true)), { end: "2026-11-03", to_hour: 20 });
  assert.deepEqual(plain(rental.localRentalEnd(at("2026-11-03T20:30:00Z"), "UTC", true)), { end: "2026-11-03", to_hour: 21 });
  assert.deepEqual(plain(rental.localRentalEnd(at("2026-11-04T00:00:00Z"), "UTC", true)), { end: "2026-11-03", to_hour: 24 });
  assert.deepEqual(plain(rental.localRentalEnd(at("2026-11-03T21:00:00Z"), "Asia/Dubai", false)), { end: "2026-11-04", to_hour: null });
  assert.equal(rental.unitsBetween({ end: "2026-11-03", to_hour: 24 }, { end: "2026-11-04", to_hour: 3 }, true), 3);
  assert.equal(rental.unitsBetween({ end: "2026-11-03", to_hour: null }, { end: "2026-11-06", to_hour: null }, false), 3);
  assert.equal(rental.parseServerTime("2026-11-03 09:00:00").toISOString(), "2026-11-03T09:00:00.000Z");
  assert.equal(rental.parseServerTime("2026-11-03T09:00:00+04:00").toISOString(), "2026-11-03T05:00:00.000Z");
  assert.equal(rental.parseServerTime("soon"), null);
  assert.equal(rental.rentalClock(9, "en-US"), "09:00");
  assert.equal(rental.rentalClock(24, "fa-IR"), "۲۴:۰۰");
});

test("deposits show in the shopper's currency only when the shop has a rate", () => {
  rates.rate = 2;
  assert.deepEqual(plain(rental.serviceAmount({}, 50, "USD", "EUR")), { amount: 100, currency: "EUR" });
  assert.deepEqual(plain(rental.serviceAmount({}, 50, "USD", null)), { amount: 50, currency: "USD" });
  assert.equal(rental.serviceMoney(null, 50, "USD", "EUR", "en-US"), "$50.00");
  assert.equal(rental.serviceMoney({}, 50, "USD", "EUR", "en-US"), "€100.00");
  rates.rate = null;
  assert.equal(rental.serviceMoney({}, 50, "USD", "EUR", "en-US"), "$50.00");
  assert.match(rental.serviceMoney(null, 5, "XTEST", null, "en-US"), /5 XTEST/);
});

test("rental terms match the server limits and save only what is set", () => {
  assert.equal(terms.rentalTermsError(null), "");
  assert.equal(terms.rentalTermsError({ unit: "day", min: 3, max: 2 }), "rental.invalid_length");
  assert.equal(terms.rentalTermsError({ unit: "day", min: 0 }), "rental.invalid_length");
  assert.equal(terms.rentalTermsError({ unit: "day", max: 745 }), "");
  assert.equal(terms.rentalTermsError({ unit: "hour", max: 745 }), "rental.invalid_length");
  assert.equal(terms.rentalTermsError({ unit: "hour", hours: [18, 9] }), "rental.invalid_hours");
  assert.equal(terms.rentalTermsError({ unit: "day", deposit: -1 }), "rental.invalid_deposit");
  assert.equal(terms.rentalTermsError({ unit: "day", locations: [{ id: "a", title: "  " }] }), "rental.invalid_location");
  assert.equal(terms.rentalTermsError({ unit: "hour", hours: [9, 18], min: 2, max: 8, deposit: 50, locations: [{ id: "a", title: "Downtown" }] }), "");
  assert.deepEqual(JSON.parse(JSON.stringify(terms.compactRentalTerms({
    unit: "day", hours: [9, 18], deposit: 0, locations: [{ id: "a", title: " Downtown ", address: "  " }],
  }))), { unit: "day", locations: [{ id: "a", title: "Downtown" }] });
  assert.deepEqual(JSON.parse(JSON.stringify(terms.compactRentalTerms({ unit: "hour", hours: [9, 18], min: 2, deposit: 25 }))), { unit: "hour", min: 2, hours: [9, 18], deposit: 25 });
});

const options = compileSetup("./form/SProductServiceRentalOptions.vue", { "../service-rental": rental });
const hourlyOutputs = {
  type: "RENTAL", timezone: "UTC",
  rental: { unit: "hour", hours: [9, 18], min: 2, max: 8, deposit: 50, locations: [{ id: "loc-a", title: "Downtown", address: "1 Main St" }] },
};
function optionRows(host, label) {
  return [...host.querySelector(`[data-select="${label}"] select`).options].slice(1).map((row) => [Number(row.value) || row.value, row.disabled]);
}

test("the storefront picker blocks passed and full hours and offers only returns that fit", async () => {
  const events = [];
  const props = Vue.reactive({
    outputs: hourlyOutputs, productCurrency: "USD", currency: "USD", dates: ["2026-11-04", "2026-11-04"], times: [null, null], location: null,
    today: "2026-11-04", nowHour: 9, slotAvailable: (date, slot) => slot !== 13, problem: "times",
    "onUpdate:times": (value) => { events.push(["times", value]); props.times = value; },
    "onUpdate:location": (value) => events.push(["location", value]),
  });
  const { host, warnings } = mount(options, props);
  const pickup = optionRows(host, "Pickup time");
  assert.deepEqual(pickup.slice(0, 5), [[9, true], [10, false], [11, false], [12, true], [13, false]]);
  assert.equal(pickup.length, 9);
  assert.equal(host.querySelector('[data-select="Return time"] select').disabled, true);
  assert.match(host.textContent, /Opening hours: 09:00–18:00/);
  assert.match(host.textContent, /Minimum: 2 hours/);
  assert.match(host.textContent, /Maximum: 8 hours/);
  assert.match(host.textContent, /Refundable deposit:/);
  assert.equal(host.querySelector("[data-price]").dataset.price, "50 USD");
  assert.match(host.textContent, /returned after the item comes back/);
  assert.match(host.querySelector('[role="alert"]').textContent, /Choose pickup and return times/);

  const pick = host.querySelector('[data-select="Pickup time"] select');
  pick.value = "13";
  pick.dispatchEvent(new window.Event("change"));
  await flush();
  assert.deepEqual(plain(events.at(-1)), ["times", [13, null]]);
  // 14:00 is shorter than the 2-hour minimum.
  assert.deepEqual(optionRows(host, "Return time"), [[14, true], [15, false], [16, false], [17, false], [18, false]]);
  pick.value = "10";
  pick.dispatchEvent(new window.Event("change"));
  await flush();
  // The full 12:00–13:00 hour blocks every return after 12:00.
  assert.deepEqual(optionRows(host, "Return time").slice(0, 4), [[11, true], [12, false], [13, true], [14, true]]);
  props.times = [10, 12];
  await flush();
  pick.value = "11";
  pick.dispatchEvent(new window.Event("change"));
  // A pickup that makes the chosen return too short clears it.
  assert.deepEqual(plain(events.at(-1)), ["times", [11, null]]);
  props.times = [13, 16];
  props.problem = "long";
  await flush();
  pick.value = "16";
  pick.dispatchEvent(new window.Event("change"));
  // A pickup at or after the chosen return clears the return.
  assert.deepEqual(plain(events.at(-1)), ["times", [16, null]]);
  const location = host.querySelector('[data-select="Pickup location"] select');
  location.value = "loc-a";
  location.dispatchEvent(new window.Event("change"));
  assert.deepEqual(events.at(-1), ["location", "loc-a"]);
  assert.match(host.querySelector('li[role="alert"]').textContent, /Maximum/);
  assert.deepEqual(warnings, []);
});

test("the storefront picker reads in Persian and shows daily terms without hours", () => {
  const persian = mount(options, { outputs: hourlyOutputs, productCurrency: "USD", currency: "USD", dates: ["2026-11-04", "2026-11-05"], times: [10, 9], today: "2026-11-01" }, "fa");
  assert.match(persian.host.textContent, /ساعت کاری/);
  assert.match(persian.host.textContent, /ودیعه‌ی برگشت‌پذیر/);
  // A return on a later day may be earlier on the clock than the pickup.
  const returnLabel = persian.host.querySelectorAll("[data-select]")[1].dataset.select;
  assert.equal(optionRows(persian.host, returnLabel).length, 9);
  const daily = mount(options, { outputs: { type: "RENTAL", rental: { unit: "day", min: 3 } }, dates: [], times: [], problem: "short" });
  assert.equal(daily.host.querySelector("select"), null);
  assert.match(daily.host.querySelector('li[role="alert"]').textContent, /Minimum: 3 days/);
  assert.deepEqual([...persian.warnings, ...daily.warnings], []);
});

test("modern rental fields wait for dates, preserve the draft while saving and omit empty terms", async () => {
  const props = Vue.reactive({ modern: true, outputs: hourlyOutputs, dates: [], times: [10, 13], location: "loc-a" });
  const { host, warnings, app } = mount(options, props);
  const controls = () => [...host.querySelectorAll("select")].map((select) => [select.disabled, select.value]);
  assert.deepEqual(controls(), [[true, "10"], [true, "13"], [false, "loc-a"]]);
  props.dates = ["2026-11-05"];
  await flush();
  assert.deepEqual(controls(), [[false, "10"], [false, "13"], [false, "loc-a"]]);
  props.disabled = true;
  await flush();
  assert.deepEqual(controls(), [[true, "10"], [true, "13"], [true, "loc-a"]]);
  props.outputs = { type: "RENTAL" };
  await flush();
  assert.equal(host.childElementCount, 0);
  assert.deepEqual(warnings, []);
  app.unmount();
});

const appointment = evaluate(read("./service-appointment.ts"), {}, { crypto, TextEncoder });
const panel = compileSetup("../../order/billing/rental/SServiceRentalPanel.vue", {
  "../../../product/service/service-rental": rental,
  "../../../product/service/service-appointment": appointment,
});

function orderComponent(filename, imports, globals) {
  const { descriptor, errors } = parse(read(filename), { filename });
  assert.deepEqual(errors, []);
  const id = "data-v-" + filename.split("/").at(-1).split(".")[0].toLowerCase();
  for (const style of descriptor.styles) {
    const result = compileStyle({ source: style.content, filename, id, scoped: style.scoped, preprocessLang: style.lang });
    assert.deepEqual(result.errors, []);
    document.head.appendChild(document.createElement("style")).textContent = result.code;
  }
  const template = compileTemplate({ source: descriptor.template.content, filename, id });
  assert.deepEqual(template.errors, []);
  return { ...evaluate(descriptor.script.content, imports, globals).default, __scopeId: id,
    render: evaluate(template.code, { vue: Vue }).render };
}
const downloads = [];
const customerItem = orderComponent("../../order/billing/ServiceBillingItem.vue", {
  "../../product/service/service-rental": rental, "../../product/service/service-appointment": appointment,
  "@selldone/core-js/enums/product/ServiceTypes": evaluate(read("../../../../core-js/enums/product/ServiceTypes.ts")),
  "./rental/SServiceRentalPanel.vue": { default: panel },
}, {
  Blob, setTimeout: fn => fn(),
  URL: { createObjectURL: file => { downloads.push({ file }); return "blob:local"; },
    revokeObjectURL: url => { downloads.at(-1).revoked = url; } },
  document: { createElement: () => ({ click() { downloads.at(-1).name = this.download; } }) },
});
const customerCard = orderComponent("./SShopServiceTasks.vue", {
  "../../../storefront/order/billing/ServiceBillingItem.vue": { default: customerItem },
  "../../order/card/SOrderCard.vue": { default: orderComponent("../../order/card/SOrderCard.vue", { "./order-card.scss": {} }) },
  "@selldone/core-js": { Basket: { Status: { Payed: { code: "Payed" } }, ServiceOrderStates: {
    ToCustomer: { code: "ToCustomer" }, PreparingOrder: { code: "PreparingOrder" },
  } } },
});
const shopMessages = Object.fromEntries(["en", "fa"].map(language => [language, {
  ...evaluate(read(`../../../../translate/shop/${language}.ts`)).default,
  global: catalogs[language].global,
}]));
function orderView(items, locale = "en") {
  const props = Vue.reactive({ items, basket: { id: 21, status: "Reserved" } });
  const app = Vue.createApp({ render: () => Vue.h(customerCard, { ...props }) });
  app.use(createI18n({ legacy: false, messages: shopMessages, locale, fallbackLocale: "en", fallbackWarn: false, missingWarn: false }));
  Object.assign(app.config.globalProperties, {
    getProductImage: id => "/fixture/" + id, IMAGE_SIZE_SMALL: 64,
    getCurrentLanguage: () => ({ full_locale: locale === "fa" ? "fa-IR" : "en-US" }),
  });
  for (const name of ["v-icon", "v-img", "v-expand-transition"]) app.component(name, pass);
  app.component("u-price", price);
  app.config.warnHandler = warning => assert.fail(warning);
  const host = document.body.appendChild(document.createElement("div"));
  app.mount(host);
  return { host, props };
}
const serviceLine = (type, options = {}) => ({
  id: 5, product: { id: 8, title: "Work", outputs: { type } }, ...options,
});

test("customer service progress stays read-only and follows a refreshed order", async () => {
  const { host, props } = orderView([]);
  assert.equal(host.querySelector("article"), null);
  props.items = [{ id: 5, product: null }];
  await Vue.nextTick();
  assert.equal(host.querySelector("article"), null);
  props.items = [serviceLine("DEMAND", { preferences: { days: { Monday: [14, 24] } },
    service_item: { price: 0, currency: "USD", tasks: [null, { title: "<i>Windows</i>", progress: 35 }] } })];
  await Vue.nextTick();
  const summary = host.querySelector("button");
  assert.equal(summary.getAttribute("aria-expanded"), "true");
  assert.equal(window.getComputedStyle(summary).display, "grid");
  assert.match(host.textContent, /Monday.*00:00.*14:00/s);
  assert.match(host.textContent, /<i>Windows<\/i>.*35%/s);
  assert.equal(host.querySelector("i, input, textarea, select, [role=slider]"), null);
  assert.equal(host.querySelector("[data-price]").dataset.price, "0 USD");
  summary.click();
  await Vue.nextTick();
  assert.equal(summary.getAttribute("aria-expanded"), "false");
  assert.equal(host.querySelector("#" + summary.getAttribute("aria-controls")).style.display, "none");
  summary.click();
  props.items[0].service_item = { tasks: [{ title: "Polish", progress: 100 }] };
  await Vue.nextTick();
  assert.match(host.textContent, /1 \/ 1.*Polish.*Done/s);
  assert.doesNotMatch(host.textContent, /Windows/);
  props.items = [serviceLine("CUSTOM", { service_item: { tasks: [] } })];
  await Vue.nextTick();
  assert.equal(host.querySelector("button, ol"), null);
  props.items = [];
  await Vue.nextTick();
  assert.equal(host.querySelector("article"), null);
});

test("each service line shows its seller's progress and refreshes after a correction", async () => {
  for (const locale of ["en", "fa", "de"]) {
    const { host, props } = orderView([
      serviceLine("APPOINTMENT", { vendor_service_state: "CustomerNoShow", service_reservation: { status: "confirmed" } }),
      serviceLine("CUSTOM", { id: 8, vendor_service_state: "ToCustomer" }),
    ], locale);
    const [visit, other] = host.querySelectorAll(".s-service-review__reservation");
    const noShow = locale === "fa" ? "عدم حضور مشتری" : "Customer did not attend";
    const messages = shopMessages[locale] ?? shopMessages.en;
    assert.ok(visit.textContent.includes(noShow));
    assert.equal(visit.querySelectorAll('[role="status"]').length, 1);
    assert.ok(other.textContent.includes(messages.global.commons.completed));
    props.items[0].vendor_service_state = "OrderConfirm";
    await Vue.nextTick();
    assert.ok(visit.textContent.includes(messages.order_page.hero.confirmed.title));
    assert.equal(host.textContent.includes(messages.global.commons.waiting_review), false);
    assert.equal(visit.querySelectorAll('[role="status"]').length, 2);
    assert.equal(host.textContent.includes(noShow), false);
    assert.ok(other.textContent.includes(messages.global.commons.completed));
    props.basket.delivery_state = "ToCustomer";
    await Vue.nextTick();
    assert.equal(visit.textContent.includes(messages.order_page.hero.confirmed.title), false);
    assert.ok(other.textContent.includes(messages.global.commons.completed));
    props.basket.status = "Canceled";
    await Vue.nextTick();
    assert.equal(host.textContent.includes(messages.global.commons.vendor + " ·"), false);
    assert.doesNotMatch(host.textContent, /global\.|order_page\./);
  }
});

test("stored dates, capacity and appointment times use the correct service zone in both languages and fallback", () => {
  const item = serviceLine("APPOINTMENT", {
    preferences: { appointment: { date: "2026-11-03", hour: 10, minute: 15, timezone: "Asia/Dubai", slot_minutes: 15 } },
    service_reservation: { status: "pending", timezone: "Asia/Dubai", quantity: 1,
      requested_start_at: "2026-11-03 06:15:00", requested_end_at: "2026-11-03 06:30:00" },
  });
  for (const locale of ["en", "fa", "de"]) {
    const { host } = orderView([item], locale);
    assert.match(host.textContent, locale === "fa" ? /در انتظار تأیید فروشنده.*۱۰:۱۵.*۱۰:۳۰/s : /Awaiting seller confirmation.*10:15.*10:30/s);
    assert.match(host.textContent, /Asia\/Dubai/);
    assert.doesNotMatch(host.textContent, /global\.|service_bill\.|order_page\./);
  }
  const moved = orderView([{ ...item, service_item: { reserved_at: "2026-11-03T08:30:00Z" } }]);
  assert.match(moved.host.textContent, /12:30.*Requested appointment.*10:15/s);
  assert.doesNotMatch(moved.host.textContent, /10:30/);
  const requested = orderView([serviceLine("APPOINTMENT", { preferences: item.preferences })]);
  assert.match(requested.host.textContent, /Requested appointment.*10:15.*15 minutes/s);
  assert.doesNotMatch(requested.host.textContent, /Reservation confirmed/);
});

test("calendar export uses the actual confirmed interval, even if an old service-item time remains", async () => {
  for (const locale of ["en", "fa", "de"]) {
    const { host, props } = orderView([serviceLine("APPOINTMENT", {
      service_item: { reserved_at: "2026-11-03T08:30:00Z" },
      service_reservation: { status: "confirmed", timezone: "Asia/Dubai", customer_timezone: "America/New_York",
        requested_start_at: "2026-11-02 20:15:00", requested_end_at: "2026-11-02 20:30:00" },
      preferences: { appointment: { customer_timezone: "Europe/London" }, note: "PRIVATE" },
    })], locale);
    const messages = shopMessages[locale] ?? shopMessages.en;
    const calendar = () => host.querySelector(".s-service-review__calendar");
    assert.ok(calendar().textContent.includes(messages.order_page.service.add_to_calendar));
    assert.ok(host.textContent.includes(messages.order_page.service.your_timezone));
    assert.ok(host.textContent.includes(messages.order_page.service.provider_time));
    assert.match(host.textContent, locale === "fa" ? /۱۲ آبان.*۰:۱۵.*Asia\/Dubai.*۱۱ آبان.*۱۵:۱۵.*America\/New_York/s :
      /Nov 3.*00:15.*00:30.*Asia\/Dubai.*Nov 2.*15:15.*15:30.*America\/New_York/s);
    assert.doesNotMatch(host.textContent, /12:30|Europe\/London|order_page\./);
    calendar().click();
    const { file, name, revoked } = downloads.at(-1);
    assert.equal(name, "appointment.ics");
    assert.equal(revoked, "blob:local");
    assert.equal(file.type, "text/calendar;charset=utf-8");
    const text = await file.text();
    assert.match(text, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
    assert.match(text, /DTSTART:20261102T201500Z\r\nDTEND:20261102T203000Z\r\n/);
    assert.ok(text.includes("SUMMARY:" + messages.global.service.appointment.title));
    assert.match(text, /UID:appointment-5@selldone\.com\r\n/);
    assert.match(text, /BEGIN:VALARM\r\nTRIGGER:-PT15M\r\nACTION:DISPLAY\r\n/);
    const unfolded = text.replaceAll("\r\n ", "");
    assert.match(unfolded, locale === "fa" ? /DESCRIPTION:.*۱۵:۱۵.*America\/New_York/ : /DESCRIPTION:.*15:15.*America\/New_York/);
    assert.doesNotMatch(text, /Work|PRIVATE|Dubai|ATTENDEE|ORGANIZER/);
    for (const status of ["pending", "held", "released"]) {
      props.items[0].service_reservation.status = status;
      await Vue.nextTick();
      assert.equal(calendar(), null);
    }
    props.items[0].service_reservation.status = "confirmed";
    props.items[0].service_reservation.requested_end_at = null;
    await Vue.nextTick();
    assert.equal(calendar(), null);
  }
});

test("a confirmed on-demand appointment also exports its booked interval", async () => {
  const { host } = orderView([serviceLine("DEMAND", {
    service_reservation: { status: "confirmed", timezone: "Asia/Kolkata",
      requested_start_at: "2026-12-28 03:45:00", requested_end_at: "2026-12-28 04:00:00" },
    preferences: { appointment: { customer_timezone: "America/Los_Angeles" } },
  })]);
  assert.match(host.textContent, /Dec 28.*09:15.*Asia\/Kolkata.*Dec 27.*19:45.*America\/Los_Angeles/s);
  host.querySelector(".s-service-review__calendar").click();
  assert.match(await downloads.at(-1).file.text(), /DTSTART:20261228T034500Z\r\nDTEND:20261228T040000Z/);
});

test("without capacity only a seller-reserved time permits export, respecting duration and cancellation", async () => {
  const { host, props } = orderView([serviceLine("APPOINTMENT", {
    service_item: { start_at: "2026-11-02 20:15:00" },
    preferences: { appointment: { date: "2026-11-03", hour: 24, minute: 15,
      timezone: "Asia/Dubai", customer_timezone: "America/New_York", slot_minutes: 15 } },
  })]);
  const calendar = () => host.querySelector(".s-service-review__calendar");
  assert.equal(calendar(), null);
  assert.match(host.textContent, /Nov 2.*15:15.*America\/New_York.*Nov 3.*00:15.*Asia\/Dubai/s);
  props.items[0].service_item.reserved_at = "2026-11-02 20:15:00";
  await Vue.nextTick();
  calendar().click();
  assert.match(await downloads.at(-1).file.text(), /DTEND:20261102T203000Z/);
  delete props.items[0].preferences.appointment.slot_minutes;
  await Vue.nextTick();
  calendar().click();
  assert.match(await downloads.at(-1).file.text(), /DTEND:20261102T211500Z/);
  for (const state of ["CustomerNoShow", "Rejected", "Canceled"]) {
    props.items[0].vendor_service_state = state;
    await Vue.nextTick();
    assert.equal(calendar(), null);
  }
  props.items[0].vendor_service_state = "OrderConfirm";
  props.basket.status = "Canceled";
  await Vue.nextTick();
  assert.equal(calendar(), null);
});

test("calendar summaries escape text and fold long UTF-8 lines without creating event properties", () => {
  const label = "نوبت، ".repeat(18) + ",;\r\nATTENDEE:ignored";
  const calendar = appointment.appointmentCalendar(new Date(NOW), new Date(NOW + 900000), label, "UTC", "fa-IR");
  assert.doesNotMatch(calendar, /\r\nATTENDEE:/);
  assert.ok(calendar.replaceAll("\r\n ", "").includes("\\,\\; ATTENDEE:ignored"));
  assert.ok(calendar.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
});

test("customers see changed checkout, request-only rental times and zero subscription or charge amounts", () => {
  const { host } = orderView([serviceLine("BOOKING", {
    preferences: { dates: ["2026-11-02", "2026-11-05"] },
    service_item: { start_at: "2026-11-02 15:00:00", end_at: "2026-11-06 09:00:00" },
  })]);
  assert.match(host.textContent, /Check-in.*Nov 2.*Check-out.*Nov 5.*Nov 6.*4 nights/s);
  assert.match(host.querySelector("del").textContent, /Nov 5/);
  const requested = orderView([serviceLine("RENTAL", {
    preferences: { dates: ["2026-11-03", "2026-11-03"], times: [16, 24] },
  })]);
  assert.match(requested.host.textContent, /Pick-up.*Nov 3.*Return.*Nov 4/s);
  for (const type of ["SUBSCRIPTION", "CHARGE"]) {
    const { host } = orderView([serviceLine(type, { service_item: { subscription: 0, charge: 0 } })]);
    assert.match(host.textContent, type === "SUBSCRIPTION" ? /Access period.*0 days/s : /Balance.*0 units/s);
    assert.equal(host.querySelector("input"), null);
  }
});
function panelProps(rentalState = {}, extra = {}) {
  return {
    basket: { id: 8, shop_id: 1, currency: "USD", status: "Reserved", bills: [{ id: 4, status: "PAYED" }] },
    item: { id: 3, price: 120, count: 1, preferences: { dates: ["2026-11-02", "2026-11-05"], location: { id: "loc-a", title: "Downtown", address: "1 Main St" } } },
    product: { currency: "USD", outputs: { type: "RENTAL", timezone: "UTC", rental: { unit: "day", deposit: 50 } } },
    serviceItem: { id: 5, start_at: "2026-11-02 09:00:00", end_at: "2026-11-05 09:00:00", rental: rentalState },
    ...extra,
  };
}

test("customers see the rental state, pickup location and deposit without merchant actions", () => {
  const { host, warnings } = mount(panel, panelProps({ picked_up_at: "2026-11-02 09:10:00", deposit: { status: "requested", amount: 50, currency: "USD", bill_id: 4 } }));
  assert.match(host.querySelector(".s-service-rental__state").textContent, /Picked up/);
  assert.match(host.textContent, /Downtown/);
  assert.match(host.textContent, /1 Main St/);
  assert.equal(host.querySelector("[data-price]").dataset.price, "50 USD");
  // A paid deposit bill counts as collected.
  assert.match(host.textContent, /Refundable deposit.*Paid/s);
  assert.equal(host.querySelectorAll("button").length, 0);
  const late = mount(panel, panelProps({ picked_up_at: "2026-11-02 09:10:00" }, { serviceItem: { id: 5, start_at: "2026-11-01 09:00:00", end_at: "2026-11-03 09:00:00", rental: { picked_up_at: "2026-11-01 09:00:00" } } }));
  assert.match(late.host.querySelector(".s-service-rental__state").textContent, /Overdue/);
  const persian = mount(panel, panelProps({ returned_at: "2026-11-05 08:00:00", picked_up_at: "2026-11-02 09:10:00", deposit: { status: "returned", amount: 50, currency: "USD", returned: 40, kept: 10, note: "Scratch" } }), "fa");
  assert.match(persian.host.textContent, /برگردانده شد/);
  assert.match(persian.host.textContent, /نگه داشته شد — Scratch/);
  assert.deepEqual([...warnings, ...late.warnings, ...persian.warnings], []);
});

const termsEditor = compileSetup("../../../backoffice/product/service/manage/BProductServiceRentalTerms.vue", { "./rental-terms": terms }, { crypto: globalThis.crypto });

test("merchants set the rental unit, opening hours, length, deposit and pickup locations", async () => {
  const saved = [];
  const props = Vue.reactive({ modelValue: { unit: "day" }, currency: "USD", "onUpdate:modelValue": (value) => { saved.push(plain(value)); props.modelValue = value; } });
  const { host, warnings } = mount(termsEditor, props);
  const input = (element, value, type = "input") => { element.value = value; element.dispatchEvent(new window.Event(type)); };
  assert.equal(host.querySelectorAll("select").length, 0);
  assert.match(host.textContent, /No pickup locations/i);
  host.querySelector('input[value="hour"]').dispatchEvent(new window.Event("change"));
  await flush();
  assert.deepEqual(saved.at(-1), { unit: "hour" });
  const [opens, closes] = host.querySelectorAll("select");
  input(opens, "9", "change");
  await flush();
  input(host.querySelectorAll("select")[1], "18", "change");
  await flush();
  assert.deepEqual(saved.at(-1), { unit: "hour", hours: [9, 18] });
  const [min, max, deposit] = host.querySelectorAll('input[type="number"]');
  assert.equal(min.max, "744");
  // Each input is its own task, as when a merchant types.
  input(min, "2");
  await flush();
  input(max, "");
  await flush();
  input(deposit, "50");
  await flush();
  assert.deepEqual(saved.at(-1), { unit: "hour", hours: [9, 18], min: 2, deposit: 50 });
  [...host.querySelectorAll("button")].find((row) => /Add/i.test(row.textContent)).click();
  await flush();
  const added = saved.at(-1).locations;
  assert.equal(added.length, 1);
  assert.match(added[0].id, /^loc-[0-9a-f]{8}$/);
  assert.equal(document.activeElement, host.querySelector("li input"));
  input(host.querySelector("li input"), "Downtown");
  await flush();
  assert.equal(saved.at(-1).locations[0].title, "Downtown");
  assert.equal(terms.rentalTermsError(saved.at(-1)), "");
  host.querySelector("li button").click();
  await flush();
  assert.equal("locations" in saved.at(-1), false);
  input(host.querySelectorAll("select")[0], "0", "change");
  await flush();
  input(host.querySelectorAll("select")[1], "24", "change");
  await flush();
  // The all-day window is the default and is not stored.
  assert.equal("hours" in saved.at(-1), false);
  props.modelValue = { unit: "day", min: 3 };
  await flush();
  assert.equal(host.querySelector('input[type="number"]').max, "3660");
  const persian = mount(termsEditor, { modelValue: { unit: "hour", hours: [9, 18] }, disabled: true }, "fa");
  assert.equal(persian.host.querySelectorAll("button").length, 0);
  assert.equal(persian.host.querySelector("select").disabled, true);
  assert.match(persian.host.textContent, /۰۹:۰۰/);
  assert.deepEqual([...warnings, ...persian.warnings], []);
});
