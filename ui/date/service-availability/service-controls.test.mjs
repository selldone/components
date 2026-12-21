import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import ts from "typescript";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";

const dom = new JSDOM("<main></main>", { url: "http://synthetic.test" });
for (const key of ["window", "document", "Document", "Element", "HTMLElement", "SVGElement", "Node", "ShadowRoot"]) globalThis[key] = dom.window[key];
const Vue = await import("vue");
const I18n = await import("vue-i18n");
const repository = new URL("../../../../", import.meta.url);
const transpile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function moduleAt(path, require = () => { throw new Error("Unexpected module dependency"); }) {
  const exports = {};
  vm.runInNewContext(transpile(readFileSync(new URL(path, repository), "utf8")), { exports, require, Date, Intl, Array, Object, window: {} });
  return exports;
}
const calendar = moduleAt("components-vue/ui/date/service-availability/service-calendar.ts");
const appointment = moduleAt("components-vue/storefront/product/service/service-appointment.ts");
const dashboard = moduleAt("translate/dashboard/en.ts").default;
const weekdays = moduleAt("core-js/enums/logistic/WeekDays.ts");
const types = moduleAt("core-js/enums/product/ServiceTypes.ts");
const calendars = moduleAt("core-js/enums/language/Calendar.ts");
const converter = moduleAt("core-js/helper/date/DateConverter.ts", () => calendars);
const objectPrototypes = moduleAt("core-js/prototypes/ObjectPrototypes.ts");
moduleAt("core-js/prototypes/ArrayPrototypes.ts", () => objectPrototypes);
const plain = value => JSON.parse(JSON.stringify(value));
let simulatedNow = null;
const timers = new Map();
let timerId = 0;
const lookupCalls = [];
let resolveLookup;
const clock = {
  Date: class extends Date { static now() { return simulatedNow ?? Date.now(); } },
  setInterval(callback, delay) {
    timers.set(++timerId, { callback, delay });
    return timerId;
  },
  clearInterval: id => timers.delete(id),
};
const paths = [
  "components-vue/ui/time/week-picker/UTimeWeekPicker.vue",
  "components-vue/ui/date/service-availability/UServiceDateAvailability.vue",
  "components-vue/backoffice/product/inventory/management/service/BProductServiceAvailability.vue",
  "components-vue/backoffice/product/inventory/management/service/BProductServiceCapacity.vue",
];
function componentAt(path) {
  const filename = fileURLToPath(new URL(path, repository));
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"), { filename });
  assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id: "service-controls-test", inlineTemplate: !!descriptor.scriptSetup });
  const template = compileTemplate({ source: descriptor.template.content, filename, id: "service-controls-test", compilerOptions: { bindingMetadata: script.bindings } });
  assert.deepEqual(template.errors, []);
  const require = name => {
    if (name === "vue") return Vue;
    if (name === "vue-i18n") return I18n;
    if (name.includes("service-calendar")) return calendar;
    if (name.includes("service-appointment")) return appointment;
    if (name.includes("WeekDays")) return weekdays;
    if (name.includes("DateConverter")) return converter;
    if (name.includes("ServiceTypes")) return types;
    if (name.includes("UServiceDateAvailability.vue")) return dates.component;
    if (name.includes("UTimeWeekPicker.vue")) return weekly.component;
    if (name.includes("BProductEditInfoIcon.vue")) return { render: () => Vue.h("svg") };
    if (name.includes("BProductServiceCapacity.vue")) return capacity.component;
    throw new Error(`Unexpected dependency ${name}`);
  };
  const exports = {};
  vm.runInNewContext(transpile(descriptor.scriptSetup ? script.content : descriptor.script.content), {
    exports, require, Intl, Array, Object, window, crypto: globalThis.crypto, ...clock,
    axios: { get(url, options) {
      lookupCalls.push([url, plain(options)]);
      return new Promise(resolve => { resolveLookup = resolve; });
    } },
  });
  if (descriptor.scriptSetup) return { component: exports.default, descriptor, filename };
  const render = {};
  vm.runInNewContext(transpile(template.code), { exports: render, require });
  return { component: { ...exports.default, render: render.render }, descriptor, filename };
}
const weekly = componentAt(paths[0]);
const dates = componentAt(paths[1]);
const capacity = componentAt(paths[3]);
const availability = componentAt(paths[2]);
async function fixture(t, owner, options = {}) {
  if (options.product) options.product.shop_id ??= 3;
  const props = Vue.reactive(options), events = [], failures = [], warnings = [];
  const language = Vue.reactive({ full_locale: "en-US", dir: "ltr", calendar: calendars.Calendar.gregory });
  const host = document.createElement("div");document.body.append(host);
  let state;
  const app = Vue.createApp({ render: () => Vue.h(owner.component, {
    ...props, ref: instance => { state = instance; },
    "onUpdate:modelValue": value => events.push(["model", value]),
    "onUpdate:selection": value => events.push(["selection", value]),
    onChange: value => events.push(["change", value]),
    onDirty: value => events.push(["dirty", value]),
    onSaveAvailability: value => events.push(["availability", value]),
    onSaveQuantity: value => events.push(["quantity", value]),
    onSave: value => events.push(["save", value]),
  }) });
  app.component("VTooltip", { inheritAttrs: false, setup(props, { slots }) { return () => Vue.h("span", [slots.activator?.({ props: {} })]); } });
  app.component("VIcon", { setup(props, { slots }) { return () => Vue.h("span", slots.default?.()); } });
  app.component("VBtn", { setup(props, { attrs, slots }) { return () => Vue.h("button", attrs, slots.default?.()); } });
  app.component("VBtnToggle", { setup(props, { slots }) { return () => Vue.h("div", slots.default?.()); } });
  app.component("VSwitch", {
    props: ["modelValue", "label", "disabled"], emits: ["update:modelValue"],
    setup(props, { emit }) {
      return () => Vue.h("input", { type: "checkbox", checked: props.modelValue, disabled: props.disabled, "aria-label": props.label,
        onChange: event => emit("update:modelValue", event.target.checked) });
    },
  });
  app.use(I18n.createI18n({ legacy: false, locale: "en", messages: { en: {
    service_design: { refined: { capacity: dashboard.service_design.refined.capacity } },
  } } }));
  Object.assign(app.config.globalProperties, {
    getCurrentLanguage: () => language,
    $t: (key, values = {}) => key + (Object.keys(values).length ? ":" + JSON.stringify(values) : ""),
    $te: key => !key.startsWith("service_design.refined.models.HYBRID."),
    isObject: value => value !== null && typeof value === "object" && !Array.isArray(value),
    remove: (array, value) => { const i = array.indexOf(value); if (i >= 0) array.splice(i, 1); },
  });
  app.config.errorHandler = error => failures.push(error);
  app.config.warnHandler = warning => warnings.push(warning);
  const previousTimers = new Set(timers.keys());
  app.mount(host);await Vue.nextTick();
  const ownedTimers = [...timers.keys()].filter(id => !previousTimers.has(id));
  t.after(() => {
    app.unmount();host.remove();
    assert.ok(ownedTimers.every(id => !timers.has(id)));
    assert.deepEqual(failures, []);assert.deepEqual(warnings, []);
  });
  const click = async selector => { const element = host.querySelector(selector);assert.ok(element, selector);element.click();await Vue.nextTick(); };
  return { props, language, host, events, get state() { return state; }, click, model: () => events.filter(event => event[0] === "model").at(-1)?.[1] };
}

