import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";
import { parse, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import ts from "typescript";

// Actual SFC with a stub v-intersect and ResizeObserver; geometry comes from a stubbed layout.
// A page that pads the fixed bar more than the normal one (the Theme pill does).
const dom = new JSDOM("<!doctype html><html><head><style>.widget-buttons.-fixed-bottom { padding: 8px; }</style></head><body></body></html>");
for (const key of ["window", "document", "Element", "HTMLElement", "SVGElement", "Node", "getComputedStyle"])
  globalThis[key] = key === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[key];
const Vue = await import("vue");

const source = readFileSync(new URL("./SWidgetButtons.vue", import.meta.url), "utf8");
const { descriptor, errors } = parse(source, { filename: "SWidgetButtons.vue" });
assert.deepEqual(errors, []);
const template = compileTemplate({ source: descriptor.template.content, filename: "SWidgetButtons.vue", id: "swb-test" });
assert.deepEqual(template.errors, []);
const toCommonJs = (code) => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const load = (code) => { const module = { exports: {} }; new Function("module", "exports", "require", toCommonJs(code))(module, module.exports, () => Vue); return module.exports; };
const component = { ...load(descriptor.script.content).default, render: load(template.code).render };
const settle = () => Vue.nextTick();

function mount(props = { autoFixedPosition: true }) {
  let intersect, resize;
  const observers = [];
  globalThis.ResizeObserver = class {
    constructor(callback) { resize = callback; this.disconnected = false; observers.push(this); }
    observe() {} disconnect() { this.disconnected = true; }
  };
  // In-flow geometry of the bar; a fixed bar would report the whole window instead.
  const layout = { left: 300, width: 600, height: 60 };
  const app = Vue.createApp({ render: () => Vue.h(component, props, { default: () => Vue.h("button", "Save") }) });
  app.directive("intersect", { mounted(_, binding) { intersect = binding.value; } });
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  const bar = host.querySelector(".widget-buttons");
  bar.style.marginTop = "16px";
  bar.getBoundingClientRect = () => bar.classList.contains("-fixed-bottom")
    ? { left: 0, width: 1280, height: 60, top: 840 }
    : { ...layout, top: 900 };
  return {
    host, bar, layout, observers,
    get intersect() { return intersect; },
    async see(ratio, top) { intersect.handler(ratio > 0, [{ intersectionRatio: ratio, boundingClientRect: { top } }]); await settle(); },
    async resize() { resize(); await settle(); },
    unmount() { app.unmount(); host.remove(); },
  };
}

test("template, script and scoped style compile; the fixed rule stays below explicit page rules", () => {
  const style = descriptor.styles[0];
  const output = compileStyle({ source: style.content, filename: "SWidgetButtons.vue", id: "data-v-swb", scoped: true, preprocessLang: style.lang });
  assert.deepEqual(output.errors, []);
  assert.match(output.code, /:where\(\.s-widget-buttons\) > div\.widget-buttons\.-fixed-bottom\[data-v-swb\]/);
  assert.match(output.code, /left: var\(--s-widget-buttons-left, 0\)/);
  assert.match(output.code, /transition: none/);
});

test("starts in place and fixes only while its place is below the viewport", async (t) => {
  const f = mount();
  t.after(() => f.unmount());
  assert.deepEqual([...f.intersect.options.threshold], [0.99]);
  assert.equal(f.bar.classList.contains("-fixed-bottom"), false, "No fixed flash before the first observer answer");

  await f.see(0, 900);
  assert.equal(f.bar.classList.contains("-fixed-bottom"), true);
  // The buttons keep their in-flow box (300…900); the extra 8px padding grows outward.
  assert.equal(f.bar.style.getPropertyValue("--s-widget-buttons-left"), "292px", "Keeps the column's left edge");
  assert.equal(f.bar.style.getPropertyValue("--s-widget-buttons-width"), "616px", "Keeps the in-flow width");
  const spacer = () => f.host.querySelector(".s-widget-buttons__placeholder");
  assert.equal(spacer().style.height, "60px", "The place keeps the bar's height");
  assert.equal(spacer().style.marginTop, "16px", "and its margins, so they collapse as before");
  assert.equal(spacer().getAttribute("aria-hidden"), "true");

  await f.see(0.5, 780);
  assert.equal(f.bar.classList.contains("-fixed-bottom"), true, "Partly visible place still shows the fixed bar");

  await f.see(1, 700);
  assert.equal(f.bar.classList.contains("-fixed-bottom"), false);
  assert.equal(spacer(), null);

  await f.see(0.4, -30);
  assert.equal(f.bar.classList.contains("-fixed-bottom"), false, "Scrolled past at the top stays in place");
});

test("a layout change while fixed re-measures the in-flow geometry", async () => {
  const f = mount();
  await f.see(0, 900);
  Object.assign(f.layout, { left: 120, width: 480 });
  await f.resize();
  assert.equal(f.bar.classList.contains("-fixed-bottom"), true, "The measurement does not unfix the bar");
  assert.equal(f.bar.style.getPropertyValue("--s-widget-buttons-left"), "112px");
  assert.equal(f.bar.style.getPropertyValue("--s-widget-buttons-width"), "496px");
  f.unmount();
  assert.equal(f.observers[0].disconnected, true);
});

test("without auto-fixed-position the bar renders plainly", (t) => {
  const f = mount({});
  t.after(() => f.unmount());
  assert.equal(f.intersect, undefined);
  assert.equal(f.observers.length, 0);
  assert.equal(f.host.firstElementChild.className, "s-widget-buttons widget-buttons");
});
