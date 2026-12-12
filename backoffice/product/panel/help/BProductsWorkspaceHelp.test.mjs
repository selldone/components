import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { after } from "node:test";
import { JSDOM } from "jsdom";
import { compile } from "@vue/compiler-dom";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";
import ts from "typescript";

const { window } = new JSDOM();
const globals = ["window", "document", "Element", "SVGElement"];
const previous = globals.map((key) => Object.getOwnPropertyDescriptor(globalThis, key));
for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, value: window[key] });
after(() => {
  window.close();
  globals.forEach((key, index) => previous[index] ? Object.defineProperty(globalThis, key, previous[index]) : delete globalThis[key]);
});
const Vue = await import("vue");

const prefix = "product_panel.workspace.help";
const files = ["./BProductsWorkspaceHelp.vue", "../header/BProductsPanelHeader.vue", "./BProductsGuideScene.vue"].map((name) => {
  const file = new URL(name, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(file, "utf8"));
  assert.deepEqual(errors, []);
  const syntax = ts.createSourceFile(file.pathname, descriptor.script.content, ts.ScriptTarget.Latest, true);
  assert.deepEqual(syntax.parseDiagnostics, []);
  const options = syntax.statements.find(ts.isExportAssignment).expression;
  const section = (name) => options.properties.find((property) => property.name?.getText(syntax) === name)?.initializer.getText(syntax);
  const code = compile(descriptor.template.content, { mode: "function", prefixIdentifiers: true }).code;
  return { file, descriptor, syntax, options, section, code };
});
const [help, header, scene] = files;
header.render = new Function("Vue", "require", header.code)({
  ...Vue,
  resolveComponent: (name) => ({ name }),
  renderSlot: (slots, name, props) => slots[name]?.(props) || [],
}, () => "local-fixture.svg");
const evaluate = (expression, globals = {}) => new Function(...Object.keys(globals), `return (${expression})`)(...Object.values(globals));

function component(source) {
  const exports = {};
  const script = ts.transpileModule(source.descriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: false },
  });
  new Function("exports", "require", script.outputText)(exports, (name) => {
    if (name === "vue") return Vue;
    assert.equal(name, "./BProductsGuideScene.vue", "Guide scenes use no data or service dependencies");
    return { default: Scene };
  });
  return { ...exports.default, render: new Function("Vue", source.code)(Vue) };
}
const Scene = component(scene), Help = component(help);
const messages = Object.fromEntries(["en", "fa"].map((language) => {
  const source = readFileSync(new URL(`../../../../../translate/dashboard/${language}.ts`, import.meta.url), "utf8");
  const syntax = ts.createSourceFile(`${language}.ts`, source, ts.ScriptTarget.Latest, true);
  assert.deepEqual(syntax.parseDiagnostics, []);
  const exports = {};
  new Function("exports", ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(exports);
  return [language, exports.default];
}));
const translated = (language, key) => {
  if (!key.startsWith(prefix)) return key;
  const value = key.split(".").reduce((object, part) => object?.[part], messages[language]);
  assert.equal(typeof value, "string", `Missing ${language} translation: ${key}`);
  assert.ok(value.trim());
  return value;
};
function nodes(value, result = []) {
  if (Array.isArray(value)) value.forEach((node) => nodes(node, result));
  else if (value && typeof value === "object") {
    result.push(value);
    if (Array.isArray(value.children)) nodes(value.children, result);
    else if (typeof value.children?.default === "function") nodes(value.children.default(), result);
  }
  return result;
}
const name = (node) => typeof node.type === "string" ? node.type : node.type?.name;
const text = (node) => nodes(node).map((child) => typeof child.children === "string" ? child.children : "").join(" ");

// Only the Vuetify shells are substituted. Mount the actual tabs, handlers, refs and scene.
function fixture(t, language = "en", width = 1280) {
  const host = document.createElement("div");
  document.body.append(host);
  const errors = [], emitted = [], open = Vue.ref(true), user = Vue.ref(null);
  const native = { ref: Vue.ref(null), onClick: () => { open.value = true; }, "aria-haspopup": "dialog" };
  const app = Vue.createApp({
    render: () => Vue.h(Help, {
      modelValue: open.value,
      "onUpdate:modelValue": (value) => emitted.push(value),
    }, { activator: ({ props }) => Vue.h("button", props, "Guide") }),
  });
  const f = { host, emitted, open, native, user };
  app.component("v-dialog", {
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      f.dialog = attrs;
      return () => Vue.h("div", [slots.activator({ props: native }), slots.default()]);
    },
  });
  for (const [component, tag] of Object.entries({ "v-card": "div", "v-icon": "span", "v-btn": "button", "v-tooltip": "span" })) {
    app.component(component, { setup: (_, { slots }) => () => Vue.h(tag, slots.default?.()) });
  }
  app.config.globalProperties.$vuetify = { locale: { isRtl: language === "fa" }, display: { width } };
  // USER is installed globally by the components plugin. Only its appearance preference is needed.
  app.config.globalProperties.USER = () => user.value;
  app.config.globalProperties.$t = (key) => translated(language, key);
  app.config.globalProperties.$n = (value) => value.toLocaleString(language);
  app.config.errorHandler = app.config.warnHandler = (error) => errors.push(error);
  t.after(() => {
    app.unmount();
    host.remove();
    assert.deepEqual(errors, []);
  });
  app.mount(host);
  return f;
}

