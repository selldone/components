import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import { JSDOM } from "jsdom";
import ts from "typescript";

test("overlapping galleries keep Muuri items and layout events in their own grid", async (t) => {
  const dom = new JSDOM('<div id="app"></div>', { pretendToBeVisual: true });
  t.after(() => dom.window.close());
  for (const key of ["window", "document", "Element", "HTMLElement", "SVGElement"]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  const require = createRequire(import.meta.url);
  const { createApp, h, nextTick, ref } = require("vue");
  const file = new URL("./SGridDraggableView.vue", import.meta.url);
  const { descriptor, errors } = parse(readFileSync(file, "utf8"));
  assert.deepEqual(errors, []);
  const template = compileTemplate({ source: descriptor.template.content, filename: file.pathname, id: "grid" });
  assert.deepEqual(template.errors, []);
  const exports = {};
  vm.runInNewContext(ts.transpile(descriptor.script.content + "\n" + template.code, {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  }), { exports, require, document });
  const Grid = { ...exports.default, render: exports.render };
  const visible = ref(true), grids = {}, orders = {}, destroyed = [];
  const gallery = (name) => h(Grid, {
    key: name,
    onGridCreated: (grid) => { grids[name] = grid; },
    onLayoutEnd: (items) => { orders[name] = items.map(item => item.getElement().textContent); },
    onDestroy: () => destroyed.push(name),
  }, () => [1, 2].map(n => h("div", { class: "item-grid" }, [h("span", name + n)])));
  const app = createApp({ render: () => [gallery("a"), visible.value && gallery("b")] });
  app.mount("#app");
  try {
    assert.notEqual(grids.a.getElement(), grids.b.getElement());
    grids.a.move(0, 1, { layout: "instant" });
    assert.deepEqual(orders.a, ["a2", "a1"]);
    assert.equal(orders.b, undefined);
    visible.value = false;
    await nextTick();
    assert.deepEqual(destroyed, ["b"]);
    assert.equal(grids.b.getItems().length, 0);
    grids.a.move(1, 0, { layout: "instant" });
    assert.deepEqual(orders.a, ["a1", "a2"]);
  } finally {
    app.unmount();
  }
  assert.deepEqual(destroyed, ["b", "a"]);
});
