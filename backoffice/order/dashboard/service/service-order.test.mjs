// The Schedule, Details & pricing and Progress cards of a service order, with the real copy in English and Persian.
// Synthetic orders and in-memory requests only.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { afterEach, mock } from "node:test";
import { JSDOM } from "jsdom";
import { parse, compileScript, compileStyle, compileTemplate } from "@vue/compiler-sfc";
import ts from "typescript";

// Vue's DOM renderer reads `document` when it loads, so the DOM comes first.
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document });
for (const name of ["Node", "Element", "Document", "HTMLElement", "SVGElement", "MathMLElement", "ShadowRoot", "Event"]) globalThis[name] = dom.window[name];
const require = createRequire(import.meta.url);
const Vue = require("vue");
const { createI18n } = require("vue-i18n");

const NOW = Date.parse("2026-12-24T08:00:00Z"); // A Thursday.
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [NOW])); }
  static now() { return NOW; }
}

// ━━━━━━━━━ Loader: the real files, with stand-ins only at the package edges ━━━━━━━━━
const here = dirname(fileURLToPath(import.meta.url));
const packages = join(here, "../../../../../");
const requests = [];
const notices = [];
let answer = () => ({ success: true });
const url = (name) => (...ids) => [name, ...ids].join("/");
const globals = {
  Date: Clock,
  axios: { put: async (endpoint, body) => { requests.push({ endpoint, body: JSON.parse(JSON.stringify(body ?? null)) }); return { data: answer(endpoint, body) }; } },
  window: {
    API: { PUT_CONFIRM_SERVICE_RESERVATION: url("approve"), PUT_SERVICE_ITEM: url("item"), PUT_SERVICE_ITEM_TASKS: url("tasks"), PUT_SERVICE_RENTAL: url("rental") },
    VAPI: { PUT_MY_VENDOR_SERVICE_ITEM_TASKS: url("vendor-tasks") },
  },
};
const cache = new Map();
function run(code, file, resolve) {
  const { outputText } = ts.transpileModule(code, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function("exports", "require", ...Object.keys(globals), outputText)(exports, resolve, ...Object.values(globals));
  return exports;
}
const only = (path) => run(readFileSync(join(packages, path), "utf8"), path, () => ({}));
const { Basket } = only("core-js/models/shop/order/basket/basket.model.ts");
const edges = {
  vue: Vue,
  vuetify: { useDisplay: () => ({ smAndDown: Vue.ref(false) }) },
  "@selldone/core-js": { Basket, ShopURLs: { MainShopUrl: () => "/shop" } },
  "@selldone/core-js/enums/product/ServiceTypes": only("core-js/enums/product/ServiceTypes.ts"),
  "@selldone/core-js/enums/payment/Currency": { Currency: { USD: { unicode: "$" } } },
  "@selldone/core-js/helper/price/PriceHelper": { PriceHelper: {} },
  "@selldone/components-vue/ui/sortable/USortableList.ts": { __esModule: true, default: {
    props: ["modelValue"],
    setup: (props, { slots }) => () => Vue.h("ul", props.modelValue.map((element, index) => slots.item({ element, index }))),
  } },
  "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: {
    showSuccessAlert: (_, text) => notices.push(["success", text]),
    showErrorAlert: (_, text) => notices.push(["error", text]),
    showLaravelError: () => notices.push(["laravel"]),
  } },
};
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const resolve = (name) => {
    if (edges[name]) return edges[name];
    if (/UPrice(Input)?\.vue$/.test(name)) return { default: name.includes("Input") ? priceInput : price };
    assert.match(name, /^\./, `Unresolved test dependency ${name}`);
    return load(join(dirname(file), /\.(vue|ts)$/.test(name) ? name : name + ".ts"));
  };
  const source = readFileSync(file, "utf8");
  if (!file.endsWith(".vue")) return cache.set(file, run(source, file, resolve)).get(file);
  const { descriptor, errors } = parse(source, { filename: file });
  assert.deepEqual(errors, []);
  for (const style of descriptor.styles)
    assert.deepEqual(compileStyle({ source: style.content, filename: file, id: "s", scoped: style.scoped, preprocessLang: style.lang }).errors, []);
  const script = compileScript(descriptor, { id: "s", inlineTemplate: true });
  const component = run(script.content, file, resolve).default;
  if (!descriptor.scriptSetup) {
    const template = compileTemplate({ source: descriptor.template.content, filename: file, id: "s", compilerOptions: { bindingMetadata: script.bindings } });
    assert.deepEqual(template.errors, []);
    component.render = run(template.code, file, resolve).render;
  }
  return cache.set(file, { default: component }).get(file);
}
const price = { props: ["amount", "currency"], setup: (props) => () => Vue.h("span", `$${props.amount}`) };
const priceInput = {
  inheritAttrs: false, props: ["modelValue"], emits: ["update:modelValue"],
  setup: (props, { emit }) => () => Vue.h("input", { "data-price": "", value: props.modelValue ?? "", onInput: (event) => emit("update:modelValue", event.target.value === "" ? null : Number(event.target.value)) }),
};
const button = {
  inheritAttrs: false, props: ["loading", "disabled", "type", "variant", "color", "icon"],
  setup: (props, { slots, attrs }) => () => Vue.h("button", { type: props.type ?? "button", "data-variant": props.variant, ...attrs, disabled: props.disabled }, [slots.prepend?.(), slots.default?.(), slots.append?.()]),
};
const dialog = { props: ["modelValue"], setup: (props, { slots }) => () => (props.modelValue ? Vue.h("div", { "data-dialog": "" }, slots.default()) : null) };
const pass = { setup: (_, { slots }) => () => Vue.h("div", slots.default?.()) };
// An open menu, so its links are in the page.
const menu = { setup: (_, { slots }) => () => Vue.h("div", [slots.activator({ props: {} }), slots.default()]) };
const menu_item = { props: ["title", "to"], setup: (props, { attrs }) => () => Vue.h("a", { ...attrs, "data-to": JSON.stringify(props.to) }, props.title) };
const picker = { props: ["modelValue", "allowedDates"], emits: ["update:modelValue"], setup: (props, { emit }) => { calendar = { props, emit }; return () => Vue.h("div", { "data-calendar": "" }); } };
let calendar;

const catalogs = Object.fromEntries(["en", "fa"].map((language) => {
  const translate = (path) => run(readFileSync(join(packages, "translate", path), "utf8"), path, (name) => ({ default: translate(join(dirname(path), name + ".ts")) })).default;
  return [language, { global: translate(`global/${language}.ts`), ...translate(`dashboard/${language}.ts`) }];
}));

