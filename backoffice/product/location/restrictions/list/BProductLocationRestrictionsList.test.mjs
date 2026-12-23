import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileStyleAsync, compileTemplate, parse } from "@vue/compiler-sfc";
import { compile as compileDom } from "@vue/compiler-dom";
import * as Vue from "vue";
import ts from "typescript";

const file = new URL("BProductLocationRestrictionsList.vue", import.meta.url);
const { descriptor } = parse(readFileSync(file, "utf8"), {
  filename: file.pathname,
});
const exports = {};
const requests = [];
const dangerAlerts = [];
const save = async (url, body) => {
  requests.push({ url, body: JSON.parse(JSON.stringify(body)) });
  return { data: body };
};
vm.runInNewContext(
  ts.transpileModule(descriptor.script.content, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  {
    exports,
    axios: { put: save, post: save },
    window: { API: {
      PUT_SET_PRODUCT_LOCATIONS: () => "/product/locations",
      POST_ADD_PRODUCT_LOCATIONS_SAVES: () => "/profile",
    } },
    require: () => ({
      default: {
        showSuccessAlert() {},
        openDangerAlert: (...args) => dangerAlerts.push(args),
      },
      ProductType: {},
      getCodes: () => ["AR", "DK", "FR"],
    }),
  },
);
const options = exports.default;
const render = new Function(
  "Vue",
  compileDom(descriptor.template.content, { mode: "function" }).code,
)({
  ...Vue,
  resolveComponent: (name) => name,
  resolveDynamicComponent: (name) => name,
});

function widget(locations) {
  const state = {
    ...options.data(),
    modern: true,
    product: { id: 1, locations },
    shop: { id: 1, countries: null },
    locations,
    has_location: !!locations,
    $t: (key) => key,
    $route: { params: {}, matched: [] },
    $el: { querySelector: () => null },
    $store: { getters: { getCountries: null } },
    $watch: () => () => {},
    $nextTick: (callback) => callback(),
    getCountryName: (iso) => `name:${iso}`,
    USER: () => null,
    readShopAccess: () => true,
  };
  for (const [name, getter] of Object.entries(options.computed))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  for (const [name, method] of Object.entries(options.methods))
    state[name] = method.bind(state);
  return state;
}

function pickers(state) {
  const nodes = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    nodes.push(node);
    visit(node.children);
    if (typeof node.children?.default === "function")
      visit(node.children.default());
  };
  visit(render.call(state, state, []));
  return nodes.filter((node) => node.type === "s-country-select");
}

test("every country picker returns ISO alpha-2 codes, the format ProductLocationRule saves", () => {
  for (const locations of [{}, { DK: ["2100"] }]) {
    const found = pickers(widget(locations));
    assert.ok(found.length >= 1);
    for (const picker of found)
      assert.equal(picker.props["item-value"], "alpha2");
  }
});

test("adding a country keeps alpha-2 keys and skips listed countries", () => {
  const state = widget({ DK: ["2100"] });
  state.addCountry("Argentina");
  state.addCountry(null);
  assert.deepEqual(Object.keys(state.locations), ["DK"]);
  assert.equal(state.setting_changed, false);
  state.addCountry("AR");
  // JSON: the payload shape PUT_SET_PRODUCT_LOCATIONS sends (arrays come from the vm realm).
  assert.equal(JSON.stringify(state.locations), '{"DK":["2100"],"AR":[]}');
  assert.equal(state.setting_changed, true);
  assert.deepEqual([...state.addable_countries], ["FR"]);
});

test("a loaded profile is a draft that needs Save", () => {
  const state = widget({});
  state.location_rules = [{ effect: "exclude", country: "US", kind: "state", value: "WA" }];
  state.selected_profile = { title: "EU", locations: { FR: ["75001"] } };
  state.setProfile();
  assert.equal(JSON.stringify(state.locations), '{"FR":["75001"]}');
  assert.equal(state.location_rules.length, 0);
  assert.equal(state.setting_changed, true);
});

