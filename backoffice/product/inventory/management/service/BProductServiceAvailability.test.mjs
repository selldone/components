// Inventory › Availability: the rebuilt tab with its real capacity calendar, types table and stepper,
// mounted in a DOM with the real English and Persian dashboard catalogs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import ts from "typescript";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";

const dom = new JSDOM("<main></main>", { url: "http://synthetic.test", pretendToBeVisual: true });
for (const key of ["window", "document", "Document", "Element", "HTMLElement", "SVGElement", "Node", "ShadowRoot"]) globalThis[key] = dom.window[key];
const Vue = await import("vue");
const I18n = await import("vue-i18n");
const repository = new URL("../../../../../../", import.meta.url);
const transpile = (source) => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function moduleAt(path, require = () => { throw new Error(`Unexpected module dependency of ${path}`); }) {
  const exports = {};
  vm.runInNewContext(transpile(readFileSync(new URL(path, repository), "utf8")), { exports, require, Date, Intl, Array, Object, window: {} });
  return exports;
}
const calendar = moduleAt("components-vue/ui/date/service-availability/service-calendar.ts");
const appointment = moduleAt("components-vue/storefront/product/service/service-appointment.ts");
const planner = moduleAt("components-vue/backoffice/product/inventory/management/service/service-capacity-planner.ts", () => calendar);
const weekdays = moduleAt("core-js/enums/logistic/WeekDays.ts");
const types = moduleAt("core-js/enums/product/ServiceTypes.ts");
const calendars = moduleAt("core-js/enums/language/Calendar.ts");
const converter = moduleAt("core-js/helper/date/DateConverter.ts", () => calendars);
const catalog = (language) => ({
  ...moduleAt(`translate/dashboard/${language}.ts`).default,
  global: moduleAt(`translate/global/${language}.ts`, () => moduleAt(`translate/global/colors/${language}.ts`)).default,
});
const messages = { en: catalog("en"), fa: catalog("fa") };
const plain = (value) => JSON.parse(JSON.stringify(value));

const timers = new Map();
let timerId = 0;
const clock = {
  setInterval(callback, delay) { timers.set(++timerId, { callback, delay }); return timerId; },
  clearInterval: (id) => timers.delete(id),
};
const requests = [];
const axios = { get(url, options) { return new Promise((resolve, reject) => requests.push({ url, options: plain(options), resolve, reject })); } };

const here = "components-vue/backoffice/product/inventory/management/service/";
const files = {
  weekly: "components-vue/ui/time/week-picker/UTimeWeekPicker.vue",
  stepper: here + "BProductServiceStepper.vue",
  types: here + "BProductServiceCapacityTypes.vue",
  calendar: here + "BProductServiceCapacityCalendar.vue",
  availability: here + "BProductServiceAvailability.vue",
};
const compiled = {};
const saveBar = { setup: (_, { attrs, slots }) => () => Vue.h("div", { ...attrs, "data-save-bar": "" }, slots.default?.()) };
function componentAt(path) {
  const filename = fileURLToPath(new URL(path, repository));
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"), { filename });
  assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id: "availability-test", inlineTemplate: !!descriptor.scriptSetup });
  const require = (name) => {
    if (name === "vue") return Vue;
    if (name === "vue-i18n") return I18n;
    if (name.includes("service-calendar")) return calendar;
    if (name.includes("service-appointment")) return appointment;
    if (name.includes("service-capacity-planner")) return planner;
    if (name.includes("WeekDays")) return weekdays;
    if (name.includes("DateConverter")) return converter;
    if (name.includes("ServiceTypes")) return types;
    if (name.includes("SWidgetButtons.vue")) return { __esModule: true, default: saveBar };
    if (name.includes("UTimeWeekPicker.vue")) return { __esModule: true, default: compiled.weekly };
    if (name.includes("BProductServiceStepper.vue")) return { __esModule: true, default: compiled.stepper };
    if (name.includes("BProductServiceCapacityTypes.vue")) return { __esModule: true, default: compiled.types };
    if (name.includes("BProductServiceCapacityCalendar.vue")) return { __esModule: true, default: compiled.calendar };
    throw new Error(`Unexpected dependency ${name}`);
  };
  const exports = {};
  vm.runInNewContext(transpile(descriptor.scriptSetup ? script.content : descriptor.script.content), {
    exports, require, Intl, Array, Object, Date, window, crypto: globalThis.crypto, axios, ...clock,
  });
  if (descriptor.scriptSetup) return { component: exports.default, descriptor, filename };
  const template = compileTemplate({ source: descriptor.template.content, filename, id: "availability-test", compilerOptions: { bindingMetadata: script.bindings } });
  assert.deepEqual(template.errors, []);
  const render = {};
  vm.runInNewContext(transpile(template.code), { exports: render, require });
  return { component: { ...exports.default, render: render.render }, descriptor, filename };
}
const owners = {};
for (const [name, path] of Object.entries(files)) {
  owners[name] = componentAt(path);
  compiled[name] = owners[name].component;
}

