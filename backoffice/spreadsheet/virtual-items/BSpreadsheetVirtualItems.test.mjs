import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as Vue from "vue";
import ts from "typescript";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

// Real SFC + real SpreadsheetMixin, with Papa, the Excel converter and children stubbed.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const plain = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { await Vue.nextTick(); await new Promise(setImmediate); await Vue.nextTick(); };
const enabled = (value) => !(value === true || value === "");
const transpile = (source) => ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, ignoreDeprecations: "6.0", module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
function evaluate(source, require, globals = {}) {
  const result = transpile(source); assert.deepEqual(result.diagnostics, []);
  const exports = {};
  vm.runInNewContext(result.outputText, { exports, require, console: { log() {} }, ...globals });
  return exports;
}

const source = read("./BSpreadsheetVirtualItems.vue");
const { descriptor, errors } = parse(source, { filename: "BSpreadsheetVirtualItems.vue" }); assert.deepEqual(errors, []);
const script = compileScript(descriptor, { id: "virtual-items-sheet-test" });
const template = compileTemplate({ source: descriptor.template.content, filename: "BSpreadsheetVirtualItems.vue", id: "virtual-items-sheet-test", compilerOptions: { bindingMetadata: script.bindings, hoistStatic: false } });
assert.deepEqual(template.errors, []);
const helpers = evaluate(read("../../product/virtual/item/importer/VirtualItemsImport.ts"), () => ({}));

const packs = Object.fromEntries(["en", "fa"].map((language) => {
  const file = ts.createSourceFile(`${language}.ts`, read(`../../../../translate/dashboard/${language}.ts`), ts.ScriptTarget.Latest, true);
  const importer = file.statements.find(ts.isExportAssignment).expression.properties.find((property) => property.name?.getText(file) === "importer").initializer;
  const workspace = importer.properties.find((property) => property.name?.getText(file) === "virtual_items_workspace").initializer;
  return [language, new Function(`return (${workspace.getText(file)})`)()];
}));
const PREFIX = "importer.virtual_items_workspace.";
const translate = (language) => (key, named = {}, plural) => {
  if (!key.startsWith(PREFIX)) return key;
  const value = key.replace(PREFIX, "").split(".").reduce((current, part) => current?.[part], packs[language]);
  assert.equal(typeof value, "string", `Missing ${language} virtual items copy: ${key}`);
  const forms = value.split(" | ");
  const text = typeof plural !== "number" ? value : forms.length === 3 ? forms[Math.min(plural, 2)] : forms[plural === 1 ? 0 : 1];
  return text.replace(/\{(\w+)\}/g, (_, name) => String(named[name] ?? `{${name}}`));
};

const element = (type, text = "") => ({ type, text, props: {}, style: {}, children: [], parent: null });
const remove = (node) => { if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1); node.parent = null; };
const renderer = Vue.createRenderer({
  createElement: (type) => element(type), createText: (text) => element("text", text), createComment: (text) => element("comment", text),
  insert(node, parent, anchor = null) { remove(node); const index = anchor ? parent.children.indexOf(anchor) : -1; parent.children.splice(index < 0 ? parent.children.length : index, 0, node); node.parent = parent; },
  remove, setText(node, text) { node.text = text; }, setElementText(node, text) { node.text = text; node.children = []; },
  patchProp(node, key, previous, next) { node.props[key] = next; }, parentNode: (node) => node.parent,
  nextSibling: (node) => node.parent?.children[node.parent.children.indexOf(node) + 1] || null,
});
const stub = (name) => ({ name, inheritAttrs: false, setup: (_, { attrs, slots }) => () => Vue.h(name, attrs, [slots.default?.()]) });
const descendants = (node) => [node, ...node.children.flatMap(descendants)];
const text = (node) => (node.type === "comment" ? "" : node.text + node.children.map(text).join(" "));
const squash = (value) => value.replace(/\s+/g, " ").trim();
const words = (node) => (node.type === "comment" || node.type === "v-icon" || node.type === "svg" ? "" : node.text + node.children.map(words).join(" "));
const classes = (node) => Vue.normalizeClass(node.props.class).split(/\s+/);
const hidden = (node) => { for (let current = node; current; current = current.parent) if (current.style?.display === "none") return true; return false; };

const outputs = [
  { name: "license_key", title: "License key", type: null },
  { name: "edition", title: "Edition", type: "select", selects: ["Standard", "Pro"] },
];
const HEADER = ["license_key", "edition"];