test("a rules-only profile does not invent an exact allowlist or share editable rules", () => {
  const state = widget({ US: ["98001"] });
  const rule = { effect: "exclude", country: "US", kind: "state", value: "WA" };
  state.selected_profile = { title: "US", locations: [], location_rules: [rule] };
  state.setProfile();
  assert.equal(state.locations, null);
  assert.equal(state.has_location, false);
  assert.equal(state.location_rules[0].value, "WA");
  assert.notEqual(state.location_rules[0], rule);
  assert.equal(state.setting_changed, true);
});

test("saving the product and profile preserves their rules, and loading an old profile clears them on Save", async () => {
  const state = widget({ US: ["08001"] });
  const rule = { effect: "exclude", country: "US", kind: "state", value: "WA" };
  state.profile_title_input = "US except Washington";
  state.updateLocationRules([rule]);
  await state.saveLocations();
  await state.saveProfile();

  state.selected_profile = { title: "Canada", locations: { CA: ["M5V 2T6"] } };
  state.setProfile();
  await state.saveLocations();

  assert.deepEqual(requests, [
    { url: "/product/locations", body: { locations: { US: ["08001"] }, location_rules: [rule] } },
    { url: "/profile", body: { title: state.profile_title_input, locations: { US: ["08001"] }, location_rules: [rule] } },
    { url: "/product/locations", body: { locations: { CA: ["M5V 2T6"] }, location_rules: null } },
  ]);
  assert.equal(state.setting_changed, false);
});

