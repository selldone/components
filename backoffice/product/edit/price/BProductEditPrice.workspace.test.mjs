import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import * as Vue from "vue";
import ts from "typescript";

const compile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
const plain = (value) => JSON.parse(JSON.stringify(value));
class PricingRows extends Array {
  sortByKey(key) {
    return this.slice().sort((a, b) => a[key] - b[key]);
  }
  maxByKey(key) {
    return this.slice().sort((a, b) => b[key] - a[key])[0];
  }
}
const files = {
  price: "./BProductEditPrice.vue",
  input: "../../../../ui/price/input/UPriceInput.vue",
  add: "../../extra-pricings/add/BProductExtraPricingAdd.vue",
  list: "../../extra-pricings/BProductExtraPricingList.vue",
  row: "../../extra-pricings/row/BProductExtraPricingRow.vue",
  chart: "../../../extra-pricing/ExtraPricingLevels.vue",
  full: "../../add/full/BProductAddFull.vue",
};
const sfc = (name) =>
  parse(readFileSync(new URL(files[name], import.meta.url), "utf8")).descriptor;

function fixture(name = "price", { product = {}, ...overrides } = {}) {
  const requests = [],
    events = [],
    notices = [],
    confirmations = [];
  const timers = new Map();
  const timeouts = new Map();
  let timerId = 0;
  const modules = {};
  const endpoint = (scope) =>
    new Proxy(
      {},
      {
        get:
          (_, action) =>
          (...ids) =>
            `/isolated/${scope}/${String(action)}/${ids.join("/")}`,
      },
    );
  const request = (method) => (url, payload) =>
    new Promise((resolve, reject) =>
      requests.push({
        method,
        url,
        payload,
        reject,
        resolve: (data) => resolve({ data }),
      }),
    );
  const context = vm.createContext({
    exports: {},
    console,
    setInterval(callback) { timers.set(++timerId, callback); return timerId; },
    clearInterval(id) { timers.delete(id); },
    setTimeout(callback, delay) {
      const id = ++timerId;
      timeouts.set(id, { delay, fire() { timeouts.delete(id); callback(); } });
      return id;
    },
    clearTimeout(id) { timeouts.delete(id); },
    axios: Object.fromEntries(
      ["post", "put", "delete"].map((method) => [method, request(method)]),
    ),
    window: { API: endpoint("shop"), VAPI: endpoint("vendor") },
    require(path) {
      if (path === "vue") return Vue;
      if (/\.(svg|png)$/.test(path)) return path;
      if (path.includes("CurrencyMixin")) return { default: {} };
      if (path.includes("/Currency")) return modules.currency;
      if (path.includes("PricingTypes")) return modules.pricing;
      if (path.includes("ProductType")) return modules.type;
      if (path.includes("Calendar")) return modules.calendar;
      if (path.includes("DateConverter")) return modules.date;
      if (path === "@selldone/core-js")
        return {
          ...modules.date,
          Article: { Types: { Product: { code: "Product" } } },
        };
      if (path.includes("BusinessModel"))
        return { BusinessModel: { MARKETPLACE: { code: "MARKETPLACE" } } };
      if (path.includes("ShopOptionsHelper"))
        return {
          ShopOptionsHelper: {
            GetActiveTypes: () => Object.keys(modules.type.ProductType),
          },
        };
      if (path.includes("Slugify"))
        return { Slugify: { apply: (value) => value } };
      if (path.includes("PriceHelper")) return modules.price;
      if (path.includes("NumberHelper")) return modules.number;
      if (path.includes("StorefrontDebugEvents"))
        return { StorefrontDebugEvents: { LogWarning() {} } };
      if (path === "../../models") return { Basket: {} };
      if (path.includes("ColorGenerator"))
        return { standardDesignColor: ["blue", "green"] };
      if (path.includes("NotificationService"))
        return {
          default: {
            ...Object.fromEntries(
              ["showErrorAlert", "showSuccessAlert", "showLaravelError"].map(
                (method) => [
                  method,
                  (...args) => notices.push({ method, args }),
                ],
              ),
            ),
            openDangerAlert: (...args) => confirmations.push(args.at(-1)),
          },
        };
      return { default: {} };
    },
  });
  function evaluate(source) {
    const exports = {};
    context.exports = exports;
    vm.runInContext(`{${compile(source)}\n}`, context);
    return exports;
  }
  for (const [key, path] of Object.entries({
    currency: "enums/payment/Currency.ts",
    pricing: "enums/product/PricingTypes.ts",
    type: "enums/product/ProductType.ts",
    calendar: "enums/language/Calendar.ts",
    date: "helper/date/DateConverter.ts",
    price: "helper/price/PriceHelper.ts",
    number: "helper/number/NumberHelper.ts",
  })) {
    modules[key] = evaluate(
      readFileSync(
        new URL("../../../../../core-js/" + path, import.meta.url),
        "utf8",
      ),
    );
  }
  const descriptor = sfc(name),
    component = evaluate(descriptor.script.content).default;
  const tiers = [
    {
      id: 8,
      min: 10,
      price: 30,
      commission: 0,
      discount: 2,
      variant_id: null,
      vendor_id: null,
    },
  ];
  const parent = {
    id: 31,
    shop_id: 42,
    type: "PHYSICAL",
    pricing: "FIX",
    price: 50.6,
    commission: 0,
    discount: 5,
    currency: "USD",
    dis_start: null,
    dis_end: null,
    price_label: null,
    created_at: "2026-01-01",
    extra_pricings: tiers,
    ...product,
  };
  parent.extra_pricings = PricingRows.from(parent.extra_pricings);
  const defaults = Object.fromEntries(
    Object.entries(component.props || {})
      .filter(([, value]) => value?.default !== undefined)
      .map(([key, value]) => [
        key,
        typeof value.default === "function" ? value.default() : value.default,
      ]),
  );
  const Currency = modules.currency.Currency,
    PriceHelper = modules.price.PriceHelper;
  const state = {
    ...defaults,
    ...component.data?.call({ ...defaults, ...overrides }),
    modern: true,
    workspace: true,
    shop: { id: 42, currencies: ["USD", "EUR", "IRR", "KWD"] },
    product: parent,
    extraPricing: tiers[0],
    allExtraPricings: tiers,
    modelValue: true,
    $refs: {},
    $route: { params: {}, matched: [] },
    $vuetify: {
      locale: { isRtl: false },
      display: { width: 1024, smAndUp: true, xs: false },
    },
    $emit: (...args) => events.push(args),
    $nextTick: (callback) => Promise.resolve().then(() => callback?.()),
    $t: (key, params = {}) =>
      key + (Object.keys(params).length ? ":" + JSON.stringify(params) : ""),
    GetCurrency: (value) =>
      Currency[typeof value === "string" ? value : value?.code],
    GetUserSelectedCurrency: () => Currency.USD,
    getCurrencyName: (code) => code,
    priceProductByCurrency:
      PriceHelper.priceProductByCurrency.bind(PriceHelper),
    discountProductPercent:
      PriceHelper.discountProductPercent.bind(PriceHelper),
    AddOrUpdateItemByID(items, item) {
      const index = items.findIndex((x) => x.id === item.id);
      if (index < 0) items.push(item);
      else Object.assign(items[index], item);
    },
    DeleteItemByID(items, id) {
      const index = items.findIndex((x) => x.id === id);
      if (index >= 0) items.splice(index, 1);
    },
    ...overrides,
  };
  for (const [key, method] of Object.entries(component.methods || {}))
    state[key] = method.bind(state);
  for (const [key, getter] of Object.entries(component.computed || {}))
    Object.defineProperty(state, key, {
      configurable: true,
      get: (typeof getter === "function" ? getter : getter.get).bind(state),
    });
  if (name !== "full") component.created?.call(state);
  return {
    state,
    component,
    descriptor,
    requests,
    events,
    notices,
    confirmations,
    evaluate,
    context,
    modules,
    timers,
    timeouts,
  };
}

function renderedNodes(descriptor, state) {
  const compiled = compileTemplate({
    source: descriptor.template.content,
    filename: "workspace-price.vue",
    id: "workspace-price-test",
  });
  assert.deepEqual(compiled.errors, []);
  const exports = {};
  vm.runInNewContext(compile(compiled.code), {
    exports,
    require: () => ({
      ...Vue,
      resolveComponent: (name) => ({ name }),
      resolveDirective: () => ({}),
      resolveDynamicComponent: (name) => name,
      renderSlot: (slots, name, props) => slots?.[name]?.(props),
      withDirectives: (node) => node,
    }),
  });
  const nodes = [];
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    nodes.push({ ...node, type: node.type?.name || node.type });
    visit(node.children);
    if (node.children?.default) visit(node.children.default({}));
  }
  visit(exports.render(state, []));
  return nodes;
}