test("service availability and its shared controls compile", async () => {
  for (const owner of [weekly, dates, availability, capacity]) for (const style of owner.descriptor.styles) assert.deepEqual((await compileStyleAsync({ source: style.content, filename: owner.filename, id: "service-controls-test", scoped: style.scoped, preprocessLang: style.lang })).errors, []);
});

async function changeField(host, label, value, event = "input") {
  const field = [...host.querySelectorAll("label")].find(node => node.querySelector("span")?.textContent === label)?.querySelector("input, select");
  assert.ok(field, label);
  field.value = value;
  field.dispatchEvent(new window.Event(event, { bubbles: true }));
  await Vue.nextTick();
}
async function clickLabel(host, label) {
  const button = [...host.querySelectorAll("button")].find(node => node.textContent === label);
  assert.ok(button, label);
  button.click();
  await Vue.nextTick();
}

test("room defaults and closed nights remain local until capacity save, with stable IDs for renames", async t => {
  const f = await fixture(t, capacity, { shopId: 3, productId: 9, booking: true, minimumDate: "2030-01-02" });
  await f.click('[aria-label="Track capacity"]');
  await clickLabel(f.host, "Add room type");
  await changeField(f.host, "Type name", "Harbor room");
  await changeField(f.host, "Default per night", "5");
  await changeField(f.host, "First night", "2030-01-05");
  await changeField(f.host, "Last night", "2030-01-06");
  await changeField(f.host, "Capacity", "0");
  await clickLabel(f.host, "Apply exception");
  assert.match(f.host.textContent, /Closed/);
  assert.equal(f.events.some(([type]) => type === "save"), false);
  await clickLabel(f.host, "Save capacity");
  const saved = plain(f.events.at(-1)[1]);
  assert.match(saved.rooms[0].id, /^room-[\da-f-]+$/);
  assert.deepEqual(saved, { approval: "manual", rooms: [{
    id: saved.rooms[0].id, title: "Harbor room", capacity: 5, overrides: { "2030-01-05": 0, "2030-01-06": 0 },
  }] });
  f.props.capacity = saved; await Vue.nextTick();
  await changeField(f.host, "Type name", "Renamed");
  await clickLabel(f.host, "Save capacity");
  assert.equal(f.events.at(-1)[1].rooms[0].id, saved.rooms[0].id);
  assert.equal(f.events.at(-1)[1].rooms[0].title, "Renamed");
});

