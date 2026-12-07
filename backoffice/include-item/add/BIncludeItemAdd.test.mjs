// Included item editor: compile, copy parity, section rail, Add/Edit gating, unsaved state, link fields sent and page-value loading.
// Run: node --test @selldone/components-vue/backoffice/include-item/add/BIncludeItemAdd.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileScript, compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const source = read("./BIncludeItemAdd.vue");
const { descriptor, errors } = parse(source);
assert.deepEqual(errors, []);

const transpile = (code) =>
  ts.transpileModule(code, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

// One top-level block of a translation file (`  name: { … }`), read as data.
function copyBlock(file, name) {
  const text = read(`../../../../translate/dashboard/${file}`);
  const start = text.indexOf("{", text.indexOf(`\n  ${name}: {`));
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0)
      return vm.runInNewContext(`(${text.slice(start, i + 1)})`);
  }
  throw new Error(`${name} not found in ${file}`);
}
const en = copyBlock("en.ts", "include_item_add");
const fa = copyBlock("fa.ts", "include_item_add");
const refinedEn = copyBlock("en.ts", "augment_form").refined;

// vue-i18n semantics: `$t(key, named, n)` picks "one | many" and adds {count}.
function translate(key, a, b) {
  const named = typeof a === "object" && a ? { ...a } : {};
  const plural = typeof a === "number" ? a : typeof b === "number" ? b : null;
  const [root, ...path] = key.split(".");
  let text =
    root === "include_item_add"
      ? path.reduce((node, part) => node?.[part], en)
      : key; // global.* copy is not under test
  assert.equal(typeof text, "string", `missing copy: ${key}`);
  if (plural !== null) {
    const branches = text.split(" | ");
    text = branches[branches.length === 3 ? Math.min(plural, 2) : plural === 1 ? 0 : 1];
    named.count ??= plural;
  }
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    assert.ok(name in named, `${key} needs {${name}}`);
    return String(named[name]);
  });
}

// The component with its imports replaced by small stand-ins, and a plain `this` for its options.
function editor(include = null) {
  const requests = [];
  const notices = [];
  const augmentCalls = [];
  const slugify = { exports: {} };
  vm.runInNewContext(
    transpile(read("../../../../core-js/utils/slugify/slugify.ts")),
    { exports: slugify.exports, module: slugify },
  );
  const stubs = {
    "@selldone/core-js/helper": {
      ShopURLs: { MainShopUrl: (shop) => `https://${shop.name}.example` },
    },
    "@selldone/core-js/utils/slugify/slugify.ts": slugify.exports,
    "@selldone/components-vue/plugins/notification/NotificationService.ts": {
      default: {
        showErrorAlert: (...args) => notices.push(["error", ...args]),
        showSuccessAlert: (...args) => notices.push(["success", ...args]),
        showLaravelError: (error) => notices.push(["laravel", error]),
      },
    },
  };
  const exports = {};
  vm.runInNewContext(transpile(compileScript(descriptor, { id: "include-editor" }).content), {
    exports,
    require: (name) => ({ __esModule: true, default: {}, ...stubs[name] }),
    axios: {
      post: (url, data) =>
        new Promise((resolve, reject) => requests.push({ url, data, resolve, reject })),
    },
    window: {
      API: new Proxy({}, { get: (_, name) => (...ids) => `/${String(name)}/${ids.join("/")}` }),
      $backoffice: {
        page: {
          getPageAugment: (shop_id, page_id, augment) =>
            new Promise((resolve) => augmentCalls.push({ page_id, augment, resolve })),
        },
      },
    },
    URL,
    Blob,
    FormData,
  });
  const options = exports.default;
  const emitted = [];
  const ctx = {
    shop: { id: 1, name: "demo" },
    include,
    $t: translate,
    $n: (n) => String(n),
    $emit: (...args) => emitted.push(args),
    $refs: {},
    $nextTick: (fn) => Promise.resolve().then(fn),
    $vuetify: { locale: { isRtl: false } },
    getShopImagePath: (path) => `/images/${path}`,
    ...options.data(),
  };
  for (const [name, fn] of Object.entries(options.methods)) ctx[name] = fn.bind(ctx);
  for (const [name, fn] of Object.entries(options.computed))
    Object.defineProperty(ctx, name, { get: fn.bind(ctx), enumerable: true });
  // Watchers run when a test changes a watched field through `set`.
  ctx.set = (field, value) => {
    const old = ctx[field];
    ctx[field] = value;
    options.watch[field]?.call(ctx, value, old);
  };
  options.created.call(ctx);
  return { ctx, requests, notices, emitted, augmentCalls };
}

