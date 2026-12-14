import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parse, compileScript, compileTemplate, compileStyleAsync } from '@vue/compiler-sfc';
import ts from 'typescript';
import * as Vue from 'vue';
import { renderToString } from 'vue/server-renderer';

const filename = new URL('./BVendorOnboarding.vue', import.meta.url);
const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename: filename.pathname });
assert.deepEqual(errors, []);
const script = compileScript(descriptor, { id: 'vendor-onboarding-test' });
const template = compileTemplate({ source: descriptor.template.content, filename: filename.pathname, id: 'vendor-onboarding-test', compilerOptions: { bindingMetadata: script.bindings } });
assert.deepEqual(template.errors, []);
for (const style of descriptor.styles) {
  const compiled = await compileStyleAsync({ source: style.content, filename: filename.pathname, id: 'data-v-vendor-onboarding-test', scoped: style.scoped, preprocessLang: style.lang });
  assert.deepEqual(compiled.errors, []);
}
const transpile = source => ts.transpileModule(source, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const enumExports = {};
vm.runInNewContext(transpile(readFileSync(new URL('../../../../core-js/enums/vendor/VendorDocumentType.ts', import.meta.url), 'utf8')), { exports: enumExports });
const documentTypes = enumExports.default;
const helperExports = {};
vm.runInNewContext(transpile(readFileSync(new URL('./vendorRequests.ts', import.meta.url), 'utf8')), { exports: helperExports, Intl, Date, Set, Math });
const plain = value => JSON.parse(JSON.stringify(value));
const record = (id = 17, accepted = null) => ({
  id, shop_id: 7, user_id: 99, user: { id: 99, name: 'Native applicant' }, created_at: '2024-12-01T10:00:00Z', accepted_at: accepted, rejected_at: null,
  company: { name: 'Example business', address: 'Example address', postal_code: '12345', phone: '+1 555 0100', email: 'vendor@example.test', web: 'https://example.test' },
  personal: { name: 'Applicant full name', country: 'DK' }, product: { description: 'A complete merchandise description' },
  bank: { name: 'Example bank', account_name: 'Account holder', account_number: '123456', routing_number: '654321', iban: 'EXAMPLE-IBAN', swift: 'EXAMPLE-SWIFT', branch_address: 'Example branch' }, attachments: [],
});
const shop = () => ({ id: 7, vendors: { waiting_count: 3 }, marketplace: { documents: [] } });

function fixture({ request = record(), modern = true, adminMode = true, marketplaceShop = shop() } = {}) {
  const requests = [], events = [], notices = [], calls = [], guides = [], icons = [];
  let renderedState;
  const notification = { showErrorAlert: (...args) => notices.push(['application', ...args]), showLaravelError: (...args) => notices.push(['network', ...args]), showSuccessAlert: (...args) => notices.push(['success', ...args]), openDangerAlert: (...args) => { notices.push(['danger', ...args.slice(0, 3)]); args[3](); } };
  const leaf = name => Vue.defineComponent({ name, inheritAttrs: false, setup: (_, { attrs, slots }) => () => {
    calls.push({ name, attrs });
    return Vue.h(name === 'v-btn' ? (attrs.href ? 'a' : 'button') : 'div', { class: attrs.class, href: attrs.href, target: attrs.target, rel: attrs.rel, role: attrs.role, tabindex: attrs.tabindex, disabled: attrs.disabled, 'aria-label': attrs['aria-label'], 'aria-checked': attrs['aria-checked'] }, [slots.default?.(), slots['append-inner']?.(), slots.append?.(), slots.prepend?.(), slots.message?.()]);
  } });
  const makeRequest = (method, url, payload, config) => new Promise((resolve, reject) => requests.push({ method, url, payload, config, resolve: data => resolve({ data }), reject }));
  const api = {
    POST_SHOP_VENDOR_REQUESTS_ACCEPT: (sid, id) => `/fixture/shops/${sid}/requests/${id}/accept`,
    GET_SHOP_VENDOR_REQUEST_ATTACHMENT_DOWNLOAD_LINK: (sid, id, attachment) => `/fixture/shops/${sid}/requests/${id}/attachments/${attachment}`,
  };
  const vapi = {
    GET_ADD_VENDOR_REQUEST: sid => `/fixture/vendor/shops/${sid}/request`, POST_SEND_ADD_VENDOR_REQUEST: () => '/fixture/vendor/request',
    POST_VENDOR_REQUEST_UPLOAD_FILES: () => '/fixture/vendor/request/files', DELETE_VENDOR_REQUEST_ATTACHMENT: id => `/fixture/vendor/request/files/${id}`,
  };
  const exports = {};
  vm.runInNewContext(transpile(script.content), {
    exports, window: { API: api, VAPI: vapi },
    FormData: class { constructor() { this.items = []; } append(key, value) { this.items.push([key, value]); } },
    axios: { get: (url, config) => makeRequest('get', url, undefined, config), post: (url, payload, config) => makeRequest('post', url, payload, config), delete: (url, config) => makeRequest('delete', url, undefined, config) },
    require(name) {
      if (name.includes('NotificationService')) return { default: notification };
      if (name.includes('VendorDocumentType')) return { default: documentTypes };
      if (name.includes('FileHelper')) return { FileHelper: { GetFileIcon: name => { icons.push(name); return `/fixture/icons/${name}`; } } };
      if (name.includes('HtmlHelper')) return { SmartConvertTextToHtml: value => { guides.push(value); return value; } };
      if (name.includes('DynamicScriptDirective')) return { default: { getSSRProps: () => ({}) } };
      if (name.includes('DateMixin')) return { default: {} };
      if (name.endsWith('/vendorRequests')) return helperExports;
      return { default: leaf(name.split('/').at(-1).replace('.vue', '')) };
    },
  });
  const component = exports.default;
  const state = { ...component.data(), modern, adminMode, shop: marketplaceShop, modelValue: request, $t: key => key, $emit: (...args) => events.push(args), $refs: { form: { validate: () => true } }, DeleteItemByID: (items, id) => items.splice(items.findIndex(item => item.id === id), 1) };
  for (const [name, method] of Object.entries(component.methods)) state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed)) Object.defineProperty(state, name, { get: getter.bind(state) });
  state.assign();
  async function render() {
    calls.length = 0;
    const rendered = {};
    vm.runInNewContext(transpile(template.code), { exports: rendered, require: () => Vue });
    const data = Object.fromEntries(Object.keys(component.data()).map(key => [key, state[key]]));
    const app = Vue.createSSRApp({ ...component, created() { renderedState = this; }, watch: {}, data: () => ({ ...data }), render: rendered.render }, { modern: state.modern, adminMode: state.adminMode, shop: state.shop, modelValue: state.modelValue, ...Object.fromEntries(['update', 'updated', 'close'].map(name => [`on${name[0].toUpperCase()}${name.slice(1)}`, (...args) => events.push([name, ...args])])) });
    Object.assign(app.config.globalProperties, { $t: key => key, GlobalRules: { required: () => () => true, email: () => () => true }, getFromNowString: value => `relative:${value}`, getLocalTimeString: value => `exact:${value}`, getCountryName: value => `Country ${value}`, numeralFormat: value => `bytes:${value}` });
    for (const name of ['v-card', 'v-card-title', 'v-card-text', 'v-card-actions', 'v-icon', 'v-btn', 'v-tooltip', 'v-spacer', 'v-list-subheader', 'v-stepper', 'v-stepper-header', 'v-stepper-item', 'v-expand-transition', 'v-scroll-y-reverse-transition', 'v-form', 'v-text-field', 'v-textarea', 'v-chip', 'v-list-item', 'v-avatar', 'v-file-input', 'v-dialog', 'v-container', 'v-sheet', 'u-loading-progress', 'flag']) app.component(name, leaf(name));
    return renderToString(app);
  }
  return { state, component, requests, events, notices, calls, guides, icons, render, get renderedState() { return renderedState; } };
}
function response(accepted) { return { vendor_request: { accepted_at: accepted ? '2026-10-30T10:00:00Z' : null, rejected_at: accepted ? null : '2026-10-30T11:00:00Z' } }; }