const edit = (state, key, value) => {
  state[key] = value;
  state.setValue(key, key === "currency" ? value.code : value);
};

test("workspace modern is opt-in, zero is valid and Inventory instance mode retains its native branch", () => {
  const ordinary = fixture("price", { product: { price: 0, discount: 0 } });
  assert.equal(ordinary.component.props.modern.default, false);
  assert.equal(ordinary.state.workspaceMode, true);
  assert.equal(ordinary.state.calculatePrice, 0);
  assert.equal(ordinary.state.hasUnsavedChanges, false);
  assert.equal(ordinary.state.prepareSave(), true);
  assert.equal(ordinary.requests.length, 0);
  assert.equal(ordinary.events.length, 0);
  for (const values of [
    { modern: false },
    {
      instanceMode: true,
      customObject: { ...ordinary.state.product, variant_id: null },
    },
  ]) {
    const f = fixture("price", values);
    assert.equal(f.state.workspaceMode, false);
    assert.equal(f.state.savedSnapshot, "");
    assert.equal(
      renderedNodes(f.descriptor, f.state).some((node) =>
        node.props?.class?.includes?.("b-product-edit-price__workspace-footer"),
      ),
      false,
    );
  }
});

test("actual native PriceHelper preserves fixed discount, currency precision and schedule-free main receipt", () => {
  const { state, modules } = fixture();
  edit(state, "price", 100);
  edit(state, "commission", 20);
  edit(state, "discount", 30);
  assert.equal(state.calculatePrice, 90);
  assert.equal(state.discount_percent, 25);
  edit(state, "price", 200);
  assert.equal(state.discount, 30);
  assert.equal(state.calculatePrice, 190);
  edit(state, "price", 1000);
  edit(state, "commission", 0);
  edit(state, "discount", 5);
  assert.equal(state.discount_percent, 0.5);
  state.dis_start = "2000-01-01";
  state.dis_end = "2000-01-02";
  assert.equal(state.calculatePrice, 995);
  assert.equal(state.formatWorkspaceAmount(50.6, "USD"), "50.60 USD");
  assert.equal(state.formatWorkspaceAmount(50.6, "IRR"), "51 IRR");
  assert.equal(state.formatWorkspaceAmount(1.234, "KWD"), "1.234 KWD");
  edit(state, "currency", modules.currency.Currency.EUR);
  assert.equal(state.price, 1000);
  assert.equal(state.product.price, 1000);
  assert.equal(state.product.currency, "EUR");
  assert.equal(state.savedPriceCurrency, "USD");
  assert.equal(state.workspaceTierProduct.currency, "USD");
});

test("the current unit price follows inclusive discount dates and native currency precision", () => {
  const start = "2026-11-01T10:00:00Z";
  const end = "2026-11-03T10:00:00Z";
  const f = fixture("price", {
    product: { currency: "KWD", price: 10.123, commission: 0.005, discount: 2.345, dis_start: start, dis_end: end },
  });
  const { state } = f;
  for (const [time, status, expected] of [
    [Date.parse(start) - 1, "scheduled", 10.128],
    [Date.parse(start), "active", 7.783],
    [Date.parse(end), "active", 7.783],
    [Date.parse(end) + 1, "ended", 10.128],
  ]) {
    state.summaryNow = time;
    assert.equal(state.discountPeriodStatus, status);
    assert.equal(state.showCurrentUnitPrice, true);
    assert.equal(state.currentUnitPrice, expected);
    assert.equal(state.calculatePrice, 7.783, "configured after-discount price stays visible in every state");
  }
  assert.equal(state.formatWorkspaceAmount(state.currentUnitPrice), "10.128 KWD");
  state.$vuetify.locale.isRtl = true;
  assert.equal(state.formatWorkspaceAmount(state.currentUnitPrice), "۱۰٫۱۲۸ KWD");
  assert.equal(state.currentUnitPrice, 10.128);

  state.dis_start = start;
  state.dis_end = null;
  assert.equal(state.currentUnitPrice, 7.783);
  state.dis_start = null;
  state.dis_end = end;
  assert.equal(state.currentUnitPrice, 10.128);
  state.dis_end = null;
  assert.equal(state.discountPeriodStatus, "unset");
  assert.equal(state.currentUnitPrice, 7.783);
  state.has_discount_period = false;
  assert.equal(state.currentUnitPrice, 7.783);
  state.discount = 0;
  assert.equal(state.currentUnitPrice, 10.128);
  assert.deepEqual(f.requests, []);
});

test("an invalid or non-unit draft never presents a current unit price", () => {
  const f = fixture("price", { product: { price: 20, commission: 2, discount: 5 } });
  const { state } = f;
  for (const [key, values] of [["price", ["", -1, "not a price"]], ["commission", [-1, Infinity]], ["discount", [-1, 23]]]) {
    const original = state[key];
    for (const value of values) {
      state[key] = value;
      assert.equal(state.showCurrentUnitPrice, false);
      assert.equal(state.currentUnitPrice, null);
    }
    state[key] = original;
  }
  state.has_discount_period = true;
  state.dis_start = "malformed";
  assert.equal(state.currentUnitPrice, null);
  state.dis_start = "2026-11-03";
  state.dis_end = "2026-11-01";
  assert.equal(state.invalidWorkspaceDates, true);
  assert.equal(state.currentUnitPrice, null);
  state.has_discount_period = false;
  state.pricing = "AGREEMENT";
  assert.equal(state.currentUnitPrice, null);
  state.pricing = "FIX";
  state.isMarketplace = true;
  assert.equal(state.currentUnitPrice, null);
  state.isMarketplace = false;
  state.product.type = "SUBSCRIPTION";
  assert.equal(state.currentUnitPrice, null);

  const variant = fixture("price", {
    customObject: { currency: "USD", price: "25", commission: "0", discount: "5" },
  }).state;
  assert.equal(variant.showCurrentUnitPrice, true);
  assert.equal(variant.currentUnitPrice, 20, "custom variant draft prices have fixed-unit meaning without a product pricing method");
  assert.equal(variant.discount_percent, 20);
});

test("variant uses the shared product workspace controls with a local draft, fixed currency and scoped tiers", () => {
  const draft = { price: 13.14, currency: "USD", commission: 0, discount: 5, pricing: true };
  const f = fixture("price", {
    customObject: draft,
    variant: { id: 2 },
    product: { extra_pricings: [
      { id: 8, min: 10, price: 30, variant_id: null, vendor_id: null },
      { id: 9, min: 20, price: 11, variant_id: 2, vendor_id: null },
      { id: 10, min: 30, price: 12, variant_id: 3, vendor_id: null },
    ] },
  });
  assert.equal(f.state.variantFormMode, true);
  edit(f.state, "price", 17);
  assert.equal(draft.price, 17);
  assert.equal(f.state.product.price, 50.6);
  edit(f.state, "currency", f.modules.currency.Currency.EUR);
  assert.equal(f.state.currency.code, "USD");
  assert.equal(draft.currency, "USD");
  assert.deepEqual(Array.from(f.state.extra_pricings_to_show, item => item.id), [9]);
  const nodes = renderedNodes(f.descriptor, f.state);
  for (const className of ["b-product-edit-price__workspace-heading", "b-product-edit-price__workspace-card", "b-product-edit-price__workspace-receipt"])
    assert.ok(nodes.some(node => node.props?.class?.includes?.(className)), `The shared ${className} stays available for the variant`);
  const money = nodes.filter(node => node.type === "u-price-input");
  assert.equal(money.length, 3, "Base price, monetary discount and commission use the same native inputs");
  assert.ok(money.every(node => node.props.currency === f.state.currencyObject));
  assert.equal(nodes.filter(node => node.type === "details" && node.props?.class?.includes?.("b-product-edit-price__workspace-disclosure")).length, 3, "Discount/schedule, price details and quantity pricing retain their native disclosures");
  assert.equal(nodes.some(node => node.type === "u-currency-input"), false);
  assert.equal(nodes.some(node => node.props?.class?.includes?.("b-product-edit-price__workspace-footer")), false);
  f.state.$refs.workspaceStartDate = { dialog: true };
  assert.equal(f.state.prepareSave(), false, "The parent's existing priceEditor ref can still block unconfirmed date input");
  f.state.$refs.workspaceStartDate.dialog = false;
  assert.equal(f.state.prepareSave(), true);
  f.state.showAddExtraPrice();
  assert.equal(f.state.show_add_extra_price, true);
  assert.equal(f.state.selected_extra_price.price, 17);
  assert.equal(f.requests.length, 0);
});

