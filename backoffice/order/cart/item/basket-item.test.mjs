// The row and the opened details of one basket item, with the real copy in English and Persian.
// Synthetic items and in-memory requests only.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { parse, compileScript, compileStyle, compileTemplate } from "@vue/compiler-sfc";
import chroma from "chroma-js";
import ts from "typescript";

// Vue's DOM renderer reads `document` when it loads, so the DOM comes first.
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document });
for (const name of ["Node", "Element", "Document", "HTMLElement", "SVGElement", "MathMLElement", "ShadowRoot", "Event"]) globalThis[name] = dom.window[name];
const require = createRequire(import.meta.url);
const Vue = require("vue");
const { createI18n } = require("vue-i18n");

// ━━━━━━━━━ Loader: the real files, with stand-ins only at the package edges ━━━━━━━━━
const here = dirname(fileURLToPath(import.meta.url));
const packages = join(here, "../../../../../");
const copied = [];
const opened = [];
const requests = [];
let clipboard;
const globals = {
  axios: { get: async (url) => { requests.push(url); return { data: { url: "https://files.example.test/signed" } }; } },
  navigator: { clipboard: { writeText: async (text) => clipboard(text) } },
  window: {
    $tm: () => ({ "#1b5e20": "Forest" }),
    API: { GET_BASKET_ITEM_FILE_DOWNLOAD_LINK: (...ids) => ids.join("/") },
    CDN: { GET_SHOP_TEMP_FILE_PATH: (file) => "/temp/" + file, GET_CONNECT_ICON: (id) => `/connects/${id}.png` },
    matchMedia: () => ({ matches: true }),
    open: (...args) => opened.push(args),
  },
};
const cache = new Map();
function run(code, file, resolve) {
  const { outputText } = ts.transpileModule(code, { compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function("exports", "require", ...Object.keys(globals), outputText)(exports, resolve, ...Object.values(globals));
  return exports;
}
const only = (path, dependencies = {}) => run(readFileSync(join(packages, path), "utf8"), path, (name) => dependencies[name] ?? {});
only("core-js/prototypes/StringPrototypes.ts");
const { Basket } = only("core-js/models/shop/order/basket/basket.model.ts");
const { BasketItemReturn } = only("core-js/models/shop/order/basket/basket_item_return.model.ts");
const edges = {
  vue: Vue,
  "@selldone/core-js": { Basket, BasketItemReturn },
  "@selldone/core-js/enums/product/ProductType.ts": { ProductType: Object.fromEntries(["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map((code) => [code, { code }])) },
  "@selldone/core-js/enums/product/ServiceTypes": only("core-js/enums/product/ServiceTypes.ts"),
  "@selldone/core-js/helper/color/ColorHelper": only("core-js/helper/color/ColorHelper.ts", { "chroma-js": { default: chroma }, "lodash-es": { isString: (value) => typeof value === "string" } }),
  "@selldone/core-js/helper/price/PriceHelper": { PriceHelper: {} },
  "@selldone/core-js/helper/shop/BasketHelper": { BasketHelper: { GetBasketItemWeight: ({ product }) => product.extra?.weight, GetBasketItemSize: ({ product }) => product.extra?.size ?? [] } },
  "@selldone/core-js/helper/shop/ShopOptionsHelper": { ShopOptionsHelper: { GetMassUnit: () => "kg", GetSizeUnit: () => "cm" } },
  "@selldone/core-js/helper/url/ShopURLs": { ShopURLs: { GetProductLink: (shop, id) => `https://${shop.name}.example.test/product/${id}` } },
  "@selldone/components-vue/directives/copy/CopyDirective": { ExecuteCopyToClipboard: (_, text) => copied.push(["fallback", text]) },
  "@selldone/components-vue/plugins/notification/NotificationService.ts": { default: {} },
};
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const resolve = (name) => {
    if (edges[name]) return edges[name];
    if (name.endsWith("UVariantAssetImage.vue")) return { default: { render: () => null } };
    assert.match(name, /^\./, `Unresolved test dependency ${name}`);
    return load(join(dirname(file), /\.(vue|ts)$/.test(name) ? name : name + ".ts"));
  };
  const source = readFileSync(file, "utf8");
  if (!file.endsWith(".vue")) return cache.set(file, run(source, file, resolve)).get(file);
  const { descriptor, errors } = parse(source, { filename: file });
  assert.deepEqual(errors, []);
  for (const style of descriptor.styles)
    assert.deepEqual(compileStyle({ source: style.content, filename: file, id: "s", scoped: style.scoped, preprocessLang: style.lang }).errors, []);
  const script = compileScript(descriptor, { id: "s", inlineTemplate: true });
  const component = run(script.content, file, resolve).default;
  if (!descriptor.scriptSetup) {
    const template = compileTemplate({ source: descriptor.template.content, filename: file, id: "s", compilerOptions: { bindingMetadata: script.bindings } });
    assert.deepEqual(template.errors, []);
    component.render = run(template.code, file, resolve).render;
  }
  return cache.set(file, { default: component }).get(file);
}
const catalogs = Object.fromEntries(["en", "fa"].map((language) => {
  const translate = (path) => run(readFileSync(join(packages, "translate", path), "utf8"), path, (name) => ({ default: translate(join(dirname(path), name + ".ts")) })).default;
  return [language, { global: translate(`global/${language}.ts`), ...translate(`dashboard/${language}.ts`) }];
}));

const mounted = [];
/** Anything Vue warns about or the catalog misses fails the test that caused it. */
function mount(name, props, language = "en") {
  const host = document.createElement("div");
  document.body.append(host);
  const problems = [];
  const events = [];
  const component = load(join(here, name)).default;
  const listeners = Object.fromEntries((component.emits ?? []).map((event) => ["on" + event[0].toUpperCase() + event.slice(1), (...args) => events.push([event, ...args])]));
  const app = Vue.createApp({ render: () => Vue.h(component, { ...props, ...listeners }) });
  app.use(createI18n({ legacy: false, locale: language, missing: (_, key) => { problems.push("Missing " + key); }, messages: { [language]: catalogs[language] } }));
  Object.assign(app.config.globalProperties, {
    getCurrentLanguage: () => ({ full_locale: language === "fa" ? "fa-IR" : "en-US" }),
    getProductImage: (id) => `/product/${id}`, getShopImagePath: (path) => "/image/" + path, IMAGE_SIZE_SMALL: 64, $route: { params: { basket_id: 8 } },
  });
  app.component("u-price", { props: ["amount", "currency"], setup: (row) => () => Vue.h("span", `$${Number(row.amount).toFixed(2)}`) });
  app.component("router-link", { props: ["to"], setup: (row, { slots }) => () => Vue.h("a", { "data-route": JSON.stringify(row.to) }, slots.default?.()) });
  app.config.warnHandler = (warning) => problems.push(warning);
  app.mount(host);
  mounted.push(() => { app.unmount(); host.remove(); return problems; });
  return { host, events, text: () => read(host), button: (text) => [...host.querySelectorAll("button")].find((row) => (row.getAttribute("aria-label") ?? read(row)) === text) };
}
const texts = (node) => (node.nodeType === 3 ? [node.nodeValue] : [...node.childNodes].flatMap(texts));
// One space between elements, as on the page. Direction marks and narrow spaces are for the eye, so they are left out.
const read = (node) => texts(node).join(" ").replace(/[\u2066-\u2069\u200e\u200f]/g, "").replace(/[\s\u202f\u2009]+/g, " ").replace(/([−+]) \$/g, "$1$").trim();
const flush = async () => { for (let index = 0; index < 4; index++) await new Promise((resolve) => setImmediate(resolve)); };
afterEach(() => {
  copied.length = opened.length = requests.length = 0;
  clipboard = (text) => copied.push(text);
  assert.deepEqual([...new Set(mounted.splice(0).flatMap((close) => close()))], []);
});
clipboard = (text) => copied.push(text);

// ━━━━━━━━━ Fixtures ━━━━━━━━━
const helpers = load(join(here, "basket-item.ts"));
const structure = [
  { name: "sauce", title: "Sauce", type: "select", pricing: true, sum: true, lookup: { Pesto: 4 } },
  { name: "double", title: "Double portion", type: "switch", pricing: true, sum: false, lookup: { true: 2 } },
  { name: "extra", title: "Extra slices", type: "number", pricing: true, factor: 1.5 },
  { name: "note", title: "Note", type: null },
];
// (10 + Pesto 4 + 2 slices at 1.5) doubled is 34.
const pizza = { price: 34, preferences: { valuation: { sauce: "Pesto", double: true, extra: 2, note: "Hot" } } };
const formed = { valuation: { structure, updated_at: "2026-12-01 08:00:00" } };
const placed = "2026-12-20 08:00:00";
const basket = (values = {}) => ({ id: 8, type: "PHYSICAL", status: "Payed", currency: "USD", reserved_at: placed, ...values });
const item = (values = {}) => ({ id: 31, product_id: 9, count: 1, price: 34, currency: "USD", offer_amount: 0, dis: 0, preferences: {}, ...values });
const product = (values = {}) => ({ id: 9, title: "Fixture pizza", original: true, return_warranty: 0, ...values });
const panel = (values = {}) => ({ item: item(), product: product(), shop: { id: 1, name: "fixture" }, basket: basket(), view: "shop", options: [], valuation: [], ...values });
const heading = (values = {}) => ({ item: item(), product: product(), basket: basket(), options: [], pricing: true, ...values });

// ━━━━━━━━━ What one item says ━━━━━━━━━
test("a pricing form explains the price only while it is the form of the order", () => {
  const form = helpers.pricingForm(pizza, formed, placed);
  assert.equal(form.changed, false);
  assert.equal(form.base, 10);
  assert.deepEqual(form.effects, { sauce: { operation: "add", value: 4 }, extra: { operation: "add", value: 3 }, double: { operation: "multiply", value: 2 } });
  for (const [change, ordered_at] of [[{ updated_at: "2026-12-21 08:00:00" }, placed], [{ updated_at: null }, placed], [{}, null]]) {
    const changed = helpers.pricingForm(pizza, { valuation: { ...formed.valuation, ...change } }, ordered_at);
    assert.deepEqual(changed, { changed: true, effects: {}, base: null });
  }
  assert.equal(helpers.pricingForm({ ...pizza, price: 2 }, formed, placed).base, null, "A price below the form's own additions has another source");
  assert.equal(helpers.pricingForm(pizza, { ...formed, outputs: { type: "BOOKING" } }, placed).base, null, "A booking also multiplies by its length");
});

test("a custom size gives its real area or volume, and old orders keep plain numbers", () => {
  const size = (preferences, price_input) => helpers.customSize({ preferences }, { price_input });
  assert.deepEqual(size({ dim_1: 50, dim_2: 210, dim_unit: "cm" }, "area"), { sides: [50, 210], mode: "area", unit: "cm", actual: 1.05 });
  assert.equal(size({ dim_1: 500, dim_2: 400, dim_3: 1000, dim_unit: "mm" }, "volume").actual, 0.2);
  assert.deepEqual(size({ dim_1: 1, dim_2: 1 }, "area"), { sides: [1, 1], mode: "area", unit: null, actual: null });
  assert.equal(size({ dim_1: 1, dim_2: 1 }, "volume"), null, "A side is missing");
  assert.equal(size({ dim_1: 1, dim_2: 1 }, "custom"), null);
});

test("every ordered unit of a virtual product has a code row", () => {
  const outputs = { outputs: [{ name: "code", title: "Code" }, { name: "pin" }] };
  const units = [{ id: 1, status: "Payed", data: { code: "ABCD-1234", pin: "77" } }, { id: 2, status: "Reserved", data: null }, { id: 3, status: "Canceled", data: { code: "OLD" } }];
  const codes = helpers.deliveryCodes({ count: 3, virtual_items: units }, outputs, basket());
  assert.deepEqual(codes.fields, [{ name: "code", title: "Code" }, { name: "pin", title: "pin" }]);
  assert.deepEqual(codes.rows.map((row) => row.status), ["Payed", null, "Canceled", null], "A canceled code does not serve a unit");
  assert.equal(helpers.deliveryCodes({ count: 1, virtual_items: [] }, outputs, basket({ status: "Reserved" })), null, "Codes are due after the order is placed");
  assert.equal(helpers.deliveryCodes({ count: 1 }, outputs, basket()), null);
  assert.deepEqual(["ABCD-1234", "1234"].map(helpers.maskCode), ["•••• 1234", "••••"]);
});

test("the codes of an order count each due unit once", () => {
  const outputs = { outputs: [{ name: "code" }] };
  const line = (values = {}) => ({ check: true, count: 2, product: outputs, virtual_items: [{ id: 1, status: "Payed", data: { code: "A" } }, { id: 2, status: "Canceled", data: { code: "OLD" } }], ...values });
  const count = (items, values = {}) => helpers.codeCount(items, basket({ delivery_state: "OrderConfirm", ...values }));
  assert.deepEqual(count([line(), line({ count: 1 })]), { ready: 2, total: 3, missing: 1 });
  assert.deepEqual(count([line(), line({ check: false })]), { ready: 1, total: 2, missing: 1 }, "An item that is not provided needs no code");
  assert.equal(count([line({ check: false })], { delivery_state: "CheckQueue" }).total, 2, "Nothing is excluded before the confirmation");
  assert.deepEqual(count([{ check: true, count: 2, product: {} }]), { ready: 0, total: 0, missing: 0 });
  assert.equal(count([line({ virtual_items: [] })], { status: "Reserved" }).total, 0, "Codes are due after the order is placed");
});

test("the customer form keeps answers to removed questions and leaves out notes", () => {
  const inputs = [{ name: "text", title: "Engraving" }, { name: "help", type: "note" }, { name: "logo", title: "Logo", type: "file" }];
  const files = [{ id: 1, key: "logo", filename: "a.pdf", size: 2048 }, { id: 2, key: "old-file", filename: "b.pdf" }];
  const rows = helpers.customerForm({ message: { text: " ", gone: "stale" }, files }, { inputs });
  assert.deepEqual(rows.map((row) => [row.title, row.value, row.files.length]), [["Engraving", null, 0], ["Logo", null, 1], ["gone", "stale", 0], ["old-file", null, 1]]);
  assert.deepEqual(helpers.customerForm({ message: { text: "" } }, { inputs }), [], "Nothing answered, nothing to show");
});

test("a line saving adds only what is really off the line total", () => {
  assert.equal(helpers.lineSaving(item({ count: 2, dis: 5, offer_amount: 3 })), 13);
  assert.equal(helpers.lineSaving(item({ dis: 5, preferences: pizza.preferences })), null);
  assert.equal(helpers.lineSaving(item()), null);
});

// ━━━━━━━━━ Row ━━━━━━━━━
test("SKU and MPN copy on click, and the product ID stands in when both are missing", async () => {
  const row = mount("BOrderCartItemHeading.vue", heading({ sku: "PZ-1", mpn: "MP-2" }));
  row.button("Copy SKU PZ-1").click();
  await flush();
  row.button("Copy MPN MP-2").click();
  await flush();
  assert.deepEqual(copied, ["PZ-1", "MP-2"]);
  assert.deepEqual([...row.host.querySelectorAll('[role="status"]')].map(read), ["Copied", "Copied"]);
  assert.deepEqual(row.events, [], "Copying never opens the row");
  row.button("Fixture pizza").click();
  assert.deepEqual(row.events, [["toggle"]]);

  const plain = mount("BOrderCartItemHeading.vue", heading());
  clipboard = () => { throw new Error("Not a secure page"); };
  plain.button("Copy ID P-9").click();
  await flush();
  assert.deepEqual(copied.at(-1), ["fallback", "P-9"]);
  assert.equal(read(plain.host.querySelector('[role="status"]')), "");
});

test("the row names what is special about an item and hides customer prices from vendors", () => {
  const special = item({
    count: 2, offer_amount: 3, message: { text: "Hi" }, files: [{ id: 1, key: "logo", filename: "a.pdf" }],
    subscription_price: { title: "Weekly box", price: 12, currency: "USD", period: "Weekly" },
    return_request: { state: "Pending", count: 1 },
  });
  const orders = basket({ offer_orders: [{ product_id: 9, variant_id: null, offer: { title: "Winter offer" } }] });
  const shown = { item: special, basket: orders, valuation: 3, options: [{ key: "color", label: "global.variants.color", value: "Forest", raw: "#1b5e20" }] };
  const shop = mount("BOrderCartItemHeading.vue", heading(shown)).text();
  for (const text of ["Forest", "Priced by form, 3 answers", "1 form answer", "1 file", "Weekly box, $12.00 every week", "Winter offer", "Return requested, 1 of 2"])
    assert.ok(shop.includes(text), `${text} in ${shop}`);
  const vendor = mount("BOrderCartItemHeading.vue", heading({ ...shown, pricing: false })).text();
  assert.doesNotMatch(vendor, /\$|Winter offer/);
  assert.match(vendor, /Weekly box/);
});

// ━━━━━━━━━ Opened details ━━━━━━━━━
const rich = () => panel({
  item: item({
    ...pizza, count: 2, count_adjustment: -1, dis: 2, offer_amount: 4, cross_dis: 1, connect_id: 3,
    message: { text: "Happy birthday" }, files: [{ id: 5, key: "logo", filename: "logo.pdf", size: 5_100_000 }],
    tax: { amount: 3.4, tax_rate: 0.05, region: "Fixture state", included: false, shipping: 0.5 },
    return_request: { id: 4, state: "Accepted", count: 1, reason: null, note: "Broken box", image: "photo.jpg", created_at: "2026-12-22 08:00:00" },
  }),
  product: product({ ...formed, inputs: [{ name: "text", title: "Engraving" }, { name: "logo", title: "Logo", type: "file" }], unit: "box", return_warranty: 30, lead: 48, warranty: "Two years", extra: { weight: 1.5, size: [10, 20, 30] } }),
  variant: { id: 41 }, sku: "PZ-1", adjustable: true,
  basket: basket({ connect_orders: [{ connect_id: 3, connect: { name: "Fixture service", icon: "connect.png" } }] }),
  options: [{ key: "color", label: "global.variants.color", value: "Forest", raw: "#1b5e20" }],
  valuation: structure.map(({ name, title }) => ({ name, title, choices: [{ label: String(pizza.preferences.valuation[name]), description: "", image: name === "sauce" ? "/sauce.webp" : null }] })),
});

test("the opened details explain the price step by step", async () => {
  const view = mount("BOrderCartItemPanel.vue", rich());
  const receipt = [...view.host.querySelectorAll(".b-order-cart-item-receipt > div")].map(read);
  assert.deepEqual(receipt, [
    "Regular price $12.00", "Product discount −$2.00", "Form choices +$24.00", "Unit price $34.00", "Quantity 2 box", "Offer −$4.00",
    "Line total $64.00", "Bought together Order discount −$1.00", "Tax 5%, Fixture state, added $3.40", "Tax on shipping $0.50",
  ]);
  const text = view.text();
  for (const part of ["Pricing form", "Engraving Happy birthday", "Ordered 2 box", "Adjusted -1 box", "To send 1 box", "Return request", "Broken box", "Weight 1.5 kg each", "10 × 20 × 30 cm", "Ready in 2 days", "Returns Within 30 days", "Fixture service", "Product ID P-9", "Variant ID V-41"])
    assert.ok(text.includes(part), `${part} in ${text}`);

  view.button("Adjust quantity").click();
  view.host.querySelector('[aria-haspopup="dialog"]').click();
  assert.deepEqual(view.events.map(([name, choice]) => [name, choice?.label]), [["adjust", undefined], ["preview", "Pesto"]]);
  [...view.host.querySelectorAll("button")].find((button) => read(button).startsWith("logo.pdf")).click();
  await flush();
  assert.deepEqual(requests, ["1/8/5"]);
  assert.deepEqual(opened, [["https://files.example.test/signed", "_blank", "noopener"]]);
});

test("product links open in a new tab, on the pages of the person who reads the order", () => {
  for (const [view, route, label] of [["shop", "BPageProductDashboard", "Product in dashboard"], ["supplier", "BPageProductDashboard", "Product in dashboard"], ["vendor", "Vendor_ProductDashboard", "Product in your panel"]]) {
    const [page, admin] = mount("BOrderCartItemPanel.vue", panel({ view })).host.querySelectorAll(".b-order-cart-item-panel__links > a");
    assert.equal(page.getAttribute("href"), "https://fixture.example.test/product/9");
    assert.deepEqual(JSON.parse(admin.dataset.route), { name: route, params: { product_id: 9 } });
    assert.equal(read(admin), label + " opens in a new tab");
    for (const link of [page, admin]) assert.deepEqual([link.getAttribute("target"), link.getAttribute("rel")], ["_blank", "noopener noreferrer"]);
  }
});

test("vendors read their own price only, and a supplier order has no price", () => {
  const { item: line, ...rest } = rich();
  const vendor = mount("BOrderCartItemPanel.vue", { ...rest, view: "vendor", item: { ...line, vendor_price: 21 } });
  assert.deepEqual([...vendor.host.querySelectorAll(".b-order-cart-item-receipt > div")].map(read), ["Your unit price $10.50", "Quantity 2 box", "Vendor line total $21.00"]);
  assert.deepEqual(vendor.text().match(/\$[\d.]+/g), ["$10.50", "$21.00"]);
  assert.doesNotMatch(vendor.text(), /Fixture service/);
  assert.equal([...vendor.host.querySelectorAll("button")].some((button) => read(button).startsWith("logo.pdf")), false, "Vendors have no download link for customer files");
  assert.match(vendor.text(), /logo\.pdf 5\.1 MB/);
  const supplier = mount("BOrderCartItemPanel.vue", { ...rest, view: "supplier", valuation: [], item: { ...line, price: undefined } });
  assert.equal(supplier.host.querySelector(".b-order-cart-item-receipt"), null);
  assert.doesNotMatch(supplier.text(), /\$/);
});

test("volume prices, sizes, plans and codes show their own rows", async () => {
  const volume = mount("BOrderCartItemPanel.vue", panel({ item: item({ count: 12, extra_pricing_id: 2, extra_pricing: { min: 10 } }) })).text();
  assert.match(volume, /Volume price 10 or more \$34\.00/);
  const area = mount("BOrderCartItemPanel.vue", panel({ item: item({ count: 1, preferences: { dim_1: 50, dim_2: 100, dim_unit: "cm" } }), product: product({ price_input: "area" }) })).text();
  for (const part of ["Custom size", "Actual area 0.5 m²", "1 m², the minimum", "Price per m² $34.00"]) assert.ok(area.includes(part), `${part} in ${area}`);
  const plan = mount("BOrderCartItemPanel.vue", panel({ basket: basket({ type: "SUBSCRIPTION" }), item: item({ subscription_price: { title: "Box", price: 34, currency: "USD", period: "Every3Months", gateway_code: "stripe_usd" } }) })).text();
  for (const part of ["Subscription plan", "$34.00 every 3 months", "Billed through Stripe", "Price per 3 months"]) assert.ok(plan.includes(part), `${part} in ${plan}`);
  assert.doesNotMatch(plan, /Returns/, "A plan is canceled, not sent back");

  const digital = { basket: basket({ type: "VIRTUAL" }), product: product({ outputs: [{ name: "code", title: "Code" }] }) };
  const codes = mount("BOrderCartItemPanel.vue", panel({ ...digital, item: item({ count: 2, virtual_items: [{ id: 1, status: "Payed", data: { code: "ABCD-1234" } }] }) }));
  assert.doesNotMatch(codes.text(), /ABCD/, "Codes stay masked until someone asks");
  assert.match(codes.text(), /•••• 1234 Sold Not added yet Missing/);
  assert.equal(JSON.parse([...codes.host.querySelectorAll("a")].find((link) => read(link) === "Add missing code").dataset.route).name, "BPageOrderVirtualInput");
  // 🟢 Vendor Panel 🟢 Only the shop adds a code, so a vendor's link does not promise it.
  const vendor = mount("BOrderCartItemPanel.vue", panel({ ...digital, view: "vendor", item: item({ count: 1, vendor_price: 21, virtual_items: [] }) }));
  assert.doesNotMatch(vendor.text(), /Add missing code/);
  assert.equal(JSON.parse([...vendor.host.querySelectorAll("a")].find((link) => read(link) === "Open Form").dataset.route).name, "VendorProcessCenterVirtualOrderPage_InputsOutputs");
  codes.button("Show codes").click();
  await flush();
  assert.match(codes.text(), /ABCD-1234/);
});

test("a service shows its time, length and approval", () => {
  const stay = item({ service_reservation: { status: "pending", timezone: "Asia/Dubai", quantity: 1, room_title: "Garden room", requested_start_at: "2026-12-28 10:00:00", requested_end_at: "2026-12-31 08:00:00" } });
  const booking = { basket: basket({ type: "SERVICE" }), item: stay, product: product({ outputs: { type: "BOOKING", timezone: "UTC" } }) };
  stay.product = booking.product;
  const row = mount("BOrderCartItemHeading.vue", heading(booking)).text();
  assert.match(row, /Dec 28 – 31, 3 nights/);
  assert.match(row, /Awaiting approval/);
  const text = mount("BOrderCartItemPanel.vue", panel(booking)).text();
  for (const part of ["Stay", "Garden room", "Asia/Dubai", "Price for 3 nights"]) assert.ok(text.includes(part), `${part} in ${text}`);
});

test("the receipt prices a quarter-hour appointment in minutes", () => {
  const appointment = item({
    product: product({ outputs: { type: "APPOINTMENT", timezone: "UTC" } }),
    service_reservation: { status: "confirmed", timezone: "UTC", requested_start_at: "2026-12-28 10:15:00", requested_end_at: "2026-12-28 10:30:00" },
  });
  const props = panel({ basket: basket({ type: "SERVICE" }), item: appointment, product: appointment.product });
  assert.match(mount("BOrderCartItemPanel.vue", props).text(), /Price for 15 minutes/);
  assert.match(mount("BOrderCartItemPanel.vue", props, "fa").text(), /۱۵ دقیقه/);
});

test("a bare point-of-sale item without its product still renders", () => {
  const bare = { item: { id: 1, product_id: 9, count: 1, price: 5, currency: "USD" }, product: undefined, basket: basket({ type: "POS" }) };
  assert.match(mount("BOrderCartItemHeading.vue", heading(bare)).text(), /Product ID P-9/);
  assert.match(mount("BOrderCartItemPanel.vue", panel(bare)).text(), /Line total \$5\.00/);
});

// ━━━━━━━━━ Copy ━━━━━━━━━
test("the same details read in Persian without a missing text", () => {
  const text = mount("BOrderCartItemPanel.vue", rich(), "fa").text();
  for (const part of ["صفحه محصول", "محصول در داشبورد", "شناسه محصول", "فرم قیمت‌گذاری", "فرم مشتری", "انتخاب‌های فرم", "مبلغ ردیف", "بسته‌بندی و مرجوعی", "تا ۳۰ روز"])
    assert.ok(text.includes(part), `${part} in ${text}`);
  assert.match(mount("BOrderCartItemHeading.vue", heading({ valuation: 7 }), "fa").text(), /قیمت با فرم، ۷ پاسخ/);
});

test("English and Persian have the same basket texts with the same values", () => {
  const entries = (language) => Object.entries(catalogs[language].process_center.modern).filter(([key]) => key.startsWith("basket_"))
    .flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : Object.entries(value).map(([period, text]) => [`${key}.${period}`, text])));
  const values = (language) => Object.fromEntries(entries(language).map(([key, text]) => [key, [...new Set(text.match(/\{\w+\}/g))].sort().join()]));
  assert.deepEqual(values("fa"), values("en"));
});
