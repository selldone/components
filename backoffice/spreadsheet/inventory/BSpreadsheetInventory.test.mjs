import assert from "node:assert/strict";
import { File } from "node:buffer";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as Vue from "vue";
import ts from "typescript";
import Papa from "papaparse";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

// Modern inventory file step: drop zone, file row, format detection and the unchanged batch contract.

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const file = new URL("./BSpreadsheetInventory.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"), { filename: file.pathname });
assert.deepEqual(errors, []);
const script = compileScript(descriptor, { id: "inventory-csv-test" });
const template = compileTemplate({ source: descriptor.template.content, filename: file.pathname, id: "inventory-csv-test", compilerOptions: { bindingMetadata: script.bindings } });
assert.deepEqual(template.errors, []);
const transpile = (source) => ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const plain = (value) => JSON.parse(JSON.stringify(value));
const settle = async () => { await Vue.nextTick(); await new Promise(setImmediate); await Vue.nextTick(); };

// importer.inventory_workspace from the shipped dashboard packs.
const packs = Object.fromEntries(["en", "fa"].map((language) => {
  const source = ts.createSourceFile(`${language}.ts`, read(`../../../../translate/dashboard/${language}.ts`), ts.ScriptTarget.Latest, true);
  assert.deepEqual(source.parseDiagnostics, []);
  const importer = source.statements.find(ts.isExportAssignment).expression.properties.find((property) => property.name?.getText(source) === "importer").initializer;
  const workspace = importer.properties.find((property) => property.name?.getText(source) === "inventory_workspace").initializer;
  return [language, new Function(`return (${workspace.getText(source)})`)()];
}));
const PREFIX = "importer.inventory_workspace.";
const translate = (language) => (key, named = {}, plural) => {
  if (!key.startsWith(PREFIX)) return key;
  const value = key.replace(PREFIX, "").split(".").reduce((current, part) => current?.[part], packs[language]);
  assert.equal(typeof value, "string", `Missing ${language} inventory import copy: ${key}`);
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
      if (name.endsWith(".svg")) return { default: "/fixture/image.svg" };
      if (name.endsWith("/ProductType")) return { ProductType: {} };
      if (name.endsWith("/Currency")) return { Currency: {} };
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
      throw new Error(`Unexpected inventory CSV dependency ${name}`);
    },
  });
  const load = (source) => { context.exports = {}; vm.runInContext(`((exports) => {${transpile(source)}\n})(exports)`, context); return context.exports; };
  core = load(read("../../../../core-js/helper/csv/InventoryCsvFormat.ts"));
  TemporaryDataHelper = load(read("../../../utils/temporary-data/TemporaryDataHelper.ts")).TemporaryDataHelper;
  SpreadsheetMixin = load(read("../mixins/SpreadsheetMixin.ts")).default;
  const component = load(script.content).default;
  const render = load(template.code).render;
  let state;
  const compiled = { ...component, render(...args) { state = this; return render.apply(this, args); } };
  const props = Vue.reactive({ modern, canSelectFile: true });
  const listener = (name) => (value) => calls.events.push([name, value]);
  const app = renderer.createApp({ render: () => Vue.h(compiled, { ...props, "onUpdate:totalItems": listener("total"), "onUpdate:valid": listener("valid"), "onUpdate:converting": listener("converting"), "onUpdate:fileName": listener("name"), "onUpdate:fileState": listener("state"), "onUpdate:importType": listener("type") }) });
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
  const last = (name) => calls.events.filter(([event]) => event === name).at(-1)?.[1];
  const message = () => byClass("b-spreadsheet-inventory__file-text").children.find((node) => node.type === "p");
  const csv = (headers, rows = []) => Papa.unparse([headers, ...rows]);
  return { get state() { return state; }, props, calls, nodes, byClass, button, pick, last, message, csv, core, storeState, root };
}