test("remounting a variant price workspace retains its amount, schedule and label draft without editing the parent product", () => {
  const draft = { price: 0, currency: "USD", commission: 2, discount: 0, dis_start: "2026-11-01", dis_end: "2026-11-30", price_label: "Per item" };
  const f = fixture("price", { customObject: draft, variant: { id: 2 } });
  const productBefore = plain(f.state.product);
  edit(f.state, "price", 17);
  edit(f.state, "discount", 0);
  edit(f.state, "commission", 0);
  edit(f.state, "price_label", "Per parcel");
  f.component.beforeUnmount.call(f.state);
  const reopened = fixture("price", { customObject: draft, variant: { id: 2 }, product: f.state.product });
  for (const key of ["price", "commission", "discount", "dis_start", "dis_end", "price_label"])
    assert.equal(reopened.state[key], draft[key]);
  assert.equal(reopened.state.has_discount_period, true);
  assert.equal(reopened.state.currency.code, "USD");
  assert.deepEqual(plain(f.state.product), productBefore);
  assert.equal(f.requests.length + reopened.requests.length, 0);
});

test("Focused unsaved variant cannot display or edit product-level quantity tiers", () => {
  const f = fixture("price", {
    customObject: { price: 10, currency: "USD", commission: 0, discount: 0 },
  });
  assert.equal(f.state.variantFormMode, true);
  assert.equal(f.state.product.extra_pricings.length, 1);
  assert.equal(f.state.extra_pricings_to_show.length, 0);
  f.state.showAddExtraPrice();
  f.state.showEditExtraPricing(f.state.product.extra_pricings[0]);
  assert.equal(f.state.show_add_extra_price, false);
  assert.equal(f.state.selected_extra_price, null);
  const nodes = renderedNodes(f.descriptor, f.state);
  assert.equal(nodes.some(node => node.type === "extra-pricing-levels"), false);
  assert.equal(nodes.some(node => node.props?.onClick === f.state.showAddExtraPrice), false);
  assert.equal(f.requests.length, 0);
});

test("workspace money fields delegate localized parsing and precision to the real UPriceInput", () => {
  const f = fixture(),
    controls = renderedNodes(f.descriptor, f.state).filter(
      (node) => node.type === "u-price-input",
    );
  assert.equal(controls.length, 3);
  assert.ok(
    controls.every((node) => node.props.currency === f.state.currencyObject),
  );
  assert.ok(controls.every((node) => node.props.variant === "outlined"));
  assert.ok(controls.every((node) => Object.hasOwn(node.props, "update-on-input")));
  const native = fixture("input", { modelValue: 0, currency: "USD" });
  native.state.model = "۱,۲۳۴.۵۶۷";
  native.state.updateNumberValue();
  assert.equal(native.state.numberValue, 1234.57);
  native.state.model = "١٢.٣٤";
  native.state.updateNumberValue();
  assert.equal(native.state.numberValue, 12.34);
  native.state.currency = "IRR";
  native.state.updateNumberValue();
  assert.equal(native.state.numberValue, 12);
  native.state.model = "-3";
  native.state.updateNumberValue();
  assert.equal(native.state.numberValue, 0);

  for (const updateOnInput of [true, false]) {
    const native = fixture("input", { modelValue: 0, currency: "USD", updateOnInput });
    const field = renderedNodes(native.descriptor, native.state).find((node) => node.type === "v-text-field");
    const nativeInput = [].concat(field.props["onUpdate:modelValue"]);
    for (const onInput of nativeInput) onInput("۱۵.۷۵");
    assert.equal(native.state.model, "۱۵.۷۵");
    assert.equal(native.state.numberValue, updateOnInput ? 15.75 : 0);
    field.props.onKeyup();
    assert.equal(native.state.numberValue, 15.75);
  }
});

test("tuple dirty/discard restores only main settings and leaves independently updated tiers untouched", () => {
  const { state, descriptor, requests } = fixture(),
    baseline = plain(state.product);
  edit(state, "price", 77);
  edit(state, "price_label", "Per bottle");
  edit(state, "pricing", "AGREEMENT");
  state.product.extra_pricings[0].price = 19;
  state.product.extra_pricings.push({ id: 9, min: 100, price: 10 });
  assert.equal(state.hasUnsavedChanges, true);
  state.discardChanges();
  for (const key of [
    "price",
    "currency",
    "commission",
    "discount",
    "dis_start",
    "dis_end",
    "price_label",
    "pricing",
  ])
    assert.equal(state.product[key], baseline[key]);
  assert.equal(state.product.extra_pricings[0].price, 19);
  assert.equal(state.product.extra_pricings.length, 2);
  assert.equal(state.hasUnsavedChanges, false);
  assert.equal(requests.length, 0);
  state.product.price = 81.4;
  state.markSaved();
  edit(state, "price", 90);
  state.discardChanges();
  assert.equal(state.price, 81.4);
  for (const invalid of ["negative", "dates"]) {
    if (invalid === "negative") edit(state, "discount", 100);
    else {
      state.has_discount_period = true;
      edit(state, "dis_start", "2030-01-02");
      edit(state, "dis_end", "2030-01-01");
    }
    assert.equal(state.saveBlocked, true);
    const discardButton = renderedNodes(descriptor, state).find(
      (node) =>
        node.type === "v-btn" && node.props?.onClick === state.discardChanges,
    );
    assert.equal(discardButton.props.disabled, false);
    discardButton.props.onClick();
    assert.equal(state.price, 81.4);
    assert.equal(state.saveBlocked, false);
    assert.equal(state.hasUnsavedChanges, false);
    assert.equal(requests.length, 0);
  }
});

test("schedule clears both dates, accepts equal dates, and main negative blocks all submit paths", () => {
  const { state, component, events, requests } = fixture();
  state.has_discount_period = true;
  assert.equal(
    state.hasUnsavedChanges,
    false,
    "the open schedule alone is presentation; only dates persist",
  );
  edit(state, "dis_start", "2030-01-02T12:00:00Z");
  edit(state, "dis_end", "2030-01-02T12:00:00Z");
  assert.equal(state.prepareSave(), true);
  edit(state, "dis_end", "2030-01-01T12:00:00Z");
  assert.equal(state.prepareSave(), false);
  component.watch.has_discount_period.call(state, false);
  state.has_discount_period = false;
  assert.equal(state.dis_start, null);
  assert.equal(state.dis_end, null);
  assert.equal(state.product.dis_start, null);
  assert.equal(state.product.dis_end, null);
  edit(state, "discount", 100);
  state.submit();
  assert.equal(events.length, 0);
  assert.equal(requests.length, 0);
  edit(state, "discount", 5);
  state.submit();
  assert.deepEqual(events, [["next"]]);
  assert.equal(requests.length, 0);
});

test("busy, hidden and modal states guard main editing, submit and discard", async () => {
  for (const restriction of [
    "busy",
    "tierActivity",
    "tierEditor",
    "show_add_extra_price",
    "active",
  ]) {
    const f = fixture();
    edit(f.state, "price", 70);
    if (restriction === "tierEditor") f.state.$refs.tierEditor = { busy: true };
    else f.state[restriction] = restriction !== "active";
    assert.equal(f.state.prepareSave(), false);
    f.state.submit();
    assert.equal(f.events.length, 0);
    if (["busy", "tierActivity", "tierEditor"].includes(restriction)) {
      edit(f.state, "price", 90);
      f.state.discardChanges();
      assert.equal(f.state.price, 70);
      assert.equal(f.state.product.price, 70);
      const nodes = renderedNodes(f.descriptor, f.state);
      assert.ok(
        nodes
          .filter((node) =>
            [
              "u-price-input",
              "u-currency-input",
              "u-date-input",
              "v-text-field",
            ].includes(node.type),
          )
          .every((node) => node.props.disabled),
      );
    }
  }
  for (const picker of ["workspaceStartDate", "workspaceEndDate"]) {
    const { price, full } = parentFixture();
    price.state.$refs[picker] = { dialog: true };
    assert.equal(price.state.prepareSave(), false);
    price.state.submit();
    assert.equal(price.events.length, 0);
    await full.state.submitStep();
    full.state.nextStep();
    assert.equal(full.requests.length, 0, "the native date dialog owns Ctrl+S");
    price.state.$refs[picker].dialog = false;
    assert.equal(price.state.prepareSave(), true);
    await full.state.submitStep();
    assert.equal(full.requests.length, 1);
    full.requests[0].resolve({ product: { ...price.state.product } });
    await setImmediate();
    assert.equal(full.state.step, 9);
  }
});