async function fixture(t, { modern = true, canSelectFile = true, language = "en" } = {}) {
  const calls = { parses: [], conversions: [], notices: [], emitted: [], errors: [], warnings: [] };
  const Papa = {
    parse(file, config) {
      calls.parses.push(file);
      // A converted Excel file arrives as CSV text; a picked file carries its rows in this fixture.
      const data = typeof file === "string" ? file.split("\n").map((line) => line.split(",")) : file.rows;
      if (data === "broken") config.error(new Error("broken"));
      else config.complete({ data: plain(data), errors: [], meta: {} }, file);
    },
  };
  const notice = (method) => (...args) => calls.notices.push({ method, args });
  const dependency = (name) => {
    if (name === "vue") return Vue;
    if (name === "papaparse") return Papa;
    if (name.includes("NotificationService")) return { default: { showSuccessAlert: notice("success"), showErrorAlert: notice("error"), showLaravelError: notice("laravel") } };
    if (name.includes("SpreadsheetMixin")) return { default: Mixin };
    if (name.includes("VirtualItemsImport")) return helpers;
    if (name.endsWith("BSpreadsheet.vue")) return { default: Sheet };
    if (name.endsWith(".vue")) return { default: stub(name.split("/").at(-1).replace(".vue", "").replace(/([A-Z])/g, "-$1").replace(/^-/, "").toLowerCase()) };
    if (name.endsWith(".svg")) return { default: name };
    if (name.includes("FileFormatConverterOnline")) return { FileFormatConverterOnline: { ConvertToCsv(vue, shopId, file, callback) { return new Promise((resolve) => calls.conversions.push({ shopId, file, finish(data) { callback(data); resolve(); } })); } } };
    if (name.includes("TemporaryDataHelper")) return { TemporaryDataHelper: { Get: () => null, Set() {}, Clear() {} } };
    throw new Error(`Unexpected spreadsheet dependency: ${name}`);
  };
  const Sheet = {
    name: "BSpreadsheet", inheritAttrs: false, props: ["cols", "headers", "items", "modern", "styler"],
    methods: { goFirst() {}, showPagedData() {} },
    render() { return Vue.h("b-spreadsheet", { ...this.$attrs, items: this.items, headers: this.headers }); },
  };
  const Mixin = evaluate(read("../mixins/SpreadsheetMixin.ts"), dependency).default;
  const component = evaluate(descriptor.script.content, dependency).default;
  const { render } = evaluate(template.code, dependency);
  let state;
  const compiled = { ...component, render(...args) { state = this; return render.apply(this, args); } };
  const product = Vue.reactive({ id: 7, shop_id: 42, outputs });
  const props = Vue.reactive({ modern, canSelectFile });
  const listen = (name) => (value) => calls.emitted.push([name, value]);
  const app = renderer.createApp({ render: () => Vue.h(compiled, { product, modern: props.modern, canSelectFile: props.canSelectFile,
    "onUpdate:valid": listen("valid"), "onUpdate:totalItems": listen("total"), "onUpdate:converting": listen("converting"),
    "onUpdate:fileName": listen("fileName"), "onUpdate:headers": listen("headers") }) });
  Object.assign(app.config.globalProperties, { $t: translate(language), $n: (value) => String(value), numeralFormat: (value) => `${value} B`,
    $route: { params: { shop_id: "42" }, matched: [] } });
  app.config.errorHandler = (error) => calls.errors.push(error); app.config.warnHandler = (warning) => calls.warnings.push(warning);
  for (const match of template.code.matchAll(/_resolveComponent\("([^"]+)"\)/g)) app.component(match[1], stub(match[1]));
  const host = element("root"); app.mount(host); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(calls.errors, []); assert.deepEqual(calls.warnings, []); });
  const all = () => descendants(host);
  const nodes = (name) => all().filter((node) => node.type === name);
  const byClass = (name) => all().filter((node) => node.props.class && classes(node).includes(name));
  const last = (name) => calls.emitted.filter(([event]) => event === name).at(-1)?.[1];
  const pick = async (file) => { state.selectFile(file); await settle(); };
  return { get state() { return state; }, calls, props, product, nodes, byClass, last, pick, copy: packs[language] };
}
const fileText = (f) => squash(words(f.byClass("b-spreadsheet-virtual-items__file-text")[0]));

test("modern drop zone: picker formats, and nothing opens while selection is locked", async (t) => {
  const f = await fixture(t, { canSelectFile: false });
  const drop = f.byClass("b-spreadsheet-virtual-items__drop")[0];
  assert.ok(classes(drop).includes("-disabled"));
  assert.match(squash(words(drop)), new RegExp(`${f.copy.drop_title} ${f.copy.file_formats}`));
  assert.equal(enabled(f.nodes("v-btn")[0].props.disabled), false);
  assert.equal(f.nodes("input")[0].props.accept, ".csv,.xls,.xlsx");
  assert.equal(f.nodes("v-file-input").length, 0, "The legacy input stays out of the modern layout");
  assert.equal(hidden(f.nodes("b-spreadsheet")[0]), true, "No preview before a file");
  f.props.canSelectFile = true; await settle();
  assert.equal(enabled(f.nodes("v-btn")[0].props.disabled), true);
});

