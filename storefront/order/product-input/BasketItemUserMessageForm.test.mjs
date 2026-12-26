import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { parse, compileTemplate } from "@vue/compiler-sfc";

const file = new URL("./BasketItemUserMessageForm.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"));
assert.deepEqual(errors, []);
const template = compileTemplate({
  source: descriptor.template.content,
  filename: file.pathname,
  id: "basket-item-message-test",
});
assert.deepEqual(template.errors, []);

function evaluate(source, require, context = {}) {
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      ignoreDeprecations: "6.0",
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    reportDiagnostics: true,
  });
  assert.deepEqual(result.diagnostics, []);
  const exports = {};
  vm.runInNewContext(result.outputText, {
    exports,
    require,
    axios: new Proxy({}, {
      get: () => () => assert.fail("Read-only input rendering must not call HTTP"),
    }),
    ...context,
  });
  return exports;
}

const fieldCalls = [];
const htmlCalls = [];
const inputFields = Vue.defineComponent({
  name: "SBasketProductInputs",
  inheritAttrs: false,
  setup: (_, { attrs }) => () => {
    fieldCalls.push(attrs);
    return Vue.h("div", { "data-input-fields": "" });
  },
});
const component = evaluate(descriptor.script.content, (name) => {
  if (name.endsWith("SBasketProductInputs.vue")) return { default: inputFields };
  if (name.includes("HtmlHelper")) return {
    FORM_BUILDER_TAGS: [],
    SmartConvertTextToHtml: (value, ...options) => {
      htmlCalls.push({ value, options });
      return `<p data-converted>${String(value).replaceAll("<", "&lt;")}</p>`;
    },
  };
  return { default: {} };
}).default;
component.render = evaluate(template.code, () => Vue).render;

async function renderItem(item, props = {}) {
  fieldCalls.length = 0;
  htmlCalls.length = 0;
  let state;
  const app = Vue.createSSRApp({
    ...component,
    created() {
      component.created.call(this);
      state = {
        show: this.show,
        percent: this.fill_percent,
        files: this.uploaded_files,
        fieldCount: this.inputs_length,
      };
    },
  }, {
    basket: { items: [item] },
    product: item.product,
    variantId: item.variant_id,
    readonly: true,
    isAdmin: true,
    forceShow: true,
    ...props,
  });
  const passthrough = Vue.defineComponent({
    setup: (_, { slots }) => () => Vue.h("div", slots.default?.()),
  });
  for (const name of ["v-sheet", "v-expand-transition", "v-icon", "v-btn", "v-progress-linear"]) {
    app.component(name, passthrough);
  }
  app.config.globalProperties.$t = (key) => key;
  app.config.globalProperties.isBoolean = (value) => typeof value === "boolean";
  const html = await renderToString(app);
  assert.match(html, /data-input-fields/);
  assert.equal(state.show, true);
  assert.equal(fieldCalls.length, 1);
  assert.equal(fieldCalls[0].readonly, props.readonly ?? true);
  assert.equal(fieldCalls[0].modern, props.modern ?? false);
  assert.equal(fieldCalls[0]["is-admin"], props.isAdmin ?? true);
  assert.deepEqual({ ...fieldCalls[0].modelValue }, item.message);
  assert.doesNotMatch(html, /global\.basket_item_message\.save_actions/);
  return { ...state, html };
}

test("read-only input creation tolerates omitted files and preserves projected files and completed values", async () => {
  const item = {
    id: 17,
    product_id: 42,
    variant_id: null,
    product: {
      id: 42,
      inputs: [
        { name: "engraving", type: "text", title: "Engraving" },
        { name: "gift", type: "switch", title: "Gift" },
      ],
    },
    message: { engraving: "Customer text", gift: false },
  };
  const omitted = await renderItem(item);
  assert.deepEqual(Array.from(omitted.files), []);
  assert.equal(omitted.percent, 100);

  const empty = await renderItem({ ...item, message: {} });
  assert.equal(empty.percent, 0);

  const files = [{ id: 8, key: "artwork", filename: "artwork.pdf" }];
  const projected = await renderItem({
    ...item,
    product: {
      ...item.product,
      inputs: [{ name: "artwork", type: "file", title: "Artwork" }],
    },
    message: {},
    files,
  });
  assert.equal(projected.files, files);
  assert.equal(fieldCalls[0].uploadedFiles, files);
  assert.equal(projected.percent, 100);
});