test("closed digests describe configured values and saved-currency tiers without pretending an expired discount applies now", () => {
  const { state } = fixture("price", {
    product: {
      dis_start: "2000-01-01T00:00:00Z",
      dis_end: "2000-01-02T00:00:00Z",
      extra_pricings: [
        { id: 1, min: 100, price: 20, commission: 2, discount: 1 },
        { id: 2, min: 10, price: 30, commission: 0, discount: 2 },
        { id: 3, min: 2, price: 1, commission: 0, discount: 0, variant_id: 9 },
        { id: 4, min: 3, price: 2, commission: 0, discount: 0, vendor_id: 8 },
      ],
    },
  });
  assert.equal(state.discountPeriodStatus, "ended");
  assert.match(state.discountDigest, /5\.00 USD.*period_ended/);
  assert.doesNotMatch(state.discountDigest, /10%/);
  assert.match(state.additionalDigest, /no_commission.*no_label/);
  assert.match(state.quantityDigest, /"count":10,"amount":"21\.00 USD"/);
  assert.equal(state.calculatePrice, 45.6);
  edit(state, "commission", 1.2);
  edit(state, "price_label", "Per item");
  assert.match(state.additionalDigest, /1\.20 USD.*Per item/);
  edit(state, "discount", 0);
  assert.match(state.discountDigest, /no_discount/);
  assert.equal(state.dis_end, "2000-01-02T00:00:00Z");
});

test("collapsed discount badge uses the native percentage and leaves fixed monetary pricing unchanged", () => {
  const f = fixture();
  const badge = () => renderedNodes(f.descriptor, f.state).find(node => node.props?.class?.includes?.("b-product-edit-price__discount-badge"));
  assert.equal(badge().children, "10%");
  edit(f.state, "price", 100);
  edit(f.state, "commission", 20);
  edit(f.state, "discount", 30);
  assert.equal(badge().children, "25%", "commission remains part of the native percentage denominator");
  assert.equal(f.state.calculatePrice, 90);
  edit(f.state, "price", 1000);
  edit(f.state, "commission", 0);
  edit(f.state, "discount", 5);
  assert.equal(badge().children, "0.5%");
  f.state.$vuetify.locale.isRtl = true;
  assert.equal(badge().children, "۰٫۵%");
  edit(f.state, "discount", 0.01);
  assert.equal(f.state.discount_percent, 0);
  assert.equal(badge().children, "global.commons.discount", "a tiny configured discount must not claim to be zero percent");
  edit(f.state, "discount", 0);
  assert.equal(badge(), undefined);
  assert.equal(f.state.product.discount, 0);
  assert.equal(f.requests.length, 0);
});

test("collapsed schedule represents bounded, one-sided and invalid dates without invented progress", () => {
  const f = fixture(), { state } = f;
  const now = Date.parse("2026-11-01T12:00:00Z"), day = 86400000;
  state.summaryNow = now;
  state.product.created_at = new Date(now - day).toISOString();
  state.has_discount_period = true;
  state.dis_start = new Date(now + day).toISOString();
  state.dis_end = new Date(now + day * 3).toISOString();
  let schedule = state.summarySchedule;
  assert.equal(schedule.state, "scheduled");
  assert.equal(schedule.percent, 50);
  assert.equal(schedule.target, now + day);
  assert.match(state.scheduleDigestLabel, /schedule_starts_in.*schedule_days/);
  const progress = renderedNodes(f.descriptor, state).find(node => node.type === "v-progress-linear" && node.props?.class?.includes?.("b-product-edit-price__schedule-track"));
  assert.equal(progress.props["model-value"], 50);
  assert.equal(progress.props.height, 4);
  assert.equal(progress.props.striped, "");

  state.dis_start = new Date(now - day).toISOString();
  state.dis_end = new Date(now + day).toISOString();
  assert.equal(state.summarySchedule.state, "active");
  assert.equal(state.summarySchedule.percent, 50);
  assert.match(state.scheduleDigestLabel, /schedule_ends_in/);
  state.dis_start = null;
  assert.equal(state.summarySchedule.percent, 50, "an end-only schedule uses the known creation date");
  state.product.created_at = null;
  assert.equal(state.summarySchedule.percent, null);
  assert.equal(state.summarySchedule.target, now + day, "remaining time is still known without a progress origin");
  state.dis_start = new Date(now - day).toISOString();
  state.dis_end = null;
  assert.equal(state.summarySchedule.state, "active");
  assert.equal(state.summarySchedule.target, null);
  assert.equal(state.summarySchedule.percent, null);
  assert.match(state.scheduleDigestLabel, /period_active/);
  state.dis_start = state.dis_end = null;
  assert.equal(state.summarySchedule.state, "unset");
  for (const [start, end] of [["bad date", null], [null, "bad date"], ["2026-11-02", "2026-11-01"]]) {
    state.dis_start = start; state.dis_end = end;
    assert.equal(state.summarySchedule.state, "invalid");
    assert.equal(state.summarySchedule.percent, null);
    assert.equal(state.summaryClockEnabled, false);
    assert.doesNotMatch(state.scheduleDigestLabel, /NaN|undefined/);
  }
  state.dis_start = state.dis_end = new Date(now).toISOString();
  assert.equal(state.summarySchedule.percent, null, "equal dates are valid but have no measurable duration");
  assert.equal(state.invalidWorkspaceDates, false);
  state.has_discount_period = false;
  assert.equal(state.summarySchedule, null);
  state.has_discount_period = true;
  state.discount = 0;
  assert.equal(state.summarySchedule, null);
  assert.equal(f.requests.length, 0);
});

test("schedule detail uses the actual date utility and supplementary help never edits the pricing tuple", () => {
  const f = fixture("price", { product: { dis_start: "2026-11-01T12:00:00Z", dis_end: "2026-11-02T12:00:00Z" } });
  f.state.summaryNow = Date.parse("2026-11-01T18:00:00Z");
  const before = plain(f.state.product);
  assert.match(f.state.scheduleDateLabel(f.state.dis_start, "schedule_no_start"), /2026/);
  assert.match(f.state.scheduleDateLabel(null, "schedule_no_start"), /schedule_no_start/);
  assert.match(f.state.scheduleDateLabel(null, "schedule_no_end"), /schedule_no_end/);
  assert.match(f.state.scheduleDateLabel("bad date", "schedule_no_start"), /period_invalid/);
  f.context.window.$language = { full_locale: "fa-IR", calendar: { calendar: "persian" } };
  assert.match(f.state.scheduleDateLabel(f.state.dis_start, "schedule_no_start"), /۱۴۰۵/);
  assert.equal(typeof f.state.scheduleTimeZone, "string");
  const help = renderedNodes(f.descriptor, f.state).find(node => node.props?.class?.includes?.("b-product-edit-price__schedule-digest"));
  let stopped = false;
  help.props.onClick({ stopPropagation() { stopped = true; } });
  assert.equal(stopped, true);
  assert.equal(f.state.scheduleHelp, true);
  const onEscape = help.props.onKeydown;
  const event = { key: "Escape", preventDefault() {}, stopPropagation() {} };
  for (const handler of Array.isArray(onEscape) ? onEscape : [onEscape]) handler(event);
  assert.equal(f.state.scheduleHelp, false);
  assert.deepEqual(plain(f.state.product), before);
  assert.equal(f.requests.length, 0);
});

test("schedule clock follows the visible workspace and completes the exact end boundary before stopping", () => {
  const end = Date.parse("2026-11-02T12:00:00Z");
  const f = fixture("price", { product: { dis_start: "2026-11-01T12:00:00Z", dis_end: "2026-11-02T12:00:00Z" } });
  f.context.__testNow = end;
  vm.runInContext("Date.now = () => __testNow", f.context);
  assert.equal(f.state.summaryClockEnabled, false, "a nonmounted editor owns no clock");
  f.component.mounted.call(f.state);
  assert.equal(f.state.discountPeriodStatus, "active");
  assert.equal(f.state.currentUnitPrice, 45.6);
  assert.equal(f.state.summaryClockEnabled, true, "one more tick is needed at an exact end timestamp");
  f.component.watch.summaryClockEnabled.call(f.state, true);
  assert.equal(f.timers.size, 1);
  f.component.watch.summaryClockEnabled.call(f.state, true);
  assert.equal(f.timers.size, 1, "restarting cannot accumulate timers");
  f.context.__testNow = end + 1000;
  [...f.timers.values()][0]();
  assert.equal(f.state.discountPeriodStatus, "ended");
  assert.equal(f.state.currentUnitPrice, 50.6);
  assert.equal(f.state.summarySchedule.percent, 100);
  assert.equal(f.state.summaryClockEnabled, false);
  f.component.watch.summaryClockEnabled.call(f.state, false);
  assert.equal(f.timers.size, 0);
  f.state.summaryNow = end - 1000;
  f.state.active = false;
  assert.equal(f.state.summaryClockEnabled, false);
  f.state.active = true;
  f.state.instanceMode = true;
  assert.equal(f.state.summaryClockEnabled, false);
  f.state.instanceMode = false;
  f.component.watch.summaryClockEnabled.call(f.state, true);
  f.component.beforeUnmount.call(f.state);
  assert.equal(f.timers.size, 0);
  assert.equal(f.state.summaryTimer, null);
  assert.equal(f.requests.length, 0);
});

