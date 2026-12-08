import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as Vue from "vue";
import ts from "typescript";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

// Item values in these tests are synthetic (DEMO-…); real license keys never appear in fixtures or reports.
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
function compile(path, id) {
  const source = read(path);
  const { descriptor, errors } = parse(source, { filename: path.split("/").at(-1) }); assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id });
  const template = compileTemplate({ source: descriptor.template.content, filename: path.split("/").at(-1), id, compilerOptions: { bindingMetadata: script.bindings, hoistStatic: false } });
  assert.deepEqual(template.errors, []);
  return { source, descriptor, template };
}

const importer = compile("./BProductVirtualItemsImporter.vue", "virtual-items-importer-test");
const addSheet = compile("../add/BProductVirtualItemAdd.vue", "virtual-item-add-test");
const helpers = evaluate(read("./VirtualItemsImport.ts"), () => ({}));
// The real "do not change" chunking of BSpreadsheetVirtualItems drives every request below.
const sheetSource = parse(read("../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItems.vue")); assert.deepEqual(sheetSource.errors, []);
const NativeSheet = evaluate(sheetSource.descriptor.script.content, (name) => (name.includes("VirtualItemsImport") ? helpers : { default: {} })).default;

const packs = Object.fromEntries(["en", "fa"].map((language) => {
  const file = ts.createSourceFile(`${language}.ts`, read(`../../../../../../translate/dashboard/${language}.ts`), ts.ScriptTarget.Latest, true);
  const root = file.statements.find(ts.isExportAssignment).expression.properties.find((property) => property.name?.getText(file) === "importer").initializer;
  const workspace = root.properties.find((property) => property.name?.getText(file) === "virtual_items_workspace").initializer;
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
const stub = (name) => ({ name, inheritAttrs: false, setup: (_, { attrs, slots }) => () => Vue.h(name, attrs, Object.values(slots).map((slot) => slot?.())) });
const kebab = (name) => name.split("/").at(-1).replace(".vue", "").replace(/([A-Z])/g, "-$1").replace(/^-/, "").toLowerCase();
const descendants = (node) => [node, ...node.children.flatMap(descendants)];
const text = (node) => (node.type === "comment" ? "" : node.text + node.children.map(text).join(" "));
const squash = (value) => value.replace(/\s+/g, " ").trim();
// Visible words without icon ligatures or drawn icons.
const words = (node) => (node.type === "comment" || node.type === "v-icon" || node.type === "svg" ? "" : node.text + node.children.map(words).join(" "));
const items = (list) => list.children.find((node) => node.type === "ul").children.filter((node) => node.type === "li").map((node) => squash(words(node)));
const classes = (node) => Vue.normalizeClass(node.props.class).split(/\s+/);
const hidden = (node) => { for (let current = node; current; current = current.parent) if (current.style?.display === "none") return true; return false; };
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };

const OUTPUTS = [
  { name: "license_key", title: "License key", type: null },
  { name: "edition", title: "Edition", type: "select", selects: ["Standard", "Pro"] },
  { name: "activation", title: "Activation steps", type: "note" },
];
const HEADER = OUTPUTS.map((field) => field.name);
const VARIANTS = [{ id: 31, variant: "Team" }, { id: 32, variant: "Solo" }];
const rows = (count) => Array.from({ length: count }, (_, index) => [`DEMO-${String(index + 1).padStart(4, "0")}`, index % 2 ? "Pro" : "Standard", ""]);
const rowError = (row, message) => `${row} | Product ID:- | Variant ID:- | Error:${message}`;

function harness(calls, globals) {
  const notice = (method) => (...args) => calls.notices.push({ method, args });
  const browser = {
    window: { API: {
      POST_VIRTUAL_ITEM_BULK: (shop, product) => `/fixture/shops/${shop}/products/${product}/add-virtual-bulk`,
      POST_ADD_VIRTUAL_ITEM: (shop, product) => `/fixture/shops/${shop}/products/${product}/add-virtual`,
      EDIT_VIRTUAL_ITEM: (shop, product, item) => `/fixture/shops/${shop}/products/${product}/virtual/${item}`,
    } },
    axios: {
      post: (url, body) => { const request = deferred(); calls.requests.push({ url, body: plain(body), ...request }); return request.promise; },
      put: (url, body) => { const request = deferred(); calls.requests.push({ url, body: plain(body), method: "put", ...request }); return request.promise; },
    },
    Blob: class { constructor(parts, options) { calls.blobs.push({ text: parts.join(""), type: options.type }); } },
    URL: { createObjectURL: () => "blob:fixture", revokeObjectURL() {} },
    document: { body: { appendChild() {}, removeChild() {} }, createElement: () => ({ attributes: {}, setAttribute(key, value) { this.attributes[key] = value; }, click() { calls.downloads.push(this.attributes); } }) },
    ...globals,
  };
  const NotificationService = { default: { showSuccessAlert: notice("success"), showErrorAlert: notice("error"), showLaravelError: notice("laravel") } };
  return { browser, NotificationService };
}

async function mount(t, compiled, { dependency, props, language = "en", calls }) {
  let state;
  const component = { ...compiled.component, render(...args) { state = this; return compiled.render.apply(this, args); } };
  const app = renderer.createApp({ render: () => Vue.h(component, props()) });
  Object.assign(app.config.globalProperties, {
    $t: translate(language),
    $n: (value, options) => (options?.style === "percent" ? `${Math.round(value * 100)}%` : String(value)),
    $router: { resolve: (route) => { calls.routes.push(plain(route)); return { href: `/fixture/products/${route.params.product_id}/edit${route.hash}` }; } },
    getShopImagePath: (path, size) => `/fixture/images/${path}?size=${size}`,
  });
  app.config.errorHandler = (error) => calls.errors.push(error); app.config.warnHandler = (warning) => calls.warnings.push(warning);
  for (const match of compiled.code.matchAll(/_resolveComponent\("([^"]+)"\)/g)) app.component(match[1], stub(match[1]));
  app.directive("copy", {});
  const host = element("root"); app.mount(host); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(calls.errors, []); assert.deepEqual(calls.warnings, []); });
  return { host, app, get state() { return state; } };
}

async function fixture(t, { language = "en", mode = "native", variants = true, outputs = OUTPUTS } = {}) {
  const calls = { requests: [], notices: [], selected: [], routes: [], blobs: [], downloads: [], emitted: [], resets: 0, mounts: 0, unmounts: 0, errors: [], warnings: [] };
  const { browser, NotificationService } = harness(calls);
  let sheet;
  const Spreadsheet = {
    name: "BSpreadsheetVirtualItems", inheritAttrs: false,
    props: { modern: Boolean, canSelectFile: { default: true }, product: Object },
    emits: ["update:valid", "update:totalItems", "update:converting", "update:fileName", "update:headers"],
    data: () => ({ headers: null, items: null, converting_file: false }),
    mounted() { sheet = this; calls.mounts++; }, unmounted() { calls.unmounts++; },
    methods: {
      generateItemsJson(...args) {
        if (mode === "invalid") { args[3](); return Promise.resolve(false); }
        return NativeSheet.methods.generateItemsJson.apply(this, args);
      },
      resetToDefault() { calls.resets++; this.items = null; this.headers = null; for (const [event, value] of [["update:valid", false], ["update:totalItems", 0], ["update:fileName", null], ["update:headers", null]]) this.$emit(event, value); },
      selectFile(file) { calls.selected.push(file); },
    },
    render() { return Vue.h("b-spreadsheet-virtual-items", { ...this.$attrs, modern: this.modern, canSelectFile: this.canSelectFile }); },
  };
  const dependency = (name) => {
    if (name === "vue") return Vue;
    if (name.includes("NotificationService")) return NotificationService;
    if (name.includes("VirtualItemsImport")) return helpers;
    if (name.endsWith("BSpreadsheetVirtualItems.vue")) return { default: Spreadsheet };
    if (name.endsWith(".vue")) return { default: stub(kebab(name)) };
    throw new Error(`Unexpected virtual items importer dependency: ${name}`);
  };
  const compiled = { component: evaluate(importer.descriptor.script.content, dependency, browser).default, render: evaluate(importer.template.code, dependency, browser).render, code: importer.template.code };
  const product = Vue.reactive({ id: 7, shop_id: 42, title: "Studio Pro license", icon: "products/7/icon.png", quantity: 12, outputs: plain(outputs), product_variants: variants ? plain(VARIANTS) : [] });
  const listen = (name) => (value) => calls.emitted.push([name, value]);
  const mounted = await mount(t, compiled, { language, calls, props: () => ({ product, onClose: listen("close"), onManual: listen("manual"), onRefresh: listen("refresh"), "onUpdate:busy": listen("busy") }) });
  const all = () => descendants(mounted.host);
  const nodes = (name) => all().filter((node) => node.type === name);
  const byClass = (name) => all().filter((node) => node.props.class && classes(node).includes(name));
  const visible = (name) => byClass(name).filter((node) => !hidden(node));
  const action = (label) => nodes("v-btn").filter((node) => !hidden(node)).find((node) => squash(text(node)).includes(label));
  const click = async (node) => { assert.ok(node, "Action exists"); assert.ok(enabled(node.props.disabled), "Action is enabled"); node.props.onClick({ preventDefault() {} }); await settle(); };
  const load = async (data, { valid = true, name = "licenses.csv", headers = HEADER } = {}) => {
    sheet.headers = plain(headers); sheet.items = plain(data);
    sheet.$emit("update:headers", sheet.headers); sheet.$emit("update:fileName", name);
    sheet.$emit("update:totalItems", data.length); sheet.$emit("update:valid", valid); await settle();
  };
  return { get state() { return mounted.state; }, get sheet() { return sheet; }, host: mounted.host, calls, product, nodes, byClass, visible, action, click, load, copy: packs[language] };
}
const footerNote = (f) => squash(words(f.visible("b-virtual-items-importer__footer-note")[0]));
const emitted = (f, name) => f.calls.emitted.filter(([event]) => event === name).map(([, value]) => value);
const columnRows = (f) => f.byClass("b-virtual-items-importer__fields")[0].children.filter((node) => node.type === "li").map((node) => squash(words(node)));

test("Continue needs a file that matches the output form and has rows; the spreadsheet stays mounted", async (t) => {
  const f = await fixture(t); const sheet = f.sheet;
  const continueAction = () => f.action("global.actions.continue");
  const spreadsheet = () => f.nodes("b-spreadsheet-virtual-items")[0];
  assert.equal(spreadsheet().props.modern, true); assert.equal(spreadsheet().props.canSelectFile, true);
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.select_hint);
  // Before a file: the guide lists every checked column with no state yet.
  assert.deepEqual(columnRows(f), ["license_key License key Text", "edition Edition Select Standard, Pro", "activation Activation steps Note"]);

  await f.load(rows(2), { valid: false, headers: ["license_key", "Edition"] });
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.invalid_hint);
  assert.deepEqual(columnRows(f).map((row) => [f.copy.column_found, f.copy.column_missing].find((state) => row.endsWith(state))), [f.copy.column_found, f.copy.column_missing, f.copy.column_missing]);
  assert.equal(f.byClass("-missing").length, 2);

  await f.load([], { valid: true });
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.empty_hint);
  sheet.$emit("update:converting", true); await settle();
  assert.equal(footerNote(f), f.copy.converting_hint);
  sheet.$emit("update:converting", false); await settle();

  await f.load(rows(2));
  assert.equal(enabled(continueAction().props.disabled), true); assert.equal(footerNote(f), "2 items in the file");
  assert.equal(f.byClass("b-virtual-items-importer__columns").length, 0, "A usable file replaces the guide with its preview");
  await f.click(continueAction()); assert.equal(f.state.step, 2);
  f.state.step = 3; await settle(); f.state.step = 1; await settle();
  assert.equal(f.sheet, sheet); assert.equal(f.calls.mounts, 1); assert.equal(f.calls.unmounts, 0);
  assert.deepEqual(plain(f.sheet.items), rows(2)); assert.deepEqual(f.calls.requests, []);
});

