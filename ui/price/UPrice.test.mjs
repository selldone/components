import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileStyle, compileTemplate, parse } from "@vue/compiler-sfc";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { JSDOM } from "jsdom";
import { isObject, isString } from "lodash-es";
import numeral from "numeral";
import ts from "typescript";

const modules = {};
// The storefront sets window.$language before $i18n.locale; each render replaces it.
const sandboxWindow = {};
function evaluate(path) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports,
    window: sandboxWindow,
    require(name) {
      if (/\.(svg|png)$/.test(name)) return name;
      if (name.includes("CurrencyMixin")) return { default: modules.mixin };
      if (name.includes("CurrencyHelper")) return modules.helper;
      if (name.includes("/Currency")) return modules.currency;
      if (name === "./Calendar") return modules.calendar;
      if (name === "@selldone/core-js/helper") return modules.helper;
      if (name === "@selldone/core-js/models" || /StorefrontLocalStorages|SetupService|TrackConfig/.test(name)) return {};
      if (name === "lodash-es") return { isObject, isString };
      assert.equal(name, "numeral");
      return { default: numeral };
    },
  });
  return exports;
}
modules.calendar = evaluate("../../../core-js/enums/language/Calendar.ts");
modules.language = evaluate("../../../core-js/enums/language/Language.ts");
modules.currency = evaluate("../../../core-js/enums/payment/Currency.ts");
modules.helper = evaluate("../../../core-js/helper/currency/CurrencyHelper.ts");
modules.mixin = evaluate("../../mixin/currency/CurrencyMixin.ts").default;
const filename = new URL("./UPrice.vue", import.meta.url).pathname;
const { descriptor, errors } = parse(readFileSync(new URL("./UPrice.vue", import.meta.url), "utf8"), { filename });
assert.deepEqual(errors, []);
const script = ts.transpileModule(descriptor.script.content, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS } }).outputText;
const componentExports = {};
vm.runInNewContext(script, { exports: componentExports, require: name => name.includes("CurrencyMixin") ? { default: modules.mixin } : modules.helper });
const template = compileTemplate({ source: descriptor.template.content, filename, id: "data-v-price-test", scoped: true });
assert.deepEqual(template.errors, []);
const templateExports = {};
vm.runInNewContext(ts.transpileModule(template.code, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS } }).outputText, { exports: templateExports, require: () => Vue });
const style = compileStyle({ source: descriptor.styles[0].content, filename, id: "data-v-price-test", scoped: true, preprocessLang: "scss" });
assert.deepEqual(style.errors, []);
const component = { ...componentExports.default, __scopeId: "data-v-price-test", render: templateExports.render };

/**
 * `locale` renders like a storefront app (`$localizedPrices`, window.$language as the storefront sets it for an
 * i18n code); without it the component behaves as in dashboards. `theme` adds price_format / price_symbol_space.
 */
async function render(props = {}, { ancestorClass = "", rootClass = "", reverse = false, locale, theme = {} } = {}) {
  const app = Vue.createSSRApp({ render: () => Vue.h("div", { class: ancestorClass }, Vue.h(component, { amount: 120, currency: "USD", ...props, class: rootClass })) });
  app.provide("$productEmbedCurrency", modules.currency.Currency.USD);
  if (locale !== undefined) app.provide("$localizedPrices", true);
  sandboxWindow.$language = modules.language.Language[locale];
  const warnings = [];
  app.config.warnHandler = message => warnings.push(message);
  Object.assign(app.config.globalProperties, {
    $t: key => key,
    ...(locale !== undefined ? { $i18n: { locale } } : {}),
    isObject,
    getShop: () => ({ theme: { reverse_currency: reverse, ...theme } }),
    numeralFormat: (value, format) => numeral(value).format(format),
  });
  app.component("VTooltip", { render: () => null });
  const dom = new JSDOM(`<style>${style.code}.old-amount{display:block;width:400px}.text-decoration-line-through{text-decoration:line-through!important}</style>${await renderToString(app)}`);
  const price = dom.window.document.querySelector(".u--price");
  const value = price?.querySelector(".u--price__value");
  const strokes = value ? [...dom.window.document.styleSheets[0].cssRules].filter(rule => rule.selectorText?.includes("::after") && rule.selectorText.split(",").some(selector => value.matches(selector.trim().replace(/::after$/, "")))) : [];
  assert.deepEqual(warnings, []);
  return { dom, price, value, strokes };
}

// Visible text with the no-break space kept, other template whitespace dropped.
const text = element => element.textContent.replace(/[ \n\t]+/g, "");
const NBSP = "\u00a0";