test("forced note-only forms remain visible without a save action", async () => {
  const note = { name: "instructions", type: "note", title: "Packing instructions" };
  const item = {
    id: 17,
    product_id: 42,
    variant_id: null,
    product: { id: 42, inputs: [note] },
    message: {},
  };
  const result = await renderItem(item);
  assert.equal(result.fieldCount, 0);
  assert.equal(result.percent, 0);
  assert.equal(fieldCalls[0].product.inputs[0], note);
  // Notes are informational even when the containing storefront form is editable.
  await renderItem(item, { readonly: false });
});

test("legacy untyped text and forced product instructions are visible through the existing converter", async () => {
  const item = {
    id: 17,
    product_id: 42,
    variant_id: null,
    product: {
      id: 42,
      inputs: [{ name: "engraving", title: "Engraving" }],
      message: "Check spelling <before packing>",
    },
    message: { engraving: "Customer text" },
  };
  const result = await renderItem(item);
  assert.equal(result.fieldCount, 1);
  assert.equal(result.percent, 100);
  assert.equal(fieldCalls[0].product.inputs[0].name, "engraving");
  assert.match(result.html, /data-converted/);
  assert.match(result.html, /Check spelling &lt;before packing>/);
  assert.equal(htmlCalls.length, 1);
  assert.equal(htmlCalls[0].value, item.product.message);
  assert.deepEqual(Array.from(htmlCalls[0].options.slice(0, 2)), [false, false]);
});

test("modern read-only form forwards its opt-in without legacy forced-view padding or empty action footer", async () => {
  const item = {
    id: 17, product_id: 42, variant_id: null,
    product: { id: 42, inputs: [{ name: "engraving", type: "text", title: "Engraving" }] },
    message: { engraving: "Customer text" },
  };
  const modern = await renderItem(item, { modern: true });
  assert.match(modern.html, /basket-item-user-message-form--modern-readonly/);
  assert.doesNotMatch(modern.html, /max-w-640|widget-buttons|py-3 px-2/);
  assert.equal(fieldCalls[0].class, "");
  const legacy = await renderItem(item);
  assert.equal(fieldCalls[0].class, "max-w-640 mx-auto py-5");
  assert.match(legacy.html, /py-3 px-2/);
  assert.match(legacy.html, /widget-buttons/);
});

test("the editable service form is available before a cart exists and saves edits only after add", async () => {
  const product = { id: 8, type: "SERVICE", inputs: [{ name: "brief", title: "Brief" }] };
  const item = { id: 27, product_id: 8, product, message: {} };
  const props = { readonly: false, isAdmin: false, forceShow: false, serviceDraft: true };
  const draft = await renderItem(item, { ...props, basket: null });
  assert.match(draft.html, /service-answers__heading/);
  assert.match(draft.html, /aria-expanded="true"/);
  assert.doesNotMatch(draft.html, /service-answers__save|preview_message/);
  const cart = await renderItem(item, { ...props, serviceDraft: false, basketItemId: 27 });
  assert.match(cart.html, /service-answers__save/);
});

