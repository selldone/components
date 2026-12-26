import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import * as Vue from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import ts from "typescript";

const { descriptor, errors } = parse(
  readFileSync(new URL("./BProductAddFull.vue", import.meta.url), "utf8"),
);
assert.deepEqual(errors, []);
const compiled = ts.transpileModule(descriptor.script.content, {
  compilerOptions: {
    esModuleInterop: false,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;

const productTypes = Object.fromEntries(
  ["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map((code) => [
    code,
    { code, name: code, color: "fixture-color", image: "fixture.svg" },
  ]),
);
const expectedTabs = {
  PHYSICAL: [1, 2, 3, 4, 5, 6, 7, 9, 10, 11],
  VIRTUAL: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11],
  FILE: [1, 2, 3, 4, 5, 7, 10, 11],
  SERVICE: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11],
  SUBSCRIPTION: [1, 2, 3, 4, 5, 7, 10, 11],
};
const notifications = [];
let productRequest = () => assert.fail("Unexpected product request");
let productUpdate = () => assert.fail("Unexpected product update");
const exports = {};
vm.runInNewContext(compiled, {
  exports,
  axios: { delete: (url) => productRequest(url), put: (url, payload) => productUpdate(url, payload) },
  window: {
    API: {
      DELETE_PRODUCT: (shop, product) => `/shops/${shop}/products/${product}`,
      PUT_EDIT_PRODUCT: (shop, product) => `/shops/${shop}/products/${product}`,
    },
    VAPI: {
      DELETE_MY_VENDOR_PRODUCT: (vendor, product) => `/vendors/${vendor}/products/${product}`,
      PUT_MY_VENDOR_EDIT_PRODUCT: (vendor, product) => `/vendors/${vendor}/products/${product}`,
    },
  },
  require(name) {
    if (name.includes("ProductType")) return { ProductType: productTypes };
    if (name.includes("PricingTypes")) return { PricingTypes: { FIX: { code: "FIX" } } };
    if (name.includes("BusinessModel"))
      return { BusinessModel: { MARKETPLACE: { code: "MARKETPLACE" } } };
    if (name.includes("ShopOptionsHelper"))
      return {
        ShopOptionsHelper: {
          GetActiveTypes: (shop) => shop.types || Object.keys(productTypes),
        },
      };
    if (name.includes("ProductThresholds"))
      return { default: { PHYSICAL: { conditions: [{}] }, VIRTUAL: { conditions: [{}] }, FILE: { conditions: [{}] }, SERVICE: {}, SUBSCRIPTION: {} } };
    if (name.includes("TrackSeller")) return { TrackSeller: { onAddProduct() {} } };
    if (name.toLowerCase().includes("slugify")) return { Slugify: { apply: (value) => value } };
    if (name === "@selldone/core-js")
      return { Article: { Types: { Product: { code: "Product" } } } };
    if (name === "vue") return Vue;
    if (name.endsWith("/3d.svg")) return { default: "fixture-3d.svg" };
    if (name.includes("NotificationService")) return { default: {
      showErrorAlert: (...args) => notifications.push(["error", ...args]),
      showSuccessAlert: (...args) => notifications.push(["success", ...args]),
      showLaravelError: (...args) => notifications.push(["request-error", ...args]),
    } };
    return { default: {} };
  },
});
const component = exports.default;

function fixture({ modern = true, type = "PHYSICAL", created = true, ...overrides } = {}) {
  const state = {
    ...component.data(),
    modern,
    type: productTypes[type],
    shop: { id: 42, model: "NORMAL", types: Object.keys(productTypes) },
    $shop: { id: 42, currencies: ["USD"] },
    $product: {
      id: created ? 31 : null,
      type,
      title: "Fixture product",
      inputs: [],
      outputs: [],
    },
    $route: { params: {}, matched: [], hash: "" },
    $refs: {},
    $t: (key) => key,
    $emit() {},
    $nextTick: (callback) => Promise.resolve().then(callback),
    ...overrides,
  };
  for (const [name, method] of Object.entries(component.methods)) {
    state[name] = method.bind(state);
  }
  for (const [name, getter] of Object.entries(component.computed)) {
    Object.defineProperty(state, name, {
      configurable: true,
      get: getter.bind(state),
    });
  }
  return state;
}

test("The sidebar counts current variant rows, not dimensions, and compacts large counts", () => {
  const state = fixture();
  assert.equal(state.sidebarVariantCount, 0);
  state.$product.variants = [{ code: "color" }, { code: "style" }];
  assert.equal(state.sidebarVariantCount, 0, "Dimension configuration is not a variant list");
  state.$product.product_variants = [
    { id: 1, deleted_at: null },
    { id: 2, deleted_at: "2026-10-01" },
    { id: 3, enable: false },
  ];
  const saved = JSON.stringify(state.$product.product_variants);
  assert.equal(state.sidebarVariantCount, 2, "Disabled rows still exist, but deleted rows do not count");
  assert.equal(state.sidebarVariantLabel, "2");
  assert.equal(JSON.stringify(state.$product.product_variants), saved);
  state.$product.product_variants[1].deleted_at = null;
  assert.equal(state.sidebarVariantCount, 3, "Restoring a row updates the count");
  state.$product.product_variants.splice(0, 1);
  assert.equal(state.sidebarVariantCount, 2, "Removing a row updates the count");
  state.$product.product_variants = Array.from({ length: 1234 }, (_, id) => ({ id }));
  assert.equal(state.sidebarVariantLabel, "1.2K");
  state.$product.product_variants = [];
  assert.equal(state.sidebarVariantCount, 0);
});

test("Delete is saved-product navigation, separate from ordinary workflow progression", async () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
    const state = fixture({ ...options, step: 2, visitedSteps: [2] });
    const general = { draft: "Unsaved product name" };
    state.setStepEditor(general, 2);
    const flow = Array.from(state.flowTabs, (tab) => tab.value);
    assert.equal(flow.includes(12), false);
    assert.deepEqual(Array.from(state.navigationTabs, (tab) => tab.value), [...flow, ...(state.arAvailable ? [16] : []), 12, 13]);
    state.goTo(12);
    component.watch.step.call(state, state.step);
    assert.equal(state.step, 12);
    assert.equal(state.flowCurrentTab.title, "global.actions.delete");
    assert.equal(state.active_editor, null);
    assert.equal(state.stepEditors[2], general);
    assert.equal(state.isStepMounted(2), true);
    assert.equal(state.flowSubmitDisabled, true);
    state.editProduct = () => assert.fail("Delete cannot submit ordinary product fields");
    state.addProduct = () => assert.fail("Delete cannot create a product");
    state.finish = () => assert.fail("Delete cannot finish the routine workflow");
    await state.submitStep();
    state.nextStep();
    assert.equal(state.step, 12);
    state.deleteConfirmed = true;
    state.goTo(2);
    component.watch.step.call(state, state.step);
    assert.equal(state.deleteConfirmed, false);
    assert.equal(state.active_editor, general);
    assert.equal(general.draft, "Unsaved product name");
  }
  for (const options of [{ created: false }, { modern: false }]) {
    const state = fixture(options);
    assert.equal(state.navigationTabs.some((tab) => tab.value === 12), false);
    assert.equal(state.canSelectStep(12), false);
  }
});

test("Tax follows Price in existing shop product navigation and supports direct links", () => {
  const options = { modern: false, modernGeneral: true, $slots: { 'tax-lab': () => [] } };
  const query = { source: 'catalog' };
  const routes = [];
  const state = fixture({ ...options, replaceHashRoute: true, $route: { hash: '#tax', query, params: {}, matched: [] }, $router: { replace: route => routes.push(route) } });
  state.getRenderedOnGoogle = () => {};
  component.created.call(state);
  assert.equal(state.step, state.TAB_TAX);
  assert.equal(state.flowSubmitDisabled, true);
  assert.equal(state.flowTabs.some(tab => tab.value === state.TAB_TAX), false);
  const price = state.navigationTabs.findIndex(tab => tab.value === state.TAB_PRICE);
  assert.equal(state.navigationTabs[price + 1].value, state.TAB_TAX);
  assert.equal(state.navigationTabs[price + 1].icon, 'TaxReceipt');

  component.watch['$route.hash'].call(state, '#price');
  assert.equal(state.step, state.TAB_PRICE);
  component.watch.step.call(state, state.step);
  assert.equal(routes.at(-1).query, query);
  for (const context of [
    { $slots: {} },
    { modern: true },
    { created: false },
    { $route: { params: { vendor_id: 4 }, matched: [{ meta: { vendor: true } }] } },
  ]) {
    const other = fixture({ ...options, ...context });
    assert.equal(other.navigationTabs.some(tab => tab.value === state.TAB_TAX), false);
  }
});

test("Tax sends an independent partial update and leaves the saved assignment intact on error", async () => {
  const state = fixture({ modern: false, modernGeneral: true, $slots: { 'tax-lab': () => [] }, writeShopAccess: region => region === 'PRODUCTS' });
  state.step = state.TAB_TAX;
  const requests = [];
  state.$product.tax_id = 5;
  state.$product.title = 'Unsaved title draft';
  productUpdate = (url, payload) => new Promise(resolve => requests.push({ url, payload, resolve }));
  try {
    const save = state.saveProductTax(null);
    await state.saveProductTax(7);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/shops/42/products/31');
    assert.equal(JSON.stringify(requests[0].payload), '{"tax_id":null}');
    requests[0].resolve({ data: { error: true, error_msg: 'Fixture rejection' } });
    await save;
    assert.equal(state.$product.tax_id, 5);
    const retry = state.saveProductTax(null);
    requests[1].resolve({ data: { product: { tax_id: null, title: 'Saved title' } } });
    await retry;
    assert.equal(state.$product.tax_id, null);
    assert.equal(state.$product.title, 'Unsaved title draft');
    state.writeShopAccess = () => false;
    await state.saveProductTax(7);
    assert.equal(requests.length, 2);
  } finally {
    productUpdate = () => assert.fail('Unexpected product update');
    notifications.length = 0;
  }
});