const mounted = [];
/** Mounts a card; anything Vue warns about or the catalog misses fails the test that caused it. */
function mount(name, props, { language = "en", writable = true, route = {} } = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const problems = [];
  const events = [];
  const component = load(join(here, "..", name)).default;
  const listeners = Object.fromEntries((component.emits ?? []).map((event) => ["on" + event.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(""), (...args) => events.push([event, ...args])]));
  const app = Vue.createApp({ render: () => Vue.h(component, { ref: "card", shop: { id: 1, title: "Fixture shop" }, ...props, ...listeners }) });
  app.use(createI18n({ legacy: false, locale: language, missing: (_, key) => { problems.push("Missing " + key); }, messages: { [language]: catalogs[language] } }));
  Object.assign(app.config.globalProperties, {
    getCurrentLanguage: () => ({ full_locale: language === "fa" ? "fa-IR" : "en-US" }),
    writeShopAccess: (region) => region === "ORDERS" && writable,
    getProductImage: () => "thumb.png", getShopImagePath: () => "icon.png", IMAGE_SIZE_SMALL: 64,
    getBasketOrderCode: ({ id }) => "SS-" + id, copyToClipboard: (text) => events.push(["copied", text]), $route: { params: route },
  });
  for (const [tag, stub] of Object.entries({ "v-btn": button, "v-dialog": dialog, "v-card": pass, "v-tooltip": { render: () => null }, "v-menu": menu, "v-list": pass, "v-list-item": menu_item, "v-divider": { render: () => null }, "v-icon": { render: () => null }, "v-date-picker": picker, "u-price": price })) app.component(tag, stub);
  app.config.warnHandler = (warning) => problems.push(warning);
  app.mount(host);
  mounted.push(() => { app.unmount(); host.remove(); return problems; });
  const find = (text) => [...host.querySelectorAll("button")].filter((row) => (row.getAttribute("aria-label") ?? read(row)) === text);
  return {
    host, events,
    text: () => read(host),
    buttons: () => [...host.querySelectorAll("button")].map((row) => row.getAttribute("aria-label") ?? read(row)),
    button: (text) => find(text)[0],
    async click(text) { assert.ok(find(text)[0], `Missing button "${text}"`); find(text)[0].click(); await flush(); },
    async type(input, value, event = "input") { input.value = value; input.dispatchEvent(new window.Event(event, { bubbles: true })); await flush(); },
    async submit() { host.querySelector("form").dispatchEvent(new window.Event("submit")); await flush(); },
  };
}
// Direction marks and narrow spaces are for the eye; the assertions read plain text.
const read = (node) => node.textContent.replace(/[\u2066-\u2069]/g, "").replace(/[\s\u202f\u2009]+/g, " ").trim();
const flush = async () => { for (let index = 0; index < 6; index++) await new Promise((resolve) => setImmediate(resolve)); };
afterEach(() => {
  requests.length = notices.length = 0;
  answer = () => ({ success: true });
  assert.deepEqual([...new Set(mounted.splice(0).flatMap((close) => close()))], []);
});

// ━━━━━━━━━ Fixtures ━━━━━━━━━
const service = load(join(here, "service-order.ts"));
const { CheckQueue, OrderConfirm, PreparingOrder, ToCustomer } = Object.fromEntries(Object.entries(Basket.ServiceOrderStates).map(([key, state]) => [key, state.code]));
let next_id = 100;
const line = (type, values = {}, outputs = {}) => ({
  id: next_id++, product_id: 9, count: 1, price: 100, offer_amount: 0, vendor_id: null, preferences: {}, service_reservation: null,
  service_item: { id: 5, price: 100 }, product: { title: `${type} service`, currency: "USD", outputs: { type, timezone: "UTC", ...outputs } }, ...values,
});
const order = (items, values = {}) => Vue.reactive({
  id: 8, currency: "USD", price: 100 * items.length, status: "Payed", delivery_state: CheckQueue, reject: null,
  payment: { status: "Succeeded", currency: "USD", amount: 100 * items.length, payment_at: "2026-12-20T10:00:00Z" }, bills: [], items, vendor_orders: [], ...values,
});
const reservation = (status, from, to, values = {}) => ({ status, timezone: "Asia/Dubai", quantity: 1, room_title: null, requested_start_at: from, requested_end_at: to, ...values });
const stay = (status, values) => line("BOOKING", { service_reservation: reservation(status, "2026-12-28 10:00:00", "2026-12-31 08:00:00", { room_title: "Garden room" }), ...values });
const day = service.dayIndex;

// ━━━━━━━━━ Shared views ━━━━━━━━━
test("the schedule keeps decisions first, reads the service's time zone and lists what has no time", () => {
  const late = line("RENTAL", { service_item: { start_at: "2027-01-05 20:30:00", end_at: "2027-01-06 20:30:00" } }, { timezone: "Asia/Dubai" });
  const pending = stay("pending", { service_reservation: reservation("pending", "2027-02-01 10:00:00", "2027-02-02 08:00:00") });
  const weekly = line("APPOINTMENT", { preferences: { days: { Sunday: [24, 9], Friday: [15] } } });
  const open = line("BOOKING", { service_item: null });
  const items = [line("DEMAND", { service_item: null }), open, late, line("SUBSCRIPTION"), weekly, pending, line("CUSTOM")];
  const entries = service.serviceSchedule(order(items), NOW);
  assert.deepEqual(entries.map((entry) => entry.state), ["pending", "ask", "confirmed", "ask"]);
  assert.deepEqual(entries.map((entry) => entry.item.id), [pending, weekly, late, open].map((item) => item.id));
  // 20:30 UTC is after midnight in Dubai.
  assert.deepEqual(entries[2].from, { day: day("2027-01-06"), hour: 0.5 });
  // Hour 24 is midnight at the start of the day; the next match from Thursday is Friday.
  assert.deepEqual(entries[1].weekly, [{ weekday: 0, hours: [0, 9] }, { weekday: 5, hours: [15] }]);
  assert.deepEqual(entries[1].from, { day: day("2026-12-25"), hour: 15 });
  assert.equal(entries[3].from, null);
  const canceled = service.serviceSchedule(order([late], { status: "Canceled" }), NOW);
  assert.equal(canceled[0].state, "released", "A set time of a canceled order is free again");
});

test("lengths are nights, days, hours or minutes", () => {
  const at = (from, to) => ({ from, to });
  const length = (type, times, outputs) => service.serviceLength({ item: line(type, {}, outputs), ...times });
  assert.deepEqual(length("BOOKING", at({ day: 1, hour: 14 }, { day: 4, hour: 10 })), { unit: "nights", count: 3 });
  assert.deepEqual(length("RENTAL", at({ day: 1, hour: 9 }, { day: 3, hour: 9 })), { unit: "days", count: 2 });
  assert.deepEqual(length("RENTAL", at({ day: 1, hour: 22 }, { day: 2, hour: 1 }), { rental: { unit: "hour" } }), { unit: "hours", count: 3 });
  assert.deepEqual(length("APPOINTMENT", at({ day: 1, hour: 9 }, { day: 1, hour: 10.5 })), { unit: "hours", count: 1.5 });
  assert.deepEqual(length("APPOINTMENT", at({ day: 1, hour: 23.75 }, { day: 2, hour: 0 })), { unit: "minutes", count: 15 });
  assert.equal(length("DEMAND", at({ day: 1, hour: 9 }, null)), null);
});

