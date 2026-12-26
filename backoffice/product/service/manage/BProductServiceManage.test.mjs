import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";
import { parse, compileScript, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import * as Vue from "vue";
import { renderToString } from "@vue/server-renderer";
import ts from "typescript";

const read = (relative) => readFileSync(new URL(relative, import.meta.url), "utf8");
function evaluate(source, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, Intl, Date, Set, console, window: {},
    setInterval: () => 1, clearInterval() {},
    axios: { put: () => assert.fail("The configuration preview must never make a customer request") },
    require: (name) => {
      if (name === "vue") return Vue;
      if (dependencies[name]) return dependencies[name];
      if (name.endsWith(".vue")) return { default: slotStub };
      throw new Error(`Unresolved test dependency: ${name}`);
    },
  });
  return exports;
}
const slotStub = Vue.defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => Vue.h("div", attrs, [slots.activator?.({ props: {} }), slots.default?.()]);
  },
});
const buttonStub = Vue.defineComponent({
  setup(_, { attrs, slots }) { return () => Vue.h("button", attrs, slots.default?.()); },
});
function controlStub(name) {
  return Vue.defineComponent({
    props: ["modelValue", "disabled", "label"],
    setup: (props) => () => Vue.h("div", {
      "data-control": name, "data-disabled": props.disabled, "aria-label": props.label,
    }),
  });
}
function compile(relative, dependencies = {}) {
  const filename = fileURLToPath(new URL(relative, import.meta.url));
  const { descriptor, errors } = parse(read(relative), { filename });
  assert.deepEqual(errors, []);
  for (const style of descriptor.styles)
    assert.deepEqual(compileStyle({ source: style.content, filename, id: relative, preprocessLang: style.lang }).errors, []);
  if (descriptor.scriptSetup) {
    return evaluate(compileScript(descriptor, { id: relative, inlineTemplate: true }).content, dependencies).default;
  }
  const template = compileTemplate({ source: descriptor.template.content, filename, id: relative });
  assert.deepEqual(template.errors, []);
  const component = evaluate(descriptor.script.content, dependencies).default;
  component.render = evaluate(template.code).render;
  return component;
}
const types = evaluate(read("../../../../../core-js/enums/product/ServiceTypes.ts"));
const serviceZones = evaluate(read("../../../../../core-js/utils/date/service-timezones.ts"));
const weekdays = evaluate(read("../../../../../core-js/enums/logistic/WeekDays.ts"));
const calendars = evaluate(read("../../../../../core-js/enums/language/Calendar.ts"));
const dates = evaluate(read("../../../../../core-js/helper/date/DateConverter.ts"), { "../../enums/language/Calendar": calendars });
const dateMixin = evaluate(read("../../../../mixin/date/DateMixin.ts"), { "@selldone/core-js/helper/date/DateConverter": dates });
const appointmentHelpers = evaluate(read("../../../../storefront/product/service/service-appointment.ts"));
const calendarHelpers = evaluate(read("../../../../ui/date/service-availability/service-calendar.ts"));
const rentalHelpers = evaluate(read("../../../../storefront/product/service/service-rental.ts"), {
  "@selldone/core-js/helper/price/PriceHelper": { PriceHelper: { getBuyRateValue: () => null } },
});
const rentalTerms = evaluate(read("./rental-terms.ts"));
const customerForm = compile("../../../../storefront/product/service/form/SProductServiceForm.vue", {
  "@selldone/core-js/utils/date/service-timezones": serviceZones,
  "@selldone/core-js/enums/product/ServiceTypes": types,
  "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: {} },
  "lodash-es": { throttle: (fn) => fn },
  "../service-appointment": appointmentHelpers,
  "../service-rental": rentalHelpers,
  "@selldone/components-vue/mixin/currency/CurrencyMixin.ts": { default: { methods: { GetUserSelectedCurrency: () => null } } },
  "../../../../ui/date/service-availability/service-calendar": calendarHelpers,
});
const basketRow = compile("../../../../storefront/order/basket/SShopBasketRow.vue", {
  "@selldone/core-js/enums/product/ProductType": { ProductType: { SERVICE: { code: "SERVICE", name: "global.commons.service" } } },
  "@selldone/core-js/enums/product/ServiceTypes": types,
});
const serviceRow = compile("../../../../storefront/product/service/SServiceCartRow.vue", {
  "../../order/basket/SShopBasketRow.vue": { default: basketRow },
  "./form/SProductServiceForm.vue": { default: customerForm },
});
// The workspace cards render for real; only Vuetify and the sortable list are stubbed.
let renderLanguage = "en";
const i18n = { useI18n: () => ({ locale: { get value() { return renderLanguage === "fa" ? "fa-IR" : "en-US"; } }, t: (key, values) => translate(renderLanguage, key, values) }) };
const sortableStub = Vue.defineComponent({
  props: ["modelValue", "tag"],
  setup: (props, { slots }) => () => Vue.h(props.tag || "div", { "data-control": "sortable" },
    (props.modelValue ?? []).map((element, index) => slots.item?.({ element, index }))),
});
const cards = {
  "./BProductServiceModelCard.vue": () => compile("./BProductServiceModelCard.vue", {
    "@selldone/core-js/enums/product/ServiceTypes": types,
    "./BProductServiceModelPicto.vue": { default: compile("./BProductServiceModelPicto.vue") },
  }),
  "./BProductServiceRulesCard.vue": () => compile("./BProductServiceRulesCard.vue", {
    "@selldone/core-js/utils/date/service-timezones": serviceZones,
  }),
  "./BProductServiceSlots.vue": () => compile("./BProductServiceSlots.vue"),
  "./BProductServiceConfirmCard.vue": () => compile("./BProductServiceConfirmCard.vue"),
  "./BProductServiceChecklist.vue": () => compile("./BProductServiceChecklist.vue", { "../../../../ui/sortable/USortableList.ts": { default: sortableStub } }),
  "./BProductServiceDurationCard.vue": () => compile("./BProductServiceDurationCard.vue"),
  "./BProductServiceCreditCard.vue": () => compile("./BProductServiceCreditCard.vue"),
  "./BProductServiceGuideCard.vue": () => compile("./BProductServiceGuideCard.vue"),
  "./BProductServiceRentalTerms.vue": () => compile("./BProductServiceRentalTerms.vue", { "vue-i18n": i18n, "./rental-terms": rentalTerms }),
};
const component = compile("./BProductServiceManage.vue", {
  "@selldone/core-js/utils/date/service-timezones": serviceZones,
  ...Object.fromEntries(Object.entries(cards).map(([name, load]) => [name, { default: load() }])),
  "@selldone/core-js/enums/product/ServiceTypes": types,
  "@selldone/core-js/enums/logistic/WeekDays.ts": weekdays,
  "@selldone/components-vue/mixin/date/DateMixin.ts": dateMixin,
  "./rental-terms": rentalTerms,
  "../../../../ui/time/week-picker/UTimeWeekPicker.vue": { default: controlStub("weekly") },
  "../../../../ui/date/service-availability/UServiceDateAvailability.vue": { default: controlStub("calendar") },
  "../../../../ui/task/editor/UTasksEditor.vue": { default: controlStub("tasks") },
  "../../../../ui/number/input/UNumberInput.vue": { default: controlStub("number") },
  "@selldone/components-vue/storefront/product/service/SServiceCartRow.vue": { default: serviceRow },
});
const translations = Object.fromEntries(["en", "fa"].map((language) => [language, {
  dashboard: evaluate(read(`../../../../../translate/dashboard/${language}.ts`)).default,
  global: evaluate(read(`../../../../../translate/global/${language}.ts`), {
    [`./colors/${language}`]: evaluate(read(`../../../../../translate/global/colors/${language}.ts`)),
  }).default,
}]));
function translate(language, key, values = {}, plural) {
  const root = key.startsWith("global.") ? translations[language].global : translations[language].dashboard;
  const path = key.startsWith("global.") ? key.slice(7) : key;
  let text = path.split(".").reduce((value, part) => value?.[part], root);
  assert.equal(typeof text, "string", `Missing ${language} translation: ${key}`);
  if (typeof plural === "number" && text.includes(" | ")) {
    const forms = text.split(" | ");
    text = forms[plural === 1 || forms.length === 1 ? 0 : forms.length - 1];
  }
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? `{${name}}`));
}
const plain = (value) => JSON.parse(JSON.stringify(value));
function fixture(outputs = { type: "APPOINTMENT", days: { Monday: [24, 13] } }, options = {}) {
  const state = { ...component.data(), product: { id: 7, type: "SERVICE", outputs: plain(outputs), parent_id: null },
    modern: true, disabled: false, metadataAvailable: true, $t: (key, values) => translate("en", key, values), ...options };
  for (const [name, method] of Object.entries(component.methods)) state[name] = method.bind(state);
  for (const [name, computed] of Object.entries(component.computed)) Object.defineProperty(state, name, {
    get: (typeof computed === "function" ? computed : computed.get).bind(state),
    set: typeof computed === "object" ? computed.set?.bind(state) : undefined,
  });
  component.created.call(state);
  return state;
}