test('modern admin mode delegates the whole review to BVendorRequestReview with its context', async () => {
  const f = fixture();
  assert.equal(f.component.props.modern.default, false);
  assert.equal(f.state.modernReview, true);
  assert.ok(f.component.components.BVendorRequestReview);
  await f.render();
  const review = f.calls.find(call => call.name === 'BVendorRequestReview');
  assert.ok(review, 'the review renders in modern admin mode');
  assert.equal(review.attrs.shop, f.state.shop);
  assert.equal(review.attrs['model-value'], f.state.modelValue);
  assert.ok(!f.calls.some(call => call.name === 'v-stepper'), 'the legacy wizard stays hidden');
  // Re-emits the review's events for the page: update(request), updated(request, vendor), close.
  const vendor = { id: 5 };
  review.attrs.onUpdate({ id: 17 });
  review.attrs.onUpdated(f.state.modelValue, vendor);
  review.attrs.onClose();
  assert.deepEqual(f.events.map(event => event[0]), ['update', 'updated', 'close']);
  assert.equal(f.events[1][2], vendor);
});

test('the legacy/vendor wizard and native fetch remain available outside modern admin mode', async () => {
  const f = fixture({ modern: false, adminMode: false });
  assert.equal(f.state.modernReview, false);
  await f.render();
  assert.ok(!f.calls.some(call => call.name === 'BVendorRequestReview'));
  assert.ok(f.calls.some(call => call.name === 'v-stepper'));
  assert.ok(f.calls.some(call => call.name === 'v-text-field' && call.attrs.modelValue === 'Example business'));
  f.component.created.call(f.state);
  assert.equal(f.requests[0].url, '/fixture/vendor/shops/7/request');
  f.requests[0].resolve({ error: true });
  await Promise.resolve();
  const vendorOptIn = fixture({ modern: true, adminMode: false });
  assert.equal(vendorOptIn.state.modernReview, false);
  await vendorOptIn.render();
  assert.ok(!vendorOptIn.calls.some(call => call.name === 'BVendorRequestReview'));
  vendorOptIn.state.acceptRequest(true);
  assert.equal(vendorOptIn.requests.length, 0, 'a vendor never sends an admin decision');
});