const ruleFile = new URL("BProductLocationRules.vue", import.meta.url);
const { descriptor: ruleDescriptor } = parse(readFileSync(ruleFile, "utf8"), {
  filename: ruleFile.pathname,
});
const ruleExports = {};
vm.runInNewContext(
  ts.transpileModule(ruleDescriptor.script.content, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  { exports: ruleExports, require: () => ({}) },
);

function ruleEditor() {
  const options = ruleExports.default;
  const state = {
    ...options.data(),
    modelValue: [],
    exactCodes: false,
    $t: (key, params) =>
      params ? `${key.split(".").pop()}${JSON.stringify(params)}` : key,
    getCountryName: (iso) => `name:${iso}`,
    $emit(name, rules) {
      assert.equal(name, "update:modelValue");
      this.modelValue = JSON.parse(JSON.stringify(rules));
    },
    $store: { getters: { getCountries: [
      { alpha2: "US", states: [{ code: "WA", name: "Washington" }] },
    ] } },
  };
  for (const [name, getter] of Object.entries(options.computed))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  for (const [name, method] of Object.entries(options.methods))
    state[name] = method.bind(state);
  return state;
}

test("rule fields preserve their canonical values and never apply an invalid range", () => {
  const state = ruleEditor();
  state.editRule();
  state.changeCountry("US");
  state.applyRule();

  state.editRule();
  state.changeCountry("US");
  Object.assign(state.draft, { effect: "exclude", kind: "state", value: "WA" });
  state.applyRule();

  state.editRule();
  state.changeCountry("US");
  Object.assign(state.draft, { kind: "range", value: "08099", end: "08001" });
  state.applyRule();
  assert.equal(state.validationError, "error_us_range");
  assert.equal(state.modelValue.length, 2);
  Object.assign(state.draft, { value: "08001", end: "08099" });
  state.applyRule();

  state.editRule();
  state.changeCountry("US");
  Object.assign(state.draft, { kind: "prefix", value: "08" });
  state.applyRule();

  assert.deepEqual(state.modelValue, [
    { effect: "include", country: "US", kind: "country" },
    { effect: "exclude", country: "US", kind: "state", value: "WA" },
    { effect: "include", country: "US", kind: "range", value: "08001", end: "08099" },
    { effect: "include", country: "US", kind: "prefix", value: "08" },
  ]);
});

test("a rule keeps the seller's message as one plain line, and an empty one is not sent", () => {
  const state = ruleEditor();
  state.modelValue = [{ effect: "exclude", country: "US", kind: "state", value: "WA", message: "Not sold here." }];

  state.editRule(0);
  assert.equal(state.draft.message, "Not sold here.");
  state.setMessage("  State law\r\ndoesn’t allow it.  ");
  state.applyRule();
  assert.equal(state.modelValue[0].message, "State law doesn’t allow it.");

  state.editRule(0);
  state.setMessage("<b>No</b>");
  state.applyRule();
  assert.equal(state.messageIsPlain, false);
  assert.equal(state.dialog, true); // The server refuses markup, so the dialog says it first.
  assert.equal(state.modelValue[0].message, "State law doesn’t allow it.");

  state.setMessage(null);
  state.applyRule();
  assert.deepEqual(state.modelValue, [{ effect: "exclude", country: "US", kind: "state", value: "WA" }]);

  // A profile saved through the API may carry an explicit null.
  state.modelValue[0].message = null;
  state.editRule(0);
  assert.equal(state.draft.message, "");
});

test("the dialog says who meets the message", () => {
  const state = ruleEditor();
  state.editRule();
  state.draft.effect = "exclude";
  assert.equal(state.messageSeen, "seen_standard");
  state.setMessage("Not sold here.");
  state.checkKind = "file";
  assert.equal(state.messageSeen, "seen_digital");
  for (const kind of ["physical", "service"]) {
    state.checkKind = kind; // Their checkout never checks the card.
    assert.equal(state.messageSeen, "seen_cart");
  }
  state.draft.effect = "include";
  assert.equal(state.messageSeen, "seen_include");
});

test("rules are grouped by effect without losing their saved positions", () => {
  const state = ruleEditor();
  state.modelValue = [
    { effect: "exclude", country: "US", kind: "state", value: "WA" },
    { effect: "include", country: "US", kind: "range", value: "08001", end: "08099" },
    { effect: "exclude", country: "US", kind: "postal", value: "08050" },
  ];
  // JSON: the groups are arrays from the vm realm.
  assert.equal(
    JSON.stringify(state.groups.map(({ effect, items }) => [effect, items.map(({ index }) => index)])),
    '[["include",[1]],["exclude",[0,2]]]',
  );
  assert.equal(state.areaText(state.modelValue[0]), "Washington");
  // Codes stay isolated left-to-right inside translated sentences.
  assert.equal(
    state.areaText(state.modelValue[1]),
    'row_range{"value":"⁦08001⁩","end":"⁦08099⁩"}',
  );
  state.removeRule(0);
  assert.deepEqual(state.modelValue.map((rule) => rule.value), ["08001", "08050"]);
});

test("the dialog preview mirrors checkout precedence before the rule is applied", () => {
  const state = ruleEditor();
  state.editRule();
  assert.equal(state.preview, null); // No country yet.
  state.changeCountry("US");
  assert.match(state.preview.text, /^preview_include\{"place":"name:US"\}$/);
  assert.equal(state.preview.note, "product_location_restrictions.rules.preview_first_include");

  state.draft.effect = "exclude";
  assert.equal(state.preview.note, "product_location_restrictions.rules.preview_exclude_only");
  state.exactCodes = true; // Individual postal codes count as inclusions.
  assert.equal(state.preview.note, "product_location_restrictions.rules.preview_exclude_wins");

  state.exactCodes = false;
  state.modelValue = [{ effect: "include", country: "US", kind: "country" }];
  state.editRule(0); // Editing the only inclusion does not count itself.
  assert.equal(state.preview.note, "product_location_restrictions.rules.preview_first_include");
  state.editRule();
  state.changeCountry("US");
  assert.equal(state.preview.note, "product_location_restrictions.rules.preview_more_include");
  Object.assign(state.draft, { kind: "state", value: "WA" });
  assert.match(state.preview.text, /place_state/);
});

test("the source panel says which locations decide sales", () => {
  const state = widget(null);
  assert.equal(state.location_source, "store");
  assert.equal(state.location_source_text, "store_text");

  state.locations = {}; // An empty exact-code list does not restrict checkout.
  assert.equal(state.location_source, "store");

  state.location_rules = [{ effect: "exclude", country: "US", kind: "state", value: "WA" }];
  assert.equal(state.location_source, "product");
  assert.equal(state.location_source_text, "exclude_text");

  state.locations = { DK: ["2100"] };
  assert.equal(state.location_source_text, "include_text");
  state.locations = null;
  state.location_rules = [{ effect: "include", country: "US", kind: "country" }];
  assert.equal(state.location_source_text, "include_text");
});

test("postal code lists replace the legacy switch with an add/remove draft", () => {
  const state = widget(null);
  state.product.locations = { DK: ["2100"] };
  const classes = () => {
    const found = [];
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(visit);
      if (typeof node.props?.class === "string") found.push(...node.props.class.split(" "));
      visit(node.children);
      if (typeof node.children?.default === "function") visit(node.children.default());
    };
    visit(render.call(state, state, []));
    return found;
  };
  assert.ok(classes().includes("b-product-locations__lists-empty"));

  state.setPostalLists(true); // Restores the saved list, like the legacy switch.
  assert.equal(JSON.stringify(state.locations), '{"DK":["2100"]}');
  assert.equal(state.has_location, true);
  assert.equal(state.setting_changed, true);
  assert.ok(!classes().includes("b-product-locations__lists-empty"));

  state.setPostalLists(false);
  assert.equal(state.locations, null);
  assert.equal(state.has_location, false);
});