test("new services use their provider default and existing time zones remain intact", () => {
  const fresh = fixture(null);
  fresh.product.id = null;
  fresh.defaultTimezone = "Asia/Calcutta";
  fresh.selectType("APPOINTMENT");
  assert.equal(fresh.outputs.timezone, "Asia/Kolkata");
  assert.ok(fresh.timezones.includes("Europe/Kyiv"));
  const saved = fixture({ type: "APPOINTMENT", timezone: "Asia/Calcutta", days: {} });
  saved.defaultTimezone = "Europe/London";
  assert.equal(saved.prepareSave(), true);
  assert.ok(saved.timezones.includes("Asia/Calcutta"));
  assert.equal(saved.outputs.timezone, "Asia/Calcutta");
});

test("model changes preserve independent drafts while weekly days and membership duration stay distinct", () => {
  const state = fixture();
  state.outputs.days.Monday.push(14);
  state.selectType("SUBSCRIPTION");
  assert.equal(state.duration, 30);
  assert.equal(state.outputs.days, undefined);
  state.duration = 90;
  state.selectType("APPOINTMENT");
  assert.deepEqual(plain(state.outputs.days), { Monday: [24, 13, 14] });
  assert.equal(state.outputs.subscription, undefined);
  state.selectType("SUBSCRIPTION");
  assert.equal(state.duration, 90);
  assert.equal(state.hasUnsavedChanges, true);
  state.discardChanges();
  assert.deepEqual(plain(state.outputs), { type: "APPOINTMENT", days: { Monday: [24, 13] } });
  assert.equal(state.outputs, state.product.outputs);
  assert.equal(state.hasUnsavedChanges, false);
  assert.deepEqual(plain(state.modelDrafts), {});
});

