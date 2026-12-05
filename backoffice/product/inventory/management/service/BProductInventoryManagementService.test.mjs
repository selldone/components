import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";

const source = path => readFileSync(new URL(path, import.meta.url), "utf8");
const evaluate = (input, globals = {}) => {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(input, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, ...globals });
  return exports;
};
const filename = "BProductInventoryManagementService.vue";
const { descriptor, errors } = parse(source(`./${filename}`), { filename });
assert.deepEqual(errors, []);
const template = compileTemplate({ source: descriptor.template.content, filename, id: "legacy-service-inventory" });
assert.deepEqual(template.errors, []);
const render = evaluate(template.code, { require: () => Vue }).render;
const models = evaluate(source("../../../../../../core-js/enums/product/ServiceTypes.ts"));
const calendar = evaluate(source("../../../../../ui/date/service-availability/service-calendar.ts"));
const appointment = evaluate(source("../../../../../storefront/product/service/service-appointment.ts"));
const node = (type, text = "") => ({ type, text, props: {}, children: [], parent: null });
const renderer = Vue.createRenderer({
  createElement: type => node(type), createText: text => node("text", text), createComment: text => node("comment", text),
  insert(child, parent, anchor = null) {
    if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
    parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, child);
    child.parent = parent;
  },
  remove(child) { if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1); child.parent = null; },
  parentNode: child => child.parent,
  nextSibling: child => child.parent?.children[child.parent.children.indexOf(child) + 1] || null,
  setText(child, text) { child.text = text; },
  setElementText(child, text) { child.text = text; child.children = []; },
  patchProp(child, key, previous, next) { child.props[key] = next; },
});
const settle = async () => { await Vue.nextTick(); await new Promise(setImmediate); await Vue.nextTick(); };
const plain = value => JSON.parse(JSON.stringify(value));
const element = name => ({ inheritAttrs: false, setup: (_, { attrs, slots }) => () => Vue.h(name, attrs, slots.default?.()) });
const find = (entry, type) => entry.type === type ? entry : entry.children.map(child => find(child, type)).find(Boolean);

async function fixture(t, { vendor = false, vendorId = 9, product = {} } = {}) {
  const item = Vue.reactive({ id: 3, shop_id: 1, quantity: 4, outputs: null, ...product });
  const route = Vue.reactive({ params: { vendor_id: vendorId }, matched: [{ meta: { vendor } }] });
  const requests = [], responses = [], notifications = [], failures = [];
  const component = evaluate(descriptor.script.content, {
    Date: class extends Date { constructor(value = "2026-12-05T12:00:00Z") { super(value); } },
    window: {
      API: {
        POST_PRODUCT_QUANTITY: (shop, id) => `/shops/${shop}/products/${id}/quantity`,
        POST_PRODUCT_SET_OUTPUTS: (shop, id) => `/shops/${shop}/products/${id}/outputs`,
      },
      VAPI: {
        POST_MY_VENDOR_PRODUCT_QUANTITY: (vendor, id) => `/vendors/${vendor}/products/${id}/quantity`,
        POST_MY_VENDOR_PRODUCT_SET_OUTPUTS: (vendor, id) => `/vendors/${vendor}/products/${id}/outputs`,
      },
    },
    axios: { post: async (url, payload) => {
      requests.push({ url, payload: plain(payload) });
      return responses.shift()(payload);
    } },
    require(name) {
      if (name.endsWith("ServiceTypes")) return models;
      if (name.endsWith("service-calendar")) return calendar;
      if (name.endsWith("service-appointment")) return appointment;
      if (name.endsWith("NotificationService.ts")) return { default: {
        showSuccessAlert: (_, message) => notifications.push(message),
        showErrorAlert: (_, message) => notifications.push(message),
        showLaravelError: error => notifications.push(error.message),
      } };
      if (name.endsWith("UServiceDateAvailability.vue")) return { default: element("calendar") };
      if (name.endsWith("UNumberInput.vue")) return { default: element("quantity") };
      throw new Error(`Unexpected dependency ${name}`);
    },
  }).default;
  component.render = render;
  const app = renderer.createApp({ render: () => Vue.h(component, { product: item, shop: { id: 1 } }) });
  app.config.globalProperties.$route = route;
  app.config.globalProperties.$t = key => key;
  app.config.warnHandler = warning => failures.push(warning);
  app.config.errorHandler = error => failures.push(error);
  for (const name of ["UWidgetHeader", "VListSubheader", "VBtn", "VIcon", "ULoadingProgress"]) app.component(name, element(name));
  const root = node("root"); app.mount(root); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(failures, []); });
  return { item, route, requests, responses, notifications, control: type => find(root, type)?.props };
}

