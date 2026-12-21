import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileScript, parse } from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";
import * as Router from "vue-router";

const source = path => readFileSync(new URL(path, import.meta.url), "utf8");
const transpile = input => ts.transpileModule(input, {
  compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const filename = "BProductServiceWorkspace.vue";
const { descriptor, errors } = parse(source(`./${filename}`), { filename });
assert.deepEqual(errors, []);
const compiled = transpile(compileScript(descriptor, { id: "service-workspace-test", inlineTemplate: true }).content);
const registry = {};
vm.runInNewContext(transpile(source("../../../../../../core-js/enums/product/ServiceTypes.ts")), { exports: registry });
const appointment = {};
vm.runInNewContext(transpile(source("../../../../../storefront/product/service/service-appointment.ts")), { exports: appointment, Intl, Date });
const summary = {};
vm.runInNewContext(transpile(source("./service-workspace-summary.ts")), {
  exports: summary,
  require: name => name.endsWith("ServiceTypes") ? registry : name.endsWith("service-appointment") ? appointment : assert.fail(name),
});
const rootOf = node => node.parent ? rootOf(node.parent) : node;
const node = (type, text = "") => ({ type, text, props: {}, style: {}, children: [], parent: null, getRootNode() { return rootOf(this); } });
const renderer = Vue.createRenderer({
  createElement: node,
  createText: text => node("text", text),
  createComment: text => node("comment", text),
  insert(child, parent, anchor = null) {
    if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
    parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, child);
    child.parent = parent;
  },
  remove(child) { if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1); child.parent = null; },
  setText(child, text) { child.text = text; },
  setElementText(child, text) { child.text = text; child.children = []; },
  patchProp(child, key, previous, next) { child.props[key] = next; },
  parentNode: child => child.parent,
  nextSibling: child => child.parent?.children[child.parent.children.indexOf(child) + 1] || null,
});
const settle = async () => { await Vue.nextTick(); await new Promise(setImmediate); await Vue.nextTick(); };
const serialize = value => JSON.parse(JSON.stringify(value));
const find = (entry, predicate) => predicate(entry) ? entry : entry.children.map(child => find(child, predicate)).find(Boolean);
const findAll = (entry, predicate) => [...(predicate(entry) ? [entry] : []), ...entry.children.flatMap(child => findAll(child, predicate))];
const content = entry => [entry.text, ...entry.children.map(content)].join("");
const primitive = name => ({ inheritAttrs: false, setup: (_, { attrs, slots }) => () => Vue.h(name, attrs, slots.default?.()) });
const BASE = "/shop/1/product/3/inventory";
const w = key => `service_design.refined.workspace.${key}`;