test("Metadata is saved shop-product navigation with its own save boundary", async () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
    const state = fixture({ ...options, step: 2, visitedSteps: [2] });
    const general = { draft: "Unsaved product title" };
    state.setStepEditor(general, 2);
    assert.equal(state.flowTabs.some((tab) => tab.value === 13), false);
    assert.deepEqual(Array.from(state.navigationTabs, (tab) => tab.value).slice(-2), [12, 13]);
    state.goTo(13);
    component.watch.step.call(state, state.step);
    assert.equal(state.step, 13);
    assert.equal(state.flowCurrentTab.title, "resource_metadata.title");
    assert.equal(state.flowSubtitle, "resource_metadata.subtitle");
    assert.equal(state.flowSubmitDisabled, true);
    const metadata = { busy: false, draft: "Unsaved metadata" };
    state.setStepEditor(metadata, 13);
    state.editProduct = () => assert.fail("Metadata cannot submit ordinary product fields");
    state.addProduct = () => assert.fail("Metadata cannot create a product");
    state.finish = () => assert.fail("Metadata cannot finish the routine workflow");
    await state.submitStep();
    state.nextStep();
    assert.equal(state.step, 13);
    metadata.busy = true;
    state.goTo(2);
    assert.equal(state.step, 13, "A pending metadata request keeps the workspace in place");
    metadata.busy = false;
    state.goTo(2);
    component.watch.step.call(state, state.step);
    assert.equal(state.active_editor, general);
    assert.equal(general.draft, "Unsaved product title");
    assert.equal(state.isStepMounted(13), true, "Metadata drafts survive a section visit");
    state.goTo(13);
    component.watch.step.call(state, state.step);
    assert.equal(state.active_editor, metadata);
    assert.equal(metadata.draft, "Unsaved metadata");
  }
  for (const options of [
    { created: false }, { modern: false }, { shop: null },
    { $route: { params: { vendor_id: 16 }, matched: [{ meta: { vendor: true } }], hash: "#metadata" } },
  ]) {
    const state = fixture(options);
    assert.equal(state.metadataAvailable, false);
    assert.equal(state.navigationTabs.some((tab) => tab.value === 13), false);
    assert.equal(state.canSelectStep(13), false);
  }
});

test("the selected vendor supplies the service default only for a new product it owns", () => {
  const state = fixture({ type: "SERVICE", created: false, shop: { marketplace: { service_timezone: "Europe/London" } } });
  state.selectedVendor = { id: 76, service_timezone: "Asia/Tokyo" };
  assert.equal(state.serviceTimezone, "Europe/London");
  state.$product.vendor_id = 76;
  assert.equal(state.serviceTimezone, "Asia/Tokyo");
  state.vendor = { id: 44, service_timezone: "Australia/Perth" };
  assert.equal(state.serviceTimezone, "Australia/Perth");
  state.$product.id = 31;
  assert.equal(state.serviceTimezone, null);
});

test("Metadata deep links require a saved non-vendor modern product", () => {
  for (const options of [
    { modern: true, expected: 13 },
    { modern: false, modernGeneral: true, expected: 13 },
    { modern: false, expected: 2 },
    { modern: true, created: false, expected: 1 },
    { modern: true, vendor: true, expected: 2 },
  ]) {
    const { expected, vendor, ...props } = options;
    const state = fixture({ ...props, $route: { hash: "#metadata", params: vendor ? { vendor_id: 16 } : {}, matched: vendor ? [{ meta: { vendor: true } }] : [] } });
    state.getRenderedOnGoogle = () => {};
    component.created.call(state);
    assert.equal(state.step, expected);
  }
  const routes = [];
  const state = fixture({ step: 13, replaceHashRoute: true, $router: { replace: (route) => routes.push(route.hash) } });
  component.watch.step.call(state, 13);
  assert.deepEqual(routes, ["#metadata"]);
});

test("3D / AR belongs to saved shop Edit navigation and cannot submit unrelated product drafts", async () => {
  const state = fixture({ modern: false, modernGeneral: true, step: 2, visitedSteps: [2] });
  const general = { draft: "Unsaved product title" };
  state.setStepEditor(general, 2);
  const tabs = Array.from(state.navigationTabs, (tab) => tab.value);
  assert.deepEqual(tabs.slice(-5), [14, 15, 16, 12, 13]);
  assert.equal(state.flowTabs.some((tab) => tab.value === 16), false, "Immediate saves are outside the product-save progression");
  state.goTo(16);
  component.watch.step.call(state, state.step);
  assert.equal(state.flowCurrentTab.title, "product_ar.tab_title");
  assert.equal(state.flowSubtitle, "product_ar.subtitle");
  assert.equal(state.active_editor, null);
  assert.equal(state.flowSubmitDisabled, true);
  assert.equal(state.editProduct(), undefined, "Even a stale shared save invocation cannot send a PUT from AR");
  await state.submitStep();
  state.nextStep();
  assert.equal(state.step, 16);
  state.setStepEditor({ workspaceBusy: true }, 16);
  assert.equal(state.flowBusy, true);
  state.goTo(2);
  assert.equal(state.step, 16, "Pending AR uploads or deletion keep their current authorized workspace");
  state.active_editor.workspaceBusy = false;
  state.goTo(2);
  component.watch.step.call(state, state.step);
  assert.equal(state.active_editor, general);
  assert.equal(general.draft, "Unsaved product title");
  for (const overrides of [
    { created: false }, { modern: true }, { modernGeneral: false }, { shop: null },
    { $route: { params: { vendor_id: 16 }, matched: [{ meta: { vendor: true } }], hash: "#ar" } },
  ]) {
    const unavailable = fixture({ modern: false, modernGeneral: true, ...overrides });
    assert.equal(unavailable.arAvailable, false);
    assert.equal(unavailable.canSelectStep(16), false);
    assert.equal(unavailable.navigationTabs.some((tab) => tab.value === 16), false);
  }
});

test("AR presence includes either format on the main product or a current variant", () => {
  const state = fixture();
  assert.equal(state.sidebarHasAr, false);
  state.$product.ar = { ios: "ios-reference" };
  assert.equal(state.sidebarHasAr, true);
  state.$product.ar = null;
  state.$product.product_variants = [{ id: 1, ar: { src: "glb-reference" } }];
  assert.equal(state.sidebarHasAr, true);
  state.$product.product_variants[0].ar = { ios: "ios-reference" };
  assert.equal(state.sidebarHasAr, true);
  state.$product.product_variants[0].deleted_at = "2026-11-11";
  assert.equal(state.sidebarHasAr, false);
});

test("AR deep links and hash navigation preserve query, scope and active upload guards", () => {
  const query = { source: "catalog", dir: "category" };
  const routes = [];
  const state = fixture({ modern: false, modernGeneral: true, replaceHashRoute: true,
    $route: { hash: "#ar", params: { shop_id: 42, product_id: 31 }, matched: [], query },
    $router: { replace: (route) => routes.push(route) } });
  state.getRenderedOnGoogle = () => {};
  component.created.call(state);
  assert.equal(state.step, 16);
  component.watch["$route.hash"].call(state, "#general");
  assert.equal(state.step, 2, "Browser hash navigation revisits the retained editor");
  component.watch.step.call(state, 2);
  assert.equal(routes.at(-1).hash, "#general");
  assert.equal(routes.at(-1).query, query);
  component.watch["$route.hash"].call(state, "#ar");
  assert.equal(state.step, 16);
  state.setStepEditor({ workspaceBusy: true }, 16);
  component.watch["$route.hash"].call(state, "#general");
  assert.equal(state.step, 16);
  assert.equal(routes.at(-1).hash, "#ar");
  assert.equal(routes.at(-1).query, query);
  const vendor = fixture({ modern: false, modernGeneral: true,
    $route: { hash: "#ar", params: { vendor_id: 16 }, matched: [{ meta: { vendor: true } }] } });
  vendor.getRenderedOnGoogle = () => {};
  component.created.call(vendor);
  assert.equal(vendor.step, 2, "Unsupported vendor AR deep links cannot mount the shop editor");
});

test("The legacy shop 3D named route redirects within the same product and permission boundary", async () => {
  const routeModule = {};
  const routeSource = readFileSync(new URL("../../../../../../src/Applications/Selldone/router/shuttle/shop/product/ShuttleShopProductRoutes.ts", import.meta.url), "utf8");
  vm.runInNewContext(ts.transpileModule(routeSource, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports: routeModule,
    require: () => ({ ShopPermissionRegions: { PRODUCTS: "PRODUCTS" } }),
  });
  const productRoute = routeModule.default[0];
  const router = createRouter({ history: createMemoryHistory(), routes: [{
    ...productRoute, path: `/shuttle/shop/:shop_id/${productRoute.path}`, component: {},
    children: Array.from(productRoute.children, (route) => ({ ...route, component: {} })),
  }] });
  await router.push("/shuttle/shop/42/product/31/3d?source=legacy&dir=7");
  assert.equal(router.currentRoute.value.name, "BPageProductEdit");
  assert.equal(router.currentRoute.value.hash, "#ar");
  assert.deepEqual(router.currentRoute.value.params, { shop_id: "42", product_id: "31" });
  assert.deepEqual(router.currentRoute.value.query, { source: "legacy", dir: "7" });
  assert.equal(router.currentRoute.value.meta.region, "PRODUCTS");
  await router.push({ name: "BPageProduct3D", params: { shop_id: "43", product_id: "32" }, query: { source: "named" } });
  assert.equal(router.currentRoute.value.fullPath, "/shuttle/shop/43/product/32/edit?source=named#ar");
});

