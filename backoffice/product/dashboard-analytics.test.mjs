import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parse, compileTemplate, compileStyle } from "@vue/compiler-sfc";
import { compile as compileDom } from "@vue/compiler-dom";
import * as Vue from "vue";
import ts from "typescript";

const root = new URL("../../", import.meta.url);
const files = [
  "backoffice/product/inventory/abstract-view/BProductInventoryAbstractView.vue",
  "backoffice/product/orders/abstract-view/BProductOrdersAbstractView.vue",
  "backoffice/product/orders/sales-performance/BProductOrderSalesPerformance.vue",
  "backoffice/product/finance/charts/BProductFinanceCharts.vue",
  "backoffice/product/rating/charts/BProductRatingCharts.vue",
  "backoffice/product/marketing/abstract-view/BProductMarketingAbstractView.vue",
  "backoffice/dashboard/feedback/BDashboardFeedback.vue",
  "backoffice/order-que/OrdersQue.vue",
  "backoffice/chart/FinanceInlineChart.vue",
  "backoffice/chart/funnel/finance/SChartFunnelFinance.vue",
  "ui/chart/funnel/UChartFunnel.vue",
  "ui/chart/funnel/hover/UChartFunnelHover.vue",
];
const descriptor = (file) =>
  parse(readFileSync(new URL(file, root), "utf8")).descriptor;
const plain = (value) => JSON.parse(JSON.stringify(value));
function component(file, supplied = {}) {
  const source = descriptor(file).script.content;
  const syntax = ts.createSourceFile(
    file + ".ts",
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const globals = { console, ...supplied };
  for (const statement of syntax.statements.filter(ts.isImportDeclaration)) {
    const clause = statement.importClause;
    if (clause?.name) globals[clause.name.text] ??= {};
    for (const binding of clause?.namedBindings?.elements || [])
      globals[binding.name.text] ??= {};
  }
  const expression = syntax.statements
    .find(ts.isExportAssignment)
    .expression.getText(syntax);
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule("export default " + expression, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    { exports, ...globals },
  );
  return exports.default;
}
function fixture(options, props = {}) {
  const state = {
    modern: true,
    $t: (key) => key,
    $route: { params: {}, matched: [] },
    $slots: {},
    $vuetify: { display: { xs: false } },
    ...options.data?.(),
    ...props,
  };
  for (const [name, method] of Object.entries(options.methods || {}))
    state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(options.computed || {}))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  return state;
}
const DateConverter = { convertToLocalTime: (value) => new Date(value) };

test("all modern and legacy analytics templates, styles and scripts compile", () => {
  for (const file of files) {
    const sfc = descriptor(file);
    assert.deepEqual(
      compileTemplate({
        source: sfc.template.content,
        filename: file,
        id: "analytics",
      }).errors,
      [],
      file,
    );
    for (const style of sfc.styles)
      assert.deepEqual(
        compileStyle({
          source: style.content,
          filename: file,
          id: "analytics",
          scoped: style.scoped,
          preprocessLang: style.lang,
        }).errors,
        [],
        file,
      );
    assert.deepEqual(
      ts.createSourceFile(
        file + ".ts",
        sfc.script.content,
        ts.ScriptTarget.Latest,
        true,
      ).parseDiagnostics,
      [],
      file,
    );
  }
});

test("inventory keeps both native count and sell bands for every product model", () => {
  const ProductType = Object.fromEntries(
    ["PHYSICAL", "VIRTUAL", "FILE", "SERVICE", "SUBSCRIPTION"].map((code) => [
      code,
      { code },
    ]),
  );
  const options = component(files[0], { ProductType });
  for (const type of Object.keys(ProductType)) {
    const state = fixture(options, {
      product: { type, subscribers_count: 9 },
      timeSeries: {
        raw_data: [
          { count: 0, sell: 2 },
          { count: 10, sell: 3 },
        ],
      },
    });
    assert.deepEqual(
      plain(state.values),
      [
        [0, 2],
        [10, 3],
      ],
      type,
    );
    assert.equal(state.isFile, type === "FILE");
    assert.equal(state.isSubscription, type === "SUBSCRIPTION");
  }
});