test("an incomplete output form blocks the file and says why", async (t) => {
  const f = await fixture(t, { outputs: [...OUTPUTS, { name: "", title: "Serial", type: null }] });
  const alert = f.byClass("b-virtual-items-importer__notice")[0];
  assert.equal(alert.props.role, "alert");
  assert.equal(squash(words(alert)), `${f.copy.form_nameless_title} ${f.copy.form_nameless_help}`);
  assert.equal(f.nodes("b-spreadsheet-virtual-items")[0].props.canSelectFile, false);
  assert.equal(footerNote(f), f.copy.form_hint);
  assert.equal(columnRows(f).at(-1), `${f.copy.column_no_name} Serial Text ${f.copy.column_needs_name}`);
  await f.load(rows(2));
  assert.equal(enabled(f.action("global.actions.continue").props.disabled), false, "A loaded file cannot skip the form");

  f.product.outputs = []; await settle();
  assert.equal(squash(words(f.byClass("b-virtual-items-importer__notice")[0])), `${f.copy.form_empty_title} ${f.copy.form_empty_help}`);
  assert.equal(enabled(f.action(f.copy.download_template).props.disabled), false, "No template without columns");
});

test("the guide opens the output form in a new tab, and the template lists every checked column", async (t) => {
  const f = await fixture(t);
  const link = f.byClass("b-virtual-items-importer__link")[0];
  assert.equal(link.type, "a"); assert.equal(link.props.target, "_blank"); assert.equal(link.props.rel, "noopener noreferrer");
  assert.equal(link.props.href, "/fixture/products/7/edit#outputs");
  assert.deepEqual(f.calls.routes.at(-1), { name: "BPageProductEdit", params: { product_id: 7 }, hash: "#outputs" });
  assert.equal(squash(words(link)), "add_virtual_item.edit_outputs");

  await f.click(f.action(f.copy.download_template));
  assert.deepEqual(f.calls.blobs, [{ text: helpers.templateCsv(OUTPUTS), type: "text/csv;charset=utf-8;" }]);
  assert.equal(f.calls.blobs[0].text.split("\n").length, 4);
  assert.match(f.calls.blobs[0].text, /^license_key,edition,activation\n/);
  assert.deepEqual(f.calls.downloads, [{ href: "blob:fixture", download: "Studio Pro license_template.csv" }]);
});

