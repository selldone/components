import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as Vue from "vue";
import ts from "typescript";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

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

const source = read("./BShopCustomerImporter.vue");
const { descriptor, errors } = parse(source, { filename: "BShopCustomerImporter.vue" }); assert.deepEqual(errors, []);
const script = compileScript(descriptor, { id: "customer-importer-test" });
const template = compileTemplate({ source: descriptor.template.content, filename: "BShopCustomerImporter.vue", id: "customer-importer-test", compilerOptions: { bindingMetadata: script.bindings, hoistStatic: false } }); // No static HTML blocks for the test renderer.
assert.deepEqual(template.errors, []);
// CustomersCsvFormat reads Club levels and currencies; synthetic stand-ins are enough here.
const csv = evaluate(read("../../../../core-js/helper/csv/CustomersCsvFormat.ts"), (name) => (name.includes("Currency") ? { Currency: { USD: { code: "USD" } } } : { Club: { Levels: { GOLD: { code: "GOLD" } } } }));
// The real "do not change" chunking of BSpreadsheetCustomers drives every request below.
const sheetSource = parse(read("../../spreadsheet/customers/BSpreadsheetCustomers.vue")); assert.deepEqual(sheetSource.errors, []);
const NativeSheet = evaluate(sheetSource.descriptor.script.content, (name) => name === "@selldone/core-js" ? csv : { default: {} }).default;

const packs = Object.fromEntries(["en", "fa"].map((language) => {
  const file = ts.createSourceFile(`${language}.ts`, read(`../../../../translate/dashboard/${language}.ts`), ts.ScriptTarget.Latest, true);
  const importer = file.statements.find(ts.isExportAssignment).expression.properties.find((property) => property.name?.getText(file) === "importer").initializer;
  const workspace = importer.properties.find((property) => property.name?.getText(file) === "customer_workspace").initializer;
  return [language, new Function(`return (${workspace.getText(file)})`)()];
}));
const translate = (language) => (key, named = {}, plural) => {
  if (!key.startsWith("importer.customer_workspace.")) return key;
  const value = key.replace("importer.customer_workspace.", "").split(".").reduce((current, part) => current?.[part], packs[language]);
  assert.equal(typeof value, "string", `Missing ${language} customer import copy: ${key}`);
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
const text = (node) => node.type === "comment" ? "" : node.text + node.children.map(text).join(" ");
const squash = (value) => value.replace(/\s+/g, " ").trim();
// Visible words without icon ligatures; list rows without fragment anchors.
const words = (node) => (node.type === "comment" || node.type === "v-icon" ? "" : node.text + node.children.map(words).join(" "));
const items = (list) => list.children.find((node) => node.type === "ul").children.filter((node) => node.type === "li").map((node) => squash(words(node)));
const classes = (node) => Vue.normalizeClass(node.props.class).split(/\s+/);
const hidden = (node) => { for (let current = node; current; current = current.parent) if (current.style?.display === "none") return true; return false; };
// plain(): same realm as the rendered rows (the CSV module runs in its own vm context).
const rows = (count) => plain(Array.from({ length: count }, (_, index) => csv.CustomersCsvHeaders.map((header) => (header === "Name" ? `Customer ${index + 1}` : header === "Email" ? `customer${index + 1}@example.com` : ""))));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };

async function fixture(t, { language = "en", verified = true, mode = "native", limit = 1000 } = {}) {
  const calls = { requests: [], notices: [], conversions: [], temporary: [], routes: [], emitted: [], resets: 0, mounts: 0, unmounts: 0, errors: [], warnings: [] };
  const user = Vue.reactive({ personal_information_verified: verified });
  let sheet;
  const Spreadsheet = {
    name: "BSpreadsheetCustomers", inheritAttrs: false,
    props: { modern: Boolean, canSelectFile: { default: true }, totalItems: {} },
    emits: ["update:valid", "update:totalItems", "update:converting", "update:fileName"],
    data: () => ({ headers: [...csv.CustomersCsvHeaders], items: [], converting_file: false }),
    mounted() { sheet = this; calls.mounts++; }, unmounted() { calls.unmounts++; },
    methods: {
      generateCustomersJson(...args) {
        if (mode === "invalid") { args[3](); return Promise.resolve(false); }
        return NativeSheet.methods.generateCustomersJson.apply(this, args);
      },
      resetToDefault() { calls.resets++; this.items = []; this.$emit("update:valid", false); this.$emit("update:totalItems", 0); this.$emit("update:fileName", null); },
    },
    render() { return Vue.h("b-spreadsheet-customers", { ...this.$attrs, modern: this.modern, canSelectFile: this.canSelectFile }); },
  };
  const notice = (method) => (...args) => calls.notices.push({ method, args });
  const globals = {
    window: { API: { POST_IMPORT_CUSTOMERS: (shop) => `/fixture/shops/${shop}/import/customers` } },
    axios: { post: (url, body) => { const request = deferred(); calls.requests.push({ url, body: plain(body), ...request }); return request.promise; } },
  };
  const dependency = (name) => {
    if (name === "vue") return Vue;
    if (name.includes("NotificationService")) return { default: { showSuccessAlert: notice("success"), showErrorAlert: notice("error"), showLaravelError: notice("laravel") } };
    if (name.endsWith("BSpreadsheetCustomers.vue")) return { default: Spreadsheet };
    if (name.endsWith(".vue")) return { default: stub(name.split("/").at(-1).replace(".vue", "").replace(/([A-Z])/g, "-$1").replace(/^-/, "").toLowerCase()) };
    if (name.includes("FileFormatConverterOnline")) return { FileFormatConverterOnline: { ConvertToCsv(vue, shopId, file, callback) { return new Promise((resolve) => calls.conversions.push({ shopId, file, finish(data) { callback(data); resolve(); } })); } } };
    if (name.includes("TemporaryDataHelper")) return { TemporaryDataHelper: { Set: (vue, data) => calls.temporary.push(data) } };
    if (name.endsWith("ShopLicense")) return { Eligible: { getImportQueLimit: (shop) => shop.import_limit } };
    if (name.includes("ShopQuota")) return { default: { Customer: { code: "customer" } } };
    throw new Error(`Unexpected customer importer dependency: ${name}`);
  };
  const component = evaluate(descriptor.script.content, dependency, globals).default;
  const { render } = evaluate(template.code, dependency, globals);
  let state;
  const compiled = { ...component, render(...args) { state = this; return render.apply(this, args); } };
  const shop = Vue.reactive({ id: 42, import_limit: limit });
  const listen = (name) => (value) => calls.emitted.push([name, value]);
  const app = renderer.createApp({ render: () => Vue.h(compiled, { shop, onClose: listen("close"), onSuccess: listen("success"), "onUpdate:busy": listen("busy") }) });
  Object.assign(app.config.globalProperties, { ...globals, $t: translate(language), $n: (value, options) => (options?.style === "percent" ? `${Math.round(value * 100)}%` : String(value)),
    $route: { params: { shop_id: "42" } }, $router: { replace: (route) => calls.routes.push(route) }, USER: () => user });
  app.config.errorHandler = (error) => calls.errors.push(error); app.config.warnHandler = (warning) => calls.warnings.push(warning);
  for (const match of template.code.matchAll(/_resolveComponent\("([^"]+)"\)/g)) app.component(match[1], stub(match[1]));
  const host = element("root"); app.mount(host); await settle();
  t.after(() => { app.unmount(); assert.deepEqual(calls.errors, []); assert.deepEqual(calls.warnings, []); });
  const all = () => descendants(host);
  const nodes = (name) => all().filter((node) => node.type === name);
  const byClass = (name) => all().filter((node) => node.props.class && classes(node).includes(name));
  const visible = (name) => byClass(name).filter((node) => !hidden(node));
  const action = (label) => nodes("v-btn").filter((node) => !hidden(node)).find((node) => squash(text(node)).includes(label));
  const click = async (node) => { assert.ok(node, "Action exists"); assert.ok(enabled(node.props.disabled), "Action is enabled"); node.props.onClick({ preventDefault() {} }); await settle(); };
  const load = async (list, { valid = true, name = "customers-december.xlsx" } = {}) => {
    sheet.items = plain(list); sheet.$emit("update:fileName", name);
    sheet.$emit("update:totalItems", list.length); sheet.$emit("update:valid", valid); await settle();
  };
  const copy = packs[language];
  return { get state() { return state; }, get sheet() { return sheet; }, calls, user, shop, host, nodes, byClass, visible, action, click, load, copy };
}
const footerNote = (f) => squash(text(f.visible("b-shop-customer-importer__footer-note")[0]));
const emitted = (f, name) => f.calls.emitted.filter(([event]) => event === name).map(([, value]) => value);

test("Continue needs a valid, non-empty file and a verified owner; the spreadsheet stays mounted", async (t) => {
  const f = await fixture(t); const sheet = f.sheet;
  const continueAction = () => f.action("global.actions.continue");
  assert.equal(f.nodes("b-spreadsheet-customers")[0].props.modern, true);
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.select_hint);
  for (const [list, valid] of [[rows(2), false], [[], true]]) { await f.load(list, { valid }); assert.equal(enabled(continueAction().props.disabled), false); }
  await f.load(rows(2));
  assert.equal(enabled(continueAction().props.disabled), true); assert.equal(footerNote(f), "2 customers in the file");
  sheet.$emit("update:converting", true); await settle();
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.converting_hint);
  sheet.$emit("update:converting", false); await settle();
  f.user.personal_information_verified = false; await settle();
  assert.equal(enabled(continueAction().props.disabled), false); assert.equal(footerNote(f), f.copy.kyc_hint);
  const kyc = f.byClass("-kyc")[0]; assert.equal(kyc.props.role, "alert"); assert.match(squash(text(kyc)), new RegExp(f.copy.kyc_alert.slice(0, 30)));
  f.state.reviewImport(); await settle(); assert.equal(f.state.step, 1, "An unverified owner cannot continue");
  f.user.personal_information_verified = true; await settle();
  await f.click(continueAction()); assert.equal(f.state.step, 2);
  f.state.step = 3; await settle(); f.state.step = 1; await settle();
  assert.equal(f.sheet, sheet); assert.equal(f.calls.mounts, 1); assert.equal(f.calls.unmounts, 0);
  assert.deepEqual(plain(f.sheet.items), rows(2)); assert.deepEqual(f.calls.requests, []);
});