test("Delete deep links and verification remain scoped to the modern current product", () => {
  for (const modern of [true, false]) {
    const state = fixture({ modern, $route: { hash: "#delete", params: {}, matched: [] } });
    state.getRenderedOnGoogle = () => {};
    component.created.call(state);
    assert.equal(state.step, modern ? 12 : 2);
  }
  const routes = [];
  const state = fixture({ step: 12, replaceHashRoute: true, $router: { replace: (route) => routes.push(route.hash) } });
  state.deleteConfirmed = true;
  component.watch.step.call(state, 12);
  assert.deepEqual(routes, ["#delete"]);
  assert.equal(state.deleteConfirmed, false);
  for (const key of ["$product.id", "$product.deleted_at"]) {
    state.deleteConfirmed = true;
    component.watch[key].call(state);
    assert.equal(state.deleteConfirmed, false, `${key} invalidates previous consent`);
  }
});

test("Modern deletion requires explicit consent on the idle Delete tab", () => {
  let requests = 0;
  productRequest = () => { requests++; return Promise.resolve({ data: {} }); };
  try {
    for (const changes of [
      { step: 2 }, { deleteConfirmed: false }, { deleteConfirmed: "true" },
      { busy: true }, { busy_delete: true }, { validatingStep: true },
      { active_editor: { busy: true } }, { show_preview: true }, { disposed: true },
      { $product: { id: null, type: "PHYSICAL" } },
    ]) {
      const state = fixture({ step: 12, deleteConfirmed: true, ...changes });
      assert.equal(state.deleteProduct(), undefined);
      assert.equal(requests, 0);
    }
  } finally {
    productRequest = () => assert.fail("Unexpected product request");
  }
});

test("Deletion preserves shop/vendor endpoints, request errors, retries and the legacy dialog contract", async () => {
  try {
    for (const vendorPanel of [false, true]) {
      const routes = [], events = [], requests = [];
      const state = fixture({ step: 12, deleteConfirmed: true,
        $route: { params: vendorPanel ? { vendor_id: 16 } : {}, matched: [{ meta: { vendor: vendorPanel } }], hash: "" },
        vendor: { id: 16 }, $router: { push: (route) => routes.push(route) }, $emit: (event) => events.push(event) });
      let complete;
      productRequest = (url) => { requests.push(url); return new Promise((resolve) => { complete = resolve; }); };
      const pending = state.deleteProduct();
      assert.equal(typeof pending?.then, "function");
      assert.equal(state.flowBusy, true);
      state.goTo(2);
      assert.equal(state.step, 12);
      assert.equal(state.deleteProduct(), undefined);
      assert.equal(requests.length, 1);
      assert.equal(requests[0], vendorPanel ? "/vendors/16/products/31" : "/shops/42/products/31");
      complete({ data: { error: true, error_msg: "Cannot delete fixture" } });
      await pending;
      assert.equal(state.busy_delete, false);
      assert.equal(state.deleteConfirmed, true, "A server error keeps consent for a deliberate retry");
      assert.equal(routes.length, 0);
      assert.deepEqual(events, []);
      assert.deepEqual(notifications.at(-1), ["error", null, "Cannot delete fixture"]);

      const error = new Error("Fixture network failure");
      productRequest = () => Promise.reject(error);
      await state.deleteProduct();
      assert.equal(state.busy_delete, false);
      assert.equal(state.deleteConfirmed, true);
      assert.deepEqual(notifications.at(-1), ["request-error", error]);
      assert.equal(routes.length, 0);

      productRequest = () => Promise.resolve({ data: { success: true } });
      await state.deleteProduct();
      assert.equal(state.deleteConfirmed, false);
      assert.equal(state.busy_delete, false);
      assert.deepEqual(events, ["delete"]);
      assert.equal(routes[0].name, "BPageShopProductsList");
      assert.equal(routes[0].params.shop_id, 42);
    }
    const legacy = fixture({ modern: false, step: 2, deleteConfirmed: false, $router: { push() {} } });
    let requests = 0;
    productRequest = () => { requests++; return Promise.resolve({ data: { success: true } }); };
    await legacy.deleteProduct();
    assert.equal(requests, 1, "The unchanged legacy dialog remains the confirmation boundary");
  } finally {
    productRequest = () => assert.fail("Unexpected product request");
  }
});

test("A completed deletion ignores a closed workspace or a different product", async () => {
  try {
    for (const obsolete of ["closed", "different-product"]) {
      const routes = [], events = [];
      const state = fixture({ step: 12, deleteConfirmed: true,
        $router: { push: (route) => routes.push(route) }, $emit: (event) => events.push(event) });
      let complete;
      productRequest = () => new Promise((resolve) => { complete = resolve; });
      const pending = state.deleteProduct();
      if (obsolete === "closed") state.disposed = true;
      else state.$product.id = 32;
      complete({ data: { success: true } });
      await pending;
      assert.deepEqual(routes, []);
      assert.deepEqual(events, []);
      assert.equal(state.busy_delete, false);
    }
  } finally {
    productRequest = () => assert.fail("Unexpected product request");
  }
});

test("Pictures navigation reflects up to three distinct current product images without changing gallery order", () => {
  const state = fixture();
  const pictures = () => Array.from(state.sidebarPictures);
  assert.deepEqual(pictures(), []);
  state.$product.icon = "products/main.webp";
  assert.deepEqual(pictures(), ["products/main.webp"]);
  state.$product.images = [{ id: 1, path: "products/late.webp", order: 8, variant_id: null }];
  assert.deepEqual(pictures(), ["products/main.webp", "products/late.webp"]);
  state.$product.images.push(
    { id: 2, path: "products/early.webp", order: 2, variant_id: null },
    { id: 3, path: "products/main.webp", order: 0, variant_id: null },
    { id: 4, path: "products/variant.webp", order: 0, variant_id: 14 },
    { id: 5, path: "", order: 0, variant_id: null },
    { id: 6, path: "products/early.webp", order: 3, variant_id: null },
    { id: 7, path: "products/middle.webp", order: 5, variant_id: null },
  );
  const savedGallery = JSON.stringify(state.$product.images);
  assert.deepEqual(pictures(), ["products/main.webp", "products/early.webp", "products/middle.webp"]);
  assert.equal(JSON.stringify(state.$product.images), savedGallery, "The navigation cannot sort or rewrite source records");
  state.$product.icon = null;
  assert.deepEqual(pictures(), ["products/main.webp", "products/early.webp", "products/middle.webp"], "Gallery images fill the three available slots without a main image");
  state.$product.icon = "products/new-main.webp";
  state.$product.images = state.$product.images.filter(image => image.id !== 3);
  state.$product.images[0].order = 1;
  assert.deepEqual(pictures(), ["products/new-main.webp", "products/late.webp", "products/early.webp"]);
  state.$product.images = [];
  assert.deepEqual(pictures(), ["products/new-main.webp"]);
  state.$product.icon = null;
  assert.deepEqual(pictures(), []);
});

test("Pictures video count follows uploaded videos and the current linked YouTube video", () => {
  const state = fixture();
  assert.equal(state.sidebarVideoCount, 0);
  state.$product.video = "   ";
  assert.equal(state.sidebarVideoCount, 0);
  state.$product.videos = [{ id: 1 }, { id: 2 }];
  const videos = JSON.stringify(state.$product.videos);
  assert.equal(state.sidebarVideoCount, 2);
  assert.equal(JSON.stringify(state.$product.videos), videos);
  state.$product.video = "youtube-id";
  assert.equal(state.sidebarVideoCount, 3);
  state.$product.videos.push({ id: 3 });
  assert.equal(state.sidebarVideoCount, 4);
  state.$product.videos.splice(0, 1);
  assert.equal(state.sidebarVideoCount, 3);
  state.$product.video = null;
  assert.equal(state.sidebarVideoCount, 2);
  state.$product.videos = [];
  assert.equal(state.sidebarVideoCount, 0);
});

test("The modern preview blocks underlying saves and navigation until it closes", async () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
    for (const step of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      const state = fixture({ ...options, step, show_preview: true });
      const calls = [];
      state.editProduct = () => calls.push("product save");
      state.addProduct = () => calls.push("product creation");
      state.$refs.stepForm = { validate: async () => { calls.push("validation"); return { valid: true }; } };
      state.active_editor = {
        calculatePrice: 0,
        saveSpec: () => calls.push("specification save"),
        setExtraInfo: () => calls.push("shipping save"),
        saveChange: () => calls.push("description save"),
      };
      assert.equal(state.flowSubmitDisabled, true);
      assert.equal(state.flowBusy, false, "Reading a preview is not a product request");
      await state.submitStep();
      state.nextStep();
      assert.deepEqual(calls, []);
      assert.equal(state.step, step);
      state.show_preview = false;
      assert.equal(state.flowSubmitDisabled, false);
    }
    const state = fixture({ ...options, step: 3, show_preview: true });
    state.show_preview = false;
    state.nextStep();
    assert.equal(state.step, 4, "Closing the preview restores normal navigation");
  }
  const legacy = fixture({ modern: false, step: 3, show_preview: true });
  assert.equal(legacy.flowSubmitDisabled, false);
  await legacy.submitStep();
  assert.equal(legacy.step, 4, "The legacy inline preview does not block its form");
});

test("Modern preview is deliberate while legacy sections retain automatic previews", () => {
  for (const step of [2, 3, 4, 7, 10]) {
    for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
      assert.equal(fixture({ ...options, step }).force_show_preview, false);
    }
    assert.equal(fixture({ modern: false, step }).force_show_preview, step !== 4);
  }
});

test("Inventory Finish waits for the product save and never saves stock or variant drafts", () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
    const state = fixture({ ...options, step: 11 });
    const editor = { workspaceBusy: false, saveBlocked: false, saveVariant() { assert.fail("Variant saves belong to the variant dialog"); } };
    state.active_editor = editor;
    state.stepEditors[11] = editor;
    let completed;
    let finished = 0;
    state.editProduct = (callback) => { completed = callback; };
    state.finish = () => finished++;
    state.nextStep();
    assert.equal(finished, 0, "Failed or unresolved product saving cannot finish");
    completed();
    assert.equal(finished, 1);
    state.nextStep();
    state.step = 7;
    completed();
    assert.equal(finished, 1, "A stale completion cannot finish another tab");
  }
});