test("native fullscreen dialog remains controlled and forwards close without changing the prop", async (t) => {
  assert.equal(Help.props.modelValue.type, Boolean);
  assert.equal(Help.props.modelValue.default, false);
  assert.deepEqual(Help.emits, ["update:modelValue"]);
  const { host, dialog, open, emitted, user } = fixture(t);
  assert.equal(dialog.theme, undefined);
  user.value = { preferences: { dark: true } };
  await Vue.nextTick();
  assert.equal(dialog.theme, "dark");
  user.value.preferences.dark = false;
  await Vue.nextTick();
  assert.equal(dialog.theme, undefined);
  assert.equal(dialog["model-value"], true);
  assert.ok(Object.hasOwn(dialog, "fullscreen"));
  assert.ok(!Object.hasOwn(dialog, "persistent"), "Keep native Escape and backdrop dismissal");
  const heading = host.querySelector("h1"), scroll = host.querySelector('[role="region"]');
  assert.equal(dialog["aria-labelledby"], heading.id);
  assert.equal(scroll.tabIndex, 0);
  assert.equal(scroll.getAttribute("aria-labelledby"), heading.id);
  dialog["onUpdate:modelValue"](false);
  host.querySelector('button[aria-label="global.actions.close"]').click();
  assert.deepEqual(emitted, [false, false]);
  assert.equal(dialog["model-value"], true, "Only the owning parent changes the controlled state");
  open.value = false;
  await Vue.nextTick();
  assert.equal(dialog["model-value"], false);
});

test("activator forwards the native event and ref used for keyboard opening and focus return", async (t) => {
  const { native, host, open, dialog } = fixture(t);
  open.value = false;
  await Vue.nextTick();
  const button = host.querySelector('button[aria-haspopup="dialog"]');
  assert.ok(button);
  assert.equal(native.ref.value, button);
  button.click();
  await Vue.nextTick();
  assert.equal(dialog["model-value"], true);
});

