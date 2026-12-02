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

function compile(file = filename) {
  const { descriptor, errors } = parse(readFileSync(file, "utf8"), {
    filename: file,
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
            MainShopUrl: (shop) => {
              const primary = shop.domains?.find((domain) => domain.primary);
              return primary ? `https://${primary.domain}` : "https://store.example/" + shop.name;
            },
          },
        };
      if (module === "./shopLaunchSetup")
        return evaluate(readFileSync(path.join(__dirname, "shopLaunchSetup.ts"), "utf8"));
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
    filename: file,
    id: "launch-plan-test",
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.deepEqual(template.errors, []);
  const component = evaluate(script.content, globals).default;
  component.render = evaluate(template.code, globals).render;
  return { component, descriptor };
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const gateway = (name, type, currency, shop = {}, provider = {}) => ({
  enable: true,
  livemode: true,
  ...shop,
  gateway: { name, type, currency, enable: true, ...provider },
});
const shopFixture = (values = {}) => ({
  id: 42,
  name: "demo",
  icon: "demo.png",
  active: true,
  restriction: "PUBLIC",
  theme: { color_light: "#fff" },
  model: { id: 1 },
  catalog_summary: { products: { PHYSICAL: 2 }, categories: 0 },
  currencies: ["USD"],
  shop_gateways: [gateway("Stripe", "online", "USD")],
  warehouse: { location: { lat: 1, lng: 1 }, address: "1 Main Street" },
  transportations: [{ enable: true, type: "Pickup" }],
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
    catalog_summary: { products: { PHYSICAL: 7 }, categories: 3 },
    currencies: ["USD", "EUR"],
    shop_gateways: [
      gateway("Stripe", "online", "USD", {}, { icon: "stripe.png" }),
      gateway("Stripe", "online", "EUR", {}, { icon: "stripe.png" }),
      gateway("Cash on delivery", "cod", "USD", {}, { icon: "cod.png" }),
    ],
    warehouse: {
      title: "Main warehouse",
      location: { lat: 1, lng: 1 },
      address: "1 Main Street",
      city: "Berlin",
      state_code: "BE",
      country: "DE",
    },
    transportations: [
      { enable: true, type: "Post", title: "UPS | within 5 days" },
      { enable: false, type: "Pickup" },
    ],
    domains: [
      { domain: "shop.example", enable: true, approved: true, ssl: true, primary: true },
      { domain: "old.example", enable: false },
    ],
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
    hash = "",
  } = {},
) {
  const { component } = compile();
  const dom = new JSDOM("<p></p>");
  const writes = [];
  const replaces = [];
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
    // CoreMixin's global image helper, as in render().
    getShopImagePath: (file) => "/img/" + file,
    $route: { hash, query: { dashboard: "setup" } },
    $router: {
      resolve: (to) => ({
        href:
          "/r/" +
          to.name +
          (to.query ? "?" + new URLSearchParams(to.query) : ""),
      }),
      // Like vue-router: the replaced location becomes the current route.
      replace: (to) => {
        replaces.push(to);
        state.$route = { ...state.$route, ...to };
      },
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
  return { state, writes, store, dom, component, replaces };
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
  app.config.globalProperties.$route = state.$route;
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
  for (const file of ["SShopLaunchPlan.vue", "SLaunchPlanScene.vue"])
    for (const style of compile(path.join(__dirname, file)).descriptor.styles) {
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
        const repeats = Number(
          declaration.value.match(/\s(\d+)\s*$/)?.[1] || 1,
        );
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

test("each step reads top to bottom in EN/FA: a picture of today, then one connected path", async (t) => {
  for (const locale of ["en", "fa"]) {
    const { state, component } = harness(t, { locale, shop: richShop() });
    for (const step of state.steps) {
      const document = await render(state, component, locale, step.id);
      const detail = document.querySelector(".s-launch-plan__detail");
      const order = [
        ...detail.querySelectorAll(
          ":scope > header, :scope > .s-launch-plan__today, :scope > .s-launch-plan__path, :scope > .s-launch-plan__native, :scope > .s-launch-plan__pager",
        ),
      ].map(
        (node) => node.className.replace("s-launch-plan__", "").split(" ")[0],
      );
      assert.deepEqual(
        order,
        ["detail-header", "today", "path", "pager"],
        step.id,
      );
      for (const removed of [
        ".s-launch-plan__ways-grid",
        ".s-launch-plan__facts",
        ".s-launch-plan__offer",
        ".s-launch-plan__manual",
      ])
        assert.equal(detail.querySelector(removed), null, removed);
      // No filled button of the plan's own: the prompt is copied by an icon button.
      for (const node of detail.querySelectorAll(
        ":scope > :not(.s-launch-plan__native) .sd-modern-button--primary",
      ))
        assert.fail(step.id + " has a filled button: " + node.textContent);
      // Connecting the agent: the path is the embedded guide, with no prompt branch of its own.
      assert.equal(
        !!detail.querySelector(
          ".s-launch-plan__path [data-stub='ShopOnboardingAiTab']",
        ),
        step.id === "ai",
      );
      assert.equal(
        !!detail.querySelector(
          ".s-launch-plan__point--ai .s-launch-plan__copy[aria-label]",
        ),
        step.id !== "ai",
      );
      assert.doesNotMatch(
        detail.textContent,
        /onboarding\.modern\.plan/,
        `${locale}.${step.id} is translated`,
      );
      // One link at most per destination page.
      const links = [
        ...detail.querySelectorAll(".s-launch-plan__point a[href]"),
      ].map((link) => link.getAttribute("href"));
      assert.equal(new Set(links).size, links.length, step.id);
      if (!step.prompt_only) {
        assert.ok(links.length >= 1, step.id + " links to where it changes");
        assert.ok(
          detail.querySelector(
            ".s-launch-plan__today [data-stub='SLaunchPlanScene']",
          ),
        );
        assert.ok(detail.querySelector(".s-launch-plan__today h4").textContent);
      }
      assert.equal(
        detail.querySelectorAll(".s-launch-plan__expert").length,
        step.prompt_only ? 0 : 2,
      );
      assert.equal(
        !!detail.querySelector(".s-launch-plan__mark"),
        !!step.manual && step.complete !== true,
        "manual steps are marked beside their rule",
      );
      // Previous and Next are the same quiet text links, with a short form for phones.
      const pager = [
        ...document.querySelectorAll(".s-launch-plan__pager > button"),
      ];
      assert.ok(pager.length >= 1);
      assert.ok(
        pager.every((item) => item.className === "s-launch-plan__pager-link"),
      );
      assert.match(
        document.querySelector(".s-launch-plan__pager-position").textContent,
        /12/,
      );
    }
  }
});

test("every picture renders from real data, hidden from screen readers", async (t) => {
  const { component: scene } = compile(
    path.join(__dirname, "SLaunchPlanScene.vue"),
  );
  for (const locale of ["en", "fa"]) {
    const { state } = harness(t, {
      locale,
      shop: richShop(),
      series: timeSeries({ order_physical_checkout: 3, categories_add: 2 }, 7),
    });
    const types = new Set();
    for (const step of state.steps) {
      state.tab = step.id;
      types.add(state.view.scene.type);
      const app = Vue.createSSRApp(scene, { scene: plain(state.view.scene) });
      app.config.warnHandler = (message) => {
        throw Error(step.id + ": " + message);
      };
      const html = await renderToString(app);
      const root = new JSDOM(html).window.document.body.firstElementChild;
      assert.equal(root.getAttribute("aria-hidden"), "true", step.id);
      assert.ok(root.textContent.trim() || root.querySelector("img"), step.id);
      assert.doesNotMatch(
        root.textContent,
        /onboarding\.|undefined|NaN/,
        step.id,
      );
    }
    assert.deepEqual([...types].sort(), [
      "agent",
      "checkout",
      "flow",
      "funnel",
      "layout",
      "live",
      "route",
      "rows",
      "shelf",
      "storefront",
    ]);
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
  assert.equal(pill.querySelector(".s-launch-plan__check"), null);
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
      if (id !== "ai")
        assert.ok(
          Object.keys(step.nodes || {}).length,
          `${locale}.${id} has its path`,
        );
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
      domains: [{ enable: true, approved: true, ssl: true }],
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
    test: false,
    launch: false,
  });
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
      shop_gateways: [gateway("COD", "cod", "USD")],
      catalog_summary: { products: {}, categories: 0 },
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
});

test("each step's picture, sentence and path read the shop and the time series", (t) => {
  const { state } = harness(t, {
    shop: richShop(),
    series: timeSeries({ order_physical_checkout: 1234, categories_add: 3 }, 7),
  });
  const view = (id) => {
    state.tab = id;
    return plain(state.view);
  };
  const points = (id) =>
    view(id).nodes.map((point) => [
      point.title,
      point.state,
      point.done,
      point.link?.key || null,
    ]);

  const agent = view("ai");
  assert.equal(agent.title, "Your AI agent is connected");
  assert.deepEqual(agent.progress, { done: 3, total: 4 });
  assert.equal(agent.scene.connected, true);
  assert.equal(agent.scene.status, "Connected · 1 active");
  assert.equal(agent.scene.store, "Demo store");
  assert.equal(agent.scene.tools.length, 4);
  assert.deepEqual(agent.nodes, [], "the embedded guide is its path");

  const model = view("model");
  assert.equal(model.title, "business_model.modern.models.normal.title");
  assert.equal(model.text, "business_model.modern.models.normal.description");
  assert.deepEqual(
    model.scene.nodes.map((node) => node.label),
    ["Your store", "Customers"],
  );
  assert.deepEqual(points("model"), [
    [
      "Choose how you sell",
      "business_model.modern.models.normal.title",
      true,
      "business_model",
    ],
    [
      "Choose what you sell",
      "global.product_types.physical, global.product_types.service",
      true,
      null,
    ],
  ]);

  const brand = view("brand");
  assert.equal(brand.title, "Demo store");
  assert.equal(brand.scene.logo, "/img/shops_logo.png");
  assert.deepEqual(brand.scene.colors, ["#111111", "#222222", "#333333"]);
  assert.deepEqual(points("brand"), [
    [
      "Add your store name and logo",
      "Demo store, with your logo",
      true,
      "store_info",
    ],
    ["Pick your brand colors", "3 brand colors set", true, "theme"],
  ]);

  const layout = view("layout");
  assert.equal(layout.title, "Your store uses Atelier");
  assert.equal(layout.scene.custom, true);
  assert.deepEqual(
    points("layout").map((point) => point[3]),
    [null, null, "layout"],
  );

  assert.deepEqual(points("products"), [
    ["Add your products", "7 products", true, "products"],
  ]);
  assert.deepEqual(view("products").scene.items, [
    { label: "global.product_types.physical", count: "7" },
  ]);
  assert.deepEqual(points("catalog"), [
    [
      "Group your products into categories",
      "3 categories",
      false,
      "categories",
    ],
  ]);

  const payments = view("payments");
  assert.equal(payments.title, "Live online gateways (2) · Other methods (1)");
  assert.equal(payments.text, "Live checkout methods are enabled in 2 currencies.");
  assert.deepEqual(
    payments.scene.rows.map((row) => row.name),
    ["Stripe", "Cash on delivery"],
    "one logo per provider",
  );
  assert.deepEqual(points("payments"), [
    ["Choose your currencies", "USD, EUR", true, "currencies"],
    ["Enable a live online payment gateway", "2 live", true, "gateways"],
    ["Add offline payment methods", "1 on", true, null],
  ]);

  const shipping = view("shipping");
  assert.equal(
    shipping.title,
    "Warehouse in Berlin, BE, DE · Active delivery methods (1)",
  );
  assert.deepEqual(shipping.scene.methods, ["UPS · within 5 days"]);
  assert.deepEqual(points("shipping"), [
    [
      "Set where you ship from",
      "Main warehouse · Berlin, BE, DE",
      true,
      "warehouse",
    ],
    ["Add delivery methods", "1 active", true, "shipping"],
  ]);

  assert.equal(
    view("policies").title,
    "Customers can return orders within 14 days",
  );
  assert.deepEqual(points("policies"), [
    ["Set your return policy", "Within 14 days", true, null],
    [
      "Publish your terms page",
      "Mark this step done once it's published.",
      false,
      "terms",
    ],
    [
      "Publish your privacy page",
      "Mark this step done once it's published.",
      false,
      "privacy",
    ],
  ]);

  assert.equal(view("domain").title, "shop.example");
  assert.deepEqual(points("domain"), [
    ["Connect your own domain", "1 of 2 connected", true, "domain"],
  ]);
  assert.equal(view("test").title, "Checkout starts this period (1,234)");
  assert.deepEqual(
    points("test").map((point) => point[3]),
    ["open_store", "orders"],
  );
  assert.equal(view("launch").title, "Your store is shop_privacy.nav.public");
  assert.deepEqual(
    points("launch").map((point) => [point[2], point[3]]),
    [
      [true, "visibility"],
      [false, "discount"],
    ],
  );

  // Missing data says so instead of inventing values.
  const bare = harness(t, {
    shop: shopFixture({
      model: null,
      warehouse: {},
      theme: {},
      currencies: [],
      catalog_summary: { products: {}, categories: 0 },
    }),
    series: timeSeries({}, 0),
    ai: null,
  });
  bare.state.tab = "model";
  bare.state.tab = "ai";
  assert.equal(bare.state.view.title, "Your AI connection isn't checked yet");
  assert.equal(bare.state.view.scene.status, "Not checked yet");
  assert.deepEqual(plain(bare.state.view.progress), { done: 0, total: 4 });
  bare.state.tab = "model";
  assert.equal(bare.state.view.title, "No business model yet");
  assert.equal(bare.state.view.nodes[0].state, "Not set");
  bare.state.tab = "shipping";
  assert.equal(bare.state.view.title, "No warehouse address yet");
  bare.state.tab = "products";
  assert.equal(bare.state.view.title, "No products of your own yet");
  bare.state.tab = "payments";
  assert.equal(
    bare.state.view.text,
    "No live checkout method is enabled for your store currencies.",
  );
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

test("the live catalog and enabled gateways drive the rendered progress", async (t) => {
  const { state, component } = harness(t, {
    shop: shopFixture({
      catalog_summary: null,
      currencies: ["USD"],
      shop_gateways: [
        gateway("Cash", "cash", "USD", { livemode: false }),
        gateway("COD", "cod", "USD", { enable: false }),
        gateway("Disabled Stripe", "online", "USD", { enable: false }),
        gateway("Sandbox Stripe", "online", "USD", { livemode: false }),
        gateway("Disabled provider", "online", "USD", {}, { enable: false }),
        gateway("Another currency", "online", "EUR"),
        { enable: true, livemode: true },
      ],
    }),
    series: timeSeries({ order_physical_checkout: 99 }, 12),
  });
  const step = (id) => state.steps.find((item) => item.id === id);
  state.openStep("products");
  assert.equal(step("products").complete, null);
  assert.equal(state.view.title, "Current setup status unavailable");
  state.shop.catalog_summary = { products: { PHYSICAL: 6, SUBSCRIPTION: 1 }, categories: 2 };
  state.timeSeries = timeSeries({}, 0);
  assert.equal(step("products").complete, true);
  assert.equal(state.view.title, "7 products");
  state.shop.catalog_summary = null;
  assert.equal(step("products").complete, null);

  state.openStep("payments");
  assert.equal(step("payments").complete, false);
  const html = await render(state, component);
  assert.match(html.querySelector(".s-launch-plan__today").textContent, /Live online gateways \(0\) · Other methods \(1\)/);
  assert.deepEqual(plain(state.view.scene.rows), []);
  assert.equal(state.view.nodes[1].done, false);
  assert.equal(state.view.nodes[2].done, true);
  state.shop.shop_gateways.push(gateway("Stripe", "online", "USD"));
  assert.equal(step("payments").complete, true);
  assert.deepEqual(plain(state.view.scene.rows), [{ name: "Stripe", logo: "" }]);
  assert.deepEqual(plain(state.pathProgress(state.view)), { done: 2, total: 2 });
});

test("shipping, domain, test orders and launch use their own completion evidence", (t) => {
  const { state } = harness(t, {
    shop: shopFixture({
      transportations: [{ enable: false, type: "Pickup" }],
      domains: [
        { domain: "pending.example", primary: true, enable: true, approved: false, ssl: true },
        { domain: "no-https.example", enable: true, approved: true, ssl: false },
        { domain: "broken-https.example", enable: true, approved: true, ssl: true, error: "Unavailable" },
      ],
    }),
    series: timeSeries({ order_physical_checkout: 8 }),
  });
  const step = (id) => state.steps.find((item) => item.id === id).complete;
  assert.equal(step("shipping"), false);
  state.shop.transportations[0].enable = true;
  assert.equal(step("shipping"), true);
  state.shop.model = "marketplace";
  state.shop.marketplace = { mode: "Direct" };
  assert.equal(step("shipping"), false);
  state.shop.transportations[0].marketplace = true;
  assert.equal(step("shipping"), true);
  state.shop.warehouse.location.lng = null;
  assert.equal(step("shipping"), false);
  state.shop.catalog_summary = { products: { FILE: 2 }, categories: 0 };
  state.openStep("shipping");
  assert.equal(step("shipping"), true);
  assert.equal(state.view.title, "No shipping needed");
  assert.deepEqual(plain(state.pathProgress(state.view)), { done: 0, total: 0 });

  state.openStep("domain");
  assert.equal(step("domain"), false);
  assert.equal(state.view.title, "https://store.example/demo");
  assert.equal(state.store_url, "https://store.example/demo");
  state.shop.domains.push({ domain: "external.example", enable: true, approved: true, externally_hosted: true });
  assert.equal(step("domain"), true);
  assert.equal(state.view.title, "external.example");
  assert.equal(state.view.scene.rows[0].label, "https://store.example/demo");

  assert.equal(step("test"), false);
  state.toggleMark("test");
  assert.equal(step("test"), true);
  state.openStep("launch");
  state.toggleMark("launch");
  assert.equal(step("launch"), true);
  assert.equal(state.view.nodes[1].done, false);
  state.shop.active = false;
  assert.equal(step("launch"), false);
  assert.equal(state.view.nodes[0].done, false);
});

test("the URL hash opens its step, and every step the user picks is written to it", (t) => {
  const { state, replaces } = harness(t, { hash: "#payments" });
  assert.equal(state.tab, "payments", "a shared link opens its step");
  state.aiConnection = { active_connections: 0 };
  assert.equal(state.next_step.id, "ai");
  assert.equal(state.tab, "payments", "late data does not move a linked step");
  assert.deepEqual(plain(replaces), [], "loading never rewrites the URL");

  state.openStep("domain");
  assert.deepEqual(plain(replaces), [
    { query: { dashboard: "setup" }, hash: "#domain" },
  ]);
  state.openStep("domain");
  assert.equal(replaces.length, 1, "the open step is not written twice");
  state.openStep("learning");
  assert.equal(state.$route.hash, "#learning", "guides have their own link");

  state.$route = { ...state.$route, hash: "#shipping" };
  assert.equal(state.tab, "shipping", "an edited hash opens that step");
  state.$route = { ...state.$route, hash: "#nope" };
  assert.equal(state.tab, "shipping", "unknown hashes are ignored");

  const unknown = harness(t, { hash: "#nope" });
  assert.equal(unknown.state.tab, "policies", "an unknown hash shows the next step");
  unknown.state.aiConnection = { active_connections: 0 };
  assert.equal(unknown.state.tab, "ai", "and keeps following it");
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