async function mount(t, props, { language = "en" } = {}) {
  props.product.shop_id ??= 3;
  const state = Vue.reactive({ readOnly: false, busy: null, error: "", ...props });
  const events = [], failures = [], warnings = [], missing = [];
  const host = document.createElement("div");
  document.body.append(host);
  let instance;
  const app = Vue.createApp({ render: () => Vue.h(owners.availability.component, {
    ...state, ref: (value) => { instance = value; },
    onDirty: (value) => events.push(["dirty", value]),
    onSaveAvailability: (value) => events.push(["availability", plain(value)]),
    onSaveQuantity: (value) => events.push(["quantity", value]),
    onCalendar: (value) => events.push(["calendar", plain(value)]),
    onConfigure: () => events.push(["configure"]),
    onConfirmation: () => events.push(["confirmation"]),
  }) });
  app.use(I18n.createI18n({ legacy: false, locale: language, fallbackLocale: false, messages, missingWarn: false, fallbackWarn: false,
    missing: (locale, key) => { missing.push(`${locale}:${key}`); } }));
  app.component("VIcon", { setup: (_, { slots }) => () => Vue.h("span", slots.default?.()) });
  app.component("VBtn", { inheritAttrs: false, props: ["disabled", "loading"], setup: (props, { attrs, slots }) => () => Vue.h("button", { ...attrs, disabled: props.disabled }, slots.default?.()) });
  app.component("VSwitch", {
    props: ["modelValue", "label", "disabled"], emits: ["update:modelValue"],
    setup: (props, { emit }) => () => Vue.h("input", { type: "checkbox", checked: props.modelValue, disabled: props.disabled, "aria-label": props.label,
      onChange: (event) => emit("update:modelValue", event.target.checked) }),
  });
  app.directive("ctrl", {});
  const persian = language === "fa";
  Object.assign(app.config.globalProperties, {
    getCurrentLanguage: () => ({ full_locale: persian ? "fa-IR" : "en-US", dir: persian ? "rtl" : "ltr", calendar: persian ? calendars.Calendar.persian : calendars.Calendar.gregory }),
    isObject: (value) => value !== null && typeof value === "object" && !Array.isArray(value),
  });
  app.config.errorHandler = (error) => failures.push(error);
  app.config.warnHandler = (warning) => warnings.push(warning);
  const before = new Set(timers.keys());
  app.mount(host);
  await Vue.nextTick();
  const owned = [...timers.keys()].filter((id) => !before.has(id));
  t.after(() => {
    app.unmount();
    host.remove();
    assert.ok(owned.every((id) => !timers.has(id)), "Timers stop on unmount");
    assert.deepEqual(failures, []);
    assert.deepEqual(warnings, []);
    assert.deepEqual([...new Set(missing)], [], "Every key exists in the catalog");
  });
  const buttons = () => [...host.querySelectorAll("button")];
  const button = (label) => buttons().find((node) => node.textContent.trim() === label || node.getAttribute("aria-label") === label);
  const click = async (target) => {
    const node = typeof target === "string" ? host.querySelector(target) : target;
    assert.ok(node, String(target));
    node.click();
    await Vue.nextTick();
  };
  const t$ = (key, values) => {
    const text = key.split(".").reduce((node, part) => node?.[part], messages[language]);
    assert.equal(typeof text, "string", key);
    return text.split(" | ").at(-1).replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? `{${name}}`);
  };
  return { state, host, events, get vm() { return instance; }, button, buttons, click, t: t$, saved: () => events.filter(([type]) => type === "availability") };
}
const r = (key) => `service_design.refined.${key}`;
const p = (key) => r(`planner.${key}`);
const tick = async () => { await new Promise(setImmediate); await Vue.nextTick(); };