test("import sends edited rows in sequential 100-row batches and reports added, updated and failed rows", async (t) => {
  const f = await fixture(t); await f.load(rows(150));
  f.sheet.items[0][0] = "Edited, مشتری";
  await f.click(f.action("global.actions.continue"));
  const summary = squash(text(f.byClass("b-shop-customer-importer__summary")[0]));
  assert.ok(summary.includes("customers-december.xlsx") && summary.includes("150 rows") && summary.includes("2 batches of up to 100 rows"), summary);
  const quota = f.nodes("b-shop-quota-importer")[0];
  assert.equal(quota.props["new-count"] ?? quota.props.newCount, 150);
  assert.deepEqual(plain(quota.props["quota-key"] ?? quota.props.quotaKey), { code: "customer" });
  assert.notEqual(quota.props.framed, undefined, "The quota uses the framed card from the canvas");
  assert.ok(f.byClass("b-shop-customer-importer__notice").some((node) => squash(text(node)).includes(f.copy.before_import)));
  await f.click(f.action("Import 150 customers"));
  assert.equal(f.calls.requests.length, 1); assert.equal(f.state.busy_send, true); assert.deepEqual(emitted(f, "busy"), [true]);
  assert.equal(f.calls.requests[0].url, "/fixture/shops/42/import/customers");
  assert.deepEqual(f.calls.requests[0].body, { dataset: [plain(csv.CustomersCsvHeaders), ...plain(f.sheet.items.slice(0, 100))] });
  assert.equal(f.calls.requests[0].body.dataset[1][0], "Edited, مشتری");
  // Nothing can leave the dialog or step back while rows are being sent.
  assert.equal(enabled(f.action("global.actions.close").props.disabled), false);
  assert.equal(enabled(f.action("global.actions.back").props.disabled), false);
  // The import action keeps its color, says it is working and ignores further clicks.
  const busyImport = f.byClass("b-shop-customer-importer__import")[0];
  assert.equal(enabled(busyImport.props.disabled), true); assert.equal(busyImport.props["aria-disabled"], "true");
  assert.ok(classes(busyImport).includes("-busy")); assert.equal(squash(words(busyImport)), f.copy.importing_action);
  assert.equal(f.nodes("v-progress-circular").length, 1);
  f.state.close(); f.state.goBack(); await f.state.postToServer(); await settle();
  assert.deepEqual(emitted(f, "close"), []); assert.equal(f.state.step, 2); assert.equal(f.calls.requests.length, 1);
  assert.match(squash(text(f.byClass("b-shop-customer-importer__progress")[0])), /Batch 0 of 2 sent/);

  f.calls.requests[0].resolve({ data: { success: true, success_count: 99, fail_count: 1, added_count: 90, updated_count: 9, errors: ["17 | Customer : Grace Liu | Invalid email!"] } }); await settle();
  assert.equal(f.calls.requests.length, 2, "The second batch waits for the first response");
  assert.deepEqual(f.calls.requests[1].body.dataset, [plain(csv.CustomersCsvHeaders), ...plain(f.sheet.items.slice(100))]);
  assert.match(squash(text(f.byClass("b-shop-customer-importer__progress")[0])), /Batch 1 of 2 sent/);
  f.calls.requests[1].resolve({ data: { success: true, success_count: 49, fail_count: 1, added_count: 40, updated_count: 9, errors: ["4 | Customer : - | Email or phone must be provided!"] } }); await settle();

  assert.equal(f.state.step, 3); assert.equal(f.state.busy_send, false); assert.deepEqual(emitted(f, "busy"), [true, false]); assert.deepEqual(emitted(f, "success"), [undefined]);
  const tiles = f.byClass("b-shop-customer-importer__results")[0].children.filter((node) => node.type === "div").map((node) => squash(words(node)));
  assert.deepEqual(tiles, [`${f.copy.added} 130 ${f.copy.added_help}`, `${f.copy.updated} 18 ${f.copy.updated_help}`, `${f.copy.failed} 2 ${f.copy.failed_help}`]);
  // Failed rows are counted and listed; the heading stays the finished one, as on the canvas.
  assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_success_title);
  assert.match(squash(text(f.byClass("b-shop-customer-importer__section-head").at(-1))), /148 of 150 rows were imported/);
  // Row numbers restart per request on the server; the list shows the preview's row numbers.
  const list = f.byClass("b-shop-customer-importer__errors")[0];
  assert.deepEqual(items(list), ["17 | Customer : Grace Liu | Invalid email!", "104 | Customer : - | Email or phone must be provided!"]);
  assert.match(squash(text(list)), new RegExp(f.copy.errors_help.slice(0, 30)));

  await f.click(f.action(f.copy.import_another));
  assert.equal(f.state.step, 1); assert.equal(f.calls.resets, 1); assert.equal(f.state.total_items, 0); assert.equal(f.state.file_name, null);
  await f.load(rows(1)); await f.click(f.action("global.actions.continue")); f.state.step = 3; await settle();
  await f.click(f.action(f.copy.back_to_customers)); assert.deepEqual(emitted(f, "close"), [undefined]);
});