test("dated appointments preserve a capacity draft during approval changes and encode midnight as hour 24", async t => {
  const f = await fixture(t, capacity, {
    shopId: 3, productId: 9, appointment: true, minimumDate: "2030-01-02", timezone: "Asia/Dubai",
    capacity: { approval: "manual", hourly: 2 },
  });
  await changeField(f.host, "Default per hour", "6");
  f.props.capacity = { approval: "automatic", hourly: 2 }; await Vue.nextTick();
  await changeField(f.host, "Date", "2030-01-07");
  await changeField(f.host, "Start hour", "24", "change");
  await changeField(f.host, "Capacity", "0");
  await clickLabel(f.host, "Apply exception");
  await clickLabel(f.host, "Save capacity");
  assert.deepEqual(plain(f.events.at(-1)), ["save", { hourly: 6, overrides: { "2030-01-07:24": 0 }, approval: "automatic" }]);
  f.props.readOnly = true; await Vue.nextTick();
  assert.equal([...f.host.querySelectorAll("button")].some(node => node.textContent === "Save capacity"), false);
});

test("live merchant lookup uses the saved room and ignores a response after changing scope", async t => {
  window.API = { GET_PRODUCT_SERVICE_CAPACITY: (shop, product) => `/shops/${shop}/products/${product}/capacity` };
  t.after(() => { delete window.API; });
  const f = await fixture(t, capacity, { shopId: 3, productId: 9, booking: true, readOnly: true, minimumDate: "2030-01-02",
    capacity: { approval: "manual", rooms: [{ id: "room-1", title: "Harbor", capacity: 5 }] },
  });
  const lookup = f.host.querySelector("details");
  await changeField(lookup, "First night", "2030-01-05");
  await changeField(lookup, "Last night", "2030-01-06");
  await clickLabel(lookup, "Check");
  assert.deepEqual(lookupCalls.at(-1), ["/shops/3/products/9/capacity", { params: { start: "2030-01-05", end: "2030-01-06", room_type: "room-1" } }]);
  const previous = resolveLookup;
  f.props.productId = 11; await Vue.nextTick();
  previous({ data: { remaining: { "2030-01-05": 999 } } });
  await new Promise(setImmediate); await Vue.nextTick();
  assert.doesNotMatch(lookup.textContent, /999/);
  await clickLabel(lookup, "Check");
  resolveLookup({ data: { remaining: { "2030-01-05": 2, "2030-01-06": 0 } } });
  await new Promise(setImmediate); await Vue.nextTick();
  assert.deepEqual([...lookup.querySelectorAll("tbody td:last-child")].map(node => node.textContent), ["2", "0"]);
});