test("import sends 20-row batches to the chosen variant and lists server row errors by file row", async (t) => {
  const f = await fixture(t); await f.load(rows(45));
  f.sheet.items[0][0] = "DEMO-EDITED, اصلاح‌شده";
  await f.click(f.action("global.actions.continue"));
  const summary = squash(words(f.byClass("b-virtual-items-importer__summary")[0]));
  assert.equal(summary, `${f.copy.summary_file} licenses.csv ${f.copy.summary_items} 45 items ${f.copy.summary_batches} 3 batches of up to 20 rows`);
  assert.match(squash(words(f.nodes("h2").at(-1).parent.parent)), /Choose the variant, then import the file\. Rows are sent in batches of 20\./);
  const variant = f.nodes("b-product-variant-input")[0];
  assert.equal(variant.props.modelValue.id, 31, "The first variant is chosen by default");
  assert.equal(variant.props.clearable, undefined, "A product with variants always imports into one");
  assert.match(squash(words(f.byClass("b-virtual-items-importer__product")[0])), /Studio Pro license Virtual product · 12 open items now/);
  assert.equal(f.byClass("b-virtual-items-importer__thumb")[0].props.src, "/fixture/images/products/7/icon.png?size=128");
  variant.props["onUpdate:modelValue"](f.product.product_variants[1]); await settle();

  await f.click(f.action("Import 45 items"));
  assert.equal(f.calls.requests.length, 1); assert.equal(f.state.busy_send, true); assert.deepEqual(emitted(f, "busy"), [true]);
  assert.equal(f.calls.requests[0].url, "/fixture/shops/42/products/7/add-virtual-bulk");
  assert.deepEqual(f.calls.requests[0].body, { variant_id: 32, dataset: [HEADER, ...plain(f.sheet.items.slice(0, 20))] });
  assert.equal(f.calls.requests[0].body.dataset[1][0], "DEMO-EDITED, اصلاح‌شده");
  // Nothing can leave, switch mode or step back while rows are sent.
  for (const label of ["global.actions.close", "global.actions.back", "add_virtual_item.modern.manual", "add_virtual_item.modern.bulk"]) assert.equal(enabled(f.action(label).props.disabled), false, label);
  assert.equal(f.nodes("b-product-variant-input")[0].props.disabled, true);
  const busyImport = f.byClass("b-virtual-items-importer__import")[0];
  assert.equal(enabled(busyImport.props.disabled), true); assert.equal(busyImport.props["aria-disabled"], "true");
  assert.ok(classes(busyImport).includes("-busy")); assert.equal(squash(words(busyImport)), f.copy.importing_action);
  f.state.close(); f.state.manual(); f.state.goBack(); f.state.importAnother(); await f.state.postToServer(); await settle();
  assert.deepEqual(emitted(f, "close"), []); assert.deepEqual(emitted(f, "manual"), []); assert.equal(f.state.step, 2); assert.equal(f.calls.requests.length, 1);
  assert.match(squash(words(f.byClass("b-virtual-items-importer__progress")[0])), /Importing items… 0% Batch 0 of 3 sent/);

  f.calls.requests[0].resolve({ data: { success: true, success_count: 19, fail_count: 1, add: 19, update: 0, errors: [rowError(3, "Undefined array key 2")], product: { quantity: 31 } } }); await settle();
  assert.equal(f.calls.requests.length, 2, "The second batch waits for the first response");
  assert.deepEqual(f.calls.requests[1].body, { variant_id: 32, dataset: [HEADER, ...plain(f.sheet.items.slice(20, 40))] });
  assert.match(squash(words(f.byClass("b-virtual-items-importer__progress")[0])), /Batch 1 of 3 sent/);
  f.calls.requests[1].resolve({ data: { success: true, success_count: 20, fail_count: 0, add: 20, update: 0, errors: [], product: { quantity: 51 } } }); await settle();
  assert.deepEqual(f.calls.requests[2].body.dataset, [HEADER, ...plain(f.sheet.items.slice(40))]);
  f.calls.requests[2].resolve({ data: { success: true, success_count: 4, fail_count: 1, add: 4, update: 0, errors: [rowError(5, "Value is too long")], product: { quantity: 55 } } }); await settle();

  assert.equal(f.state.step, 3); assert.equal(f.state.busy_send, false); assert.deepEqual(emitted(f, "busy"), [true, false]); assert.deepEqual(emitted(f, "refresh"), [undefined]);
  const tiles = f.byClass("b-virtual-items-importer__results")[0].children.filter((node) => node.type === "div").map((node) => squash(words(node)));
  assert.deepEqual(tiles, [`${f.copy.added} 43 ${f.copy.added_help}`, `${f.copy.failed} 2 ${f.copy.failed_help}`, `${f.copy.in_stock} 55 ${f.copy.in_stock_help}`]);
  assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_success_title);
  assert.match(squash(words(f.byClass("b-virtual-items-importer__section-head").at(-1))), /43 of 45 items were added/);
  // Each request numbers its rows from 1; the list shows the row in the whole file.
  assert.deepEqual(items(f.byClass("b-virtual-items-importer__errors")[0]), [`Row 3 · ${f.copy.short_row}`, "Row 45 · Value is too long"]);
  assert.equal(f.byClass("b-virtual-items-importer__errors").length, 1);

  await f.click(f.action(f.copy.import_another));
  assert.equal(f.state.step, 1); assert.equal(f.calls.resets, 1); assert.equal(f.state.total_items, 0); assert.equal(f.state.file_name, null); assert.equal(f.state.headers, null);
  await f.load(rows(1)); await f.click(f.action("global.actions.continue")); f.state.step = 3; await settle();
  await f.click(f.action(f.copy.back_to_inventory)); assert.deepEqual(emitted(f, "close"), [undefined]);
});