test("the date line shows days, folds long gaps and falls back to equal spans", () => {
  const entry = (from, to = null, hour = 9) => ({ from: { day: from, hour }, to: to && { day: to, hour } });
  const near = service.dateColumns([entry(102, 104)], 100);
  assert.deepEqual([near.length, near[0].from, near.at(-1).to], [8, 100, 107], "Today is included when it fits");
  assert.equal(service.dateColumns([entry(150)], 100)[0].from, 150);
  const gaps = service.dateColumns([entry(100), entry(130, 131)], 100);
  assert.deepEqual(gaps.slice(0, 4), [{ from: 100, to: 100 }, { from: 101, to: 129, gap: true }, { from: 130, to: 130 }, { from: 131, to: 131 }]);
  assert.equal(gaps.length, 8);
  const long = service.dateColumns([entry(100, 131)], 100);
  assert.deepEqual([long[0], long.at(-1)], [{ from: 100, to: 103 }, { from: 128, to: 131 }]);
  assert.deepEqual(service.dateColumns([{ from: null }], 100), []);

  const bar = service.dateBar({ from: { day: 100, hour: 12 }, to: { day: 102, hour: 0 } }, near);
  assert.deepEqual([bar.start, bar.size], [6.25, 18.75], "Midnight belongs to the day before");
  const whole = service.dateBar({ from: { day: 101, hour: null }, to: { day: 102, hour: null } }, near);
  assert.deepEqual([whole.start, whole.size], [12.5, 25]);
  const visit = service.dateBar({ from: { day: 101, hour: 9 }, to: { day: 101, hour: 10 } }, near);
  assert.ok(visit.start > 12.5 && visit.start + visit.size < 25, "A short visit fills its own day only");
  assert.equal(service.dateBar({ from: null }, near), null);
});

test("wall-clock times survive a change to or from daylight saving", () => {
  const zone = "America/New_York";
  const instant = (date, hour) => service.momentInstant({ day: day(date), hour }, zone).toISOString();
  assert.equal(instant("2026-03-08", 1), "2026-03-08T06:00:00.000Z");
  assert.equal(instant("2026-03-08", 3), "2026-03-08T07:00:00.000Z");
  assert.equal(instant("2026-11-01", 9.5), "2026-11-01T14:30:00.000Z");
  assert.deepEqual(service.localMoment(new Date("2026-11-01T14:30:00Z"), zone), { day: day("2026-11-01"), hour: 9.5 });
});

test("work, deposits and the amount left to bill", () => {
  const tasks = [{ title: "A", progress: 100 }, { title: "B", progress: 40 }];
  const visit = service.serviceWork(line("DEMAND", { service_item: { tasks } }), []);
  assert.deepEqual([visit.done, visit.finished], [1, false]);
  assert.equal(service.serviceWork(line("CHARGE", { service_item: { tasks } }), []).tasks.length, 0, "Tasks belong to types that have them");
  const rental = (state, bills = []) => service.serviceWork(line("RENTAL", { service_item: { start_at: "2026-12-20 09:00:00", end_at: "2026-12-23 08:00:00", rental: state } }), bills, NOW);
  assert.equal(rental({}).rental.late, 0, "An item that was never picked up is not late");
  assert.equal(rental({ picked_up_at: "2026-12-20 09:00:00" }).rental.late, 86400000);
  const returned = { picked_up_at: "2026-12-20 09:00:00", returned_at: "2026-12-23 07:00:00" };
  assert.equal(rental(returned).finished, true);
  const deposit = { status: "requested", amount: 50, bill_id: 4 };
  assert.equal(rental({ ...returned, deposit }).finished, true, "An unpaid deposit is nothing to give back");
  assert.equal(rental({ ...returned, deposit }, [{ id: 4, status: "PAYED" }]).finished, false);
  assert.equal(service.leftToBill({ price: 100, payment: { amount: 30 }, bills: [{ price: 20, status: "PENDING" }, { price: 50, status: "CANCELED" }] }), 50);
  assert.equal(service.leftToBill({ price: 100, payment: { amount: 130 } }), 0);
  assert.equal(service.servicePrice(line("CUSTOM", { service_item: { price: 0 } })), 0, "Free is a price");
  assert.equal(service.servicePrice(line("CUSTOM", { service_item: null, price: 0 })), null);
});

test("items group under their vendor, the shop's own last", () => {
  const items = [{ vendor_id: null }, { vendor_id: 2 }, { vendor_id: 1 }, { vendor_id: 2 }];
  const vendor_orders = [{ vendor_id: 1 }, { vendor_id: 2 }, { vendor_id: 3 }];
  const groups = service.vendorGroups({ vendor_orders }, items, (item) => item);
  assert.deepEqual(groups.map((group) => [group.vendor_order?.vendor_id ?? null, group.rows.length]), [[1, 1], [2, 2], [null, 1]]);
  assert.deepEqual(service.vendorGroups({}, items, (item) => item).map((group) => group.vendor_order), [null]);
});

test("dates read as text in both languages", () => {
  const en = service.serviceFormat("en-US", NOW);
  assert.equal(en.duration(32 * 3600000), "1 day, 8 hours");
  assert.equal(en.duration(1000), "1 min");
  assert.doesNotMatch(en.date({ day: day("2026-12-28"), hour: null }), /2026/);
  assert.match(en.date({ day: day("2027-01-04"), hour: null }), /2027/);
  assert.match(en.span(day("2026-12-28"), day("2027-01-04")), /2026.*2027/);
  assert.equal(en.money(5, "not a currency"), "5 not a currency");
  assert.equal(service.serviceFormat("fa-IR", NOW).weekday(day("2026-12-28")), "دو");
  assert.equal(service.factLine(["Garden room", null, "", "۲ شب"]), "\u2068Garden room\u2069 · \u2068۲ شب\u2069");
});

// ━━━━━━━━━ Service schedule ━━━━━━━━━
const SCHEDULE = "service-schedule/BOrderDashboardServiceSchedule.vue";
test("shop and vendor compare the same reserved instant in provider, operator and customer time", () => {
  const appointment = line("APPOINTMENT", {
    service_reservation: reservation("confirmed", "2026-12-28 00:15:00", "2026-12-28 00:30:00", { customer_timezone: "America/Toronto" }),
    preferences: { appointment: { timezone: "Asia/Tokyo", customer_timezone: "Europe/London" } },
  });
  assert.equal(service.serviceZone(appointment), "Asia/Dubai");
  const [operator, customer] = service.serviceLocalTimes(appointment, "en-US", "Asia/Kathmandu");
  assert.match(operator.time, /Dec 28.*6:00.*6:15/);
  assert.match(customer.time, /Dec 27.*7:15.*7:30/);
  for (const vendor of [false, true]) {
    const text = mount(SCHEDULE, { basket: order([appointment]), vendor }).text();
    assert.match(text, /Provider time · Asia\/Dubai/);
    assert.match(text, /4:15.*4:30/);
    assert.ok(text.includes("Your time · " + Intl.DateTimeFormat().resolvedOptions().timeZone));
    assert.match(text, /Customer time · America\/Toronto · Dec 27.*7:15.*7:30/);
    const persian = mount(SCHEDULE, { basket: order([appointment, stay("confirmed")]), vendor }, { language: "fa" }).text();
    assert.match(persian, /به وقت ارائه‌دهنده.*به وقت شما.*به وقت مشتری · America\/Toronto/);
  }
  appointment.service_reservation = null;
  assert.equal(service.serviceZone(appointment), "Asia/Tokyo");
  assert.deepEqual(service.serviceLocalTimes(appointment, "en-US"), []);
  appointment.service_item.reserved_at = "2026-12-28 00:15:00";
  assert.equal(service.serviceLocalTimes(appointment, "en-US")[1].zone, "Europe/London");
  appointment.preferences.appointment.customer_timezone = "Unknown/Invalid";
  assert.equal(service.serviceLocalTimes(appointment, "en-US").length, 1);
});

