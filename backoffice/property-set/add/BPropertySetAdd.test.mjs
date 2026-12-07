// Property set editor, its name row and its values row: compile, copy parity, the section rail,
// Store/Custom names, order, values, preview, unsaved state, the saved payload and the add/edit requests.
// Run: node --test @selldone/components-vue/backoffice/property-set/add/BPropertySetAdd.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileScript, compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sfc = (path) => {
  const source = read(path);
  const { descriptor, errors } = parse(source);
  assert.deepEqual(errors, []);
  return { source, descriptor };
};
const editorFile = sfc("./BPropertySetAdd.vue");
const rowFile = sfc("../variant-row/BPropertySetVariantRow.vue");
const valuesFile = sfc("../variant-values/BPropertySetVariantValues.vue");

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
    } else if (ch === "/" && text[i + 1] === "/") i = text.indexOf("\n", i);
    else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0)
      return vm.runInNewContext(`(${text.slice(start, i + 1)})`);
  }
  throw new Error(`${name} not found in ${file}`);
}
const en = copyBlock("en.ts", "property_set_add").editor;
const fa = copyBlock("fa.ts", "property_set_add").editor;

const storeNames = {
  "global.variants.color": "Color",
  "global.variants.style": "Style",
  "global.variants.volume": "Size",
  "global.variants.weight": "Weight",
  "global.variants.count_in_pack": "Count in pack",
  "global.variants.type": "Material",
};
// vue-i18n semantics: `$t(key, named, n)` picks "zero | one | many" (or "one | many") and adds {count}.
function translate(key, a, b) {
  if (key in storeNames) return storeNames[key];
  const named = typeof a === "object" && a ? { ...a } : {};
  const plural = typeof a === "number" ? a : typeof b === "number" ? b : null;
  const prefix = "property_set_add.editor.";
  if (!key.startsWith(prefix)) return key; // global.* copy is not under test
  let text = key.slice(prefix.length).split(".").reduce((node, part) => node?.[part], en);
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

const ProductVariants = {
  color: { code: "color", name: "global.variants.color", icon: "palette" },
  style: { code: "style", name: "global.variants.style", icon: "style" },
  volume: { code: "volume", name: "global.variants.volume", icon: "equalizer" },
  weight: { code: "weight", name: "global.variants.weight", icon: "scale" },
  pack: { code: "pack", name: "global.variants.count_in_pack", icon: "all_inbox" },
  type: { code: "type", name: "global.variants.type", icon: "hive" },
};

// A component's options with imports replaced by stand-ins, and a plain `this` for them.
function mount({ descriptor }, props, extra = {}) {
  const requests = [];
  const notices = [];
  const emitted = [];
  const stubs = {
    "@selldone/core-js/enums/product/ProductVariants.ts": { ProductVariants },
    "@selldone/components-vue/plugins/notification/NotificationService.ts": {
      default: {
        showErrorAlert: (...args) => notices.push(["error", ...args]),
        showSuccessAlert: (...args) => notices.push(["success", ...args]),
        showLaravelError: (error) => notices.push(["laravel", error]),
      },
    },
  };
  const exports = {};
  const request = (method) => (url, data) =>
    new Promise((resolve, reject) => requests.push({ method, url, data, resolve, reject }));
  vm.runInNewContext(transpile(compileScript(descriptor, { id: "ps" }).content), {
    exports,
    require: (name) => ({ __esModule: true, default: {}, ...stubs[name] }),
    axios: { post: request("post"), put: request("put") },
    window: {
      API: new Proxy({}, { get: (_, name) => (...ids) => `/${String(name)}/${ids.join("/")}` }),
    },
  });
  const options = exports.default;
  const ctx = {
    ...props,
    $shop: { id: 42 },
    $t: translate,
    $tm: (key) => (key === "suggestions.property_set.title" ? ["Dress", "Foods"] : []),
    $n: (n) => String(n),
    $emit: (...args) => emitted.push(args),
    $refs: {},
    $nextTick: (fn) => Promise.resolve().then(fn),
    $vuetify: { locale: { isRtl: false } },
    $router: {
      hasRoute: (name) => name === "BPageShopSettingTheme",
      resolve: ({ params, hash }) => ({ href: `/shop/${params.shop_id}/settings/theme${hash}` }),
    },
    ...extra,
    ...options.data?.(),
  };
  for (const [name, fn] of Object.entries(options.methods || {})) ctx[name] = fn.bind(ctx);
  for (const [name, fn] of Object.entries(options.computed || {}))
    Object.defineProperty(ctx, name, { get: fn.bind(ctx), enumerable: true });
  options.created?.call(ctx);
  return { ctx, requests, notices, emitted };
}
const editor = (propertySet = null) => mount(editorFile, { propertySet });
const plain = (value) => JSON.parse(JSON.stringify(value)); // Values made inside the vm realm.
const settle = () => new Promise((resolve) => setImmediate(resolve));

// A custom set as saved: own order, three renamed variants, values on one, empty rows for the rest.
const beauty = (overrides = {}) => ({
  id: 2,
  title: "Beauty Products",
  description: "Skin and hair care.",
  variants: [
    { code: "style", name: "Gradient", icon: "gradient", values: ["S", "M", "L"] },
    { code: "volume", name: "Style Set", icon: "bakery_dining", values: null },
    { code: "color", name: "Color Codes", icon: "format_paint", values: [] },
    { code: "weight", name: null, icon: null, values: null },
    { code: "pack", name: null, icon: null, values: null },
    { code: "type", name: null, icon: null, values: null },
  ],
  products_count: 5,
  products: [{ id: 11, title: "Planter", icon: "a.jpg" }],
  created_at: "2024-12-18T09:00:00Z",
  updated_at: "2024-12-18T12:48:00Z",
  ...overrides,
});

//█████████████████████████████████████████████████████████████
test("the editor and both rows compile; the header icon is a bundled import that exists", () => {
  const files = [["editor", editorFile], ["row", rowFile], ["values", valuesFile]];
  for (const [name, { descriptor }] of files) {
    const script = compileScript(descriptor, { id: name });
    const template = compileTemplate({
      source: descriptor.template.content,
      filename: `${name}.vue`,
      id: name,
      // As in the production build.
      transformAssetUrls: { includeAbsolute: true },
      compilerOptions: { bindingMetadata: script.bindings },
    });
    assert.deepEqual(template.errors, [], name);
    if (name === "editor") {
      const icon = "../../../assets/icons/property-sets.svg";
      assert.match(template.code, new RegExp(`import _imports_0 from '${icon.replace(/\./g, "\\.")}'`));
      assert.ok(existsSync(new URL(icon, import.meta.url)), icon);
    }
  }
});

test("the rail and the phone select switch the same five sections", () => {
  const tpl = editorFile.descriptor.template.content;
  assert.match(tpl, /<nav[^>]*class="sd-modern-section-nav[^"]*"[^>]*:aria-label="t\('sections_label'\)"/s);
  assert.match(tpl, /:aria-current="section === item\.code \? 'location' : undefined"/);
  assert.match(tpl, /<select :id="section_select_id" v-model="section">/);
  for (const code of ["general", "names", "order", "values"])
    assert.ok(tpl.includes(`section === '${code}'`), code);
  // Order and Suggested values belong to custom names; store names show one card instead.
  assert.ok(tpl.includes(`v-else-if="!custom && ['order', 'values'].includes(section)"`));
  assert.ok(tpl.indexOf("['order', 'values'].includes(section)") < tpl.indexOf("section === 'order'"));
  assert.match(tpl, /<u-sortable-list[^>]*handle="\.b-property-set-editor__handle"/s);
});

test("English and Persian editor copy have the same keys, placeholders and plural branches", () => {
  const walk = (a, b, path) => {
    assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), `keys of ${path}`);
    for (const key of Object.keys(a)) {
      if (typeof a[key] === "object") walk(a[key], b[key], `${path}.${key}`);
      else {
        // A singular branch may spell its number ("1 product") or keep {count} ("{count} محصول").
        const vars = (s) => (s.match(/\{\w+\}/g) || []).filter((v) => v !== "{count}").sort();
        const branches = (s) => s.split(" | ");
        assert.equal(branches(b[key]).length, branches(a[key]).length, `branches of ${path}.${key}`);
        branches(a[key]).forEach((branch, i) =>
          assert.deepEqual(vars(branches(b[key])[i]), vars(branch), `placeholders of ${path}.${key}[${i}]`),
        );
      }
    }
  };
  walk(en, fa, "editor");
});

