import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { parse, compileScript, compileStyle } from "@vue/compiler-sfc";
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

const requests = [];
const notices = [];
const panel = compileSetup("../../order/billing/rental/SServiceRentalPanel.vue", {
  "../../../product/service/service-rental": rental,
  "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: {
    showSuccessAlert: (...args) => notices.push(["success", ...args]),
    showErrorAlert: (...args) => notices.push(["error", ...args]),
    showLaravelError: (...args) => notices.push(["laravel", ...args]),
  } },
}, {
  axios: { put: (url, body) => new Promise((resolve) => requests.push({ url, body, resolve })) },
  window: { API: { PUT_SERVICE_RENTAL: (shop, basket, item) => `/shops/${shop}/process-center/baskets/${basket}/service/${item}/rental` } },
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

test("merchants mark pickup, extend with a suggested charge and settle the deposit", async () => {
  requests.length = 0;
  notices.length = 0;
  const updates = [];
  const props = Vue.reactive({ ...panelProps({}), editable: true, onUpdated: (value) => updates.push(value) });
  const { host, warnings } = mount(panel, props);
  const click = (text) => {
    const target = [...host.querySelectorAll("button")].find((row) => row.textContent.trim() === text);
    assert.ok(target, `Missing button ${text}`);
    target.click();
  };
  assert.match(host.querySelector(".s-service-rental__state").textContent, /Not picked up yet/);
  click("Mark as picked up");
  assert.equal(requests.at(-1).url, "/shops/1/process-center/baskets/8/service/3/rental");
  assert.deepEqual(plain(requests.at(-1).body), { action: "picked_up" });
  requests.at(-1).resolve({ data: { success: true, service_item: { id: 5 }, service_reservation: null, bill: null } });
  await flush();
  assert.equal(updates.length, 1);
  assert.deepEqual(plain(notices.at(-1)), ["success", null, "Rental updated."]);
  props.serviceItem = { ...props.serviceItem, rental: { picked_up_at: "2026-11-02 09:10:00" } };
  await flush();

  click("Extend rental");
  await flush();
  const date = host.querySelector('input[type="date"]');
  assert.equal(date.value, "2026-11-05");
  date.value = "2026-11-07";
  date.dispatchEvent(new window.Event("input"));
  await flush();
  // 120 over three days, for two more days.
  assert.match(host.textContent, /At the current rate: \$80\.00\./);
  click("Use this amount");
  await flush();
  host.querySelector("form").dispatchEvent(new window.Event("submit"));
  assert.deepEqual(plain(requests.at(-1).body), { action: "extend", end: "2026-11-07", price: 80 });
  requests.at(-1).resolve({ data: { error: true, error_msg: "Not available" } });
  await flush();
  assert.deepEqual(plain(notices.at(-1)), ["error", null, "Not available"]);
  assert.ok(host.querySelector("form"), "A failed extension keeps the form open");

  click("Request deposit");
  await flush();
  assert.equal(host.querySelector('input[type="number"]').value, "50");
  host.querySelector("form").dispatchEvent(new window.Event("submit"));
  assert.deepEqual(plain(requests.at(-1).body), { action: "deposit", deposit_status: "requested", amount: 50, bill: true });
  requests.at(-1).resolve({ data: { success: true, service_item: { id: 5 }, service_reservation: null, bill: { id: 9 } } });
  await flush();

  props.serviceItem = { ...props.serviceItem, rental: { picked_up_at: "2026-11-02 09:10:00", deposit: { status: "collected", amount: 50, currency: "USD" } } };
  await flush();
  click("Return deposit");
  await flush();
  const returned = host.querySelector('input[type="number"]');
  returned.value = "60";
  returned.dispatchEvent(new window.Event("input"));
  await flush();
  assert.equal([...host.querySelectorAll("form button")].at(-1).disabled, true);
  returned.value = "35";
  returned.dispatchEvent(new window.Event("input"));
  const note = host.querySelector('input[type="text"]');
  note.value = " Scratched frame ";
  note.dispatchEvent(new window.Event("input"));
  await flush();
  host.querySelector("form").dispatchEvent(new window.Event("submit"));
  assert.deepEqual(plain(requests.at(-1).body), { action: "deposit", deposit_status: "returned", returned_amount: 35, note: "Scratched frame" });
  requests.at(-1).resolve({ data: { success: true, service_item: { id: 5 }, service_reservation: null, bill: null } });
  await flush();

  props.serviceItem = { ...props.serviceItem, rental: { picked_up_at: "2026-11-02 09:10:00", returned_at: "2026-11-05 08:00:00" } };
  await flush();
  click("Undo return");
  assert.deepEqual(plain(requests.at(-1).body), { action: "returned", at: null });
  props.basket = { ...props.basket, status: "Canceled" };
  await flush();
  assert.equal(host.querySelectorAll("button").length, 0);
  assert.deepEqual(warnings, []);
});

test("an hourly extension sends the new return hour", async () => {
  requests.length = 0;
  const props = panelProps({ picked_up_at: "2026-11-04 09:00:00" }, {
    item: { id: 3, price: 30, count: 2, preferences: { dates: ["2026-11-04", "2026-11-04"], times: [9, 12] } },
    product: { currency: "USD", outputs: { type: "RENTAL", timezone: "UTC", rental: { unit: "hour", hours: [9, 18] } } },
    serviceItem: { id: 5, start_at: "2026-11-04 09:00:00", end_at: "2026-11-04 12:00:00", rental: { picked_up_at: "2026-11-04 09:00:00" } },
    editable: true,
  });
  const { host, warnings } = mount(panel, props);
  [...host.querySelectorAll("button")].find((row) => row.textContent.trim() === "Extend rental").click();
  await flush();
  const hour = host.querySelector("form select");
  assert.equal(hour.value, "12");
  hour.value = "14";
  hour.dispatchEvent(new window.Event("change"));
  await flush();
  // 30 over three hours × 2 items, for two more hours.
  assert.match(host.textContent, /At the current rate: \$40\.00\./);
  host.querySelector("form").dispatchEvent(new window.Event("submit"));
  assert.deepEqual(plain(requests.at(-1).body), { action: "extend", end: "2026-11-04", to_hour: 14, price: 0 });
  assert.deepEqual(warnings, []);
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