test("a variant is required when the product has variants; a product without them sends none", async (t) => {
  const withVariants = await fixture(t); await withVariants.load(rows(3));
  await withVariants.click(withVariants.action("global.actions.continue"));
  withVariants.state.selected_variant = null; await settle();
  assert.equal(enabled(withVariants.action("Import 3 items").props.disabled), false);
  await withVariants.state.postToServer(); assert.deepEqual(withVariants.calls.requests, []);

  const f = await fixture(t, { variants: false }); await f.load(rows(3));
  await f.click(f.action("global.actions.continue"));
  assert.equal(f.nodes("b-product-variant-input").length, 0);
  assert.ok(classes(f.byClass("b-virtual-items-importer__destination-grid")[0]).includes("-single"));
  assert.match(squash(words(f.nodes("h2").at(-1).parent.parent)), /Check the file, then import it\./);
  await f.click(f.action("Import 3 items"));
  assert.deepEqual(f.calls.requests[0].body, { variant_id: null, dataset: [HEADER, ...rows(3)] });
});

test("refused or unanswered batches are reported as unconfirmed, never as success", async (t) => {
  const f = await fixture(t); await f.load(rows(41));
  await f.click(f.action("global.actions.continue")); await f.click(f.action("Import 41 items"));
  f.calls.requests[0].resolve({ data: { error: true, error_msg: "This product has variants. Select a variant." } }); await settle();
  f.calls.requests[1].reject({ response: { status: 502, data: { message: "Bad gateway" } } }); await settle();
  f.calls.requests[2].reject({ response: { status: 422, data: { message: "The dataset field must be an array." } } }); await settle();
  assert.equal(f.state.step, 3);
  assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_unknown_title);
  assert.match(squash(words(f.byClass("b-virtual-items-importer__section-head").at(-1))), /0 of 41 items were confirmed/);
  const lists = f.byClass("b-virtual-items-importer__errors");
  assert.equal(lists.length, 1);
  assert.deepEqual(items(lists[0]), ["Rows 1–20 · This product has variants. Select a variant.", `Rows 21–40 · ${f.copy.batch_unknown}`, "Row 41 · The dataset field must be an array."]);
  assert.deepEqual(f.calls.notices.map(({ method }) => method), ["error", "laravel", "laravel"]);
  assert.equal(squash(words(f.byClass("b-virtual-items-importer__results")[0].children.filter((node) => node.type === "div")[1])), `${f.copy.failed} — ${f.copy.failed_help}`);
  assert.deepEqual(emitted(f, "refresh"), [undefined], "Rows may have been added: the list reloads");
});

