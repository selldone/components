import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parse, compileScript, compileTemplate, compileStyleAsync } from '@vue/compiler-sfc';
import ts from 'typescript';
import * as Vue from 'vue';
import { renderToString } from 'vue/server-renderer';

// BVendorPricingAdd is the switch with the legacy form; BVendorPricingAddModern and its parts are the modern editor.
const FILES = ['BVendorPricingAdd.vue', 'BVendorPricingAddModern.vue', 'BVendorPricingAddDetails.vue', 'BVendorPricingAddRule.vue', 'BVendorPricingAddFlow.vue', 'BVendorPricingAddUsage.vue', 'BVendorPricingAddDelete.vue'];
const read = name => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
const transpile = code => {
  const result = ts.transpileModule(code, { compilerOptions: { esModuleInterop: false, ignoreDeprecations: "6.0", module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
  assert.deepEqual(result.diagnostics, []);
  return result.outputText;
};
// Compile each SFC once: script, render function and scoped Sass.
const compiled = {};
for (const file of FILES) {
  const filename = new URL(`./${file}`, import.meta.url).pathname;
  const { descriptor, errors } = parse(read(file), { filename });
  assert.deepEqual(errors, [], file);
  const script = compileScript(descriptor, { id: file });
  const template = compileTemplate({ source: descriptor.template.content, filename, id: file, compilerOptions: { bindingMetadata: script.bindings } });
  assert.deepEqual(template.errors, [], file);
  for (const style of descriptor.styles) {
    const result = await compileStyleAsync({ source: style.content, filename, id: `data-v-${file}`, scoped: style.scoped, preprocessLang: style.lang });
    assert.deepEqual(result.errors, [], file);
  }
  compiled[file] = { script: transpile(script.content), render: transpile(template.code) };
}
const helpersCode = transpile(read('vendorPricingAdd.ts'));

const plain = value => JSON.parse(JSON.stringify(value));
const K = key => `marketplace_pricings_list.${key}`;
const $n = (value, options) => new Intl.NumberFormat('en-US', options).format(value);
const pricing = (id = 17, shop = 7, extra = {}) => ({ id, shop_id: shop, title: 'Digital products', commission: 20, description: 'Digital vendor offers', translations: { fa: { title: 'محصولات دیجیتال' } }, ...extra });
const samples = Array.from({ length: 20 }, (_, i) => `Native suggestion ${i + 1}`);
const methods = { add: 'addPricing', update: 'editricing', remove: 'remove' };
const LEAVES = ['v-card', 'v-card-title', 'v-card-text', 'v-card-actions', 'v-text-field', 'v-textarea', 'v-btn', 'v-icon', 'v-tooltip', 'v-list-subheader', 'u-widget-header'];

/** Real components with inert requests; imports outside the folder (and `stubs`) are recording leaves. */
function harness(stubs = []) {
  const requests = [], events = [], notices = [], calls = [];
  const leaf = name => Vue.defineComponent({
    name, inheritAttrs: false,
    setup: (_, { attrs, slots }) => () => {
      calls.push({ name, attrs });
      const children = [slots.default?.(), slots['append-inner']?.(), slots.message?.({ message: attrs['error-messages'] || attrs.messages || ' ' })];
      return Vue.h(name === 'v-btn' ? 'button' : 'div', { class: attrs.class, type: attrs.type, form: attrs.form, disabled: attrs.disabled, role: attrs.role, tabindex: attrs.tabindex, 'aria-label': attrs['aria-label'], 'aria-checked': attrs['aria-checked'] }, children);
    },
  });
  const notification = { showErrorAlert: (...args) => notices.push(['application', ...args]), showLaravelError: (...args) => notices.push(['network', ...args]) };
  const request = (method, url, payload) => new Promise((resolve, reject) => requests.push({ method, url, payload, resolve: data => resolve({ data }), reject }));
  const window = { API: {
    POST_SHOP_ADD_VENDOR_PRICINGS: shop => `/fixture/shops/${shop}/pricings`,
    PUT_SHOP_EDIT_VENDOR_PRICINGS: (shop, id) => `/fixture/shops/${shop}/pricings/${id}`,
    DELETE_SHOP_EDIT_VENDOR_PRICINGS: (shop, id) => `/fixture/shops/${shop}/pricings/${id}`,
  } };
  const axios = { post: (url, payload) => request('post', url, payload), put: (url, payload) => request('put', url, payload), delete: url => request('delete', url) };
  const helpers = {};
  vm.runInNewContext(helpersCode, { exports: helpers });
  const cache = {};
  const load = file => {
    if (cache[file]) return cache[file];
    const exports = {}, rendered = {};
    vm.runInNewContext(compiled[file].script, { exports, window, axios, require(name) {
      if (name === 'vue') return Vue;
      if (name === './vendorPricingAdd.ts') return helpers;
      if (name.includes('NotificationService')) return { default: notification };
      const local = name.startsWith('./') ? name.slice(2) : null;
      if (local && FILES.includes(local) && !stubs.includes(local)) return { default: load(local) };
      return { default: leaf(name.split('/').at(-1).replace('.vue', '')) };
    } });
    vm.runInNewContext(compiled[file].render, { exports: rendered, require: () => Vue });
    return (cache[file] = { ...exports.default, render: rendered.render });
  };
  /** The component's options on a plain object: data, props, mixin and own methods, computed getters/setters. */
  const stateOf = (component, props) => {
    const state = { ...component.data?.(), ...props, $t: key => key, $n, $emit: (...args) => events.push(args), resetToDefault() { Object.assign(this, component.data()); } };
    const all = Object.assign({}, ...(component.mixins || []).map(mixin => mixin.methods), component.methods);
    for (const [name, method] of Object.entries(all)) state[name] = method.bind(state);
    for (const [name, value] of Object.entries(component.computed || {}))
      Object.defineProperty(state, name, typeof value === 'function' ? { get: value.bind(state) } : { get: value.get.bind(state), set: value.set.bind(state) });
    return state;
  };
  /** SSR of `file` with props; `data` overrides the component's data after it assigns its record. */
  const render = (file, props, data = {}) => {
    calls.length = 0;
    const component = load(file);
    const listeners = Object.fromEntries(['add', 'update', 'remove', 'products', 'close'].map(name => [`on${name[0].toUpperCase()}${name.slice(1)}`, (...args) => events.push([name, ...args])]));
    const app = Vue.createSSRApp({ ...component, watch: {}, created() { component.created?.call(this); Object.assign(this.$data, data); } }, { ...props, ...listeners });
    app.mixin({ methods: { resetToDefault() { Object.assign(this.$data, this.$options.data.call(this)); } } });
    for (const name of LEAVES) app.component(name, leaf(name));
    Object.assign(app.config.globalProperties, { $t: key => key, $tm: () => samples, $n, $vuetify: { locale: { isRtl: false } } });
    return renderToString(app);
  };
  return { load, stateOf, render, requests, events, notices, calls };
}
/** The modern editor's state (and its render), as the Pricing page opens it. */
function fixture(record = null) {
  const h = harness();
  const component = h.load('BVendorPricingAddModern.vue');
  const state = h.stateOf(component, { pricing: record, shop: { id: 7 } });
  state.assign();
  const render = () => h.render('BVendorPricingAddModern.vue', { pricing: state.pricing, shop: state.shop }, { title: state.title, commission: state.commission, description: state.description, critical_open: state.critical_open, accept_delete: state.accept_delete, busy: state.busy, busy_delete: state.busy_delete });
  return { ...h, component, state, render };
}
/** One part's options on a plain object with the given props. */
function part(file, props) {
  const h = harness();
  return { ...h, state: h.stateOf(h.load(file), props) };
}
// A ready draft: a new plan, a changed edit (Save stays off for an unchanged one) or an armed removal.
function prepare(state, action) {
  if (action === 'add') Object.assign(state, { title: 'New plan', description: null, commission: 0 });
  if (action === 'update') state.title = 'Changed plan';
  if (action === 'remove') Object.assign(state, { critical_open: true, accept_delete: true });
}
const success = (action, id) => action === 'remove' ? { id } : { pricing: { id, title: 'Saved plan', commission: 30 } };
const emitted = (action, id) => action === 'remove' ? [action, id] : action === 'update' ? [action, success(action, id).pricing, { offers: 0, tiers: 0 }] : [action, success(action, id).pricing];

//―――――――――――――――――――――― Switch and legacy form ――――――――――――――――――――――

test('modern is opt-in and the legacy form retains native fields, initialization, payload and events', async () => {
  const h = harness();
  const component = h.load('BVendorPricingAdd.vue');
  assert.equal(component.props.modern.default, false);
  const state = h.stateOf(component, { modern: false, pricing: null, shop: { id: 7 } });
  state.assign();
  assert.equal(state.commission, 0);
  assert.equal(state.title, null);
  assert.equal(state.description, null);
  const html = await h.render('BVendorPricingAdd.vue', { modern: false, pricing: null, shop: { id: 7 } });
  assert.doesNotMatch(html, /marketplace_pricings_list|b-vendor-pricing-add/);
  assert.ok(h.calls.some(call => call.name === 'u-widget-header' && call.attrs.title === 'vendor_pricing_add.title'));
  assert.equal(h.calls.find(call => call.name === 'UNumberInput').attrs.max, 1000);
  Object.assign(state, { title: ' Legacy title ', description: null, commission: 0 });
  const done = state.addPricing();
  assert.deepEqual(plain(h.requests[0].payload), { title: ' Legacy title ', description: null, commission: 0 });
  h.requests[0].resolve(success('add', 17));
  await done;
  assert.deepEqual(plain(h.events), [['add', success('add', 17).pricing], ['close']]);
  const legacy = harness();
  const edit = legacy.stateOf(legacy.load('BVendorPricingAdd.vue'), { modern: false, pricing: pricing(), shop: { id: 7 } });
  edit.assign();
  const update = edit.editricing();
  legacy.requests[0].resolve({ ...success('update', 17), updated_products_count: 4 });
  await update;
  assert.deepEqual(plain(legacy.events), [['update', success('update', 17).pricing], ['close']], 'Legacy update keeps one argument');
});

test('with modern the switch renders BVendorPricingAddModern and forwards every event unchanged', async () => {
  const record = pricing();
  const full = harness();
  assert.match(await full.render('BVendorPricingAdd.vue', { modern: true, pricing: record, shop: { id: 7 } }), /class="b-vendor-pricing-add__header"/);
  const h = harness(['BVendorPricingAddModern.vue']);
  await h.render('BVendorPricingAdd.vue', { modern: true, pricing: record, shop: { id: 7 } });
  const modern = h.calls.find(call => call.name === 'BVendorPricingAddModern');
  assert.equal(modern.attrs.pricing, record);
  assert.deepEqual(modern.attrs.shop, { id: 7 });
  assert.equal(h.calls.some(call => call.name === 'v-card'), false, 'No legacy form');
  const saved = { id: 17 }, repriced = { offers: 4, tiers: 1 };
  modern.attrs.onAdd(saved);
  modern.attrs.onUpdate(saved, repriced);
  modern.attrs.onRemove(17);
  modern.attrs.onProducts(record);
  modern.attrs.onClose();
  assert.deepEqual(h.events, [['add', saved], ['update', saved, repriced], ['remove', 17], ['products', record], ['close']]);
});

//―――――――――――――――――――――― Rendered modern editor ――――――――――――――――――――――

test('the new-plan editor renders details, pricing rule, Try it, flow and where-used guidance', async () => {
  const { render, calls } = fixture();
  const html = await render();
  for (const key of ['editor.add_title', 'editor.add_subtitle', 'editor.details', 'editor.rule', 'editor.try', 'editor.flow', 'editor.where_new', 'editor.on_offer', 'editor.as_default', 'editor.create']) assert.ok(html.includes(K(key)), key);
  assert.doesNotMatch(html, /<details\b/);
  assert.match(html, /class="b-vendor-pricing-add__suggestions"/);
  const suggestion = calls.find(call => call.name === 'USmartSuggestion').attrs;
  assert.equal(suggestion.samples, samples);
  assert.equal(suggestion['preview-count'], 7);
  assert.equal(calls.filter(call => call.name === 'BTranslationButtonVendorPricing').length, 0);
  assert.equal(calls.filter(call => call.name === 'USmartVerify').length, 0);
  const number = calls.find(call => call.name === 'UNumberInput').attrs;
  assert.equal(number.min, 0);
  assert.equal(number.max, undefined, 'Out-of-range values show the inline error instead of being clamped');
  assert.equal(number['text-center'], false);
  assert.equal(number.suffix, '%');
  assert.equal(number.messages, K('editor.commission_help'));
  const flow = [...html.matchAll(/class="b-vendor-pricing-add__flow-tile( b-vendor-pricing-add__flow-tile--merchant)?"/g)];
  assert.deepEqual(flow.map(match => !!match[1]), [false, true, false, false]);
  assert.match(html, /aria-live="polite"[\s\S]*<bdi>100<\/bdi>/);
});

test('the edit editor keeps translations, figures, the products shortcut and the critical delete card', async () => {
  const record = pricing(17, 7, { offers_count: 412, tiers_count: 18, vendors_count: 22 });
  const { render, calls, state, events, requests } = fixture(record);
  const html = await render();
  for (const key of ['editor.edit_title', 'editor.where', 'editor.offers', 'editor.tiers', 'editor.defaults', 'editor.delete', 'editor.save', 'delete.offers', 'delete.tiers', 'delete.vendors']) assert.ok(html.includes(K(key)), key);
  assert.doesNotMatch(html, /b-vendor-pricing-add__suggestions/);
  assert.ok(html.indexOf('</form>') < html.indexOf('<details'));
  for (const count of ['412', '18', '22']) assert.ok(html.includes(`<b>${count}</b>`), count);
  const translations = calls.filter(call => call.name === 'BTranslationButtonVendorPricing');
  assert.deepEqual(translations.map(call => call.attrs['translation-key']), ['title', 'description']);
  assert.deepEqual(translations.map(call => call.attrs['button-text']), ['1', undefined]);
  for (const call of translations) {
    assert.equal(call.attrs.pricing, state.pricing);
    assert.deepEqual(call.attrs.shop, state.shop);
  }
  assert.ok(calls.some(call => call.name === 'USmartVerify' && call.attrs.role === 'checkbox' && call.attrs.tabindex === 0));
  const products = calls.find(call => call.name === 'v-btn' && call.attrs.class?.includes('b-vendor-pricing-add__products'));
  assert.ok(products, 'View assigned products is offered for an existing plan');
  products.attrs.onClick();
  assert.deepEqual(events, [['products', record]]);
  assert.equal(requests.length, 0, 'Opening assigned products sends nothing');
  const unused = fixture(pricing());
  assert.ok((await unused.render()).includes(K('delete.unused')));
});

test('create/edit fixed-footer submit buttons remain associated with their input form while legacy stays native', async () => {
  for (const record of [null, pricing()]) {
    const { render, calls } = fixture(record);
    const html = await render();
    const form = html.match(/<form\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/form>/);
    assert.ok(form, 'The input form has a rendered identifier');
    assert.match(form[2], /b-vendor-pricing-add__field/);
    assert.match(form[2], /b-vendor-pricing-add__description/);
    assert.match(form[2], /b-vendor-pricing-add__commission/);
    assert.doesNotMatch(form[2], /<button\b[^>]*\btype="submit"/);
    const primary = calls.find(call => call.name === 'v-btn' && call.attrs.type === 'submit');
    assert.ok(primary, 'The primary action remains a native submit control');
    assert.equal(primary.attrs.form, form[1]);
    const renderedPrimary = html.match(/<button\b(?=[^>]*\btype="submit")(?=[^>]*\bform="([^"]+)")[^>]*>/);
    assert.ok(renderedPrimary);
    assert.equal(renderedPrimary[1], form[1]);
    const footerIndex = html.indexOf('class="b-vendor-pricing-add__actions"');
    assert.ok(footerIndex > form.index + form[0].length, 'The fixed footer is outside the scrolling input form');
    assert.ok(renderedPrimary.index > footerIndex);
    if (record) assert.ok(footerIndex > html.indexOf('</details>'), 'Critical controls stay in the body before the footer');
    assert.ok(html.includes(K(record ? 'editor.save' : 'editor.create')));
  }
  const legacy = harness();
  const legacyHtml = await legacy.render('BVendorPricingAdd.vue', { modern: false, pricing: pricing(), shop: { id: 7 } });
  assert.doesNotMatch(legacyHtml, /<form\b|b-vendor-pricing-add__actions/);
  assert.equal(legacy.calls.some(call => call.name === 'v-btn' && call.attrs.form != null), false);
  assert.ok(legacy.calls.some(call => call.name === 'v-card-actions'));
});

//―――――――――――――――――――――― Parts ――――――――――――――――――――――

test('Details: the title error waits for input, translations show their language count, fields emit their drafts', () => {
  const { state, events } = part('BVendorPricingAddDetails.vue', { title: null, description: null, pricing: pricing(), shop: { id: 7 } });
  assert.equal(state.titleError, false, 'An untouched new title shows no error');
  for (const title of ['', '   ', 'x'.repeat(256)]) {
    state.title = title;
    assert.equal(state.titleError, true, JSON.stringify(title));
  }
  state.title = 'Valid';
  assert.equal(state.titleError, false);
  assert.equal(state.translatedText('title'), '1');
  assert.equal(state.translatedText('description'), undefined);
  state.titleValue = 'Picked suggestion';
  state.descriptionValue = 'Notes';
  assert.deepEqual(events, [['update:title', 'Picked suggestion'], ['update:description', 'Notes']]);
});

test('Rule: Try it follows the backend 2-digit rounding and shows no price for an invalid commission or vendor price', () => {
  const { state, events } = part('BVendorPricingAddRule.vue', { pricing: pricing(), commission: 17.5, vendorPrice: 19.99 });
  assert.equal(state.tryPrice, 23.49);
  assert.equal(state.tryWas, 23.99);
  assert.equal(state.tryEarn, 3.5);
  for (const vendorPrice of ['', null, -1, 'x']) {
    state.vendorPrice = vendorPrice;
    assert.equal(state.tryPrice, null, String(vendorPrice));
  }
  Object.assign(state, { vendorPrice: 100, commission: 1200 });
  assert.equal(state.tryPrice, null);
  assert.equal(state.examplePrice, null);
  assert.equal(state.tryEarn, 0);
  state.value = 18;
  state.price = 250;
  assert.deepEqual(events, [['update:commission', 18], ['update:vendorPrice', 250]]);
});

test('Rule: formula is markup on raw100, and fixed commission, discounts and currency are not new plan settings', () => {
  const { state } = part('BVendorPricingAddRule.vue', { pricing: null, commission: 0, vendorPrice: 100 });
  for (const [commission, expected] of [[0, 100], [25, 125], [100, 200], [1000, 1100], [12.345, 112.35]]) {
    state.commission = commission;
    assert.equal(state.examplePrice, expected);
  }
  state.commission = Infinity;
  assert.equal(state.examplePrice, null);
});

test('Rule: a new commission on a plan in use shows what saving reprices, with one-sided variants', () => {
  const cases = [[{ offers_count: 412, tiers_count: 18 }, 'editor.reprice'], [{ offers_count: 3 }, 'editor.reprice_offers'], [{ tiers_count: 2 }, 'editor.reprice_tiers']];
  for (const [counts, key] of cases) {
    const { state } = part('BVendorPricingAddRule.vue', { pricing: pricing(17, 7, counts), commission: 20, vendorPrice: 100 });
    assert.equal(state.changed, false);
    state.commission = 18;
    assert.equal(state.changed, true);
    assert.equal(state.repriceText, K(key));
    state.commission = 1200;
    assert.equal(state.changed, false, 'An invalid commission reprices nothing');
  }
});

test('Flow: the plan commission tile is the merchant’s; an invalid commission shows dashes', () => {
  const { state } = part('BVendorPricingAddFlow.vue', { commission: 20 });
  assert.deepEqual(plain(state.flowTiles.map(tile => [tile.key, tile.value, !!tile.merchant])), [['vendor', '100', false], ['commission', `+${K('percent')}`, true], ['product', '120', false], ['rules', K('editor.flow_rules_value'), false]]);
  state.commission = 1200;
  assert.deepEqual(plain(state.flowTiles.map(tile => tile.value)), ['100', '—', '—', K('editor.flow_rules_value')]);
});

test('Usage: figures come from the list counts; View assigned products only emits', () => {
  const { state } = part('BVendorPricingAddUsage.vue', { pricing: pricing(17, 7, { offers_count: 412, vendors_count: 2 }) });
  assert.deepEqual(plain(state.figures), [{ key: 'offers', count: 412 }, { key: 'tiers', count: 0 }, { key: 'defaults', count: 2 }]);
});

test('Delete: collapsing clears the confirmation, the keyboard toggles it only while open and idle', () => {
  const { state, events } = part('BVendorPricingAddDelete.vue', { pricing: pricing(17, 7, { offers_count: 3 }), open: false, accept: false, disabled: false });
  assert.equal(state.verifyText, K('delete.confirm'));
  state.toggleIntent();
  assert.equal(events.length, 0, 'Closed: no intent');
  state.onToggle({ target: { open: true } });
  state.open = true;
  state.toggleIntent();
  state.disabled = true;
  state.toggleIntent();
  state.onToggle({ target: { open: false } });
  assert.deepEqual(events, [['update:open', true], ['update:accept', true], ['update:open', false], ['update:accept', false]]);
  const unused = part('BVendorPricingAddDelete.vue', { pricing: pricing(), open: true, accept: false });
  assert.equal(unused.state.verifyText, K('delete.confirm_used'));
});

//―――――――――――――――――――――― Modern editor state ――――――――――――――――――――――

test('the footer status names unsaved changes, and Save stays off for an unchanged plan', () => {
  const created = fixture();
  assert.equal(created.state.statusText, '');
  created.state.title = '';
  assert.equal(created.state.statusText, K('editor.fix'));
  const { state } = fixture(pricing());
  assert.equal(state.changed, false);
  assert.equal(state.canSubmitModern, false);
  assert.equal(state.statusText, '');
  assert.equal(state.statusDot, false);
  state.commission = 18;
  assert.equal(state.commissionChanged, true);
  assert.equal(state.statusText, K('editor.unsaved_commission'));
  assert.equal(state.statusDot, true);
  assert.equal(state.canSubmitModern, true);
  state.commission = 20;
  state.description = 'Other';
  assert.equal(state.statusText, K('editor.unsaved'));
  state.commission = -1;
  assert.equal(state.commissionChanged, false);
  assert.equal(state.statusText, K('editor.fix'));
  assert.equal(state.statusDot, false);
});

test('Vue reactive component context preserves plain pricing identity and permits a changed draft', () => {
  const h = harness();
  const component = h.load('BVendorPricingAddModern.vue');
  const state = Vue.reactive(h.stateOf(component, { pricing: pricing(), shop: { id: 7 } }));
  state.assign();
  assert.equal(state.hasCurrentContext, true);
  assert.equal(state.canSubmitModern, false);
  state.title = 'Changed plan';
  assert.equal(state.canSubmitModern, true);
});

test('modern title and finite percentage validation rejects invalid writes while zero and 1000 remain valid', async () => {
  for (const title of ['', '   ', 'x'.repeat(256), null, 12]) {
    const { state, requests } = fixture();
    Object.assign(state, { title, commission: 10 });
    state.addPricing();
    assert.equal(requests.length, 0, String(title));
  }
  for (const commission of [null, undefined, '', ' ', 'bad', NaN, Infinity, -1, 1000.01, 1200, false, []]) {
    const { state, requests } = fixture();
    Object.assign(state, { title: 'Valid plan', commission });
    state.addPricing();
    assert.equal(requests.length, 0, String(commission));
  }
  for (const commission of [0, 1000, '25']) {
    const { state, requests, events } = fixture();
    Object.assign(state, { title: '  Valid plan  ', commission, description: null });
    const done = state.addPricing();
    assert.deepEqual(plain(requests[0].payload), { title: 'Valid plan', description: null, commission: Number(commission) });
    state.addPricing();
    state.editricing();
    state.remove();
    assert.equal(requests.length, 1);
    requests[0].resolve(success('add', 17));
    await done;
    assert.equal(events[0][0], 'add');
  }
});

test('edit/remove require a valid assigned shop record and cannot submit an old draft before watcher reset', () => {
  for (const record of [null, {}, { ...pricing(), id: null }, pricing(17, 8)]) {
    const { state, requests } = fixture(record);
    Object.assign(state, { title: 'Valid', commission: 10, critical_open: true, accept_delete: true });
    state.editricing();
    state.remove();
    assert.equal(requests.length, 0);
  }
  const { state, requests } = fixture(pricing());
  state.pricing = pricing(18);
  Object.assign(state, { title: 'Changed plan', critical_open: true, accept_delete: true });
  state.editricing();
  state.remove();
  assert.equal(requests.length, 0);
  state.pricing = null;
  state.addPricing();
  assert.equal(requests.length, 0);
});

test('critical intent guards reset on close, record/shop change and unmount', () => {
  const { state, component, requests, events } = fixture(pricing());
  state.remove();
  state.accept_delete = true;
  state.remove();
  assert.equal(requests.length, 0, 'A collapsed card cannot delete');
  state.critical_open = true;
  assert.equal(state.canRemoveModern, true);
  for (const reset of [() => state.requestClose(), () => component.watch.pricing.call(state), () => component.watch['shop.id'].call(state), () => component.beforeUnmount.call(state)]) {
    Object.assign(state, { critical_open: true, accept_delete: true });
    reset();
    assert.equal(state.critical_open, false);
    assert.equal(state.accept_delete, false);
  }
  assert.deepEqual(plain(events), [['close']]);
});

//―――――――――――――――――――――― Requests ――――――――――――――――――――――

test('current edit/removal retain native request scope and report what the save repriced', async () => {
  for (const action of ['update', 'remove']) {
    const original = pricing();
    const { state, requests, events } = fixture(original);
    prepare(state, action);
    state.title = ' Updated title ';
    const done = state[methods[action]]();
    assert.equal(requests[0].url, '/fixture/shops/7/pricings/17');
    assert.equal(requests[0].method, action === 'update' ? 'put' : 'delete');
    if (action === 'update') assert.deepEqual(plain(requests[0].payload), { title: 'Updated title', description: original.description, commission: 20 });
    state[methods[action]]();
    assert.equal(requests.length, 1);
    requests[0].resolve(action === 'update' ? { ...success(action, 17), updated_products_count: 412, updated_extra_pricings_count: 18 } : success(action, 17));
    await done;
    assert.deepEqual(plain(events), [action === 'update' ? ['update', success(action, 17).pricing, { offers: 412, tiers: 18 }] : ['remove', 17], ['close']]);
    assert.equal(original.title, 'Digital products');
    assert.equal(state.busy, false);
    assert.equal(state.busy_delete, false);
    assert.equal(state.accept_delete, false);
  }
});

test('stale success/application/network errors cannot close or unlock a newer record/shop action', async () => {
  for (const action of ['add', 'update', 'remove']) for (const context of ['record', 'shop']) for (const outcome of ['success', 'application', 'network']) {
    const { state, component, requests, events, notices } = fixture(action === 'add' ? null : pricing());
    prepare(state, action);
    const oldDone = state[methods[action]]();
    if (context === 'shop') {
      state.shop = { id: 8 };
      if (state.pricing) state.pricing = pricing(18, 8);
      component.watch['shop.id'].call(state);
    } else {
      state.pricing = pricing(18);
      component.watch.pricing.call(state);
    }
    const current = state.pricing;
    const nextAction = state.pricing ? action === 'remove' ? 'remove' : 'update' : 'add';
    prepare(state, nextAction);
    const newDone = state[methods[nextAction]]();
    assert.equal(requests.length, 2, `${action}/${context}/${outcome}`);
    if (outcome === 'network') requests[0].reject(new Error('Old failure'));
    else requests[0].resolve(outcome === 'success' ? success(action, 17) : { error: true, error_msg: 'Old failure' });
    await oldDone;
    assert.equal(state.pricing, current);
    if (current) assert.equal(current.title, 'Digital products');
    assert.equal(nextAction === 'remove' ? state.busy_delete : state.busy, true);
    assert.equal(events.length, 0);
    assert.equal(notices.length, 0);
    state[methods[nextAction]]();
    assert.equal(requests.length, 2);
    const id = current?.id || 19;
    requests[1].resolve(success(nextAction, id));
    await newDone;
    assert.deepEqual(plain(events), [emitted(nextAction, id), ['close']]);
    assert.equal(state.busy, false);
    assert.equal(state.busy_delete, false);
  }
});

test('current request errors preserve drafts, notify once and permit a guarded retry', async () => {
  for (const action of ['add', 'update', 'remove']) for (const network of [false, true]) {
    const { state, requests, events, notices } = fixture(action === 'add' ? null : pricing());
    prepare(state, action);
    const title = state.title;
    const done = state[methods[action]]();
    if (network) requests[0].reject(new Error('Current failure'));
    else requests[0].resolve({ error: true, error_msg: 'Current failure' });
    await done;
    assert.equal(events.length, 0);
    assert.equal(notices[0][0], network ? 'network' : 'application');
    assert.equal(notices.length, 1);
    assert.equal(state.title, title);
    assert.equal(state.busy, false);
    assert.equal(state.busy_delete, false);
    const retry = state[methods[action]]();
    state[methods[action]]();
    assert.equal(requests.length, 2);
    requests[1].resolve(success(action, 17));
    await retry;
    assert.equal(events[0][0], action);
  }
});

test('a native event listener replacing the record cannot close or release its new request', async () => {
  for (const action of ['add', 'update', 'remove']) {
    const { state, component, requests, events } = fixture(action === 'add' ? null : pricing());
    let nextDone;
    state.$emit = (...args) => {
      events.push(args);
      if (args[0] === action && requests.length === 1) {
        state.pricing = pricing(18);
        component.watch.pricing.call(state);
        prepare(state, 'update');
        nextDone = state.editricing();
      }
    };
    prepare(state, action);
    const done = state[methods[action]]();
    requests[0].resolve(success(action, 17));
    await done;
    assert.equal(events.length, 1);
    assert.equal(state.pricing.id, 18);
    assert.equal(state.busy, true);
    requests[1].resolve(success('update', 18));
    await nextDone;
    assert.deepEqual(events.map(args => args[0]), [action, 'update', 'close']);
    assert.equal(state.busy, false);
  }
});

test('unmount invalidates every modern callback without emitting or notifying', async () => {
  for (const action of ['add', 'update', 'remove']) {
    const { state, component, requests, events, notices } = fixture(action === 'add' ? null : pricing());
    prepare(state, action);
    const done = state[methods[action]]();
    state.requestClose();
    assert.equal(events.length, 0);
    component.beforeUnmount.call(state);
    requests[0].resolve(success(action, 17));
    await done;
    assert.equal(events.length, 0);
    assert.equal(notices.length, 0);
  }
});

//―――――――――――――――――――――― Sources ――――――――――――――――――――――

test('the modern files use only marketplace_pricings_list copy and the switch keeps the legacy form', () => {
  for (const file of FILES.slice(1)) assert.doesNotMatch(read(file), /marketplace_pricings\.modern|vendor_pricing_add\./, file);
  const legacy = read('BVendorPricingAdd.vue');
  assert.doesNotMatch(legacy, /marketplace_pricings_list/);
  assert.match(legacy, /vendor_pricing_add\.title/);
  assert.match(legacy, /:max="1000"/);
});