function draft() {
  const posts = [];
  const basket = {
    id: 10, shop_id: 4, type: "SERVICE",
    items: [{ id: 21, product_id: 8, variant_id: 6, vendor_product_id: 9 }],
  };
  const responses = [];
  const form = evaluate(descriptor.script.content, () => ({
    default: { showSuccessAlert() {}, showErrorAlert() {}, showLaravelError(error) { throw error; } },
  }), {
    FormData,
    window: { XAPI: { POST_BASKET_ITEM_MESSAGE: (shop, product) => [shop, product] } },
    axios: { async post(url, data) {
      posts.push({ url, data });
      return { data: responses.shift() ?? { item: { ...basket.items[0], message: JSON.parse(data.get("message")), files: [] } } };
    } },
  }).default;
  const state = Vue.reactive({
    ...form.data(), serviceDraft: true, vendorProductId: 9, variantId: 6, basket: null,
    product: { id: 8, type: "SERVICE", inputs: [
      { type: "switch", name: "gift" },
      { type: "file", name: "images", multiple: true, types: ["*.JPEG", " .PDF "] },
      { type: "file", name: "optional", multiple: true },
    ] },
    $t: key => key, $refs: {}, $nextTick: Vue.nextTick,
    getShop: () => ({ id: 4, name: "demo" }), USER: () => null,
  });
  for (const [name, method] of Object.entries(form.methods)) state[name] = method.bind(state);
  for (const [name, get] of Object.entries(form.computed)) {
    Object.defineProperty(state, name, { get: get.bind(state) });
  }
  form.created.call(state);
  Vue.watch(() => state.savedMessage, form.watch.savedMessage.bind(state));
  Vue.watch(() => state.lineIdentity, form.watch.lineIdentity.bind(state));
  return { state, basket, responses, posts, leave: () => form.beforeUnmount.call(state) };
}

test("only the Add callback may attach the explicit answers and all files to the exact returned line", async () => {
  const { state, basket, posts } = draft();
  assert.equal(state.prepareForAdd(), undefined);
  state.message.gift = false;
  state.files = { images: [new File(["one"], "a.jpg"), new File(["two"], "b.PDF")], optional: null };
  assert.equal(state.answered, 2);
  const finish = state.prepareForAdd();
  assert.equal(state.prepareForAdd(), false);
  state.basket = structuredClone(basket);
  await Vue.nextTick();
  assert.equal(posts.length, 0);
  assert.equal(await finish(basket), true);
  assert.equal(await finish(null), false);
  assert.equal(posts.length, 1);
  const [{ url, data }] = posts;
  assert.deepEqual(url, ["demo", 8]);
  assert.deepEqual(["basket_id", "basket_item_id", "variant_id", "vendor_product_id"].map(key => data.get(key)), ["10", "21", "6", "9"]);
  assert.deepEqual(JSON.parse(data.get("message")), { gift: false });
  assert.deepEqual(data.getAll("files-images[]").map(file => file.name), ["a.jpg", "b.PDF"]);
  assert.equal(data.has("files-optional[]"), false);
  assert.equal(state.basket.items[0].message.gift, false);
  assert.equal(state.prepareForAdd(), undefined);
});

test("stale, ambiguous, unmounted, substituted or previously filled service lines never receive a draft", async () => {
  for (const change of [
    ({ basket }) => basket.items.push({ ...basket.items[0], id: 22 }),
    ({ basket }) => basket.items[0].vendor_product_id++,
    ({ basket }) => basket.items[0].product_id++,
    ({ basket }) => basket.items[0].variant_id++,
    ({ basket }) => basket.shop_id++,
    ({ basket }) => basket.items[0].message = { gift: true },
    ({ state }) => state.basket.id++,
    ({ state }) => state.basket.items[0].id++,
    ({ state }) => state.basket.items[0].files = [{ id: 8 }],
    ({ state }) => state.vendorProductId++,
    ({ state }) => state.USER = () => ({ id: 8 }),
    ({ leave }) => leave(),
  ]) {
    const fixture = draft();
    const { state, basket, posts } = fixture;
    state.message = { gift: false };
    const finish = state.prepareForAdd();
    state.basket = structuredClone(basket);
    change(fixture);
    assert.equal(await finish(basket), false);
    assert.equal(posts.length, 0);
  }
});