test("legacy membership days survive a model round trip then save canonically", () => {
  const state = fixture({ type: "SUBSCRIPTION", days: 90 });
  assert.equal(state.duration, 90);
  assert.equal(state.hasUnsavedChanges, false);
  state.selectType("APPOINTMENT");
  assert.deepEqual(plain(state.outputs.days), {});
  state.selectType("SUBSCRIPTION");
  assert.equal(state.duration, 90);
  assert.equal(state.prepareSave(), true);
  assert.equal(state.outputs.subscription, 90);
  assert.equal(state.outputs.days, undefined);
  state.markSaved();
  assert.equal(state.hasUnsavedChanges, false);
});

test("initialization resets replaced product drafts without guessing legacy timezones", () => {
  for (const outputs of [null, [], "invalid"]) {
    const state = fixture(outputs);
    assert.deepEqual(plain(state.outputs), { type: null });
    assert.equal(state.hasUnsavedChanges, false);
  }
  const state = fixture({ type: "APPOINTMENT", days: { Monday: [13] } });
  assert.equal(state.outputs.timezone, undefined);
  state.selectType("BOOKING");
  assert.equal(state.outputs.timezone, undefined, "Existing weekly services stay in their legacy mode until timezone selection");
  state.product = { id: 9, type: "SERVICE", outputs: { type: "CHARGE", charge: 20 } };
  component.watch.product.call(state);
  assert.deepEqual(plain(state.outputs), { type: "CHARGE", charge: 20 });
  assert.equal(state.hasUnsavedChanges, false);
  assert.deepEqual(plain(state.modelDrafts), {});
});

test("default tasks, blocked dates and credit drafts remain available when switching back", () => {
  const state = fixture({ type: "DEMAND", tasks: [{ title: "Inspect", progress: 0 }], days: { Monday: [13] } });
  state.selectType("BOOKING");
  state.outputs.disabled = ["2026-11-30"];
  state.setTime("checkin", "16:30");
  state.setTime("checkout", "10:15");
  state.selectType("CHARGE");
  state.outputs.charge = 2000;
  state.selectType("BOOKING");
  assert.deepEqual(plain(state.outputs.disabled), ["2026-11-30"]);
  assert.equal(state.timeValue(state.outputs.checkin), "16:30");
  assert.equal(state.timeValue(state.outputs.checkout), "10:15");
  assert.deepEqual(plain(state.outputs.tasks), [{ title: "Inspect", progress: 0 }]);
  state.selectType("CHARGE");
  assert.equal(state.outputs.charge, 2000);
  assert.equal(state.outputs.tasks, undefined);
  assert.equal(state.outputs.disabled, undefined);
  state.selectType("DEMAND");
  assert.deepEqual(plain(state.outputs.days), { Monday: [13] });
});