test("the shop approves its waiting reservations one by one, and a refusal stops the rest", async () => {
  const [first, second] = [stay("pending"), stay("pending")];
  const basket = order([first, second, stay("confirmed")]);
  const card = mount(SCHEDULE, { basket });
  assert.match(card.text(), /2 waiting for you/);
  assert.match(card.text(), /Declining cancels all 3 services/);
  answer = (endpoint) => (endpoint.endsWith("/" + first.id) ? { status: "confirmed" } : { error: true, error_msg: "Full" });
  await card.click("Approve both");
  assert.deepEqual(requests.map((request) => request.endpoint), [`approve/1/8/${first.id}`, `approve/1/8/${second.id}`]);
  assert.deepEqual(basket.items.map((item) => item.service_reservation.status), ["confirmed", "pending", "confirmed"]);
  assert.deepEqual(notices, [["error", "Full"]]);
  assert.deepEqual(card.events, [["fetch-order"]]);
  assert.match(card.text(), /The place is kept for this customer/);
  await card.click("Decline and cancel order…");
  assert.deepEqual(card.events.at(-1), ["decline"]);
  assert.equal(requests.length, 2, "Declining opens the order's own dialog");
});

test("one reservation is a ticket in its own time zone, and only the shop can decide it", async () => {
  const card = mount(SCHEDULE, { basket: order([stay("pending")]) });
  assert.match(card.text(), /Check-in ?Mon, Dec 28 ?2:00 PM/);
  assert.match(card.text(), /Check-out ?Thu, Dec 31 ?12:00 PM/);
  assert.match(card.text(), /3 nights.*Garden room|Garden room.*3 nights/);
  assert.match(card.text(), /Asia\/Dubai/);
  assert.ok(card.button("Approve reservation"));
  assert.deepEqual(mount(SCHEDULE, { basket: order([stay("pending")]) }, { writable: false }).buttons(), []);
  const vendor = mount(SCHEDULE, { basket: order([stay("pending"), stay("pending")]), vendor: true });
  assert.deepEqual(vendor.buttons(), []);
  assert.match(vendor.text(), /Awaiting confirmation/);
  assert.doesNotMatch(vendor.text(), /shop approves/i);
  for (const values of [{ status: "Canceled" }, { reject: "Seller" }, { delivery_state: ToCustomer }])
    assert.equal(mount(SCHEDULE, { basket: order([stay("pending")], values) }).button("Approve reservation"), undefined);
});

test("a service without a time links to where it is set, and a finished schedule folds", async () => {
  const appointment = line("APPOINTMENT", { preferences: { appointment: { date: "2026-12-29", hour: 14 } } });
  const card = mount(SCHEDULE, { basket: order([appointment, stay("confirmed")]) });
  assert.match(card.text(), /Asked for Tue, Dec 29 ?around 2:00 PM/);
  await card.click("Set time for APPOINTMENT service");
  assert.equal(card.events[0][1].id, appointment.id);
  const done = mount(SCHEDULE, { basket: order([stay("confirmed")], { delivery_state: ToCustomer }) });
  assert.match(done.text(), /Dec 28 – 31$/);
  assert.doesNotMatch(done.text(), /Garden room/);
  await done.click("Open Service schedule");
  assert.match(done.text(), /Garden room/);
});

// ━━━━━━━━━ Service details & pricing ━━━━━━━━━
const DETAILS = "service-billing/BOrderDashboardServiceBilling.vue";
const saved = (values = {}) => () => ({ service_item: { id: 5, price: 80, ...values }, item_price: 80, basket_price: 180 });

test("short appointments use exact minutes in the schedule and pricing details", () => {
  for (const [end, en, fa] of [["10:30", "15 minutes", "۱۵ دقیقه"], ["10:45", "30 minutes", "۳۰ دقیقه"], ["11:00", "45 minutes", "۴۵ دقیقه"]]) {
    const basket = order([line("APPOINTMENT", {
      service_reservation: reservation("confirmed", "2026-12-28 10:15:00", `2026-12-28 ${end}:00`, { timezone: "UTC" }),
    })]);
    for (const card of [SCHEDULE, DETAILS]) {
      assert.ok(mount(card, { basket }).text().includes(en), `${card} should show ${en}`);
      assert.ok(mount(card, { basket }, { language: "fa" }).text().includes(fa), `${card} should show ${fa}`);
    }
  }
});

test("short schedule bars use localized minute labels with English fallback", () => {
  const basket = order([stay("confirmed"), line("APPOINTMENT", {
    service_reservation: reservation("confirmed", "2026-12-28 10:15:00", "2026-12-28 10:30:00", { timezone: "UTC" }),
  })]);
  for (const [language, label] of [["en", "15 min"], ["fa", "۱۵ د"]]) {
    const { host } = mount(SCHEDULE, { basket }, { language });
    assert.ok([...host.querySelectorAll(".service-schedule__bar")].map(read).includes(label));
  }
  const { t } = createI18n({ legacy: false, messages: { en: catalogs.en, fr: {} }, locale: "fr", fallbackLocale: "en", fallbackWarn: false, missingWarn: false }).global;
  assert.equal(t("order_service.schedule.minutes", { count: 15 }, 15), "15 minutes");
  assert.equal(t("order_service.schedule.minutes_short", { count: 15 }), "15 min");
});

test("each service type saves only its own fields, and only the times that changed", async () => {
  const tasks = [{ title: "Visit", progress: 40 }];
  for (const [type, body] of Object.entries({
    DEMAND: { price: 80, tasks }, CUSTOM: { price: 80, tasks }, BOOKING: { price: 80, tasks }, APPOINTMENT: { price: 80 },
    RENTAL: { price: 80 }, SUBSCRIPTION: { price: 80, subscription: 30 }, CHARGE: { price: 80, charge: 30 },
  })) {
    requests.length = 0;
    const item = line(type, { service_item: { id: 5, price: 100, tasks, reserved_at: "2026-12-28 09:00:00", start_at: "2026-12-28 09:00:00", end_at: "2026-12-30 09:00:00", subscription: 30, charge: 30 } });
    const basket = order([item], { price: 200 });
    const card = mount(DETAILS, { basket });
    await card.click(`Edit ${type} service`);
    await card.type(card.host.querySelector("[data-price]"), "80");
    answer = saved();
    await card.submit();
    assert.deepEqual(requests, [{ endpoint: `item/1/8/${item.id}`, body }], type);
    assert.deepEqual([basket.price, basket.items[0].price, basket.items[0].service_item.price], [180, 80, 80]);
    assert.equal(card.host.querySelector("form"), null, "Saving closes the service");
  }
});

test("a new quote opens the first service without a price and starts from the customer's dates", async () => {
  const booking = line("BOOKING", { price: 0, service_item: null, preferences: { dates: ["2026-12-28", "2026-12-30"] } },
    { timezone: "Asia/Dubai", checkin: { HH: 14 }, checkout: { HH: 11, mm: 30 }, disabled: ["2026-12-29"], tasks: [{ title: "Welcome", progress: 0 }] });
  const basket = order([line("CUSTOM"), booking], { status: "Reserved", payment: null });
  const card = mount(DETAILS, { basket });
  const [from, to] = card.host.querySelectorAll('input[type="date"]');
  assert.deepEqual([from.value, to.value], ["2026-12-28", "2026-12-30"]);
  assert.equal(card.button("Save service").disabled, true, "A price is needed first");
  await card.click("Open calendar");
  assert.equal(calendar.props.allowedDates("2026-12-29"), false);
  assert.equal(calendar.props.allowedDates("2026-12-30"), true);
  await card.type(to, "2027-01-02", "change");
  await card.click("Use these dates");
  assert.equal(to.value, "2026-12-30");
  await card.click("Add task");
  await card.type([...card.host.querySelectorAll('input[type="text"]')].at(-1), "Key handover");
  await card.click("Add task");
  await card.type(card.host.querySelector("[data-price]"), "80");
  answer = () => ({ error: true, error_msg: "Refused" });
  await card.submit();
  assert.ok(card.host.querySelector("form"), "A refused change stays open");
  answer = saved();
  await card.type(from, "2026-12-27", "change");
  await card.submit();
  assert.deepEqual(requests.at(-1).body, {
    price: 80, start_at: "2026-12-27T10:00:00.000Z", end_at: "2026-12-30T07:30:00.000Z",
    tasks: [{ title: "Welcome", progress: 0 }, { title: "Key handover", progress: 0 }],
  });
});

