import assert from "node:assert/strict";
import { File } from "node:buffer";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as Vue from "vue";
import ts from "typescript";
import Papa from "papaparse";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const file = new URL("./BSpreadsheetVendors.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"), { filename: file.pathname });
assert.deepEqual(errors, []);
const script = compileScript(descriptor, { id: "vendor-csv-test" });
const template = compileTemplate({ source: descriptor.template.content, filename: file.pathname, id: "vendor-csv-test", compilerOptions: { bindingMetadata: script.bindings } });
assert.deepEqual(template.errors, []);
const transpile = (source) => ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const plain = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { await Vue.nextTick(); await new Promise(setImmediate); await Vue.nextTick(); };

// importer.vendor_workspace from the shipped dashboard packs.
const packs = Object.fromEntries(["en", "fa"].map((language) => {
  const source = ts.createSourceFile(`${language}.ts`, read(`../../../../translate/dashboard/${language}.ts`), ts.ScriptTarget.Latest, true);
  assert.deepEqual(source.parseDiagnostics, []);
  const importer = source.statements.find(ts.isExportAssignment).expression.properties.find((property) => property.name?.getText(source) === "importer").initializer;
  const workspace = importer.properties.find((property) => property.name?.getText(source) === "vendor_workspace").initializer;
  return [language, new Function(`return (${workspace.getText(source)})`)()];
}));
const translate = (language) => (key, named = {}, plural) => {
  if (!key.startsWith("importer.vendor_workspace.")) return key;
  const value = key.replace("importer.vendor_workspace.", "").split(".").reduce((current, part) => current?.[part], packs[language]);
  assert.equal(typeof value, "string", `Missing ${language} vendor import copy: ${key}`);
  const forms = value.split(" | ");
  const text = typeof plural !== "number" ? value : forms.length === 3 ? forms[Math.min(plural, 2)] : forms[plural === 1 ? 0 : 1];
  return text.replace(/\{(\w+)\}/g, (_, name) => String(named[name] ?? `{${name}}`));
};

const element = (type, text = "") => ({ type, text, props: {}, style: {}, children: [], parent: null });
const remove = (node) => { if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1); node.parent = null; };
const renderer = Vue.createRenderer({
  createElement: element, createText: (text) => element("text", text), createComment: (text) => element("comment", text),
  insert(node, parent, anchor = null) { remove(node); const index = anchor ? parent.children.indexOf(anchor) : -1; parent.children.splice(index < 0 ? parent.children.length : index, 0, node); node.parent = parent; },
  remove, setText(node, text) { node.text = text; }, setElementText(node, text) { node.text = text; node.children = []; },
  patchProp(node, key, previous, next) { node.props[key] = next; }, parentNode: (node) => node.parent,
  nextSibling: (node) => node.parent?.children[node.parent.children.indexOf(node) + 1] || null,
});
const descendants = (node) => [node, ...node.children.flatMap(descendants)];
const text = (node) => node.type === "comment" ? "" : node.text + node.children.map(text).join("");
const classes = (node) => Vue.normalizeClass(node.props.class).split(/\s+/);
const stub = (name) => ({ name, inheritAttrs: false, setup: (_, { attrs, slots }) => () => Vue.h(name, attrs, [slots["prepend-inner"]?.(), slots.default?.()]) });