test("a file over the shop's import limit keeps Import disabled, as before", async (t) => {
  const f = await fixture(t, { limit: 100 }); await f.load(rows(101));
  await f.click(f.action("global.actions.continue"));
  assert.equal(f.state.step, 2);
  const importAction = f.byClass("b-shop-customer-importer__import")[0];
  assert.equal(enabled(importAction.props.disabled), false, "Import waits for a file within the limit");
  await f.state.postToServer(); await settle();
  assert.deepEqual(f.calls.requests, []); assert.equal(f.state.busy_send, false);
  f.shop.import_limit = 101; await settle();
  assert.equal(enabled(f.byClass("b-shop-customer-importer__import")[0].props.disabled), true, "At the limit the file can be imported");
});

test("rejected or failed batches are reported as unconfirmed, never as success", async (t) => {
  const f = await fixture(t); await f.load(rows(120));
  await f.click(f.action("global.actions.continue")); await f.click(f.action("Import 120 customers"));
  f.calls.requests[0].resolve({ data: { error: true, error_msg: "Daily customers quota exceeded. Used 1000 of 1000; requested 1 more." } }); await settle();
  f.calls.requests[1].reject({ response: { data: { message: "Server unavailable" } } }); await settle();
  assert.equal(f.state.step, 3);
  assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_unknown_title);
  const lists = f.byClass("b-shop-customer-importer__errors");
  assert.equal(lists.length, 1);
  assert.equal(squash(text(lists[0].children.find((node) => node.type === "h3"))), f.copy.request_errors_title);
  assert.deepEqual(items(lists[0]), ["Daily customers quota exceeded. Used 1000 of 1000; requested 1 more.", "Server unavailable"]);
  assert.deepEqual(f.calls.notices.map(({ method }) => method), ["error", "laravel"]);
  assert.equal(squash(words(f.byClass("b-shop-customer-importer__results")[0].children.filter((node) => node.type === "div")[2])), `${f.copy.failed} — ${f.copy.failed_help}`);
});

