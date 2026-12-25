import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createI18n } from "vue-i18n";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import { JSDOM } from "jsdom";
import ts from "typescript";

// The real card with the real English and Persian texts.
const file = new URL("./BDigitalFilesStorageCard.vue", import.meta.url);
const translate = new URL("../../../translate/", import.meta.url);

function run(source, imports = {}) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: false },
  });
  const exports = {};
  vm.runInThisContext(`(function (exports, require) {${outputText}\n})`)(exports, (name) => {
    const key = Object.keys(imports).find((part) => name.endsWith(part));
    assert.ok(key, `Unexpected import: ${name}`);
    return imports[key];
  });
  return exports;
}
function catalog(name, locale, key) {
  const text = readFileSync(new URL(`${name}/${locale}.ts`, translate), "utf8");
  const source = ts.createSourceFile(locale, text, ts.ScriptTarget.Latest, true);
  const entries = source.statements.find(ts.isExportAssignment).expression.properties;
  return vm.runInThisContext(`(${entries.find((entry) => entry.name?.getText(source) === key).initializer.getText(source)})`);
}
const texts = Object.fromEntries(
  ["en", "fa"].map((locale) => [
    locale,
    {
      product_file: catalog("dashboard", locale, "product_file"),
      shop_digital_files: catalog("dashboard", locale, "shop_digital_files"),
      plan: "Startup",
    },
  ]),
);

const text = run(readFileSync(new URL("./digitalFilesText.ts", import.meta.url), "utf8"));
const { MB, GB } = text;
const { descriptor } = parse(readFileSync(file, "utf8"));
const template = compileTemplate({ source: descriptor.template.content, filename: fileURLToPath(file), id: "storage-card" });
assert.deepEqual(template.errors, []);
const slots = (tag) => ({ render() { return Vue.h(tag, this.$attrs, [this.$slots.label?.(), " ", this.$slots.default?.()]); } });
const Card = {
  ...run(descriptor.script.content, {
    "/ShopLicense": { ShopLicense: { FREE: { name: "plan" }, STARTUP: { name: "plan" } } },
    "/UTextValueDashed.vue": { default: slots("p") },
    "/BDigitalFilesIcon.vue": { default: { props: ["name"], render() { return Vue.h("svg", { "data-icon": this.name }); } } },
    "/digitalFilesText": text,
  }).default,
  render: run(template.code, { vue: Vue }).render,
};

const base = {
  stored_bytes: 180 * MB, free_bytes: 250 * MB, free_download_bytes: 2.5 * GB, limit_bytes: 250 * MB, extended: false, can_manage: true,
  prices: { storage: 0.1, download: 0.25 }, deletes_at: null, uploads_blocked: false, unpaid: null,
};
const on = { ...base, stored_bytes: 6.4 * GB, limit_bytes: null, extended: true };
const refused = { name: "brushes.zip", size: 310 * MB };