const saved = (overrides = {}) => ({
  id: 4,
  title: "USB-C cable",
  code: "usb_c_cable",
  description: "Braided, 1 m",
  image: "shops_1_includes_cable.png",
  url: null,
  path: "usb-c-cable",
  page: { id: 31, title: "Cable details", image: "page.jpg" },
  augment: [
    { key: "title", value: "Studio sound" },
    { key: "author", value: "" },
  ],
  translations: { fa: {}, de: {} },
  products_count: 5,
  ...overrides,
});
const settle = () => new Promise((resolve) => setImmediate(resolve));
const entries = (data) => Object.fromEntries([...data.entries()].map(([k, v]) => [k, typeof v === "string" ? v : "<file>"]));

//█████████████████████████████████████████████████████████████
test("the SFC compiles", () => {
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: "BIncludeItemAdd.vue",
    id: "include-editor",
  });
  assert.deepEqual(template.errors, []);
});

test("English and Persian editor copy have the same keys, placeholders and plural branches", () => {
  const walk = (a, b, path) => {
    assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), `keys of ${path}`);
    for (const key of Object.keys(a)) {
      if (typeof a[key] === "object") walk(a[key], b[key], `${path}.${key}`);
      else {
        const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
        assert.deepEqual(vars(b[key]), vars(a[key]), `placeholders of ${path}.${key}`);
        assert.equal(b[key].split(" | ").length, a[key].split(" | ").length, `branches of ${path}.${key}`);
      }
    }
  };
  walk(en.editor, fa.editor, "editor");
});