test("a CSV loads its rows, skips blank rows and reports them", async (t) => {
  const f = await fixture(t);
  const rows = [HEADER, ["DEMO-1", "Pro"], ["", " "], ["DEMO-2", "Standard"], ["", ""], [""]];
  await f.pick({ name: "licenses.csv", size: 1536, rows });
  assert.deepEqual(plain(f.state.items), [["DEMO-1", "Pro"], ["DEMO-2", "Standard"]]);
  assert.equal(f.last("total"), 2); assert.equal(f.last("valid"), true);
  assert.deepEqual(plain(f.last("headers")), HEADER); assert.equal(f.last("fileName"), "licenses.csv");
  // The trailing line break ([""]) is not counted as a skipped row.
  assert.equal(fileText(f), "licenses.csv 1536 B · 2 items · 2 blank rows skipped");
  assert.equal(f.nodes("b-spreadsheet-virtual-items-file-art").at(-1).props.badge, "check");
  assert.equal(hidden(f.nodes("b-spreadsheet")[0]), false);
  // The rows sent for import are the loaded (editable) rows, header first, in chunks.
  const chunks = [];
  assert.equal(await f.state.generateItemsJson(async (values, progress, end) => chunks.push([plain(values), progress, end]), 1, 0, () => assert.fail("valid")), true);
  assert.deepEqual(chunks, [[[HEADER, ["DEMO-1", "Pro"]], 50, false], [[HEADER, ["DEMO-2", "Standard"]], 100, true]]);
});

test("missing columns and empty files explain the problem and hide the preview", async (t) => {
  const f = await fixture(t);
  await f.pick({ name: "keys.csv", size: 10, rows: [["license_key", "Edition"], ["DEMO-1", "Pro"]] });
  const problem = f.byClass("-problem")[0];
  assert.equal(problem.props.role, "alert");
  assert.equal(squash(words(problem)), "The header row does not match the output form. Missing column: edition.");
  assert.equal(f.last("valid"), false); assert.equal(hidden(f.nodes("b-spreadsheet")[0]), true);
  assert.equal(f.nodes("b-spreadsheet-virtual-items-file-art").at(-1).props.badge, "alert");

  await f.pick({ name: "empty.csv", size: 2, rows: [] });
  assert.match(squash(words(f.byClass("-problem")[0])), /Missing columns: license_key, edition\./);

  await f.pick({ name: "header-only.csv", size: 20, rows: [HEADER, ["", ""]] });
  assert.equal(squash(words(f.byClass("-problem")[0])), f.copy.empty_file);
  assert.equal(f.last("valid"), true); assert.equal(f.last("total"), 0);
});

test("an Excel file converts with its own name, and Remove returns to the picker", async (t) => {
  const f = await fixture(t);
  await f.pick({ name: "Keys.XLSX", size: 4096 });
  assert.equal(f.last("converting"), true); assert.equal(f.last("fileName"), "Keys.XLSX");
  assert.equal(f.nodes("b-spreadsheet-conversion-progress")[0].props.filename, "Keys.XLSX");
  assert.equal(f.byClass("b-spreadsheet-virtual-items__file").length, 0);
  f.calls.conversions[0].finish("license_key,edition\nDEMO-9,Pro"); await settle();
  assert.equal(f.last("converting"), false);
  assert.equal(fileText(f), "Keys.XLSX 4096 B · converted from Excel · 1 item");

  f.byClass("b-spreadsheet-virtual-items__remove")[0].props.onClick(); await settle();
  assert.equal(f.last("fileName"), null); assert.equal(f.last("headers"), null); assert.equal(f.last("total"), 0);
  assert.equal(f.byClass("b-spreadsheet-virtual-items__drop").length, 1);
});

test("an unreadable file goes back to the picker instead of reading forever", async (t) => {
  const f = await fixture(t);
  await f.pick({ name: "broken.csv", size: 1, rows: "broken" });
  assert.equal(f.state.file, null); assert.equal(f.last("valid"), false);
  assert.equal(f.byClass("b-spreadsheet-virtual-items__drop").length, 1);
  assert.deepEqual(f.calls.notices.at(-1), { method: "error", args: [null, "Parsing error!"] });
});

test("legacy layout keeps its file input and always shows the sheet", async (t) => {
  const f = await fixture(t, { modern: false });
  assert.equal(f.nodes("v-file-input").length, 1);
  assert.equal(f.byClass("b-spreadsheet-virtual-items__drop").length, 0);
  await f.pick({ name: "keys.csv", size: 10, rows: [HEADER, ["DEMO-1", "Pro"], ["", ""]] });
  assert.equal(f.last("total"), 1);
  assert.equal(hidden(f.nodes("b-spreadsheet")[0]), false);
});

test("Persian copy renders the file row", async (t) => {
  const f = await fixture(t, { language: "fa" });
  await f.pick({ name: "licenses.csv", size: 8, rows: [HEADER, ["DEMO-1", "Pro"], ["", ""]] });
  assert.equal(fileText(f), `licenses.csv 8 B · ${f.copy.items_count.split(" | ")[1].replace("{count}", "1")} · ${f.copy.blank_rows_skipped.split(" | ")[0].replace("{count}", "1")}`);
});
