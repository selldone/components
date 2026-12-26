import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { parse, compileScript, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import ts from "typescript";

const require = createRequire(import.meta.url);
const Vue = require("vue");
const { renderToString } = require("@vue/server-renderer");
const NOW = Date.parse("2026-11-02T08:30:00Z");
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [NOW])); }
  static now() { return NOW; }
}
function evaluate(source, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, Date: Clock, Intl, Set, ...globals,
    require: (name) => dependencies[name] || { default: {} },
  });
  return exports;
}
const helpers = evaluate(readFileSync(new URL("./service-appointment.ts", import.meta.url), "utf8"));
const zones = evaluate(readFileSync(new URL("../../../../core-js/utils/date/service-timezones.ts", import.meta.url), "utf8"));
const deviceTimezone = zones.canonicalServiceTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone) || "UTC";
const { getServiceTimezone, getServiceClock, getAppointmentDate, getAppointmentHours, isAppointmentPast, formatAppointmentRequest } = helpers;
const rental = evaluate(readFileSync(new URL("./service-rental.ts", import.meta.url), "utf8"), {
  "@selldone/core-js/helper/price/PriceHelper": { PriceHelper: { getBuyRateValue: () => null } },
});
const { ServiceTypes } = evaluate(readFileSync(new URL("../../../../core-js/enums/product/ServiceTypes.ts", import.meta.url), "utf8"));
const globalMessages = Object.fromEntries(["en", "fa"].map((language) => [language,
  evaluate(readFileSync(new URL(`../../../../translate/global/${language}.ts`, import.meta.url), "utf8")).default,
]));
function storefrontTranslation(language, key, values = {}) {
  const message = key.split(".").reduce((value, part) => value?.[part], { global: globalMessages[language] });
  assert.equal(typeof message, "string", `Missing ${language} storefront translation: ${key}`);
  return message.replace(/\{(\w+)\}/g, (_, field) => String(values[field] ?? `{${field}}`));
}
const plain = (value) => JSON.parse(JSON.stringify(value));
const pass = Vue.defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => Vue.h("div", { class: attrs.class }, [slots.activator?.({ props: {} }), slots.default?.()]);
  },
});
// Like `pass`, but shows the hint so a test can read it.
const select = Vue.defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => Vue.h("div", { class: attrs.class, "data-hint": attrs.hint, "data-label": attrs.label }, [slots.default?.()]);
  },
});
const button = Vue.defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => Vue.h("button", {
      disabled: attrs.disabled, "aria-label": attrs["aria-label"], "aria-pressed": attrs["aria-pressed"],
    }, slots.default?.());
  },
});
const week = Vue.defineComponent({
  props: ["modelValue", "restrictions"],
  setup: (props) => () => Vue.h("div", { "data-weekly": JSON.stringify(props.restrictions) }),
});
const calendarSource = parse(readFileSync(new URL("../../../ui/date/service-availability/UServiceDateAvailability.vue", import.meta.url), "utf8"));
assert.deepEqual(calendarSource.errors, []);
const calendarUtility = evaluate(readFileSync(new URL("../../../ui/date/service-availability/service-calendar.ts", import.meta.url), "utf8"));
const calendarComponent = evaluate(calendarSource.descriptor.script.content, { "./service-calendar": calendarUtility }).default;
const calendarTemplate = compileTemplate({ source: calendarSource.descriptor.template.content, filename: "UServiceDateAvailability.vue", id: "request-calendar" });
assert.deepEqual(calendarTemplate.errors, []);
calendarComponent.render = evaluate(calendarTemplate.code, { vue: Vue }).render;
const optionsSource = parse(readFileSync(new URL("./form/SProductServiceRentalOptions.vue", import.meta.url), "utf8"), { filename: "SProductServiceRentalOptions.vue" });
assert.deepEqual(optionsSource.errors, []);
const rentalOptions = evaluate(compileScript(optionsSource.descriptor, { id: "rental-options", inlineTemplate: true }).content, {
  vue: Vue, "vue-i18n": require("vue-i18n"), "../service-rental": rental,
}).default;
// The shopper's currency comes from the app's currency mixin.
const currencyMixin = { methods: { GetUserSelectedCurrency: () => ({ code: "USD" }) } };
const { descriptor, errors } = parse(readFileSync(new URL("./form/SProductServiceForm.vue", import.meta.url), "utf8"));
assert.deepEqual(errors, []);
const template = compileTemplate({ source: descriptor.template.content, filename: "SProductServiceForm.vue", id: "service-request" });
assert.deepEqual(template.errors, []);
for (const style of descriptor.styles)
  assert.deepEqual(compileStyle({ source: style.content, filename: fileURLToPath(new URL("./form/SProductServiceForm.vue", import.meta.url)), id: "service-request", preprocessLang: style.lang, scoped: style.scoped }).errors, []);

function componentFor({ requests = [], notices = [], timers } = {}) {
  const component = evaluate(descriptor.script.content, {
    "lodash-es": { isEqual: (left, right) => JSON.stringify(left) === JSON.stringify(right) },
    "../service-appointment": helpers,
    "../service-rental": rental,
    "./SProductServiceRentalOptions.vue": { default: rentalOptions },
    "@selldone/components-vue/mixin/currency/CurrencyMixin.ts": { default: currencyMixin },
    "@selldone/core-js/enums/product/ServiceTypes": { ServiceTypes },
    "@selldone/core-js/utils/date/service-timezones": zones,
    "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: {
      showSuccessAlert: (...args) => notices.push(args), showErrorAlert: (...args) => notices.push(args),
      showLaravelError: (...args) => notices.push(args),
    } },
    "../../../../ui/time/week-picker/UTimeWeekPicker.vue": { default: week },
    "../../../../ui/date/range-picker/UDateRangePicker.vue": { default: { render: () => Vue.h("div", { "data-legacy-range": true }) } },
    "../../../../ui/date/service-availability/UServiceDateAvailability.vue": { default: calendarComponent },
    "../../../../ui/date/service-availability/service-calendar": calendarUtility,
  }, {
    axios: {
      put: (url, payload) => new Promise((resolve) => requests.push({ url, payload, resolve })),
      get: (url, { params }) => new Promise((resolve, reject) => requests.push({ url, params, resolve, reject })),
    },
    window: { XAPI: {
      PUT_BASKET_ITEM_PREFERENCES: (shop, id) => `/fixture/${shop}/products/${id}/preferences`,
      GET_PRODUCT_SERVICE_CAPACITY: (shop, id) => `/fixture/${shop}/products/${id}/service-capacity`,
    } },
    setInterval: (callback, delay) => {
      const id = timers ? ++timers.next : 1;
      timers?.active.set(id, { callback, delay });
      return id;
    },
    clearInterval: (id) => timers?.active.delete(id),
  }).default;
  component.render = evaluate(template.code, { vue: Vue }).render;
  return component;
}
function fixture({ outputs = {}, preferences, basket = null, modern = false, cartView = false, basketItemId, shared } = {}) {
  const requests = shared?.requests ?? [];
  const notices = shared?.notices ?? [];
  const component = shared?.component ?? componentFor({ requests, notices });
  const state = {
    ...component.data(), modern, cartView, product: {
      id: 7, outputs: { type: "APPOINTMENT", timezone: "Asia/Dubai", days: { Monday: [24, 12, 13, 14], Tuesday: [24, 8] }, ...outputs },
    }, basket, basketItemId,
    getCurrentLanguage: () => ({ full_locale: "en-US", calendar: { first_day_of_week: 1 } }),
    getShop: () => ({ name: "fixture" }),
    GetUserSelectedCurrency: currencyMixin.methods.GetUserSelectedCurrency,
    $t: (key) => key,
    $emit: () => {},
    $nextTick: (fn) => Promise.resolve().then(fn),
    $refs: {},
    setBasketBill: () => {},
  };
  for (const [name, method] of Object.entries(component.methods)) state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed)) Object.defineProperty(state, name, { get: getter.bind(state) });
  if (preferences) state.basket = { id: 9, items: [{ id: 3, product_id: 7, preferences }] };
  component.created.call(state);
  return { state, component, requests, notices };
}