test("modern picker: a drop zone opens one hidden input, then a file row names the detected format", async (t) => {
  for (const language of ["en", "fa"]) {
    const copy = packs[language];
    const f = await fixture(t, { language });
    assert.equal(f.nodes("v-file-input").length, 0);
    assert.equal(f.last("state"), null);
    const input = f.nodes("input")[0];
    assert.deepEqual([input.props.type, input.props.accept, input.props.tabindex, input.props["aria-hidden"]], ["file", ".csv,.xls,.xlsx", "-1", "true"]);
    const drop = f.byClass("b-spreadsheet-inventory__drop");
    assert.ok(text(drop).includes(copy.drop_title)); assert.ok(text(drop).includes(copy.file_formats));
    f.state.$refs.picker.click = () => f.calls.clicks++;
    f.button(copy.select_file).props.onClick(); assert.equal(f.calls.clicks, 1);

    const chosen = new File([f.csv(["SKU", "Quantity"], [["LMP-001", "24"], ["MUG-BLU-12", "0"]])], "stock-december.csv", { type: "text/csv" });
    const target = await f.pick(chosen);
    assert.equal(target.value, "", "The same file can be chosen again");
    assert.equal(f.byClass("b-spreadsheet-inventory__drop"), undefined);
    const name = f.byClass("b-spreadsheet-inventory__file-name");
    assert.equal(name.text, "stock-december.csv"); assert.equal(name.props.title, "stock-december.csv");
    assert.equal(f.message().props.role, "status");
    assert.equal(text(f.message()).trim(), `${chosen.size} B · ${translate(language)(PREFIX + "rows_count", { count: "2" }, 2)}`);
    assert.equal(text(f.byClass("b-spreadsheet-inventory__format")).trim(), `${copy.format}${copy.formats.SKU_QUANTITY.name}`);
    assert.deepEqual([f.last("valid"), f.last("total"), f.last("name"), f.last("state"), f.last("type").code], [true, 2, "stock-december.csv", "ready", "SKU_QUANTITY"]);
    assert.notEqual(f.nodes("b-spreadsheet")[0].style.display, "none", "A usable file shows its preview");

    f.button(copy.replace_file).props.onClick(); assert.equal(f.calls.clicks, 2);
    f.button(copy.remove_file).props.onClick(); await settle();
    assert.ok(f.byClass("b-spreadsheet-inventory__drop"));
    assert.equal(f.state.items, null);
    assert.deepEqual([f.last("valid"), f.last("name"), f.last("state")], [false, null, null]);

    f.props.canSelectFile = false; await settle();
    assert.equal(f.button(copy.select_file).props.disabled, true);
    f.button(copy.select_file).props.onClick(); assert.equal(f.calls.clicks, 2, "A busy importer cannot open the picker");
    await f.pick(chosen); assert.equal(f.state.file, null, "A busy importer ignores a picked file");
  }
});

test("each format is detected from its header row, whatever the column order", async (t) => {
  const f = await fixture(t);
  const cases = [
    [["Price", "SKU", "Discount"], "SKU_PRICE"],
    [["SKU", "Quantity"], "SKU_QUANTITY"],
    [["Quantity", "Price", "SKU", "Currency"], "SKU_QUANTITY_PRICE"],
    [[...f.core.InventoryCsvHeaders].reverse(), "FULL"],
  ];
  for (const [headers, code] of cases) {
    await f.pick(new File([f.csv(headers, [headers.map((header) => (header === "SKU" ? "SKU-1" : "1"))])], `${code}.csv`));
    assert.equal(f.last("state"), "ready", code);
    assert.equal(f.last("type").code, code);
    assert.ok(text(f.byClass("b-spreadsheet-inventory__format")).includes(packs.en.formats[code].name));
  }
});

test("unusable files keep the row with an alert naming the closest format's columns", async (t) => {
  const f = await fixture(t);
  const alert = () => { assert.equal(f.message().props.role, "alert"); assert.ok(classes(f.byClass("b-spreadsheet-inventory__file")).includes("-problem")); return text(f.message()).trim(); };

  // Quantity + Price without SKU is closest to SKU + Quantity + Price, not to the 19-column full format.
  await f.pick(new File([f.csv(["Quantity", "Price"], [["24", "10"]])], "no-sku.csv"));
  assert.equal(alert(), "Missing column: SKU. Compare the header row with the formats below.");
  assert.deepEqual([f.last("valid"), f.last("state")], [false, "invalid"]);
  assert.equal(f.byClass("b-spreadsheet-inventory__format"), undefined);
  assert.equal(f.nodes("b-spreadsheet")[0].style.display, "none", "Problems stay on the file row, without a preview");
  assert.ok(f.calls.notices.some(({ method }) => method === "showErrorAlert"), "The existing invalid-format alert still fires");

  await f.pick(new File([f.csv(["SKU", "Quantity", "Warehouse", ""], [["A", "1", "x", ""]])], "extra.csv"));
  assert.equal(alert(), `Columns not in this format: Warehouse, ${packs.en.blank_column}. Remove them, or use every column of the full format.`);

  await f.pick(new File([f.csv(["Product ID", "Title"], [["1", "Lamp"]])], "partial-full.csv"));
  assert.match(alert(), /^Missing columns: SKU, Price\./);

  assert.equal(f.state.columnList(["A", "B", "C", "D", "E"]), "A, B, C +2", "Long lists stay short");

  await f.pick(new File([f.csv(["SKU", "Quantity"])], "header-only.csv"));
  assert.equal(alert(), packs.en.empty_file);
  assert.equal(f.last("state"), "empty");

  await f.pick(new File([""], "blank.csv"));
  assert.equal(alert(), packs.en.empty_file, "A file without a header row is empty, not missing columns");
});