test("every editor key the component uses exists", () => {
  const used = new Set();
  for (const [, args] of source.matchAll(/(?<![$\w])t\(\s*([^()]*)/g))
    for (const [, key] of args.matchAll(/["'`]([a-z][a-z_.]*)["'`]/g)) used.add(key);
  for (const code of ["none", "external", "internal"])
    for (const part of ["title", "caption"]) used.add(`modes.${code}.${part}`);
  for (const code of ["none", "external"]) used.add(`no_page.${code}`);
  for (const [, key] of source.matchAll(/\$t\(\s*["']include_item_add\.([a-z_.]+)["']/g))
    assert.equal(typeof key.split(".").reduce((n, p) => n?.[p], en), "string", key);
  for (const key of ["dialog_title_add", "dialog_title_edit"]) assert.equal(typeof en[key], "string");
  assert.ok(used.size > 40);
  for (const key of used)
    assert.equal(typeof key.split(".").reduce((n, p) => n?.[p], en.editor), "string", `editor.${key}`);
});

test("page values reuse the refined form with item wording for its product-specific lines", () => {
  const { ctx } = editor(saved());
  for (const key of Object.keys(ctx.augment_messages)) assert.equal(typeof refinedEn[key], "string", key);
  const form = read("../../../../page-builder/components/augment/form/LAugmentForm.vue");
  assert.match(form, /messages: \{ type: Object, default: null \}/);
  for (const key of Object.keys(ctx.augment_messages)) assert.match(form, new RegExp(`refined\\('${key}'\\)`));
  assert.equal(ctx.augment_messages.title, "Page values");
});

test("Add: code and address follow the title until the merchant edits them", () => {
  const { ctx } = editor();
  ctx.set("include_title", "Wireless Earbuds Case");
  assert.equal(ctx.include_code, "wireless_earbuds_case");
  ctx.set("mode", "internal");
  assert.equal(ctx.path, "wireless-earbuds-case");
  ctx.code_touched = ctx.path_touched = true;
  ctx.set("include_title", "Earbuds Case");
  assert.equal(ctx.include_code, "wireless_earbuds_case");
  assert.equal(ctx.path, "wireless-earbuds-case");
});

test("Add: Create needs an image and a title, and a page for a store page link", () => {
  const { ctx } = editor();
  assert.equal(ctx.footer_note, "Add an image and a title in Item to create the item.");
  assert.equal(ctx.can_submit, false);
  ctx.set("include_title", "Carry bag");
  assert.equal(ctx.missing, "image");
  ctx.onImageAdded({ error: null, file: { file: new Blob(["png"], { type: "image/png" }) } });
  assert.match(ctx.preview_image, /^blob:/);
  assert.equal(ctx.can_submit, true);
  assert.equal(ctx.footer_note, "");
  ctx.set("mode", "internal");
  assert.equal(ctx.footer_note, "Choose a page in Page content for the store page link.");
  assert.equal(ctx.can_submit, false);
  ctx.set("mode", null);
  ctx.onImageAdded({ error: { main: "File is too large" }, file: { file: new Blob(["x"]) } });
  assert.equal(ctx.include_image, null);
  assert.equal(ctx.preview_image, null);
  assert.equal(ctx.can_submit, false);
});

test("Edit: unsaved changes ignore page keys loaded empty; the note names the products", () => {
  const { ctx } = editor(saved());
  assert.equal(ctx.mode, "internal");
  assert.equal(ctx.dirty, false);
  assert.equal(ctx.footer_note, "Changes apply to all 5 products that show this item.");
  assert.equal(ctx.header_subtitle, "USB-C cable · 5 products");
  ctx.augment = [...ctx.augment, { key: "subtitle", value: null }]; // what loading the page adds
  assert.equal(ctx.dirty, false);
  ctx.augment[0].value = "Studio sound, on the go";
  assert.equal(ctx.dirty, true);
  assert.equal(ctx.footer_note, "Unsaved changes");
  ctx.augment[0].value = "Studio sound";
  ctx.include_title = "";
  assert.equal(ctx.footer_note, "Add a title in Item to save the item.");
  assert.equal(ctx.can_submit, false);

  assert.equal(editor(saved({ products_count: 1 })).ctx.footer_note, "Changes apply to the 1 product that shows this item.");
  assert.equal(editor(saved({ products_count: 0 })).ctx.footer_note, "");
  assert.equal(editor(saved({ products_count: undefined })).ctx.header_subtitle, "USB-C cable");
});

test("Edit: the store link is the saved address only", () => {
  const { ctx } = editor(saved());
  assert.equal(ctx.store_page_url, "https://demo.example/in/usb-c-cable-4");
  ctx.path = "renamed";
  assert.equal(ctx.store_page_url, "https://demo.example/in/usb-c-cable-4");
  assert.equal(editor(saved({ path: null })).ctx.store_page_url, null);
  assert.equal(editor().ctx.store_page_url, null);
  assert.equal(ctx.address_prefix, "https://demo.example/in/‎");
  assert.equal(ctx.translations_count, 2);
});

test("Edit sends the chosen link and clears the others", async () => {
  const sent = {};
  for (const mode of [null, "external", "internal"]) {
    const { ctx, requests, emitted } = editor(saved({ url: mode === "external" ? "https://maker.example" : null, path: mode === "internal" ? "usb-c-cable" : null }));
    ctx.$refs.augmentForm = { prepareSave: async () => true };
    await ctx.editInclude();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, "/POST_SHOP_INCLUDE_EDIT/1/4");
    sent[mode ?? "none"] = entries(requests[0].data);
    requests[0].resolve({ data: { include: { id: 4 } } });
    await settle();
    assert.deepEqual(emitted.at(-1), ["edit", { id: 4 }]);
  }
  assert.deepEqual(
    [sent.none.url, sent.none.path, sent.none.page_id, sent.none.augment],
    ["", "", "", ""],
  );
  assert.deepEqual(
    [sent.external.url, sent.external.path, sent.external.page_id],
    ["https://maker.example", "", ""],
  );
  assert.deepEqual(
    [sent.internal.url, sent.internal.path, sent.internal.page_id],
    ["", "usb-c-cable", "31"],
  );
  assert.equal(JSON.parse(sent.internal.augment)[0].value, "Studio sound");
  assert.equal(sent.none.photo, undefined);
});

test("Edit waits for the page values to be valid before sending", async () => {
  const { ctx, requests } = editor(saved());
  ctx.$refs.augmentForm = { prepareSave: async () => false };
  await ctx.editInclude();
  assert.equal(requests.length, 0);
});

test("Add sends the picked image with the item", async () => {
  const { ctx, requests, emitted, notices } = editor();
  ctx.set("include_title", "Carry bag");
  ctx.onImageAdded({ error: null, file: { file: new Blob(["png"], { type: "image/png" }) } });
  await ctx.addInclude();
  assert.equal(requests[0].url, "/POST_SHOP_INCLUDE_ADD/1");
  assert.deepEqual(entries(requests[0].data), { photo: "<file>", title: "Carry bag", code: "carry_bag" });
  requests[0].resolve({ data: { include: { id: 77 } } });
  await settle();
  assert.deepEqual(emitted.at(-1), ["add", { id: 77 }]);
  assert.equal(notices.at(-1)[0], "success");
  assert.equal(ctx.include_title, null); // ready for the next item
});

test("a slower page-values answer for a page no longer selected is ignored", async () => {
  const { ctx, augmentCalls } = editor();
  ctx.set("mode", "internal");
  ctx.set("page", { id: 1 });
  ctx.set("page", { id: 2 });
  assert.deepEqual(augmentCalls.map((call) => call.page_id), [1, 2]);
  augmentCalls[1].resolve({ augment: [{ key: "page-2" }] });
  await settle();
  assert.equal(ctx.busy_load, false);
  augmentCalls[0].resolve({ augment: [{ key: "page-1" }] });
  await settle();
  assert.deepEqual(ctx.augment.map((item) => item.key), ["page-2"]);
});

test("arrow keys move the link choice, left and right mirrored in right-to-left", () => {
  const press = (ctx, key, index) => {
    let prevented = false;
    ctx.onModeKey({ key, preventDefault: () => (prevented = true) }, index);
    return prevented;
  };
  const { ctx } = editor();
  assert.equal(press(ctx, "ArrowRight", 0), true);
  assert.equal(ctx.mode, "external");
  press(ctx, "ArrowLeft", 0);
  assert.equal(ctx.mode, "internal"); // wraps
  assert.equal(press(ctx, "Enter", 0), false);
  ctx.$vuetify.locale.isRtl = true;
  press(ctx, "ArrowRight", 1);
  assert.equal(ctx.mode, null);
  press(ctx, "ArrowDown", 1);
  assert.equal(ctx.mode, "internal");
});

//█████████████████████████████████████████████████████████████
// Section rail (like the product editor)
//█████████████████████████████████████████████████████████████
const rail = (ctx) =>
  Object.fromEntries(ctx.sections.map((item) => [item.code, { badge: item.badge && `${item.badge.text}:${item.badge.tone}`, dirty: item.dirty }]));

test("sections stay mounted, so a picked image and page values survive switching", () => {
  const template = descriptor.template.content;
  for (const code of ["item", "link", "page", "preview"])
    assert.match(template, new RegExp(`v-show="section === '${code}'"`), code);
  assert.doesNotMatch(template, /v-if="section ===/);
  assert.match(template, /<select :id="section_select_id" v-model="section">/);
  assert.match(template, /class="sd-modern-section-nav b-include-editor__nav"/);
});

test("Add: the rail marks what is still required", () => {
  const { ctx } = editor();
  assert.deepEqual(rail(ctx), {
    item: { badge: "Required:warning", dirty: false },
    link: { badge: "No link:neutral", dirty: false },
    page: { badge: "Off:muted", dirty: false },
    preview: { badge: null, dirty: false },
  });
  ctx.set("include_title", "Carry bag");
  ctx.onImageAdded({ error: null, file: { file: new Blob(["png"], { type: "image/png" }) } });
  ctx.set("mode", "internal");
  assert.equal(rail(ctx).item.badge, null);
  assert.equal(rail(ctx).link.badge, "Store page:accent");
  assert.equal(rail(ctx).page.badge, "Choose:warning");
  ctx.set("page", { id: 3, title: "Bag page" });
  assert.equal(rail(ctx).page.badge, null); // no page values loaded yet
  assert.equal(ctx.values_summary, "No page values yet");
});

test("Edit: badges show the link and filled values; dots mark the changed sections", () => {
  const { ctx } = editor(saved());
  assert.deepEqual(rail(ctx), {
    item: { badge: null, dirty: false },
    link: { badge: "Store page:accent", dirty: false },
    page: { badge: "1/2:neutral", dirty: false },
    preview: { badge: null, dirty: false },
  });
  assert.equal(ctx.values_summary, "1 of 2 page values filled");
  assert.equal(ctx.opens_summary, "Store page · Cable details");

  ctx.include_code = "cable";
  assert.deepEqual([rail(ctx).item.dirty, rail(ctx).link.dirty, rail(ctx).page.dirty], [true, false, false]);
  ctx.include_code = "usb_c_cable";
  ctx.augment[1].value = "Maker";
  assert.deepEqual([rail(ctx).item.dirty, rail(ctx).page.dirty, rail(ctx).page.badge], [false, true, "2/2:neutral"]);
  ctx.augment[1].value = "";

  ctx.set("mode", "external");
  ctx.url = "https://maker.example/cable";
  assert.equal(rail(ctx).link.dirty, true);
  assert.equal(rail(ctx).page.badge, "Off:muted");
  assert.equal(ctx.opens_summary, "Website · maker.example");
  ctx.url = "maker";
  assert.equal(ctx.opens_summary, "Website · maker");
  ctx.set("mode", null);
  assert.equal(ctx.opens_summary, "No link");

  // A new image counts as an Item change.
  const other = editor(saved()).ctx;
  other.onImageAdded({ error: null, file: { file: new Blob(["png"], { type: "image/png" }) } });
  assert.equal(rail(other).item.dirty, true);
});

test("the section heading follows the rail; a new item starts at Item; invalid page values open Page content", async () => {
  const { ctx } = editor(saved());
  ctx.set("section", "page");
  assert.deepEqual([ctx.current.title, ctx.current.icon], ["Page content", "web"]);
  ctx.section = "unknown";
  assert.equal(ctx.current.code, "item");
  ctx.section = "preview";
  ctx.init();
  assert.equal(ctx.section, "item");

  const scrolled = [];
  ctx.$refs.canvas = { $el: { scrollTo: (options) => scrolled.push(options) } };
  ctx.set("section", "link");
  assert.deepEqual(scrolled.map((options) => ({ ...options })), [{ top: 0 }]);

  ctx.$refs.augmentForm = { prepareSave: async () => false };
  assert.equal(await ctx.valuesReady(), false);
  assert.equal(ctx.section, "page");
});