test("hourly rental types save an extra price per hour and look up one day by clock hour", async t => {
  window.API = { GET_PRODUCT_SERVICE_CAPACITY: (shop, product) => `/shops/${shop}/products/${product}/capacity` };
  t.after(() => { delete window.API; });
  const f = await fixture(t, capacity, { shopId: 3, productId: 9, booking: true, rental: true, rentalHourly: true, currency: "USD", minimumDate: "2030-01-02" });
  await f.click('[aria-label="Track capacity"]');
  await clickLabel(f.host, "Add rental type");
  assert.match(f.host.textContent, /each hour of an hourly rental/);
  await changeField(f.host, "Type name", "E-bike");
  await changeField(f.host, "Units at the same time", "3");
  await changeField(f.host, "Extra per hour (USD)", "-1");
  assert.equal([...f.host.querySelectorAll("button")].find(node => node.textContent === "Save capacity").disabled, true);
  await changeField(f.host, "Extra per hour (USD)", "2.5");
  await clickLabel(f.host, "Save capacity");
  const saved = plain(f.events.at(-1)[1]);
  const { id, overrides, ...row } = saved.rooms[0];
  assert.deepEqual(row, { title: "E-bike", capacity: 3, price: 2.5 });
  f.props.capacity = saved; f.props.readOnly = true; await Vue.nextTick();
  const lookup = f.host.querySelector("details");
  assert.equal([...lookup.querySelectorAll("label span")].some(node => node.textContent === "Last day"), false);
  await changeField(lookup, "First day", "2030-01-05");
  await clickLabel(lookup, "Check");
  assert.deepEqual(lookupCalls.at(-1), ["/shops/3/products/9/capacity", { params: { start: "2030-01-05", end: "2030-01-05", room_type: saved.rooms[0].id } }]);
  resolveLookup({ data: { remaining: { "2030-01-05:10": 2, "2030-01-05:11": 0 } } });
  await new Promise(setImmediate); await Vue.nextTick();
  const rows = [...lookup.querySelectorAll("tbody tr")].map(row => [...row.children].map(cell => cell.textContent));
  assert.equal(rows.length, 2);
  assert.match(rows[0][0], /09:00.10:00/);
  assert.deepEqual(rows.map(row => row[1]), ["2", "0"]);
  assert.equal(lookup.querySelector("thead th").textContent, "Date and start hour");
});

test("workspace calendar uses explicit range actions and preserves older stored dates on retries", async t => {
  const stored = ["2000-01-02", "2030-01-12"];
  const f = await fixture(t, availability, { product: { id: 27, quantity: 0, outputs: { type: "BOOKING", timezone: "Asia/Dubai", disabled: stored, checkin: { HH: 0, mm: 0 } } } });
  const today = f.state.minimumDate;
  const later = calendar.addServiceDays(today, 1);
  if (f.host.querySelector(`[data-date="${later}"]`)) {
    await f.click(`[data-date="${today}"]`);
    await f.click(`[data-date="${later}"]`);
  } else {
    await f.click(`[data-date="${today}"]`);
    await f.click('button[aria-label$="next_month"]');
    await f.click(`[data-date="${later}"]`);
  }
  assert.equal(f.events.some(([type]) => type === "availability"), false);
  assert.match(f.host.textContent, /00:00/);
  f.state.applyDates(true);
  assert.deepEqual(plain(f.events.at(-1)), ["availability", { disabled: [...stored, today, later].sort() }]);
  // The host updates the stored product only after an acknowledged response.
  f.props.busy = "availability"; await Vue.nextTick();
  f.state.applyDates(false);
  assert.equal(f.events.length, 1);
  f.props.busy = null; await Vue.nextTick();
  f.state.applyDates(true);
  assert.equal(f.events.length, 2);
  assert.deepEqual(plain(stored), ["2000-01-02", "2030-01-12"]);
  f.props.product.outputs.disabled = f.events.at(-1)[1].disabled;
  await Vue.nextTick();
  f.state.view = "blocked";
  await Vue.nextTick();
  assert.ok(f.host.querySelector('.u-service-date-availability__blocked-list button'));
  f.state.applyDates(false);
  assert.deepEqual(plain(f.events.at(-1)), ["availability", { disabled: stored }]);
});

test("weekly workspace saves only hours, keeps edits on failure, and exposes date exceptions only for dated requests", async t => {
  const f = await fixture(t, availability, { product: { id: 27, quantity: 12, outputs: { type: "APPOINTMENT", days: { Monday: [9] } } } });
  const monday = f.host.querySelector('.u-time-week-modern__days button[aria-pressed=true]');
  assert.match(monday.textContent, /09:00–10:00/);
  assert.equal(f.host.querySelectorAll('.u-time-week-modern__hours button').length, 24);
  await f.click('.u-time-week-modern__hours button[aria-label$="10:00–11:00"]');
  assert.deepEqual(plain(f.events.at(-1)), ["dirty", true]);
  f.state.saveWeekly();
  assert.deepEqual(plain(f.events.at(-1)), ["availability", { days: { Monday: [9, 10] } }]);
  f.props.busy = "availability"; await Vue.nextTick();
  f.props.busy = null; await Vue.nextTick();
  assert.ok(f.state.weeklyDirty);
  f.props.product.outputs.days = f.events.at(-1)[1].days;
  await Vue.nextTick();
  assert.equal(f.state.weeklyDirty, false);
  f.state.view = "calendar"; await Vue.nextTick();
  assert.equal(f.host.querySelectorAll('[data-date]').length, 0);
  f.props.product.outputs.timezone = "Asia/Tehran"; await Vue.nextTick();
  assert.ok(f.host.querySelector('[data-date]'));
  assert.ok(f.host.querySelector('.u-service-date-availability__day--closed'));
  f.language.full_locale = "fa-IR"; f.language.dir = "rtl"; f.language.calendar = calendars.Calendar.persian; await Vue.nextTick();
  assert.match(f.host.querySelector('.u-service-date-availability__heading').textContent, /\p{Script=Arabic}/u);
});