test("a picked Excel file converts on the server and keeps its own name and size", async (t) => {
  const f = await fixture(t);
  const workbook = new File(["synthetic workbook"], "Stock 2026.xlsx");
  await f.pick(workbook);
  assert.equal(f.calls.conversions.length, 1); assert.equal(f.calls.conversions[0].shopId, 19);
  assert.equal(f.state.converting_file, true);
  assert.equal(f.last("state"), "converting");
  assert.ok(f.nodes("BSpreadsheetConversionProgress").length || f.nodes("b-spreadsheet-conversion-progress").length);
  assert.equal(f.byClass("b-spreadsheet-inventory__file"), undefined, "The conversion status replaces the file row");
  f.calls.conversions[0].finish(f.csv(["SKU", "Quantity", "Price"], [["LMP-001", "24", "39"]])); await settle(); await settle();
  assert.equal(f.state.converted_file, true);
  assert.equal(f.byClass("b-spreadsheet-inventory__file-name").text, "Stock 2026.xlsx");
  assert.equal(text(f.message()).trim(), `${workbook.size} B · ${packs.en.converted} · 1 row`);
  assert.equal(f.last("type").code, "SKU_QUANTITY_PRICE");
});

test("an Excel file dropped on the inventory list converts here instead of being read as text", async (t) => {
  const dropped = new File(["synthetic workbook"], "list-drop.xlsx");
  const f = await fixture(t, { temporary: { file: dropped, converted_file: false } });
  assert.equal(f.calls.parses.length, 0, "Workbook bytes are never parsed as CSV");
  assert.equal(f.calls.conversions.length, 1);
  assert.equal(f.calls.conversions[0].file, dropped);
  f.calls.conversions[0].finish(f.csv(["SKU", "Quantity"], [["A", "1"], ["B", "2"]])); await settle(); await settle();
  assert.equal(f.byClass("b-spreadsheet-inventory__file-name").text, "list-drop.xlsx");
  assert.deepEqual([f.last("state"), f.last("total")], ["ready", 2]);
});

test("a file dropped on the importer arrives through temporary data with its original name", async (t) => {
  const f = await fixture(t);
  f.storeState.value = { file: f.csv(["SKU", "Price"], [["A", "10"], ["B", "12"]]), converted_file: true, name: "dropped.xlsx", size: 2048 };
  await settle(); await settle();
  assert.equal(f.byClass("b-spreadsheet-inventory__file-name").text, "dropped.xlsx");
  assert.equal(text(f.message()).trim(), `2048 B · ${packs.en.converted} · 2 rows`);
  assert.equal(f.last("name"), "dropped.xlsx");
});

test("preview columns, legacy mode and the unchanged batch contract", async (t) => {
  const f = await fixture(t);
  const headers = f.core.InventoryCsvHeaders;
  const row = (sku, type) => headers.map((header) => (header === "SKU" ? sku : header === "Type" ? type : ""));
  const rows = [row("P1", "PRODUCT"), row("P1-A", "VARIANT"), row("P1-B", "VARIANT"), row("P2", "PRODUCT"), row("P3", "PRODUCT"), row("P4", "PRODUCT")];
  await f.pick(new File([f.csv(headers, rows)], "full.csv"));
  const preview = f.nodes("b-spreadsheet")[0].props;
  assert.equal(preview.modern, true);
  assert.deepEqual(plain(preview.cols), plain(headers));
  f.state.items[0][headers.indexOf("Title")] = "Edited, لامپ";

  const batches = [];
  await f.state.generateInventoryJson((data, progress, end) => batches.push([plain(data), Math.round(progress), end]), 2, 0, () => assert.fail("Valid rows"));
  // Chunks by product, keeps variants with their product, and repeats each boundary row in the next batch.
  assert.deepEqual(batches.map(([data, progress, end]) => [data.slice(1).map((line) => line[headers.indexOf("SKU")]), progress, end]), [[["P1", "P1-A", "P1-B", "P2", "P3"], 67, false], [["P3", "P4"], 100, true]]);
  assert.ok(batches.every(([data]) => JSON.stringify(data[0]) === JSON.stringify(plain(headers))));
  assert.equal(batches[0][0][1][headers.indexOf("Title")], "Edited, لامپ");

  const legacy = await fixture(t, { modern: false });
  assert.equal(legacy.nodes("v-file-input").length, 1); assert.equal(legacy.nodes("input").length, 0);
  assert.equal(legacy.nodes("v-file-input")[0].props.label, "Select inventory .csv / .xlsx file...");
  assert.equal(legacy.nodes("b-spreadsheet")[0].props.modern, false);
});

test("English and Persian inventory import copy have the same keys and plural forms", () => {
  const entries = (value, prefix = "") => Object.entries(value).flatMap(([key, child]) => typeof child === "object" ? entries(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]]);
  const en = Object.fromEntries(entries(packs.en));
  const fa = Object.fromEntries(entries(packs.fa));
  assert.deepEqual(Object.keys(fa).sort(), Object.keys(en).sort());
  const placeholders = (value) => [...value.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
  for (const [key, value] of Object.entries(en)) {
    assert.equal(fa[key].split(" | ").length, value.split(" | ").length, `fa.${key} keeps the plural forms`);
    assert.deepEqual([...new Set(placeholders(fa[key]))], [...new Set(placeholders(value))], `fa.${key} keeps the placeholders`);
    if (key !== "sample_type") assert.notEqual(fa[key], value, `fa.${key} is translated`);
  }
});