test("the selected room and the entire occupied stay use live counts, excluding departure", async () => {
  const { state, requests } = fixture({ outputs: { type: 'BOOKING', capacity: {
    rooms: [{ id: 'king', title: 'King', capacity: 2 }, { id: 'suite', title: 'Suite', capacity: 1 }],
  } } });
  state.liveCapacity = true;
  state.selectRoom('king');
  state.bookingMonth = { start: '2026-11-01', end: '2026-11-30' };
  const first = state.loadCapacity();
  state.selectRoom('suite');
  const second = state.loadCapacity();
  requests[1].resolve({ data: { remaining: { '2026-11-30': 1 } } });
  await second;
  requests[0].resolve({ data: { remaining: { '2026-11-30': 0 } } });
  await first;
  assert.equal(state.nightAvailable('2026-11-30'), true);
  const dates = ['2026-11-30', '2026-12-01', '2026-12-02'];
  const full = state.selectBookingDates(dates);
  assert.deepEqual(plain(requests[2].params), { room_type: 'suite', start: dates[0], end: dates[2], stay: 1 });
  requests[2].resolve({ data: { available: 0 } });
  await full;
  assert.equal(state.bookingError, 'stay_full');
  assert.deepEqual(plain(state.bookingSelection), [dates[0]]);
  assert.equal(state.capacityLimit, null);
  assert.deepEqual(plain(state.preferences.dates), []);
  const available = state.selectBookingDates(dates);
  requests[3].resolve({ data: { available: 1 } });
  await available;
  assert.deepEqual(plain(state.preferences), { dates: [dates[0], dates[2]], room_type: 'suite' });
  assert.equal(state.capacityLimit, 1);
});