test("an unreadable dataset returns to the file step without any request", async (t) => {
  const f = await fixture(t, { mode: "invalid" }); await f.load(rows(3));
  await f.click(f.action("global.actions.continue")); await f.click(f.action("Import 3 items"));
  assert.equal(f.state.step, 1); assert.equal(f.state.busy_send, false); assert.deepEqual(f.calls.requests, []);
  assert.deepEqual(f.calls.notices.at(-1), { method: "error", args: [null, "Data set is invalid!"] });
  assert.deepEqual(emitted(f, "refresh"), []); assert.deepEqual(emitted(f, "busy"), [true, false]);
});

test("dropping files: spreadsheets load, other files are refused, the browser never opens them", async (t) => {
  const f = await fixture(t);
  let prevented = 0;
  const event = (file, kind = "file") => ({ preventDefault: () => prevented++, dataTransfer: { items: [{ kind }], files: file ? [file] : [] } });
  const root = f.host.children[0];
  const drop = async (file, kind) => { root.props.onDragover(event(file, kind)); await settle(); const overlay = f.byClass("b-virtual-items-importer__drop")[0]; root.props.onDrop(event(file, kind)); await settle(); return overlay; };

  const csv = { name: "licenses.csv", size: 1024 };
  const overlay = await drop(csv);
  assert.ok(overlay, "Dragging a file shows the overlay"); assert.equal(overlay.props.onDrop, undefined, "The drop bubbles to one handler");
  assert.equal(squash(words(overlay)), `${f.copy.drop_overlay_title} ${f.copy.drop_overlay_formats}`);
  assert.deepEqual(f.calls.selected, [csv]);
  await drop({ name: "Keys.XLSX", size: 2048 });
  assert.equal(f.calls.selected.at(-1).name, "Keys.XLSX");
  await drop({ name: "notes.txt", size: 10 });
  assert.equal(f.calls.selected.length, 2);
  assert.deepEqual(f.calls.notices.at(-1), { method: "error", args: [null, f.copy.unsupported_file] });
  assert.equal(await drop(null, "string"), undefined, "Dragged text is not a file");

  f.state.step = 2; await settle();
  const count = prevented; assert.equal(await drop(csv), undefined);
  assert.equal(prevented, count + 2); assert.equal(f.calls.selected.length, 2); assert.equal(f.state.show_drop, false);
  f.state.step = 1; f.product.outputs = []; await settle();
  assert.equal(await drop(csv), undefined, "No drop before the output form has fields");
});