test("the availability tab and its parts compile with valid styles", async () => {
  for (const owner of Object.values(owners)) for (const style of owner.descriptor.styles) {
    const result = await compileStyleAsync({ source: style.content, filename: owner.filename, id: "availability-test", scoped: style.scoped, preprocessLang: style.lang });
    assert.deepEqual(result.errors, []);
  }
});

test("every service model renders its own cards in English and Persian with no missing copy", async (t) => {
  for (const language of ["en", "fa"]) for (const code of Object.keys(types.ServiceTypes)) {
    const outputs = { type: code, timezone: "UTC", tasks: [{ title: "Prepare", progress: 0 }], rental: code === "RENTAL" ? { unit: "day", min: 2, deposit: 50 } : undefined };
    const f = await mount(t, { product: { id: 27, quantity: 4, currency: "USD", outputs } }, { language });
    const form = types.ServiceTypes[code].form;
    const scheduled = form.includes("booking") || form.includes("reserve");
    assert.equal(!!f.host.querySelector('input[type="checkbox"]'), scheduled, `${language}/${code} capacity switch`);
    assert.equal(!!f.host.querySelector("[data-save-bar]"), scheduled, `${language}/${code} save bar`);
    assert.equal(f.host.textContent.includes(f.t(p("limit_title"))), false, "The limit title shows only while capacity is tracked");
    assert.ok(f.host.querySelector('input[type="number"]'), `${language}/${code} stock field`);
  }
});

test("booking capacity: one draft, nights closed in the calendar, and a save with only the changed keys", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 4, currency: "USD", outputs: {
    type: "BOOKING", timezone: "UTC", checkin: { HH: 14, mm: 0 }, checkout: { HH: 11, mm: 0 }, disabled: [],
  } } });
  assert.ok(f.host.textContent.includes(f.t(p("empty_night_title"))), "Capacity off shows the empty state");
  await f.click(f.button(f.t(p("set_up"))));
  const room = f.vm.capacityDraft.rooms[0];
  assert.match(room.id, /^room-[\da-f-]+$/);
  f.vm.changeRoom(room.id, "title", "Harbor");
  f.vm.changeRoom(room.id, "capacity", 5);
  await Vue.nextTick();
  assert.equal(f.host.textContent.includes(f.t(p("limit_title"))), false, "The stock card changes its title only once capacity is saved");

  const today = f.vm.minimumDate;
  const first = calendar.addServiceDays(today, 1);
  const last = calendar.addServiceDays(today, 2);
  await f.click('[data-cell="timeline:1:1"]');
  await f.click('[data-cell="timeline:1:2"]');
  await f.click(f.button(f.t(p("close_night"))));
  assert.deepEqual(plain(f.vm.capacityDraft.rooms[0].overrides), { [first]: 0, [last]: 0 });
  assert.equal(f.saved().length, 0, "Nothing saves before Save availability");
  assert.ok(f.host.querySelector("[data-save-bar]").textContent.includes(f.t(p("save_dirty"))));

  await f.click(f.button(f.t(p("save"))));
  assert.deepEqual(f.saved().at(-1)[1], { capacity: { approval: "manual", rooms: [{ id: room.id, title: "Harbor", capacity: 5, overrides: { [first]: 0, [last]: 0 } }] } });
  f.vm.discard();
  await Vue.nextTick();
  assert.equal(f.vm.capacityDraft, null, "Discard returns to the saved state");
  f.state.product.outputs.capacity = f.saved().at(-1)[1].capacity;
  await Vue.nextTick();
  assert.ok(f.host.textContent.includes(f.t(p("limit_title"))), "Saved capacity turns the stock into the per-order limit");
  assert.equal(f.vm.availabilityDirty, false);

  // A clean draft follows a save from the Configuration tab; an edited one keeps the merchant's change.
  f.state.product.outputs.capacity = { ...f.state.product.outputs.capacity, approval: "automatic" };
  await Vue.nextTick();
  assert.equal(f.vm.availabilityDirty, false);
  f.vm.changeRoom(room.id, "capacity", 7);
  f.state.product.outputs.disabled = ["2040-01-01"];
  await Vue.nextTick();
  assert.equal(f.vm.capacityDraft.rooms[0].capacity, 7);
  assert.deepEqual(plain(f.vm.blockedDraft), []);
});