test("switching between date and weekly models keeps current schedule exceptions and integration fields", () => {
  const state = fixture({
    type: "BOOKING",
    blocked_reason: "maintenance",
    timezone: "Asia/Dubai",
    disabled: ["2028-05-04"],
    checkin: { HH: 9, mm: 0 },
    checkout: { HH: 17, mm: 0 },
  }, { workspace: true, modern: false });
  state.selectType("APPOINTMENT");
  assert.deepEqual(plain(state.outputs.disabled), ["2028-05-04"]);
  assert.equal(state.outputs.checkin, undefined);
  state.outputs.disabled = ["2028-05-08"];
  state.outputs.timezone = "Asia/Tehran";
  state.outputs.blocked_reason = "holiday";
  state.selectType("BOOKING");
  assert.deepEqual(plain(state.outputs.disabled), ["2028-05-08"]);
  assert.equal(state.outputs.timezone, "Asia/Tehran");
  assert.equal(state.outputs.blocked_reason, "holiday");
  assert.equal(state.timeValue(state.outputs.checkin), "09:00");
  assert.equal(state.timeValue(state.outputs.checkout), "17:00");
  assert.equal(state.prepareSave(), true);
  assert.equal(state.hasUnsavedChanges, true);
  state.markSaved();
  assert.equal(state.hasUnsavedChanges, false);
});

test("approval changes retain capacity details and only follow compatible service models", () => {
  const capacity = { approval: "manual", rooms: [{ id: "room-1", title: "Main room", capacity: 4, overrides: { "2028-07-14": 0 } }] };
  const state = fixture({ type: "BOOKING", timezone: "UTC", capacity }, { workspace: true });
  state.setApproval("automatic");
  assert.deepEqual(plain(state.outputs.capacity), { ...capacity, approval: "automatic" });
  state.selectType("RENTAL");
  assert.deepEqual(plain(state.outputs.capacity), { ...capacity, approval: "automatic" });
  state.selectType("APPOINTMENT");
  assert.equal(state.outputs.capacity, undefined);
  state.selectType("BOOKING");
  assert.deepEqual(plain(state.outputs.capacity), { ...capacity, approval: "automatic" });

  const hourly = fixture({ type: "APPOINTMENT", capacity: { approval: "automatic", hourly: 2 } }, { workspace: true });
  assert.equal(hourly.prepareSave(), false);
  assert.equal(hourly.validationMessage, translate("en", "service_design.refined.invalid_timezone"));
});

test("unknown model codes remain editable with normal model selection", () => {
  const state = fixture({ type: "constructor", integration: { code: "example" } });
  assert.equal(state.type, null);
  assert.equal(state.prepareSave(), false);
  state.selectType("__proto__");
  assert.equal(state.outputs.type, "constructor");
  state.selectType("CHARGE");
  assert.deepEqual(plain(state.outputs), { type: "CHARGE", integration: { code: "example" }, charge: 0 });
});

test("native registry copy is the fallback for a service model with no refined copy", () => {
  const state = fixture(undefined, { $t: (key) => ({
    "global.ServiceTypes.FUTURE.title": "New date model",
    "global.ServiceTypes.FUTURE.desc": "Choose a date.",
  })[key] ?? key });
  const future = { code: "FUTURE", title: "global.ServiceTypes.FUTURE.title", desc: "global.ServiceTypes.FUTURE.desc" };
  assert.equal(state.modelTitle(future), "New date model");
  assert.equal(state.modelText(future, "description"), "Choose a date.");
  assert.equal(state.modelTitle({ code: "GROUP_SESSION" }), "GROUP SESSION");
  assert.equal(state.modelText({ code: "GROUP_SESSION" }, "description"), "");
});

test("configuration rules focus the rules card, falling back to the model card", () => {
  const focus = [];
  const modelCard = { focusChoice() { focus.push("model"); }, focusToggle() { focus.push("change model"); } };
  const state = fixture(null, { workspace: true, $refs: { modelCard }, $nextTick: (fn) => fn() });
  state.focusRules();
  state.selectType("CUSTOM");
  state.focusRules();
  state.$refs.rules = { focus() { focus.push("rules"); } };
  state.focusRules();
  state.disabled = true;
  state.focusRules();
  assert.deepEqual(focus, ["model", "change model", "rules"]);
});