test("mode switch returns to One item, and the header follows the canvas", async (t) => {
  const f = await fixture(t);
  const toggle = f.nodes("v-btn-toggle")[0];
  assert.equal(toggle.props["model-value"] ?? toggle.props.modelValue, true); assert.equal(toggle.props["aria-label"], "add_virtual_item.modern.entry_method");
  assert.equal(squash(words(toggle)), "add_virtual_item.modern.manual add_virtual_item.modern.bulk");
  assert.equal(squash(text(f.nodes("h1")[0])), f.copy.title);
  assert.equal(f.nodes("i18n-t")[0].props.keypath, `${PREFIX}subtitle`);
  assert.equal(squash(text(f.nodes("i18n-t")[0])), "Studio Pro license");
  assert.equal(squash(words(f.byClass("b-virtual-items-importer__steps")[0])), ["select_review", "check_import", "results"].map((step, index) => `${index + 1} ${f.copy.steps[step]}`).join(" "));
  toggle.props["onUpdate:modelValue"](false); await settle();
  assert.deepEqual(emitted(f, "manual"), [undefined]);
  await f.click(f.action("global.actions.close")); assert.deepEqual(emitted(f, "close"), [undefined]);
});

test("how-it-works disclosure, inert artwork and line icons", async (t) => {
  const f = await fixture(t);
  const toggle = f.byClass("b-virtual-items-importer__how-toggle")[0];
  assert.equal(toggle.props["aria-expanded"], "true"); assert.equal(toggle.props["aria-controls"], "virtual-items-import-how");
  const facts = squash(words(f.byClass("b-virtual-items-importer__facts")[0]));
  for (const key of ["new", "payment", "form"]) assert.ok(facts.includes(f.copy.facts[`${key}_title`]) && facts.includes(f.copy.facts[`${key}_text`]), key);
  await f.load(rows(4));
  assert.equal(toggle.props["aria-expanded"], "false", "Loading a file folds the explanation");
  toggle.props.onClick(); await settle(); assert.equal(toggle.props["aria-expanded"], "true");
  f.state.step = 2; await settle();
  assert.equal(f.byClass("b-virtual-items-importer__how").length, 0, "Only the file step explains the import");

  const art = importer.descriptor.template.content.match(/<div class="b-virtual-items-importer__art sd-modern-illustration"[\s\S]*?<\/ul>\s*<\/div>/)[0];
  assert.match(art, /aria-hidden="true"/);
  assert.doesNotMatch(art, /<(button|a|input|select|textarea|v-btn)\b|href=|@click|tabindex|role="button"/);
  assert.equal((art.match(/<svg\b/g) || []).length, (art.match(/focusable="false"/g) || []).length);
  assert.deepEqual([...art.matchAll(/[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/g)].map(([key]) => key.slice(0, 5)), ["DEMO-", "DEMO-"], "Artwork keys are DEMO values");
  const style = importer.descriptor.styles[0].content;
  const delays = [...art.matchAll(/--d: ([\d.]+)s|'--d': (\d+) \+ index \* ([\d.]+) \+ 's'/g)].map(([, value, base, step]) => (value ? Number(value) : Number(base) + Number(step)));
  const duration = (name) => Number(style.match(new RegExp(`\\.${name} \\{\\s*(?:stroke-dasharray: 1;\\s*)?animation: [\\w-]+ ([\\d.]+)s`))[1]);
  assert.ok(Math.max(...delays) + Math.max(duration("-in"), duration("-draw")) <= 4, "The sequence ends within four seconds");
  assert.match(style, /prefers-reduced-motion: reduce\)\s*\{\s*\.-in,\s*\.-draw\s*\{\s*animation: none;/);

  const lineIcons = new Set([...importer.source.match(/const LINE_ICONS = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s+(\w+): \[/gm)].map(([, key]) => key));
  const used = [...importer.source.matchAll(/<line-icon\s+:?name="'?(\w+)'?"/g)].map(([, name]) => name).concat(f.state.facts.map((fact) => fact.icon), ["tick", "err"]);
  assert.ok(used.length > 10);
  for (const name of used) assert.ok(lineIcons.has(name), `line icon ${name}`);
  assert.match(importer.source, /"aria-hidden": "true", focusable: "false"/);
});

test("every copy key renders in English and Persian with matching placeholders", async (t) => {
  for (const language of ["en", "fa"]) {
    const f = await fixture(t, { language });
    await f.load(rows(25), { name: null });
    await f.click(f.action("global.actions.continue"));
    await f.click(f.byClass("b-virtual-items-importer__import")[0]);
    f.calls.requests[0].resolve({ data: { success_count: 20, fail_count: 0, add: 20, errors: [], product: { quantity: 32 } } }); await settle();
    f.calls.requests[1].reject({ response: { status: 500 } }); await settle();
    assert.equal(f.state.step, 3);
    assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_unknown_title);
  }
  // Every key the importer and its spreadsheet can ask for, including runtime-built ones.
  const sources = importer.source + read("../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItems.vue");
  const keys = new Set([...sources.matchAll(/(?:copy|COPY) \+ ["']([a-z_.]+[a-z_])["']|importer\.virtual_items_workspace\.([a-z_.]+[a-z_])/g)].map(([, a, b]) => a ?? b));
  for (const key of ["check_help_single", "results_success_title", "results_success_help", "results_unknown_help", "invalid_hint", "empty_hint", "form_hint", "select_hint", "converting_hint"]) keys.add(key);
  for (const problem of ["nameless", "empty"]) for (const part of ["title", "help"]) keys.add(`form_${problem}_${part}`);
  for (const state of ["found", "missing", "needs_name"]) keys.add(`column_${state}`);
  for (const type of ["text", "select", "switch", "note"]) keys.add(`field_types.${type}`);
  for (const fact of ["new", "payment", "form"]) for (const part of ["title", "text"]) keys.add(`facts.${fact}_${part}`);
  for (const prefix of ["form_", "column_"]) keys.delete(prefix); // Joined with a state at runtime.
  assert.ok(keys.size > 80, `${keys.size} keys`);
  for (const key of keys) {
    const [english, persian] = ["en", "fa"].map((language) => key.split(".").reduce((current, part) => current?.[part], packs[language]));
    assert.equal(typeof english, "string", `en: ${PREFIX}${key}`); assert.equal(typeof persian, "string", `fa: ${PREFIX}${key}`);
    const names = (value) => [...value.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
    assert.deepEqual(names(persian), names(english), key);
    assert.equal(persian.split(" | ").length, english.split(" | ").length, `plural forms: ${key}`);
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━ The add sheet that hosts the importer ━━━━━━━━━━━━━━━━━━━━━━━━━━
async function addFixture(t, { modern = true, expand = false, virtualItem = null } = {}) {
  const calls = { requests: [], notices: [], routes: [], blobs: [], downloads: [], emitted: [], errors: [], warnings: [] };
  const { browser, NotificationService } = harness(calls);
  const dependency = (name) => {
    if (name === "vue") return Vue;
    if (name.includes("NotificationService")) return NotificationService;
    if (name.includes("VirtualItemsImport")) return helpers;
    if (name.endsWith(".vue")) return { default: stub(kebab(name)) };
    if (name.endsWith(".svg")) return { default: name };
    throw new Error(`Unexpected add sheet dependency: ${name}`);
  };
  const compiled = { component: evaluate(addSheet.descriptor.script.content, dependency, browser).default, render: evaluate(addSheet.template.code, dependency, browser).render, code: addSheet.template.code };
  const product = Vue.reactive({ id: 7, shop_id: 42, title: "Studio Pro license", quantity: 12, outputs: plain(OUTPUTS), product_variants: [] });
  const props = Vue.reactive({ expand, shown: true });
  const listen = (name) => (value) => { calls.emitted.push([name, value]); if (name === "update:expand") props.expand = value; };
  const Host = { render: () => (props.shown ? Vue.h(Wrapped, { product, modern, expand: props.expand, virtualItem,
    onClose: listen("close"), onRefresh: listen("refresh"), onEdit: listen("edit"), "onUpdate:expand": listen("update:expand"), "onUpdate:busy": listen("update:busy") }) : null) };
  let state;
  const Wrapped = { ...compiled.component, render(...args) { state = this; return compiled.render.apply(this, args); } };
  const mounted = await mount(t, { component: Host, render: Host.render, code: compiled.code }, { calls, props: () => ({}) });
  const all = () => descendants(mounted.host);
  return { get state() { return state; }, calls, props, product, nodes: (name) => all().filter((node) => node.type === name) };
}

test("Bulk import opens the importer full screen and gives the sheet its size back", async (t) => {
  const f = await addFixture(t);
  const expands = () => f.calls.emitted.filter(([event]) => event === "update:expand").map(([, value]) => value);
  assert.equal(f.nodes("b-product-virtual-items-importer").length, 0);
  f.state.bulk = true; await settle();
  assert.deepEqual(expands(), [true]);
  const frame = f.nodes("v-card")[0];
  assert.deepEqual(classes(frame).slice(0, 2), ["virtual-item-importer", "sd-modern-canvas"]);
  const importerNode = f.nodes("b-product-virtual-items-importer")[0];
  assert.equal(importerNode.props.product, f.product);
  importerNode.props["onUpdate:busy"](true); importerNode.props.onRefresh(); importerNode.props.onClose();
  assert.deepEqual(f.calls.emitted.filter(([event]) => ["update:busy", "refresh", "close"].includes(event)), [["update:busy", true], ["refresh", undefined], ["close", undefined]]);

  importerNode.props.onManual(); await settle();
  assert.equal(f.state.bulk, false); assert.deepEqual(expands(), [true, false], "One item returns to the compact sheet");
  assert.equal(f.nodes("b-product-virtual-items-importer").length, 0);

  f.state.bulk = true; await settle();
  f.props.shown = false; await settle();
  assert.deepEqual(expands(), [true, false, true, false], "Closing the sheet restores its size once the content unmounts");
});

test("a sheet already full screen stays so, and the legacy bulk mode keeps its own layout", async (t) => {
  const full = await addFixture(t, { expand: true });
  full.state.bulk = true; await settle(); full.state.bulk = false; await settle();
  assert.deepEqual(full.calls.emitted.filter(([event]) => event === "update:expand").map(([, value]) => value), [true]);
  assert.equal(full.props.expand, true);

  const legacy = await addFixture(t, { modern: false });
  legacy.state.bulk = true; await settle();
  assert.equal(legacy.nodes("b-product-virtual-items-importer").length, 0);
  assert.equal(legacy.nodes("b-spreadsheet-virtual-items").length, 1);
  assert.deepEqual(legacy.calls.emitted.filter(([event]) => event === "update:expand"), []);
  // The legacy preview and template both list every checked column, notes included.
  assert.equal(legacy.nodes("th").length, OUTPUTS.length);
  legacy.state.downloadSampleCsv();
  assert.deepEqual(legacy.calls.blobs.map((blob) => blob.text), [helpers.templateCsv(OUTPUTS)]);
});

test("saving an edited item closes the sheet without an error", async (t) => {
  const f = await addFixture(t, { virtualItem: { id: 5, variant_id: null, data: { license_key: "DEMO-0001" } } });
  f.state.editVirtualProduct(); await settle();
  assert.deepEqual(f.calls.requests[0].body, { variant_id: null, data: { license_key: "DEMO-0001" } });
  f.calls.requests[0].resolve({ data: { virtual_item: { id: 5 } } }); await settle();
  assert.deepEqual(f.calls.emitted.map(([event]) => event), ["edit", "close"]);
  assert.deepEqual(f.calls.notices.map(({ method }) => method), ["success"], "No TypeError reaches the error toast");
  assert.equal(f.state.busy, false);
});

test("the importer, its spreadsheet, artwork and host compile with scoped styles", async () => {
  const { compileStyleAsync } = await import("@vue/compiler-sfc");
  for (const path of ["./BProductVirtualItemsImporter.vue", "../add/BProductVirtualItemAdd.vue",
    "../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItems.vue", "../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItemsFileArt.vue",
    "../../../inventory/management/virtual/BProductInventoryManagementVirtual.vue"]) {
    const { descriptor, template } = compile(path, "virtual-items-style-test");
    assert.ok(template.code.length, path);
    for (const style of descriptor.styles) {
      const result = await compileStyleAsync({ source: style.content, filename: path, id: "virtual-items-style-test", scoped: style.scoped, preprocessLang: style.lang });
      assert.deepEqual(result.errors, [], path);
    }
  }
  // The host keeps the add sheet open while an import is sending.
  const host = read("../../../inventory/management/virtual/BProductInventoryManagementVirtual.vue");
  assert.match(host, /:persistent="busy_import"/);
  assert.match(host, /@update:busy="busy_import = \$event"/);
});
