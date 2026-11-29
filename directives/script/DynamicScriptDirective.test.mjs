import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";
import ts from "typescript";

const script = ts.transpileModule(
  readFileSync(new URL("./DynamicScriptDirective.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

test("dynamic inline scripts retain their authored type on mount and update", (t) => {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const { window } = new JSDOM("<div></div>", { runScripts: "dangerously", virtualConsole });
  t.after(() => window.close());

  const { document } = window;
  const exports = {};
  vm.runInNewContext(script, { document, exports });
  const directive = exports.default;
  const el = document.body.firstElementChild;
  el.innerHTML = `
    <script>window.classicScriptRuns = (window.classicScriptRuns ?? 0) + 1;</script>
    <script type="module">const sampleProducts = [];</script>
    <script type="application/json">{"example": true}</script>
  `;

  directive.mounted(el, { value: true });
  directive.updated(el, { oldValue: false, value: true });

  assert.deepEqual(
    Array.from(document.head.querySelectorAll("script"), (script) => script.getAttribute("type")),
    [null, "module", "application/json", null, "module", "application/json"],
  );
  assert.equal(window.classicScriptRuns, 2);
  assert.deepEqual(errors, []);
});