test("switching back to store locations clears rules and lists only after confirmation", () => {
  const state = widget({ DK: ["2100"], SE: [] });
  state.$t = (key, params) => (params ? `${key}${JSON.stringify(params)}` : key);
  state.location_rules = [
    { effect: "include", country: "US", kind: "country" },
    { effect: "exclude", country: "US", kind: "state", value: "WA" },
  ];
  dangerAlerts.length = 0;

  state.useStoreLocations();
  assert.equal(dangerAlerts.length, 1);
  const [title, message, accept, confirm] = dangerAlerts[0];
  assert.equal(title, "product_location_restrictions.source.use_store_title");
  assert.equal(message, 'product_location_restrictions.source.use_store_message{"rules":2,"lists":2}');
  assert.equal(accept, "product_location_restrictions.source.use_store_accept");
  // Nothing changes before the merchant confirms.
  assert.equal(state.location_rules.length, 2);
  assert.equal(state.setting_changed, false);

  confirm();
  assert.equal(state.location_rules.length, 0);
  assert.equal(state.locations, null);
  assert.equal(state.has_location, false);
  assert.equal(state.location_source, "store");
  assert.equal(state.setting_changed, true); // A draft: Save applies it.

  // Already on store locations, the ⋮ menu drops the action; a stale confirmation for another product is a no-op.
  const titles = (widgetState) => widgetState.location_menu_items.map((item) => item.title);
  assert.ok(!titles(state).includes("product_location_restrictions.source.use_store"));
  dangerAlerts.length = 0;
  state.useStoreLocations();
  assert.equal(dangerAlerts.length, 0);
  const other = widget({ DK: ["2100"] });
  const menu = other.location_menu_items;
  assert.equal(menu.at(-1).title, "product_location_restrictions.source.use_store");
  menu.at(-1).click(); // The ⋮ menu item asks for the same confirmation.
  // Vendors keep only this action: saved profiles are shop-level.
  other.$route = { params: { vendor_id: 5 }, matched: [{ meta: { vendor: true } }] };
  assert.deepEqual([...titles(other)], ["product_location_restrictions.source.use_store"]);
  other.$route = { params: {}, matched: [] };
  other.product = { id: 2, locations: null };
  dangerAlerts[0][3]();
  assert.equal(JSON.stringify(other.locations), '{"DK":["2100"]}');
});

