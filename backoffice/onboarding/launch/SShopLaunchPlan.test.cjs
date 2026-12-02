const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const Vue = require("vue");
const { renderToString } = require("vue/server-renderer");
const {
  parse,
  compileScript,
  compileTemplate,
  compileStyleAsync,
} = require("@vue/compiler-sfc");
const { JSDOM } = require("jsdom");
const ts = require("typescript");
const postcss = require("postcss");

const filename = path.join(__dirname, "SShopLaunchPlan.vue");

function evaluate(source, globals = {}) {
  const exports = {};
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  // Keep the caller's object so accessor globals stay live inside the sandbox.
  globals.exports = exports;
  vm.runInNewContext(result.outputText, globals);
  return exports;
}
const dictionaries = Object.fromEntries(
  ["en", "fa"].map((locale) => [
    locale,
    evaluate(
      readFileSync(
        path.resolve(
          __dirname,
          "../../../../translate/service/onboarding",
          locale + ".ts",
        ),
        "utf8",
      ),
    ).default,
  ]),
);
function translator(locale) {
  return (key, values = {}) => {
    const message = key.split(".").reduce((value, part) => value?.[part], {
      onboarding: dictionaries[locale],
    });
    if (typeof message !== "string") return key; // Same fallback as vue-i18n for an unknown key.
    return message.replace(/\{(\w+)\}/g, (_, name) =>
      name in values ? String(values[name]) : "",
    );
  };
}