test("stock controls render for all seven models and block inherited or read-only edits", async t => {
  for (const code of Object.keys(types.ServiceTypes)) {
    const f = await fixture(t, availability, { product: { id: 27, quantity: 0, outputs: { type: code } } });
    assert.equal(f.host.querySelector('.b-service-availability__quantity-value').textContent, "0");
    const input = f.host.querySelector('input[type=number]');
    assert.ok(input);
    input.value = '3';
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    await Vue.nextTick();
    f.state.saveQuantity();
    assert.deepEqual(f.events.at(-1), ["quantity", 3]);
    f.props.product.quantity = 3; await Vue.nextTick();
    assert.equal(f.host.querySelector('.b-service-availability__quantity-value').textContent, "3");
    assert.equal(f.host.querySelector('input[type=number]').value, "3");
    await f.click('[aria-label="add_product.inventory_modern.stock_increase"]');
    assert.equal(f.state.quantityInput, 4);
    assert.equal(f.host.querySelector('input[type=number]').value, "4");
    assert.equal(f.events.filter(([type]) => type === "quantity").length, 1, "The stepper changes only the draft.");
    f.props.product.parent_id = 12; await Vue.nextTick();
    f.state.stepQuantity(1); f.state.saveQuantity(); await Vue.nextTick();
    assert.equal(f.host.querySelector('input[type=number]'), null);
    f.props.product.parent_id = null; f.props.readOnly = true; await Vue.nextTick();
    f.state.applyDates(true); f.state.saveWeekly(); f.state.saveQuantity(); await Vue.nextTick();
    assert.equal(f.host.querySelector('input[type=number]'), null);
    assert.equal(f.events.filter(([type]) => type === "quantity").length, 1);
    assert.equal(f.events.filter(([type]) => type === "availability").length, 0);
  }
});

test("native stock precision accepts thousandths for fractional units and keeps whole units integral", async t => {
  const f = await fixture(t, availability, { product: { id: 27, quantity: 0, unit_float: true, outputs: { type: "CUSTOM" } } });
  const input = f.host.querySelector('input[type=number]');
  assert.equal(input.step, "0.001");
  function quantity(value) {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    f.state.saveQuantity();
  }
  quantity("0.125");
  assert.deepEqual(f.events.at(-1), ["quantity", 0.125]);
  quantity("0.1251");
  assert.equal(f.events.filter(([type]) => type === "quantity").length, 1);
  f.props.product.unit_float = false; await Vue.nextTick();
  assert.equal(input.step, "1");
  quantity("0.125");
  assert.equal(f.events.filter(([type]) => type === "quantity").length, 1);
});

test("a future combined model offers both scheduling modes and unknown models use localized fallback copy", async t => {
  types.ServiceTypes.HYBRID = { code: "HYBRID", title: "global.ServiceTypes.HYBRID.title", desc: "global.ServiceTypes.HYBRID.desc", form: ["booking", "reserve"] };
  t.after(() => delete types.ServiceTypes.HYBRID);
  const f = await fixture(t, availability, { product: { id: 27, quantity: 0, outputs: { type: "HYBRID" } } });
  assert.deepEqual(plain(f.state.views), [["weekly", "weekly_hours"], ["calendar", "date_exceptions"], ["blocked", "blocked_dates"]]);
  assert.equal(f.state.view, "weekly");
  assert.equal(f.state.modelTitle, "global.ServiceTypes.HYBRID.title");
  assert.equal(f.state.modelDescription, "global.ServiceTypes.HYBRID.desc");
  f.state.view = "calendar"; await Vue.nextTick();
  assert.ok(f.host.querySelector('[data-date]'));
  f.props.product.outputs.type = "constructor"; await Vue.nextTick();
  assert.equal(f.state.model, null);
  assert.match(f.host.textContent, /choose_model/);
  assert.match(f.host.textContent, /model_help/);
});