test("the reservation owns its dates, and progress made meanwhile is kept", async () => {
  const item = stay("confirmed", { service_item: { id: 5, price: 100, tasks: [{ title: "Clean", progress: 0 }], start_at: "2026-12-28 10:00:00", end_at: "2026-12-31 08:00:00" } });
  const basket = order([item]);
  const card = mount(DETAILS, { basket });
  await card.click("Edit BOOKING service");
  assert.match(card.text(), /Set by the reservation · Garden room/);
  assert.equal(card.host.querySelector('input[type="date"]'), null);
  await card.click("See schedule");
  assert.deepEqual(card.events, [["see-schedule"]]);
  basket.items[0].service_item = { ...basket.items[0].service_item, tasks: [{ title: "Clean", progress: 70 }] };
  answer = saved();
  await card.submit();
  assert.deepEqual(requests[0].body, { price: 100, tasks: [{ title: "Clean", progress: 70 }] });
});

test("an appointment is picked from the working hours, or typed", async () => {
  const days = Object.fromEntries(["Monday", "Tuesday"].map((name) => [name, [9, 14]]));
  const item = line("APPOINTMENT", { preferences: { appointment: { date: "2026-12-29", hour: 14 } } }, { days });
  const card = mount(DETAILS, { basket: order([item]) });
  await card.click("Edit APPOINTMENT service");
  const asked = card.buttons().find((label) => /Customer asked for$/.test(label));
  assert.match(asked, /^Tue, Dec 29, 2:00 PM/);
  await card.click(asked);
  answer = () => ({ error: true, error_msg: "Refused" });
  await card.submit();
  assert.equal(requests[0].body.reserved_at, "2026-12-29T14:00:00.000Z");
  await card.click("Other time");
  await card.type(card.host.querySelector('input[type="datetime-local"]'), "2027-01-02T18:45", "change");
  answer = saved();
  await card.submit();
  assert.equal(requests[1].body.reserved_at, "2027-01-02T18:45:00.000Z");
});

test("vendors have their own subtotal, bills reduce what is left, and a settled order folds", async () => {
  const vendor_orders = [{ id: 1, vendor_id: 3, vendor: { name: "Lake Spa", access: true } }, { id: 2, vendor_id: 4, vendor: { name: "City Guides" } }];
  const items = [line("CUSTOM"), line("CHARGE", { vendor_id: 3 }), line("CUSTOM", { vendor_id: 3 }), line("CUSTOM", { vendor_id: 4 })];
  const basket = order(items, { vendor_orders, status: "Reserved", payment: null, bills: [{ price: 150, status: "PENDING" }, { price: 90, status: "CANCELED" }] });
  const card = mount(DETAILS, { basket });
  assert.match(card.text(), /Lake Spa ?VND-3 · Has panel access ?Subtotal ?\$200/);
  assert.match(card.text(), /City Guides ?VND-4 · You update its services ?Subtotal ?\$100/);
  assert.match(card.text(), /Fixture shop ?Your own services/);
  assert.match(card.text(), /Left to bill ?\$250/);
  await card.click("Create bill");
  await card.click("Copy customer link");
  assert.deepEqual(card.events, [["create-bill"], ["copied", "/shop/orders/service/SS-8"]]);
  assert.deepEqual(mount(DETAILS, { basket: order(items) }, { writable: false }).buttons(), ["Copy customer link"]);
  assert.match(mount(DETAILS, { basket: order([line("CUSTOM")], { delivery_state: PreparingOrder }) }).text(), /^Service details & pricing ?\$100 before tax · Paid$/);
});

// ━━━━━━━━━ Service progress ━━━━━━━━━
const PROGRESS = "service-tasks/BOrderDashboardServiceTasks.vue";
const task_line = (...progress) => line("CUSTOM", { service_item: { id: 5, price: 100, tasks: progress.map((value, index) => ({ title: "Task " + (index + 1), progress: value })) } });
const rental_line = (rental, values = {}, outputs = {}) => line("RENTAL", { service_item: { id: 5, price: 120, start_at: "2026-12-21 09:00:00", end_at: "2026-12-24 09:00:00", rental }, price: 120, preferences: { dates: ["2026-12-21", "2026-12-24"], location: { title: "Downtown" } }, ...values }, { rental: { unit: "day", deposit: 50 }, ...outputs });

test("a no-show needs a current refund preview, write access and a separate confirmation", async () => {
  const basket = order([stay("confirmed")], {
    delivery_state: OrderConfirm,
    service_deposit: { amount: 20, remaining: 75, currency: "USD", paid: true, bill_id: 8, settled: false },
  });
  const details = mount(DETAILS, { basket });
  assert.equal(details.button("Mark as no-show"), undefined);
  basket.service_deposit.no_show_quote = { amount: 0, automatic: true };
  await flush();
  assert.equal(mount(DETAILS, { basket }, { writable: false }).button("Mark as no-show"), undefined);
  assert.ok(mount(DETAILS, { basket }, { language: "fa" }).button("ثبت عدم حضور"));
  await details.click("Mark as no-show");
  assert.match(details.text(), /Total refund due ?\$0/);
  assert.equal(details.events.length, 0);
  await details.click("Confirm no-show");
  assert.equal(details.events[0][0], "no-show");
  assert.equal(details.events[0][1].refund, 0);
  details.events[0][1].callback(true);
  await flush();
  await details.click("Mark as no-show");
  basket.service_deposit.no_show_quote = { amount: 75, automatic: true };
  basket.service_deposit.settled = true;
  basket.delivery_state = PreparingOrder;
  await flush();
  assert.equal(details.button("Confirm no-show"), undefined);
  await details.click("Mark as no-show");
  assert.match(details.text(), /Total refund due ?\$75/);
  basket.status = "Canceled";
  basket.service_deposit.refund_reason = "no_show";
  await flush();
  assert.equal(details.button("Mark as no-show"), undefined);
  assert.match(details.text(), /customer did not attend/);
});