test("discount uses one intrinsic stroke across the original currency, integer and smaller fraction", async () => {
  for (const options of [{}, { reverse: true }, { rootClass: "old-amount" }, { rootClass: "text-decoration-line-through" }, { ancestorClass: "text-decoration-line-through" }]) {
    const f = await render({ lineThrough: !options.rootClass?.includes("text-decoration") && !options.ancestorClass }, options);
    assert.equal(f.strokes.length, 1);
    assert.equal(f.dom.window.getComputedStyle(f.value).display, "inline-block");
    assert.equal(f.dom.window.getComputedStyle(f.value).whiteSpace, "nowrap");
    assert.equal(f.value.querySelector(".small").textContent, ".00");
    assert.equal(f.value.textContent.replace(/\s/g, ""), options.reverse ? "120.00$" : "$120.00");
    assert.equal(f.price.querySelector(":scope > span > .small"), f.value.querySelector(".small"), "Existing fractional typography selectors keep their direct-child contract");
    assert.equal(f.value.querySelectorAll(".line-through,.text-decoration-line-through").length, 0);
    assert.equal(parseFloat(f.strokes[0].style.getPropertyValue("inset-inline")), 0);
    assert.equal(f.strokes[0].style.getPropertyValue("inset-block-start"), "50%");
    assert.equal(f.strokes[0].style.getPropertyValue("border-block-start"), "1px solid currentColor");
    assert.equal(f.strokes[0].style.getPropertyValue("pointer-events"), "none");
    if (options.rootClass === "old-amount") assert.equal(f.dom.window.getComputedStyle(f.price).width, "400px");
    f.dom.window.close();
  }
});

test("plain, compact, negative and named currencies retain native formatting without a second decoration", async () => {
  const plain = await render();
  assert.equal(plain.strokes.length, 0);
  plain.dom.window.close();
  const negative = await render({ amount: -120.5, lineThrough: true });
  assert.equal(negative.value.textContent.replace(/\s/g, ""), "$-120.50");
  negative.dom.window.close();
  const compact = await render({ amount: 1200, compact: true, lineThrough: true });
  assert.equal(compact.value.querySelector(".small"), null);
  assert.equal(compact.value.textContent.replace(/\s/g, ""), "$1.2k");
  compact.dom.window.close();
  const named = await render({ currency: "IRR", lineThrough: true });
  assert.ok(named.value.querySelector(".cur-name"));
  assert.equal(named.strokes.length, 1);
  assert.equal(named.dom.window.getComputedStyle(named.value).whiteSpace, "nowrap", "A named currency stays on the same atomic price line");
  named.dom.window.close();
});

test("hidden zero and invalid amounts never acquire the discount stroke", async () => {
  for (const props of [{ amount: 0, notShowZero: true }, { amount: null }, { amount: undefined }, { amount: "unavailable" }]) {
    const f = await render({ ...props, lineThrough: true });
    assert.ok(!f.value);
    assert.equal(f.strokes.length, 0);
    f.dom.window.close();
  }
});

test("storefront prices follow the shopper's language: German decimal comma with a real space", async () => {
  const de = { locale: "de", reverse: true };
  const small = await render({ amount: 29.9, currency: "EUR" }, de);
  assert.equal(text(small.value), `29,90${NBSP}€`);
  assert.equal(small.value.querySelector(".small").textContent, ",90");
  small.dom.window.close();

  const large = await render({ amount: 1234.5, currency: "EUR" }, de);
  assert.equal(text(large.value), `1.234,50${NBSP}€`);
  assert.equal([...large.value.children].at(-1).className, "me-1", "The no-break space replaces the legacy start margin");
  large.dom.window.close();

  const signFirst = await render({ amount: 1234567.5, currency: "EUR" }, { locale: "de" });
  assert.equal(text(signFirst.value), `€${NBSP}1.234.567,50`);
  signFirst.dom.window.close();

  for (const [props, expected] of [
    [{ amount: -120.5, currency: "EUR" }, `-120,50${NBSP}€`],
    [{ amount: 0.001, currency: "EUR" }, `0,00${NBSP}€`],
    [{ amount: -0.001, currency: "EUR" }, `0,00${NBSP}€`],
    [{ amount: 1200, currency: "EUR", compact: true }, `1,2k${NBSP}€`],
    [{ amount: 1.005, currency: "EUR" }, `1,01${NBSP}€`], // decimal half-up like numeral
    [{ amount: 0.12345678, currency: "BTC" }, `0,123457${NBSP}₿`], // optional digits keep the currency's maximum
    [{ amount: 2, currency: "BTC" }, `2${NBSP}₿`],
  ]) {
    const f = await render(props, de);
    assert.equal(text(f.value), expected, JSON.stringify(props));
    f.dom.window.close();
  }
});