test("the model chooser focuses its checked radio, permits continued keyboard choice and returns focus on close", () => {
  const focus = [];
  const checkedModel = { focus() { focus.push("checked"); } };
  const state = fixture({ type: "BOOKING" }, {
    workspace: true,
    $nextTick: (fn) => fn(),
    $refs: { modelCard: { focusChoice: () => checkedModel.focus(), focusToggle() { focus.push("trigger"); } } },
  });
  state.toggleModelPicker();
  assert.equal(state.modelPickerOpen, true);
  assert.deepEqual(focus, ["checked"]);
  state.selectType("RENTAL");
  assert.equal(state.outputs.type, "RENTAL");
  assert.equal(state.modelPickerOpen, true);
  state.closeModelPicker({ stopPropagation: () => focus.push("escape") });
  assert.equal(state.modelPickerOpen, false);
  assert.deepEqual(focus, ["checked", "escape", "trigger"]);

  state.disabled = true;
  state.toggleModelPicker();
  state.selectType("CUSTOM");
  assert.equal(state.modelPickerOpen, false);
  assert.equal(state.outputs.type, "RENTAL");
});

test("validation names real invalid fields without mutating failed drafts", () => {
  const cases = [
    [{ type: null }, "choose_model"],
    [{ type: "APPOINTMENT", timezone: "Unknown/zone", days: {} }, "invalid_timezone"],
    [{ type: "APPOINTMENT", timezone: "+04:00", days: {} }, "invalid_timezone"],
    [{ type: "SUBSCRIPTION", subscription: 0 }, "invalid_duration"],
    [{ type: "SUBSCRIPTION", subscription: 1.5 }, "invalid_duration"],
    [{ type: "SUBSCRIPTION", subscription: 36501 }, "invalid_duration"],
    [{ type: "CHARGE", charge: -1 }, "invalid_credit"],
    [{ type: "CHARGE", charge: 2147483648 }, "invalid_credit"],
    [{ type: "CUSTOM", tasks: [{ title: " ", progress: 0 }] }, "invalid_tasks"],
    [{ type: "CUSTOM", tasks: [{ title: "Inspect", progress: 101 }] }, "invalid_tasks"],
    [{ type: "BOOKING", checkin: { HH: 24, mm: 0 }, checkout: { HH: 11, mm: 0 } }, "checkin_required_booking"],
    [{ type: "BOOKING", checkin: { HH: 10, mm: 0 }, checkout: { HH: 11, mm: null } }, "checkout_required_booking"],
    [{ type: "CUSTOM", tasks: { title: "Not a list", progress: 10 } }, "invalid_tasks"],
    [{ type: "CUSTOM", tasks: [null, { title: 50, progress: 10 }] }, "invalid_tasks"],
  ];
  for (const [outputs, error] of cases) {
    const state = fixture(outputs);
    const before = JSON.stringify(state.product.outputs);
    assert.equal(state.prepareSave(), false, error);
    assert.equal(state.validationMessage, translate("en", `service_design.refined.${error}`));
    assert.equal(JSON.stringify(state.product.outputs), before, error);
  }
  for (const outputs of [{ type: "CHARGE", charge: 0 }, { type: "SUBSCRIPTION", subscription: 36500 }, { type: "APPOINTMENT", days: {} }])
    assert.equal(fixture(outputs).prepareSave(), true);
  const tasks = Array.from({ length: 101 }, () => ({ title: "Inspect", progress: 0 }));
  assert.equal(fixture({ type: "CUSTOM", tasks }).prepareSave(), false);
  assert.equal(fixture({ type: "CUSTOM", tasks: tasks.slice(0, 100) }).prepareSave(), true);
  assert.equal(fixture({ type: "CUSTOM", tasks: [{ title: "x".repeat(1000), progress: 0 }] }).prepareSave(), true);
  assert.equal(fixture({ type: "CUSTOM", tasks: [{ title: "x".repeat(1001), progress: 0 }] }).prepareSave(), false);
});

test("legacy strings save correctly and malformed task repair keeps usable rows", () => {
  const booking = fixture({ type: "BOOKING", checkin: { HH: "09", mm: "05", extra: true }, checkout: { HH: "17", mm: "00" } });
  assert.equal(booking.timeValue(booking.outputs.checkin), "09:05");
  assert.equal(booking.prepareSave(), true);
  assert.deepEqual(plain(booking.outputs.checkin), { HH: 9, mm: 5, extra: true });

  const membership = fixture({ type: "SUBSCRIPTION", days: "90" });
  assert.equal(membership.prepareSave(), true);
  assert.equal(membership.outputs.subscription, 90);
  const credit = fixture({ type: "CHARGE", charge: "250" });
  assert.equal(credit.prepareSave(), true);
  assert.equal(credit.outputs.charge, 250);

  const task = { title: "Keep", progress: "20", extra: true };
  const custom = fixture({ type: "CUSTOM", tasks: [null, task, { title: "Broken", progress: {} }] });
  assert.equal(custom.malformedTasks, true);
  assert.equal(custom.prepareSave(), false);
  custom.removeMalformedTasks();
  assert.equal(custom.malformedTasks, false);
  assert.deepEqual(plain(custom.outputs.tasks), [task]);
  assert.equal(custom.prepareSave(), true);
});