test("a deposit freezes the price and the balance must be paid before work can begin", async () => {
  const basket = order([stay("pending")], {
    price: 95, bills_count: 0,
    payment: { status: "Succeeded", currency: "USD", amount: 20, payment_at: "2026-12-20T10:00:00Z" },
    service_deposit: { amount: 20, remaining: 75, currency: "USD", paid: true, bill_id: null, settled: false },
  });
  const card = mount(PROGRESS, { basket });
  const details = mount(DETAILS, { basket });
  const persian = mount(DETAILS, { basket }, { language: "fa" });
  const current = () => read(card.host.querySelector('[aria-current="step"]'));
  assert.match(details.text(), /Deposit paid ?\$20 ?Balance ?\$75/);
  assert.match(persian.text(), /پیش‌پرداخت دریافت شد/);
  assert.doesNotMatch(details.buttons().join(" "), /Create bill|Edit price|Set price/);
  assert.match(current(), /Approve the reservation/);
  await card.click("Review");
  assert.equal(card.events.at(-1)[0], "see-schedule");
  basket.items[0].service_reservation.status = "confirmed";
  await flush();
  assert.match(current(), /Confirm the order/);
  await card.click("Go to Order items");
  assert.equal(card.events.at(-1)[0], "see-items");
  basket.delivery_state = OrderConfirm;
  basket.service_deposit.bill_id = 102;
  await flush();
  assert.match(current(), /Balance payment ?\$75/);
  assert.match(details.text(), /The balance bill is ready/);
  await card.click("Copy customer link");
  assert.equal(card.events.at(-1)[0], "copy-link");
  assert.equal(card.button("Start service"), undefined);
  basket.delivery_state = PreparingOrder;
  await flush();
  assert.equal(card.button("Finish service"), undefined);
  basket.delivery_state = OrderConfirm;
  basket.service_deposit.settled = true;
  await flush();
  assert.match(details.text(), /Balance paid/);
  assert.ok(card.button("Start service"));
});

test("a rental stays readable before the balance is paid, including during a withdrawal request", async () => {
  const basket = order([rental_line(null)], {
    delivery_state: OrderConfirm,
    service_deposit: { amount: 20, remaining: 100, currency: "USD", paid: true, bill_id: 45, settled: false },
  });
  const card = mount(PROGRESS, { basket });
  await card.click("Open RENTAL service");
  assert.equal(card.button("Mark as picked up"), undefined);
  basket.withdraw = true;
  basket.service_deposit.settled = true;
  await flush();
  assert.match(card.text(), /This reservation is on hold/);
  assert.equal(card.button("Mark as picked up"), undefined);
  basket.withdraw = false;
  await flush();
  assert.ok(card.button("Mark as picked up"));
});

test("a missing service deposit translation falls back to the English dashboard", () => {
  const { t } = createI18n({
    legacy: false, locale: "fr", fallbackLocale: "en", messages: { en: catalogs.en, fr: {} },
    missingWarn: false, fallbackWarn: false,
  }).global;
  assert.equal(t("order_service.deposit.paid"), "Deposit paid");
  assert.equal(t("order_service.progress.step.balance"), "Balance payment");
});

test("a requested visit suggests the catalog price but needs an agreed price before billing", async () => {
  const visit = line("APPOINTMENT", { price: 40, service_item: null,
    service_reservation: reservation("confirmed", "2026-12-28 10:15:00", "2026-12-28 10:30:00") });
  const basket = order([visit], { status: "Reserved", payment: null, price: 0 });
  assert.equal(service.servicePrice(visit, basket), null);
  visit.product.pricing = "FIX";
  assert.equal(service.servicePrice(visit, basket), 40);
  visit.product.pricing = "AGREEMENT";
  const card = mount(DETAILS, { basket });
  const progress = mount(PROGRESS, { basket });
  assert.equal(card.host.querySelector("[data-price]").value, "40");
  assert.match(progress.text(), /Price the service/);
  assert.doesNotMatch(progress.text(), /Price agreed/);
  answer = () => ({ service_item: { id: 5, price: 40 }, item_price: 40, basket_price: 40 });
  await card.submit();
  assert.equal(requests.at(-1).body.price, 40);
  assert.match(progress.text(), /Price agreed/);
  assert.match(card.text(), /Left to bill ?\$40/);
});

test("before the start, the first open step links to the card that finishes it", async () => {
  const unpriced = line("CUSTOM", { price: 0, service_item: null });
  const reserved = { status: "Reserved", payment: null };
  const current = (card) => read(card.host.querySelector('[aria-current="step"]'));
  for (const [basket, step, action, event] of [
    [order([unpriced], reserved), /Price the service/, "Set price", "set-price"],
    [order([task_line(0)], reserved), /Create a bill/, "Create bill", "create-bill"],
    [order([task_line(0)], { ...reserved, bills: [{ price: 100, status: "PENDING" }] }), /Wait for the payment ?Bill sent, \$100\.00/, "Copy customer link", "copy-link"],
    [order([stay("pending"), stay("confirmed")]), /Approve reservations ?1 of 2 is waiting/, "Review BOOKING service", "see-schedule"],
    [order([stay("pending")]), /Approve the reservation ?Dec 28 – 31/, "Review", "see-schedule"],
    [order([task_line(0)]), /Confirm the order/, "Go to Order items", "see-items"],
  ]) {
    const card = mount(PROGRESS, { basket });
    assert.match(current(card), step);
    assert.equal(card.button("Start service"), undefined);
    await card.click(action);
    assert.equal(card.events[0][0], event);
  }
});

test("the service starts once, and finishing shows the open work and rechecks the order", async () => {
  const ready = mount(PROGRESS, { basket: order([task_line(0), stay("confirmed")], { delivery_state: OrderConfirm }) });
  assert.match(ready.text(), /First on the schedule: BOOKING service, Mon, Dec 28, 2:00 PM/);
  ready.button("Start service").click();
  ready.button("Start service").click();
  await flush();
  assert.equal(ready.events.length, 1);
  assert.equal(ready.button("Start service").disabled, true);
  ready.events[0][1].callback();
  await flush();
  assert.equal(ready.button("Start service").disabled, false);

  const basket = order([task_line(100, 40), task_line(100), rental_line({ picked_up_at: "2026-12-21 09:00:00" }, { service_item: { id: 5, start_at: "2026-12-21 09:00:00", end_at: "2026-12-23 06:00:00", rental: { picked_up_at: "2026-12-21 09:00:00" } } })], { delivery_state: PreparingOrder });
  const active = mount(PROGRESS, { basket });
  assert.match(active.text(), /1 return is late/);
  assert.equal(active.button("Finish service").dataset.variant, "outlined", "Finish stays quiet while work is open");
  await active.click("Finish service");
  assert.deepEqual([...active.host.querySelectorAll("[data-dialog] li")].map(read), ["CUSTOM service1 of 2 tasks open", "RENTAL serviceNot returned, 1 day, 2 hours late"]);
  await active.click("Keep working");
  assert.equal(active.events.length, 0);
  await active.click("Finish service");
  basket.reject = "Seller";
  [...active.host.querySelectorAll("[data-dialog] button")].at(-1).click();
  await flush();
  assert.equal(active.events.length, 0, "An order canceled meanwhile is not finished");
  basket.reject = null;
  await flush();
  await active.click("Finish service");
  [...active.host.querySelectorAll("[data-dialog] button")].at(-1).click();
  await flush();
  assert.deepEqual(active.events.map(([name]) => name), ["confirm-finish"]);

  const done = mount(PROGRESS, { basket: order([task_line(100)], { delivery_state: PreparingOrder }) });
  assert.equal(done.button("Finish service").dataset.variant, "flat");
});

test("finished, canceled and rejected orders offer neither start nor finish", () => {
  const finished = mount(PROGRESS, { basket: order([task_line(100, 100), rental_line({ picked_up_at: "2026-12-21 09:00:00", returned_at: "2026-12-24 08:00:00", deposit: { status: "returned", amount: 50, currency: "USD", returned: 35, kept: 15, note: "Scratch" } })], { delivery_state: ToCustomer, delivery_at: "2026-12-24T07:00:00Z" }) });
  assert.match(finished.text(), /Tasks ?2 of 2 ?Rentals returned ?1 of 1 ?Deposits returned ?\$35\.00 ?Deposit kept ?\$15\.00/);
  for (const [values, text] of [[{}, null], [{ status: "Canceled" }, /Order canceled/], [{ reject: "Seller" }, /Cancellation in progress/]]) {
    const card = text ? mount(PROGRESS, { basket: order([task_line(0)], { delivery_state: OrderConfirm, ...values }) }) : finished;
    if (text) assert.match(card.text(), text);
    for (const name of ["Start service", "Finish service"]) assert.equal(card.button(name), undefined);
  }
});