function compile() {
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"), {
    filename,
  });
  assert.deepEqual(errors, []);
  const stub = (name) =>
    Vue.defineComponent({
      name,
      setup:
        (_, { slots }) =>
        () =>
          Vue.h("div", { "data-stub": name }, slots.default?.()),
    });
  const globals = {
    require: (module) => {
      if (module === "vue") return Vue;
      if (module === "@selldone/core-js/helper")
        return {
          ShopURLs: {
            MainShopUrl: (shop) => "https://store.example/" + shop.name,
          },
        };
      assert.ok(module.endsWith(".vue"), "Unexpected import " + module);
      // __esModule stops the transpiled default-import helper from wrapping the stub twice.
      return { __esModule: true, default: stub(path.basename(module, ".vue")) };
    },
  };
  for (const name of ["navigator", "localStorage", "window", "document"])
    Object.defineProperty(globals, name, {
      get: () => global[name],
      enumerable: true,
    });
  const script = compileScript(descriptor, { id: "launch-plan-test" });
  const template = compileTemplate({
    source: descriptor.template.content,
    filename,
    id: "launch-plan-test",
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.deepEqual(template.errors, []);
  const component = evaluate(script.content, globals).default;
  component.render = evaluate(template.code, globals).render;
  return { component, descriptor };
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const shopFixture = (values = {}) => ({
  id: 42,
  name: "demo",
  theme: { color_light: "#fff" },
  model: { id: 1 },
  shop_gateways: [{ gateway: { cod: false, cash: false, dir: false } }],
  warehouse: { location: { lat: 1 } },
  domains: [{ enable: false }],
  layout_summary: { mode: "standard" },
  ...values,
});
const richShop = () =>
  shopFixture({
    title: "Demo store",
    icon: "shops_logo.png",
    description: "Hand-made goods",
    model: "normal",
    theme: {
      color_light: "#111111",
      color_dark: "#222222",
      color_deep_dark: "#333333",
    },
    options: [
      { code: "types", value: ["PHYSICAL", "POS", "SERVICE"] },
      { code: "refund_policy", value: { enable: true, days: 14 } },
      { code: "gdpr", value: false },
    ],
    currencies: ["USD", "EUR"],
    shop_gateways: [
      { gateway: { name: "Stripe", icon: "stripe.png" } },
      { gateway: { name: "Stripe", icon: "stripe.png" } },
      { gateway: { name: "Cash on delivery", icon: "cod.png", cod: true } },
    ],
    warehouse: {
      location: { lat: 1 },
      city: "Berlin",
      state_code: "BE",
      country: "DE",
    },
    transportations: [{ enable: true }, { enable: false }],
    domains: [{ enable: true }, { enable: false }],
    restriction: "PUBLIC",
    layout_summary: {
      mode: "private",
      effective_mode: "private",
      name: "Atelier",
      version: "1.2.0",
    },
  });
const timeSeries = (totals = {}, products = 2) => ({
  totalOf: (key) => totals[key] || 0,
  lastDayData: () => ({ total_products_physical: products }),
});

function harness(
  t,
  {
    locale = "en",
    shop = shopFixture(),
    series = timeSeries(),
    ai = { active_connections: 1 },
    writeText,
    storage,
  } = {},
) {
  const { component } = compile();
  const dom = new JSDOM("<p></p>");
  const writes = [];
  const store = storage || new Map();
  const previous = {
    navigator: global.navigator,
    localStorage: global.localStorage,
    window: global.window,
    document: global.document,
  };
  Object.defineProperty(global, "navigator", {
    configurable: true,
    value: {
      clipboard: {
        writeText: (text) => (
          writes.push(text),
          (writeText || (async () => {}))(text)
        ),
      },
    },
  });
  global.localStorage =
    store instanceof Map
      ? {
          getItem: (k) => (store.has(k) ? store.get(k) : null),
          setItem: (k, v) => store.set(k, v),
        }
      : store;
  global.window = dom.window;
  global.document = dom.window.document;
  t.after(() => {
    Object.defineProperty(global, "navigator", {
      configurable: true,
      value: previous.navigator,
    });
    global.localStorage = previous.localStorage;
    global.window = previous.window;
    global.document = previous.document;
  });
  const state = Vue.reactive({
    ...component.data(),
    shop,
    timeSeries: series,
    aiConnection: ai,
    $t: translator(locale),
    $i18n: { locale },
    $router: {
      resolve: (to) => ({
        href:
          "/r/" +
          to.name +
          (to.query ? "?" + new URLSearchParams(to.query) : ""),
      }),
    },
    $refs: {},
    $nextTick: () => Promise.resolve(),
    $emit: () => {},
  });
  for (const [name, method] of Object.entries(component.methods))
    state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  const stops = Object.entries(component.watch).map(([name, definition]) =>
    Vue.watch(
      () => name.split(".").reduce((value, part) => value?.[part], state),
      (...args) =>
        (typeof definition === "function"
          ? definition
          : definition.handler
        ).apply(state, args),
      { flush: "sync" },
    ),
  );
  t.after(() => stops.forEach((stop) => stop()));
  component.created.call(state);
  return { state, writes, store, dom, component };
}

async function render(state, component, locale = "en", tab = null) {
  const root = tab
    ? {
        extends: component,
        created() {
          this.follow_next = false;
          this.tab = tab;
        },
      }
    : component;
  const app = Vue.createSSRApp(root, {
    shop: state.shop,
    timeSeries: state.timeSeries,
    aiConnection: state.aiConnection,
  });
  app.config.globalProperties.$t = translator(locale);
  app.config.globalProperties.$i18n = { locale };
  app.config.globalProperties.$router = state.$router;
  // CoreMixin's global image helper (installed app-wide by createComponents).
  app.config.globalProperties.getShopImagePath = (file) => "/img/" + file;
  app.config.warnHandler = (message) => {
    throw Error(message);
  };
  const failures = [];
  app.config.errorHandler = (error) => failures.push(error);
  for (const name of ["VBtn", "VIcon", "VTooltip"])
    app.component(
      name,
      Vue.defineComponent({
        inheritAttrs: false,
        setup:
          (_, { attrs, slots }) =>
          () =>
            Vue.h(
              name === "VIcon"
                ? "i"
                : name === "VTooltip"
                  ? "span"
                  : attrs.href
                    ? "a"
                    : "button",
              attrs,
              slots.default?.(),
            ),
      }),
    );
  const html = await renderToString(app);
  assert.deepEqual(failures, []);
  return new JSDOM(html).window.document;
}

test("styles compile, animations are finite and end within four seconds, reduced motion stops them", async () => {
  const { descriptor } = compile();
  for (const style of descriptor.styles) {
    const result = await compileStyleAsync({
      source: style.content,
      filename,
      id: "data-v-test",
      scoped: style.scoped,
      preprocessLang: style.lang,
    });
    assert.deepEqual(result.errors, []);
    assert.doesNotMatch(
      result.code,
      /^\.(smart-invert|v-locale--is-rtl)\s*\{/m,
      "no bare global rules",
    );
    const css = postcss.parse(result.code);
    let reduced = 0;
    css.walkDecls("animation", (declaration) => {
      if (declaration.value === "none") return;
      assert.doesNotMatch(declaration.value, /infinite/);
      const times = [
        ...declaration.value.matchAll(/(?<![\w-])([\d.]+)(ms|s)\b/g),
      ].map((m) => Number(m[1]) / (m[2] === "ms" ? 1000 : 1));
      const repeats = Number(declaration.value.match(/\s(\d+)\s*$/)?.[1] || 1);
      const [duration = 0, delay = 0] = times;
      assert.ok(delay + duration * repeats <= 4, declaration.value);
    });
    css.walkAtRules("media", (rule) => {
      if (/prefers-reduced-motion/.test(rule.params))
        rule.walkDecls("animation", () => reduced++);
    });
    assert.ok(reduced > 0, "reduced motion disables animations");
  }
});

test("EN/FA render five stages, twelve steps, the goal and one prompt with the shop number", async (t) => {
  for (const locale of ["en", "fa"]) {
    const { state, component } = harness(t, { locale });
    const document = await render(state, component, locale);
    assert.equal(
      document.querySelectorAll(".s-launch-plan__rail-stage").length,
      5,
    );
    assert.equal(document.querySelectorAll(".s-launch-plan__row").length, 12);
    assert.equal(document.querySelectorAll(".s-launch-plan__node").length, 12);
    const prompt = document.querySelector(".s-launch-plan__prompt").textContent;
    assert.match(prompt, /#42/);
    assert.doesNotMatch(prompt, /[{}]/);
    for (const link of document.querySelectorAll(
      ".s-launch-plan__link[href], .s-launch-plan__next-link",
    )) {
      assert.equal(link.getAttribute("target"), "_blank");
      assert.equal(link.getAttribute("rel"), "noopener noreferrer");
    }
    assert.doesNotMatch(
      document.body.textContent,
      /onboarding\.modern\.plan/,
      "every key is translated in " + locale,
    );
  }
});

test("each step reads top to bottom in EN/FA: today, the AI prompt, then the editor", async (t) => {
  for (const locale of ["en", "fa"]) {
    const { state, component } = harness(t, { locale, shop: richShop() });
    for (const step of state.steps) {
      const document = await render(state, component, locale, step.id);
      const detail = document.querySelector(".s-launch-plan__detail");
      assert.equal(
        detail.querySelector(".s-launch-plan__ways-grid, .s-launch-plan__way"),
        null,
        "no side-by-side cards",
      );
      // The order on the page: header, today (not for the AI step), AI prompt, editor, pager.
      const order = [
        ...detail.querySelectorAll(
          ":scope > header, :scope > .s-launch-plan__today, :scope > .s-launch-plan__ai, :scope > .s-launch-plan__native, :scope > .s-launch-plan__pager",
        ),
      ].map(
        (node) => node.className.replace("s-launch-plan__", "").split(" ")[0],
      );
      assert.deepEqual(
        order,
        [
          "detail-header",
          ...(step.prompt_only ? [] : ["today"]),
          "ai",
          ...(step.editor ? ["native"] : []),
          "pager",
        ],
        step.id,
      );
      // No filled button of the plan's own: the prompt is copied by an icon button.
      for (const node of detail.querySelectorAll(
        ":scope > :not(.s-launch-plan__native) .sd-modern-button--primary",
      ))
        assert.fail(step.id + " has a filled button: " + node.textContent);
      assert.ok(
        detail.querySelector(
          ".s-launch-plan__ai .s-launch-plan__copy[aria-label]",
        ),
      );
      // Time, rule and tags are plain text; the team link is quiet and absent when connecting the agent.
      assert.equal(
        detail.querySelectorAll(".s-launch-plan__expert").length,
        step.prompt_only ? 0 : 2,
      );
      assert.equal(
        !!detail.querySelector(".s-launch-plan__mark"),
        !!step.manual && step.complete !== true,
        "manual steps are marked beside their rule",
      );
      const today = detail.querySelector(".s-launch-plan__today");
      if (today) {
        assert.ok(today.querySelector(".s-launch-plan__today-links a[href]"));
        assert.doesNotMatch(
          today.textContent,
          /onboarding\.modern\.plan/,
          `${locale}.${step.id} state is translated`,
        );
      }
      assert.equal(
        !!document.querySelector(".s-launch-plan__offer"),
        step.id === "layout",
        "the free-layout offer belongs to the custom layout step",
      );
      // Previous and Next are the same quiet text links, with a short form for phones.
      const pager = [
        ...document.querySelectorAll(".s-launch-plan__pager > button"),
      ];
      assert.ok(pager.length >= 1);
      assert.ok(
        pager.every((item) => item.className === "s-launch-plan__pager-link"),
      );
      assert.ok(pager[0].querySelector(".s-launch-plan__pager-short"));
      assert.match(
        document.querySelector(".s-launch-plan__pager-position").textContent,
        /12/,
      );
    }
    const document = await render(state, component, locale, "brand");
    assert.equal(
      document
        .querySelector(".s-launch-plan__identity img")
        .getAttribute("src"),
      "/img/shops_logo.png",
    );
    assert.equal(
      document.querySelectorAll(".s-launch-plan__swatches i").length,
      3,
    );
    for (const removed of [
      ".s-launch-plan__cards",
      ".s-launch-plan__services",
      ".s-launch-plan__footer",
      ".s-launch-plan__manual",
    ])
      assert.equal(document.querySelector(removed), null, removed);
  }
});

test("the goal is one black pill with one icon holder; Next up is a dark card with its own buttons", async (t) => {
  const { state, component } = harness(t, {
    series: timeSeries({ sell_products_physical: 2 }),
  });
  const document = await render(state, component);
  const pill = document.querySelector(".s-launch-plan__goal-pill");
  assert.equal(pill.querySelectorAll(".s-launch-plan__goal-icon").length, 1);
  assert.equal(
    pill.querySelectorAll("[data-stub='SLaunchPlanIcon']").length,
    1,
  );
  assert.equal(pill.querySelector("strong").textContent, "First sale");
  assert.match(
    pill.textContent,
    /Sales in this period/,
    "the reached state is announced",
  );
  const next = document.querySelector(".s-launch-plan__next");
  assert.ok(next.querySelector(".s-launch-plan__next-primary"));
  assert.equal(
    next.querySelector(".sd-modern-button--primary"),
    null,
    "the dark card is counter-inverted itself; the shared primary inversion would flip it again",
  );
  // The copy action is one icon button: its size never depends on a label.
  const copy = next.querySelector(".s-launch-plan__next-copy");
  assert.equal(copy.getAttribute("aria-label"), "Copy the AI prompt");
  assert.equal(
    copy.querySelector("i, [data-stub='SLaunchPlanIcon']") !== null,
    true,
  );
  assert.doesNotMatch(
    [...copy.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent)
      .join("")
      .trim(),
    /\S/,
    "no visible label inside the copy button",
  );
  await state.copyPrompt(state.next_step, "hero");
  assert.equal(state.copyLabel(state.next_step, "hero"), "Prompt copied");
});

test("every stage gets the same column: label, its own bar and its step group", async (t) => {
  const { state, component } = harness(t);
  const document = await render(state, component);
  const columns = [
    ...document.querySelectorAll(
      ".s-launch-plan__track > .s-launch-plan__track-stage",
    ),
  ];
  assert.equal(columns.length, 5);
  for (const column of columns) {
    assert.ok(
      column.querySelector(
        ".s-launch-plan__stage-label .s-launch-plan__stage-count",
      ),
    );
    assert.equal(
      column
        .querySelector(".s-launch-plan__stage-bar")
        .getAttribute("aria-hidden"),
      "true",
    );
    assert.ok(column.querySelectorAll(".s-launch-plan__node").length >= 2);
  }
  assert.equal(
    document.querySelector(".s-launch-plan__bar"),
    null,
    "no separate full-width bar with uneven segments",
  );
  // The goal sits with the heading, the fast track beside the columns.
  assert.ok(
    document.querySelector(
      ".s-launch-plan__hero-head .s-launch-plan__goal-pill",
    ),
  );
  assert.equal(document.querySelector(".s-launch-plan__next-why"), null);
});

test("every step has its copy in both languages and prompts never ask for account keys", () => {
  for (const locale of ["en", "fa"]) {
    const steps = dictionaries[locale].modern.plan.steps;
    assert.deepEqual(Object.keys(steps).sort(), [
      "ai",
      "brand",
      "catalog",
      "domain",
      "launch",
      "layout",
      "model",
      "payments",
      "policies",
      "products",
      "shipping",
      "test",
    ]);
    for (const [id, step] of Object.entries(steps)) {
      for (const key of ["title", "why", "time", "rule", "prompt", "now"])
        assert.ok(step[key], `${locale}.${id}.${key}`);
      assert.match(
        step.prompt,
        /\{shop\}/,
        `${locale}.${id} prompt names the shop`,
      );
    }
  }
  assert.match(
    dictionaries.en.modern.plan.steps.payments.prompt,
    /I will enter any account keys myself/,
  );
  assert.match(
    dictionaries.en.modern.plan.steps.layout.prompt,
    /github\.com\/selldone\/storefront/,
  );
});

test("done signals come from shop data; unknown AI status is not counted as done", (t) => {
  const { state } = harness(t, {
    shop: shopFixture({
      domains: [{ enable: true }],
      layout_summary: { mode: "official" },
    }),
    series: timeSeries({
      order_physical_checkout: 1,
      sell_products_physical: 3,
    }),
    ai: null,
  });
  const done = Object.fromEntries(
    state.steps.map((step) => [step.id, step.complete]),
  );
  assert.deepEqual(plain(done), {
    ai: null,
    model: true,
    brand: true,
    layout: true,
    products: true,
    catalog: false,
    payments: true,
    shipping: true,
    policies: false,
    domain: true,
    test: true,
    launch: false,
  });
  assert.equal(state.signals.sales, true);
  assert.equal(state.required_steps.length, 10);
  assert.deepEqual(
    plain(state.steps.filter((step) => step.optional).map((step) => step.id)),
    ["layout", "catalog"],
    "optional steps never count toward the required total",
  );
  assert.deepEqual(
    plain(
      state.stages.map((stage) => [
        stage.id,
        stage.steps.map((step) => step.number),
      ]),
    ),
    [
      ["build", [1, 2]],
      ["design", [3, 4]],
      ["catalog", [5, 6]],
      ["paid", [7, 8, 9]],
      ["launch", [10, 11, 12]],
    ],
  );
  assert.equal(state.next_step.id, "ai");
  assert.equal(state.stepMeta(state.steps[0]), "Not checked");

  const empty = harness(t, {
    shop: shopFixture({
      theme: {},
      model: null,
      shop_gateways: [{ gateway: { cod: true } }],
      warehouse: {},
    }),
    series: timeSeries({}, 0),
  });
  assert.deepEqual(
    plain(
      empty.state.steps
        .filter((step) => step.complete === true)
        .map((step) => step.id),
    ),
    ["ai"],
  );
  assert.equal(empty.state.signals.sales, false);
});

test("each step's state panel reads the shop and the time series", (t) => {
  const { state } = harness(t, {
    shop: richShop(),
    series: timeSeries({ order_physical_checkout: 1234, categories_add: 3 }, 7),
  });
  const facts = (id) => {
    state.tab = id;
    return Object.fromEntries(
      plain(state.now_facts).map((fact) => [fact.label, fact.value]),
    );
  };
  assert.deepEqual(facts("ai"), { "Active connections": "1" });
  assert.deepEqual(facts("model"), {
    Model: "business_model.modern.models.normal.title",
    "You sell": "global.product_types.physical, global.product_types.service",
  });
  state.tab = "brand";
  assert.deepEqual(plain(state.now_facts[0].colors), [
    "#111111",
    "#222222",
    "#333333",
  ]);
  assert.deepEqual(facts("layout"), {});
  assert.equal(state.layout_summary.label, "domain_layouts.private · v1.2.0");
  assert.deepEqual(facts("products"), {
    Products: "7",
    "By type": "global.product_types.physical 7",
  });
  assert.deepEqual(facts("catalog"), {
    "Products to organize": "7",
    "Categories added in this period": "3",
  });
  assert.deepEqual(facts("payments"), {
    "Online gateways": "2",
    "Other payment methods": "1",
    Currencies: "USD, EUR",
  });
  assert.deepEqual(
    plain(state.now_facts[0].logos.map((gateway) => gateway.name)),
    ["Stripe"],
    "one logo per provider",
  );
  assert.deepEqual(facts("shipping"), {
    "Ships from": "Berlin, BE, DE",
    "Active delivery methods": "1",
  });
  assert.deepEqual(facts("policies"), {
    Returns: "Within 14 days",
    "GDPR consent": "Off",
  });
  assert.deepEqual(facts("domain"), {
    "Store address": "https://store.example/demo",
    "Custom domains": "1 of 2 enabled",
  });
  assert.deepEqual(facts("test"), { "Checkouts in this period": "1,234" });
  assert.deepEqual(facts("launch"), {
    Visibility: "shop_privacy.nav.public",
    "Items sold in this period": "0",
  });

  const bare = harness(t, {
    shop: shopFixture({ model: null, warehouse: {}, theme: {} }),
    ai: null,
  });
  bare.state.tab = "ai";
  assert.equal(bare.state.now_facts[0].value, "Not checked");
  bare.state.tab = "model";
  assert.deepEqual(plain(bare.state.now_facts.map((fact) => fact.value)), [
    "Not set",
    "Not set",
  ]);
  bare.state.tab = "shipping";
  assert.equal(bare.state.now_facts[0].value, "Not set");
  bare.state.tab = "brand";
  assert.equal(bare.state.now_facts[0].value, "Not set");
});

test("the open step follows the next step until the user chooses one", (t) => {
  const { state } = harness(t, { ai: null });
  assert.equal(state.tab, "ai");
  state.aiConnection = { active_connections: 2 };
  assert.equal(
    state.tab,
    "catalog" === state.next_step.id ? "catalog" : state.next_step.id,
  );
  assert.equal(state.tab, "policies");
  state.openStep("domain");
  state.aiConnection = { active_connections: 0 };
  assert.equal(state.next_step.id, "ai");
  assert.equal(state.tab, "domain", "a chosen step stays open");
});

test("manual marks complete a step, persist per shop and survive blocked storage", (t) => {
  const { state, store } = harness(t);
  assert.equal(state.next_step.id, "policies");
  state.toggleMark("policies");
  assert.equal(
    state.steps.find((step) => step.id === "policies").complete,
    true,
  );
  assert.deepEqual(JSON.parse(store.get("shop:42-launch-plan")), ["policies"]);
  assert.equal(state.next_step.id, "domain");
  state.toggleMark("policies");
  assert.equal(
    state.steps.find((step) => step.id === "policies").complete,
    false,
  );
  // Marks cannot complete steps that have a server check.
  store.set("shop:42-launch-plan", JSON.stringify(["domain", 5, "launch"]));
  state.loadMarks();
  assert.deepEqual(plain(state.marks), ["domain", "launch"]);
  assert.equal(
    state.steps.find((step) => step.id === "domain").complete,
    false,
  );

  const blocked = harness(t, {
    storage: {
      getItem() {
        throw Error("blocked");
      },
      setItem() {
        throw Error("blocked");
      },
    },
  });
  assert.deepEqual(plain(blocked.state.marks), []);
  blocked.state.toggleMark("launch");
  assert.equal(
    blocked.state.steps.find((step) => step.id === "launch").complete,
    true,
  );
});

test("copy writes the exact prompt; a refused clipboard selects the prompt instead", async (t) => {
  const ok = harness(t);
  const step = ok.state.next_step;
  await ok.state.copyPrompt(step, "hero");
  assert.deepEqual(plain(ok.writes), [ok.state.promptOf(step)]);
  assert.match(ok.writes[0], /^Use the Selldone MCP for my shop #42\./);
  assert.equal(ok.state.copied("hero", step), true);
  ok.state.openStep("domain");
  assert.equal(
    ok.state.copied("hero", step),
    false,
    "changing step resets copy feedback",
  );

  const refused = harness(t, {
    writeText: async () => {
      throw Error("denied");
    },
  });
  const node = refused.dom.window.document.querySelector("p");
  node.textContent = "prompt text";
  refused.state.$refs.promptText = node;
  refused.state.openStep("domain");
  await refused.state.copyPrompt(
    refused.state.steps.find((item) => item.id === "test"),
    "hero",
  );
  assert.equal(
    refused.state.tab,
    "test",
    "the failed step opens so its prompt is visible",
  );
  assert.equal(refused.state.copy_state, "failed");
  assert.equal(refused.dom.window.getSelection().toString(), "prompt text");
});

test("links open their real routes in a new tab", (t) => {
  const { state } = harness(t);
  const policies = state.steps.find((step) => step.id === "policies");
  assert.deepEqual(
    plain(policies.links).map((link) => link.to.name),
    ["BPageShopPagesTerms", "BPageShopPagesPrivacy"],
  );
  assert.deepEqual(plain(state.linkTarget(policies.links[0])), {
    href: "/r/BPageShopPagesTerms",
    target: "_blank",
    rel: "noopener noreferrer",
  });
  const test_step = state.steps.find((step) => step.id === "test");
  assert.equal(
    state.linkTarget(test_step.links[0]).href,
    "https://store.example/demo",
  );
  assert.equal(
    state.linkTarget({ to: state.packages_route }).href,
    "/r/BPageShopDashboard?dashboard=setup-packages",
  );
});
