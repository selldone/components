import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compile } from "@vue/compiler-dom";
import { compileScript, parse } from "@vue/compiler-sfc";
import * as Vue from "vue";
import ts from "typescript";

// Product tags dialog + the tags input's dialog mode, with local fakes only (no requests).
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

function sfc(path, context = {}) {
  const { descriptor } = parse(read(path));
  const script = compileScript(descriptor, { id: path });
  const syntax = ts.createSourceFile("c.ts", script.content, ts.ScriptTarget.Latest, true);
  const options = syntax.statements.find(ts.isExportAssignment).expression.getText(syntax);
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(`export default ${options}`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { exports, ...context },
  );
  return { descriptor, component: exports.default };
}

const stubs = { ...Vue, resolveComponent: (name) => ({ name }), resolveDynamicComponent: (name) => ({ name }) };
function nodes(node, found = []) {
  if (Array.isArray(node)) node.forEach((child) => nodes(child, found));
  else if (node && typeof node === "object") {
    found.push(node);
    if (Array.isArray(node.children)) nodes(node.children, found);
    else if (typeof node.children?.default === "function") nodes(node.children.default(), found);
  }
  return found;
}

function dialogFixture({ phone = false, tags = ["gold"] } = {}) {
  const { descriptor, component } = sfc("./BProductTagsDialog.vue", { BProductTagsInput: {} });
  const render = new Function("Vue", compile(descriptor.template.content, { mode: "function", prefixIdentifiers: true }).code)(stubs);
  const emitted = [];
  const flushed = [];
  const state = {
    ...component.data(),
    $: { uid: 7 },
    modelValue: true,
    product: { title: "Fixture product", tags },
    icon: null,
    $t: (key, n) => (typeof n === "number" ? `${key}:${n}` : key),
    $vuetify: { display: { xs: phone } },
    $refs: { input: { saveNow: () => flushed.push(true) } },
    $emit: (name, value) => emitted.push({ name, value }),
  };
  for (const [name, method] of Object.entries(component.methods)) state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed)) Object.defineProperty(state, name, { get: () => getter.call(state) });
  const view = () => nodes(render(state, []));
  return { component, state, emitted, flushed, view };
}

test("desktop opens a 720px dialog, phones a bottom sheet; both keep the autosaving input", () => {
  for (const phone of [false, true]) {
    const f = dialogFixture({ phone });
    const all = f.view();
    const shell = all.find((node) => node.type?.name === (phone ? "v-bottom-sheet" : "v-dialog"));
    assert.ok(shell);
    assert.equal(shell.props["max-width"], "720");
    assert.ok(shell.props.scrollable === "" || shell.props.scrollable === true);
    const input = all.find((node) => node.type?.name === "b-product-tags-input");
    assert.ok(input.props.dialog === "" || input.props.dialog === true);
    input.props.onStatus("saving");
    assert.equal(f.state.status, "saving");
  }
});

test("Close and Done send any pending change, then close", () => {
  const f = dialogFixture();
  const buttons = f.view().filter((node) => node.type?.name === "v-btn");
  assert.equal(buttons.length, 2);
  for (const button of buttons) button.props.onClick();
  assert.equal(f.flushed.length, 2);
  assert.deepEqual(f.emitted, [
    { name: "update:modelValue", value: false },
    { name: "update:modelValue", value: false },
  ]);
});

test("the footer reports idle, saving and saved with the saved tag count", () => {
  const f = dialogFixture({ tags: ["a", "b", "c"] });
  const footer = () => nodes(f.view()).filter((node) => typeof node.children === "string").map((node) => node.children).join(" ");
  assert.match(footer(), /product_tags\.dialog\.status_idle/);
  f.state.status = "saving";
  assert.match(footer(), /product_tags\.dialog\.status_saving/);
  f.state.status = "saved";
  assert.match(footer(), /product_tags\.dialog\.status_saved:3/);
  f.component.watch.modelValue.call(f.state, true);
  assert.equal(f.state.status, "idle");
});

test("the tag artwork is hidden, inert and plays once within four seconds", () => {
  const source = read("./BProductTagsDialog.vue");
  for (const svg of source.match(/<svg[\s\S]*?<\/svg>/g)) {
    assert.match(svg, /aria-hidden="true"/);
    assert.match(svg, /focusable="false"/);
    assert.doesNotMatch(svg, /<(button|a|input|v-btn)\b|@click|href=/);
  }
  const art = source.slice(source.indexOf(".b-product-tags-dialog__art {"), source.indexOf("@keyframes b-tags-pop"));
  const ends = [...art.matchAll(/animation: b-tags-(?:pop|draw|in|glow) ([\d.]+)s(?: ([\d.]+)s)?/g)].map(([, d, delay = 0]) => Number(d) + Number(delay));
  assert.ok(ends.length >= 4);
  assert.ok(Math.max(...ends) <= 4);
  assert.match(source, /prefers-reduced-motion: reduce/);
});

test("tags input dialog mode reports saving, adds recent tags once and flushes on demand", () => {
  let flushed = 0;
  const { component } = sfc("../input/BProductTagsInput.vue", { BProductEditInfoIcon: {}, UChipTag: {} });
  const emitted = [];
  const state = {
    ...component.data(),
    dialog: true,
    modern: false,
    tags: ["gold"],
    cache_items: ["gold", "summer", "gift idea"],
    onChange: Object.assign(() => {}, { flush: () => flushed++ }),
    $emit: (name, value) => emitted.push({ name, value }),
  };
  for (const [name, method] of Object.entries(component.methods)) if (name !== "onChange") state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed)) Object.defineProperty(state, name, { get: () => getter.call(state) });
  assert.deepEqual([...state.recent_tags], ["summer", "gift idea"]); // vm arrays have their own prototype
  state.addTag("summer");
  assert.deepEqual([...state.tags], ["gold", "summer"]);
  assert.equal(state.change, true);
  assert.deepEqual(emitted, [{ name: "status", value: "saving" }]);
  assert.deepEqual([...state.recent_tags], ["gift idea"]);
  state.saveNow();
  assert.equal(flushed, 1);
  assert.equal(state.refined, true);
});

test("dialog copy exists in English and Persian", () => {
  const block = (lang) => {
    const source = read(`../../../../../translate/dashboard/${lang}.ts`).replace(/\r\n/g, "\n");
    const start = source.indexOf("    dialog: {", source.indexOf("\n  product_tags: {"));
    return new Function(`return {${source.slice(start, source.indexOf("\n    },", start) + 7)}}`)().dialog;
  };
  const en = block("en");
  const fa = block("fa");
  assert.deepEqual(Object.keys(fa).sort(), Object.keys(en).sort());
  for (const use of ["search", "landing", "related"]) assert.ok(en[`${use}_title`] && fa[`${use}_body`]);
  assert.equal(en.status_saved.split("|").length, 3);
  assert.equal(fa.status_saved.split("|").length, 3);
});