test("Inventory requests and pending dialogs guard Finish and section navigation", () => {
  const state = fixture({ modern: false, modernGeneral: true, step: 11, visitedSteps: [11] });
  state.active_editor = { workspaceBusy: true, saveBlocked: false };
  assert.equal(state.flowBusy, true);
  assert.equal(state.flowSubmitDisabled, true);
  assert.equal(state.canSelectStep(7), false);
  state.active_editor.workspaceBusy = false;
  state.active_editor.saveBlocked = true;
  assert.equal(state.flowSubmitDisabled, true);
  assert.equal(state.canSelectStep(7), false);
  state.active_editor.saveBlocked = false;
  assert.equal(state.flowSubmitDisabled, false);
  assert.equal(state.canSelectStep(7), true);
  state.step = 7;
  assert.equal(state.isStepMounted(11), true, "The local options and quantity draft stay mounted in Edit");
  const virtual = fixture({ modern: false, modernGeneral: true, type: "VIRTUAL", step: 7, visitedSteps: [11] });
  assert.equal(virtual.isStepMounted(11), false, "Unconverted inventory types retain active-only mounting in Edit");
});

test("Files for sale keeps the saved merchant file workspace mounted after its first visit", () => {
  const editor = { modern: false, modernGeneral: true, type: "FILE", step: 7 };
  const edit = fixture(editor);
  assert.equal(edit.modernFileInventory, true);
  assert.equal(edit.isStepMounted(11), false);
  edit.visitedSteps.push(11);
  assert.equal(edit.isStepMounted(11), true, "Changing editor steps must not abort the uploader");

  for (const context of [
    { created: false },
    { shop: {} },
    { modern: true, modernGeneral: false },
    { $route: { params: { vendor_id: 16 }, matched: [{ meta: { vendor: true } }] } },
  ]) {
    assert.equal(fixture({ ...editor, ...context }).modernFileInventory, false);
  }
});

test("Guided sections keep the correct workflow for all five product types", () => {
  for (const [type, expected] of Object.entries(expectedTabs)) {
    for (const created of [false, true]) {
      const state = fixture({ type, created });
      assert.deepEqual(Array.from(state.flowTabs, (tab) => tab.value), expected, type);
    }
  }
  const legacy = fixture({ modern: false });
  assert.equal(legacy.tabs.filter(Boolean).some((tab) => tab.value === 1), false);
});

test("Edit shows the self-saving Sales locations and Urgency messages sections after Inventory, outside the save chain", () => {
  const edit = fixture({ modern: false, modernGeneral: true, step: 14, visitedSteps: [14, 15] });
  const order = Array.from(edit.flowTabs, (tab) => tab.value);
  assert.deepEqual(order.slice(-3), [11, 14, 15], "Physical: Inventory, Sales locations, Urgency messages");
  assert.equal(edit.flowTabs.find((tab) => tab.value === 14).icon, "MapPin");
  assert.equal(edit.flowTabs.find((tab) => tab.value === 15).icon, "Flame");
  assert.equal(edit.tabs_name.locations, 14);
  assert.equal(edit.tabs_name.urgency, 15);
  assert.equal(edit.isStepMounted(14), true);
  assert.equal(edit.isStepMounted(15), true, "A visited Urgency messages tab keeps its draft mounted");
  assert.equal(edit.canSelectStep(14), true, "The rail opens Sales locations directly");
  assert.equal(edit.canSelectStep(15), true, "The rail opens Urgency messages directly");
  const virtual = fixture({ modern: false, modernGeneral: true, type: "VIRTUAL" });
  assert.deepEqual(Array.from(virtual.flowTabs, (tab) => tab.value).slice(-3), [11, 14, 15], "Virtual keeps the same tail");
  const service = fixture({ modern: false, modernGeneral: true, type: "SERVICE" });
  assert.equal(service.flowTabs.some((tab) => tab.value === 15), false, "No urgency messages for services");
  for (const state of [fixture({ created: true }), fixture({ modern: false, modernGeneral: true, created: false })]) {
    assert.equal(state.flowTabs.some((tab) => tab.value === 14 || tab.value === 15), false, "Guided creation and unsaved products have neither section");
  }
});

test("Guided type selection waits for Continue, while legacy selection advances", () => {
  const guided = fixture({ created: false });
  guided.setType(productTypes.VIRTUAL);
  assert.equal(guided.$product.type, "VIRTUAL");
  assert.equal(guided.type, productTypes.VIRTUAL);
  assert.equal(guided.step, 1);

  const legacy = fixture({ modern: false, created: false });
  legacy.setType(productTypes.FILE);
  assert.equal(legacy.$product.type, "FILE");
  assert.equal(legacy.step, 2);
});

test("Guided navigation respects creation, available sections and in-flight saves", () => {
  const state = fixture({ created: false });
  state.goTo(7);
  assert.equal(state.step, 1);
  state.goTo(2);
  assert.equal(state.step, 2);
  assert.equal(state.canGoBack, true);

  state.$product.id = 31;
  assert.equal(state.canGoBack, false);
  state.goTo(1);
  assert.equal(state.step, 2);
  state.goTo(8);
  assert.equal(state.step, 2, "Physical products have no Output section");
  state.goTo(99);
  assert.equal(state.step, 2);

  state.busy = true;
  state.goTo(7);
  assert.equal(state.step, 2);
  state.busy = false;
  state.active_editor = { busy: true };
  state.goTo(7);
  assert.equal(state.step, 2);
  state.active_editor = null;
  state.goTo(7);
  assert.equal(state.step, 7);
  state.previousStep();
  assert.equal(state.step, 6);
});

test("Edit General saves in place and discards only while idle in the General section", async () => {
  const state = fixture({ modern: false, modernGeneral: true, step: 2 });
  let saved = 0;
  let advanced = 0;
  let revealed = 0;
  let discarded = 0;
  let reset = 0;
  let valid = false;
  state.active_editor = {
    hasUnsavedChanges: true,
    revealValidation: () => revealed++,
    discardChanges: () => discarded++,
  };
  state.$refs.stepForm = {
    validate: async () => ({ valid }),
    resetValidation: () => reset++,
  };
  state.editProduct = () => saved++;
  state.nextStep = () => advanced++;

  await state.submitStep();
  assert.equal(revealed, 1);
  assert.equal(saved, 0);
  valid = true;
  await state.submitStep();
  assert.equal(saved, 1);
  assert.equal(advanced, 0);
  assert.equal(state.step, 2);
  assert.equal(state.generalDirty, true);

  state.busy = true;
  state.discardGeneralChanges();
  state.busy = false;
  state.step = 4;
  state.discardGeneralChanges();
  assert.equal(discarded, 0);
  assert.equal(reset, 0);
  state.step = 2;
  state.discardGeneralChanges();
  assert.equal(discarded, 1);
  assert.equal(reset, 1);
});

test("Guided revisits retain editors without hidden refs replacing the active editor", () => {
  const state = fixture({ step: 2, visitedSteps: [2, 4] });
  const general = { draft: "Unsaved title" };
  const specifications = { draft: "Unsaved specification" };
  state.setStepEditor(general, 2);
  state.setStepEditor(specifications, 4);
  assert.equal(state.active_editor, general);

  state.goTo(4);
  component.watch.step.call(state, state.step);
  assert.equal(state.active_editor, specifications);
  assert.equal(state.isStepMounted(2), true);
  assert.equal(state.stepEditors[2], general);

  state.setStepEditor(general, 2);
  assert.equal(state.active_editor, specifications);
  state.goTo(2);
  component.watch.step.call(state, state.step);
  assert.equal(state.active_editor, general);
  assert.equal(state.isStepMounted(4), true);
  assert.equal(state.stepEditors[4].draft, "Unsaved specification");

  const legacy = fixture({ modern: false, step: 2, visitedSteps: [2, 4] });
  assert.equal(legacy.isStepMounted(2), true);
  assert.equal(legacy.isStepMounted(4), false);

  const edit = fixture({ modern: false, modernGeneral: true, step: 2, visitedSteps: [2, 9, 10] });
  assert.equal(edit.isStepMounted(9), true, "Modern Edit retains the Shipping draft on another section");
  assert.equal(edit.isStepMounted(10), true, "Modern Edit retains the Description draft on another section");
  assert.equal(edit.isStepMounted(4), false, "Unvisited and legacy save handlers retain active-only mounting");
});

test("Survey Continue only navigates because its sections save independently", async () => {
  for (const modern of [false, true]) {
    const state = fixture({ modern, modernGeneral: !modern, step: 3 });
    state.editProduct = () => assert.fail("Survey Continue must not save ordinary product fields");
    state.addProduct = () => assert.fail("Survey Continue must not create another product");
    await state.submitStep();
    assert.equal(state.step, 4);
  }
});

test("The shared action preserves validation and negative-price guards", async () => {
  const state = fixture({ created: false, step: 2 });
  let advances = 0;
  let validations = 0;
  state.nextStep = () => advances++;
  state.$refs.stepForm = {
    async validate() {
      validations++;
      return { valid: false };
    },
  };
  await state.submitStep();
  assert.equal(validations, 1);
  assert.equal(advances, 0);

  state.$refs.stepForm.validate = async () => ({ valid: true });
  await state.submitStep();
  assert.equal(advances, 1);

  state.$product.id = 31;
  state.step = 7;
  state.active_editor = { calculatePrice: -1 };
  assert.equal(state.flowSubmitDisabled, true);
  await state.submitStep();
  assert.equal(advances, 1);
});

test("An in-flight form validation cannot submit the product twice", async () => {
  const state = fixture({ created: false, step: 2 });
  let validate;
  let validations = 0;
  let advances = 0;
  state.$refs.stepForm = {
    validate() {
      validations++;
      return new Promise((resolve) => { validate = resolve; });
    },
  };
  state.nextStep = () => advances++;
  const pending = state.submitStep();
  assert.equal(state.flowBusy, true);
  await state.submitStep();
  assert.equal(validations, 1);
  validate({ valid: true });
  await pending;
  assert.equal(advances, 1);
  assert.equal(state.flowBusy, false);
});