test("a folded service shows how far it is, what is next and what follows", async () => {
  const picked = { picked_up_at: "2026-12-21 09:00:00" };
  const items = [task_line(100, 40, 0), task_line(100), rental_line({}, { service_reservation: { status: "confirmed", room_title: "Cinema kit" } }), rental_line(picked, { service_item: { id: 5, start_at: "2026-12-21 09:00:00", end_at: "2026-12-23 06:00:00", rental: picked } })];
  const card = mount(PROGRESS, { basket: order(items) });
  // An item that is already with the customer is open before the service starts; folding it leaves the overview.
  await card.click("Close RENTAL service");
  const rows = [...card.host.querySelectorAll("article")].map(read);
  assert.match(rows[0], /1 of 3 tasks done ?Next: Task 2 ?Then: Task 3/);
  assert.match(rows[1], /1 of 1 task done ?All tasks done/);
  assert.match(rows[2], /Cinema kit.*Not picked up ?Pickup ?Mon, Dec 21, 9:00 AM · Downtown/);
  assert.match(rows[3], /With the customer ?Return is late ?Due Wed, Dec 23, 6:00 AM · 1 day, 2 hours late/);
  const widths = [...card.host.querySelector("article").querySelectorAll(".b-order-service-meter b")].map((part) => part.style.inlineSize);
  assert.deepEqual(widths, ["100%", "40%", "0%"]);
  assert.equal(card.host.querySelector(".service-tree"), null, "Without vendors there is nothing to branch from");
});

test("a row opens from its image, its title or anywhere on it, and folds from the first two", async () => {
  const press = async (card, selector) => { card.host.querySelector(selector).click(); await flush(); };
  const work = mount(PROGRESS, { basket: order([task_line(0, 0)]) });
  const open = () => work.host.querySelector("article button[aria-expanded]").getAttribute("aria-expanded");
  for (const [selector, state] of [["article img", "true"], ["article .service-name", "false"], [".b-order-service-overview", "true"], [".b-order-service-tasks", "true"], ["article img", "false"]]) {
    await press(work, selector);
    assert.equal(open(), state, selector);
  }
  const details = mount(DETAILS, { basket: order([line("CUSTOM")]) });
  for (const selector of ["li img", "li .service-name"]) {
    const before = !!details.host.querySelector("form");
    await press(details, selector);
    assert.equal(!!details.host.querySelector("form"), !before, selector);
  }
  const reader = mount(DETAILS, { basket: order([line("CUSTOM")]) }, { writable: false });
  await press(reader, "li img");
  assert.equal(reader.host.querySelector("form"), null, "Without the right to edit nothing opens");
  const folded = mount(DETAILS, { basket: order([line("CUSTOM")], { delivery_state: PreparingOrder }) });
  await press(folded, "h2");
  assert.match(folded.text(), /Left to bill/);
});

test("services branch from their vendor, whose heading sums up their work", () => {
  const vendor_orders = [{ id: 1, vendor_id: 3, vendor: { name: "Lake Spa", access: true } }, { id: 2, vendor_id: 4, vendor: { name: "City Guides" } }];
  const of = (item, vendor_id) => ({ ...item, vendor_id });
  const items = [of(task_line(100, 100), 3), of(task_line(100, 0), 3), of(line("CHARGE"), 3), of(line("CHARGE"), 4)];
  for (const name of [DETAILS, PROGRESS]) {
    const card = mount(name, { basket: order(items, { vendor_orders }) });
    assert.deepEqual([...card.host.querySelectorAll(".service-tree")].map((tree) => tree.children.length), [3, 1], name);
  }
  const heads = [...mount(PROGRESS, { basket: order(items, { vendor_orders }) }).host.querySelectorAll(".b-order-service-vendor")];
  assert.match(read(heads[0]), /Lake Spa.*1 of 2 services done/);
  assert.deepEqual([...heads[0].querySelectorAll(".b-order-service-meter b")].map((part) => part.style.inlineSize), ["100%", "50%"]);
  assert.equal(heads[1].querySelector(".b-order-service-meter"), null, "No meter without work to track");
});

test("a vendor's menu opens its order, panel, editor, products and wallets in new tabs", () => {
  const vendor_orders = [{ id: 21, vendor_id: 3, vendor: { name: "Lake Spa", access: true } }];
  const items = [{ ...line("CUSTOM"), vendor_id: 3 }, line("CUSTOM")];
  for (const name of [DETAILS, PROGRESS]) for (const language of ["en", "fa"]) {
    const { host } = mount(name, { basket: order(items, { vendor_orders }) }, { language });
    const heads = [...host.querySelectorAll(".b-order-service-vendor")];
    const links = [...heads[0].querySelectorAll("a")];
    assert.ok(links.every((link) => link.target === "_blank" && link.rel === "noopener noreferrer" && read(link)));
    assert.deepEqual(links.map((link) => JSON.parse(link.dataset.to)), [
      { name: "VendorProcessCenterServiceOrderPage_Dashboard", params: { vendor_id: 3, vendor_order_id: 21 } },
      { name: "VPageVendorDashboard", params: { vendor_id: 3 } },
      { name: "VPageVendorProfile", params: { vendor_id: 3 } },
      { name: "BPageMarketplaceProducts", params: { shop_id: 1 }, query: { vendor_id: 3 } },
      { name: "BPageMarketplaceWallets", params: { shop_id: 1 }, query: { vendor_id: 3 } },
    ]);
    assert.equal(heads[1].querySelector("a"), null, "The shop's own services have no vendor menu");
  }
});

test("ticks save together after a pause, to the vendor's own order in the vendor panel", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    for (const [props, options, endpoint] of [[{}, {}, "tasks/1"], [{ vendor: true }, { writable: false, route: { vendor_id: 3 } }, "vendor-tasks/3"]]) {
      requests.length = 0;
      const basket = order([task_line(0, 0)], { delivery_state: PreparingOrder });
      const card = mount(PROGRESS, { basket, ...props }, options);
      answer = (_, body) => ({ service_item: { id: 5, price: 100, tasks: body.tasks } });
      await card.click("Task 1");
      await card.type(card.host.querySelector('input[type="range"]'), "35");
      assert.equal(requests.length, 0);
      assert.match(card.text(), /1 of 2 tasks/, "Counters move before the request");
      mock.timers.tick(600);
      await flush();
      assert.deepEqual(requests, [{ endpoint: `${endpoint}/8/${basket.items[0].id}`, body: { tasks: [{ title: "Task 1", progress: 100 }, { title: "Task 2", progress: 35 }] } }]);
    }
    const unpaid = mount(PROGRESS, { basket: order([task_line(0)], { status: "Reserved", payment: null }) });
    await unpaid.click("Open CUSTOM service");
    assert.equal(unpaid.button("Task 1").disabled, true, "Work is tracked from the payment on");
  } finally {
    mock.timers.reset();
  }
});