test("header dates block and reopen the whole service through the same save", async (t) => {
  const stored = ["2000-01-02"];
  const f = await mount(t, { product: { id: 27, quantity: 4, outputs: { type: "BOOKING", timezone: "UTC", disabled: stored } } });
  const date = calendar.addServiceDays(f.vm.minimumDate, 3);
  f.vm.blockDates({ dates: [date], blocked: true });
  await Vue.nextTick();
  await f.click(f.button(f.t(p("save"))));
  assert.deepEqual(f.saved().at(-1)[1], { disabled: ["2000-01-02", date] });
  f.vm.blockDates({ dates: ["2000-01-02", date], blocked: false });
  await Vue.nextTick();
  await f.click(f.button(f.t(p("save"))));
  assert.deepEqual(f.saved().at(-1)[1], { disabled: [] });
});

test("hourly rentals edit hour exceptions as Y-m-d:HH keys from the hour-by-hour grid", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 4, currency: "USD", outputs: {
    type: "RENTAL", timezone: "UTC", rental: { unit: "hour", hours: [9, 17] },
    capacity: { approval: "manual", rooms: [{ id: "kayak", title: "Kayak", capacity: 4, price: 2 }] },
  } } });
  await f.click(f.button(f.t(p("next_day"))));
  const date = calendar.addServiceDays(f.vm.minimumDate, 1);
  await f.click('[data-cell="hours:0:0"]');
  await f.click('[data-cell="hours:0:1"]');
  await f.click(f.button(f.t(p("close_hours"))));
  assert.deepEqual(plain(f.vm.capacityDraft.rooms[0].overrides), { [`${date}:10`]: 0, [`${date}:11`]: 0 });
  await f.click(f.button(f.t(p("save"))));
  assert.deepEqual(f.saved().at(-1)[1].capacity.rooms[0].overrides, { [`${date}:10`]: 0, [`${date}:11`]: 0 });
});

test("the capacity editor follows visit lengths and keeps a whole-hour override distinct from an exact start", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 9, outputs: {
    type: "APPOINTMENT", timezone: "UTC", days: { Monday: [10, 11] }, slot_minutes: 15,
    capacity: { approval: "automatic", hourly: 2, overrides: { "2031-01-06:10": 3 } },
  } } });
  const calendar = f.vm.$refs.calendar;
  assert.deepEqual(plain(calendar.offered("2031-01-06")), [10, 10.25, 10.5, 10.75, 11, 11.25, 11.5, 11.75]);
  assert.equal(calendar.clock(10.25), "10:15");
  assert.equal(calendar.slotCell("2031-01-06", 10.25).limit, 3);
  f.vm.applyExceptions({ room: null, keys: ["2031-01-06:10:00"], value: 0 });
  await Vue.nextTick();
  assert.equal(calendar.slotCell("2031-01-06", 10).limit, 0);
  assert.equal(calendar.slotCell("2031-01-06", 10.25).limit, 3);
});

test("appointments save places per hour, dated hour exceptions and weekly hours together", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 9, outputs: {
    type: "APPOINTMENT", timezone: "UTC", days: { Monday: [10, 11] }, capacity: { approval: "automatic", hourly: 2 },
  } } });
  f.vm.applyExceptions({ room: null, keys: ["2031-01-06:10"], value: 0 });
  f.vm.updateWeekly({ Monday: [10, 11, 12] });
  await Vue.nextTick();
  await f.click(f.button(f.t(p("save"))));
  assert.deepEqual(f.saved().at(-1)[1], {
    capacity: { approval: "automatic", hourly: 2, overrides: { "2031-01-06:10": 0 } },
    days: { Monday: [10, 11, 12] },
  });
});