test("editing discount boundaries refreshes a stopped preview clock immediately", () => {
  const f = fixture(), { state } = f;
  const end = Date.parse("2026-11-02T12:00:00Z");
  state.summaryNow = end - 1;
  f.context.__testNow = end + 1;
  vm.runInContext("Date.now = () => __testNow", f.context);
  state.has_discount_period = true;
  state.dis_end = new Date(end).toISOString();
  assert.equal(state.discountPeriodStatus, "active");
  state[f.component.watch.dis_end]();
  assert.equal(state.summaryNow, end + 1);
  assert.equal(state.discountPeriodStatus, "ended");
  assert.equal(state.currentUnitPrice, 50.6);
  assert.deepEqual(f.requests, []);
});

test("additional price cues appear only for configured commission or a nonblank label", () => {
  const f = fixture(), { state } = f;
  const cue = () => renderedNodes(f.descriptor, state).find(node => node.props?.class?.includes?.("b-product-edit-price__details-mini"));
  assert.equal(cue(), undefined);
  edit(state, "commission", "0");
  edit(state, "price_label", "   ");
  assert.equal(cue(), undefined);
  assert.match(state.additionalDigest, /no_commission.*no_label/);
  assert.equal(state.price_label, "   ", "presentation does not trim the stored label");
  edit(state, "commission", 1.2);
  assert.deepEqual(Array.from(cue().children).filter(node => node.props?.name).map(node => node.props.name), ["Coins"]);
  edit(state, "commission", 0);
  edit(state, "price_label", "Per item");
  assert.deepEqual(Array.from(cue().children).filter(node => node.props?.name).map(node => node.props.name), ["Tag"]);
  edit(state, "commission", 1.2);
  assert.deepEqual(Array.from(cue().children).filter(node => node.props?.name).map(node => node.props.name), ["Coins", "Tag"]);
  assert.equal(f.requests.length, 0);
});

test("quantity miniature follows actual scoped net prices, keeps saved currency and never reorders persisted tiers", () => {
  const f = fixture("price", { product: { extra_pricings: [
    { id: 1, min: 100, price: 20, commission: 2, discount: 1 },
    { id: 2, min: 10, price: 30, commission: 0, discount: 2 },
    { id: 3, min: 2, price: 1, variant_id: 9 },
    { id: 4, min: 3, price: 2, vendor_id: 8 },
  ] } });
  const before = plain(f.state.product.extra_pricings);
  assert.equal(f.state.quantitySummaryPath, "M3 4.00 H55.00 V26.00 H61");
  const mini = renderedNodes(f.descriptor, f.state).find(node => node.props?.class?.includes?.("b-product-edit-price__quantity-mini"));
  assert.ok(mini);
  assert.equal(mini.children.find(node => node.type === "path").props.d, f.state.quantitySummaryPath);
  edit(f.state, "currency", f.modules.currency.Currency.EUR);
  assert.match(f.state.quantityDigest, /21\.00 USD/);
  assert.equal(f.state.quantitySummaryPath, "M3 4.00 H55.00 V26.00 H61");
  assert.deepEqual(plain(f.state.product.extra_pricings), before);
  for (const rows of [[], [{ min: 10, price: 5 }], [{ min: 10, price: 5 }, { min: 10, price: 8 }], [{ min: 10, price: 5 }, { min: 100, price: 5 }], [{ min: "bad", price: 5 }]]) {
    f.state.product.extra_pricings = PricingRows.from(rows);
    const path = f.state.quantitySummaryPath;
    assert.doesNotMatch(path, /NaN|Infinity/);
    assert.equal(!!path, rows.length > 0 && rows[0].min !== "bad");
    if (!path) assert.equal(renderedNodes(f.descriptor, f.state).some(node => node.props?.class?.includes?.("b-product-edit-price__quantity-mini")), false);
  }
  assert.equal(f.requests.length, 0);
});

test("product contexts retain native service methods, subscription plans and marketplace guidance", () => {
  for (const type of [
    "PHYSICAL",
    "VIRTUAL",
    "FILE",
    "SERVICE",
    "SUBSCRIPTION",
  ]) {
    const f = fixture("price", { product: { type } });
    const nodes = renderedNodes(f.descriptor, f.state);
    const actions = nodes.filter((node) => node.type === "v-btn");
    const hasQuantity = nodes.some(
      (node) => node.type === "b-product-extra-pricing-list",
    );
    assert.equal(hasQuantity, ["PHYSICAL", "VIRTUAL"].includes(type), type);
    assert.deepEqual(
      Array.from(f.state.available_pricing, (value) => value.code),
      type === "SERVICE" ? ["FIX", "AGREEMENT", "ESTIMATION"] : ["FIX"],
    );
    assert.equal(
      actions.some((node) => node.props?.to?.name === "BPageProductInventory"),
      type === "SUBSCRIPTION",
    );
    assert.equal(
      actions.some((node) => node.props?.to?.name === "BPageShopFinanceTax"),
      false,
    );
  }
  const marketplace = fixture("price", { isMarketplace: true });
  const nodes = renderedNodes(marketplace.descriptor, marketplace.state);
  assert.equal(
    nodes.some((node) => node.type === "b-product-extra-pricing-list"),
    false,
  );
  assert.equal(
    nodes.some((node) => node.props?.to?.name === "BPageProductVendors"),
    true,
  );
});

test("the shared tier list uses saved prices and compares increasing thresholds without changing source rows", () => {
  const tiers = [
    { id: 2, min: 50, price: 37, commission: 0, discount: 0 },
    { id: 1, min: 10, price: 33, commission: 1, discount: 2, dis_end: "2026-02-01" },
    { id: 3, min: 100, price: 0, commission: 0, discount: 0 },
  ];
  const basePricing = { price: 30, commission: 0, discount: 0, currency: "USD" };
  const f = fixture("list", { tiers, basePricing });
  const nodes = renderedNodes(f.descriptor, f.state);
  const rows = nodes.filter(node => node.type === "b-product-extra-pricing-row");
  assert.deepEqual(rows.map(row => row.props['extra-pricing'].id), [1, 2, 3]);
  assert.deepEqual(tiers.map(tier => tier.id), [2, 1, 3]);
  assert.equal(nodes.find(node => node.type === "u-price").props.amount, 30);
  assert.deepEqual(rows.map(row => row.props.comparison.amount), [32, 37, 0]);
  assert.deepEqual(rows.map(row => row.props.comparison.warning), [
    "add_product.pricing.workspace.tier_higher_than_base",
    "add_product.pricing.workspace.tier_higher_than_previous",
    null,
  ]);
  assert.equal(rows[1].props.comparison.width, 100);
  assert.equal(rows[2].props.comparison.width, 0);

  const { comparison, 'extra-pricing': extraPricing } = rows[0].props;
  const row = fixture("row", { extraPricing, comparison, $n: value => String(value) });
  const cells = renderedNodes(row.descriptor, row.state);
  assert.deepEqual(cells.filter(node => node.type === "u-price").map(node => node.props.amount), [33, 2, 32]);
  assert.ok(cells.some(node => node.children === "add_product.pricing.workspace.tier_date_restricted"));
  assert.equal(f.requests.length + row.requests.length, 0);

  const editor = fixture("price", { product: { price: 30, discount: 0 } });
  edit(editor.state, "price", 42);
  const sharedList = renderedNodes(editor.descriptor, editor.state)
    .find(node => node.type === "b-product-extra-pricing-list");
  assert.equal(sharedList.props['base-pricing'].price, 30, "A selling-price draft does not change the tier list's base price");

  const savedVariant = { id: 8, price: 25, currency: "USD" };
  const instance = fixture("price", {
    modern: false,
    instanceMode: true,
    instanceVariantId: 8,
    instanceVariantPricing: true,
    customObject: { ...savedVariant, variant_id: 8 },
    variant: savedVariant,
  });
  const classicList = renderedNodes(instance.descriptor, instance.state)
    .find(node => node.type === "b-product-extra-pricing-list");
  assert.equal(classicList.props['base-pricing'], savedVariant);
});