async function fixture(t, { view = "", readOnly = false, type = "BOOKING", capacity } = {}) {
  const outputs = { type, timezone: "UTC", disabled: ["2027-01-03"], tasks: [{ title: "Welcome", progress: 0 }], ...(capacity ? { capacity } : {}) };
  const props = Vue.reactive({ shop: { id: 1 }, product: {
    id: 3, shop_id: 1, title: "Test service", quantity: 5, outputs,
  }, readOnly });
  const calls = [];
  const prompts = [];
  const outcomes = [];
  let confirm = true;
  const editor = {
    props: ["product", "disabled"],
    emits: ["navigate"],
    methods: { prepareSave: () => true, markSaved() {}, focusRules() {} },
    render() {
      return Vue.h("service-editor", {
        onChangeTasks: tasks => { this.product.outputs.tasks = tasks; },
        onChangeApproval: approval => { this.product.outputs.capacity = { ...this.product.outputs.capacity, approval }; },
        onMetadata: () => this.$emit("navigate", "metadata"),
        product: this.product, disabled: this.disabled,
      });
    },
  };
  const availability = {
    props: ["product", "readOnly", "busy"],
    emits: ["dirty", "save-quantity", "save-availability"],
    data: () => ({ quantityDraft: null }),
    watch: { "product.quantity"() { this.$emit("dirty", false); } },
    render() {
      return Vue.h("service-availability", {
        onStageQuantity: value => { this.quantityDraft = value; this.$emit("dirty", true); },
        onSaveQuantity: () => this.$emit("save-quantity", this.quantityDraft),
        onSaveDates: disabled => this.$emit("save-availability", { disabled }),
        onSaveCapacity: capacity => this.$emit("save-availability", { capacity }),
        quantity: this.quantityDraft ?? this.product.quantity,
        readOnly: this.readOnly,
      });
    },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    axios: { post: async (url, payload) => {
      calls.push({ url, payload: serialize(payload) });
      assert.ok(outcomes.length, `Unexpected request ${url}`);
      return outcomes.shift()(payload);
    } },
    window: {
      API: {
        POST_PRODUCT_QUANTITY: (shop, id) => `/shops/${shop}/products/${id}/quantity`,
        POST_PRODUCT_SET_OUTPUTS: (shop, id) => `/shops/${shop}/products/${id}/outputs`,
      },
      confirm(message) { prompts.push(message); return confirm; },
      addEventListener() {}, removeEventListener() {},
    },
    require(name) {
      if (name === "vue") return Vue;
      if (name === "vue-router") return Router;
      if (name === "vue-i18n") return { useI18n: () => ({ t: key => key, n: value => String(value), te: key => !key.includes("undefined") }) };
      if (name.endsWith("ServiceTypes")) return registry;
      if (name.endsWith("BProductServiceManage.vue")) return { default: editor };
      if (name.endsWith("BProductServiceAvailability.vue")) return { default: availability };
      if (name.endsWith("SServiceCartRow.vue")) return { default: primitive("storefront-preview") };
      if (name.endsWith("SWidgetButtons.vue")) return { default: primitive("save-bar") };
      if (name.endsWith("BProductServiceConfigAside.vue")) return { default: primitive("config-aside") };
      if (name.endsWith("service-appointment")) return appointment;
      if (name.endsWith("service-workspace-summary")) return summary;
      throw new Error(`Unexpected dependency ${name}`);
    },
  });
  const router = Router.createRouter({ history: Router.createMemoryHistory(), routes: [
    { path: "/shop/:shop_id/product/:product_id/inventory", name: "BPageProductInventory", component: {
      render: () => Vue.h(exports.default, { ...props }),
    } },
    { path: "/shop/:shop_id/product/:product_id/edit", name: "BPageProductEdit", component: primitive("edit-product") },
  ] });
  await router.push(`${BASE}${view}`);
  const app = renderer.createApp({ render: () => Vue.h(Router.RouterView) });
  const failures = [];
  app.config.warnHandler = warning => failures.push(warning);
  app.config.errorHandler = error => failures.push(error);
  app.use(router);
  app.directive("ctrl", {});
  app.config.globalProperties.getCurrentLanguage = () => ({ dir: "ltr", full_locale: "en-US" });
  for (const [component, tag] of [["VBtn", "button"], ["VIcon", "icon"], ["VDialog", "dialog"], ["VCard", "card"], ["VCardText", "card-text"], ["UPrice", "price"]]) {
    app.component(component, primitive(tag));
  }
  const root = node("root"); app.mount(root); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(failures, []); });
  assert.deepEqual(failures, []);
  const buttons = label => findAll(root, entry => entry.type === "button" && (entry.props["aria-label"] ?? content(entry)) === label).map(entry => entry.props);
  return {
    props, router, calls, prompts, outcomes, confirm: allowed => { confirm = allowed; },
    control: type => find(root, entry => entry.type === type)?.props,
    buttons, button: label => buttons(label)[0],
    notice: role => find(root, entry => entry.props.role === role),
    // The section nav: links whose aria-current marks the open tab, and whose click switches it.
    tabs: () => findAll(root, entry => entry.type === "a" && String(entry.props.class).includes("sd-modern-section-nav__item")),
    panel: tab => find(root, entry => entry.props.id === tab.props["aria-controls"]),
  };
}