test("modern header alone launches help while native add, preferences and center slot keep their contracts", () => {
  assert.deepEqual(evaluate(header.section("emits")), ["update:showDeletes", "update:showVendors", "update:showNotes", "click:addProduct", "click:addCategory", "update:tableMode"]);
  const toggleGetter = header.options.properties.find((property) => property.name?.getText(header.syntax) === "computed")
    .initializer.properties.find((property) => property.name?.getText(header.syntax) === "toggles");
  const toggles = evaluate(`({${toggleGetter.getText(header.syntax)}}).toggles`);
  for (const modern of [false, true]) for (const tableMode of [false, true]) for (const vendor of [false, true]) {
    const emitted = [], center = Vue.h("span", { "data-center": "queue" });
    const state = { ...evaluate(header.section("data"), { ShopPublicFeedApi: [] })(), modern, tableMode,
      IS_VENDOR_PANEL: vendor, IS_MARKETPLACE: false, CAN_ADD_PRODUCT: true, CAN_ADD_CATEGORY: true,
      service_google_sheet: null, available_api_feeds: [], SUB_TOOLBAR_CONFIG: {}, shop: { id: 1 },
      $slots: { center: () => center }, getShopImagePath: () => "local-fixture.svg", $t: (key) => key,
      $emit: (...args) => emitted.push(args), showAdvancedOptions() {} };
    state.$props = state;
    state.toggles = toggles.call(state);
    const rendered = nodes(header.render(state, []));
    const launcher = rendered.filter((node) => name(node) === "b-products-workspace-help");
    assert.equal(launcher.length, Number(modern));
    assert.ok(rendered.includes(center));
    if (modern) {
      assert.equal(launcher[0].props.modelValue, false);
      launcher[0].props["onUpdate:modelValue"](true);
      assert.equal(state.workspace_help, true);
      const native = { ref: Vue.ref(null), onClick() {}, "aria-haspopup": "dialog" };
      const button = nodes(launcher[0].children.activator({ props: native })).find((node) => name(node) === "v-btn");
      assert.equal(button.props.onClick, native.onClick);
      assert.equal(button.props.ref, native.ref);
      assert.ok(text(button).includes(`${prefix}.open`));
    }
    const add = rendered.filter((node) => ["v-btn", "u-button-circle"].includes(name(node)) && node.props?.onClick &&
      (node.props.key === "it1" || node.props.key === "it2" || /workspace\.add_(product|category)/.test(text(node))));
    assert.equal(add.length, !modern || tableMode ? 2 : 0);
    add.forEach((node) => node.props.onClick());
    assert.deepEqual(emitted, add.length ? [["click:addProduct"], ["click:addCategory"]] : []);
    const preferences = rendered.filter((node) => name(node) === "v-btn-toggle");
    assert.equal(preferences.length, state.toggles.length);
    preferences.forEach((node, index) => {
      node.props["onUpdate:modelValue"](true);
      assert.deepEqual(emitted.at(-1), [`update:${state.toggles[index].emitKey}`, true]);
    });
  }
});

const topics = ["create", "photos", "stock", "sorting", "categories", "bulk", "importing", "filters", "status"];

test("each tab presents one localized lesson, its steps, caption and tip", async (t) => {
  for (const language of ["en", "fa"]) {
    const { host, emitted } = fixture(t, language);
    const copy = messages[language].product_panel.workspace.help;
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    assert.equal(tabs.length, topics.length);
    assert.equal(new Set(tabs.map((tab) => tab.id)).size, topics.length);
    assert.equal(host.querySelector(".b-products-help").dir, language === "fa" ? "rtl" : "ltr");
    assert.equal(host.querySelector('[role="tablist"]').getAttribute("aria-label"), copy.topics);
    for (const [index, topic] of topics.entries()) {
      const tab = tabs[index], lesson = copy[topic];
      assert.ok(tab.textContent.includes(lesson.label));
      if (index) {
        host.querySelector('[role="region"]').scrollTop = 320;
        tab.click();
        await Vue.nextTick();
        assert.equal(host.querySelector('[role="region"]').scrollTop, 0);
      }
      assert.equal(host.querySelectorAll('[role="tabpanel"]').length, 1);
      const panel = host.querySelector('[role="tabpanel"]');
      assert.equal(panel.dir, language === "fa" ? "rtl" : "ltr");
      assert.equal(panel.getAttribute("aria-labelledby"), tab.id);
      for (const item of tabs) {
        assert.equal(item.getAttribute("aria-controls"), panel.id);
        assert.equal(item.getAttribute("aria-selected"), String(item === tab));
        assert.equal(item.getAttribute("aria-current"), item === tab ? "location" : null);
        assert.equal(item.tabIndex, item === tab ? 0 : -1);
      }
      assert.equal(panel.querySelector("h2").textContent, lesson.title);
      const caption = panel.querySelector("figcaption");
      assert.equal(caption.textContent, lesson.caption);
      assert.equal(caption.closest('[aria-hidden="true"]'), null);
      if (language === "fa") assert.match(caption.textContent, /[\u0600-\u06ff]/);
      const steps = panel.querySelectorAll("ol > li");
      assert.equal(steps.length, 3);
      steps.forEach((step, i) => {
        assert.equal(step.querySelector("h3").textContent, lesson[`step${i + 1}`]);
        assert.equal(step.querySelector("p").textContent, lesson[`body${i + 1}`]);
      });
      assert.ok(panel.textContent.includes(lesson.tip));
      assert.ok(host.textContent.includes(copy.permission_note));
      assert.equal(panel.querySelectorAll(".b-products-help__stage").length, 1);
      const stage = panel.querySelector(".b-products-help__stage");
      for (const label of [lesson.result, lesson.gallery, lesson.after].filter(Boolean)) {
        assert.ok(stage.textContent.includes(label), `Missing ${topic} result in ${language}`);
      }
      checkArtwork(stage);
    }
    assert.deepEqual(emitted, []);
  }
});