test("busy and inherited services cannot change, discard or prepare protected drafts", () => {
  for (const inherited of [false, true]) {
    const state = fixture({ type: "SUBSCRIPTION", days: 90 });
    state.product.parent_id = inherited ? 3 : null;
    state.disabled = !inherited;
    const original = JSON.stringify(state.product.outputs);
    state.selectType("BOOKING");
    state.duration = 30;
    state.setTime("checkin", "14:00");
    state.discardChanges();
    assert.equal(JSON.stringify(state.product.outputs), original);
    assert.equal(state.prepareSave(), inherited, "Inherited settings remain unchanged while other product fields may save");
  }
});

async function renderConfiguration(language, workspace, product) {
  renderLanguage = language;
  const app = Vue.createSSRApp(component, { modern: !workspace, workspace, metadataAvailable: true, product });
  for (const name of ["VImg", "RouterLink", "UPrice"]) app.component(name, slotStub);
  Object.assign(app.config.globalProperties, {
    $t: (key, values, plural) => translate(language, key, values, plural), $n: (value) => new Intl.NumberFormat(language).format(value),
    $te: (key) => typeof key.split(".").reduce((value, part) => value?.[part], translations[language].dashboard) === "string",
    getCurrentLanguage: () => ({ full_locale: language === "fa" ? "fa-IR" : "en-US", dir: language === "fa" ? "rtl" : "ltr", calendar: { first_day_of_week: 1, calendar: language === "fa" ? "persian" : "gregory" } }),
  });
  for (const name of ["VIcon", "VListSubheader", "VRow", "VDatePicker", "VChip", "VBtnToggle", "VTooltip", "VMenu", "VCard", "VSelect", "VSlider", "UWidgetHeader", "ULoadingProgress", "Flag"]) app.component(name, slotStub);
  app.component("VBtn", buttonStub);
  app.component("VAutocomplete", controlStub("timezone"));
  app.component("VTextField", controlStub("window"));
  const warnings = [];
  app.config.warnHandler = (warning) => warnings.push(warning);
  const html = await renderToString(app);
  assert.deepEqual(warnings, [], `${language}/${product.outputs.type}`);
  return html;
}

test("visit duration and booking limits are independent per service in both languages", async () => {
  const state = fixture({ type: "APPOINTMENT", timezone: "UTC", days: { Monday: [9, 10] } }, { workspace: true });
  state.setSlotRule("slot_minutes", 15);
  state.setSlotRule("min_notice_minutes", 90);
  state.setSlotRule("max_days_ahead", 0);
  assert.equal(state.prepareSave(), true);
  assert.equal(state.product.outputs.max_days_ahead, 0);
  for (const language of ["en", "fa"]) {
    const html = await renderConfiguration(language, true, state.product);
    for (const key of ["slot_minutes", "min_notice_minutes", "max_days_ahead"])
      assert.ok(html.includes(translate(language, "service_design.refined." + key)), key);
  }
  state.upcoming = 1;
  state.setSlotRule("slot_minutes", 30);
  assert.equal(state.product.outputs.slot_minutes, 15);
  state.setSlotRule("max_days_ahead", -1);
  assert.equal(state.prepareSave(), false);
  state.setSlotRule("max_days_ahead", null);
  assert.equal(Object.hasOwn(state.product.outputs, "max_days_ahead"), false);
});