test("an unreadable dataset returns to the file step without any request", async (t) => {
  const f = await fixture(t, { mode: "invalid" }); await f.load(rows(3));
  await f.click(f.action("global.actions.continue")); await f.click(f.action("Import 3 customers"));
  assert.equal(f.state.step, 1); assert.equal(f.state.busy_send, false); assert.deepEqual(f.calls.requests, []);
  assert.deepEqual(f.calls.notices.at(-1), { method: "error", args: [null, "Data set is invalid!"] });
  assert.deepEqual(emitted(f, "success"), []);
});

test("dropping files: CSV loads, Excel converts with its name, other files are refused, the browser never opens them", async (t) => {
  const f = await fixture(t);
  let prevented = 0;
  const event = (file, type = "text/csv") => ({ preventDefault: () => prevented++, dataTransfer: { items: { 0: { type } }, files: file ? [file] : [] } });
  const root = f.host.children[0];
  const drop = async (file, type) => { root.props.onDragover(event(file, type)); await settle(); const overlay = f.byClass("b-shop-customer-importer__drop")[0]; root.props.onDrop(event(file, type)); await settle(); return overlay; };

  const overlay = await drop({ name: "customers.csv", size: 1024 });
  assert.ok(overlay, "Dragging a spreadsheet shows the overlay"); assert.equal(overlay.props.onDrop, undefined, "The drop bubbles to one handler");
  assert.match(squash(text(overlay)), new RegExp(f.copy.drop_overlay_title));
  assert.deepEqual(plain(f.calls.temporary.at(-1)), { file: { name: "customers.csv", size: 1024 }, converted_file: false, name: "customers.csv" });
  assert.match(f.calls.routes.at(-1).hash, /^#intent-\d+$/);

  await drop({ name: "Customers.XLSX", size: 2048 }, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  assert.equal(f.calls.resets, 1); assert.equal(f.state.converting_filename, "Customers.XLSX");
  assert.equal(f.nodes("b-spreadsheet-conversion-progress")[0].props.filename, "Customers.XLSX");
  assert.equal(hidden(f.nodes("b-spreadsheet-customers")[0]), true);
  assert.equal(f.nodes("b-spreadsheet-customers")[0].props.canSelectFile, false);
  f.calls.conversions[0].finish("Name,Email,Phone,Level\nAva Brooks,ava@brooks.example,,"); await settle();
  assert.deepEqual(plain(f.calls.temporary.at(-1)), { file: "Name,Email,Phone,Level\nAva Brooks,ava@brooks.example,,", converted_file: true, name: "Customers.XLSX" });
  assert.equal(f.state.converting_filename, "");

  const before = f.calls.temporary.length;
  await drop({ name: "huge.csv", size: 21 * 1024 * 1024 });
  await drop({ name: "notes.txt", size: 10 }, "text/csv");
  assert.equal(f.calls.temporary.length, before);
  assert.deepEqual(f.calls.notices.slice(-2).map(({ args }) => args[1]), ["Maximum file size limited to 20MB!", "Acceptable file format is CSV!"]);

  f.state.step = 2; await settle();
  const count = prevented; root.props.onDragover(event({ name: "late.csv", size: 1 })); root.props.onDrop(event({ name: "late.csv", size: 1 })); await settle();
  assert.equal(prevented, count + 2); assert.equal(f.calls.temporary.length, before); assert.equal(f.state.show_drop, false);
});

test("column guide, how-it-works disclosure and the inert artwork", async (t) => {
  const f = await fixture(t);
  const guide = f.state.column_groups.flatMap((group) => group.cols);
  // Every column the server reads appears once: the canonical headers plus the sample file's address extras.
  assert.deepEqual([...guide].sort(), [...csv.CustomersCsvHeaders, "Address Name", "Address Phone", "Message", "Lat", "Lng"].sort());
  const required = f.state.column_groups.find((group) => group.required);
  assert.deepEqual(plain(required.cols), ["Name", "Email", "Phone", "Level"], "The required chips are the headers CheckValidFile needs");
  assert.equal(csv.CustomersCsvFormat.CheckValidFile(required.cols), true);
  assert.ok(f.byClass("b-shop-customer-importer__columns").length);
  const toggle = f.byClass("b-shop-customer-importer__how-toggle")[0];
  assert.equal(toggle.props["aria-expanded"], "true"); assert.equal(toggle.props["aria-controls"], "customer-import-how");
  const facts = squash(text(f.byClass("b-shop-customer-importer__facts")[0]));
  for (const key of ["match", "new", "privacy"]) assert.ok(facts.includes(f.copy.facts[`${key}_title`]));
  // The old checklist promised an email to every imported customer; the server sends none.
  assert.match(f.copy.facts.new_text, /no email or SMS/);
  assert.doesNotMatch(source, /We will send an email/);
  await f.load(rows(4));
  assert.equal(f.byClass("b-shop-customer-importer__columns").length, 0, "A valid file replaces the guide with its preview");
  assert.equal(toggle.props["aria-expanded"], "false", "Loading a file folds the explanation");
  toggle.props.onClick(); await settle(); assert.equal(toggle.props["aria-expanded"], "true");
  await f.load(rows(4), { valid: false });
  assert.equal(f.byClass("b-shop-customer-importer__columns").length, 1, "An unusable file shows the guide again");

  // Artwork: hidden from assistive technology, nothing operable, one sequence under four seconds.
  const art = descriptor.template.content.match(/<div\s+class="b-shop-customer-importer__art sd-modern-illustration"[\s\S]*?<\/ul>\s*<\/div>/)[0];
  assert.match(art, /aria-hidden="true"/);
  assert.doesNotMatch(art, /<(button|a|input|select|textarea|v-btn)\b|href=|@click|tabindex|role="button"/);
  assert.equal((art.match(/<svg\b/g) || []).length, (art.match(/focusable="false"/g) || []).length);
  const style = descriptor.styles[0].content;
  const delays = [...art.matchAll(/--d: ([\d.]+)s/g)].map(([, value]) => Number(value));
  const duration = (name) => Number(style.match(new RegExp(`\\.${name} \\{\\s*(?:stroke-dasharray: 1;\\s*)?animation: [\\w-]+ ([\\d.]+)s`))[1]);
  assert.ok(Math.max(...delays) + Math.max(duration("-in"), duration("-draw")) <= 4, "The sequence ends within four seconds");
  assert.match(style, /prefers-reduced-motion: reduce\)\s*\{\s*\.-in,\s*\.-draw\s*\{\s*animation: none;/);
  // Canvas geometry: the wider "Match email or phone" pill and the links that meet it.
  assert.match(style, /&__art-match \{[^}]*inset-inline-start: 240px;[^}]*width: 144px;/);
  assert.match(style, /&__groups \{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(art, /d="M214 116 C226 116 230 116 240 116"/);

  // Line icons: every name the template, groups and facts use is drawn, and each is decorative.
  const lineIcons = new Set([...source.match(/const LINE_ICONS = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s+(\w+): \[/gm)].map(([, key]) => key));
  const used = [...source.matchAll(/<line-icon\s+name="(\w+)"/g)].map(([, name]) => name)
    .concat(f.state.column_groups.map((group) => group.icon), f.state.facts.map((fact) => fact.icon));
  assert.ok(used.length > 10);
  for (const name of used) assert.ok(lineIcons.has(name), `line icon ${name}`);
  assert.match(source, /"aria-hidden": "true", focusable: "false"/);
});

test("every copy key the importer renders exists in English and Persian", async (t) => {
  for (const language of ["en", "fa"]) {
    const f = await fixture(t, { language });
    await f.load(rows(130), { name: null });
    f.user.personal_information_verified = false; await settle(); f.user.personal_information_verified = true; await settle();
    await f.click(f.action("global.actions.continue"));
    await f.click(f.byClass("b-shop-customer-importer__import")[0]);
    f.calls.requests[0].resolve({ data: { success_count: 100, fail_count: 0, added_count: 100, updated_count: 0, errors: [] } }); await settle();
    f.calls.requests[1].resolve({ data: { success_count: 30, fail_count: 0, added_count: 0, updated_count: 30, errors: [] } }); await settle();
    assert.equal(f.state.step, 3);
    assert.equal(squash(text(f.nodes("h2").at(-1))), f.copy.results_success_title);
  }
  // Static references (including dynamic prefixes) all resolve in both packs.
  const keys = [...source.matchAll(/importer\.customer_workspace\.([a-z_.]+[a-z_])/g)].map(([, key]) => key);
  assert.ok(keys.length > 40);
  for (const language of ["en", "fa"]) for (const key of keys) {
    const value = key.split(".").reduce((current, part) => current?.[part], packs[language]);
    const expected = ["column_groups", "facts"].includes(key) ? "object" : "string"; // Joined with a group or fact key at runtime.
    assert.equal(typeof value, expected, `${language}: importer.customer_workspace.${key}`);
  }
  for (const language of ["en", "fa"]) for (const group of ["required", "profile", "address"]) assert.equal(typeof packs[language].column_groups[group], "string");
});