test("every editor key both components use exists", () => {
  const used = (source, prefix = "") => {
    const keys = new Set();
    for (const [, args] of source.matchAll(/(?<![$\w])t\(\s*([^()]*)/g))
      for (const [, key] of args.matchAll(/["'`]([a-z][a-z_.]*)["'`]/g)) keys.add(prefix + key);
    return keys;
  };
  const keys = used(editorFile.source);
  for (const code of ["store", "custom"])
    for (const part of ["title", "caption"]) keys.add(`modes.${code}.${part}`);
  for (const code of ["general", "names", "order", "values", "preview"])
    for (const part of ["title", "subtitle"]) keys.add(`sections.${code}.${part}`);
  for (const section of ["order", "values"]) keys.add(`needs_custom_${section}`);
  for (const key of used(rowFile.source, "row.")) keys.add(key);
  for (const key of used(valuesFile.source, "row.")) keys.add(key);
  assert.ok(keys.size > 70, `${keys.size} keys`);
  for (const key of keys) {
    if (["modes.", "sections.", "needs_custom_"].includes(key)) continue;
    assert.equal(typeof key.split(".").reduce((n, p) => n?.[p], en), "string", `editor.${key}`);
  }
});

test("rail badges: names changed, own order and value count only for custom names", () => {
  const badges = (ctx) =>
    Object.fromEntries(ctx.sections.map((item) => [item.code, [item.badge, item.accent && !!item.badge]]));
  const custom = editor(beauty()).ctx;
  assert.deepEqual(plain(badges(custom)), {
    general: [null, false],
    names: ["3 changed", true],
    order: ["Own", true],
    values: ["3", false],
    preview: [null, false],
  });
  assert.deepEqual(plain(custom.sections.map((item) => item.group)), [null, "On product pages", null, null, null]);

  const store = editor(beauty({ variants: null })).ctx;
  assert.deepEqual(plain(badges(store)), {
    general: [null, false],
    names: ["Store", false],
    order: [null, false],
    values: [null, false],
    preview: [null, false],
  });
  store.custom = true;
  assert.equal(store.sections[1].badge, "No changes");
  assert.equal(store.sections[1].accent, false);
});

test("sections: current title, the missing-name dot away from General, and a fresh start on open", () => {
  const { ctx } = editor(null);
  assert.equal(ctx.section, "general");
  assert.equal(ctx.current.title, "General");
  assert.equal(ctx.sections[0].missing, false, "General shows its own field error");
  ctx.section = "order";
  assert.equal(ctx.current.title, "Order");
  assert.equal(ctx.sections[0].missing, true);
  ctx.title = "Shoes";
  assert.equal(ctx.sections[0].missing, false);
  ctx.section = "nope";
  assert.equal(ctx.current.code, "general", "an unknown section falls back to General");
  ctx.section = "values";
  ctx.init();
  assert.equal(ctx.section, "general");
});

test("Use store order keeps names, icons and values and only restores the order", () => {
  const { ctx } = editor(beauty());
  assert.equal(ctx.own_order, true);
  ctx.useStoreOrder();
  assert.deepEqual(plain(ctx.variants.map((v) => v.code)), ["color", "style", "volume", "weight", "pack", "type"]);
  assert.deepEqual(plain(ctx.variants[1]), { code: "style", name: "Gradient", icon: "gradient", values: ["S", "M", "L"] });
  assert.equal(ctx.own_order, false);
  assert.equal(ctx.sections[2].badge, null);
  assert.equal(ctx.dirty, true);
});

test("a saved custom set opens with its own order, then any store code it lacks", () => {
  const set = beauty();
  set.variants = set.variants.slice(0, 3).concat({ code: "nope", name: "Ghost" }, { code: "style", name: "Twice" });
  const { ctx } = editor(set);
  assert.equal(ctx.is_edit, true);
  assert.equal(ctx.custom, true);
  assert.deepEqual(plain(ctx.variants.map((v) => v.code)), ["style", "volume", "color", "weight", "pack", "type"]);
  assert.deepEqual(plain(ctx.variants[0]), { code: "style", name: "Gradient", icon: "gradient", values: ["S", "M", "L"] });
  assert.deepEqual(plain(ctx.variants[3]), { code: "weight", name: "", icon: "", values: [] });
  set.variants[0].values.push("XL");
  assert.equal(ctx.variants[0].values.length, 3, "rows are copies, not the list's row");
  assert.equal(ctx.dirty, false);
  assert.equal(ctx.can_submit, false);
  assert.equal(ctx.header_subtitle, "Beauty Products · 5 products");
  assert.equal(ctx.footer_note, "5 products");
});

test("a store-names set and a new set start on Store names, in store order", () => {
  for (const set of [beauty({ variants: null }), null, { id: null, title: "Copy" }]) {
    const { ctx } = editor(set);
    assert.equal(ctx.custom, false);
    assert.deepEqual(plain(ctx.variants.map((v) => v.code)), ["color", "style", "volume", "weight", "pack", "type"]);
    assert.deepEqual(plain(ctx.preview.map((row) => [row.name, row.icon, row.was])), [
      ["Color", "palette", null], ["Style", "style", null], ["Size", "equalizer", null],
      ["Weight", "scale", null], ["Count in pack", "all_inbox", null], ["Material", "hive", null],
    ]);
    assert.ok(ctx.preview.every((row) => row.values.length === 0), "store names carry no values");
  }
  assert.equal(editor(null).ctx.header_subtitle, "Rename variants for one product family");
  assert.equal(editor(null).ctx.theme_variants_url, "/shop/42/settings/theme#variants");
});

test("summary and customer preview follow names, icons, order and values", () => {
  const { ctx } = editor(beauty());
  assert.equal(ctx.variants_summary, "3 of 6 changed · own order · 3 suggested values");
  assert.deepEqual(plain(ctx.preview.slice(0, 4).map((row) => [row.name, row.icon, row.was])), [
    ["Gradient", "gradient", "Style"],
    ["Style Set", "bakery_dining", "Size"],
    ["Color Codes", "format_paint", "Color"],
    ["Weight", "scale", null],
  ]);

  // Same name as the store, an icon of its own; then store order back.
  ctx.setVariant(0, { ...ctx.variants[0], name: "Style", values: [] });
  ctx.moveVariant(0, 2);
  assert.deepEqual(plain(ctx.variants.map((v) => v.code).slice(0, 3)), ["color", "volume", "style"]);
  ctx.moveVariant(1, 1);
  assert.deepEqual(plain(ctx.variants.map((v) => v.code).slice(0, 3)), ["color", "style", "volume"]);
  ctx.moveVariant(0, -1); // Already first: nothing moves.
  assert.equal(ctx.variants[0].code, "color");
  assert.equal(ctx.variants_summary, "3 of 6 changed · store order");
  assert.equal(ctx.preview[1].was, null);
  assert.equal(ctx.preview[1].icon, "gradient");
});

test("unsaved state, footer note and the save button", () => {
  const { ctx } = editor(beauty());
  ctx.title = "Beauty";
  assert.equal(ctx.dirty, true);
  assert.equal(ctx.can_submit, true);
  assert.equal(ctx.footer_note, "Unsaved changes · applies to all 5 products that use this set");
  ctx.title = "  ";
  assert.equal(ctx.can_submit, false);
  assert.equal(ctx.footer_note, "Add a name to save this set.");
  ctx.title = "Beauty Products ";
  assert.equal(ctx.dirty, false, "surrounding spaces are not a change");

  const one = editor(beauty({ products_count: 1 })).ctx;
  one.description = "";
  assert.equal(one.footer_note, "Unsaved changes · applies to the 1 product that uses this set");
  const unused = editor(beauty({ products_count: 0 })).ctx;
  unused.description = "";
  assert.equal(unused.footer_note, "Unsaved changes");

  const add = editor(null).ctx;
  assert.equal(add.can_submit, false);
  assert.equal(add.footer_note, "Add a name to create this set.");
  assert.deepEqual(plain(add.suggestions), ["Dress", "Foods"]);
  add.title = "Dress";
  assert.equal(add.can_submit, true);
  assert.equal(add.footer_note, "Ready to add. Choose it for products afterwards.");
});

test("switching a saved custom set to Store names warns what saving clears", () => {
  const { ctx } = editor(beauty());
  assert.equal(ctx.clears_custom, false);
  ctx.custom = false;
  assert.equal(ctx.clears_custom, true);
  assert.equal(ctx.dirty, true);
  assert.equal(
    translate("property_set_add.editor.clear_warning", { count: 5 }, 5),
    "Saving clears this set's custom names, icons, order and suggested values. Its 5 products go back to the store names.",
  );
  assert.equal(editor(beauty({ variants: null })).ctx.clears_custom, false);
  const fresh = editor(null).ctx;
  fresh.custom = true;
  fresh.custom = false;
  assert.equal(fresh.clears_custom, false);
});

test("the saved payload trims, sends empty as null and drops rows for Store names", () => {
  const { ctx } = editor(beauty());
  ctx.title = "  Beauty ";
  ctx.description = "  ";
  ctx.setVariant(3, { ...ctx.variants[3], name: " Grams ", icon: "  " });
  assert.deepEqual(plain(ctx.payload()), {
    title: "Beauty",
    description: null,
    variants: [
      { code: "style", name: "Gradient", icon: "gradient", values: ["S", "M", "L"] },
      { code: "volume", name: "Style Set", icon: "bakery_dining", values: null },
      { code: "color", name: "Color Codes", icon: "format_paint", values: null },
      { code: "weight", name: "Grams", icon: null, values: null },
      { code: "pack", name: null, icon: null, values: null },
      { code: "type", name: null, icon: null, values: null },
    ],
  });
  ctx.custom = false;
  assert.equal(ctx.payload().variants, null);
});

test("Add posts once and hands the new set to the list; errors keep the editor open", async () => {
  const { ctx, requests, notices, emitted } = editor(null);
  ctx.addPropertySet();
  assert.equal(requests.length, 0, "no name, no request");

  ctx.title = "Shoes";
  ctx.custom = true;
  ctx.addPropertySet();
  assert.equal(ctx.busy, true);
  assert.equal(requests[0].method, "post");
  assert.equal(requests[0].url, "/POST_ADD_PROPERTY_SET/42");
  assert.equal(requests[0].data.variants.length, 6);
  requests[0].resolve({ data: { error: true, error_msg: "Limit reached" } });
  await settle();
  assert.deepEqual(notices[0], ["error", null, "Limit reached"]);
  assert.equal(emitted.length, 0);
  assert.equal(ctx.busy, false);

  ctx.addPropertySet();
  requests[1].resolve({ data: { property_set: { id: 9, title: "Shoes" } } });
  await settle();
  assert.deepEqual(notices[1], ["success", null, "The property set has been added."]);
  assert.deepEqual(plain(emitted), [["add", { id: 9, title: "Shoes" }]]);
});

test("Edit puts all three fields so clearing is saved, then reports the saved set", async () => {
  const { ctx, requests, emitted } = editor(beauty());
  ctx.editPropertySet();
  assert.equal(requests.length, 0, "nothing changed, nothing sent");

  ctx.custom = false;
  ctx.editPropertySet();
  assert.equal(requests[0].method, "put");
  assert.equal(requests[0].url, "/PUT_EDIT_PROPERTY_SET/42/2");
  assert.deepEqual(plain(requests[0].data), { title: "Beauty Products", description: "Skin and hair care.", variants: null });
  requests[0].resolve({ data: { property_set: { id: 2, variants: null } } });
  await settle();
  assert.equal(ctx.dirty, false);
  assert.deepEqual(plain(emitted), [["edit", { id: 2, variants: null }]]);
});

//―――――――――――――――――――――― Variant rows ――――――――――――――――――――――
const row = (modelValue) => mount(rowFile, { modelValue, disabled: false });
const valuesRow = (modelValue) => mount(valuesFile, { modelValue, disabled: false });

test("row: store name in the label, changed only against the store's name or icon", () => {
  const { ctx } = row({ code: "volume", name: "", icon: "", values: [] });
  assert.deepEqual(plain(ctx.store), { name: "Size", icon: "equalizer" });
  assert.equal(ctx.icon_shown, "equalizer");
  assert.equal(ctx.changed, false);
  assert.equal(row({ code: "volume", name: "Size", icon: "equalizer", values: [] }).ctx.changed, false);
  assert.equal(row({ code: "volume", name: "Fit", icon: "", values: [] }).ctx.changed, true);
  const iconOnly = row({ code: "volume", name: "", icon: " straighten ", values: [] }).ctx;
  assert.equal(iconOnly.changed, true);
  assert.equal(iconOnly.icon_shown, "straighten");
  assert.equal(row({ code: "nope", name: "", icon: "", values: [] }).ctx.store, null);
});

test("row: names only; reset clears name and icon and keeps the values", () => {
  const tpl = rowFile.descriptor.template.content;
  assert.ok(!/add_value|move_up|values/.test(tpl), "order and values have their own sections");
  assert.ok(tpl.includes(`:disabled="disabled || (!modelValue.name && !modelValue.icon)"`));
  const { ctx, emitted } = row({ code: "type", name: "Fabric", icon: "texture", values: ["Silk"] });
  ctx.update({ name: "", icon: "" });
  assert.deepEqual(plain(emitted), [["update:modelValue", { code: "type", name: "", icon: "", values: ["Silk"] }]]);
});

test("values row: shows the set's own name and icon, else the store's", () => {
  const named = valuesRow({ code: "volume", name: " Fit ", icon: "straighten", values: null }).ctx;
  assert.equal(named.name, "Fit");
  assert.equal(named.icon, "straighten");
  assert.deepEqual(plain(named.values), []);
  const store = valuesRow({ code: "volume", name: "", icon: "", values: ["S"] }).ctx;
  assert.equal(store.name, "Size");
  assert.equal(store.icon, "equalizer");
  assert.equal(valuesRow({ code: "nope", name: "", icon: "", values: [] }).ctx.store, null);
});

test("values row: suggested values are added once, trimmed, and removed by position", () => {
  const { ctx, emitted } = valuesRow({ code: "style", name: "", icon: "", values: ["S"] });
  ctx.openDraft();
  assert.equal(ctx.adding, true);
  ctx.draft = " M ";
  ctx.commitValue({ type: "keydown" });
  assert.deepEqual(plain(emitted.at(-1)), ["update:modelValue", { code: "style", name: "", icon: "", values: ["S", "M"] }]);
  assert.equal(ctx.adding, true, "Enter keeps the field open for the next value");
  ctx.draft = "S";
  const before = emitted.length;
  ctx.commitValue({ type: "keydown" });
  assert.equal(emitted.length, before, "a value already listed is not added twice");
  ctx.draft = "L";
  ctx.commitValue(false);
  assert.equal(ctx.adding, false, "leaving the field closes it");
  ctx.removeValue(0);
  assert.deepEqual(plain(emitted.at(-1)), ["update:modelValue", { code: "style", name: "", icon: "", values: [] }]);
});