const checksFile = new URL("BProductLocationChecks.vue", import.meta.url);
const { descriptor: checksDescriptor } = parse(readFileSync(checksFile, "utf8"), {
  filename: checksFile.pathname,
});
const checksExports = {};
vm.runInNewContext(
  ts.transpileModule(checksDescriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports: checksExports, require: () => ({}) },
);

const gateway = (name, code, extra = {}) => ({
  enable: true,
  gateway: { name, code, icon: `${name}.png`, enable: true, cod: false, cash: false, ...extra },
});

/** The section's own copy, so a key that is missing from the catalog fails the test. */
function locationChecks(kind, gateways, copy = checksCopy("en")) {
  const options = checksExports.default;
  const state = {
    ...options.data(),
    kind,
    gateways,
    $t(key) {
      const text = key.replace("product_location_restrictions.checks.", "").split(".").reduce((at, part) => at?.[part], copy);
      assert.equal(typeof text, "string", key);
      return text;
    },
    getShopImagePath: (path) => path,
  };
  for (const [name, getter] of Object.entries(options.computed))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  for (const [name, method] of Object.entries(options.methods)) state[name] = method.bind(state);
  return state;
}

function checksCopy(locale) {
  const source = readFileSync(
    new URL(`../../../../../../translate/dashboard/${locale}.ts`, import.meta.url),
    "utf8",
  );
  const start = source.indexOf("\n    checks: {", source.indexOf("\n  product_location_restrictions: {"));
  return new Function(`return {${source.slice(start, source.indexOf("\n    },", start) + 7)}}`)().checks;
}

function renderedText(state) {
  const renderChecks = new Function(
    "Vue",
    compileDom(checksDescriptor.template.content, { mode: "function" }).code,
  )({
    ...Vue,
    resolveComponent: (name) => name,
    resolveDirective: () => ({}),
    withDirectives: (node) => node,
  });
  const text = [];
  const visit = (node) => {
    if (typeof node === "string") return text.push(node.trim());
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object" || node.type === Vue.Comment) return;
    visit(node.children);
    if (node.type !== "bdi" && typeof node.children?.default === "function") visit(node.children.default());
  };
  visit(renderChecks.call(state, state, []));
  return text.filter(Boolean);
}

test("each product type names the address its checkout compares with the rules", () => {
  const state = widget({});
  for (const [type, kind] of Object.entries({
    FILE: "file",
    VIRTUAL: "virtual",
    PHYSICAL: "physical",
    SERVICE: "service",
    SUBSCRIPTION: "service",
  })) {
    state.product = { id: 1, type };
    assert.equal(state.check_kind, kind);
  }

  // Only digital orders have the payment step; the others say that the card is not checked.
  const stripe = [gateway("Stripe", "stripe_usd")];
  for (const kind of ["file", "virtual"])
    assert.deepEqual([...locationChecks(kind, stripe).steps.map(({ icon }) => icon)].slice(0, 3), ["page", "receipt", "card"]);
  for (const kind of ["physical", "service"]) {
    const checks = locationChecks(kind, stripe);
    assert.equal(checks.card, null);
    assert.equal(checks.steps.length, 3);
    assert.ok(checks.note.title);
  }
});

test("only an active Stripe account turns the card check on", () => {
  assert.equal(locationChecks("file", [gateway("PayPal", "paypal_usd"), gateway("Stripe", "stripe_usd")]).card, "on");
  assert.equal(locationChecks("file", [gateway("PayPal", "paypal_usd")]).card, "off");
  assert.equal(locationChecks("file", []).card, "off");
  // A disabled account, or a service Selldone has turned off, never checks a card.
  assert.equal(locationChecks("file", [{ ...gateway("Stripe", "stripe_usd"), enable: false }]).card, "off");
  assert.equal(locationChecks("file", [gateway("Stripe", "stripe_usd", { enable: false })]).card, "off");
  assert.equal(locationChecks("file", null).card, "maybe");
});