test("responsive funnel direct labels retain endpoints without deleting observations", () => {
  const options = component(files[10], { getDefaultColors: () => [] });
  const labels = Array.from({ length: 30 }, (_, index) => String(index));
  const state = fixture(options, { labels, width: 200 });
  assert.deepEqual(
    labels.map((_, index) => index).filter((index) => state.showLabel(index)),
    [0, 29],
  );
  state.width = 600;
  const visible = labels
    .map((_, index) => index)
    .filter((index) => state.showLabel(index));
  assert.equal(visible[0], 0);
  assert.equal(visible.at(-1), 29);
  assert.ok(visible.length <= 6);
});

test("currency comparison preserves native signs, exact tooltip amounts and unavailable exchange rates", () => {
  const Currency = Object.fromEntries(
    ["USD", "EUR", "GBP"].map((code) => [
      code,
      { code, enable: true, gradient: ["#123456"] },
    ]),
  );
  const options = component(files[9], {
    Currency,
    DateConverter,
    PriceHelper: {
      getBuyRateValue: (_shop, from, to) =>
        from === "EUR" && to === "USD" ? 2 : null,
    },
  });
  const state = fixture(options, {
    shop: { currencies: ["USD", "EUR", "GBP"] },
    selected_currency: "USD",
    enable_currencies: ["USD", "EUR"],
    financeKey: "pay",
    FormatNumberCurrency: (value) => String(value),
    timeSeries: {
      raw_data: [
        {
          created_at: "2026-10-01",
          finances: [
            { currency: "USD", pay: -4 },
            { currency: "EUR", pay: 3 },
          ],
        },
        { created_at: "2026-10-02", finances: [{ currency: "USD", pay: 0 }] },
      ],
    },
  });
  assert.deepEqual(plain(state.sourceCurrencies.map((item) => item.code)), [
    "USD",
    "EUR",
  ]);
  assert.deepEqual(plain(state.amount_sell_values), [
    [-4, 3],
    [0, 0],
  ]);
  assert.deepEqual(plain(state.amount_sell_values_noramized), [
    [-4, 6],
    [0, 0],
  ]);
  assert.equal(state.hasSignedAmounts, true);
  assert.equal(state.estimateUnavailable, false);
  const tooltip = state.signedOptions.tooltip.y.formatter;
  assert.equal(tooltip(-4, { seriesIndex: 0, dataPointIndex: 0 }), "-4 USD");
  assert.equal(tooltip(6, { seriesIndex: 1, dataPointIndex: 0 }), "3 EUR (≈ 6 USD)");
  state.selected_currency = "GBP";
  assert.equal(state.estimateUnavailable, true);
  assert.deepEqual(plain(state.amount_sell_values_noramized), [
    [null, null],
    [null, null],
  ]);
  assert.equal(state.findFinanceSellValueByCurrency(state.timeSeries.raw_data[0].finances, "USD"), -4);
  state.enable_currencies = [];
  assert.deepEqual(plain(state.amount_sell_values), [[], []]);
});

test("compact inventory and fulfillment labels retain full metric and date scopes", () => {
  const ProductType = { FILE: { code: "FILE" }, PHYSICAL: { code: "PHYSICAL" } };
  const props = {
    product: { type: "PHYSICAL" },
    timeSeries: { startDate: "2026-09-29", endDate: "2026-10-29" },
    getLocalDateString: (date) => date,
    $t: (key, values) => `${key}: ${values.start} → ${values.end}`,
  };
  const inventory = fixture(component(files[0], { ProductType }), props);
  assert.equal(inventory.periodSalesScope, "product_admin.dashboard.inventory.total_sell_timespan: 2026-09-29 → 2026-10-29");
  const orders = fixture(component(files[1], { ProductType }), props);
  assert.equal(orders.periodFulfillmentScope, "product_admin.dashboard.orders.send_count_in_period: 2026-09-29 → 2026-10-29");
  orders.product = { type: "FILE" };
  assert.equal(orders.periodFulfillmentScope, "product_admin.dashboard.orders.downloads_count_in_period: 2026-09-29 → 2026-10-29");
});