test("the calendar advances at service-local midnight and rejects old dates before the next timer tick", async t => {
  simulatedNow = Date.parse("2032-04-04T19:59:30Z");
  t.after(() => { simulatedNow = null; });
  const f = await fixture(t, availability, { product: { id: 27, quantity: 0, outputs: { type: "BOOKING", timezone: "Asia/Dubai" } } });
  const timer = [...timers.values()].at(-1);
  assert.equal(timer.delay, 60000);
  assert.equal(f.state.minimumDate, "2032-04-04");
  await f.click('[data-date="2032-04-04"]');
  simulatedNow = Date.parse("2032-04-04T20:00:00Z");
  f.state.applyDates(true);
  assert.equal(f.events.some(([type]) => type === "availability"), false);
  await Vue.nextTick();
  assert.equal(f.state.minimumDate, "2032-04-05");
  assert.deepEqual(plain(f.state.selection), []);
  assert.equal(f.host.querySelector('[data-date="2032-04-04"]').disabled, true);
  simulatedNow = Date.parse("2032-04-05T20:01:00Z");
  timer.callback();
  await Vue.nextTick();
  assert.equal(f.state.minimumDate, "2032-04-06");
  assert.equal(f.host.querySelector('[data-date="2032-04-05"]').disabled, true);
});

test("legacy timezone and numeric-string settings render the customer-compatible fallback", async t => {
  const f = await fixture(t, availability, { product: { id: 27, quantity: 0, outputs: { type: "APPOINTMENT", timezone: "Unknown/legacy" } } });
  f.state.view = "calendar"; await Vue.nextTick();
  assert.equal(f.state.hasCalendar, false);
  assert.match(f.host.textContent, /weekly_preferences/);
  assert.equal(f.host.querySelectorAll('[data-date]').length, 0);
  f.props.product.outputs.type = "BOOKING"; await Vue.nextTick();
  assert.equal(f.state.zoneLabel, "UTC");
  assert.ok(f.host.querySelector('[data-date]'));
  f.props.product.outputs = { type: "SUBSCRIPTION", subscription: "", days: "31" }; await Vue.nextTick();
  assert.match(f.host.querySelector("dd").textContent, /^31 /);
  f.props.product.outputs = { type: "CHARGE", charge: "0" }; await Vue.nextTick();
  assert.match(f.host.querySelector("dd").textContent, /^0 /);
  f.props.product.outputs.charge = " "; await Vue.nextTick();
  assert.equal(f.host.querySelector("dd").textContent, "—");
});