test("switching Service tabs keeps a separate configuration draft and rebases it onto saved availability", async t => {
  const f = await fixture(t, { view: "?from=products&view=configuration" });
  const original = serialize(f.props.product.outputs);
  const tasks = [{ title: "Send arrival details", progress: 0 }];
  const value = tab => tab.props.id.replace(/^.*-(availability|configuration)-tab$/, "$1");
  const activeTab = () => value(f.tabs().find(tab => tab.props["aria-current"] === "location"));
  const selectTab = async name => { f.tabs().find(tab => value(tab) === name).props.onClick({ preventDefault() {} }); await settle(); };
  assert.deepEqual(f.tabs().map(value), ["availability", "configuration"]);
  assert.deepEqual(f.tabs().map(tab => tab.props.href), [`${BASE}?from=products`, `${BASE}?from=products&view=configuration`]);
  assert.ok(content(f.tabs()[0]).includes(w("availability")));
  assert.ok(content(f.tabs()[1]).includes("service_design.refined.title"));
  for (const tab of f.tabs()) {
    const panel = f.panel(tab);
    assert.equal(panel.props.role, "tabpanel");
    assert.equal(panel.props["aria-labelledby"], tab.props.id);
    assert.equal(panel.style.display === "none", value(tab) !== activeTab());
  }
  assert.equal(activeTab(), "configuration");
  f.control("service-editor").onChangeTasks(tasks);
  await settle();
  assert.equal(f.button(w("save_configuration")).disabled, false);

  await selectTab("availability");
  assert.equal(f.router.currentRoute.value.fullPath, `${BASE}?from=products`);
  assert.equal(activeTab(), "availability");
  f.router.back(); await settle();
  assert.equal(f.router.currentRoute.value.fullPath, `${BASE}?from=products&view=configuration`);
  assert.equal(activeTab(), "configuration");
  assert.deepEqual(serialize(f.control("service-editor").product.outputs.tasks), tasks);
  f.router.forward(); await settle();
  assert.equal(activeTab(), "availability");
  assert.deepEqual(f.prompts, []);
  const disabled = ["2027-01-05"];
  f.outcomes.push(() => ({ data: { success: true, outputs: { ...original, disabled } } }));
  f.control("service-availability").onSaveDates(disabled); await settle();
  assert.deepEqual(f.calls[0], {
    url: "/shops/1/products/3/outputs",
    payload: { outputs: { ...original, disabled }, expected_outputs: JSON.stringify(original) },
  });
  assert.deepEqual(serialize(f.props.product.outputs.tasks), original.tasks);

  await selectTab("configuration");
  assert.equal(f.router.currentRoute.value.fullPath, `${BASE}?from=products&view=configuration`);
  assert.deepEqual(serialize(f.control("service-editor").product.outputs), { ...original, disabled, tasks });
  f.outcomes.push(payload => ({ data: { success: true, outputs: payload.outputs } }));
  f.button(w("save_configuration")).onClick(); await settle();
  assert.deepEqual(f.calls[1].payload, {
    outputs: { ...original, disabled, tasks }, expected_outputs: JSON.stringify({ ...original, disabled }),
  });
  assert.deepEqual(serialize(f.props.product.outputs), { ...original, disabled, tasks });
  assert.equal(f.button(w("save_configuration")).disabled, true);
  f.props.product.outputs = { type: "CHARGE", charge: 10 }; await settle();
  assert.ok(content(f.tabs()[0]).includes("b_product_inventory.stock_tab"));
});

test("quantity zero survives a failed save and read-only actions issue no POST", async t => {
  const f = await fixture(t);
  f.control("service-availability").onStageQuantity(0);
  f.outcomes.push(async () => { throw new Error("offline"); });
  f.control("service-availability").onSaveQuantity(); await settle();
  assert.equal(f.props.product.quantity, 5);
  assert.equal(f.control("service-availability").quantity, 0);
  assert.equal(content(f.notice("alert")), w("save_error"));

  let finishSave;
  f.outcomes.push(() => new Promise(resolve => { finishSave = resolve; }));
  f.control("service-availability").onSaveQuantity(); await settle();
  await f.router.push("/shop/1/product/3/edit#metadata");
  assert.equal(f.router.currentRoute.value.fullPath, BASE);
  f.control("service-availability").onSaveQuantity(); await settle();
  assert.deepEqual(f.calls, Array.from({ length: 2 }, () => ({ url: "/shops/1/products/3/quantity", payload: { quantity: 0 } })));
  finishSave({ data: { success: true, quantity: 0 } }); await settle();
  assert.equal(f.props.product.quantity, 0);
  assert.equal(content(f.notice("status")), w("quantity_saved"));

  f.props.readOnly = true; await settle();
  assert.equal(f.control("service-availability").readOnly, true);
  assert.equal(f.control("service-editor").disabled, true);
  assert.equal(f.button(w("save_configuration")), undefined);
  f.control("service-availability").onStageQuantity(2);
  f.control("service-availability").onSaveQuantity();
  f.control("service-availability").onSaveDates(["2027-01-12"]); await settle();
  assert.equal(f.calls.length, 2);
});