async function fixture(t, { modern = true, language = "en", temporary = null } = {}) {
  const calls = { parses: [], conversions: [], events: [], notices: [], clicks: 0, sheet: [], errors: [], warnings: [] };
  const storeState = Vue.reactive({ value: temporary });
  let SpreadsheetMixin, TemporaryDataHelper, core;
  const sheet = { name: "BSpreadsheet", inheritAttrs: false, methods: { goFirst() { calls.sheet.push("first"); }, showPagedData() { calls.sheet.push("page"); } }, setup: (_, { attrs }) => () => Vue.h("b-spreadsheet", attrs) };
  const readCsv = async (input) => typeof input === "string" ? input : input.text();
  const context = vm.createContext({ exports: {}, console: { log() {} }, File,
    require(name) {
      if (name === "vue") return Vue;
      if (name.endsWith(".svg")) return { default: "/fixture/excel.svg" };
      if (name === "@selldone/core-js") return core;
      if (name === "papaparse") return { parse(input, config) { calls.parses.push(input); readCsv(input).then((content) => config.complete(Papa.parse(content)), config.error); } };
      if (name.includes("SpreadsheetMixin")) return { default: SpreadsheetMixin };
      if (name.includes("TemporaryDataHelper")) return { TemporaryDataHelper };
      if (name.includes("FileFormatConverterOnline")) return { FileFormatConverterOnline: {
        ConvertToCsv(vue, shopId, input, callback) { return new Promise((resolve) => calls.conversions.push({ shopId, file: input, finish(data) { callback(data); resolve(); } })); },
        VendorConvertToCsv() { throw new Error("Unexpected vendor-panel conversion"); },
      } };
      if (name.endsWith("BSpreadsheet.vue")) return { default: sheet };
      if (name.endsWith(".vue")) return { default: stub(name.split("/").at(-1).replace(".vue", "")) };
      if (name.includes("NotificationService")) return { default: Object.fromEntries(["showSuccessAlert", "showErrorAlert"].map((method) => [method, (...args) => calls.notices.push({ method, args })])) };
      throw new Error(`Unexpected vendor CSV dependency ${name}`);
    },
  });
  const load = (source) => { context.exports = {}; vm.runInContext(`((exports) => {${transpile(source)}\n})(exports)`, context); return context.exports; };
  core = load(read("../../../../core-js/helper/csv/VendorsCsvFormat.ts"));
  TemporaryDataHelper = load(read("../../../utils/temporary-data/TemporaryDataHelper.ts")).TemporaryDataHelper;
  SpreadsheetMixin = load(read("../mixins/SpreadsheetMixin.ts")).default;
  const component = load(script.content).default;
  const render = load(template.code).render;
  let state;
  const compiled = { ...component, render(...args) { state = this; return render.apply(this, args); } };
  const props = Vue.reactive({ modern, canSelectFile: true });
  const listener = (name) => (value) => calls.events.push([name, value]);
  const app = renderer.createApp({ render: () => Vue.h(compiled, { ...props, "onUpdate:totalItems": listener("total"), "onUpdate:valid": listener("valid"), "onUpdate:converting": listener("converting"), "onUpdate:fileName": listener("name") }) });
  Object.assign(app.config.globalProperties, {
    $t: translate(language), $n: String, numeralFormat: (value) => `${value} B`,
    $route: { params: { shop_id: 19 }, matched: [] },
    $store: { getters: { get getRouteTemporaryDataPass() { return storeState.value; } }, commit(name, data) { storeState.value = data; } },
  });
  for (const match of template.code.matchAll(/_resolveComponent\("([^"]+)"\)/g)) app.component(match[1], stub(match[1]));
  app.config.errorHandler = (error) => calls.errors.push(error);
  app.config.warnHandler = (warning) => calls.warnings.push(warning);
  const root = element("root"); app.mount(root); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(calls.errors, []); assert.deepEqual(calls.warnings, []); });
  const nodes = (name) => descendants(root).filter((node) => node.type === name);
  const byClass = (name) => descendants(root).find((node) => node.props.class && classes(node).includes(name));
  const button = (label) => nodes("v-btn").find((node) => text(node).includes(label) || node.props["aria-label"] === label);
  const pick = async (input) => {
    const target = { files: input ? [input] : [], value: "C:\\fakepath\\file" };
    nodes("input")[0].props.onChange({ target }); await settle(); await settle();
    return target;
  };
  const csv = (rows, headers = core.VendorsCsvHeaders) => Papa.unparse([headers, ...rows]);
  const row = (name) => core.VendorsCsvHeaders.map((header) => (header === "Name" ? name : header === "Enable" || header === "Access" ? "TRUE" : ""));
  return { get state() { return state; }, props, calls, nodes, byClass, button, pick, csv, row, core, storeState, root };
}