test("saved service answers sync in place from product to drawer and checkout while preserving local edits", async () => {
  const { state: product, basket, posts } = draft();
  const { state: drawer, posts: drawerPosts } = draft();
  const { state: checkout, posts: checkoutPosts } = draft();
  product.product.inputs = [
    { type: "text", name: "brief" },
    { type: "switch", name: "gift", default: true },
    { type: "select", name: "extras", multiple: true },
    { type: "text", name: "time" },
  ];
  product.message = { brief: "Trim", gift: false, extras: ["wash"], time: "15:00" };
  const finish = product.prepareForAdd();
  product.basket = basket;
  for (const form of [drawer, checkout]) {
    form.product = product.product;
    form.serviceDraft = false;
    form.basketItemId = 21;
    form.basket = basket;
  }
  await Vue.nextTick();
  assert.equal(drawer.answered, 0);
  drawer.message.gift = true;
  checkout.message.brief = "My draft";
  assert.equal(await finish(basket), true);
  await Vue.nextTick();
  for (const form of [product, drawer, checkout]) {
    assert.equal(form.answered, 4);
    assert.equal(form.fill_percent, 100);
    assert.equal(form.message.gift, false);
  }
  assert.equal(drawer.message.brief, "Trim");
  assert.equal(checkout.message.brief, "My draft");
  drawer.message.time = "15:30";
  checkout.message.extras = ["style"];
  await drawer.saveBasketItemMessage(8, 6);
  await Vue.nextTick();
  assert.equal(product.message.time, "15:30");
  assert.equal(checkout.message.time, "15:30");
  assert.equal(checkout.message.brief, "My draft");
  assert.deepEqual([...checkout.message.extras], ["style"]);
  assert.deepEqual([posts.length, drawerPosts.length, checkoutPosts.length], [1, 1, 0]);
});

test("regular service cart refresh preserves unsaved edits and a late response cannot update another offer", async () => {
  const { state, basket, posts } = draft();
  state.basket = basket;
  await Vue.nextTick();
  state.message.gift = false;
  state.basket = structuredClone(basket);
  await Vue.nextTick();
  assert.equal(state.message.gift, false);
  assert.equal(posts.length, 0);
  const saved = state.saveBasketItemMessage(8, 6);
  state.basket.items[0].vendor_product_id = 12;
  assert.equal(await saved, false);
  assert.equal(state.basket.items[0].message, undefined);
});

test("reusing a cart row for a different seller clears unsaved files and answers", async () => {
  const { state, basket, posts } = draft();
  state.serviceDraft = false;
  state.basketItemId = 21;
  state.basket = basket;
  await Vue.nextTick();
  state.message.gift = true;
  state.files = { images: [new File(["one"], "image.jpg")] };
  state.basket.items[0].vendor_product_id = 12;
  await Vue.nextTick();
  assert.equal(state.message.gift, undefined);
  assert.equal(state.files.images, undefined);
  assert.equal(posts.length, 0);
});

test("file validation checks each attachment and lets a buyer retry after an add or save fails", async () => {
  const { state, basket, posts, responses } = draft();
  state.files = { images: [{ name: "photo.jpeg", size: 20 * 1024 * 1024 }, { name: "not-an-image", size: 1 }] };
  assert.match(state.fileRules.images.error, /file_type_input/);
  assert.equal(state.prepareForAdd(), false);
  state.files.images[1] = { name: "large.pdf", size: 20 * 1024 * 1024 + 1 };
  assert.match(state.fileRules.images.error, /file_max_size/);
  assert.equal(state.prepareForAdd(), false);
  state.product.inputs[1].types = ["image/*", "application/pdf"];
  state.files.images = [new File(["one"], "image", { type: "image/png" }), new File(["two"], "doc", { type: "application/pdf" })];
  assert.equal(state.invalidFileKey, undefined);
  state.files.images.push(new File(["three"], "no.txt", { type: "text/plain" }));
  assert.equal(state.invalidFileKey, "images");
  state.product.inputs[1].types = ["*.*"];
  assert.equal(state.invalidFileKey, undefined);
  state.files = { images: [new File(["one"], "image.jpg")] };
  assert.equal(await state.prepareForAdd()(null), false);
  assert.equal(posts.length, 0);
  const finish = state.prepareForAdd();
  responses.push({ error: true, error_msg: "Try again" });
  state.basket = basket;
  assert.ok(!await finish(basket));
  assert.equal(state.files.images.length, 1);
  assert.equal(state.busy, false);
  assert.equal(await state.saveBasketItemMessage(8, 6), true);
  assert.equal(posts.length, 2);
  assert.equal(state.files.images, undefined);
});