test("Add tier uses the native full draft tuple while tier currency remains the saved product currency", () => {
  const { state, modules, descriptor } = fixture();
  edit(state, "price", 81);
  edit(state, "commission", 2);
  edit(state, "discount", 7);
  edit(state, "dis_start", "2030-01-01T00:00:00Z");
  edit(state, "dis_end", "2030-02-01T00:00:00Z");
  edit(state, "currency", modules.currency.Currency.EUR);
  state.showAddExtraPrice();
  for (const key of ["price", "commission", "discount", "dis_start", "dis_end"])
    assert.equal(state.selected_extra_price[key], state[key]);
  assert.equal(state.selected_extra_price.min, 100);
  assert.equal(state.workspaceTierProduct.currency, "USD");
  assert.equal(state.show_add_extra_price, true);
  const tierEditor = renderedNodes(descriptor, state).find(node => node.type === "b-product-extra-pricing-add");
  assert.equal(tierEditor.props["base-pricing"].price, 50.6);
  assert.equal(tierEditor.props["base-pricing"].discount, 5);
  assert.equal(tierEditor.props["base-pricing"].currency, "USD");
  const selected = state.selected_extra_price;
  state.show_add_extra_price = false;
  state.busy = true;
  state.showAddExtraPrice();
  assert.equal(state.show_add_extra_price, false);
  assert.equal(state.selected_extra_price, selected);
});

function parentFixture({
  type = "PHYSICAL",
  mode = "edit",
  vendor = false,
} = {}) {
  const price = fixture("price", { product: { type } });
  const full = fixture("full", {
    modern: mode === "add",
    modernGeneral: mode === "edit",
    step: 7,
    type: price.modules.type.ProductType[type],
    $product: price.state.product,
    $route: vendor
      ? { params: { vendor_id: 8 }, matched: [{ meta: { vendor: true } }] }
      : { params: {}, matched: [] },
    vendor: vendor ? { id: 8 } : null,
  });
  full.state.getRenderedOnGoogle = () => {};
  full.state.setStepEditor(price.state, 7);
  return { price, full };
}

test("Edit and Add Price submit exactly one native owner PUT and advance only after canonical success", async () => {
  for (const mode of ["edit", "add"]) {
    const { price, full } = parentFixture({ mode });
    edit(price.state, "price", 70);
    await full.state.submitStep();
    assert.equal(full.requests.length, 1);
    assert.equal(full.state.step, 7);
    assert.equal(full.state.busy, true);
    assert.equal(price.state.hasUnsavedChanges, true);
    const request = full.requests[0];
    assert.equal(request.method, "put");
    assert.equal(request.url, "/isolated/shop/PUT_EDIT_PRODUCT/42/31");
    assert.equal(request.payload.price, 70);
    assert.equal(request.payload.discount, 5);
    assert.equal(request.payload.currency, "USD");
    await full.state.submitStep();
    full.state.nextStep();
    assert.equal(full.requests.length, 1);
    request.resolve({ product: { ...price.state.product, price: 69.99 } });
    await setImmediate();
    assert.equal(full.state.busy, false);
    assert.equal(full.state.step, 9);
    assert.equal(price.state.price, 69.99);
    assert.equal(price.state.hasUnsavedChanges, false);
    assert.equal(
      full.events.some(([event]) => event === "edit"),
      true,
    );
  }
});

test("failed owner saves retain the Price draft and position, then allow a successful retry", async () => {
  for (const failure of ["server", "transport"]) {
    const { price, full } = parentFixture();
    edit(price.state, "price", 70);
    await full.state.submitStep();
    if (failure === "server")
      full.requests[0].resolve({
        error: true,
        error_msg: "Fixture validation",
      });
    else full.requests[0].reject(new Error("Fixture offline"));
    await setImmediate();
    assert.equal(full.state.step, 7);
    assert.equal(full.state.busy, false);
    assert.equal(price.state.hasUnsavedChanges, true);
    assert.equal(price.state.price, 70);
    assert.equal(full.events.length, 0);
    assert.equal(
      full.notices[0].method,
      failure === "server" ? "showErrorAlert" : "showLaravelError",
    );
    await full.state.submitStep();
    assert.equal(full.requests.length, 2);
    full.requests[1].resolve({ product: { ...price.state.product } });
    await setImmediate();
    assert.equal(full.state.step, 9);
    assert.equal(price.state.hasUnsavedChanges, false);
  }
});

test("parent shared footer and direct next both respect Price's negative, date, modal, hidden and pending-tier guards", async () => {
  for (const restriction of ["negative", "dates", "modal", "hidden", "tier"]) {
    const { price, full } = parentFixture();
    if (restriction === "negative") edit(price.state, "discount", 100);
    if (restriction === "dates") {
      price.state.has_discount_period = true;
      edit(price.state, "dis_start", "2030-01-02");
      edit(price.state, "dis_end", "2030-01-01");
    }
    if (restriction === "modal") price.state.show_add_extra_price = true;
    if (restriction === "hidden") price.state.active = false;
    if (restriction === "tier") price.state.tierActivity = true;
    assert.equal(full.state.flowSubmitDisabled, true, restriction);
    await full.state.submitStep();
    full.state.nextStep();
    assert.equal(full.requests.length, 0, restriction);
    assert.equal(full.state.step, 7);
  }
});

test("saved Price revisits keep their snapshot and inactive Price has no mounted shortcut button", () => {
  const { price, full } = parentFixture();
  edit(price.state, "price", 70);
  full.state.visitedSteps = [2, 7];
  assert.equal(full.state.isStepMounted(7), true);
  full.state.goTo(4);
  full.component.watch.step.call(full.state, 4);
  assert.equal(full.state.isStepMounted(7), true);
  assert.equal(full.state.active_editor, null);
  price.state.active = false;
  price.state.hasButtonNext = true;
  price.state.externalActionButtons = true;
  const nodes = renderedNodes(price.descriptor, price.state);
  assert.equal(
    nodes.some((node) => node.props?.["aria-keyshortcuts"] === "Control+s"),
    false,
  );
  full.state.goTo(7);
  full.component.watch.step.call(full.state, 7);
  price.state.active = true;
  assert.equal(full.state.active_editor, price.state);
  assert.equal(price.state.hasUnsavedChanges, true);
  price.state.discardChanges();
  assert.equal(price.state.price, 50.6);
});

test("an ordinary save from another tab refreshes a mounted Price baseline, but never a replaced editor", async () => {
  for (const replaced of [false, true]) {
    const { price, full } = parentFixture();
    edit(price.state, "price", 70);
    full.state.step = 2;
    full.state.editProduct();
    if (replaced) full.state.stepEditors[7] = {};
    full.requests[0].resolve({
      product: { ...price.state.product, price: 68 },
    });
    await setImmediate();
    assert.equal(price.state.hasUnsavedChanges, replaced);
    assert.equal(price.state.price, replaced ? 70 : 68);
  }
});

test("vendor Price saves retain the native vendor endpoint and type-specific next section", async () => {
  for (const [type, next] of [
    ["VIRTUAL", 8],
    ["SERVICE", 8],
    ["FILE", 10],
    ["SUBSCRIPTION", 10],
  ]) {
    const { price, full } = parentFixture({ type, vendor: true });
    await full.state.submitStep();
    assert.equal(
      full.requests[0].url,
      "/isolated/vendor/PUT_MY_VENDOR_EDIT_PRODUCT/8/31",
    );
    full.requests[0].resolve({ product: { ...price.state.product } });
    await setImmediate();
    assert.equal(full.state.step, next, type);
  }
});