async function render(storage, props = {}, locale = "en") {
  const problems = [];
  const app = Vue.createSSRApp({
    render: () => Vue.h(Card, { shop: { id: 88, license: "STARTUP" }, storage, maxFileBytes: 500 * MB, fileCount: 4, ...props }),
  });
  app.use(createI18n({ legacy: false, globalInjection: true, locale, messages: texts, missing: (_, key) => problems.push(key) }));
  const link = (tag) => ({ inheritAttrs: false, props: ["to"], render() { return Vue.h(tag, { "data-to": JSON.stringify(this.to) }, this.$slots.default()); } });
  app.component("VBtn", link("button"));
  app.component("RouterLink", link("a"));
  app.config.warnHandler = (warning) => problems.push(warning);
  const { document } = new JSDOM(await renderToString(app)).window;
  assert.deepEqual(problems, []);
  const read = (node) => node.textContent.replace(/[\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  const button = [...document.querySelectorAll("button")].find((node) => read(node));
  return {
    text: read(document.body),
    icon: document.querySelector("[role=status] svg")?.dataset.icon,
    button: button && { text: read(button), to: JSON.parse(button.dataset.to) },
    more: { text: read(document.querySelector("a")), to: JSON.parse(document.querySelector("a").dataset.to) },
    busy: document.querySelector("section").getAttribute("aria-busy"),
  };
}
const page = (query) => ({ name: "BPageShopSettingDigitalFiles", params: { shop_id: 88 }, ...(query && { query }) });

test("within the free amount nothing costs and nothing has to be done", async () => {
  const card = await render(base);
  assert.match(card.text, /180 MB ?of 250 MB free on Startup/);
  assert.match(card.text, /No storage cost ?70 MB left\./);
  assert.equal(card.button, undefined);
  assert.deepEqual(card.more, { text: "Digital files", to: page() });
});

test("a file that does not fit shows its size, what is left and what it would cost", async () => {
  const owner = await render(base, { refused });
  assert.match(owner.text, /brushes\.zip is 310 MB\. 70 MB is left\. With Extended storage it costs about \$0\.02 per 30 days/);
  assert.deepEqual(owner.button, { text: "Turn on Extended storage", to: page({ open: "on" }) });
  const staff = await render({ ...base, can_manage: false }, { refused });
  assert.match(staff.text, /ask the shop owner/);
  assert.equal(staff.button, undefined);
});

test("above the free amount: uploads are stopped, with the cost and the date", async () => {
  const over = { ...base, stored_bytes: 6.4 * GB, deletes_at: "2027-01-11T05:15:00Z" };
  const card = await render(over);
  assert.match(card.text, /Uploads are stopped ?6\.16 GB is above the free amount\..*\$0\.62 per 30 days.*by 11 Jan 2027/);
  assert.deepEqual(card.button.to, page({ open: "on" }));
  assert.equal(card.more.text, "See what would be deleted");
  // The first email is sent once a day, so the date can still be missing.
  assert.doesNotMatch((await render({ ...over, deletes_at: null })).text, / by /);
  assert.equal((await render({ ...over, can_manage: false })).button, undefined);
});

test("an official sample shop has no limit, cost, date or button", async () => {
  const card = await render({ ...base, stored_bytes: 6.4 * GB, limit_bytes: null, can_manage: false }, { uploads: [{ size: 800 * MB }] });
  assert.match(card.text, /6\.40 GB ?No limit/);
  assert.match(card.text, /Selldone sample shop ?Its digital files have no storage or download limit and cost nothing\./);
  assert.doesNotMatch(card.text, /\$|stopped|free on| by /);
  assert.deepEqual([card.icon, card.button, card.more.text], [undefined, undefined, "Digital files"]);
});

test("Extended storage: the cost now, and what the chosen files add", async () => {
  const card = await render(on);
  assert.match(card.text, /It is separate from your shop storage, which is for product photos and other content\./);
  assert.match(card.text, /Cost now \$0\.62 \/ 30 days/);
  assert.match(card.text, /Each extra 1 GB adds \$0\.10 per 30 days/);
  const adding = await render(on, { uploads: [{ size: 800 * MB }, { size: 40 * MB }] });
  assert.match(adding.text, /2 files selected · 840 MB ?Adds about \$0\.08 per 30 days/);
});

test("the shop's own limit is a stop, with the way to raise it only for people who can", async () => {
  const full = { ...on, stored_bytes: 9.86 * GB, limit_bytes: 10 * GB };
  const card = await render(full);
  assert.equal(card.icon, "stop");
  assert.match(card.text, /of your 10 GB limit/);
  assert.deepEqual(card.more, { text: "Raise the limit", to: page({ open: "limits" }) });
  assert.deepEqual((await render({ ...full, can_manage: false })).more.to, page());
});

test("an unpaid bill names the amount only to people with access to accounting", async () => {
  const unpaid = { missing: 14.2, currency: "USD", deletes_at: "2027-01-05T05:15:00Z" };
  assert.match((await render({ ...on, uploads_blocked: true, unpaid })).text, /Add \$14\.20 to the wallet by 5 Jan 2027/);
  const staff = await render({ ...on, uploads_blocked: true, can_manage: false, unpaid: { ...unpaid, missing: null } });
  assert.match(staff.text, /Ask the shop owner to add money/);
  assert.doesNotMatch(staff.text, /14\.20/);
});

test("the limits of one product are there while the storage loads", async () => {
  const card = await render(null);
  assert.equal(card.busy, "true");
  assert.match(card.text, /500 MB/);
  assert.match(card.text, /4 \/ 20/);
});

test("Persian has every text, in the same shape", async () => {
  const names = (value) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  const compare = (en, fa, path) => {
    if (typeof en === "object") return Object.keys(en).forEach((key) => compare(en[key], fa[key], `${path}.${key}`));
    assert.equal(typeof fa, "string", path);
    assert.deepEqual([...new Set(names(fa))], [...new Set(names(en))], path);
  };
  compare(texts.en.product_file.digital_storage, texts.fa.product_file.digital_storage, "digital_storage");
  assert.match((await render(on, {}, "fa")).text, /۶\.۴۰ GB/);
});