test("civil dates preserve local dates, leap days and ranges across year and DST boundaries", () => {
  assert.equal(calendar.serviceDateKey("2024-02-29"), "2024-02-29");
  assert.equal(calendar.serviceDateKey("2025-02-29"), null);
  assert.equal(calendar.serviceDateKey("2026-11-12T00:00:00.000Z"), "2026-11-12");
  assert.equal(calendar.serviceDateKey(new Date(2026, 10, 12, 23, 30)), "2026-11-12");
  assert.deepEqual(plain(calendar.serviceDateRange("2027-01-02", "2026-12-30")), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(plain(calendar.serviceDateRange("2026-03-07", "2026-03-10")), ["2026-03-07", "2026-03-08", "2026-03-09", "2026-03-10"]);
  assert.deepEqual(plain(calendar.serviceDateRange("invalid", "2026-11-02")), []);
});

test("Gregorian and Persian month arithmetic handles leap months and negative offsets", () => {
  const february = calendar.serviceCalendarMonth("2024-02-20", "gregory");
  assert.equal(february.start, "2024-02-01");assert.equal(february.end, "2024-02-29");assert.equal(february.dates.length, 29);
  assert.equal(calendar.serviceCalendarMonth("2026-01-05", "gregory", -1).start, "2025-12-01");
  const esfand = calendar.serviceCalendarMonth("2025-03-20", "persian");
  assert.equal(esfand.start, "2025-02-19");assert.equal(esfand.end, "2025-03-20");assert.equal(esfand.dates.length, 30);
  assert.equal(calendar.serviceCalendarMonth("2025-03-20", "persian", 1).start, "2025-03-21");
  assert.equal(calendar.serviceCalendarMonth("2025-03-21", "persian", -1).start, esfand.start);
});

test("modern weekly choices preserve literal hours and midnight while emitting immutable changes", async t => {
  const original = { Monday: [9, 24], Tuesday: [10] };
  const f = await fixture(t, weekly, { modern: true, editable: true, modelValue: original });
  assert.equal(f.state.hourRange(9), "09:00–10:00");assert.equal(f.state.hourRange(24), "00:00–01:00");
  const before = plain(original);
  await f.click('.u-time-week-modern__hours button[aria-label$="09:00–10:00"]');
  assert.deepEqual(plain(f.model().Monday), [24]);assert.deepEqual(plain(original), before);assert.notEqual(f.model(), original);
  f.props.modelValue = f.model();await Vue.nextTick();
  f.state.showAllHours = true;await Vue.nextTick();
  assert.equal(f.host.querySelector('.u-time-week-modern__hours button').textContent.trim(), "00:00–01:00");
  await f.click('.u-time-week-modern__hours button[aria-label$="00:00–01:00"]');assert.deepEqual(plain(f.model().Monday), []);
});

test("weekly restrictions, whole-day actions, readonly guards and locale order remain coherent", async t => {
  const f = await fixture(t, weekly, { modern: true, editable: true, modelValue: { Monday: [9] }, restrictions: { Monday: [9, 10] } });
  f.state.setModernDay(true);assert.deepEqual(plain(f.model().Monday), [9, 10]);
  f.props.modelValue = f.model();await Vue.nextTick();f.state.setModernDay(false);assert.deepEqual(plain(f.model().Monday), []);
  f.props.editable = false;await Vue.nextTick();const count = f.events.length;f.state.toggleModernHour(10);f.state.setModernDay(true);assert.equal(f.events.length, count);
  assert.equal([...f.host.querySelectorAll('.u-time-week-modern__hours button')].every(button => button.disabled), true);
  f.language.full_locale = "fa-IR";f.language.dir = "rtl";f.language.calendar = calendars.Calendar.persian;await Vue.nextTick();
  assert.equal(f.state.modernDays[0].value, "Saturday");assert.match(f.host.querySelector('.u-time-week-modern__days button').textContent, /شنبه/);
  f.props.modelValue = { Monday: null };await Vue.nextTick();assert.equal(f.state.hoursForDay("Monday").length, 0);
});

test("legacy weekly callers retain their original rendering and hour payload", async t => {
  const f = await fixture(t, weekly, { editable: true, modelValue: { Monday: [9] } });
  assert.ok(f.host.querySelector('.t-w'));assert.equal(f.host.querySelector('.u-time-week-modern'), null);
  const target = f.host.querySelector('.t-h[day="Monday"][hour="10"]');assert.ok(target);target.click();await Vue.nextTick();
  assert.deepEqual(plain(f.model().Monday), [9, 10]);assert.equal(f.state.modern, false);
});

test("a pointed midnight keeps the selected-date hour24 identity in the modern view", async t => {
  const f = await fixture(t, weekly, { modern: true, editable: false, modelValue: { Monday: [24] }, pointedTimeUtc: new Date(2026, 10, 2, 0).toISOString() });
  f.state.showAllHours = true;await Vue.nextTick();
  const midnight = f.host.querySelector('.u-time-week-modern__hours button[aria-current=true]');
  assert.ok(midnight);assert.match(midnight.textContent, /00:00–01:00/);assert.equal(midnight.getAttribute('aria-pressed'), 'true');
  assert.equal(f.state.isPointed("Monday", 9), false);
});

test("date range selection is temporary until Block or Make available is chosen", async t => {
  const original = ["2026-11-12"];
  const f = await fixture(t, dates, { modelValue: original, min: "2026-11-01" });
  await f.click('[data-date="2026-11-04"]');await f.click('[data-date="2026-11-06"]');
  assert.equal(f.events.some(event => event[0] === "model"), false);assert.deepEqual(plain(f.state.selected), ["2026-11-04", "2026-11-05", "2026-11-06"]);
  f.state.applyAvailability(false);assert.deepEqual(plain(f.model()), ["2026-11-04", "2026-11-05", "2026-11-06", "2026-11-12"]);assert.deepEqual(original, ["2026-11-12"]);
  f.props.modelValue = f.model();await Vue.nextTick();await f.click('[data-date="2026-11-05"]');f.state.applyAvailability(true);
  assert.deepEqual(plain(f.model()), ["2026-11-04", "2026-11-06", "2026-11-12"]);
});

test("customer selections rehydrate, follow external resets and reject blocked ranges", async t => {
  const f = await fixture(t, dates, { editable: false, modelValue: ["2026-11-12"], min: "2026-11-01", selection: ["2026-11-04", "2026-11-05"] });
  assert.equal(f.host.querySelectorAll('[aria-pressed=true]').length, 2);assert.equal(f.host.querySelector('.u-service-date-availability__selection'), null);
  f.props.selection = ["2026-11-10"];await Vue.nextTick();assert.equal(f.host.querySelector('[data-date="2026-11-10"]').getAttribute('aria-pressed'), 'true');
  await f.click('[data-date="2026-11-15"]');assert.equal(f.state.rangeError, true);assert.deepEqual(plain(f.state.selected), ["2026-11-10"]);
  assert.equal(f.host.querySelector('[data-date="2026-11-12"]').disabled, true);
  f.props.selection = [];await Vue.nextTick();assert.equal(f.host.querySelectorAll('[aria-pressed=true]').length, 0);
  f.props.selectionMode = "single";await Vue.nextTick();await f.click('[data-date="2026-11-04"]');await f.click('[data-date="2026-11-06"]');assert.deepEqual(plain(f.state.selected), ["2026-11-06"]);
  f.state.applyAvailability(false);assert.equal(f.events.some(event => event[0] === "model"), false);
});

test("hotel keyboard navigation can cross unloaded calendar months and select an exclusive departure", async t => {
  const f = await fixture(t, dates, {
    editable: false, checkoutExclusive: true, min: "2026-11-01",
    modelValue: ["2026-12-01"], allowedDates: key => key === "2026-11-30",
  });
  const last = f.host.querySelector('[data-date="2026-11-30"]');
  last.focus();
  last.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  await Vue.nextTick();
  await Vue.nextTick();
  const next = document.activeElement;
  assert.equal(next.dataset.date, "2026-12-01");
  assert.equal(next.getAttribute("aria-disabled"), "true");
  next.click();
  assert.deepEqual(f.events, []);
  await f.click('button[aria-label$="previous_month"]');
  await f.click('[data-date="2026-11-30"]');
  await f.click('button[aria-label$="next_month"]');
  const departure = f.host.querySelector('[data-date="2026-12-01"]');
  assert.equal(departure.getAttribute("aria-disabled"), null);
  assert.ok(!departure.className.includes("__day--blocked"));
  await f.click('[data-date="2026-12-01"]');
  assert.deepEqual(plain(f.events.at(-1)), ["selection", ["2026-11-30", "2026-12-01"]]);
});

test("calendar keyboard navigation and Persian month layout use the actual rendered dates", async t => {
  const f = await fixture(t, dates, { editable: false, min: "2026-11-01", allowedDates: key => key !== "2026-11-03" });
  const first = f.host.querySelector('[data-date="2026-11-01"]');first.focus();first.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));await Vue.nextTick();await Vue.nextTick();
  assert.equal(document.activeElement.dataset.date, "2026-11-02");
  assert.equal(f.host.querySelector('[data-date="2026-11-03"]').disabled, true);
  assert.match(f.host.querySelector('[data-date="2026-11-03"]').getAttribute('aria-label'), /availability\.blocked$/);
  assert.match(f.host.querySelector('[data-date="2026-11-02"]').getAttribute('aria-label'), /availability\.available$/);
  assert.match(f.host.querySelector('[role="group"]').getAttribute('aria-label'), /availability\.dates_title$/);
  f.language.full_locale = "fa-IR";f.language.dir = "rtl";f.language.calendar = calendars.Calendar.persian;await Vue.nextTick();
  assert.match(f.host.querySelector('.u-service-date-availability__heading').textContent, /آبان/);
  assert.equal(f.state.month.start, "2026-10-23");assert.equal(f.state.firstWeekday, 6);
  assert.match(f.host.querySelector('[data-date="2026-10-31"]').getAttribute('aria-label'), /availability\.blocked$/);
  const second = f.host.querySelector('[data-date="2026-11-02"]');second.focus();second.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));await Vue.nextTick();await Vue.nextTick();
  assert.equal(document.activeElement.dataset.date, "2026-11-01");
  const before = f.state.month.start;f.state.moveMonth(-1);assert.equal(f.state.month.start, before);f.state.moveMonth(1);assert.equal(f.state.month.start, "2026-11-22");
  f.props.disabled = true;await Vue.nextTick();const count = f.events.length;f.state.selectDate("2026-11-24");f.state.applyAvailability(false);assert.equal(f.events.length, count);
});