test("modern picker: a drop zone opens one hidden native input, then a file row replaces it", async (t) => {
  for (const language of ["en", "fa"]) {
    const copy = packs[language];
    const f = await fixture(t, { language });
    assert.equal(f.nodes("v-file-input").length, 0);
    const input = f.nodes("input")[0];
    assert.deepEqual([input.props.type, input.props.accept, input.props.tabindex, input.props["aria-hidden"]], ["file", ".csv,.xls,.xlsx", "-1", "true"]);
    const drop = f.byClass("b-spreadsheet-vendors__drop");
    assert.match(text(drop), new RegExp(copy.drop_title)); assert.ok(text(drop).includes(copy.file_formats));
    f.state.$refs.picker.click = () => f.calls.clicks++;
    f.button(copy.select_file).props.onClick(); assert.equal(f.calls.clicks, 1);

    const chosen = new File([f.csv([f.row("Lumen Studio"), f.row("Northwind")])], "vendors-december.csv", { type: "text/csv" });
    const target = await f.pick(chosen);
    assert.equal(target.value, "", "The same file can be chosen again");
    assert.equal(f.byClass("b-spreadsheet-vendors__drop"), undefined);
    const name = f.byClass("b-spreadsheet-vendors__file-name");
    assert.equal(name.text, "vendors-december.csv"); assert.equal(name.props.title, "vendors-december.csv");
    const message = f.byClass("b-spreadsheet-vendors__file-text").children.find((node) => node.type === "p");
    assert.equal(message.props.role, "status");
    assert.equal(text(message).trim(), `${chosen.size} B · ${translate(language)("importer.vendor_workspace.vendors_count", { count: "2" }, 2)}`);
    assert.equal(f.calls.events.filter(([event]) => event === "valid").at(-1)[1], true);
    assert.equal(f.calls.events.filter(([event]) => event === "total").at(-1)[1], 2);
    assert.equal(f.calls.events.filter(([event]) => event === "name").at(-1)[1], "vendors-december.csv");

    f.button(copy.replace_file).props.onClick(); assert.equal(f.calls.clicks, 2);
    f.button(copy.remove_file).props.onClick(); await settle();
    assert.ok(f.byClass("b-spreadsheet-vendors__drop"));
    assert.equal(f.state.items, null);
    assert.equal(f.calls.events.filter(([event]) => event === "valid").at(-1)[1], false);
    assert.equal(f.calls.events.filter(([event]) => event === "name").at(-1)[1], null);

    f.props.canSelectFile = false; await settle();
    assert.equal(f.button(copy.select_file).props.disabled, true);
    f.button(copy.select_file).props.onClick(); assert.equal(f.calls.clicks, 2, "A busy importer cannot open the picker");
    await f.pick(chosen); assert.equal(f.state.file, null, "A busy importer ignores a picked file");
  }
});

test("unusable files keep the row with an alert instead of a vendor count", async (t) => {
  const f = await fixture(t);
  await f.pick(new File([f.csv([["x", "y"]], ["Title", "Email"])], "products.csv"));
  let message = f.byClass("b-spreadsheet-vendors__file-text").children.find((node) => node.type === "p");
  assert.equal(message.props.role, "alert"); assert.equal(text(message).trim(), packs.en.invalid_format);
  assert.equal(f.calls.events.filter(([event]) => event === "valid").at(-1)[1], false);
  await f.pick(new File([f.csv([])], "header-only.csv"));
  message = f.byClass("b-spreadsheet-vendors__file-text").children.find((node) => node.type === "p");
  assert.equal(message.props.role, "alert"); assert.equal(text(message).trim(), packs.en.empty_file);
  assert.equal(f.state.isValidVendorsCsv(null), false, "An unreadable file has no header row");
});