test("a checklist row keeps its list key while its task is typed or its progress dragged, so the input keeps focus", () => {
  const checklist = cards["./BProductServiceChecklist.vue"]();
  assert.match(read("./BProductServiceChecklist.vue"), /:item-key="keyOf"/);
  const emitted = [];
  const state = { tasks: Vue.reactive([{ title: "d", progress: 0 }, { title: "x", progress: 10 }]), editable: true, $emit: (_, value) => emitted.push(value) };
  for (const [name, method] of Object.entries(checklist.methods)) state[name] = method.bind(state);
  Object.defineProperty(state, "rows", { get: checklist.computed.rows.bind(state) });
  const keys = state.rows.map((task) => state.keyOf(task));
  assert.notEqual(keys[0], keys[1]);
  state.patch(0, { title: "dd" });
  // The parent stores the emitted array in reactive outputs, so rows come back as proxies of the new objects.
  state.tasks = Vue.reactive(emitted.at(-1));
  state.patch(0, { progress: 40 });
  const rows = Vue.reactive(emitted.at(-1));
  assert.deepEqual(plain(rows), [{ title: "dd", progress: 40 }, { title: "x", progress: 10 }]);
  assert.deepEqual(rows.map((task) => state.keyOf(task)), keys);
});

test("every service model has its own SVG line icon for the preview tile, drawn inside one 24px box", async () => {
  const icon = compile("./BProductServiceModelIcon.vue");
  const codes = [...Object.keys(types.ServiceTypes), undefined];
  const drawings = await Promise.all(codes.map((code) => renderToString(Vue.createSSRApp(icon, { code, size: 21 }))));
  for (const html of drawings) {
    assert.match(html, /^<svg[^>]+viewBox="0 0 24 24"[^>]+width="21"[^>]+height="21"[^>]+aria-hidden="true"/);
    assert.match(html, /<(path|rect|circle)/);
  }
  const shapes = drawings.map((html) => html.replace(/^<svg[^>]*>/, ""));
  assert.equal(new Set(shapes).size, codes.length, "Each model, and the unknown fallback, draws a different icon");
});

test("both real configuration layouts render model-specific fields in English and Persian", async () => {
  for (const language of ["en", "fa"]) for (const code of Object.keys(types.ServiceTypes)) for (const workspace of [false, true]) {
    const state = fixture({ type: null });
    state.selectType(code);
    state.product.title = "Sample service";
    state.outputs.timezone = "Asia/Dubai";
    const html = await renderConfiguration(language, workspace, state.product);
    const form = types.ServiceTypes[code].form;
    assert.ok(html.includes(translate(language, `service_design.refined.models.${code}.title`)));
    if (workspace) {
      assert.ok(html.includes(translate(language, "service_design.refined.change_model")));
      assert.ok(html.includes(translate(language, `service_design.refined.models.${code}.description`)));
      assert.match(html, /aria-expanded="false"/);
      // The model picker stays closed; the confirmation card has its own radios.
      assert.doesNotMatch(html, /name="service-model-[^"]*"/);
      assert.ok(html.indexOf("b-svc-card--model") < html.indexOf("b-svc-guide"));
      // Each model shows only its own cards.
      assert.equal(html.includes("b-svc-rules"), form.includes("booking") || form.includes("reserve"));
      assert.equal(html.includes(translate(language, "service_design.refined.config.confirm_title")), form.includes("booking") || form.includes("reserve"));
      assert.equal(html.includes("b-svc-tasks"), form.includes("tasks"));
      assert.equal(html.includes(translate(language, "service_design.refined.config.duration_sub")), form.includes("subscription"));
      assert.equal(html.includes(translate(language, "service_design.refined.config.credit_sub")), form.includes("charge"));
      assert.equal(html.includes(translate(language, "service_design.refined.rental.title")), code === "RENTAL");
    }
    assert.equal(html.includes('data-control="timezone"'), form.includes("booking") || form.includes("reserve"));
    assert.equal(html.includes('data-control="weekly"'), !workspace && form.includes("reserve"));
    assert.equal(html.includes('data-control="calendar"'), !workspace && form.includes("booking"));
    assert.equal(html.includes('data-control="tasks"'), !workspace && form.includes("tasks"));
    assert.equal(html.includes("b-service-config__preview"), !workspace);
    assert.equal(html.includes("Sample service"), !workspace, "The preview uses the same product identity as the cart");
    if (code === "RENTAL") {
      assert.ok(html.includes(translate(language, "service_design.refined.pickup")));
      assert.ok(html.includes(translate(language, "service_design.refined.return")));
      assert.match(html, /14:00/);
      assert.match(html, /11:00/);
    }
  }
});