test("replacing a saved room keeps the previous stay until the new range is validated", async () => {
  const saved = { dates: ['2026-11-12', '2026-11-14'], room_type: 'garden', unrelated: true };
  const basket = { id: 8, items: [{ id: 3, product_id: 7, count: 2, preferences: saved }] };
  const { state, requests } = fixture({ basket, basketItemId: 3, outputs: { type: 'BOOKING', capacity: {
    rooms: [{ id: 'garden', title: 'Garden', capacity: 2 }, { id: 'patio', title: 'Patio', capacity: 3 }],
  } } });
  state.liveCapacity = true;
  const unavailable = state.checkSavedStay();
  requests[0].reject(new Error('offline'));
  await unavailable;
  assert.equal(state.bookingError, 'stay_check_failed');
  assert.equal(state.capacityLimit, null);
  assert.deepEqual(plain(state.bookingSelection), saved.dates);
  const refreshed = state.checkSavedStay();
  requests[1].resolve({ data: { available: 1 } });
  await refreshed;
  assert.equal(state.capacityLimit, 1);
  assert.equal(state.capacityLimit < state.requestedCount, true);

  state.selectRoom('patio');
  assert.equal(requests.length, 2);
  assert.equal(state.bookingDraft, true);
  assert.equal(state.capacityLimit, null);
  assert.deepEqual(plain(state.preferences), saved);
  const failed = state.selectBookingDates(['2026-11-13', '2026-11-14']);
  requests[2].reject(new Error('offline'));
  await failed;
  assert.deepEqual(plain(state.bookingSelection), ['2026-11-13']);
  assert.deepEqual(plain(state.basket_item.preferences), saved);
  assert.equal(state.capacityLimit, null);

  const replacement = state.selectBookingDates(['2026-11-13', '2026-11-14', '2026-11-15']);
  requests[3].resolve({ data: { available: 3 } });
  await replacement;
  assert.deepEqual(plain(requests[4].payload.preferences), {
    dates: ['2026-11-13', '2026-11-15'], room_type: 'patio', unrelated: true,
  });
  requests[4].resolve({ data: { item: { id: 3, preferences: requests[4].payload.preferences } } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.capacityLimit, 3);
  state.selectRoom('garden');
  state.cancelBookingDates();
  assert.equal(state.room.id, 'patio');
  assert.equal(state.bookingDraft, false);
  assert.equal(requests[5].payload, undefined);
  assert.equal(requests[5].params.room_type, 'patio');
  requests[5].resolve({ data: { available: 3 } });
});

test("the cart editor keeps the saved stay during room/date changes, cancellation and pending saves", async () => {
  const saved = { room_type: 'garden', dates: ['2026-11-12', '2026-11-14'], extra: true };
  const { state, requests } = fixture({ cartView: true, preferences: saved, outputs: {
    type: 'BOOKING', capacity: { rooms: [
      { id: 'garden', title: 'Garden', capacity: 2 },
      { id: 'suite', title: 'Suite', capacity: 4, overrides: { '2026-11-19': 1 } },
    ] },
  } });
  state.toggleBookingEditor();
  state.selectRoom('suite');
  state.draftBookingDates(['2026-11-18', '2026-11-19', '2026-11-20']);
  assert.deepEqual(plain(state.savedDates), saved.dates);
  state.closeBookingEditor();
  assert.equal(state.room.id, 'garden');
  assert.equal(requests.length, 0);

  state.toggleBookingEditor();
  state.selectRoom('suite');
  state.draftBookingDates(['2026-11-18', '2026-11-19', '2026-11-20']);
  const apply = state.applyBookingEditor();
  assert.equal(state.savedRoom.title, 'Garden');
  assert.deepEqual(plain(requests[0].payload.preferences), { ...saved, room_type: 'suite', dates: ['2026-11-18', '2026-11-20'] });
  requests[0].resolve({ data: { item: { id: 3, preferences: requests[0].payload.preferences } } });
  await apply;
  assert.equal(state.bookingEditing, false);
  assert.equal(state.savedRoom.title, 'Suite');
  assert.equal(state.capacityLimit, 1);
  assert.equal(state.bookingDays, 2);

  state.toggleBookingEditor();
  state.draftBookingDates([]);
  state.bookingClearPending = true;
  state.closeBookingEditor();
  assert.deepEqual(plain(state.savedDates), ['2026-11-18', '2026-11-20']);
  assert.equal(requests.length, 1);
});

test("canceling a pending range check prevents a late apply and browsing appointment dates keeps the saved time", async () => {
  const { state, requests } = fixture({ cartView: true, preferences: { room_type: 'garden', dates: [] }, outputs: {
    type: 'BOOKING', capacity: { rooms: [{ id: 'garden', title: 'Garden', capacity: 2 }] },
  } });
  state.liveCapacity = true;
  state.toggleBookingEditor();
  state.draftBookingDates(['2026-11-18', '2026-11-19']);
  const apply = state.applyBookingEditor();
  state.closeBookingEditor();
  requests[0].resolve({ data: { available: 2 } });
  await apply;
  assert.deepEqual(plain(state.savedDates), []);
  assert.equal(requests.length, 1);

  const saved = { date: '2026-11-02', hour: 13, timezone:'Asia/Dubai' };
  const appointment = fixture({ cartView: true, preferences: { appointment: saved }, outputs: { capacity: { hourly: 2, overrides: { '2026-11-02:13': 1 } } } });
  appointment.state.selectAppointmentDate('2026-11-03');
  assert.deepEqual(plain(appointment.state.basket_item.preferences.appointment), saved);
  assert.equal(appointment.requests.length, 0);
  assert.equal(appointment.state.capacityLimit, 1);
  appointment.state.selectAppointmentHour(8);
  assert.deepEqual(plain(appointment.requests[0].payload.preferences.appointment), { date: '2026-11-03', hour: 8, customer_timezone: deviceTimezone });
  assert.equal(appointment.state.capacityLimit, 2);
});

test("a visit uses the selected minute, capacity and booking window", () => {
  const { state } = fixture({ outputs: { slot_minutes: 15, min_notice_minutes: 15, max_days_ahead: 0,
    capacity: { hourly: 1, overrides: { '2026-11-02:13:15': 0 } } } });
  assert.equal(state.appointmentHours[0], 12.75);
  assert.equal(state.isAppointmentDateAllowed("2026-11-03"), false);
  state.selectAppointmentHour(13.25);
  assert.equal(state.preferences.appointment, undefined);
  state.selectAppointmentHour(12.75);
  assert.deepEqual(plain(state.preferences.appointment), { date: '2026-11-02', hour: 12, minute: 45, customer_timezone: deviceTimezone });
  assert.match(state.appointmentRequestLabel, /12:45/);
  assert.equal(state.appointmentPast, false);
  assert.equal(state.capacityLimit, 1);
  assert.deepEqual(plain(helpers.appointmentSlots([9, 10, 14], 45)), [9, 9.75, 14]);
  assert.deepEqual(plain(helpers.appointmentSlots([24], 20)), [24, 24 + 1 / 3, 24 + 2 / 3]);
});

test("customer clocks cross days without changing provider keys, availability or the chosen instant", () => {
  const { state, requests } = fixture({ outputs: { slot_minutes: 15,
    capacity: { hourly: 2, overrides: { "2026-11-03:24:15": 1, "2026-11-03:24:30": 0 } } } });
  assert.equal(state.customerTimezone, deviceTimezone);
  assert.equal(state.serviceTimezoneFilter("Asia/Kolkata", "Asia/Calcutta"), true);
  assert.equal(state.serviceTimezoneFilter("America/New_York", "new york"), true);
  state.changeCustomerTimezone("America/New_York");
  state.selectAppointmentDate("2026-11-03");
  const slots = state.appointmentGroups.flatMap(group => group.slots);
  assert.equal(slots[1].time, "00:15");
  assert.equal(slots[1].customerTime, "15:15");
  assert.equal(slots[1].customerDay, "Nov 2");
  assert.equal(slots[2].full, true);
  state.selectAppointmentHour(24.25);
  const selected = { date: "2026-11-03", hour: 24, minute: 15 };
  assert.deepEqual(plain(state.getPreferences().appointment), { ...selected, customer_timezone: "America/New_York" });
  assert.match(state.customerRequestLabel, /Nov 2.*15:15.*15:30/);
  assert.match(state.appointmentRequestLabel, /Nov 3.*00:15/);
  assert.equal(state.capacityLimit, 1);
  state.changeCustomerTimezone("Asia/Calcutta");
  state.changeCustomerTimezone("Unknown/Place");
  assert.deepEqual(plain(state.getPreferences().appointment), { ...selected, customer_timezone: "Asia/Kolkata" });
  assert.equal(state.appointmentTimezone, "Asia/Dubai");
  assert.match(state.customerRequestLabel, /Nov 3.*01:45.*02:00/);
  assert.equal(state.capacityLimit, 1);
  assert.equal(requests.length, 0);
});

test("shop opt-out and legacy weekly requests leave appointment zone preferences untouched", () => {
  const { state } = fixture();
  state.getShop = () => ({ service_customer_timezone: false });
  state.changeCustomerTimezone("Europe/Berlin");
  assert.equal(state.customerTimezone, null);
  state.selectAppointmentHour(13);
  assert.deepEqual(plain(state.preferences.appointment), { date: "2026-11-02", hour: 13 });
  assert.equal(fixture({ outputs: { type: "DEMAND" } }).state.customerTimezone, null);
  assert.equal(fixture({ outputs: { timezone: null } }).state.customerTimezone, null);
});

test("changing a saved time zone only updates the current cart line's display preference", async () => {
  const appointment = { date: "2026-11-03", hour: 8, timezone: "Asia/Dubai", customer_timezone: "Europe/London" };
  const { state, requests } = fixture({ cartView: true, preferences: { appointment, note: true } });
  assert.equal(state.customerTimezone, "Europe/London");
  const saved = state.changeCustomerTimezone("Pacific/Honolulu");
  const preferences = { appointment: { ...appointment, customer_timezone: "Pacific/Honolulu" }, note: true };
  assert.equal(requests.length, 1);
  assert.equal(requests[0].payload.basket_item_id, 3);
  assert.deepEqual(plain(requests[0].payload.preferences), preferences);
  requests[0].resolve({ data: { item: { id: 3, preferences } } });
  await saved;
  assert.deepEqual(plain(state.basket_item.preferences), preferences);
  assert.match(state.customerRequestLabel, /Nov 2.*18:00/);
});

test("clock changes skip provider gaps and overlaps and disambiguate customer clock rollback", () => {
  for (const date of ["2027-03-28", "2027-10-31"]) {
    assert.equal(helpers.appointmentInstant({ date, hour: 2, minute: 30 }, "Europe/Berlin"), null);
  }
  const range = helpers.appointmentRange(Date.parse("2027-11-07T05:30:00Z"),
    Date.parse("2027-11-07T06:30:00Z"), "America/New_York", "en-US");
  assert.match(range, /01:30 GMT-4.*01:30 GMT-5/);
  const { state } = fixture({ outputs: { timezone: "UTC", days: { Sunday: [5, 6] } } });
  state.changeCustomerTimezone("America/New_York");
  state.selectAppointmentDate("2027-11-07");
  const slots = state.appointmentGroups.flatMap(group => group.slots);
  assert.deepEqual(plain(slots.map(slot => [slot.customerTime, slot.customerOffset])), [["01:00", "GMT-4"], ["01:00", "GMT-5"]]);
});

test("email reminders require explicit opt-in, a customer zone and an eligible future slot", async () => {
  const outputs = { capacity: { hourly: 2 } };
  const { state } = fixture({ outputs });
  assert.equal(state.canRequestReminder, false);
  state.selectAppointmentHour(13);
  assert.equal(state.canRequestReminder, false, "less than one hour away");
  state.selectAppointmentHour(14);
  assert.equal(state.canRequestReminder, true);
  assert.equal(state.preferences.appointment.email_reminder, undefined);
  state.changeReminder(true);
  state.changeCustomerTimezone("Asia/Kolkata");
  state.selectAppointmentHour(14);
  assert.equal(state.preferences.appointment.email_reminder, true);
  const { state: cart, requests } = fixture({ outputs, cartView: true, preferences: state.preferences });
  const save = cart.changeReminder(false);
  assert.equal(requests[0].payload.preferences.appointment.email_reminder, false);
  requests[0].resolve({ data: { item: { id: 3, preferences: requests[0].payload.preferences } } });
  await save;
  assert.equal(cart.preferences.appointment.email_reminder, false);
  state.selectAppointmentDate("2026-11-03");
  state.selectAppointmentHour(8);
  assert.equal(state.preferences.appointment.email_reminder, undefined);
  state.getShop = () => ({ service_customer_timezone: false });
  assert.equal(state.canRequestReminder, false);
  assert.equal(fixture({ preferences: state.preferences }).state.canRequestReminder, false);
});

test("the day strip opens on a working day without choosing a time, and paging never shows stale slots", () => {
  const { state, requests } = fixture({ modern: true, outputs: {
    days: { Tuesday: [9], Wednesday: [13], Saturday: [8] }, disabled: ["2026-11-03"],
    max_days_ahead: 8, slot_minutes: 15, capacity: { hourly: 1, overrides: { "2026-11-04:13:15": 0 } },
  } });
  assert.equal(state.appointmentDate, "2026-11-04");
  assert.equal(state.preferences.appointment, undefined);
  assert.deepEqual(plain(state.appointmentDays.filter(day => day.enabled).map(day => day.date)), ["2026-11-04", "2026-11-07"]);
  state.changeCustomerTimezone("Asia/Dubai");
  const group = state.appointmentGroups[0];
  assert.equal(group.slots[1].full, true);
  assert.equal(group.slots[2].time, "13:30");
  state.selectAppointmentHour(13.75);
  assert.equal(state.appointmentEnd, "14:00");
  state.shiftDays(1);
  assert.equal(state.canShiftForward, false);
  assert.equal(state.appointmentDate, "2026-11-10");
  assert.deepEqual(plain(state.capacityWindow), { start: "2026-11-10", end: "2026-11-10" });
  assert.equal(state.appointmentGroups[0].slots[0].time, "09:00");
  assert.equal(state.capacityLimit, 1);
  state.shiftDays(-1);
  assert.equal(state.isAppointmentHourSelected(13.75), true);
  assert.equal(requests.length, 0);
});

test("product and drawer keep the persisted time until a different slot is chosen on the matching variant", async () => {
  const first = { id: 8, product_id: 7, variant_id: 1, preferences: {} };
  const second = { id: 9, product_id: 7, variant_id: 2, preferences: { appointment: { date: "2026-11-02", hour: 13 } } };
  const { state, component, requests } = fixture({ basket: { id: 10, items: [first, second] }, modern: true });
  assert.equal(state.basket_item, undefined);
  state.variantId = 2;
  state.refreshPreferences();
  state.selectAppointmentDate("2026-11-03");
  assert.equal(requests.length, 0);
  assert.equal(state.preferences.appointment.hour, 13);
  state.selectAppointmentHour(8);
  assert.equal(requests[0].payload.basket_item_id, 9);
  assert.equal(requests[0].payload.variant_id, 2);
  requests[0].resolve({ data: { item: { ...second, preferences: requests[0].payload.preferences } } });
  await new Promise(setImmediate);
  assert.equal(state.busy, false);
  assert.equal(first.preferences.appointment, undefined);
  const previous = second.preferences;
  second.preferences = { appointment: { date: "2026-11-02", hour: 14 } };
  component.watch["basket_item.preferences"].handler.call(state, second.preferences, previous);
  assert.equal(state.selectedSlot, 14);
  assert.equal(state.appointmentDate, "2026-11-02");
});

test("appointment capacity respects zero, midnight, basket quantity and lookup failures", async () => {
  const { state, requests } = fixture({ outputs: { capacity: { hourly: 2, overrides: { '2026-11-03:24': 0 } } } });
  state.selectAppointmentDate('2026-11-03');
  assert.equal(state.hourRemaining(24), 0);
  state.selectAppointmentHour(24);
  assert.equal(state.preferences.appointment, undefined);
  state.liveCapacity = true;
  const lookup = state.loadCapacity();
  requests[0].reject(new Error('offline'));
  await lookup;
  assert.equal(state.capacityError, true);
  state.selectAppointmentHour(8);
  assert.equal(state.preferences.appointment, undefined);
  state.basket = { id: 2, items: [{ id: 6, product_id: 7, count: 2 }] };
  const retry = state.loadCapacity();
  requests[1].resolve({ data: { remaining: { '2026-11-03:08': 1 } } });
  await retry;
  assert.equal(state.capacityError, false);
  state.selectAppointmentHour(8);
  assert.equal(state.preferences.appointment, undefined);
  state.preferences.appointment = { date: '2026-11-03', hour: 8 };
  assert.equal(state.capacityLimit, 1);
  state.appointmentDate = '2026-11-04';
  assert.equal(state.capacityLimit, null);
});

test("timezone clock, weekday selection and midnight preserve the native service contract", () => {
  const outputs = { timezone: "Asia/Dubai", days: { Monday: [24, 12, 13, 14, 14, 0, 25, "15"], Tuesday: [24, 8] } };
  assert.equal(getServiceTimezone({}), null);
  assert.equal(getServiceTimezone({ timezone: "unknown/zone" }), null);
  assert.equal(getServiceTimezone({ timezone: "+04:00" }), null);
  assert.deepEqual(plain(getServiceClock("Asia/Dubai", NOW)), { date: "2026-11-02", hour: 12 });
  assert.deepEqual(plain(getAppointmentHours(outputs, "2026-11-02", NOW)), [13, 14]);
  assert.deepEqual(plain(getAppointmentHours(outputs, "2026-11-03", NOW)), [24, 8]);
  assert.deepEqual(plain(getAppointmentHours({ ...outputs, disabled: ["2026-11-03T00:00:00Z"] }, "2026-11-03", NOW)), []);
  assert.deepEqual(plain(getAppointmentHours(outputs, "2026-11-01", NOW)), []);
  assert.deepEqual(plain(getAppointmentHours(outputs, "2026-11-31", NOW)), []);
  assert.equal(getAppointmentDate("2026-11-31"), null);
  assert.equal(formatAppointmentRequest({ date: "2026-11-03", hour: 24 }, "en-US"), "Nov 3, 2026, 00:00");
  assert.equal(formatAppointmentRequest({ date: "2026-11-03", hour: 0 }, "en-US"), null);
  // 12:30 in Dubai: hour 24 is the midnight that opened the day, and an unfinished choice is never "past".
  for (const [date, hour, past] of [["2026-11-01", 23, true], ["2026-11-02", 24, true], ["2026-11-02", 12, true], ["2026-11-02", 13, false], ["2026-11-03", 24, false], ["2026-11-01", null, false]])
    assert.equal(isAppointmentPast({ date, hour }, "Asia/Dubai", NOW), past, `${date} ${hour}`);
  assert.equal(isAppointmentPast(null, "Asia/Dubai", NOW), false);
  const dst = { timezone: "Europe/Berlin", days: { Sunday: [1, 2, 3] } };
  assert.deepEqual(plain(getAppointmentHours(dst, "2027-03-28", NOW)), [1, 3]);
  const spring = { ...dst, days: { Sunday: [24, 1, 2, 3] } };
  assert.deepEqual(plain(getAppointmentHours({ ...spring, slot_minutes: 45 }, "2027-03-28", NOW)), [24, 24.75, 3]);
  assert.ok(getAppointmentHours({ ...spring, slot_minutes: 30 }, "2027-03-28", NOW).includes(1.5));
  assert.deepEqual(plain(getAppointmentHours(dst, "2027-10-31", NOW)), [1, 3]);
});

test("a new dated request preserves legacy weekdays and stays local before adding to cart", () => {
  const { state, requests } = fixture();
  state.preferences.days = { Monday: [13, 14] };
  assert.equal(state.appointmentDate, "2026-11-02");
  state.selectAppointmentHour(12);
  assert.equal(state.preferences.appointment, undefined);
  state.busy = true;
  state.selectAppointmentHour(13);
  assert.equal(state.preferences.appointment, undefined);
  state.busy = false;
  state.selectAppointmentHour(13);
  assert.deepEqual(plain(state.preferences.appointment), { date: "2026-11-02", hour: 13, customer_timezone: deviceTimezone });
  assert.deepEqual(plain(state.preferences.days), { Monday: [13, 14] });
  state.selectAppointmentDate(new Clock("2026-11-03T12:00:00"));
  assert.equal(state.preferences.appointment, null);
  state.selectAppointmentHour(24);
  assert.deepEqual(plain(state.getPreferences().appointment), { date: "2026-11-03", hour: 24, customer_timezone: deviceTimezone });
  state.clearAppointmentRequest();
  assert.equal(state.preferences.appointment, null);
  assert.equal(requests.length, 0);
});

test("legacy services retain weekly selection and unrelated subscription/booking preferences", () => {
  const legacy = fixture({ outputs: { timezone: undefined } }).state;
  assert.equal(legacy.appointmentTimezone, null);
  assert.equal(legacy.appointmentDate, null);
  legacy.selectAppointmentHour(13);
  assert.equal(legacy.preferences.appointment, undefined);
  const booking = fixture({ outputs: { type: "BOOKING" } }).state;
  assert.equal(booking.appointmentTimezone, null);
  assert.deepEqual(plain(booking.preferences.dates), []);
  booking.product.outputs.timezone = undefined;
  booking.appointmentNow = Date.parse("2026-11-02T23:30:00Z");
  assert.equal(booking.appointmentToday, "2026-11-02", "Legacy booking uses the backend UTC date fallback");
  booking.product.outputs.timezone = "Asia/Dubai";
  assert.equal(booking.appointmentToday, "2026-11-03");
  legacy.appointmentNow = booking.appointmentNow;
  assert.equal(legacy.appointmentToday, null, "Legacy reserve remains a weekly form without an implied timezone");
  const subscription = fixture({ outputs: { type: "SUBSCRIPTION", subscription: 30 }, modern: true }).state;
  assert.equal(subscription.show, true);
  assert.equal(fixture({ outputs: { type: "SUBSCRIPTION", subscription: 30 } }).state.show, false);
});

test("legacy booking keeps the selected civil day and rejects blocked spans before saving", () => {
  const originalTimezone = process.env.TZ;
  process.env.TZ = "Asia/Dubai";
  try {
    const { state, requests } = fixture({ outputs: { type: "BOOKING", disabled: ["2026-11-04T00:00:00Z"] } });
    const pickerValue = (day) => new Clock(`${day}T00:00:00`).toISOString();
    assert.equal(pickerValue("2026-11-03").slice(0, 10), "2026-11-02");
    assert.equal(state.isAllowed(new Clock("2026-11-04T00:00:00")), false);
    state.selectLegacyBookingDate(0, pickerValue("2026-11-03"));
    assert.deepEqual(plain(state.getPreferences().dates), ["2026-11-03"]);
    assert.equal(state.legacyBookingValue(0).getDate(), 3);
    state.selectLegacyBookingDate(1, pickerValue("2026-11-05"));
    assert.equal(state.bookingError, "blocked_range");
    assert.deepEqual(plain(state.getPreferences().dates), ["2026-11-03"]);
    state.selectLegacyBookingDate(1, pickerValue("2026-11-03"));
    assert.equal(state.bookingError, "invalid_booking_dates");
    state.selectLegacyBookingDate(0, pickerValue("2026-11-05"));
    state.selectLegacyBookingDate(1, pickerValue("2026-11-06"));
    assert.equal(state.bookingError, "");
    assert.deepEqual(plain(state.getPreferences().dates), ["2026-11-05", "2026-11-06"]);
    assert.equal(requests.length, 0);
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});

test("the cart writes civil-date endpoints with native preferences and updates a changed rental total", async () => {
  const { state, requests, notices } = fixture({
    outputs: { type: "RENTAL" },
    preferences: { dates: ["2026-11-03T00:00:00Z", "2026-11-04"], extra: true },
  });
  const bills = [];
  state.setBasketBill = (_, bill) => bills.push(bill);
  state.selectLegacyBookingDate(1, new Clock("2026-11-06T00:00:00").toISOString());
  assert.equal(requests.length, 1);
  assert.deepEqual(plain(requests[0].payload.preferences), { dates: ["2026-11-03", "2026-11-06"], extra: true });
  requests[0].resolve({ data: { item: { id: 3 }, price_multiplier: 3, bill: { total: 240 } } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(bills, [{ total: 240 }]);
  assert.equal(notices.length, 1);
});

test("the native booking calendar saves complete ranges and clears explicitly, with a retryable draft on failure", async () => {
  const saved = { dates: ["2026-11-03", "2026-11-04"], extra: true };
  const { state, requests, notices } = fixture({ outputs: { type: "BOOKING" }, preferences: saved, modern: true });
  state.selectBookingDates(["2026-11-05"]);
  assert.deepEqual(plain(state.getPreferences()), saved);
  assert.deepEqual(plain(state.basket_item.preferences), saved);
  assert.equal(requests.length, 0);

  state.selectBookingDates(["2026-11-05", "2026-11-06", "2026-11-07"]);
  assert.equal(state.busy, true);
  assert.deepEqual(plain(requests[0].payload.preferences), { dates: ["2026-11-05", "2026-11-07"], extra: true });
  assert.deepEqual(plain(state.basket_item.preferences), saved);
  requests[0].resolve({ data: { error: true, error_msg: "Date no longer available" } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.busy, false);
  assert.equal(state.saveError, true);
  assert.deepEqual(plain(state.basket_item.preferences), saved);
  assert.deepEqual(plain(state.getPreferences().dates), ["2026-11-05", "2026-11-07"]);

  const retry = state.saveBasketItemPreferences();
  assert.deepEqual(plain(requests[1].payload.preferences), plain(requests[0].payload.preferences));
  requests[1].resolve({ data: { item: { id: 3, preferences: requests[1].payload.preferences } } });
  await retry;
  assert.equal(state.saveError, false);
  assert.deepEqual(plain(state.basket_item.preferences.dates), ["2026-11-05", "2026-11-07"]);

  state.clearBookingDates();
  assert.deepEqual(plain(requests[2].payload.preferences), { dates: [], extra: true });
  assert.deepEqual(plain(state.basket_item.preferences.dates), ["2026-11-05", "2026-11-07"]);
  requests[2].resolve({ data: { item: { id: 3, preferences: requests[2].payload.preferences } } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(plain(state.basket_item.preferences.dates), []);
  assert.deepEqual(plain(state.bookingSelection), []);
  assert.equal(notices.length, 3);
});

test("simultaneous basket lines save independently and a replaced line ignores its stale completion", async () => {
  const requests = [];
  const notices = [];
  const component = componentFor({ requests, notices });
  const shared = { requests, notices, component };
  const booking = { type: "BOOKING" };
  const itemOne = { id: 3, product_id: 7, preferences: { dates: [] } };
  const itemTwo = { id: 4, product_id: 7, preferences: { dates: [] } };
  const basket = { id: 9, items: [itemOne, itemTwo] };
  const first = fixture({ outputs: booking, basket, basketItemId: 3, modern: true, shared }).state;
  const second = fixture({ outputs: booking, basket, basketItemId: 4, modern: true, shared }).state;
  first.selectBookingDates(["2026-11-04", "2026-11-05"]);
  second.selectBookingDates(["2026-11-06", "2026-11-07"]);
  assert.deepEqual(requests.map(({ payload }) => payload.basket_item_id), [3, 4]);
  assert.equal(first.busy, true);
  assert.equal(second.busy, true);

  first.basketItemId = 4;
  component.watch.preferenceScope.call(first);
  requests[0].resolve({ data: { item: { id: 3, preferences: requests[0].payload.preferences } } });
  requests[1].resolve({ data: { item: { id: 4, preferences: requests[1].payload.preferences } } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(itemOne.preferences.dates, []);
  assert.deepEqual(plain(itemTwo.preferences.dates), ["2026-11-06", "2026-11-07"]);
  assert.equal(first.busy, false);
  assert.equal(second.busy, false);
  assert.equal(notices.length, 1);
});

test("timezone changes refresh the mounted preview date and clock without losing saved cart requests", async () => {
  const node = (tag, text = "") => ({ tag, text, children: [], parent: null, props: {} });
  const renderer = Vue.createRenderer({
    createElement: node, createText: (text) => node("#text", text), createComment: (text) => node("#comment", text),
    insert(child, parent, anchor) { if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1); child.parent = parent; const index = anchor ? parent.children.indexOf(anchor) : -1; parent.children.splice(index < 0 ? parent.children.length : index, 0, child); },
    remove(child) { child.parent?.children.splice(child.parent.children.indexOf(child), 1); child.parent = null; },
    setText: (element, text) => { element.text = text; }, setElementText: (element, text) => { element.text = text; element.children = []; },
    patchProp: (element, key, previous, value) => { element.props[key] = value; },
    parentNode: (element) => element.parent, nextSibling: (element) => element.parent?.children[element.parent.children.indexOf(element) + 1],
  });
  const requests = [];
  const timers = { next: 0, active: new Map() };
  const capacityLimits = [];
  const product = Vue.reactive({ id: 7, outputs: { type: "APPOINTMENT", days: { Monday: [13, 14], Sunday: [23] } } });
  const app = renderer.createApp(componentFor({ requests, timers }), {
    product, basket: null, modern: true, onCapacityLimit: limit => capacityLimits.push(limit),
  });
  Object.assign(app.config.globalProperties, {
    $t: (key) => key,
    getCurrentLanguage: () => ({ full_locale: "en-US", dir: "ltr", calendar: { first_day_of_week: 1, calendar: "gregory" } }),
  });
  for (const name of ["v-menu", "v-select", "v-autocomplete", "v-card", "v-tooltip", "v-icon", "v-list-item", "u-loading-progress", "u-price", "flag"]) app.component(name, pass);
  app.component("v-btn", button);
  const warnings = [];
  const errors = [];
  app.config.warnHandler = (warning) => warnings.push(warning);
  app.config.errorHandler = (error) => errors.push(error);
  const state = app.mount(node("root"));
  try {
    assert.equal(state.appointmentDate, null);
    assert.equal(timers.active.size, 0);
    product.outputs.timezone = "Asia/Dubai";
    product.outputs.capacity = { approval: "manual", hourly: 2 };
    await Vue.nextTick();
    assert.equal(state.appointmentDate, "2026-11-02");
    assert.deepEqual(plain(state.appointmentHours), [13, 14]);
    assert.equal(timers.active.size, 1);
    assert.equal([...timers.active.values()][0].delay, 60000);
    state.selectAppointmentHour(13);
    assert.equal(state.isAppointmentHourSelected(13), true);
    await Vue.nextTick();
    assert.deepEqual(capacityLimits, [null, 2]);
    state.appointmentCalendar = true;
    product.outputs.timezone = "Pacific/Honolulu";
    await Vue.nextTick();
    assert.equal(state.appointmentDate, "2026-11-01");
    assert.equal(state.appointmentCalendar, false);
    assert.equal(state.preferences.appointment, null);
    assert.deepEqual(capacityLimits, [null, 2, null]);
    assert.deepEqual(plain(state.appointmentHours), [23]);
    assert.equal(timers.active.size, 1);
    product.outputs.timezone = null;
    await Vue.nextTick();
    assert.equal(state.appointmentDate, null);
    assert.equal(timers.active.size, 0);
    assert.equal(requests.length, 0);
    assert.deepEqual(warnings, []);
    assert.deepEqual(errors, []);
  } finally { app.unmount(); }
  assert.equal(timers.active.size, 0);

  const saved = { date: "2026-11-02", hour: 13, timezone: "Asia/Dubai" };
  const cart = fixture({ preferences: { appointment: saved } });
  cart.state.product.outputs.timezone = "Pacific/Honolulu";
  cart.component.watch.appointmentTimezone.call(cart.state);
  assert.deepEqual(plain(cart.state.preferences.appointment), saved);
  assert.equal(cart.state.appointmentRequestTimezone, "Asia/Dubai");
  assert.equal(cart.state.isAppointmentHourSelected(13), false);
  assert.equal(cart.requests.length, 0);
});

test("existing cart requests send the additive nullable preference without confirming a service", async () => {
  const prefs = { appointment: { date: "2026-11-03", hour: 8, timezone: "Europe/London" }, days: { Tuesday: [8] } };
  const { state, requests, notices } = fixture({ preferences: prefs });
  assert.equal(state.appointmentRequestTimezone, "Europe/London");
  state.clearAppointmentRequest();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].payload.preferences.appointment, null);
  assert.deepEqual(plain(requests[0].payload.preferences.days), { Tuesday: [8] });
  assert.equal("reserved_at" in requests[0].payload, false);
  requests[0].resolve({ data: { item: { id: 3 }, price_multiplier: false } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.busy, false);
  assert.equal(notices.length, 1);
  assert.match(notices[0][1], /success/);
});

test("the order page escapes service messages and labels their item in both languages and fallback", async () => {
  const filename = "SShopServiceTasks.vue";
  const { descriptor, errors } = parse(readFileSync(new URL("./SShopServiceTasks.vue", import.meta.url), "utf8"));
  assert.deepEqual(errors, []);
  const template = compileTemplate({ source: descriptor.template.content, filename, id: "service-tasks" });
  assert.deepEqual(template.errors, []);
  const component = evaluate(descriptor.script.content, {
    "@selldone/core-js": { Basket: { Status: { Payed: { code: "Payed" } }, ServiceOrderStates: { ToCustomer: { code: "ToCustomer" } } } },
  }).default;
  component.components = { SOrderCard: pass, ServiceBillingItem: pass };
  component.render = evaluate(template.code, { vue: Vue }).render;
  const { createI18n } = require("vue-i18n");
  const messages = Object.fromEntries(["en", "fa"].map((locale) => [locale, {
    global: globalMessages[locale],
    order_page: evaluate(readFileSync(new URL(`../../../../translate/shop/${locale}.ts`, import.meta.url), "utf8")).default.order_page,
  }]));
  for (const locale of ["en", "fa", "de"]) {
    const app = Vue.createSSRApp(component, {
      basket: { status: "Reserved", service_messages: [{ item_id: 7, sent_at: "2027-01-01T10:00:00Z", text: "<b>Room 2</b>" }] },
      items: [{ id: 7, product: { title: "Consultation" } }],
    });
    app.use(createI18n({ legacy: false, messages, locale, fallbackLocale: "en", missingWarn: false, fallbackWarn: false }));
    const html = await renderToString(app);
    const language = locale === "fa" ? "fa" : "en";
    assert.ok(html.includes(storefrontTranslation(language, "global.commons.messages")));
    assert.ok(html.includes(storefrontTranslation(language, "global.commons.vendor") + " · Consultation"));
    assert.match(html, /&lt;b&gt;Room 2&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>Room 2<\/b>/);
  }
});

test("actual customer template renders compact dated choices, Persian labels and the legacy grid", async () => {
  const messages = Object.fromEntries(["en", "fa"].map(language => [language, {
    global: globalMessages[language],
    order_page: evaluate(readFileSync(new URL(`../../../../translate/shop/${language}.ts`, import.meta.url), "utf8")).default.order_page,
  }]));
  async function render(outputs, locale = "en-US", modern = true, cart = null, shop = null) {
    const component = componentFor();
    const app = Vue.createSSRApp(component, { product: { id: 7, outputs }, basket: cart, modern, cartView: !!cart });
    // These are genuine Core/app-global boundaries; no optional helper is supplied.
    app.config.globalProperties.getCurrentLanguage = () => ({ full_locale: locale, dir: locale === "fa-IR" ? "rtl" : "ltr", calendar: { first_day_of_week: 1, calendar: locale === "fa-IR" ? "persian" : "gregory" } });
    if (shop) app.config.globalProperties.getShop = () => shop;
    const language = locale.split("-")[0];
    // Script-setup children read the catalogs through vue-i18n; the form reads `$t`.
    const { createI18n } = require("vue-i18n");
    app.use(createI18n({legacy: false, locale: language, fallbackLocale: "en", missingWarn: false, fallbackWarn: false, messages }));
    if (!cart && !shop) app.config.globalProperties.$t = (key, values) => storefrontTranslation(language, key, values);
    for (const name of ["v-menu", "v-card", "v-tooltip", "v-icon", "v-list-item", "u-loading-progress", "u-price", "flag"]) app.component(name, pass);
    app.component("v-select", select);
    app.component("v-autocomplete", select);
    app.component("v-btn", button);
    const warnings = [];
    app.config.warnHandler = (warning) => warnings.push(warning);
    const html = await renderToString(app);
    assert.deepEqual(warnings, []);
    return html;
  }
  const outputs = { type: "APPOINTMENT", timezone: "Asia/Dubai", days: { Monday: [13, 14] } };
  for (const locale of ["en-US", "fa-IR", "de-DE"]) {
    const rendered = await render(outputs, locale, true, null, {});
    const labels = messages[locale === "fa-IR" ? "fa" : "en"].order_page.service;
    assert.ok(rendered.includes(`data-label="${labels.your_timezone}"`));
    assert.ok(rendered.includes(labels.provider_time));
    const saved = { id: 1, items: [{ id: 2, product_id: 7, preferences: { appointment: {
      date: "2026-11-03", hour: 14, timezone: "Asia/Dubai", customer_timezone: "Asia/Kolkata", email_reminder: true,
    } } }] };
    const reminder = await render({ ...outputs, capacity: { hourly: 1 } }, locale, true, saved, {});
    assert.ok(reminder.includes(labels.appointment_reminder));
    assert.match(reminder, /type="checkbox" checked/);
    assert.doesNotMatch(rendered, /order_page\./);
  }
  assert.doesNotMatch(await render(outputs, "en-US", true, null, { service_customer_timezone: false }), /Your time zone/);
  const html = await render(outputs);
  assert.match(html, /13:00/);
  const quarter = await render({ ...outputs, slot_minutes: 15 });
  assert.match(quarter, /13:15/);
  assert.match(quarter, /14:45/);
  const longer = await render({ ...outputs, slot_minutes: 45 });
  assert.match(longer, /13:45/);
  assert.doesNotMatch(longer, /14:00/);
  assert.match(html, /14:00/);
  assert.match(html, /The merchant confirms your appointment/);
  assert.doesNotMatch(html, /data-weekly/);
  assert.match(await render({ ...outputs, timezone: undefined }), /data-weekly/);
  const line = (hour) => ({ id: 1, items: [{ id: 2, product_id: 7, count: 1, preferences: { appointment: { date: "2026-11-02", hour, timezone: "Asia/Dubai" } } }] });
  assert.match(await render(outputs, "en-US", true, line(9)), /Nov 2, 2026, 09:00 · Asia\/Dubai.*Not Available/s, "A passed time is marked in the cart");
  assert.doesNotMatch(await render(outputs, "en-US", true, line(13)), /Not Available/);
  const inCart = line(13);
  inCart.items[0].preferences.appointment.customer_timezone = "America/New_York";
  assert.match(await render(outputs, "en-US", true, inCart, {}), /04:00.*America\/New_York.*Provider time.*13:00.*Asia\/Dubai/s);
  const persian = await render(outputs, "fa-IR");
  assert.match(persian, /۱۴۰۵/);
  assert.match(persian, /تأیید نوبت با فروشنده است/);
  assert.match(persian, /data-date="2026-10-23"/);
  const tasks = await render({ type: "CUSTOM", tasks: [null, { title: "Keep me" }] });
  assert.match(tasks, /Keep me/);
  const booking = await render({ type: "BOOKING" });
  assert.match(booking, /<details[^>]*>\s*<summary[^>]*>.*Check-in.*Check-out.*<\/summary>.*data-date=.*<\/details>/s);
  assert.equal(booking.split(globalMessages.en.placeholders.select_date).length - 1, 2);
  assert.match(booking, /data-date=/);
  assert.doesNotMatch(booking, /data-legacy-range/);
  assert.match(await render({ type: "BOOKING" }, "en-US", false), /data-legacy-range/);
  const rental = { type: 'RENTAL', capacity: { rooms: [{ id: 'bike', title: 'Bike', capacity: 2 }] } };
  assert.match(await render(rental), /Choose pickup and return dates/);
  assert.match(await render(rental, 'fa-IR'), /تاریخ‌های تحویل و بازگرداندن/);
  // Dates stay closed until a type is chosen: several types ask for one, a single type is chosen for the customer.
  const twoTypes = { ...rental, capacity: { rooms: [...rental.capacity.rooms, { id: 'kayak', title: 'Kayak', capacity: 1 }] } };
  assert.match(await render(twoTypes), /data-hint="Choose a type to see which dates are free\."/);
  assert.match(await render(twoTypes, 'fa-IR'), /data-hint="برای دیدن تاریخ‌های آزاد، اول نوع را انتخاب کنید\."/);
  assert.doesNotMatch(await render(rental), /data-hint=/);
  const basket = { id: 8, items: [{ id: 3, product_id: 7, preferences: {
    room_type: 'garden', dates: ['2026-11-03', '2026-11-05'], appointment: { date: '2026-11-02', hour: 13, timezone: 'Asia/Dubai' },
  } }] };
  const bookingConfig = { type: 'BOOKING', capacity: { rooms: [{id:'garden',title:'Garden',capacity:2}] } };
  const compact = await render(bookingConfig, 'en-US', false, basket);
  assert.match(compact, /Edit stay/);
  assert.match(compact, /Check-in.*<time datetime="2026-11-03">Nov 3<\/time>.*Check-out.*<time datetime="2026-11-05">Nov 5<\/time>/s);
  const savedRental = await render({ ...rental, timezone: "Asia/Dubai", checkin: { HH: 9, mm: 30 }, checkout: { HH: 17, mm: 0 } }, "en-US", true, basket);
  assert.match(savedRental, /Pick-up.*09:30.*Return.*17:00.*2 days.*Asia\/Dubai/s);
  assert.match(compact, /Garden/);
  assert.match(compact, /2 nights/);
  assert.doesNotMatch(compact, /data-date=|data-legacy-range/);
  assert.match(await render(bookingConfig, 'fa-IR', true, basket), /شب/);
  assert.match(await render(rental, 'en-US', true, basket), /Edit rental/);
  assert.match(await render(outputs, 'en-US', false, basket), /Change date/);
  assert.match(await render({type:'CUSTOM',tasks:[{title:'Audit'}]}, 'en-US', false, basket), /Included work/);
  assert.match(await render({type:'DEMAND',tasks:[{title:'Audit'}]}, 'en-US', false, basket), /Preferred weekly times/);
  assert.match(await render({type:'SUBSCRIPTION',subscription:30}, 'en-US', false, basket), /Access period/);
  assert.match(await render({type:'CHARGE',charge:5}, 'en-US', false, basket), /Starting balance/);
});

test("the cart calendar marks occupied nights between the two persisted endpoints", async () => {
  const app = Vue.createSSRApp(calendarComponent, { selection:['2026-11-03','2026-11-06'], highlightRange:true, editable:false });
  app.config.globalProperties.getCurrentLanguage = () => ({ full_locale:'en-US', dir:'ltr', calendar:{first_day_of_week:0,calendar:'gregory'} });
  app.config.globalProperties.$t = key => storefrontTranslation('en',key);
  for(const name of ['v-tooltip','v-icon']) app.component(name,pass);
  const html = await renderToString(app);
  assert.match(html, /data-date="2026-11-04"[^>]+aria-pressed="true"[^>]+data-range-edge="false"/);
  assert.match(html, /data-date="2026-11-06"[^>]+aria-pressed="true"[^>]+data-range-edge="true"/);
  assert.match(html, /data-date="2026-11-07"[^>]+aria-pressed="false"/);
});

test("readonly order request uses the stored timezone and never replaces merchant confirmation", () => {
  const { descriptor: billing } = parse(readFileSync(new URL("../../order/billing/ServiceBillingItem.vue", import.meta.url), "utf8"));
  const component = evaluate(billing.script.content, {
    "../../product/service/service-appointment": helpers,
    "lodash-es": { throttle: (fn) => fn },
    "@selldone/core-js": { Basket: {} },
    "@selldone/core-js/enums/product/ServiceTypes": { ServiceTypes },
  }).default;
  const state = {
    has_reserve: true, outputs: { timezone: "Asia/Dubai" },
    preferences: { appointment: { date: "2026-11-03", hour: 24, timezone: "Europe/London" } },
    getCurrentLanguage: () => ({ full_locale: "en-US" }), reserved_at: "2026-11-03T09:00:00Z",
  };
  Object.defineProperty(state, "requestedAppointmentTimezone", { get: component.computed.requestedAppointmentTimezone.bind(state) });
  assert.equal(state.requestedAppointmentTimezone, "Europe/London");
  assert.equal(component.computed.requestedAppointmentLabel.call(state), "Nov 3, 2026, 00:00");
  assert.equal(state.reserved_at, "2026-11-03T09:00:00Z");
  state.preferences.appointment = null;
  assert.equal(component.computed.requestedAppointmentLabel.call(state), null);
});

test("linked dates keep cart edits local and allow a single date for hourly rentals", async () => {
  const start = "2026-11-03", end = "2026-11-05";
  const { state, requests } = fixture({
    outputs: { type: "BOOKING" }, preferences: { dates: [start, end] }, modern: true, cartView: true,
  });
  assert.deepEqual(plain(state.bookingEndpoints), [start, end]);
  state.toggleBookingEditor();
  state.draftBookingDates([end]);
  assert.equal(state.bookingEndpoints[0], end);
  assert.equal(state.bookingEndpoints[1], undefined);
  state.draftBookingDates([end, "2026-11-06", "2026-11-07"]);
  assert.deepEqual(plain(state.bookingEndpoints), [end, "2026-11-07"]);
  state.closeBookingEditor();
  assert.deepEqual(plain(state.bookingEndpoints), [start, end]);
  assert.equal(requests.length, 0);

  const hourly = fixture({ modern: true, outputs: { type: "RENTAL", rental: { unit: "hour", hours: [9, 18] } } }).state;
  await hourly.selectBookingDates([start]);
  assert.deepEqual(plain(hourly.bookingEndpoints), [start, start]);
  assert.deepEqual(plain(hourly.getPreferences().dates), []);
  hourly.setRentalTimes([10, 13]);
  assert.deepEqual(plain(hourly.getPreferences().dates), [start, start]);
  assert.equal(hourly.savedRentalHours, 3);
});