test("a picked Excel file converts on the server and keeps its own name", async (t) => {
  const f = await fixture(t);
  const workbook = new File(["synthetic workbook"], "Vendors 2026.xlsx");
  await f.pick(workbook);
  assert.equal(f.calls.conversions.length, 1); assert.equal(f.calls.conversions[0].shopId, 19);
  assert.equal(f.state.converting_file, true);
  assert.ok(f.nodes("BSpreadsheetConversionProgress").length || f.nodes("b-spreadsheet-conversion-progress").length);
  assert.equal(f.byClass("b-spreadsheet-vendors__file"), undefined, "The conversion status replaces the file row");
  f.calls.conversions[0].finish(f.csv([f.row("Atlas Outdoor")])); await settle(); await settle();
  assert.equal(f.state.converted_file, true);
  assert.equal(f.byClass("b-spreadsheet-vendors__file-name").text, "Vendors 2026.xlsx");
  const message = f.byClass("b-spreadsheet-vendors__file-text").children.find((node) => node.type === "p");
  assert.equal(text(message).trim(), `${packs.en.converted} · 1 vendor`);
});

test("a dropped file arrives through temporary data with its original name", async (t) => {
  const f = await fixture(t);
  f.storeState.value = { file: f.csv([f.row("Pine Paper Co."), f.row("Halden Coffee")]), converted_file: true, name: "dropped.xlsx" };
  await settle(); await settle();
  assert.equal(f.byClass("b-spreadsheet-vendors__file-name").text, "dropped.xlsx");
  assert.equal(f.state.items.length, 2);
  assert.equal(f.calls.events.filter(([event]) => event === "name").at(-1)[1], "dropped.xlsx");
});

test("preview columns, legacy mode and the unchanged batch contract", async (t) => {
  const f = await fixture(t);
  await f.pick(new File([f.csv(["A", "B", "C"].map((name) => f.row(name)))], "three.csv"));
  const preview = f.nodes("b-spreadsheet")[0].props;
  assert.equal(preview.modern, true);
  assert.deepEqual(plain(preview.cols), ["Name", "Description", "Enable", "Access", "Email", "Web", "Tel", "Country", "Bank", "IBAN"]);
  assert.ok(preview.cols.every((col) => f.core.VendorsCsvHeaders.includes(col)));
  f.state.items[0][0] = "Edited, فروشنده";
  const batches = [];
  await f.state.generateVendorsJson((data, progress, end) => batches.push([plain(data), Math.round(progress), end]), 2, 0, () => assert.fail("Valid rows"));
  assert.deepEqual(batches.map(([data, progress, end]) => [data.length, data[0], progress, end]), [[3, plain(f.core.VendorsCsvHeaders), 67, false], [2, plain(f.core.VendorsCsvHeaders), 100, true]]);
  assert.equal(batches[0][0][1][0], "Edited, فروشنده");

  const legacy = await fixture(t, { modern: false });
  assert.equal(legacy.nodes("v-file-input").length, 1); assert.equal(legacy.nodes("input").length, 0);
  assert.equal(legacy.nodes("v-file-input")[0].props.label, "Select vendors .csv / .xlsx file");
  assert.deepEqual(plain(legacy.nodes("b-spreadsheet")[0].props.cols), plain(f.core.VendorsCsvHeaders));
  assert.equal(legacy.nodes("b-spreadsheet")[0].props.modern, false);
});

test("English and Persian vendor import copy have the same keys", () => {
  const keys = (value, prefix = "") => Object.entries(value).flatMap(([key, child]) => typeof child === "object" ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`]).sort();
  assert.deepEqual(keys(packs.fa), keys(packs.en));
  for (const [key, value] of Object.entries(packs.fa)) if (typeof value === "string") assert.notEqual(value, packs.en[key], `fa.${key} is translated`);
});