test("the unconfigured workspace exposes all native radios with distinct names and descriptions", async () => {
  const product = fixture(null).product;
  const html = await renderConfiguration("fa", true, product);
  assert.match(html, /role="radiogroup"/);
  assert.equal((html.match(/<input type="radio"/g) ?? []).length, Object.keys(types.ServiceTypes).length);
  for (const code of Object.keys(types.ServiceTypes)) {
    assert.match(html, new RegExp(`value="${code}"[^>]+aria-labelledby="[^"]+-${code}-label"[^>]+aria-describedby="[^"]+-${code}-description"`));
  }
  assert.doesNotMatch(html, /b-svc-rules|b-svc-tasks/);
  const inherited = await renderConfiguration("en", true, { ...product, parent_id: 1 });
  assert.match(inherited, /<fieldset[^>]+ disabled/);
  assert.match(inherited, /<input type="radio"[^>]+ disabled/);
});

test("the actual Outputs wrapper reacts to its mounted service ref and delegates save/discard", async () => {
  const wrapper = compile("../../edit/outputs/BProductEditOutputs.vue", {
    "@selldone/core-js/enums/product/ProductType": { ProductType: { SERVICE: { code: "SERVICE" }, VIRTUAL: { code: "VIRTUAL" }, PHYSICAL: { code: "PHYSICAL" } } },
    "../../service/manage/BProductServiceManage.vue": { default: component },
    "../../../../ui/form/SFormBuilder.vue": { default: controlStub("virtual-output-form") },
  });
  const node = (tag, text = "") => ({ tag, text, children: [], parent: null, props: {}, style: {} });
  const renderer = Vue.createRenderer({
    createElement: node, createText: (text) => node("#text", text), createComment: (text) => node("#comment", text),
    insert(child, parent, anchor) { if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1); child.parent = parent; const index = anchor ? parent.children.indexOf(anchor) : -1; parent.children.splice(index < 0 ? parent.children.length : index, 0, child); },
    remove(child) { child.parent?.children.splice(child.parent.children.indexOf(child), 1); child.parent = null; },
    setText: (element, text) => { element.text = text; }, setElementText: (element, text) => { element.text = text; element.children = []; },
    patchProp: (element, key, previous, value) => { element.props[key] = value; },
    parentNode: (element) => element.parent, nextSibling: (element) => element.parent?.children[element.parent.children.indexOf(element) + 1],
  });
  const product = Vue.reactive({ id: 7, type: "SERVICE", outputs: { type: "CHARGE", charge: 100 } });
  const app = renderer.createApp(wrapper, { product, modern: true, externalActionButtons: true });
  for (const name of ["VImg", "RouterLink", "UPrice"]) app.component(name, slotStub);
  for (const name of ["VIcon", "VListSubheader", "VRow", "VDatePicker", "VChip", "VBtnToggle", "VAutocomplete", "VTooltip", "VMenu", "VCard", "VSelect", "UWidgetHeader", "ULoadingProgress", "Flag"]) app.component(name, slotStub);
  app.component("VBtn", buttonStub);
  app.directive("ctrl", {});
  Object.assign(app.config.globalProperties, {
    $t: (key, values) => translate("en", key, values), $n: String,
    getCurrentLanguage: () => ({ full_locale: "en-US", dir: "ltr", calendar: { first_day_of_week: 1, calendar: "gregory" } }),
  });
  const warnings = [];
  app.config.warnHandler = (warning) => warnings.push(warning);
  const errors = [];
  app.config.errorHandler = (error) => errors.push(error);
  const host = node("root");
  const state = app.mount(host);
  try {
    await Vue.nextTick();
    assert.ok(state.serviceEditor, "The shallowRef receives the actual child instance");
    assert.equal(state.hasUnsavedChanges, false);
    product.outputs.charge = 300;
    await Vue.nextTick();
    assert.equal(state.hasUnsavedChanges, true);
    assert.equal(state.prepareSave(), true);
    state.discardChanges();
    await Vue.nextTick();
    assert.equal(product.outputs.charge, 100);
    assert.equal(state.hasUnsavedChanges, false);
    product.outputs.charge = 400;
    state.markSaved();
    await Vue.nextTick();
    assert.equal(state.hasUnsavedChanges, false);
    product.outputs.charge = -1;
    assert.equal(state.prepareSave(), false);
    assert.equal(state.serviceEditor.validationMessage, translate("en", "service_design.refined.invalid_credit"));
    product.type = "VIRTUAL";
    product.outputs = [];
    await Vue.nextTick();
    assert.equal(state.serviceEditor, null);
    assert.equal(state.hasUnsavedChanges, false);
    assert.equal(state.prepareSave(), true);
    const descendants = (element) => [element, ...element.children.flatMap(descendants)];
    assert.ok(descendants(host).some((element) => element.props["data-control"] === "virtual-output-form"));
    assert.deepEqual(warnings, []);
    assert.deepEqual(errors, []);
  } finally { app.unmount(); }
});