test("compact report dates respect the selected locale, calendar and calendar-year boundaries", () => {
  for (const file of [files[0], files[1]]) {
    const language = { full_locale: "en-US", calendar: { calendar: "gregory" } };
    const options = component(file, { window: { $language: language } });
    const state = fixture(options, {
      timeSeries: { startDate: "2026-09-29", endDate: "2026-10-29" },
      getLocalDateString: (value) => `full ${value}`,
    });
    const expected = (year = false) => new Intl.DateTimeFormat(language.full_locale, {
      calendar: language.calendar.calendar, month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}),
    }).formatRange(new Date(state.timeSeries.startDate), new Date(state.timeSeries.endDate));
    assert.equal(state.compactPeriod, expected());
    assert.doesNotMatch(state.compactPeriod, /2026/);
    language.full_locale = "fa-IR";
    language.calendar.calendar = "persian";
    assert.equal(state.compactPeriod, expected());
    state.timeSeries = { startDate: "2026-03-15", endDate: "2026-03-25" };
    assert.equal(state.compactPeriod, expected(true), "Persian new year must include both calendar years");
    language.full_locale = "unsupported_locale";
    assert.equal(state.compactPeriod, "full 2026-03-15 – full 2026-03-25");
  }
});

test("compact date help stays open on the first tap after hover or focus, and Escape dismisses it", () => {
  const ProductType = { FILE: { code: "FILE" }, SUBSCRIPTION: { code: "SUBSCRIPTION" }, PHYSICAL: { code: "PHYSICAL", color: "#123456" } };
  for (const file of [files[0], files[1]]) {
    const options = component(file, { ProductType, window: { $language: { full_locale: "en-US", calendar: { calendar: "gregory" } } } });
    const state = fixture(options, {
      product: { type: "PHYSICAL", quantity: 0, sells: 0 }, orderQue: [],
      timeSeries: { startDate: "2026-09-29", endDate: "2026-10-29", raw_data: [], todayData: () => ({ sell: 0 }), totalOf: () => 0 },
      $tm: () => ["Inventory", "Sales"], getLocalDateString: (date) => date,
      $t: (key, values) => values ? `${key}: ${values.start} → ${values.end}` : key,
      numeralFormat: String,
    });
    const render = new Function("Vue", compileDom(descriptor(file).template.content, { mode: "function" }).code)({ ...Vue, resolveComponent: (name) => name, resolveDynamicComponent: (name) => name, renderSlot: () => null });
    const nodes = [];
    function visit(node) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) { node.forEach(visit); return; }
      nodes.push(node);
      visit(node.children);
      if (typeof node.children?.default === "function") visit(node.children.default());
    }
    visit(render.call(state, state, []));
    const trigger = nodes.find((node) => node.type === "button" && node.props?.["aria-label"]);
    // The date help is the controlled tooltip; header link tooltips are uncontrolled.
    const tooltip = nodes.find((node) => node.type === "v-tooltip" && node.props?.["onUpdate:modelValue"]);
    assert.equal(trigger.props.type, "button");
    assert.equal(tooltip.props["open-on-click"], false);
    assert.equal(tooltip.props.location, "top");
    tooltip.props["onUpdate:modelValue"](true); // Touch can synthesize hover before click.
    trigger.props.onClick();
    assert.equal(state.periodScopeOpen, true);
    trigger.props.onKeydown({ key: "Escape" });
    assert.equal(state.periodScopeOpen, false);
    trigger.props.onClick();
    assert.equal(state.periodScopeOpen, true);
  }
});

test("finance chart retains exact recorded dates and signed native values", () => {
  const options = component(files[8], { DateConverter });
  const state = fixture(options, {
    currency: "EUR",
    financeKeys: ["sell", "pay"],
    valueTitles: ["Sale", "Payment"],
    timeSeries: {
      raw_data: [
        {
          created_at: "2026-09-01",
          finances: [{ currency: "EUR", sell: 10, pay: -2 }],
        },
        { created_at: "2026-09-03", finances: [] },
      ],
    },
  });
  const series = plain(state.seriesSpark);
  assert.deepEqual(
    series.map((item) => item.type),
    ["column", "line"],
  );
  assert.deepEqual(series[1].data, [
    [new Date("2026-09-01").getTime(), -2],
    [new Date("2026-09-03").getTime(), 0],
  ]);
});