test("payment methods show once per service, Stripe first, without cash methods", () => {
  const { methods } = locationChecks("file", [
    gateway("PayPal", "paypal_usd"),
    gateway("Cash on delivery", "cod_usd", { cod: true }),
    gateway("Cash", "cash_usd", { cash: true }),
    gateway("Stripe", "stripe_usd"),
    gateway("Stripe", "stripe_eur"),
  ]);
  assert.deepEqual([...methods.map(({ name, stripe }) => `${name}:${stripe}`)], ["Stripe:true", "PayPal:false"]);
});

test("vendors and staff without finance access never receive the shop's payment methods", () => {
  const state = widget({});
  const shop_gateways = [gateway("Stripe", "stripe_usd")];
  state.shop = { id: 1, countries: null, shop_gateways };
  assert.equal(state.visible_gateways, shop_gateways);
  state.readShopAccess = (region) => region !== "ACCOUNTING";
  assert.equal(state.visible_gateways, null);
  state.readShopAccess = () => true;
  state.$route = { params: { vendor_id: 5 }, matched: [{ meta: { vendor: true } }] };
  assert.equal(state.visible_gateways, null);
});

test("the section renders every state from the catalogs in both languages", () => {
  for (const locale of ["en", "fa"]) {
    const copy = checksCopy(locale);
    for (const kind of ["file", "virtual", "physical", "service"])
      for (const gateways of [null, [gateway("PayPal", "paypal_usd")], [gateway("Stripe", "stripe_usd")]]) {
        const state = locationChecks(kind, gateways, copy);
        // Closed, the guide is only its link.
        assert.deepEqual(renderedText(state), [copy.title]);
        state.open = true;
        const text = renderedText(state);
        const shows = (value) => text.includes(value);
        assert.ok(shows(copy.title));
        assert.equal(shows(copy.hold.title), state.card === "on");
        assert.equal(shows(copy.connect.button), state.card === "off");
        assert.equal(shows(copy.details.title), state.card === "on" || state.card === "maybe");
        assert.equal(shows(copy.methods.title), state.digital && !!gateways);
      }
  }
});

test("the section appears only while the product has its own locations", () => {
  const types = (state) => {
    const found = [];
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(visit);
      found.push(node.type);
      visit(node.children);
      if (typeof node.children?.default === "function") visit(node.children.default());
    };
    visit(render.call(state, state, []));
    return found;
  };
  assert.ok(!types(widget(null)).includes("b-product-location-checks"));
  assert.ok(types(widget({ DK: ["2100"] })).includes("b-product-location-checks"));
});

test("adding a list focuses Add a country once the country list has loaded", () => {
  const setup = (countries) => {
    const state = widget(null);
    const calls = { focus: 0, watchers: [], stopped: 0 };
    state.$store = { getters: { getCountries: countries } };
    state.$el = { querySelector: () => ({ focus: () => calls.focus++ }) };
    state.$watch = (getter, callback) => {
      calls.watchers.push(() => callback(getter()));
      return () => calls.stopped++;
    };
    return { state, calls };
  };

  const loaded = setup([{ alpha2: "DK" }]);
  loaded.state.setPostalLists(true);
  assert.equal(loaded.calls.focus, 1);
  assert.equal(loaded.calls.watchers.length, 0);

  const pending = setup(null);
  pending.state.setPostalLists(true);
  assert.equal(pending.calls.focus, 0); // The field is still disabled.
  pending.calls.watchers[0]();
  assert.equal(pending.calls.focus, 0); // Still empty: keep waiting.
  pending.state.$store.getters.getCountries = [{ alpha2: "DK" }];
  pending.calls.watchers[0]();
  assert.equal(pending.calls.focus, 1);
  assert.equal(pending.calls.stopped, 1);

  // Focus already moved to another field before the list loaded: leave it there.
  const busy = setup(null);
  const body = {};
  busy.state.$el.ownerDocument = { body, activeElement: { id: "other" } };
  busy.state.setPostalLists(true);
  busy.state.$store.getters.getCountries = [{ alpha2: "DK" }];
  busy.calls.watchers[0]();
  assert.equal(busy.calls.focus, 0);
});