test("English and fallback storefronts keep today's look", async () => {
  // "xx" and null leave window.$language unset (unknown or not yet loaded language): en-US.
  for (const options of [{ locale: "en" }, { locale: "xx" }, { locale: null }]) {
    const start = await render({ amount: 1234.5 }, options);
    assert.equal(text(start.value), "$1,234.50", JSON.stringify(options));
    assert.equal(start.value.querySelector(".small").textContent, ".50");
    start.dom.window.close();
    const end = await render({ amount: 1234.5 }, { ...options, reverse: true });
    assert.equal(text(end.value), "1,234.50$");
    assert.equal([...end.value.children].at(-1).className, "mx-1", "No language space keeps the legacy margin");
    end.dom.window.close();
  }
  const fr = await render({ amount: 1234.5, currency: "EUR" }, { locale: "fr", reverse: true });
  assert.equal(text(fr.value), `1\u202f234,50${NBSP}€`);
  fr.dom.window.close();
});

test("Persian storefronts keep Latin digits and their named currency inside an RTL page", async () => {
  const fa = { locale: "fa", ancestorClass: "v-locale--is-rtl" };
  const named = await render({ amount: 12345670, currency: "IRR" }, fa);
  assert.ok(named.dom.window.document.querySelector(".v-locale--is-rtl .u--price"));
  assert.equal(text(named.value), "1,234,567global.currency.IRR_alt");
  assert.ok(named.value.querySelector(".cur-name"));
  assert.doesNotMatch(named.value.textContent, /[۰-۹٬٫]/);
  named.dom.window.close();

  const usd = await render({ amount: 1234.5 }, fa);
  assert.equal(text(usd.value), `$${NBSP}1,234.50`, "fa-IR writes a space after the sign");
  assert.equal(usd.value.querySelector(".small").textContent, ".50");
  usd.dom.window.close();
});

test("the shop's price format overrides the language, and its space switch wins both ways", async () => {
  for (const [theme, locale, expected] of [
    [{ price_format: "dot_comma" }, "en", "$1.234,50"],
    [{ price_format: "comma_dot" }, "de", `$${NBSP}1,234.50`],
    [{ price_format: "space_comma", price_symbol_space: true }, "en", `$${NBSP}1${NBSP}234,50`],
    [{ price_format: "apostrophe_dot", price_symbol_space: false }, "de", "$1’234.50"],
    [{ price_format: "dot_comma" }, "es", `$${NBSP}1.234,50`], // fixed grouping, unlike es-ES "1234,50"
    [{ price_format: "constructor" }, "de", `$${NBSP}1.234,50`], // unknown codes follow the language
  ]) {
    const f = await render({ amount: 1234.5 }, { locale, theme });
    assert.equal(text(f.value), expected, JSON.stringify(theme));
    f.dom.window.close();
  }
  const tight = await render({ amount: 29.9, currency: "EUR" }, { locale: "de", reverse: true, theme: { price_symbol_space: false } });
  assert.equal(text(tight.value), "29,90€");
  assert.equal([...tight.value.children].at(-1).className, "me-1");
  tight.dom.window.close();
});

test("a storefront language switch re-runs cached computed prices", () => {
  const i18n = Vue.reactive({ locale: "en" });
  const context = { $localizedPrices: true, $i18n: i18n, getShop: () => ({ theme: {} }), GetUserSelectedCurrency: () => null };
  sandboxWindow.$language = modules.language.Language.en;
  const price = Vue.computed(() => modules.mixin.methods.FormatNumberCurrency.call({ ...modules.mixin.methods, ...context }, 1234.5, "EUR"));
  assert.equal(price.value, "1,234.50");
  // StorefrontMixin.setCurrentLanguage sets window.$language before $i18n.locale.
  sandboxWindow.$language = modules.language.Language.de;
  i18n.locale = "de";
  assert.equal(price.value, "1.234,50");
});

test("dashboards ignore the language and the shop's price format", async () => {
  const f = await render({ amount: 1234.5, currency: "EUR" }, { reverse: true, theme: { price_format: "dot_comma", price_symbol_space: true } });
  assert.equal(text(f.value), "1,234.50€");
  assert.equal([...f.value.children].at(-1).className, "mx-1");
  f.dom.window.close();
});
