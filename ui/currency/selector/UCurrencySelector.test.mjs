import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createI18n } from "vue-i18n";
import { transformItem } from "vuetify/lib/composables/list-items.js";
import ts from "typescript";

const Currency = {
  USD: { code: "USD", name: "currency.USD", enable: true },
  OLD: { code: "OLD", name: "currency.OLD", enable: false },
};

function load(source, modules, extra = "") {
  const { outputText } = ts.transpileModule(source + extra, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("require", "exports", outputText)((path) => {
    const key = Object.keys(modules).find((name) => path === name || path.endsWith("/" + name));
    if (!key) throw new Error(`Unexpected module ${path}`);
    return { __esModule: true, ...modules[key] };
  }, exports);
  return exports;
}

const vue = await import("vue");
const lodash = await import("lodash-es");
const { default: CurrencyMixin } = load(
  readFileSync(new URL("../../../mixin/currency/CurrencyMixin.ts", import.meta.url), "utf8"),
  { Currency: { Currency }, helper: {}, "lodash-es": lodash, numeral: {} },
);
const { descriptor } = parse(readFileSync(new URL("./UCurrencySelector.vue", import.meta.url), "utf8"));
const template = compileTemplate({ source: descriptor.template.content, filename: "UCurrencySelector.vue", id: "currency" });
const compiled = load(
  descriptor.script.content,
  { vue, Currency: { Currency }, "UCurrencyIcon.vue": { default: { render: () => null } }, "CurrencyMixin.ts": { default: CurrencyMixin } },
  "\n" + template.code,
);

// Vuetify builds the selected item from the raw model value when the list does not contain it.
const autocomplete = {
  props: ["modelValue", "items", "itemTitle", "itemValue"],
  setup: (props, { slots }) => () => {
    const listed = props.items.find((item) => item.code === props.modelValue);
    const internalItem = transformItem(
      { itemTitle: props.itemTitle, itemValue: props.itemValue, itemChildren: "children", itemProps: "props", itemType: "type" },
      listed ?? props.modelValue,
    );
    return h("div", [h("b", internalItem.title), slots.selection({ internalItem })]);
  },
};

function render(modelValue) {
  const app = createSSRApp({ ...compiled.default, render: compiled.render }, { modelValue, saveLocalStorage: false });
  app.use(createI18n({ legacy: false, locale: "en", missingWarn: false, messages: { en: { currency: { USD: "US Dollar", OLD: "Old Coin" } } } }));
  app.mixin({ methods: { isObject: (value) => value instanceof Object } });
  app.config.globalProperties.$route = { query: {} };
  app.config.warnHandler = () => {};
  app.component("VAutocomplete", autocomplete);
  return renderToString(app);
}

test("a listed currency shows its translated name", async () => {
  assert.match(await render("USD"), /<b>US Dollar<\/b>.*US Dollar/);
});

test("a saved currency missing from the list renders without breaking the page", async () => {
  assert.match(await render("OLD"), /<b>Old Coin<\/b>.*Old Coin/);
  assert.match(await render("XXX"), /<b><\/b>/);
});