test("the legacy calendar tracks service configuration and guards unsaved and inherited products", async t => {
  const f = await fixture(t, { product: { id: null } });
  assert.equal(f.control("calendar"), undefined);
  assert.equal(f.control("VBtn").disabled, true);
  f.item.outputs = { type: "BOOKING", timezone: "Pacific/Kiritimati" }; await settle();
  assert.deepEqual(plain(f.control("calendar")["model-value"]), []);
  assert.equal(f.control("calendar").min, "2026-12-06");
  f.control("calendar")["onUpdate:modelValue"](["2027-01-03"]);
  assert.equal(f.requests.length, 0);

  f.item.id = 3;
  f.item.parent_id = 12;
  f.item.outputs = { type: "RENTAL", disabled: ["2027-01-04T00:00:00.000Z"] }; await settle();
  assert.deepEqual(plain(f.control("calendar")["model-value"]), ["2027-01-04"]);
  assert.equal(f.control("calendar").disabled, true);
  assert.equal(f.control("VBtn").disabled, true);
  f.control("calendar")["onUpdate:modelValue"](["2027-01-05"]);
  assert.equal(f.requests.length, 0);
  assert.deepEqual(plain(f.item.outputs.disabled), ["2027-01-04T00:00:00.000Z"]);

  f.item.parent_id = null;
  f.item.outputs = { type: "APPOINTMENT" }; await settle();
  assert.equal(f.control("calendar"), undefined);
  assert.equal(f.control("VBtn").disabled, false);
  assert.equal(f.requests.length, 0);
});

test("legacy vendor saves use vendor paths and an explicit, restorable calendar update", async t => {
  const original = { type: "BOOKING", timezone: "UTC", disabled: ["2027-01-03T00:00:00.000Z"], custom: { keep: true } };
  const f = await fixture(t, { vendor: true, product: { outputs: original } });
  assert.equal(f.requests.length, 0);
  const saveQuantity = () => f.control("VBtn").onClick({ stopPropagation() {} });
  f.control("quantity")["onUpdate:modelValue"](0); await settle();
  f.responses.push(() => ({ data: { success: true, quantity: 0 } }));
  saveQuantity(); await settle();
  assert.equal(f.item.quantity, 0);
  assert.deepEqual(f.requests[0], { url: "/vendors/9/products/3/quantity", payload: { quantity: 0 } });

  let endSave;
  f.responses.push(() => new Promise(resolve => { endSave = resolve; }));
  const saveDates = dates => f.control("calendar")["onUpdate:modelValue"](dates);
  saveDates(["2027-01-05"]); await settle();
  assert.equal(f.control("calendar").disabled, true);
  saveDates(["2027-01-06"]);
  assert.equal(f.requests.length, 2);
  assert.deepEqual(f.requests[1], { url: "/vendors/9/products/3/outputs", payload: {
    outputs: { ...original, disabled: ["2027-01-05"] }, expected_outputs: JSON.stringify(original),
  } });
  endSave({ data: { error: true, error_msg: "Save denied" } }); await settle();
  assert.equal(f.notifications.at(-1), "Save denied");
  assert.deepEqual(plain(f.control("calendar")["model-value"]), ["2027-01-03"]);
  assert.equal(f.control("calendar").disabled, false);

  f.responses.push(payload => ({ data: { success: true, outputs: payload.outputs } }));
  saveDates(["2027-01-05"]); await settle();
  assert.deepEqual(plain(f.item.outputs), { ...original, disabled: ["2027-01-05"] });

  f.responses.push(payload => new Promise(resolve => { endSave = () => resolve({ data: { success: true, outputs: payload.outputs } }); }));
  saveDates(["2027-01-06"]); await settle();
  const updatedModel = { type: "RENTAL", disabled: [] };
  f.item.outputs = updatedModel; await settle();
  endSave(); await settle();
  assert.deepEqual(plain(f.item.outputs), updatedModel);

  f.route.params.vendor_id = null; await settle();
  saveQuantity();
  saveDates(["2027-01-06"]);
  assert.equal(f.requests.length, 4, "a vendor record without vendor identity never falls back to merchant routes");
});