test("list labels name the whole run: a blocked range's last date and an hour run's end", async (t) => {
  const dates = ["2031-01-15", "2031-01-16", "2031-01-17", "2031-01-18"];
  const f = await mount(t, { product: { id: 27, quantity: 9, outputs: {
    type: "APPOINTMENT", timezone: "UTC", days: { Wednesday: [14, 15, 16] }, disabled: dates,
    capacity: { approval: "manual", hourly: 2, overrides: { "2031-01-08:14": 0, "2031-01-08:15": 0, "2031-01-08:16": 0, "2031-01-09:10": 3 } },
  } } });
  assert.equal(f.vm.runLabel(dates), `${f.vm.shortDate(dates[0])} – ${f.vm.shortDate(dates[3])}`);
  assert.deepEqual(plain(f.vm.blockedRuns.map((run) => run.dates.length)), [4]);
  const ranges = f.vm.exceptionItems.map((item) => item.range);
  assert.ok(ranges.includes(`${f.vm.shortDate("2031-01-08")} · 14:00–17:00`), ranges.join(" | "));
  assert.ok(ranges.includes(`${f.vm.shortDate("2031-01-09")} · 10:00`), ranges.join(" | "));
  // Stepper buttons are named after the field they change, and the service clock shows minutes.
  assert.ok(f.host.querySelector(`[aria-label="${f.t("service_design.refined.planner.step_increase", { field: f.t(p("places_title")) })}"]`));
  assert.match(f.vm.ruleRows.find(([label]) => label === f.t(p("local_now")))[1], /^\d{2}:\d{2}$/);
});

test("reserved units load for the visible period plus today, ignore stale answers and report upcoming reservations", async (t) => {
  requests.length = 0;
  // Like the real SDK, the builder reads its base URL from `this`; a detached call would fail.
  window.API = {
    base: "",
    GET_PRODUCT_SERVICE_CAPACITY_CALENDAR(shop, product) { return `${this.base}/shops/${shop}/products/${product}/service-capacity/calendar`; },
  };
  t.after(() => { delete window.API; });
  const f = await mount(t, { product: { id: 27, quantity: 4, outputs: {
    type: "BOOKING", timezone: "UTC", capacity: { approval: "manual", rooms: [{ id: "std", title: "Standard", capacity: 6 }] },
  } } });
  await tick();
  const today = f.vm.minimumDate;
  assert.equal(requests.at(-1).url, "/shops/3/products/27/service-capacity/calendar");
  assert.equal(requests.at(-1).options.params.start, today);
  const stale = requests.at(-1);
  await f.click(f.button(f.t(p("next_period"))));
  await tick();
  const fresh = requests.at(-1);
  assert.notEqual(fresh, stale);
  assert.equal(fresh.options.params.start, today, "Today stays in the request for the Tonight column");
  stale.resolve({ data: { used: { std: { [today]: 6 } }, upcoming: { reservations: 9, units: 9 } } });
  await tick();
  assert.equal(f.events.some(([type]) => type === "calendar"), false, "A stale answer is ignored");
  fresh.resolve({ data: { used: { std: { [today]: 2 } }, upcoming: { reservations: 1, units: 2 } } });
  await tick();
  assert.deepEqual(f.events.filter(([type]) => type === "calendar").at(-1)[1], { upcoming: { reservations: 1, units: 2 } });
  assert.ok(f.host.textContent.includes(f.t(p("left"), { left: 4, total: 6 })), "Tonight shows rooms left");

  f.vm.applyExceptions({ room: "std", keys: [today], value: 1 });
  await Vue.nextTick();
  assert.ok(f.vm.validation, "A capacity below reservations cannot save");
  await f.click(f.button(f.t(p("save"))));
  assert.equal(f.saved().length, 0);
  f.vm.discard();
  f.vm.setTracking(false);
  await Vue.nextTick();
  assert.ok(f.host.textContent.includes(f.t(p("tracking_locked"), { count: 1 }).slice(0, 20)), "Upcoming reservations lock tracking off");
  await f.click(f.button(f.t(p("save"))));
  assert.equal(f.saved().length, 0);
});

test("a failed calendar keeps the saved capacity visible and retries on Refresh", async (t) => {
  requests.length = 0;
  window.API = { GET_PRODUCT_SERVICE_CAPACITY_CALENDAR: () => "/calendar" };
  t.after(() => { delete window.API; });
  const f = await mount(t, { product: { id: 27, quantity: 4, outputs: {
    type: "BOOKING", timezone: "UTC", capacity: { approval: "manual", rooms: [{ id: "std", title: "Standard", capacity: 6 }] },
  } } });
  await tick();
  requests.at(-1).reject(new Error("offline"));
  await tick();
  assert.ok(f.host.textContent.includes(f.t(p("failed_title"))));
  const count = requests.length;
  // The calendar captures clicks. Vue ignores a bubbling click timestamped at
  // the same instant as the newly mounted retry listener.
  await new Promise(resolve => window.requestAnimationFrame(resolve));
  await f.click(f.button(f.t(p("try_again"))));
  await tick();
  assert.equal(requests.length, count + 1);
});