test("Closing the workspace cancels a pending validation before product creation", async () => {
  const state = fixture({ created: false, step: 2 });
  let validate;
  let validations = 0;
  let advances = 0;
  state.$refs.stepForm = {
    validate() {
      validations++;
      return new Promise((resolve) => { validate = resolve; });
    },
  };
  state.nextStep = () => advances++;
  const pending = state.submitStep();
  component.beforeUnmount.call(state);
  validate({ valid: true });
  await pending;
  assert.equal(advances, 0);
  assert.equal(state.flowBusy, false);
  await state.submitStep();
  assert.equal(validations, 1);
});

test("The shared action retains Specification and Shipping save boundaries", async () => {
  const state = fixture({ step: 4 });
  const calls = [];
  state.nextStep = () => calls.push("advance");
  state.active_editor = {
    saveSpec: (goNext) => calls.push(["spec", goNext]),
  };
  await state.submitStep();
  assert.deepEqual(calls, [["spec", true]]);
  state.active_editor.dialog_ai = true;
  await state.submitStep();
  assert.deepEqual(calls, [["spec", true]], "The AI dialog owns Ctrl+S while open");

  state.step = 9;
  state.active_editor = { setExtraInfo: () => calls.push("shipping") };
  await state.submitStep();
  assert.deepEqual(calls, [["spec", true], "shipping"]);
});

test("Shipping shares its guarded dedicated save in Edit and Add and advances only on success", async () => {
  for (const modern of [false, true]) {
    const state = fixture({ modern, modernGeneral: !modern, step: 9 });
    let saves = 0;
    let allowSave = false;
    const shipping = {
      busy: false,
      saveBlocked: false,
      prepareSave: () => allowSave,
      setExtraInfo() { saves++; this.busy = true; },
    };
    state.active_editor = shipping;
    state.editProduct = () => assert.fail("Shipping's native success must not invoke an ordinary product PUT");

    await state.submitStep();
    assert.equal(saves, 0, "An open Shipping service dialog owns submission");
    allowSave = true;
    shipping.saveBlocked = true;
    await state.submitStep();
    assert.equal(saves, 0, "Invalid shipping values must not submit");
    shipping.saveBlocked = false;
    state.busy = true;
    await state.submitStep();
    assert.equal(saves, 0);
    state.busy = false;

    await state.submitStep();
    assert.equal(saves, 1);
    assert.equal(state.step, 9, "Pending native Shipping saves keep this section open");
    assert.equal(state.flowBusy, true);
    await state.submitStep();
    assert.equal(saves, 1, "A pending Shipping save cannot submit twice");
    assert.equal(state.canSelectStep(10), false);

    shipping.busy = false;
    assert.equal(state.step, 9, "A failed native save keeps the Shipping draft open for retry");
    await state.submitStep();
    assert.equal(saves, 2);
    state.nextStep(); // Native success emits next before its own finally releases busy.
    assert.equal(state.step, 10, "Save & continue skips the self-saving Sales locations section");
    shipping.busy = false;
  }
});

test("Service configuration alone replaces Outputs naming and retains its editor on revisits", () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }]) {
    const service = fixture({ ...options, type: "SERVICE", step: 8, visitedSteps: [2, 8] });
    const virtual = fixture({ ...options, type: "VIRTUAL", step: 8, visitedSteps: [2, 8] });
    assert.equal(service.flowCurrentTab.title, "service_design.refined.title");
    assert.equal(service.flowCurrentTab.icon, "Settings2");
    assert.equal(service.flowSubtitle, "service_design.refined.subtitle");
    assert.equal(virtual.flowCurrentTab.title, "add_product.flow.menu.outputs");
    assert.equal(virtual.flowCurrentTab.icon, "PackageCheck");
    assert.equal(virtual.flowSubtitle, "add_product.flow.descriptions.outputs");
    const editor = { draft: "Unsaved weekly schedule" };
    service.setStepEditor(editor, 8);
    service.goTo(7);
    component.watch.step.call(service, service.step);
    assert.equal(service.isStepMounted(8), true);
    service.goTo(8);
    component.watch.step.call(service, service.step);
    assert.equal(service.active_editor, editor);
    assert.equal(editor.draft, "Unsaved weekly schedule");
  }
  const legacy = fixture({ modern: false, type: "SERVICE", step: 8 });
  assert.equal(legacy.tabs.find((tab) => tab?.value === 8).title, "service_design.refined.title");
  assert.equal(legacy.tabs.find((tab) => tab?.value === 8).icon, "tune");
});

test("saved SERVICE Edit steps open the Inventory workspace without mounting duplicate editors", () => {
  const events = [];
  const service = fixture({ modern: false, modernGeneral: true, serviceInventoryExternal: true, type: "SERVICE",
    step: 2, visitedSteps: [2, 8, 11], $emit: (...event) => events.push(event) });
  assert.equal(service.isStepMounted(8), false);
  assert.equal(service.isStepMounted(11), false);
  service.goTo(8);
  const menu = { value: "11" };
  service.selectFlowStep({ target: menu });
  assert.equal(menu.value, "2");
  assert.equal(service.step, 2);
  assert.deepEqual(events, [["open-service-inventory", "configuration"], ["open-service-inventory", "availability"]]);

  service.setStepEditor({ hasUnsavedChanges: true }, 7);
  assert.equal(service.hasPendingProductChanges, true, "retained inactive editor drafts still count");
  service.busy = true;
  service.goTo(11);
  assert.equal(events.length, 2);
  service.setStepEditor(null, 7);
  assert.equal(service.hasPendingProductChanges, false);
});

test("saving the title of a saved service cannot replace settings from the inventory workspace", async () => {
  const state = fixture({ modern: false, modernGeneral: true, serviceInventoryExternal: true, type: "SERVICE", step: 2 });
  state.$product.outputs = { type: "BOOKING", disabled: [] };
  let sent;
  try {
    productUpdate = (_url, payload) => {
      sent = payload;
      return Promise.resolve({ data: { error: true, error_msg: "fixture" } });
    };
    state.editProduct();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(sent.title, state.$product.title);
    assert.equal(Object.hasOwn(sent, "outputs"), false);
  } finally { productUpdate = () => assert.fail("Unexpected product update"); }
});

test("Service validation guards both save launchers and successful product updates mark only the live editor saved", async () => {
  const tick = () => new Promise((resolve) => setImmediate(resolve));
  try {
    for (const modern of [true, false]) {
      const state = fixture({ modern, modernGeneral: !modern, type: "SERVICE", step: 8, visitedSteps: [8] });
      state.$product.outputs = { type: "CHARGE", charge: 2000 };
      state.getRenderedOnGoogle = () => {};
      let allowed = false;
      const saved = [];
      const editor = { prepareSave: () => allowed, markSaved: () => saved.push(state.$product.outputs) };
      state.setStepEditor(editor, 8);
      const requests = [];
      productUpdate = (url, payload) => new Promise((resolve, reject) => requests.push({ url, payload, resolve, reject }));
      await state.submitStep();
      state.nextStep();
      assert.equal(requests.length, 0);
      allowed = true;
      state.busy = true;
      await state.submitStep();
      state.nextStep();
      assert.equal(requests.length, 0);
      state.busy = false;
      await state.submitStep();
      assert.equal(requests.length, 1);
      assert.equal(requests[0].url, "/shops/42/products/31");
      assert.deepEqual(requests[0].payload.outputs, { type: "CHARGE", charge: 2000 });
      assert.equal(state.step, 8);
      await state.submitStep();
      assert.equal(requests.length, 1, "A pending product request cannot submit twice");
      requests[0].resolve({ data: { error: true, error_msg: "Invalid draft" } });
      await tick();
      assert.deepEqual(saved, []);
      assert.equal(state.step, 8);
      await state.submitStep();
      requests[1].resolve({ data: { product: { id: 31, outputs: { type: "CHARGE", charge: 1800 } } } });
      await tick();
      assert.deepEqual(saved, [{ type: "CHARGE", charge: 1800 }], "The snapshot follows the actual server result");
      assert.equal(state.step, modern ? 10 : 8, "Add advances after success; Edit saves in place");
      state.step = 8;
      await state.submitStep();
      state.setStepEditor({ prepareSave: () => true, markSaved: () => assert.fail("An old request cannot mark a replacement editor saved") }, 8);
      requests[2].resolve({ data: { product: { id: 31, outputs: { type: "CHARGE", charge: 1900 } } } });
      await tick();
      assert.equal(saved.length, 1);
    }
  } finally {
    productUpdate = () => assert.fail("Unexpected product update");
  }
});

test("Guided saves advance only after success and skip unavailable sections", () => {
  for (const [type, step, destination] of [
    ["PHYSICAL", 5, 6],
    ["FILE", 5, 7],
    ["PHYSICAL", 7, 9],
    ["VIRTUAL", 7, 8],
    ["SUBSCRIPTION", 7, 10],
  ]) {
    const state = fixture({ type, step });
    let saved;
    state.editProduct = (callback) => { saved = callback; };
    state.nextStep();
    assert.equal(state.step, step, "A pending or failed save must keep its section");
    assert.equal(typeof saved, "function");
    saved();
    assert.equal(state.step, destination, type);
  }
});

test("Edit continues to the adjacent visible tab for every product type", async () => {
  for (const type of Object.keys(productTypes)) {
    for (const slots of [{ 'tax-lab': () => [] }, {}]) {
      const state = fixture({ modern: false, modernGeneral: true, type, $slots: slots });
      const continues = new Set([3, 4, 5, 6, 7, 9, 10]);
      if (type === "VIRTUAL") continues.add(8);
      const tabs = Array.from(state.navigationTabs, (tab) => tab.value);
      for (const [index, current] of tabs.entries()) {
        if (!continues.has(current)) continue;
        let complete;
        state.step = current;
        state.setStepEditor({ saveChange(callback) { complete = callback; } }, current);
        state.editProduct = (callback) => { complete = callback; };
        // These child editors emit next directly after their own action succeeds.
        if ([3, 4, 9].includes(current)) state.nextStep();
        else await state.submitStep();
        if (complete) {
          assert.equal(state.step, current, "Keep the current editor until its save succeeds");
          complete();
        }
        assert.equal(state.step, tabs[index + 1], `${type} edit after tab ${current}`);
      }
    }
  }
});

