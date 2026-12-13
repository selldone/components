import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import ts from "typescript";

// Vue's DOM renderer records the document when it is imported.
const { window } = new JSDOM();
const { document, Element, SVGElement } = window;
Object.assign(globalThis, { window, document, Element, SVGElement });
after(() => window.close());
const Vue = await import("vue");
const { compileStyleAsync, compileTemplate, parse } = await import("@vue/compiler-sfc");

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
function evaluate(source, require) {
  const exports = {};
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } });
  vm.runInNewContext(outputText, { exports, require });
  return exports;
}
const core = "../../../../../../core-js/";
const modules = {
  vue: Vue,
  "@selldone/core-js/enums/payment/Currency": evaluate(read(core + "enums/payment/Currency.ts"), path => ({ default: path })),
  "@selldone/core-js/helper/number/NumberHelper": evaluate(read(core + "helper/number/NumberHelper.ts")),
};
const filename = "BOrderPaymentCaptureSheet.vue";
const { descriptor, errors } = parse(read(filename), { filename });
assert.deepEqual(errors, []);
const id = "capture-sheet";
const template = compileTemplate({ source: descriptor.template.content, filename, id });
assert.deepEqual(template.errors, []);
const sheet = evaluate(descriptor.script.content, path => modules[path]).default;
sheet.render = evaluate(template.code, path => modules[path]).render;
for (const style of descriptor.styles) {
  const compiled = await compileStyleAsync({ source: style.content, filename, id, scoped: style.scoped, preprocessLang: style.lang });
  assert.deepEqual(compiled.errors, []);
}

function mount(t, payment = {}, bill = false) {
  const captures = [];
  const props = Vue.reactive({
    payment: { id: 12, amount: 318, currency: "USD", unique_id: "fixture-payment",
      gateway: { code: "stripe_usd", name: "Stripe" }, ...payment },
    modelValue: true, busy: false, bill,
  });
  const app = Vue.createApp({ render: () => Vue.h(sheet, {
    ...props, onCapture: amount => captures.push(amount),
    "onUpdate:modelValue": value => { props.modelValue = value; },
  }) });
  app.config.warnHandler = message => assert.fail(message);
  app.config.globalProperties.USER = () => null;
  app.config.globalProperties.$t = (key, values = {}) => [key, ...Object.values(values)].join(" ");
  app.component("VBottomSheet", {
    props: ["modelValue"], render() { return this.modelValue ? Vue.h("section", this.$slots.default()) : null; },
  });
  for (const [component, tag] of Object.entries({
    VCard: "div", VCardText: "div", VCardActions: "footer", VIcon: "i", VBtn: "button", VTooltip: "span",
  })) app.component(component, { render() { return Vue.h(tag, this.$slots.default?.()); } });
  const host = document.body.appendChild(document.createElement("div"));
  app.mount(host);
  t.after(() => { app.unmount(); host.remove(); });
  const get = selector => host.querySelector(selector);
  const input = () => get('input[type="text"]');
  const confirm = () => get('input[type="checkbox"]');
  const submit = () => get(".b-capture__submit");
  const edit = async value => {
    input().value = value;
    input().dispatchEvent(new window.Event("input"));
    await Vue.nextTick();
  };
  return { props, captures, get, input, confirm, submit, edit };
}

test("open at the full authorization, preview a partial capture, and reset consent on edit and reopen", async t => {
  const { props, captures, get, input, confirm, submit, edit } = mount(t);
  assert.equal(input().value, "318.00");
  assert.equal(get(".b-capture__center bdi").textContent, "100%");
  assert.equal(submit().disabled, true);
  get(".b-capture__details").click();
  get(".b-capture__presets button:nth-child(3)").click();
  await Vue.nextTick();
  assert.match(get(".b-capture__reference").textContent, /fixture-payment/);
  assert.equal(input().value, "238.50");
  assert.equal(get(".arc").getAttribute("stroke-dasharray"), "75 100");
  assert.match(get(".b-capture__totals").textContent, /release_stripe.*\$79\.50/);
  assert.match(get('[role="status"]').textContent, /less_stripe_body/);
  confirm().click();
  await Vue.nextTick();
  assert.equal(submit().disabled, false);
  await edit("۲۵۰٫۵");
  assert.equal(confirm().checked, false);
  assert.equal(submit().disabled, true);
  input().dispatchEvent(new window.Event("blur"));
  await Vue.nextTick();
  assert.equal(input().value, "250.50");
  confirm().click();
  await Vue.nextTick();
  get(".b-capture__actions button").click();
  await Vue.nextTick();
  assert.equal(props.modelValue, false);
  assert.equal(input(), null);
  props.modelValue = true;
  await Vue.nextTick();
  assert.equal(input().value, "318.00");
  assert.equal(get(".b-capture__reference"), null);
  assert.equal(confirm().checked, false);
  assert.deepEqual(captures, []);
});