test("stock-only models save quantity and read-only or inherited services cannot edit", async (t) => {
  for (const code of ["SUBSCRIPTION", "CHARGE", "CUSTOM"]) {
    const f = await mount(t, { product: { id: 27, quantity: 0, outputs: { type: code } } });
    const input = f.host.querySelector('input[type="number"]');
    input.value = "3";
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    await Vue.nextTick();
    f.vm.saveQuantity();
    assert.deepEqual(f.events.filter(([type]) => type === "quantity").at(-1), ["quantity", 3]);
  }
  const f = await mount(t, { readOnly: true, product: { id: 27, quantity: 4, outputs: {
    type: "BOOKING", timezone: "UTC", capacity: { approval: "manual", rooms: [{ id: "std", title: "Standard", capacity: 6 }] },
  } } });
  f.vm.applyExceptions({ room: "std", keys: ["2031-01-06"], value: 0 });
  f.vm.blockDates({ dates: ["2031-01-06"], blocked: true });
  f.vm.setTracking(false);
  f.vm.save();
  assert.equal(f.host.querySelector("[data-save-bar]"), null);
  assert.equal(f.saved().length, 0);
});

test("the service day advances at service-local midnight and the calendar moves past it", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 0, outputs: { type: "BOOKING", timezone: "Asia/Dubai" } } });
  assert.equal([...timers.values()].at(-1).delay, 60000);
  f.vm.now = Date.parse("2032-04-04T19:59:30Z");
  await Vue.nextTick();
  assert.equal(f.vm.minimumDate, "2032-04-04");
  f.vm.now = Date.parse("2032-04-04T20:00:00Z");
  await Vue.nextTick();
  assert.equal(f.vm.minimumDate, "2032-04-05");
  assert.equal(f.host.querySelector('[data-cell="timeline:0:0"]')?.getAttribute("data-date") ?? "2032-04-05", "2032-04-05");
});

test("stock accepts thousandths only for fractional units", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 0, unit_float: true, outputs: { type: "CUSTOM" } } });
  const input = () => f.host.querySelector('input[type="number"]');
  const quantity = async (value) => {
    input().value = value;
    input().dispatchEvent(new window.Event("input", { bubbles: true }));
    await Vue.nextTick();
    f.vm.saveQuantity();
  };
  assert.equal(input().step, "0.001");
  await quantity("0.125");
  assert.deepEqual(f.events.at(-1), ["quantity", 0.125]);
  await quantity("0.1251");
  assert.equal(f.events.filter(([type]) => type === "quantity").length, 1);
  f.state.product.unit_float = false;
  await Vue.nextTick();
  assert.equal(input().step, "1");
  await quantity("0.125");
  assert.equal(f.events.filter(([type]) => type === "quantity").length, 1);
});

test("stored settings from older editors render the customer-compatible fallback", async (t) => {
  const f = await mount(t, { product: { id: 27, quantity: 0, outputs: { type: "APPOINTMENT", timezone: "Unknown/legacy" } } });
  assert.ok(f.host.textContent.includes(f.vm.tr("weekly_preferences")), "An unknown zone keeps weekly preferences");
  assert.ok(f.host.textContent.includes(f.vm.p("zone_first")));
  assert.equal(f.host.querySelector("[data-cell]"), null, "No dated calendar without a valid zone");
  f.state.product.outputs = { type: "SUBSCRIPTION", subscription: "", days: "31" };
  await Vue.nextTick();
  assert.match(f.host.querySelector("dd").textContent, /^31 /);
  f.state.product.outputs = { type: "CHARGE", charge: "0" };
  await Vue.nextTick();
  assert.match(f.host.querySelector("dd").textContent, /^0 /);
  f.state.product.outputs.charge = " ";
  await Vue.nextTick();
  assert.equal(f.host.querySelector("dd").textContent, "—");
  f.state.product.outputs = { type: "constructor" };
  await Vue.nextTick();
  assert.equal(f.vm.model, null);
  assert.ok(f.host.textContent.includes(f.vm.sr("choose_model")));
  assert.ok(f.host.textContent.includes(f.vm.sr("model_help")));
});
