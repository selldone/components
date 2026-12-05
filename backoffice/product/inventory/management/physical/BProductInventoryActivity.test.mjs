import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import ts from 'typescript';

const dom = new JSDOM('<!doctype html><body></body>');
for (const name of ['window', 'document', 'Element', 'SVGElement']) globalThis[name] = name === 'window' ? dom.window : dom.window[name];
const Vue = await import('vue');
window.$language = { calendar: { calendar: 'gregory' }, full_locale: 'en-US' };
window.API = { selldone_api_url: '/fixture-api' };

const file = new URL('./BProductInventoryActivity.vue', import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, 'utf8'));
assert.deepEqual(errors, []);
const template = compileTemplate({ source: descriptor.template.content, filename: file.pathname, id: 'inventory-activity' });
assert.deepEqual(template.errors, []);

function evaluate(source, require, globals = {}) {
  const context = { exports: {}, require, window, AbortController, ...globals };
  const compiled = ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  vm.runInNewContext(compiled.outputText, context);
  return context.exports;
}

const mixinFile = new URL('../../../../../mixin/date/DateMixin.ts', import.meta.url);
const dateMixin = evaluate(readFileSync(mixinFile, 'utf8'), name => {
  assert.match(name, /DateConverter/);
  return {};
});

function mount(t, initialProduct = null, locale = 'en') {
  const props = Vue.reactive({ shop: { id: 5 }, product: initialProduct, refreshKey: 0 });
  const requests = [];
  const axios = { get: (url, options) => new Promise((resolve, reject) => requests.push({ url, options, resolve, reject })) };
  const bars = { props: ['dataset'], render() { return Vue.h('div', { 'data-bars': JSON.stringify(this.dataset) }); } };
  const source = evaluate(descriptor.script.content + '\n' + template.code, name => {
    if (name === 'vue') return Vue;
    if (name.endsWith('UChartBar.vue')) return { default: bars };
    if (name.endsWith('DateMixin')) return dateMixin;
    throw new Error(`Unknown dependency: ${name}`);
  }, { axios });
  const node = document.createElement('div');
  const app = Vue.createApp({ render: () => Vue.h({ ...source.default, render: source.render }, props) });
  const viewer = Vue.reactive({ getUser: { id: 24 } });
  app.config.globalProperties.$store = { getters: viewer };
  app.config.globalProperties.$n = count => new Intl.NumberFormat(locale).format(count);
  app.config.globalProperties.$t = (key, values, plural) => {
    if (key === 'product_inventory_activity.total') {
      assert.equal(typeof plural, 'number');
      return locale === 'fa' ? `${values.count} تغییر` : `${values.count} ${plural === 1 ? 'change' : 'changes'}`;
    }
    return key + (values ? ` ${values.start} ${values.end}` : '');
  };
  app.config.warnHandler = (warning, instance, trace) => assert.fail(`${warning}\n${trace}`);
  app.config.errorHandler = error => { throw error; };
  app.component('VBtn', { render() { return Vue.h('button', this.$slots.default?.()); } });
  app.mount(node);
  t.after(() => app.unmount());
  return { props, node, requests, viewer };
}

const product = id => ({ id, shop_id: 5 });
const rows = counts => counts.map((count, i) => ({ date: `2026-04-${10 + i}`, count }));
const report = (days, overrides = {}) => ({ data: { inventory_activity: { days, available: true, complete: true, own_only: false, ...overrides } } });
const flush = () => new Promise(resolve => setImmediate(resolve));

test('only ready same-shop data loads and old responses cannot paint a new product', async t => {
  const f = mount(t);
  assert.equal(f.requests.length, 0);
  assert.equal(f.node.querySelector('figure'), null);
  f.props.product = { id: 27, shop_id: 6 };
  await Vue.nextTick();
  assert.equal(f.requests.length, 0);
  f.props.product = product(27);
  await Vue.nextTick();
  assert.equal(f.requests[0].url, '/fixture-api/shops/5/products/27/timeline');
  assert.equal(f.requests[0].options.params.category, 'inventory');

  f.props.product = product(28);
  await Vue.nextTick();
  assert.equal(f.requests[0].options.signal.aborted, true);
  f.requests[0].resolve(report(rows([91])));
  await flush();
  assert.equal(f.node.querySelector('[data-bars]'), null);
  f.requests[1].resolve(report(rows([3, 0, 5])));
  await flush();
  const chart = f.node.querySelector('[data-bars]');
  assert.equal(chart.dataset.bars, '[[3],[0],[5]]');
  assert.ok(chart.classList.contains('b-product-inventory-activity__chart'));
  assert.equal(f.node.querySelector('.b-product-inventory-activity__total').textContent, '8 changes');
  assert.match(f.node.textContent, /April 10, 2026.*April 12, 2026/);

  f.viewer.getUser = { id: 25 };
  await Vue.nextTick();
  assert.equal(f.node.querySelector('[data-bars]'), null);
  assert.equal(f.requests.length, 3);

  f.props.product = null;
  await Vue.nextTick();
  assert.equal(f.node.querySelector('figure'), null);
});

test('refresh distinguishes recorded zero, unavailable, incomplete and retryable errors', async t => {
  const f = mount(t, product(27));
  f.requests[0].resolve(report(rows([0, 0]), { own_only: true }));
  await flush();
  assert.match(f.node.textContent, /activity.empty.*activity.own_only/);
  assert.equal(f.node.querySelector('[data-bars]'), null);
  assert.equal(f.node.querySelector('.b-product-inventory-activity__total'), null);

  f.props.refreshKey++;
  await Vue.nextTick();
  f.requests[1].resolve(report([], { complete: false }));
  await flush();
  assert.match(f.node.textContent, /activity.incomplete/);

  f.props.refreshKey++;
  await Vue.nextTick();
  f.requests[2].reject({ response: { status: 403 } });
  await flush();
  assert.match(f.node.textContent, /activity.unavailable/);
  assert.doesNotMatch(f.node.textContent, /activity.empty/);

  f.props.refreshKey++;
  await Vue.nextTick();
  f.requests[3].reject(new Error('Unavailable service'));
  await flush();
  assert.match(f.node.textContent, /activity.error/);
  assert.ok(f.node.querySelector('button'));
});

test('one visible event uses singular and localized totals', async t => {
  const english = mount(t, product(27));
  const persian = mount(t, product(27), 'fa');
  english.requests[0].resolve(report(rows([0, 1, 0])));
  persian.requests[0].resolve(report(rows([0, 1, 0])));
  await flush();
  assert.equal(english.node.querySelector('.b-product-inventory-activity__total').textContent, '1 change');
  assert.equal(persian.node.querySelector('.b-product-inventory-activity__total').textContent, '۱ تغییر');
});
