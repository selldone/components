// Modern community design (official Selldone community): the admin-only
// Insights switch, its state across pages and the inline card sparkline.
// Run: node --test @selldone/components-vue/community/layout/CLayout.modern.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileStyle, compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";

// Script imports are not under test: give each an empty module.
const emptyModules = (path) =>
  path === "lodash-es" ? { debounce: (fn) => fn } : {};

function evaluate(source, require = emptyModules) {
  const exports = {};
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  vm.runInNewContext(result.outputText, { exports, require, console });
  return exports;
}

function readComponent(relative) {
  const url = new URL(relative, import.meta.url);
  const source = readFileSync(url, "utf8");
  const { descriptor, errors } = parse(source, { filename: url.pathname });
  assert.deepEqual(errors, []);
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: url.pathname,
    id: "c-modern-test",
  });
  assert.deepEqual(template.errors, [], relative);
  for (const style of descriptor.styles) {
    const compiled = compileStyle({
      source: style.content,
      filename: url.pathname,
      id: "c-modern-test",
      scoped: style.scoped,
      preprocessLang: style.lang,
    });
    assert.deepEqual(compiled.errors, [], relative);
    // A scoped RTL rule must never compile to a bare rule that flips the app.
    assert.doesNotMatch(compiled.code, /(^|\})\s*\.v-locale--is-rtl\s*\{/);
  }
  return {
    options: evaluate(descriptor.script.content).default,
    template,
  };
}

const components = Object.fromEntries(
  [
    "./CLayout.vue",
    "../breadcrumb/CBreadcrumb.vue",
    "../pages/home/CommunityHomePage.vue",
    "../pages/category/CommunityCategoryPage.vue",
    "../pages/topic/CommunityTopicPage.vue",
    "../category/card/CCategoryCard.vue",
    "../topic/CommunityTopicCard.vue",
    "../post/widget/CPostWidget.vue",
    "../statistics/CommunityInsightsSection.vue",
    "../statistics/CommunityInsightsMini.vue",
    "./CommunityPanelSection.vue",
    "../comment/widget/CCommentWidget.vue",
    "../topic/CommunityCrossTopics.vue",
    "../statistics/CommunityInsightsPanel.vue",
    "../post/filter/CPostsFilter.vue",
    "../pages/feed/CommunityFeedPage.vue",
    "../pages/my-comments/CommunityMyCommentsPage.vue",
    "../manage/CCommunityManageDialog.vue",
    "../bot/management/CBotManagement.vue",
  ].map((path) => [path.split("/").pop(), readComponent(path)]),
);

// ── Community bar ──
const stub = {
  setup:
    (_, { slots }) =>
    () =>
      Vue.h("div", slots.default?.()),
};

async function renderBar(props, access) {
  const { options, template } = components["CBreadcrumb.vue"];
  const component = {
    ...options,
    mixins: [],
    render: evaluate(template.code, () => Vue).render,
    components: Object.fromEntries(
      Object.keys(options.components).map((name) => [name, stub]),
    ),
  };
  const app = Vue.createSSRApp({
    render: () =>
      Vue.h(component, {
        community: { id: 1, title: "Community", access, bots: {} },
        hasReport: true,
        hasEdit: true,
        ...props,
      }),
  });
  for (const name of [
    "v-col",
    "v-btn",
    "v-icon",
    "v-tooltip",
    "v-menu",
    "v-avatar",
    "v-img",
    "v-sheet",
    "v-list",
    "v-list-item",
    "v-list-item-title",
    "v-list-item-subtitle",
    "v-divider",
    "v-expand-transition",
    "v-alert",
    "v-dialog",
    "router-link",
  ])
    app.component(name, stub);
  Object.assign(app.config.globalProperties, {
    $t: (key) => key,
    $vuetify: { display: { xs: false } },
    $store: { getters: { getCommunityConfiguration: {} } },
    window: { $community: { routes: {} } },
    USER: () => ({ id: 7, name: "Member" }),
    USER_ID: () => 7,
    getUserAvatar: () => "/avatar.png",
    numeralFormat: (value) => String(value),
  });
  return renderToString(app);
}

test("only community admins get the Insights switch and Manage menu", async () => {
  const admin = await renderBar({ modern: true }, { admin: true });
  assert.match(admin, /class="c-modern-bar"/);
  assert.match(
    admin,
    /role="switch"[^>]*aria-checked="false"|aria-checked="false"[^>]*role="switch"/,
  );
  assert.match(
    admin,
    /class="c-modern-bar__admin"[\s\S]*community\.commons\.moderators/,
  );

  const member = await renderBar({ modern: true }, { admin: false });
  assert.match(member, /class="c-modern-bar"/);
  assert.doesNotMatch(member, /role="switch"/);
  assert.doesNotMatch(member, /c-modern-bar__admin/);

  // Storefront communities keep the classic floating bar.
  const classic = await renderBar({ modern: false }, { admin: true });
  assert.doesNotMatch(classic, /c-modern-bar/);
  assert.doesNotMatch(classic, /role="switch"/);
  assert.match(classic, /donut_small/);
});