test("modern charts coalesce resize notifications outside observer delivery and cancel pending frames", () => {
  for (const [index, ref] of [
    [8, "chartContainer"],
    [0, "chart"],
    [9, "modernChart"],
  ]) {
    let callback,
      observed,
      disconnected = false,
      nextId = 0;
    const frames = new Map();
    class ResizeObserver {
      constructor(handler) {
        callback = handler;
      }
      observe(element) {
        observed = element;
      }
      disconnect() {
        disconnected = true;
      }
    }
    const options = component(files[index], {
      ResizeObserver,
      requestAnimationFrame: (handler) => {
        const id = ++nextId;
        frames.set(id, handler);
        return id;
      },
      cancelAnimationFrame: (id) => frames.delete(id),
    });
    const container = {};
    const state = fixture(options, { $refs: { [ref]: container } });
    const initialWidth = state.chartWidth;
    options.mounted.call(state);
    assert.equal(observed, container);
    callback([{ contentRect: { width: 485 } }]);
    callback([{ contentRect: { width: 203.8 } }]);
    assert.equal(
      state.chartWidth,
      initialWidth,
      "Observer delivery must not redraw a chart",
    );
    assert.equal(
      frames.size,
      1,
      "Several observations share one animation frame",
    );
    const [id, frame] = [...frames][0];
    frames.delete(id);
    frame();
    assert.equal(state.chartWidth, 203, "The last measured numeric width wins");
    callback([{ contentRect: { width: 0 } }]);
    callback([{ contentRect: { width: 203 } }]);
    assert.equal(
      frames.size,
      0,
      "Hidden or unchanged geometry must not redraw",
    );
    callback([{ contentRect: { width: 90 } }]);
    options.beforeUnmount.call(state);
    assert.equal(disconnected, true);
    assert.equal(
      frames.size,
      0,
      "Unmount cancels the owned pending animation frame",
    );
  }
});

test("ratings leave unrated days empty and never clamp recorded scores", () => {
  const options = component(files[4], { DateConverter });
  const state = fixture(options, {
    product: { ratings: [] },
    timeSeries: {
      raw_data: [
        { created_at: "2026-10-01", ratings: 0, rating_star: 0 },
        { created_at: "2026-10-02", ratings: 2, rating_star: 7.5 },
      ],
    },
  });
  const series = plain(state.modernSeries);
  assert.equal(series[1].data[0][1], null);
  assert.equal(series[1].data[1][1], 7.5);
  assert.equal(state.options.yaxis[1].max, 7.5);
  assert.equal(state.options.chart.toolbar.show, false);
});

test("ratings show gray ghosts instead of blank space when nothing is rated", () => {
  const options = component(files[4], { DateConverter });
  const render = new Function("Vue", compileDom(descriptor(files[4]).template.content, { mode: "function" }).code)({ ...Vue, resolveComponent: (name) => name, resolveDynamicComponent: (name) => name });
  const draw = (ratings, daily, modern = true) => {
    const state = fixture(options, {
      modern,
      product: { id: 1, rate_count: 3, ratings },
      timeSeries: {
        raw_data: daily.map((count, index) => ({ created_at: `2026-10-0${index + 1}`, ratings: count, rating_star: count ? 4 : 0 })),
        todayData: () => ({ ratings: 0, rating_star: 0 }),
        lastWeekData: () => ({ ratings: 0, rating_star: 0 }),
      },
      numeralFormat: String,
      $tm: () => ["Poor", "Fair", "Average", "Good", "Excellent"],
    });
    const nodes = [];
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(visit);
      nodes.push(node);
      visit(node.children);
      if (typeof node.children?.default === "function") visit(node.children.default());
    };
    visit(render.call(state, state, []));
    return {
      ghosts: Object.fromEntries(nodes.filter((node) => node.type === "u-chart-placeholder").map((node) => [node.props.kind, node.props.title || node.props.text])),
      charts: nodes.filter((node) => node.type === "apexchart").map((node) => node.props.type),
      words: nodes.filter((node) => node.props?.class === "b-product-ratings-modern__word").map((node) => node.children),
    };
  };

  // No criteria and no ratings in the period: both ghosts, no empty charts.
  assert.deepEqual(draw([], [0, 0]), {
    ghosts: { ratings: "b_product_dashboard.analytics.ratings_empty_criteria_title", bars: "b_product_dashboard.analytics.ratings_empty_period" },
    charts: [], words: [],
  });
  // Criteria without votes say so; one rated day keeps the real period chart.
  assert.deepEqual(draw([{ id: 1, name: "Quality", count: 0, value: 0 }], [0, 2]), {
    ghosts: { ratings: "b_product_dashboard.analytics.ratings_empty_title" },
    charts: ["line"], words: [],
  });
  // Recorded criterion scores keep the radar; each criterion row uses the storefront word scale (8 of 10 → Good).
  assert.deepEqual(draw([{ id: 1, name: "Quality", count: 2, value: 8 }, { id: 2, name: "Fit", count: 0, value: 0 }], [0, 2]), { ghosts: {}, charts: ["radar", "line"], words: ["Good", "—"] });
  // The legacy widget keeps its text message and charts.
  assert.deepEqual(draw([], [0, 0], false), { ghosts: {}, charts: ["line"], words: [] });
});