test("a saved change says so under the service's title, a failed one does not", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const signs = (card) => [...card.host.querySelectorAll('article [role="status"]')].map(read);
    const wait = async (time) => { mock.timers.tick(time); await flush(); };
    const store = (_, body) => ({ service_item: { id: 5, price: 100, tasks: body.tasks } });
    const card = mount(PROGRESS, { basket: order([task_line(0, 0), task_line(0)], { delivery_state: PreparingOrder }) });
    answer = store;
    await card.click("Task 2");
    assert.deepEqual(signs(card), ["", ""], "Nothing is saved before the answer");
    await wait(600);
    assert.deepEqual(signs(card), ["Saved", ""]);
    await card.type(card.host.querySelector('input[type="range"]'), "35");
    assert.deepEqual(signs(card), ["", ""], "A new change is not saved yet");
    await wait(600);
    assert.deepEqual(signs(card), ["Saved", ""]);
    await wait(2500);
    assert.deepEqual(signs(card), ["", ""], "The sign leaves by itself");

    answer = () => ({ error: true, error_msg: "Not saved" });
    await card.click("Task 1");
    await wait(600);
    assert.deepEqual(signs(card), ["", ""]);
    assert.deepEqual(notices, [["error", "Not saved"]]);

    // The last tick folds the row before its request is answered.
    const last = mount(PROGRESS, { basket: order([task_line(100, 0)], { delivery_state: PreparingOrder }) });
    answer = store;
    await last.click("Task 2");
    assert.equal(last.host.querySelector(".b-order-service-tasks"), null);
    await wait(600);
    assert.deepEqual(signs(last), ["Saved"]);
    assert.equal(notices.length, 1, "Saving needs no notification");
  } finally {
    mock.timers.reset();
  }
});

test("merchants record pickup, extend with a suggested charge, settle the deposit and undo", async () => {
  const basket = order([rental_line({})], { delivery_state: PreparingOrder });
  const item = basket.items[0];
  const card = mount(PROGRESS, { basket });
  const state = (rental) => () => ({ success: true, service_item: { ...item.service_item, rental } });
  const picked_up_at = "2026-12-21 09:10:00";
  answer = state({ picked_up_at });
  await card.click("Mark as picked up");
  assert.deepEqual(requests.at(-1), { endpoint: `rental/1/8/${item.id}`, body: { action: "picked_up" } });
  assert.match(card.text(), /Picked up ?Mon, Dec 21, 9:10 AM ?Downtown/);
  assert.equal(read(card.host.querySelector('article [role="status"]')), "Saved");
  assert.deepEqual(notices, []);
  assert.match(card.text(), /In 1 hr/);

  await card.click("Extend rental");
  await card.type(card.host.querySelector('input[type="date"]'), "2026-12-26");
  // 120 over three days, for two more days.
  assert.equal(card.host.querySelector('input[type="number"]').value, "80");
  assert.match(card.text(), /2 more days at the current rate/);
  answer = () => ({ error: true, error_msg: "Not available" });
  await card.submit();
  assert.deepEqual(requests.at(-1).body, { action: "extend", end: "2026-12-26", price: 80 });
  assert.deepEqual(notices.at(-1), ["error", "Not available"]);
  assert.ok(card.host.querySelector("form"), "A refused extension keeps the form open");
  await card.click("Cancel");

  await card.click("Request deposit");
  answer = () => ({ ...state({ picked_up_at, deposit: { status: "requested", amount: 50, currency: "USD", bill_id: 9 } })(), bill: { id: 9, price: 50, status: "PENDING" } });
  await card.submit();
  assert.deepEqual(requests.at(-1).body, { action: "deposit", deposit_status: "requested", amount: 50, bill: true });
  assert.equal(basket.bills.length, 1);
  assert.match(card.text(), /Waiting for the customer/);
  basket.bills[0].status = "PAYED";
  await flush();
  await card.click("Deposit");
  const refund = card.host.querySelector('input[type="number"]');
  await card.type(refund, "60");
  assert.equal(card.host.querySelector('button[type="submit"]').disabled, true, "More than the deposit cannot be returned");
  await card.type(refund, "35");
  assert.match(card.text(), /You keep \$15\.00 of \$50\.00/);
  await card.type(card.host.querySelector('input[type="text"]'), " Scratched frame ");
  await card.submit();
  assert.deepEqual(requests.at(-1).body, { action: "deposit", deposit_status: "returned", returned_amount: 35, note: "Scratched frame" });

  item.service_item = { ...item.service_item, rental: { picked_up_at, returned_at: "2026-12-24 07:00:00" } };
  await flush();
  await card.click("Open RENTAL service");
  await card.click("Undo return");
  assert.deepEqual(requests.at(-1).body, { action: "returned", at: null });
});

test("an hourly extension sends the new return hour; vendors only read the rental", async () => {
  const hourly = () => rental_line({ picked_up_at: "2026-12-24 07:00:00" }, {
    price: 30, count: 2, preferences: { dates: ["2026-12-24", "2026-12-24"], times: [9, 12] },
    service_item: { id: 5, start_at: "2026-12-24 09:00:00", end_at: "2026-12-24 12:00:00", rental: { picked_up_at: "2026-12-24 07:00:00" } },
  }, { rental: { unit: "hour", hours: [9, 18] } });
  const card = mount(PROGRESS, { basket: order([hourly()], { delivery_state: PreparingOrder }) });
  await card.click("Extend rental");
  await card.type(card.host.querySelector("form select"), "14", "change");
  // 30 over three hours × 2 items, for two more hours.
  assert.match(card.text(), /2 more hours at the current rate/);
  await card.submit();
  assert.deepEqual(requests.at(-1).body, { action: "extend", end: "2026-12-24", to_hour: 14, price: 40 });
  for (const [props, options] of [[{ vendor: true }, {}], [{}, { writable: false }]]) {
    const reader = mount(PROGRESS, { basket: order([hourly()], { delivery_state: PreparingOrder }), ...props }, options);
    assert.deepEqual(reader.buttons().filter((name) => !name.startsWith("Close") && /rental|picked|returned|deposit|Undo/i.test(name)), []);
    // Only the shop hands over and takes back, so a vendor reads about its tasks.
    if (props.vendor) assert.match(reader.text(), /Tick your tasks below/);
  }
});

test("every card reads in Persian without a missing text", async () => {
  const items = () => [stay("pending"), stay("confirmed"), line("APPOINTMENT", { preferences: { days: { Sunday: [9] } } }), task_line(0, 50), rental_line({ picked_up_at: "2026-12-21 09:00:00" }), line("CHARGE"), line("SUBSCRIPTION"), line("DEMAND", { price: 0, service_item: null })];
  for (const [values, props] of [[{}], [{ status: "Reserved", payment: null }], [{ delivery_state: PreparingOrder }], [{ delivery_state: ToCustomer, delivery_at: "2026-12-24T07:00:00Z" }], [{ status: "Canceled" }], [{ delivery_state: PreparingOrder }, { vendor: true }]]) {
    for (const name of [SCHEDULE, DETAILS, PROGRESS]) {
      if (props && name === DETAILS) continue;
      const card = mount(name, { basket: order(items(), values), ...props }, { language: "fa" });
      for (const row of card.host.querySelectorAll('button[aria-expanded="false"]')) { row.click(); await flush(); }
      assert.match(card.text(), /[آ-ی]/);
      assert.doesNotMatch(card.text(), /order_service\.|undefined|NaN|Invalid/);
    }
  }
});