test('every Embed and Link requirement appears; each upload type appears once', async () => {
  const marketplaceShop = shop();
  marketplaceShop.marketplace.documents = [
    { type: 'Embed', title: 'Tax form', code: '<form>tax</form>' },
    { type: 'Business', title: 'Business license' },
    { type: 'Link', title: 'Seller agreement', link: 'https://agreement.example.test' },
    { type: 'Embed', title: 'Shipping survey', code: '<form>survey</form>' },
    { type: 'Business', title: 'Second business file' },
    { type: 'Link', title: 'Return policy', link: 'https://returns.example.test' },
    { type: 'Identification', title: 'ID card' },
  ];
  const f = fixture({ modern: false, adminMode: false, marketplaceShop });
  assert.deepEqual(plain(f.state.documents_embed.map(doc => doc.title)), ['Tax form', 'Shipping survey']);
  assert.deepEqual(plain(f.state.documents_link.map(doc => doc.title)), ['Seller agreement', 'Return policy']);
  assert.deepEqual(plain(f.state.documents_upload.map(doc => doc.title)), ['Business license', 'ID card']);
  f.state.step = 5;
  await f.render();
  const headers = f.calls.filter(call => call.name === 'UWidgetHeader').map(call => call.attrs.title);
  for (const title of ['Tax form', 'Shipping survey', 'Seller agreement', 'Return policy', 'Business license', 'ID card']) assert.ok(headers.includes(title), `${title} is shown`);
  assert.ok(!headers.includes('Second business file'), 'a repeated upload type is shown once');
  const links = f.calls.filter(call => call.name === 'v-btn' && call.attrs.href).map(call => call.attrs.href);
  assert.deepEqual(links, ['https://agreement.example.test', 'https://returns.example.test']);
});

test('legacy administrator decision events and existing counter semantics remain unchanged', async () => {
  const f = fixture({ modern: false, request: record(17, '2024-12-07T20:25:00Z') });
  assert.equal(f.state.modernReview, false);
  const done = f.state.acceptRequest(false); f.requests[0].resolve(response(false)); await done;
  assert.deepEqual(f.events.map(event => event[0]), ['update', 'close']);
  assert.equal(f.state.shop.vendors.waiting_count, 2);
});

test('legacy vendor submission, upload, removal and authorized download contracts are preserved', async () => {
  const f = fixture({ modern: false, adminMode: false });
  f.state.saveChange();
  assert.deepEqual(plain(f.requests[0].payload), plain({ shop_id: 7, company: f.state.company, personal: f.state.personal, product: f.state.product, bank: f.state.bank }));
  f.requests[0].resolve({ vendor_request: { id: 17, attachments: [] } }); await Promise.resolve(); await Promise.resolve();
  assert.ok(f.events.some(event => event[0] === 'update:modelValue'));
  const attachment = { id: 44, type: 'Business', name: 'fixture.pdf', size: 100 };
  assert.equal(f.state.getDownloadLink(attachment), '/fixture/shops/7/requests/17/attachments/44');
  f.state.files = { Business: { fixtureFile: true } }; const request = { id: 17, attachments: [] }; f.state.uploadFiles(request);
  const upload = f.requests[1]; assert.equal(upload.url, '/fixture/vendor/request/files'); assert.deepEqual(plain(upload.payload.items), [['shop_id', 7], ['Business', { fixtureFile: true }]]);
  upload.resolve({ attachments: [attachment] }); await Promise.resolve(); await Promise.resolve(); assert.equal(request.attachments[0], attachment);
  f.state.modelValue.attachments = [attachment]; f.state.removeAttachment(attachment);
  const removal = f.requests[2]; assert.equal(removal.url, '/fixture/vendor/request/files/44'); assert.deepEqual(plain(removal.config), { params: { shop_id: 7 } });
  removal.resolve({ id: 44 }); await Promise.resolve(); await Promise.resolve(); assert.equal(f.state.attachments.length, 0);
});