test("English and Persian location copy have the same keys", () => {
  const block = (locale, marker, closing) => {
    const source = readFileSync(
      new URL(`../../../../../../translate/dashboard/${locale}.ts`, import.meta.url),
      "utf8",
    );
    const start = source.indexOf(marker);
    const end = source.indexOf(closing, start);
    return new Function(`return {${source.slice(start, end + closing.length)}}`)();
  };
  const copy = (locale) =>
    block(locale, "\n  product_location_restrictions: {", "\n  },").product_location_restrictions;
  // b_product_inventory.locations is the first `locations` block inside b_product_inventory.
  const inventory = (locale) => {
    const source = readFileSync(
      new URL(`../../../../../../translate/dashboard/${locale}.ts`, import.meta.url),
      "utf8",
    );
    const start = source.indexOf("\n    locations: {", source.indexOf("\n  b_product_inventory: {"));
    const end = source.indexOf("\n    },", start);
    return new Function(`return {${source.slice(start, end + 7)}}`)().locations;
  };
  const keys = (value, prefix = "") =>
    Object.entries(value).flatMap(([key, child]) =>
      typeof child === "object" ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
  const en = copy("en");
  assert.deepEqual(keys(copy("fa")).sort(), keys(en).sort());
  assert.deepEqual(keys(inventory("fa")).sort(), keys(inventory("en")).sort());
  assert.ok("unsaved" in inventory("en") && "help" in inventory("en").lists);
  for (const key of ["preview_include", "place_range", "row_prefix", "areas"])
    assert.ok(key in en.rules, key);
  for (const kind of ["postal", "range", "prefix"])
    assert.ok(`${kind}_hint` in en.rules, kind);
  for (const locale of ["en", "fa"]) {
    const { message } = copy(locale).rules;
    for (const key of ["include_hint", "exclude_hint", "seen_standard", "seen_digital", "seen_cart", "seen_include"])
      assert.ok(message[key], `${locale} ${key}`);
    // The dialog promises the text that the server sends when a rule has no message.
    const php = readFileSync(new URL(`../../../../../../../Backend/lang/${locale}/product_locations.php`, import.meta.url), "utf8");
    assert.equal(message.standard, php.match(/'unavailable' => '([^']+)'/)[1]);
  }
});

test("the rules editor and checks templates compile and their motion respects reduced motion", () => {
  for (const [source, { pathname }] of [[ruleDescriptor, ruleFile], [checksDescriptor, checksFile]]) {
    assert.deepEqual(
      compileTemplate({
        source: source.template.content,
        filename: pathname,
        id: "locations",
        transformAssetUrls: { includeAbsolute: true },
      }).errors,
      [],
    );
    assert.match(source.styles[0].content, /prefers-reduced-motion: reduce/);
  }
});

test("the scoped stylesheets compile without app-wide RTL or Smart invert rules", async () => {
  for (const [source, id] of [[ruleDescriptor, "rules"], [descriptor, "list"], [checksDescriptor, "checks"]]) {
    const { code, errors } = await compileStyleAsync({
      source: source.styles[0].content,
      filename: `${id}.scss`,
      id: `data-v-${id}`,
      scoped: true,
      preprocessLang: "scss",
    });
    assert.deepEqual(errors, []);
    // A bare `.v-locale--is-rtl {` or `.smart-invert {` rule would mirror or invert the whole app.
    assert.doesNotMatch(code, /(^|\})\s*\.(v-locale--is-rtl|smart-invert)\s*\{/m);
  }
});