test("extra amount has a separate arc and warning, and busy prevents repeat submission and close", async t => {
  const { props, captures, get, input, confirm, submit, edit } = mount(t, { amount: 100 });
  await edit("١٢٥٫٠٠");
  assert.equal(get(".arc").getAttribute("stroke-dasharray"), "100 100");
  assert.equal(get(".extra").getAttribute("stroke-dasharray"), "25 100");
  assert.match(get('[role="status"]').textContent, /title_more_stripe/);
  assert.match(get(".b-capture__verify").textContent, /extra_verify.*\$125\.00.*\$25\.00/);
  submit().click();
  assert.deepEqual(captures, []);
  confirm().click();
  await Vue.nextTick();
  submit().click();
  assert.deepEqual(captures, [125]);
  props.busy = true;
  await Vue.nextTick();
  for (const control of [input(), confirm(), submit(), get(".b-capture__presets button"), get(".b-capture__actions button")]) {
    assert.ok(control.disabled);
  }
  submit().click();
  get(".b-capture__actions button").click();
  assert.equal(props.modelValue, true);
  assert.deepEqual(captures, [125]);
});

test("currency precision governs input, rounded presets and emitted major units", async t => {
  for (const [currency, amount, half, invalid, valid, expected] of [
    ["JPY", 101, "51", "50.5", "٥٠", 50],
    ["KWD", 1.235, "0.618", "1.2301", "۰٫۱۲۵", 0.125],
    ["SOL", 1, "0.500000000", "0.0000000001", "0.000000001", 0.000000001],
  ]) {
    const { get, input, edit, submit, confirm, captures } = mount(t, { currency, amount, gateway: { code: "fixture" } });
    get(".b-capture__presets button:nth-child(2)").click();
    await Vue.nextTick();
    assert.equal(input().value, half);
    await edit(invalid);
    assert.match(get('[role="alert"]').textContent, currency === "JPY" ? /amount_error_whole/ : /amount_error_precision/);
    assert.equal(confirm().disabled, true);
    await edit(valid);
    confirm().click();
    await Vue.nextTick();
    submit().click();
    assert.deepEqual(captures, [expected]);
  }
});

test("a partial shortcut never selects the entire hold or duplicates a rounded half", t => {
  for (const amount of [0.01, 0.02, 0.03]) {
    const { get } = mount(t, { amount });
    const preset = index => get(".b-capture__presets button:nth-child(" + index + ")");
    assert.equal(preset(1).disabled, amount !== 0.03);
    assert.equal(preset(2).disabled, amount === 0.01);
    assert.ok(preset(3).disabled);
    assert.equal(preset(4).getAttribute("aria-pressed"), "true");
  }
});

test("invalid inputs and unavailable authorizations never become charges", async t => {
  const { get, input, edit, submit, confirm, captures } = mount(t);
  for (const raw of ["", " ", "0", "-2", "1e2", "1.234", "1,23", "1.2.3", "Infinity", "99999999999999999", "90071992547409.90"]) {
    await edit(raw);
    assert.equal(input().getAttribute("aria-describedby"), get('[role="alert"]').id);
    assert.equal(submit().disabled, true);
    assert.equal(confirm().disabled, true);
    submit().click();
  }
  assert.deepEqual(captures, []);
  for (const payment of [{ currency: "UNKNOWN" }, { amount: 0 }, { amount: null }, { amount: Infinity }]) {
    const unavailable = mount(t, payment);
    await unavailable.edit("25");
    assert.equal(unavailable.confirm().disabled, true);
    assert.equal(unavailable.submit().disabled, true);
  }
});

test("the dial distinguishes tiny differences from full capture, and bill explanations follow the gateway", async t => {
  const { edit, get } = mount(t, {}, true);
  assert.match(get('[role="status"]').textContent, /exact_bill_body/);
  for (const [value, label] of [["0.01", "<0.1%"], ["317.99", "<100%"], ["318.01", ">100%"], ["3180", ">999%"]]) {
    await edit(value);
    assert.equal(get(".b-capture__center bdi").textContent, label);
    assert.match(get('[role="status"]').textContent, Number(value) < 318 ? /less_bill_stripe_body/ : /more_bill_body/);
  }
  const bill = mount(t, { gateway: { code: "fixture" } }, true);
  await bill.edit("50");
  assert.match(bill.get('[role="status"]').textContent, /less_bill_body/);
  assert.doesNotMatch(bill.get(".b-capture__totals").textContent, /release_stripe/);
});