test("workspace tier editor cancels locally and validates native thresholds without blocking a negative tier total", () => {
  const f = fixture("add", {
    extraPricing: { min: 20, price: 10, commission: 0, discount: 20 },
  });
  assert.equal(f.state.validationError, null);
  assert.equal(f.state.calculatePrice, -10);
  f.state.clone_extra_pricing.price = 9;
  f.state.closeDialog();
  assert.equal(f.state.extraPricing.price, 10);
  assert.equal(f.requests.length, 0);
  assert.deepEqual(f.events, [["update:modelValue", false]]);
  for (const min of [0, 1, 2.5, "invalid"]) {
    f.state.clone_extra_pricing.min = min;
    f.state.addExtraPricing();
    assert.match(f.state.validationError, /tier_min_invalid/);
    assert.equal(f.requests.length, 0);
  }
  f.state.clone_extra_pricing.min = 10;
  assert.match(f.state.validationError, /tier_min_duplicate/);
  f.state.clone_extra_pricing.min = 20;
  f.state.clone_extra_pricing.dis_start = "2030-01-02";
  f.state.clone_extra_pricing.dis_end = "2030-01-01";
  assert.match(f.state.validationError, /tier_dates_invalid/);
  f.state.clone_extra_pricing.dis_end = "2030-01-02";
  assert.equal(f.state.validationError, null);
  f.state.allExtraPricings = Array.from({ length: 10 }, (_, id) => ({
    id: id + 1,
    min: 100 + id,
  }));
  assert.match(f.state.validationError, /tier_limit/);
  f.state.clone_extra_pricing.id = 8;
  assert.equal(f.state.validationError, null);
});

test("the quantity pricing ladder uses the saved variant base, active and ended prices, and a separate draft", () => {
  const active = { dis_start: "2000-01-01T00:00:00Z", dis_end: "2098-01-01T00:00:00Z" };
  const ended = { dis_start: "2000-01-01T00:00:00Z", dis_end: "2000-01-02T00:00:00Z" };
  const tiers = [
    { id: 62, min: 100, price: 0 },
    { id: 55, min: 30, price: 21, commission: 1, discount: 4, ...active },
    { id: 41, min: 10, price: 24, discount: 4, ...ended },
  ];
  const variant = { id: 9, pricing: true, price: 30.25, commission: 1.25, discount: 2, currency: "USD", ...active };
  const price = fixture("price", { variant, customObject: variant, product: { unit: "kg" } });
  edit(price.state, "price", 81);
  price.state.showAddExtraPrice();
  const editor = renderedNodes(price.descriptor, price.state).find(node => node.type === "b-product-extra-pricing-add");
  assert.equal(editor.props.variant.id, 9);
  const { state, descriptor, requests } = fixture("add", {
    product: editor.props.product,
    variant: editor.props.variant,
    basePricing: editor.props["base-pricing"],
    allExtraPricings: tiers,
    extraPricing: tiers[1],
  });
  const nodes = () => renderedNodes(descriptor, state);
  const ladder = () => nodes().find(node => node.type === "b-product-extra-pricing-ladder").props;
  const series = () => plain(ladder()["saved-tiers"]).map(({ key, min, configured, effective, discountState }) =>
    [key, min, configured, effective, discountState]);
  const expected = [
    ["base", 0, 29.5, 29.5, "active"],
    ["41", 10, 20, 24, "ended"],
    ["55", 30, 18, 18, "active"],
    ["62", 100, 0, 0, null],
  ];
  assert.deepEqual(series(), expected);
  assert.equal(ladder()["editing-key"], "55");
  assert.equal(ladder().unit, "kg");
  assert.equal(ladder().currency, "USD");

  const minimum = nodes().find(node => node.type === "u-number-input");
  const tierPrice = nodes().find(node => node.type === "u-price-input" && node.props.label.endsWith(".tier_price"));
  assert.ok(Object.hasOwn(tierPrice.props, "update-on-input"));
  minimum.props["onUpdate:modelValue"](25);
  tierPrice.props["onUpdate:modelValue"](16.50);
  assert.deepEqual(plain(ladder()["draft-tier"]), {
    key: "draft", min: 25, configured: 13.5, effective: 13.5, discountState: "active",
  });
  minimum.props["onUpdate:modelValue"](10);
  assert.equal(ladder()["draft-tier"], null, "Duplicate quantities cannot appear in the ladder");
  minimum.props["onUpdate:modelValue"](25);
  tierPrice.props["onUpdate:modelValue"](null);
  assert.equal(ladder()["draft-tier"], null, "An incomplete price cannot appear as zero");
  assert.deepEqual(series(), expected, "Draft edits do not change the saved comparison");
  assert.equal(requests.length, 0);
});

test("dragging a quantity tier updates only the eligible draft until the tier is saved", async () => {
  const tier = { id: 8, min: 20, price: 18, discount: 2 };
  const tiers = [{ id: 6, min: 10, price: 22 }, tier, { id: 9, min: "25" }];
  const f = fixture("add", { allExtraPricings: tiers, extraPricing: tier });
  const { state, descriptor, requests, events } = f;
  const nodes = () => renderedNodes(descriptor, state);
  const ladder = () => nodes().find(node => node.type === "b-product-extra-pricing-ladder").props;
  const move = ladder()["onUpdate:minimum"];
  assert.deepEqual(plain(ladder()["reserved-minimums"]).sort((a, b) => a - b), [10, 25]);
  assert.equal(ladder().disabled, false);

  for (const invalid of [1, 21.5, NaN, 10, 25]) move(invalid);
  assert.equal(state.clone_extra_pricing.min, 20);
  state.disabled = true;
  assert.equal(ladder().disabled, true);
  move(26);
  assert.equal(state.clone_extra_pricing.min, 20);
  state.disabled = false;
  state.clone_extra_pricing.price = null;
  move(26);
  assert.equal(state.clone_extra_pricing.min, 20);
  state.clone_extra_pricing.price = 18;

  move(26);
  assert.equal(nodes().find(node => node.type === "u-number-input").props.modelValue, 26);
  assert.equal(ladder()["draft-tier"].min, 26);
  assert.equal(ladder()["saved-tiers"].find(point => point.key === "8").min, 20);
  assert.equal(tier.min, 20);
  assert.equal(requests.length, 0);

  nodes().find(node => node.type === "v-btn" && node.props.onClick === state.saveTier).props.onClick();
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /PUT_PRODUCT_EDIT_EXTRA_PRICINGS\/42\/31\/8$/);
  assert.equal(requests[0].payload.min, 26);
  assert.equal(ladder().disabled, true);
  move(27);
  assert.equal(state.clone_extra_pricing.min, 26);
  const saved = { ...tier, min: 26 };
  requests[0].resolve({ extra_pricing: saved });
  await setImmediate();
  assert.deepEqual(events, [["onEdit", saved], ["update:modelValue", false]]);
});

test("the quantity pricing ladder refreshes at native discount boundaries and rejects reversed Laravel dates", () => {
  const dis_start = { date: "2026-11-02T12:00:00Z" };
  const dis_end = { date: "2026-11-02T12:00:02Z" };
  const start = Date.parse(dis_start.date);
  const end = Date.parse(dis_end.date);
  const f = fixture("add", {
    basePricing: { price: 30, discount: 5, dis_start, dis_end },
    extraPricing: { min: 20, price: 25, discount: 2, dis_start, dis_end },
  });
  const { state, component, context, timeouts } = f;
  context.__testNow = start;
  vm.runInContext(`globalThis.Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : [__testNow])); }
    static now() { return __testNow; }
  }`, context);

  const preview = () => [state.ladderSavedTiers[0], state.ladderDraftTier]
    .map(({ discountState, effective }) => [discountState, effective]);
  const scheduleRefresh = () => component.watch.ladderBoundary.handler.call(state, state.ladderBoundary);
  component.watch.modelValue.handler.call(state, true);
  assert.deepEqual(preview(), [["scheduled", 30], ["scheduled", 25]]);
  scheduleRefresh();
  assert.equal(timeouts.size, 1);
  assert.equal(timeouts.get(state.ladderClock).delay, 1);
  context.__testNow = start + 1;
  timeouts.get(state.ladderClock).fire();
  assert.deepEqual(preview(), [["active", 25], ["active", 23]]);

  scheduleRefresh();
  assert.equal(timeouts.get(state.ladderClock).delay, end - start);
  context.__testNow = end;
  assert.deepEqual(preview(), [["active", 25], ["active", 23]]);
  context.__testNow = end + 1;
  timeouts.get(state.ladderClock).fire();
  assert.deepEqual(preview(), [["ended", 30], ["ended", 25]]);
  scheduleRefresh();
  assert.equal(timeouts.size, 0);

  state.clone_extra_pricing.dis_start = dis_end;
  state.clone_extra_pricing.dis_end = dis_start;
  assert.match(state.validationError, /tier_dates_invalid/);
  assert.equal(state.ladderDraftTier, null);
  state.saveTier();
  assert.equal(f.requests.length, 0);
});