test("Edit Price keeps its hash on failure and opens Tax after a successful retry", async () => {
  const query = { source: "catalog" };
  const routes = [];
  const state = fixture({
    modern: false, modernGeneral: true, replaceHashRoute: true, $slots: { 'tax-lab': () => [] },
    $route: { hash: "#price", query, params: {}, matched: [] },
    $router: { replace: (route) => routes.push(route) },
  });
  state.getRenderedOnGoogle = () => {};
  component.created.call(state);
  try {
    productUpdate = () => Promise.resolve({ data: { error: true, error_msg: "Invalid price" } });
    await state.submitStep();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(state.step, state.TAB_PRICE);
    assert.deepEqual(routes, []);

    productUpdate = () => Promise.resolve({ data: { product: { id: 31, price: 24 } } });
    await state.submitStep();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(state.step, state.TAB_TAX);
    component.watch.step.call(state, state.step);
    assert.equal(routes.at(-1).hash, "#tax");
    assert.equal(routes.at(-1).query, query);
  } finally {
    productUpdate = () => assert.fail("Unexpected product update");
  }
});

test("Service Edit continues through the Inventory route after saving", async () => {
  const views = [];
  const state = fixture({
    modern: false, modernGeneral: true, serviceInventoryExternal: true, type: "SERVICE", step: 7,
    $emit(event, view) {
      if (event === "open-service-inventory") {
        assert.equal(state.flowBusy, false, "The route guard must see a settled save");
        views.push(view);
      }
    },
  });
  state.getRenderedOnGoogle = () => {};
  try {
    productUpdate = () => Promise.resolve({ data: { product: { id: 31, price: 24 } } });
    await state.nextStep();
    assert.deepEqual(views, ["configuration"]);
    assert.equal(state.step, state.TAB_PRICE);

    state.step = 10;
    let complete;
    state.setStepEditor({ saveChange(callback) { complete = callback; } });
    await state.submitStep();
    assert.deepEqual(views, ["configuration"]);
    complete();
    assert.deepEqual(views, ["configuration", "availability"]);
    assert.equal(state.step, 10);
  } finally {
    productUpdate = () => assert.fail("Unexpected product update");
  }
});

test("Creation and Finish retain their successful-save boundary", () => {
  const state = fixture({ created: false, step: 2 });
  let saved;
  let finishes = 0;
  state.addProduct = (callback) => { saved = callback; };
  state.nextStep();
  assert.equal(state.step, 2);
  state.$product.id = 31;
  saved();
  assert.equal(state.step, 3);

  state.step = 11;
  state.active_editor = {};
  state.stepEditors[11] = state.active_editor;
  state.editProduct = (callback) => { saved = callback; };
  state.finish = () => finishes++;
  state.nextStep();
  assert.equal(finishes, 0);
  saved();
  assert.equal(finishes, 1);
});

test("Description continues only after the article editor saves", () => {
  for (const options of [{ modern: true }, { modern: false, modernGeneral: true }, { modern: false }]) {
    const state = fixture({ ...options, step: 10 });
    let saved;
    const article = { saveChange: (callback) => { saved = callback; } };
    if (state.modernWorkspace) state.setStepEditor(article, 10);
    else state.$refs.product_article = article;
    state.nextStep();
    assert.equal(state.step, 10);
    saved();
    assert.equal(state.step, 11);
  }
});

test("Description blocks pending or denied saves and ignores stale successful callbacks", async () => {
  for (const modern of [true, false]) {
    const state = fixture({ modern, modernGeneral: !modern, step: 10 });
    let saves = 0, complete;
    const editor = { saveBlocked: true, workspaceBusy: false, saveChange(callback) { saves++; complete = callback; } };
    state.editProduct = () => assert.fail("Description must use the article save endpoint");
    state.setStepEditor(editor, 10);
    await state.submitStep();
    state.nextStep();
    assert.equal(saves, 0, "Unconfirmed metadata and read-only editors cannot save");
    editor.saveBlocked = false;
    editor.workspaceBusy = true;
    state.goTo(7);
    assert.equal(state.step, 10, "An import or article request keeps the active section in place");
    await state.submitStep();
    assert.equal(saves, 0);
    editor.workspaceBusy = false;
    await state.submitStep();
    assert.equal(saves, 1);
    assert.equal(state.step, 10, "A failed article request leaves the current section available for retry");
    state.step = 7;
    complete();
    assert.equal(state.step, 7, "A late success cannot navigate a different section");
    state.step = 10;
    await state.submitStep();
    state.disposed = true;
    complete();
    assert.equal(state.step, 10, "A closed workspace cannot advance");
    state.disposed = false;
    await state.submitStep();
    state.setStepEditor({ saveChange() {} }, 10);
    complete();
    assert.equal(state.step, 10, "A replaced article editor cannot advance the current instance");
  }
});