test("both expectation exports retain their separate shop and vendor endpoints", () => {
  const endpoint = (...args) => args.join("/");
  const options = component(files[5], {
    window: {
      API: {
        GET_EXPORT_FOR_AUCTION: (...args) => "shop/sale/" + endpoint(...args),
        GET_EXPORT_FOR_AVAILABLE: (...args) =>
          "shop/stock/" + endpoint(...args),
      },
      VAPI: {
        GET_MY_VENDOR_EXPORT_FOR_AUCTION: (...args) =>
          "vendor/sale/" + endpoint(...args),
        GET_MY_VENDOR_EXPORT_FOR_AVAILABLE: (...args) =>
          "vendor/stock/" + endpoint(...args),
      },
    },
  });
  const state = fixture(options, {
    product: { shop_id: 3, vendor_id: 7, id: 11 },
  });
  assert.equal(state.download_for_auction, "shop/sale/3/11");
  assert.equal(state.download_for_available, "shop/stock/3/11");
  state.$route = {
    params: { vendor_id: 7 },
    matched: [{ meta: { vendor: true } }],
  };
  assert.equal(state.download_for_auction, "vendor/sale/7/11");
  assert.equal(state.download_for_available, "vendor/stock/7/11");
});

// Renders a template against a plain state; components stay as named stubs.
function renderNodes(file, state) {
  const render = new Function("Vue", compileDom(descriptor(file).template.content, { mode: "function" }).code)({ ...Vue, resolveComponent: (name) => name, resolveDynamicComponent: (name) => name, renderSlot: () => null });
  const nodes = [];
  (function visit(node) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    nodes.push(node);
    visit(node.children);
    if (typeof node.children?.default === "function") visit(node.children.default());
  })(render.call(state, state, []));
  return nodes;
}
const textOf = (nodes) => nodes.map((node) => (typeof node.children === "string" ? node.children : "")).join(" ");
const vendorRoute = { params: { vendor_id: "6" }, matched: [{ meta: { vendor: true } }] };

test("orders in progress lists each stage with its share and explains product types without stages", () => {
  const state = (code) => ({ code, name: `stage.${code}`, icon: "circle" });
  const Basket = {
    PhysicalOrderStates: { CheckQueue: state("CheckQueue"), OrderConfirm: state("OrderConfirm"), PreparingOrder: state("PreparingOrder"), SentOrder: state("SentOrder") },
    VirtualOrderStates: { CheckQueue: state("CheckQueue"), OrderConfirm: state("OrderConfirm"), PreparingOrder: state("PreparingOrder") },
  };
  const ProductType = { PHYSICAL: { code: "PHYSICAL" }, VIRTUAL: { code: "VIRTUAL" }, FILE: { code: "FILE" } };
  const options = component(files[7], { Basket, ProductType });
  const orderQue = [
    { type: "PHYSICAL", delivery_state: "CheckQueue", count: 3 },
    { type: "PHYSICAL", delivery_state: "SentOrder", count: 1 },
    { type: "VIRTUAL", delivery_state: "CheckQueue", count: 9 },
  ];
  const physical = fixture(options, { type: "PHYSICAL", orderQue, numeralFormat: String });
  assert.deepEqual(["CheckQueue", "OrderConfirm", "PreparingOrder", "SentOrder"].map(physical.share), ["75%", "0%", "0%", "25%"]);
  const rows = renderNodes(files[7], physical).filter((node) => node.type === "li");
  assert.equal(rows.length, 4);
  assert.match(textOf(renderNodes(files[7], physical)), /stage\.SentOrder/);

  for (const [type, key] of [["FILE", "stages_file"], ["SERVICE", "stages_none"]]) {
    const empty = fixture(options, { type, orderQue, numeralFormat: String });
    assert.deepEqual(plain(empty.list), []);
    assert.match(textOf(renderNodes(files[7], empty)), new RegExp(`b_product_dashboard\\.overview\\.${key}`));
  }
});