test("pages outside categories show their own crumb after Community", async () => {
  const replies = await renderBar(
    { modern: true, pageTitle: "Replies to your comments" },
    { admin: false },
  );
  assert.match(
    replies,
    /c-modern-bar__crumb -home"[^>]*>community\.page\.community[\s\S]*aria-current="page"[^>]*>Replies to your comments</,
  );
  // Without a page title the Community crumb is the current page.
  const home = await renderBar({ modern: true }, { admin: false });
  assert.match(home, /c-modern-bar__crumb -home -current/);
  assert.doesNotMatch(home, /aria-current="page"/);
});

// ── Insights state across pages ──
test("pages start from the kept Insights state and report changes, modern admins only", () => {
  const cases = {
    "CommunityHomePage.vue": {},
    "CommunityCategoryPage.vue": {
      categories: [{ id: 3 }],
      $route: { params: { category_id: "3" }, query: {} },
      fetchTopics() {},
    },
    "CommunityTopicPage.vue": {
      categories: [{ id: 3 }],
      has_suggestion: false,
      $route: { params: { category_id: "3" }, query: {} },
      fetchTopic() {},
    },
  };
  for (const [name, extra] of Object.entries(cases)) {
    const { options } = components[name];
    const run = (modern, admin) => {
      const emitted = [];
      const context = {
        ...extra,
        modern,
        insights: true,
        show_report: false,
        community: { access: { admin } },
        access: { admin },
        $emit: (event, value) => emitted.push([event, value]),
      };
      options.created.call(context);
      options.watch.show_report.call(context, false);
      return { show_report: context.show_report, emitted };
    };
    assert.deepEqual(
      run(true, true),
      {
        show_report: true,
        emitted: [["update:insights", false]],
      },
      name,
    );
    assert.equal(run(true, false).show_report, false, name);
    assert.deepEqual(
      run(false, true),
      { show_report: false, emitted: [] },
      name,
    );
  }
});

test("modern search opens from the bar and closes without leaving a query", () => {
  const { options } = components["CLayout.vue"];
  const in_search = (context) => options.computed.in_search.call(context);
  assert.equal(
    in_search({ modern: true, search_open: false, search: "", focus: true }),
    false,
  );
  assert.equal(
    in_search({ modern: true, search_open: true, search: "" }),
    true,
  );
  assert.equal(
    in_search({ modern: true, search_open: false, search: "#tag" }),
    true,
  );
  assert.ok(in_search({ modern: false, focus: true, search: "" }));

  const context = { search: "#tag", search_open: true, last_search: "#tag" };
  options.methods.closeSearch.call(context);
  assert.deepEqual(context, {
    search: "",
    search_open: false,
    last_search: null,
  });
});

test("home hero accents the words after the first one", () => {
  const { options } = components["CommunityHomePage.vue"];
  // Spread: objects built inside the vm belong to another realm.
  const parts = (title) => ({
    ...options.computed.title_parts.call({ community: { title } }),
  });
  assert.deepEqual(parts("Selldone global community"), {
    head: "Selldone",
    tail: "global community",
  });
  assert.deepEqual(parts("Selldone"), { head: "Selldone", tail: "" });
  assert.deepEqual(parts(null), { head: "", tail: "" });
});

test("card sparkline stays inside its box and stays flat without activity", () => {
  const { options } = components["CommunityInsightsMini.vue"];
  const path = (values, area) =>
    options.methods.sparkPath.call(
      { timeSeries: { arrayOfForceInterpolateZero: () => values } },
      "posts",
      area,
    );
  const points = (d) =>
    [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);

  const line = points(path([0, 2, 4]));
  assert.deepEqual(line[0], [0, 18]);
  assert.deepEqual(line.at(-1), [56, 2]);
  for (const [x, y] of line) assert.ok(x >= 0 && x <= 56 && y >= 0 && y <= 20);

  assert.ok(points(path([0, 0, 0])).every(([, y]) => y === 18));
  assert.match(path([3], false), /^M0\.0 2\.0 L56\.0 2\.0$/);
  assert.match(path([1, 2], true), / L56 20 L0 20 Z$/);
});