test("the native tier dialog uses the saved vendor currency and owns Enter without a nested form", async () => {
  const f = fixture("add", {
    vendorProduct: { id: 12, currency: "KWD", pricing: { commission: 16 } },
    variant: { id: 9 },
    basePricing: { price: 2.345, commission: 0.012, discount: 0.1, currency: "KWD" },
    extraPricing: {
      min: 20,
      price: 99,
      raw_price: 1.234,
      commission: 0.012,
      discount: 0.1,
      dis_start: "2098-03-01T00:00:00Z",
      dis_end: "2098-03-02T00:00:00Z",
    },
  });
  const { state } = f;
  assert.equal(state.currency, "KWD");
  assert.equal(state.workspacePrice, 1.431);
  assert.equal(state.configuredPrice, 1.343);
  assert.notEqual(state.configuredPrice, state.calculatePrice);
  const render = () => renderedNodes(f.descriptor, state);
  const nodes = render();
  const dialog = nodes.find(node => node.type === "v-dialog");
  assert.ok(dialog, "Modern tiers use the native dialog");
  assert.equal(dialog.props['model-value'], true);
  assert.equal(dialog.props.persistent, false);
  assert.equal(dialog.props['aria-label'], "add_product.pricing.workspace.tier_add_title");
  assert.equal(nodes.some(node => node.type === "v-bottom-sheet"), false);
  assert.equal(nodes.some(node => node.type === "form" || node.type === "VForm"), false);
  assert.equal(nodes.some(node => node.type === "details" && node.props.open), true);
  assert.equal(nodes.filter(node => node.type === "v-btn" && node.props.type === "button").length, 2);
  const linkedPrice = nodes.find(node => node.type === "u-price-input" && node.props.label === "vendor_product_editor.base");
  assert.ok(Object.hasOwn(linkedPrice.props, "disabled"));
  assert.equal(linkedPrice.props.suffix, "KWD");
  assert.equal(linkedPrice.props.decimal, 3);
  const ladder = () => render().find(node => node.type === "b-product-extra-pricing-ladder").props;
  assert.equal(ladder().currency, "KWD");
  assert.deepEqual(plain(ladder()["saved-tiers"][0]), {
    key: "base", min: 0, configured: 2.257, effective: 2.257, discountState: null,
  });
  const rawPrice = nodes.find(node => node.type === "u-price-input" && node.props.label === "vendor_product_editor.raw");
  assert.ok(Object.hasOwn(rawPrice.props, "update-on-input"));
  rawPrice.props["onUpdate:modelValue"](null);
  assert.equal(ladder()["draft-tier"], null, "An incomplete raw vendor price cannot appear as zero");
  rawPrice.props["onUpdate:modelValue"](1.237);
  assert.deepEqual(plain(ladder()["draft-tier"]), {
    key: "draft", min: 20, configured: 1.347, effective: 1.447, discountState: "scheduled",
  });

  const focusOrder = [];
  state.$refs.tierFields = {
    querySelector(selector) {
      assert.equal(selector, "input:not(:disabled)");
      return { focus: ({ preventScroll }) => focusOrder.push(["first field", preventScroll]) };
    },
  };
  state.dialogActivator = {
    isConnected: true,
    disabled: false,
    focus: ({ preventScroll }) => focusOrder.push(["activator", preventScroll]),
  };
  dialog.props.onAfterEnter();
  assert.deepEqual(focusOrder, [["first field", true]]);

  let prevented = 0, stopped = 0;
  const handleEnter = nodes.find(node => node.props?.onKeydown).props.onKeydown;
  const event = {
    key: "Enter",
    target: { tagName: "INPUT", readOnly: true },
    preventDefault: () => { prevented++; },
    stopPropagation: () => { stopped++; },
  };
  handleEnter(event);
  assert.equal(f.requests.length, 0, "Enter in a readonly date control cannot save a tier");
  handleEnter({ ...event, target: { tagName: "INPUT", readOnly: false } });
  assert.deepEqual([prevented, stopped], [2, 2]);
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].payload.price, 1.435);
  assert.equal(f.requests[0].payload.raw_price, 1.237);
  assert.equal(f.requests[0].payload.vendor_product_id, 12);
  assert.equal(f.requests[0].payload.variant_id, 9);
  assert.equal(f.requests[0].payload.dis_start, "2098-03-01T00:00:00Z");
  const savingDialog = render().find(node => node.type === "v-dialog");
  assert.equal(savingDialog.props.persistent, true);
  savingDialog.props['onUpdate:modelValue'](false);
  assert.deepEqual(f.events, []);
  f.requests[0].resolve({ error: true, error_msg: "Fixture rejected" });
  await setImmediate();
  assert.equal(state.clone_extra_pricing.raw_price, 1.237);
  assert.equal(f.events.length, 0);
  const retryDialog = render().find(node => node.type === "v-dialog");
  assert.equal(retryDialog.props['model-value'], true);
  assert.equal(retryDialog.props.persistent, false);
  retryDialog.props['onUpdate:modelValue'](false);
  assert.deepEqual(f.events, [["update:modelValue", false]]);
  assert.deepEqual(focusOrder, [["first field", true]], "Wait for the dialog's close transition before restoring focus");
  state.modelValue = false;
  retryDialog.props.onAfterLeave();
  assert.deepEqual(focusOrder, [["first field", true], ["activator", true]]);
});

test("legacy tier editing keeps its native bottom sheet", () => {
  const f = fixture("add", { workspace: false });
  const nodes = renderedNodes(f.descriptor, f.state);
  assert.equal(nodes.some(node => node.type === "v-dialog"), false);
  assert.equal(nodes.find(node => node.type === "v-bottom-sheet").props['model-value'], true);
});

test("workspace Add/Edit tier saves only through its own native endpoint and keeps rejected drafts open", async () => {
  for (const editing of [false, true]) {
    const f = fixture("add", {
      extraPricing: {
        ...(editing ? { id: 8 } : {}),
        min: 20,
        price: 10,
        commission: 1,
        discount: 20,
      },
    });
    const save = () =>
      editing ? f.state.editExtraPricing() : f.state.addExtraPricing();
    if (editing) {
      const nodes = renderedNodes(f.descriptor, f.state);
      const dialog = nodes.find(node => node.type === "v-dialog");
      assert.equal(dialog.props['aria-label'], "add_product.pricing.workspace.tier_edit_title");
    }
    save();
    assert.equal(f.state.busy, true);
    save();
    assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].method, editing ? "put" : "post");
    assert.match(
      f.requests[0].url,
      editing
        ? /PUT_PRODUCT_EDIT_EXTRA_PRICINGS\/42\/31\/8$/
        : /POST_PRODUCT_ADD_EXTRA_PRICINGS\/42\/31$/,
    );
    assert.equal(f.requests[0].payload.discount, 20);
    f.requests[0].resolve({ error: true, error_msg: "Fixture rejected" });
    await setImmediate();
    assert.equal(f.state.busy, false);
    assert.equal(f.events.length, 0);
    assert.equal(f.state.clone_extra_pricing.discount, 20);
    save();
    f.requests[1].resolve({
      extra_pricing: { ...f.state.clone_extra_pricing, id: 8 },
    });
    await setImmediate();
    assert.equal(f.events[0][0], editing ? "onEdit" : "onAdd");
    assert.deepEqual(f.events[1], ["update:modelValue", false]);
    assert.equal(f.state.product.price, 50.6);
  }
});

test("tier delete requires confirmation and its activity lock does not disable its own confirmation", async () => {
  const f = fixture("row");
  f.state.deleteNow();
  assert.equal(f.requests.length, 0);
  f.state.showDelete();
  assert.equal(f.state.confirm_delete, true);
  assert.equal(f.requests.length, 0);
  f.component.watch.workspaceActivity.call(f.state, f.state.workspaceActivity);
  assert.deepEqual(f.events, [["activity", true]]);
  // The parent disables every row while this row owns the open confirmation.
  f.state.disabled = true;
  f.state.deleteNow();
  assert.equal(f.requests.length, 1);
  assert.equal(f.state.busy_delete, true);
  f.state.deleteNow();
  assert.equal(f.requests.length, 1);
  f.requests[0].reject(new Error("Fixture offline"));
  await setImmediate();
  assert.equal(f.state.confirm_delete, true);
  assert.equal(f.state.busy_delete, false);
  f.state.deleteNow();
  f.requests[1].resolve({ id: 8 });
  await setImmediate();
  assert.equal(f.state.confirm_delete, false);
  assert.equal(f.state.busy_delete, false);
  assert.equal(
    f.events.some(([event, id]) => event === "onDelete" && id === 8),
    true,
  );
  f.component.watch.workspaceActivity.call(f.state, f.state.workspaceActivity);
  assert.deepEqual(f.events.at(-1), ["activity", false]);
  assert.equal(f.state.product.extra_pricings.length, 1);
});