test("inventory and orders links open the vendor pages inside the vendor panel", () => {
  const ProductType = { FILE: { code: "FILE" }, SUBSCRIPTION: { code: "SUBSCRIPTION" }, PHYSICAL: { code: "PHYSICAL", color: "#123456" } };
  const expected = { [files[0]]: ["Vendor_ProductInventoryPage", "BPageProductInventory"], [files[1]]: ["Vendor_ProductOrdersPage", "BPageProductOrders"] };
  for (const file of [files[0], files[1]]) {
    const options = component(file, { ProductType, window: { $language: { full_locale: "en-US", calendar: { calendar: "gregory" } } } });
    for (const [route, name] of [[vendorRoute, expected[file][0]], [{ params: {}, matched: [] }, expected[file][1]]]) {
      const state = fixture(options, {
        $route: route, product: { type: "PHYSICAL", quantity: 0, sells: 0, product_variants: [] }, orderQue: [],
        timeSeries: { startDate: "2026-09-29", endDate: "2026-10-29", raw_data: [], todayData: () => ({ sell: 0 }), totalOf: () => 0 },
        $tm: () => [], getLocalDateString: (date) => date, numeralFormat: String,
      });
      const links = renderNodes(file, state).filter((node) => node.props?.to?.name).map((node) => node.props.to.name);
      assert.ok(links.includes(name), `${file} → ${name} (${links})`);
    }
  }
});

test("sales and views share one time axis while each keeps its own scale", () => {
  const options = component(files[2], {
    DateConverter: { ConvertTimestampToShortString: String, GetStartOfDateBefore: () => null, GetEndOfDateBefore: () => null },
    numeral: (value) => ({ format: () => String(value) }),
  });
  const series = { sell: [[1, 2], [2, 0], [3, 1]], views: [[1, 8], [2, 21], [3, 4]] };
  const state = fixture(options, { product: { id: 9 }, timeSeries: { arrayOf: (key) => series[key] } });
  const [sell, views] = state.modernPanels;
  assert.deepEqual([sell.type, views.type], ["bar", "area"]);
  assert.equal(sell.options.chart.group, "product-sales-views-9");
  assert.equal(views.options.chart.group, sell.options.chart.group);
  assert.notEqual(views.options.chart.id, sell.options.chart.id);
  assert.equal(sell.options.yaxis.labels.minWidth, views.options.yaxis.labels.minWidth);
  assert.deepEqual([sell.options.xaxis.labels.show, views.options.xaxis.labels.show], [false, true]);
  assert.deepEqual(plain(sell.options.annotations.points), []);
  assert.deepEqual([views.options.annotations.points[0].x, views.options.annotations.points[0].y], [2, 21]);
  assert.deepEqual(plain(sell.series[0].data), series.sell);
});

test("engagement comparisons name the same fixed windows as the Day, Week and Month switch", () => {
  const options = component(files[6]);
  const row = (likes) => ({ likes });
  const state = fixture(options, {
    productDashboard: true, numeralFormat: String,
    timeSeries: { todayData: () => row(2), yesterdayData: () => row(1), lastWeekData: () => row(7), previousWeekData: () => row(4), lastMonthData: () => row(30) },
  });
  options.created.call(state);
  assert.equal(state.result_period, "week");
  assert.deepEqual(plain(state.comparison("likes")), { current: "7", previous: "4" });
  state.result_period = "day";
  assert.deepEqual(plain(state.comparison("likes")), { current: "2", previous: "1" });
  state.result_period = "month";
  assert.deepEqual(plain(state.comparison("likes")), { current: "30" });
  assert.deepEqual(plain(state.comparison("claps")), { current: "0" });
});