test("every modern icon is in the loaded icon subset", () => {
  const { COMMUNITY_ICONS } = evaluate(
    readFileSync(
      new URL("../style/CommunityIcons.ts", import.meta.url),
      "utf8",
    ),
  );
  const loaded = new Set(COMMUNITY_ICONS);
  const used = new Set();
  for (const name of Object.keys(components).concat([
    "../breadcrumb/CBreadcrumb.vue",
  ])) {
    const path =
      {
        "CLayout.vue": "./CLayout.vue",
        "CBreadcrumb.vue": "../breadcrumb/CBreadcrumb.vue",
        "CommunityHomePage.vue": "../pages/home/CommunityHomePage.vue",
        "CommunityCategoryPage.vue":
          "../pages/category/CommunityCategoryPage.vue",
        "CommunityTopicPage.vue": "../pages/topic/CommunityTopicPage.vue",
        "CCategoryCard.vue": "../category/card/CCategoryCard.vue",
        "CommunityTopicCard.vue": "../topic/CommunityTopicCard.vue",
        "CPostWidget.vue": "../post/widget/CPostWidget.vue",
        "CommunityInsightsSection.vue":
          "../statistics/CommunityInsightsSection.vue",
        "CommunityInsightsMini.vue": "../statistics/CommunityInsightsMini.vue",
        "CommunityPanelSection.vue": "./CommunityPanelSection.vue",
        "CCommentWidget.vue": "../comment/widget/CCommentWidget.vue",
        "CommunityCrossTopics.vue": "../topic/CommunityCrossTopics.vue",
        "CommunityFeedPage.vue": "../pages/feed/CommunityFeedPage.vue",
        "CommunityMyCommentsPage.vue":
          "../pages/my-comments/CommunityMyCommentsPage.vue",
        "CommunityInsightsPanel.vue":
          "../statistics/CommunityInsightsPanel.vue",
        "CPostsFilter.vue": "../post/filter/CPostsFilter.vue",
        "CCommunityManageDialog.vue": "../manage/CCommunityManageDialog.vue",
        "CBotManagement.vue": "../bot/management/CBotManagement.vue",
      }[name] || name;
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    // Glyphs written inside <i class="c-ms"> (plain or as string literals).
    for (const [, inner] of source.matchAll(
      /<i\b[^>]*class="[^"]*\bc-ms\b[^"]*"[^>]*>([\s\S]*?)<\/i/g,
    )) {
      if (/^[a-z_]+$/.test(inner.trim())) used.add(inner.trim());
      for (const [, literal] of inner.matchAll(/"([a-z_]+)"/g))
        used.add(literal);
    }
    // Glyphs passed as data: icon props and icon fields.
    // Bare `icon=` props only (Vuetify `prepend-icon` uses the classic font).
    for (const [, icon] of source.matchAll(/\sicon="([a-z_]+)"/g))
      used.add(icon);
    for (const [, icon] of source.matchAll(/\bicon: "([a-z_]+)"/g))
      used.add(icon);
    for (const [, icon] of source.matchAll(/default: "([a-z_]+)"/g))
      if (path.includes("PanelSection")) used.add(icon);
    for (const [, icon] of source.matchAll(
      /\["[a-z]+", "([a-z_]+)", "(?:[A-Z]+|community\.)/g,
    ))
      used.add(icon);
  }
  const missing = [...used].filter((icon) => !loaded.has(icon));
  assert.deepEqual(missing, []);
  assert.ok(used.size > 30);
});

test("insights panel keeps missing columns unknown and draws inside its box", () => {
  const { options } = components["CommunityInsightsPanel.vue"];
  const rows = [
    { created_at: "2026-11-30", posts: 2, comments: 5 },
    { created_at: "2026-12-01", posts: 4, comments: 0 },
  ];
  const timeSeries = {
    raw_data: rows,
    totalOf: (key) => rows.reduce((sum, row) => sum + (row[key] || 0), 0),
    todayData: () => rows[1],
    arrayOfForceInterpolateZero: (key) =>
      rows.map((row) => [Date.parse(row.created_at), row[key] ?? null]),
  };
  const context = {
    timeSeries,
    loading: false,
    ready: true,
    numeralFormat: (value) => String(value),
    $i18n: { locale: "en" },
  };
  context.total = (key) => options.methods.total.call(context, key);
  context.points = (key) => options.methods.points.call(context, key);

  assert.equal(context.total("posts"), 6);
  assert.equal(context.total("saves"), null); // Column not reported.
  assert.equal(options.methods.format.call(context, null), "—");
  assert.equal(options.methods.today.call(context, "posts"), 4);

  const chart = options.computed.chart.call(context);
  assert.equal(chart.bars.length, 2);
  for (const bar of chart.bars) {
    assert.ok(bar.x >= 34 && bar.x + chart.barWidth <= 596);
    assert.ok(bar.postsY >= 10 && bar.postsY + bar.postsHeight <= 176.1);
  }
  assert.ok(chart.bars[0].commentsPath); // 5 comments stack on 2 posts.
  assert.equal(chart.bars[1].commentsPath, null); // No comments that day.
  assert.ok(chart.bars[1].last);
});

test("the shared community stylesheet compiles", async () => {
  const { compile } = await import("sass");
  const css = compile(
    new URL("../style/community.scss", import.meta.url).pathname.replace(
      /^\/([A-Za-z]:)/,
      "$1",
    ),
  ).css;
  assert.match(css, /\.c-ms\.-s18/);
  assert.match(css, /\.c-modern-hero/);
});

// ── Manage community dialog ──
async function renderModern(name, props, computed = {}) {
  const { options, template } = components[name];
  const component = {
    ...options,
    computed: { ...options.computed, ...computed },
    mixins: [],
    render: evaluate(template.code, () => Vue).render,
    components: Object.fromEntries(
      Object.keys(options.components || {}).map((key) => [
        key,
        {
          props: ["section", "modern", "community", "shop"],
          setup: (props) => () =>
            Vue.h("div", { "data-stub": key, "data-section": props.section }),
        },
      ]),
    ),
  };
  const app = Vue.createSSRApp({ render: () => Vue.h(component, props) });
  for (const tag of [
    "v-dialog",
    "v-btn",
    "v-tooltip",
    "v-text-field",
    "v-switch",
    "v-icon",
    "v-alert",
    "v-container",
    "u-widget-header",
  ])
    app.component(tag, stub);
  app.directive("copy", {});
  Object.assign(app.config.globalProperties, {
    $t: (key, values) => (values ? `${key} ${JSON.stringify(values)}` : key),
    $vuetify: { display: { smAndDown: false } },
    getShopImagePath: (path) => `/img/${path}`,
    numeralFormat: (value) => String(value),
  });
  return renderToString(app);
}

test("manage dialog groups settings, team and Telegram with the current section", async () => {
  const community = {
    id: 3,
    title: "Selldone",
    moderators_list: [1, 2],
    bots: { Telegram: { channel: "selldone", enable: true } },
  };
  const html = await renderModern("CCommunityManageDialog.vue", {
    modelValue: true,
    community,
    section: "moderators",
  });
  const items = [...html.matchAll(/class="c-manage__item"[^>]*>/g)];
  assert.equal(items.length, 6);
  assert.equal(
    (html.match(/aria-current="page"/g) || []).length,
    1,
    "one current section",
  );
  assert.match(html, /aria-current="page"[^>]*>\s*<i[^>]*>add_moderator/);
  assert.match(html, /community\.page\.manage_team/);
  assert.match(html, /community\.page\.manage_integrations/);
  assert.match(html, /<em>2<\/em>/); // Moderators count.
  assert.match(html, /<em>community\.page\.on<\/em>/); // Telegram publishing.
  assert.match(html, /data-stub="CAccessController"/);
  assert.doesNotMatch(html, /data-stub="CBotManagement"/);
  // The editor mounts on the first settings section and stays for drafts.
  assert.doesNotMatch(html, /data-stub="CCommunityEdit"/);

  const settings = await renderModern("CCommunityManageDialog.vue", {
    modelValue: true,
    community: { ...community, bots: {} },
    section: "discovery",
  });
  assert.match(settings, /data-stub="CCommunityEdit" data-section="discovery"/);
  assert.match(settings, /community\.page\.manage_discovery_hint/);
  assert.match(settings, /<em>community\.page\.off<\/em>/);
});

test("Telegram section reads a pasted link and reports its state", async () => {
  const { options } = components["CBotManagement.vue"];
  const name = (value) =>
    options.computed.channel_name.call({ telegram_channel: value });
  assert.equal(name("https://t.me/selldone/"), "selldone");
  assert.equal(name(" @selldone "), "selldone");
  assert.equal(name("telegram.me/selldone"), "selldone");
  assert.equal(name(null), "");

  const status = (telegram) => options.computed.status.call({ telegram });
  assert.equal(status(undefined), "none");
  assert.equal(status({ channel: "a", enable: true }), "live");
  assert.equal(status({ channel: "a", enable: false, errors: 30 }), "paused");

  const html = await renderModern(
    "CBotManagement.vue",
    {
      modern: true,
      community: {
        id: 3,
        access: { admin: true },
        bots: { Telegram: { channel: "selldone", enable: false, errors: 30 } },
      },
    },
    { official_telegram_bot: () => "SelldoneBot" },
  );
  assert.match(html, /class="-paused c-bot__status"/);
  assert.match(
    html,
    /bot_errors \{&quot;count&quot;:&quot;30&quot;,&quot;limit&quot;:30\}/,
  );
  assert.match(html, /href="https:\/\/t\.me\/selldone"[^>]*rel="noopener noreferrer"/);
  assert.equal((html.match(/class="c-bot__num"/g) || []).length, 3);
  assert.match(html, /<code dir="ltr">@SelldoneBot<\/code>/);
  assert.doesNotMatch(html, /inert/); // Admins can edit.
});