test("capacity settings version-check independently and an approval draft rebases onto new counts", async t => {
  const capacity = { approval: "manual", rooms: [{ id: "room-1", title: "Harbor", capacity: 4 }] };
  const f = await fixture(t, { view: "?view=configuration", capacity });
  const baseline = JSON.stringify(f.props.product.outputs);
  f.control("service-editor").onChangeApproval("automatic"); await settle();
  const open = async name => { f.tabs().find(tab => tab.props.id.endsWith(`-${name}-tab`)).props.onClick({ preventDefault() {} }); await settle(); };
  await open("availability");
  const rooms = [{ id: "room-1", title: "Harbor", capacity: 8, overrides: { "2027-01-10": 0 } }];
  const changed = { approval: "manual", rooms };
  f.outcomes.push(payload => ({ data: { success: true, outputs: payload.outputs } }));
  f.control("service-availability").onSaveCapacity(changed); await settle();
  assert.equal(f.calls[0].payload.expected_outputs, baseline);
  assert.deepEqual(f.calls[0].payload.outputs.capacity, changed);
  assert.deepEqual(serialize(f.control("service-editor").product.outputs.capacity), { approval: "automatic", rooms });
  await open("configuration");
  const latest = JSON.stringify(f.props.product.outputs);
  f.outcomes.push(payload => ({ data: { success: true, outputs: payload.outputs } }));
  f.button(w("save_configuration")).onClick(); await settle();
  assert.equal(f.calls[1].payload.expected_outputs, latest);
  assert.deepEqual(f.calls[1].payload.outputs.capacity, { approval: "automatic", rooms });
  assert.deepEqual(serialize(f.props.product.outputs.capacity), { approval: "automatic", rooms });
  f.props.readOnly = true; await settle();
  f.control("service-availability").onSaveCapacity(null); await settle();
  assert.equal(f.calls.length, 2, "Read-only capacity cannot be changed.");
});

test("a service configuration conflict keeps the draft until confirmed and previews without a basket", async t => {
  const f = await fixture(t, { view: "?view=configuration" });
  const changedTasks = [{ title: "Unsaved arrival message", progress: 0 }];
  f.control("service-editor").onChangeTasks(changedTasks); await settle();
  assert.equal(f.buttons("service_design.refined.preview").length, 1);
  assert.equal(f.control("h1"), undefined, "the parent inventory heading owns the page title");
  f.button("service_design.refined.preview").onClick(); await settle();
  assert.equal(f.control("storefront-preview").basket, undefined);
  assert.deepEqual(serialize(f.control("storefront-preview").product.outputs.tasks), changedTasks);
  f.button("global.actions.close").onClick(); await settle();
  assert.equal(f.control("storefront-preview"), undefined);

  const current = { ...serialize(f.props.product.outputs), disabled: ["2027-01-12"] };
  f.outcomes.push(async () => { throw { response: { status: 409, data: { conflict: true, outputs: current } } }; });
  f.button(w("save_configuration")).onClick(); await settle();
  assert.equal(f.button(w("save_configuration")).disabled, true);
  assert.ok(content(f.notice("alert")).includes(w("conflict")));

  f.confirm(false);
  f.button(w("load_saved")).onClick(); await settle();
  assert.deepEqual(serialize(f.control("service-editor").product.outputs.tasks), changedTasks);
  f.control("service-editor").onMetadata(); await settle();
  assert.equal(f.router.currentRoute.value.fullPath, `${BASE}?view=configuration`);

  f.confirm(true);
  f.button(w("load_saved")).onClick(); await settle();
  assert.deepEqual(serialize(f.props.product.outputs), current);
  assert.deepEqual(serialize(f.control("service-editor").product.outputs), current);
  assert.equal(f.notice("alert"), undefined);
  f.control("service-editor").onMetadata(); await settle();
  assert.equal(f.router.currentRoute.value.fullPath, "/shop/1/product/3/edit#metadata");
});