test("rendered product workspaces retain drafts and isolate immediate-saving AR from the shared Save", async () => {
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: "BProductAddFull.vue",
    id: "guided-product-mounted-test",
  });
  assert.deepEqual(template.errors, []);
  const rendered = {};
  vm.runInNewContext(ts.transpileModule(template.code, {
    compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports: rendered,
    require: () => Vue,
  });

  const node = (tag, text = "") => ({ tag, text, props: {}, style: {}, children: [], parent: null, scrollTo() {}, scrollIntoView() {} });
  const renderer = Vue.createRenderer({
    createElement: (tag) => node(tag),
    createText: (text) => node("#text", text),
    createComment: (text) => node("#comment", text),
    insert(child, parent, anchor = null) {
      if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
      child.parent = parent;
      const index = anchor ? parent.children.indexOf(anchor) : -1;
      parent.children.splice(index < 0 ? parent.children.length : index, 0, child);
    },
    remove(child) {
      child.parent?.children.splice(child.parent.children.indexOf(child), 1);
      child.parent = null;
    },
    setText: (element, text) => { element.text = text; },
    setElementText: (element, text) => { element.text = text; element.children = []; },
    patchProp: (element, key, previous, value) => { element.props[key] = value; },
    parentNode: (element) => element.parent,
    nextSibling: (element) => element.parent?.children[element.parent.children.indexOf(element) + 1],
  });
  const slotStub = (tag = "div") => Vue.defineComponent({
    setup: (props, { attrs, slots }) => () => Vue.h(tag, attrs, slots.default?.()),
  });
  const editorStub = (name) => Vue.defineComponent({
    name,
    inheritAttrs: false,
    props: { externalActionButtons: Boolean, modern: Boolean, workspace: Boolean, productWorkspace: Boolean, active: Boolean, parentBusy: Boolean, shop: Object, resource: Object, resourceType: String, resourceLabel: String, readOnly: Boolean },
    data: () => ({ draft: "", busy: false, saveCalls: 0 }),
    methods: {
      saveSpec() { this.saveCalls++; },
      setExtraInfo() { this.saveCalls++; },
      saveChange(callback) { this.saveCalls++; this.completeSave = callback; },
      selectSection(section) { this.activeSection = section; },
    },
    render() {
      const content = Vue.h("section", { ...this.$attrs, "data-editor": name }, [
        Vue.h("input", { value: this.draft, onInput: (event) => { this.draft = event.target.value; } }),
        !this.externalActionButtons && !this.workspace && !this.productWorkspace && Vue.h("button", { class: "native-editor-save" }, "Save"),
      ]);
      // The real Specification editor has a main element and sibling dialogs.
      return name === "BProductEditSpec"
        ? [content, Vue.h("div", { hidden: true, "data-spec-dialog": true })]
        : content;
    },
  });
  const stubs = Object.fromEntries(Object.keys(component.components).map((name) => [name, slotStub()]));
  for (const name of ["Info", "Features", "Spec", "Images", "Price", "Inputs", "Outputs", "Extra"])
    stubs[`BProductEdit${name}`] = editorStub(`BProductEdit${name}`);
  stubs.ArticleViewer = editorStub("ArticleViewer");
  stubs.BProductInventoryManagement = editorStub("BProductInventoryManagement");
  stubs.BResourceMetadata = editorStub("BResourceMetadata");
  stubs.VForm = Vue.defineComponent({
    methods: { validate: async () => ({ valid: true }) },
    render() { return Vue.h("form", this.$slots.default?.()); },
  });
  let previewRequests = 0;
  const app = renderer.createApp({
    ...component,
    components: stubs,
    methods: { ...component.methods, getRenderedOnGoogle() { previewRequests++; } },
    render: rendered.render,
  }, { modern: true, shop: { id: 42, model: "NORMAL", language: "en" } });
  for (const name of ["VBtn", "VIcon", "VExpandTransition", "VCard", "VCardTitle", "VCardText", "VCardActions", "VSpacer", "VRow", "VChip", "VListSubheader", "VAvatar"])
    app.component(name, slotStub(name === "VBtn" ? "button" : "div"));
  app.component("VDialog", Vue.defineComponent({
    props: { modelValue: Boolean },
    emits: ["update:modelValue"],
    setup: (props, { attrs, slots, emit }) => () => Vue.h("div", attrs, [
      slots.activator?.({ props: { "aria-haspopup": "dialog", onClick: () => emit("update:modelValue", true) } }),
      props.modelValue ? slots.default?.() : null,
    ]),
  }));
  app.component("VCheckbox", Vue.defineComponent({
    props: { modelValue: Boolean, disabled: Boolean, label: String },
    emits: ["update:modelValue"],
    setup: (props, { attrs, emit }) => () => Vue.h("input", {
      ...attrs, type: "checkbox", checked: props.modelValue, disabled: props.disabled,
      "aria-label": props.label, onChange: (event) => emit("update:modelValue", event.target.checked),
    }),
  }));
  app.component("VTooltip", Vue.defineComponent({
    props: { disabled: Boolean },
    setup(props, { attrs, slots }) {
      const active = Vue.ref(false);
      Vue.watch(() => props.disabled, (disabled) => { if (disabled) active.value = false; });
      const open = () => { if (!props.disabled) active.value = true; };
      const close = () => { active.value = false; };
      return () => Vue.h("div", attrs, [
        slots.activator?.({ props: { "aria-describedby": "fixture-tooltip", onMouseenter: open, onMouseleave: close, onFocus: open, onBlur: close } }),
        active.value && !props.disabled ? slots.default?.() : null,
      ]);
    },
  }));
  app.directive("ctrl", {});
  const failures = [];
  const warnings = [];
  app.config.errorHandler = (error) => failures.push(error);
  app.config.warnHandler = (message) => warnings.push(message);
  app.provide("$shop", { id: 42, currencies: ["USD"] });
  const product = Vue.reactive({ id: 31, type: "PHYSICAL", title: "Fixture product", inputs: [], outputs: [],
    product_variants: [{ id: 1 }, { id: 2, enable: false }, { id: 3, deleted_at: "2026-10-01" }] });
  app.provide("$product", product);
  const productWriteAccess = Vue.ref(true);
  Object.assign(app.config.globalProperties, {
    $route: { params: {}, matched: [], hash: "" },
    $t: (key, params) => key === "add_product.images_modern.video_count" ? `${params.count} product videos` : key,
    $vuetify: Vue.reactive({ display: { smAndUp: true, lgAndUp: true } }),
    USER: () => null,
    writeShopAccess: (region) => { assert.equal(region, "PRODUCTS"); return productWriteAccess.value; },
  });
  const host = node("root");
  const state = app.mount(host);
  const descendants = (element) => [element, ...element.children.flatMap(descendants)];
  const text = (element) => element.text + element.children.map(text).join("");
  const classHas = (element, value) => String(element.props.class || "").split(" ").includes(value);
  const visible = (element) => {
    for (let current = element; current; current = current.parent)
      if (current.style.display === "none" || current.props.hidden) return false;
    return true;
  };
  const visibleEditors = () => descendants(host)
    .filter((element) => element.props["data-editor"] && visible(element))
    .map((element) => element.props["data-editor"]);
  const navigate = async (key) => {
    const target = descendants(host).find((element) =>
      classHas(element, "sd-modern-section-nav__item") && element.children.some((child) => child.tag === "span" && text(child) === `add_product.flow.menu.${key}`),
    );
    assert.ok(target, `Navigation for ${key}`);
    target.props.onClick();
    await Vue.nextTick();
    await Vue.nextTick();
  };
  try {
    await Vue.nextTick();
    const variantBadge = () => descendants(host).find((element) => classHas(element, "b-product-add-full__variant-count"));
    assert.ok(variantBadge());
    assert.equal(text(variantBadge()).trim(), "2");
    product.product_variants[2].deleted_at = null;
    await Vue.nextTick();
    assert.equal(text(variantBadge()).trim(), "3", "The real sidebar reacts to restored variants");
    product.product_variants = [];
    await Vue.nextTick();
    assert.equal(variantBadge(), undefined, "An empty product has no redundant count badge");
    const videoIndicator = () => descendants(host).find((element) => classHas(element, "b-product-add-full__video"));
    assert.equal(videoIndicator(), undefined, "Products without videos have no video indicator");
    product.videos = [{ id: 1 }, { id: 2 }];
    product.video = "youtube-id";
    await Vue.nextTick();
    assert.ok(videoIndicator(), "The Pictures tab reacts to uploaded and linked video changes");
    assert.equal(videoIndicator().props["aria-label"], "3 product videos");
    assert.equal(videoIndicator().props.tabindex, "0", "The informational tooltip is keyboard reachable");
    product.videos.splice(0, 1);
    product.video = null;
    await Vue.nextTick();
    assert.equal(videoIndicator().props["aria-label"], "1 product videos");
    product.videos = [];
    await Vue.nextTick();
    assert.equal(videoIndicator(), undefined, "Deleting the final video removes the indicator");
    const previewLauncher = descendants(host).find((element) => classHas(element, "b-product-add-full__preview-launcher"));
    assert.ok(previewLauncher, "Saved products expose the preview utility");
    const main = descendants(host).find((element) => element.tag === "main");
    const sidebar = descendants(host).find((element) => element.tag === "aside");
    assert.equal(descendants(sidebar).includes(previewLauncher), true);
    assert.equal(descendants(main).includes(previewLauncher), false, "Preview launches outside the edit form");
    assert.equal(descendants(main).some((element) => classHas(element, "seo-preview")), false, "The modern main content does not embed the preview");
    assert.equal(previewLauncher.props["aria-haspopup"], "dialog");
    assert.equal(previewLauncher.props["aria-describedby"], "fixture-tooltip");
    state.rendered_on_google = "<p>Existing search result</p>";
    await Vue.nextTick();
    const hoverPreview = () => descendants(host).find((element) => classHas(element, "b-product-add-full__hover-preview"));
    const loadedRequests = previewRequests;
    previewLauncher.props.onMouseenter();
    await Vue.nextTick();
    assert.ok(hoverPreview(), "Large desktop hover reveals the actual result");
    assert.equal(descendants(hoverPreview()).find((element) => classHas(element, "seo-preview")).props.innerHTML, state.rendered_on_google);
    assert.equal(state.show_preview, false, "Hover does not open the full dialog");
    assert.equal(state.flowSubmitDisabled, false, "An informational peek does not block the form");
    assert.equal(previewRequests, loadedRequests, "Hover reuses the existing result without another request");
    previewLauncher.props.onClick();
    await Vue.nextTick();
    assert.equal(state.show_preview, true);
    assert.equal(state.flowSubmitDisabled, true);
    assert.equal(hoverPreview(), undefined, "Click dismisses the peek while opening the full dialog");
    state.show_preview = false;
    await Vue.nextTick();
    previewLauncher.props.onFocus();
    await Vue.nextTick();
    assert.ok(hoverPreview(), "Keyboard focus can inspect the same result");
    previewLauncher.props.onBlur();
    await Vue.nextTick();
    assert.equal(hoverPreview(), undefined);
    for (const suppress of ["mobile", "saving", "deleting"]) {
      state.$vuetify.display.lgAndUp = suppress !== "mobile";
      state.busy = suppress === "saving";
      state.dialogDeleteProduct = suppress === "deleting";
      await Vue.nextTick();
      previewLauncher.props.onMouseenter();
      previewLauncher.props.onFocus();
      await Vue.nextTick();
      assert.equal(hoverPreview(), undefined, `${suppress} suppresses the desktop peek`);
    }
    state.busy = false;
    state.dialogDeleteProduct = false;
    state.$vuetify.display.lgAndUp = false;
    await Vue.nextTick();
    previewLauncher.props.onClick();
    await Vue.nextTick();
    assert.equal(state.show_preview, true, "Smaller screens retain the click dialog");
    assert.equal(hoverPreview(), undefined);
    state.show_preview = false;
    state.$vuetify.display.lgAndUp = true;
    await Vue.nextTick();
    const general = state.active_editor;
    assert.equal(general.$options.name, "BProductEditInfo");
    assert.equal(general.$attrs["add-ons-in-inventory"], true);
    general.$emit("open-add-ons");
    await Vue.nextTick();
    await Vue.nextTick();
    assert.equal(state.active_editor.$options.name, "BProductInventoryManagement");
    assert.equal(state.active_editor.$attrs["add-ons-enabled"], true);
    assert.equal(state.active_editor.activeSection, "addons");
    await navigate("spec");
    const specifications = state.active_editor;
    const input = descendants(host).find((element) => element.props["data-editor"] === "BProductEditSpec").children[0];
    input.props.onInput({ target: { value: "Unsaved fabric details" } });
    await Vue.nextTick();
    await navigate("general");
    assert.equal(state.active_editor, general);
    await navigate("spec");
    assert.equal(state.active_editor, specifications);
    assert.equal(specifications.draft, "Unsaved fabric details");
    assert.equal(state.stepEditors[2], general);
    assert.equal(state.stepEditors[4], specifications);

    const primary = descendants(host).filter((element) => classHas(element, "sd-modern-button--primary"));
    assert.equal(primary.length, 1);
    assert.equal(descendants(host).some((element) => classHas(element, "native-editor-save")), false);
    await primary[0].props.onClick();
    await Vue.nextTick();
    assert.equal(specifications.saveCalls, 1);
    assert.equal(general.saveCalls, 0);

    for (const [section, editor] of [["inputs", "BProductEditInputs"], ["price", "BProductEditPrice"], ["extra", "BProductEditExtra"]]) {
      await navigate(section);
      assert.deepEqual(visibleEditors(), [editor], `${section} must not show the retained Specification form`);
      assert.equal(state.active_editor.$options.name, editor);
      assert.equal(state.stepEditors[4], specifications);
      assert.equal(specifications.draft, "Unsaved fabric details");
    }
    const shipping = state.active_editor;
    assert.equal(shipping.modern, true);
    assert.equal(shipping.active, true);
    assert.equal(shipping.parentBusy, false);
    shipping.draft = "Unsubmitted package dimensions";
    state.busy = true;
    await Vue.nextTick();
    assert.equal(shipping.parentBusy, true, "The native fields freeze during the parent request");
    state.busy = false;
    await Vue.nextTick();
    await navigate("spec");
    assert.deepEqual(visibleEditors(), ["BProductEditSpec"]);
    assert.equal(state.active_editor, specifications);
    assert.equal(shipping.active, false);
    assert.equal(shipping.externalActionButtons, true);
    assert.equal(shipping.draft, "Unsubmitted package dimensions");
    shipping.$emit("next");
    assert.equal(state.step, 4, "A late event from the hidden Shipping editor cannot advance the current tab");
    await navigate("blog");
    const description = state.active_editor;
    assert.equal(description.$options.name, "ArticleViewer");
    assert.equal(description.workspace, true);
    assert.equal(description.active, true);
    description.draft = "Unsubmitted product story";
    await navigate("price");
    assert.equal(description.active, false);
    assert.equal(descendants(host).some((element) => classHas(element, "b-product-add-full__description-actions")), false, "Inactive Description has no mounted footer or Save shortcut");
    await navigate("blog");
    assert.equal(state.active_editor, description);
    assert.equal(description.draft, "Unsubmitted product story");
    assert.equal(descendants(host).filter((element) => classHas(element, "sd-modern-button--primary") && visible(element)).length, 1);
    assert.equal(descendants(host).some((element) => classHas(element, "native-editor-save") && visible(element)), false);
    state.goTo(11);
    await Vue.nextTick();
    await Vue.nextTick();
    const inventory = state.active_editor;
    assert.equal(inventory.$options.name, "BProductInventoryManagement");
    assert.equal(inventory.modern, true);
    assert.equal(inventory.productWorkspace, true);
    inventory.draft = "Unsubmitted local inventory options";
    assert.deepEqual(visibleEditors(), ["BProductInventoryManagement"]);
    assert.equal(descendants(host).filter((element) => classHas(element, "sd-modern-button--primary") && visible(element)).length, 1, "Inventory has one parent Finish action");
    await navigate("price");
    state.goTo(11);
    await Vue.nextTick();
    await Vue.nextTick();
    assert.equal(state.active_editor, inventory);
    assert.equal(inventory.draft, "Unsubmitted local inventory options");
    state.goTo(13);
    await Vue.nextTick();
    await Vue.nextTick();
    const metadata = state.active_editor;
    assert.equal(metadata.$options.name, "BResourceMetadata");
    assert.equal(metadata.resource, product);
    assert.equal(metadata.shop.id, 42);
    assert.equal(metadata.resourceType, "products");
    assert.equal(metadata.resourceLabel, "global.commons.product", "The generic metadata component receives the localized current resource type");
    const resourceIcon = metadata.$slots["resource-icon"]();
    assert.equal(resourceIcon.length, 1);
    assert.equal(resourceIcon[0].props.name, "PackageOpen");
    assert.equal(resourceIcon[0].props.size, 18);
    assert.equal(metadata.active, true);
    assert.equal(metadata.readOnly, false);
    productWriteAccess.value = false;
    await Vue.nextTick();
    assert.equal(metadata.readOnly, true, "Revoked product write access reaches the shared editor");
    productWriteAccess.value = true;
    await Vue.nextTick();
    assert.deepEqual(visibleEditors(), ["BResourceMetadata"]);
    assert.equal(descendants(host).some((element) => classHas(element, "b-product-add-full__footer")), false, "Metadata owns saving outside the product workflow footer");
    metadata.draft = "Unsubmitted fulfillment metadata";
    metadata.$emit("saved", { field: "public_attributes", value: { badge: "Custom" } });
    assert.deepEqual(product.public_attributes, { badge: "Custom" });
    assert.equal(general.draft, "");
    state.show_preview = true;
    await Vue.nextTick();
    assert.equal(metadata.parentBusy, true);
    state.show_preview = false;
    metadata.busy = true;
    state.goTo(7);
    assert.equal(state.step, 13);
    metadata.busy = false;
    await navigate("price");
    assert.equal(metadata.active, false);
    assert.equal(metadata.draft, "Unsubmitted fulfillment metadata");
    state.goTo(13);
    await Vue.nextTick();
    await Vue.nextTick();
    assert.equal(state.active_editor, metadata);
    const deleteTab = descendants(sidebar).find((element) => classHas(element, "b-product-add-full__delete-tab"));
    assert.ok(deleteTab, "Delete has an independent local navigation entry");
    const navigation = descendants(sidebar).find((element) => classHas(element, "b-product-add-full__nav"));
    const navigationItems = navigation.children.filter((element) => element.tag === "button" || element.tag === "hr");
    const metadataIndex = navigationItems.findIndex((element) => element.tag === "button" && element.children.some((child) => child.tag === "span" && text(child) === "resource_metadata.title"));
    assert.ok(metadataIndex > 1);
    assert.equal(navigationItems[metadataIndex - 2], deleteTab, "Metadata follows Delete in the rail");
    assert.equal(navigationItems[metadataIndex - 1].tag, "hr");
    assert.equal(classHas(navigationItems[metadataIndex - 1], "b-product-add-full__metadata-divider"), true, "A neutral horizontal separator immediately precedes Metadata");
    const mobileSelect = descendants(sidebar).find((element) => element.tag === "select");
    const mobileOptions = descendants(mobileSelect).filter((element) => element.tag === "option");
    assert.deepEqual(mobileOptions.slice(-2).map((element) => element.props.value), [12, 13], "Mobile retains Delete then Metadata order");
    const deleteOption = mobileOptions.find((element) => element.props.value === 12);
    assert.ok(deleteOption, "The compact mobile navigation includes Delete");
    mobileSelect.props.onChange({ target: { value: "12" } });
    await Vue.nextTick();
    await Vue.nextTick();
    assert.equal(state.step, 12);
    assert.equal(state.active_editor, null);
    assert.deepEqual(visibleEditors(), [], "The Delete tab hides every routine editor without destroying drafts");
    assert.equal(descendants(host).some((element) => classHas(element, "b-product-add-full__footer")), false);
    assert.equal(descendants(host).some((element) => classHas(element, "sd-modern-button--primary") && visible(element)), false);
    const deletion = descendants(main).find((element) => classHas(element, "b-product-add-full__delete"));
    assert.ok(deletion);
    assert.ok(text(deletion).includes("add_product.delete_product.modern.restore"), "Recovery guidance stays visible in the inline card");
    const consent = descendants(deletion).find((element) => element.props.type === "checkbox");
    const deleteAction = descendants(deletion).find((element) => element.tag === "button" && text(element).trim() === "add_product.delete");
    assert.ok(consent);
    assert.equal(deleteAction.props.disabled, true);
    consent.props.onChange({ target: { checked: true } });
    await Vue.nextTick();
    assert.equal(deleteAction.props.disabled, false);
    state.busy_delete = true;
    await Vue.nextTick();
    assert.equal(consent.props.disabled, true);
    assert.equal(deleteAction.props.disabled, true);
    assert.equal(mobileSelect.props.disabled, true);
    state.busy_delete = false;
    await Vue.nextTick();
    await navigate("general");
    assert.equal(state.deleteConfirmed, false);
    assert.equal(state.active_editor, general);
    assert.equal(inventory.draft, "Unsubmitted local inventory options");
    assert.equal(description.draft, "Unsubmitted product story");
    assert.equal(specifications.draft, "Unsaved fabric details");
    assert.equal(warnings.some((message) => message.includes("Runtime directive used on component with non-element root")), false);
    assert.deepEqual(failures, []);
  } finally {
    app.unmount();
  }

  const arMounts = [];
  const arBoundary = Vue.defineComponent({
    props: { product: Object, shop: Object, modern: Boolean },
    data: () => ({ workspaceBusy: false }),
    mounted() { arMounts.push(this); },
    render() { return Vue.h("section", { "data-ar-workspace": true }); },
  });
  const editApp = renderer.createApp({
    ...component, components: { ...stubs, BProductArTable: arBoundary }, render: rendered.render,
    methods: { ...component.methods, getRenderedOnGoogle() {} },
  }, { modernGeneral: true, shop: { id: 42, model: "NORMAL", language: "en" } });
  for (const name of ["VBtn", "VIcon", "VTooltip", "VDialog", "VExpandTransition", "VCard", "VCardTitle", "VCardText", "VCardActions", "VSpacer", "VRow", "VChip", "VListSubheader", "VAvatar"])
    editApp.component(name, slotStub(name === "VBtn" ? "button" : "div"));
  editApp.component("VForm", stubs.VForm);
  editApp.directive("ctrl", {});
  Object.assign(editApp.config.globalProperties, app.config.globalProperties, {
    $route: Vue.reactive({ params: { shop_id: "42", product_id: "31" }, matched: [], hash: "#ar", query: {} }),
  });
  editApp.provide("$shop", { id: 42, currencies: ["USD"] });
  const arProduct = Vue.reactive({ id: 31, type: "PHYSICAL", product_variants: [{ id: 1, ar: { ios: "ios-reference" } }] });
  editApp.provide("$product", arProduct);
  const editFailures = [];
  editApp.config.errorHandler = (error) => editFailures.push(error);
  editApp.config.warnHandler = (message) => { if (message.includes("not defined on instance")) editFailures.push(message); };
  const editHost = node("root");
  const editState = editApp.mount(editHost);
  try {
    await Vue.nextTick();
    const arTab = descendants(editHost).find((element) => element.tag === "button" && element.children.some((child) => text(child) === "product_ar.tab_title"));
    assert.ok(arTab, "Saved Shop Edit renders the AR navigation entry");
    assert.equal(arTab.children.find((child) => child.tag === "img").props.src, "fixture-3d.svg");
    assert.equal(arTab.children.find((child) => child.tag === "img").props.width, "16");
    assert.ok(descendants(arTab).some((element) => classHas(element, "b-product-add-full__ar-presence")), "Variant-only files light the presence dot");
    assert.equal(arMounts.length, 1);
    assert.equal(arMounts[0].product, arProduct);
    assert.equal(arMounts[0].shop.id, 42);
    assert.equal(arMounts[0].modern, true);
    assert.equal(descendants(editHost).some((element) => classHas(element, "sd-modern-button--primary")), false, "Immediate-saving AR has no shared Save action or shortcut");
    await editState.submitStep();
    arMounts[0].workspaceBusy = true;
    await Vue.nextTick();
    editState.goTo(2);
    assert.equal(editState.step, 16, "The mounted AR workspace blocks navigation during its actual activity");
    arMounts[0].workspaceBusy = false;
    await Vue.nextTick();
    editState.goTo(2);
    await Vue.nextTick();
    await Vue.nextTick();
    assert.equal(descendants(editHost).some((element) => element.props["data-ar-workspace"]), false, "Leaving AR unmounts its immediate-saving child");
    assert.deepEqual(editFailures, []);
  } finally {
    editApp.unmount();
  }
});