test("Next and directional keys follow the current tab and keep it reachable on narrow screens", async (t) => {
  for (const language of ["en", "fa"]) for (const width of [1280, 390]) {
    const { host, emitted } = fixture(t, language, width);
    const list = host.querySelector('[role="tablist"]'), tabs = [...list.querySelectorAll('[role="tab"]')];
    const vertical = width === 1280, rtl = language === "fa";
    assert.equal(list.getAttribute("aria-orientation"), vertical ? "vertical" : "horizontal");
    let scrolled;
    tabs.forEach((tab) => { tab.scrollIntoView = () => { scrolled = tab; }; });
    const check = async (index) => {
      await Vue.nextTick();
      assert.equal(document.activeElement, tabs[index]);
      assert.equal(list.querySelector('[aria-selected="true"]'), tabs[index]);
      if (!vertical) assert.equal(scrolled, tabs[index]);
    };
    const press = async (key, index) => {
      const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      document.activeElement.dispatchEvent(event);
      assert.equal(event.defaultPrevented, index !== undefined);
      if (index !== undefined) await check(index);
    };
    tabs[0].focus();
    await press(vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight", 1);
    await press(vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft", 0);
    await press("End", tabs.length - 1);
    await press("Home", 0);
    await press("Escape");
    await press("Tab");
    for (let i = 1; i <= tabs.length; i++) {
      const next = host.querySelector(".b-products-help__next");
      assert.ok(next.textContent.includes(messages[language].product_panel.workspace.help[topics[i % tabs.length]].label));
      next.click();
      await check(i % tabs.length);
    }
    assert.deepEqual(emitted, []);
  }
});

function checkArtwork(stage) {
  assert.equal(stage.getAttribute("aria-hidden"), "true");
  assert.equal(stage.querySelector("form, button, input, select, textarea, a, iframe, video, audio, img, image, [role=button], [to], [tabindex], [contenteditable], [aria-live]"), null);
  const icons = stage.querySelectorAll("svg");
  assert.ok(icons.length);
  for (const icon of icons) assert.equal(icon.getAttribute("focusable"), "false");
  for (const action of stage.querySelectorAll(".sd-modern-illustration__action")) {
    assert.ok(["span", "div"].includes(action.localName));
  }
  for (const link of stage.querySelectorAll("[href]")) {
    assert.equal(link.localName, "use");
    const id = link.getAttribute("href");
    assert.match(id, /^#[\w-]+$/);
    assert.ok([...stage.querySelectorAll("[id]")].some((node) => `#${node.id}` === id), "Only local SVG symbols are allowed");
  }
}

test("artwork has no event handlers or business data and all guide keys exist in both languages", () => {
  assert.deepEqual(Object.keys(Help.props), ["modelValue"]);
  assert.deepEqual(Object.keys(Scene.props), ["topic"]);
  for (const node of nodes(scene.descriptor.template.ast)) {
    for (const prop of node.props || []) {
      const attribute = prop.name === "bind" ? prop.arg?.content : prop.name;
      assert.doesNotMatch(attribute, /^(on|html$|model$)/i, "Artwork cannot dispatch business actions");
    }
  }
  const keys = (object, parent = "") => Object.entries(object).flatMap(([key, value]) => typeof value === "string" ? [`${parent}${key}`] : keys(value, `${parent}${key}.`));
  assert.deepEqual(keys(messages.en.product_panel.workspace.help).sort(), keys(messages.fa.product_panel.workspace.help).sort());
  for (const key of keys(messages.en.product_panel.workspace.help)) {
    translated("en", `${prefix}.${key}`);
    translated("fa", `${prefix}.${key}`);
  }
});

test("the price illustration sorts the same three fictional products instead of filtering one out", async (t) => {
  for (const language of ["en", "fa"]) {
    const { host } = fixture(t, language);
    host.querySelectorAll('[role="tab"]')[topics.indexOf("sorting")].click();
    await Vue.nextTick();
    const stage = host.querySelector(".b-products-help__stage");
    const prices = ["before", "after"].map((step) => {
      const label = translated(language, `${prefix}.sorting.${step}`);
      const group = [...stage.querySelectorAll("strong")].find((item) => item.textContent.trim() === label).parentElement;
      const values = [...group.querySelectorAll("bdi")].filter((item) => /^\$\d+$/.test(item.textContent.trim()));
      assert.equal(values.length, 3);
      return values.map((price) => {
        assert.equal(price.dir, "ltr");
        return Number(price.textContent.trim().slice(1));
      });
    });
    assert.notDeepEqual(prices[0], prices[0].toSorted((a, b) => a - b));
    assert.deepEqual(prices[1], prices[0].toSorted((a, b) => a - b));
  }
});

test("actual SFC scripts, complete templates and scoped Sass compile without a production build", async () => {
  for (const { descriptor, file } of files) {
    const script = compileScript(descriptor, { id: "products-help-test" });
    const output = ts.transpileModule(script.content, { reportDiagnostics: true, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    assert.deepEqual(output.diagnostics, []);
    const template = compileTemplate({
      source: descriptor.template.content, filename: file.pathname, id: "products-help-test",
      compilerOptions: { bindingMetadata: script.bindings }, transformAssetUrls: { includeAbsolute: true },
    });
    assert.deepEqual(template.errors, []);
    for (const style of descriptor.styles) {
      const css = await compileStyleAsync({ source: style.content, filename: file.pathname, id: "products-help-test", scoped: style.scoped, preprocessLang: style.lang });
      assert.deepEqual(css.errors, []);
    }
  }
});

test("illustrations finish within four seconds and reduced motion retains the complete static story", async () => {
  const css = await compileStyleAsync({ source: scene.descriptor.styles[0].content, filename: scene.file.pathname, id: "products-help-motion-test", scoped: true, preprocessLang: "scss" });
  assert.deepEqual(css.errors, []);
  const durations = [], delays = [], endings = [];
  const seconds = (value) => [...value.matchAll(/([\d.]+)(ms|s)\b/g)].map((match) => Number(match[1]) / (match[2] === "ms" ? 1000 : 1));
  css.rawResult.root.walkDecls("animation", (declaration) => {
    if (declaration.value === "none") return;
    assert.doesNotMatch(declaration.value, /\binfinite\b/);
    for (const token of declaration.value.split(/\s+/)) if (/^\d+(\.\d+)?$/.test(token)) assert.equal(Number(token), 1, "The illustration does not repeat");
    const times = seconds(declaration.value);
    assert.ok(times.length > 0, "Owned CSS motion must have a bounded duration");
    durations.push(times[0]);
    delays.push(times[1] || 0);
  });
  css.rawResult.root.walkDecls("animation-duration", (declaration) => durations.push(...seconds(declaration.value)));
  css.rawResult.root.walkDecls("animation-delay", (declaration) => delays.push(...seconds(declaration.value)));
  css.rawResult.root.walkDecls("animation-iteration-count", (declaration) => assert.equal(Number(declaration.value), 1));
  assert.ok(durations.length > 0);
  assert.ok(Math.max(...durations) + Math.max(0, ...delays) <= 4);
  css.rawResult.root.walkAtRules("keyframes", (rule) => {
    const final = rule.nodes.find((frame) => frame.selector?.split(",").some((selector) => /^(100%|to)$/.test(selector.trim())));
    assert.ok(final, "Each story must finish on a deliberate complete frame");
    const values = Object.fromEntries(final.nodes.filter((node) => node.type === "decl").map((node) => [node.prop, node.value]));
    if (values.opacity) assert.equal(Number(values.opacity), 1);
    assert.notEqual(values.visibility, "hidden");
    assert.notEqual(values.display, "none");
    endings.push(values);
  });
  assert.ok(endings.length > 0);
  const reduced = [];
  css.rawResult.root.walkAtRules("media", (rule) => {
    if (/prefers-reduced-motion\s*:\s*reduce/.test(rule.params)) rule.walkDecls((declaration) => reduced.push([declaration.prop, declaration.value]));
  });
  assert.ok(reduced.some(([property, value]) => property === "animation" && value === "none"));
  // Stopping CSS motion reveals the base artwork; opacity must not leave any result in an intermediate hidden frame.
  css.rawResult.root.walkDecls("opacity", (declaration) => {
    for (let parent = declaration.parent; parent; parent = parent.parent) if (parent.type === "atrule" && /keyframes$/.test(parent.name)) return;
    assert.ok(Number(declaration.value) > 0, "The static artwork remains visible when animation is disabled");
  });
});
