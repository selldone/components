import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import {
  parse,
  compileTemplate,
  compileStyle,
  compileScript,
} from "@vue/compiler-sfc";
import ts from "typescript";

const require = createRequire(import.meta.url);
const read = (relative) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");
const plain = (value) => JSON.parse(JSON.stringify(value));
const flush = () => new Promise((resolve) => setImmediate(resolve));
const requests = [];
const notices = [];
const downloads = [];
const fonts = [];
const fileLoads = [];
const listeners = [];
// Focus and typing for merge tags; nothing here reaches a real page.
const dom = {
  activeElement: null,
  typed: [],
  execCommand: (command, _ui, value) => (dom.typed.push([command, value]), true),
};
// Opening the editor may read the audience count and Review & send context, never write.
const reviewReads = [
  ["post", "POST_SHOP_AUDIENCE_PREVIEW"],
  ["get", "GET_SHOP_EMAIL_MARKETING_SETTINGS"],
  ["get", "GET_SHOP_EMAIL_MARKETING_BILLING"],
];
const isReviewRead = ({ method, url }) =>
  reviewReads.some(
    ([verb, key]) => method === verb && url.startsWith(`/test/${key}/`),
  );
const rules = new Proxy({}, { get: () => () => () => true });

// Requests and file operations are disposable stubs; this test cannot send mail or write shop data.
function request(method, url, payload) {
  let resolve, reject;
  const promise = new Promise((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  requests.push({ method, url, payload, resolve, reject });
  return promise;
}
const api = new Proxy(
  {},
  {
    get:
      (_, key) =>
      (...ids) =>
        `/test/${String(key)}/${ids.join("/")}`,
  },
);
const notification = {
  showSuccessAlert: (...args) => notices.push(["success", ...args]),
  showErrorAlert: (...args) => notices.push(["error", ...args]),
  showLaravelError: (...args) => notices.push(["network", ...args]),
  showWarningAlert: (...args) => notices.push(["warning", ...args]),
  openDangerAlert: (...args) => notices.push(["danger", ...args]),
};
function evaluate(script, imports = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(script, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      exports,
      require(name) {
        if (imports[name]) return imports[name];
        if (name === "vue") return require("vue");
        if (name === "lodash-es") return { debounce: (callback) => callback };
        if (name.includes("NotificationService"))
          return { __esModule: true, default: notification };
        if (name.includes("GlobalRules"))
          return { __esModule: true, default: rules };
        if (name.includes("SetupService"))
          return {
            SetupService: {
              DefaultCurrency: () => "USD",
              ShopsDomain: () => "example.test",
            },
          };
        if (name.includes("ShopPermissions"))
          return {
            ShopPermissionRegions: { MARKETING: { code: "marketing" } },
          };
        if (name.includes("EmailProviders"))
          return {
            EmailProviders: [
              { driver: "smtp", title: "SMTP", icon: "smtp.svg" },
            ],
          };
        if (name === "webfontloader")
          return {
            load: (config) => fonts.push(config),
            default: { load: (config) => fonts.push(config) },
          };
        if (name.includes("ScrollHelper"))
          return {
            __esModule: true,
            default: { scrollToTop() {}, scrollToElement() {} },
          };
        if (name === "@selldone/core-js")
          return {
            FileHelper: {
              DownloadText: (...args) => downloads.push(args),
              LoadFile: () =>
                new Promise((resolve, reject) =>
                  fileLoads.push({ resolve, reject }),
                ),
            },
          };
        return { __esModule: true, default: {} };
      },
      window: {
        API: api,
        innerWidth: 1200,
        addEventListener: (...args) => listeners.push(["add", ...args]),
        removeEventListener: (...args) => listeners.push(["remove", ...args]),
      },
      document: dom,
      axios: {
        ...Object.fromEntries(
          ["get", "post", "put"].map((method) => [
            method,
            (url, payload) => request(method, url, payload),
          ]),
        ),
        request: ({ method, url, data }) =>
          request(method.toLowerCase(), url, data),
      },
      setTimeout,
      clearTimeout,
      console,
    },
  );
  return exports;
}
function sfc(relative, name) {
  const source = read(relative);
  const { descriptor, errors } = parse(source);
  assert.deepEqual(errors, []);
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: name,
    id: "email-editor-check",
  });
  assert.deepEqual(template.errors, []);
  for (const style of descriptor.styles) {
    assert.equal(style.scoped, true, `${name} styles stay feature-scoped.`);
    assert.deepEqual(
      compileStyle({
        source: style.content,
        filename: name,
        id: "email-editor-check",
        scoped: true,
        preprocessLang: style.lang,
      }).errors,
      [],
    );
  }
  return { source, descriptor, template };
}
const editor = sfc("./BEmailMarketingEditor.vue", "BEmailMarketingEditor.vue");
// The designer's own blocks, canvas and inspector checks live in design/BEmailDesigner.test.mjs.
const designBlocks = evaluate(read("./design/EmailBlocks.ts"));
const designTemplates = evaluate(read("./design/EmailTemplates.ts"), {
  "./EmailBlocks.ts": designBlocks,
});
const component = evaluate(editor.descriptor.script.content, {
  "./design/EmailBlocks.ts": designBlocks,
  "./design/EmailTemplates.ts": designTemplates,
}).default;
const vue = require("vue");
const { renderToString } = require("@vue/server-renderer");
const attr = (record, name) =>
  Object.entries(record.attrs).find(
    ([key]) =>
      key.replaceAll("-", "").toLowerCase() ===
      name.replaceAll("-", "").toLowerCase(),
  )?.[1];
async function renderNative(view, definition, props, data = {}) {
  const records = [];
  const renderExports = {};
  vm.runInNewContext(
    ts.transpileModule(view.template.code, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    { exports: renderExports, require: () => vue },
  );
  const inert = (name) =>
    vue.defineComponent({
      inheritAttrs: false,
      inertName: name,
      setup(_props, { attrs, slots }) {
        const instance = vue.getCurrentInstance();
        return () => {
          // Slot content renders inside the stub that receives it.
          const within = [];
          for (let parent = instance.parent; parent; parent = parent.parent)
            if (parent.type.inertName) within.push(parent.type.inertName);
          records.push({
            name,
            attrs: { ...attrs },
            slots: Object.keys(slots),
            within,
          });
          const raw = name === "VCombobox"
            ? Object.assign(new String("Inter"), { toColor: () => "#777777" })
            : "Inter";
          const children = Object.values(slots).flatMap((slot) =>
            slot({
              props: {},
              item: raw,
              internalItem: { raw },
              element: { type: "SUBSCRIBED", subscribed: true },
              index: 0,
            }),
          );
          return vue.h("div", { "data-native": name }, children);
        };
      },
    });
  const app = vue.createSSRApp(
    {
      ...definition,
      data() {
        return { ...definition.data.call(this), ...data };
      },
      render: renderExports.render,
      components: Object.fromEntries(
        Object.keys(definition.components || {}).map((name) => [
          name,
          inert(name),
        ]),
      ),
    },
    props,
  );
  app.config.warnHandler = () => {};
  const tags = new Set(
    Array.from(
      view.source.matchAll(/<((?:v|u|s|b)-[a-z-]+)/g),
      ([, tag]) => tag,
    ),
  );
  for (const tag of tags) {
    const name = tag
      .split("-")
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join("");
    app.component(name, inert(name));
  }
  Object.assign(app.config.globalProperties, {
    $t: (key) => key,
    $tm: () => [],
    $rt: String,
    $n: String,
    $route: {
      name: "BPageEmailMarketingEdit",
      params: { shop_id: 7, email_id: props.email?.id },
    },
    $router: { push() {} },
    $i18n: { locale: "en" },
    $vuetify: {
      theme: { current: { dark: false, colors: {} } },
      display: { width: 1200 },
    },
    GlobalRules: rules,
    readShopAccess: () => readAccess,
    writeShopAccess: () => writeAccess,
    USER: () => ({ id: 11 }),
    getShopImagePath: () => "shop.svg",
    getShopIcon: () => "shop.svg",
    getUserAvatar: () => "user.svg",
    getLocalTimeString: String,
    getLocalDateString: String,
    require: () => "asset.svg",
    isRTL: () => false,
  });
  app.config.warnHandler = () => {};
  const requestsBefore = requests.length;
  const html = await renderToString(app);
  assert(
    requests.slice(requestsBefore).every(isReviewRead),
    "Rendering the editor only reads the audience count and review context; it cannot save or send mail.",
  );
  return { records, html };
}
// Shared customer funnel and filter designer (the Marketing funnel page mounts them).
const { Customer } = evaluate(
  read("../../../../core-js/models/shop/customer/customer.model.ts"),
  { "../club": { Club: { Levels: {} } } },
);
const funnelSfc = sfc(
  "../../customer/funnel/BCustomersFunnel.vue",
  "BCustomersFunnel.vue",
);
const funnel = evaluate(funnelSfc.descriptor.script.content, {
  "@selldone/core-js": {
    Customer,
    FileHelper: { DownloadBlobFile: (...args) => downloads.push(args) },
  },
}).default;
const filterDesignSfc = sfc(
  "../../customer/filter/design/BCustomersFilterDesign.vue",
  "BCustomersFilterDesign.vue",
);
const filterDesign = evaluate(
  filterDesignSfc.descriptor.script.content,
).default;
assert.equal(funnel.data().filter_types, Customer.Filters);
assert.deepEqual(Object.keys(Customer.Filters).sort(), [
  "LAST_BUY_DATE",
  "LEVEL",
  "LIMIT",
  "LOCATION",
  "LOGIN_DATE",
  "NOT_PURCHASED",
  "REGISTER_DATE",
  "SEGMENTS",
  "SEX",
  "SUBSCRIBED",
]);
assert.equal(funnel.props.readOnly.default, false);
assert.equal(filterDesign.props.readOnly.default, false);
const frozenRules = Object.freeze([
  Object.freeze({ type: "SUBSCRIBED", subscribed: true }),
  Object.freeze({ type: "LIMIT", limit: 24 }),
]);
const frozenPermanent = Object.freeze([
  Object.freeze({ type: "SUBSCRIBED", subscribed: true }),
]);
const readonlyEvents = [];
let reportRefreshes = 0,
  segmentReads = 0;
const readonlyFunnel = {
  ...funnel.data(),
  shop: { id: 7 },
  readOnly: true,
  modelValue: frozenRules,
  permanentFilters: frozenPermanent,
  $t: (key) => key,
  $emit: (...args) => readonlyEvents.push(args),
  refreshFunnel() {
    reportRefreshes++;
  },
  fetchSegments() {
    segmentReads++;
  },
};
funnel.created.call(readonlyFunnel);
assert.equal(reportRefreshes, 1);
assert.equal(segmentReads, 1);
assert.equal(
  readonlyEvents.length,
  0,
  "Opening a readonly audience cannot rewrite saved or permanent filters.",
);
const readonlyDesigner = {
  ...filterDesign.data(),
  readOnly: true,
  modern: true,
  modelValue: frozenRules,
  permanentFilters: frozenPermanent,
  types: Customer.Filters,
  $emit: (...args) => readonlyEvents.push(args),
};
for (const [name, method] of Object.entries(filterDesign.methods))
  readonlyDesigner[name] = method.bind(readonlyDesigner);
readonlyDesigner.moveItem(1, -1);
readonlyDesigner.deleteItem(1);
readonlyDesigner.addDialog("LIMIT");
readonlyDesigner.editDialog(frozenRules[1]);
readonlyDesigner.add();
assert.equal(readonlyEvents.length, 0);
assert.equal(
  filterDesign.computed.dragOptions.call(readonlyDesigner).disabled,
  true,
);
assert.equal(readonlyDesigner.canMoveItem(1, 0), false);
filterDesign.created.call({ ...readonlyDesigner, modelValue: null });
assert.equal(
  readonlyEvents.length,
  0,
  "A missing readonly model is not initialized through an update event.",
);
readonlyDesigner.show_add = true;
readonlyDesigner.add_item = { type: "LIMIT", limit: 50 };
readonlyDesigner.drag = true;
filterDesign.watch.readOnly.call(readonlyDesigner, true);
assert.equal(readonlyDesigner.show_add, false);
assert.equal(readonlyDesigner.add_item, null);
assert.equal(readonlyDesigner.drag, false);
filterDesign.created.call({
  ...readonlyDesigner,
  modelValue: null,
  readOnly: false,
});
assert.deepEqual(
  plain(readonlyEvents.pop()),
  ["update:modelValue", []],
  "Default editable callers retain null-model initialization.",
);
const fixedRules = [
  { type: "SUBSCRIBED", subscribed: true },
  { type: "LIMIT", limit: 24 },
  { type: "LOCATION", countries: ["US"] },
];
const fixedEvents = [];
const fixedDesigner = {
  ...filterDesign.data(),
  readOnly: false,
  modern: true,
  modelValue: fixedRules,
  permanentFilters: [{ type: "SUBSCRIBED", subscribed: true }],
  types: Customer.Filters,
  $emit: (...args) => fixedEvents.push(args),
};
for (const [name, method] of Object.entries(filterDesign.methods))
  fixedDesigner[name] = method.bind(fixedDesigner);
fixedDesigner.editDialog(fixedRules[0]);
fixedDesigner.deleteItem(0);
fixedDesigner.moveItem(0, 1);
fixedDesigner.moveItem(1, -1);
assert.equal(fixedDesigner.show_add, false);
assert.equal(
  fixedEvents.length,
  0,
  "The permanent Subscribed row cannot be edited, deleted or reordered.",
);
assert.equal(
  fixedDesigner.canMoveItem(2, 0),
  false,
  "An optional rule cannot cross the fixed first rule.",
);
assert.equal(fixedDesigner.canMoveItem(0, 2), false);
for (const [index, target] of [
  [-1, 1],
  [1, -1],
  [3, 1],
  [1, 3],
]) {
  assert.equal(
    fixedDesigner.canMoveItem(index, target),
    false,
    "Drag destinations outside the current filter list are rejected.",
  );
}
assert.equal(fixedRules[0].subscribed, true);
fixedDesigner.moveItem(1, 1);
assert.deepEqual(
  plain(fixedEvents[0][1].map((rule) => rule.type)),
  ["SUBSCRIBED", "LOCATION", "LIMIT"],
  "Optional rules remain reorderable below Subscribed.",
);
assert.deepEqual(
  fixedRules.map((rule) => rule.type),
  ["SUBSCRIBED", "LIMIT", "LOCATION"],
  "Reordering emits a new list without mutating the parent draft in place.",
);
const fixedView = await renderNative(filterDesignSfc, filterDesign, {
  modern: true,
  readOnly: false,
  modelValue: fixedRules,
  permanentFilters: fixedDesigner.permanentFilters,
  types: Customer.Filters,
});
const drag = fixedView.records.find((record) => record.name === "draggable");
assert(drag);
assert.equal(attr(drag, "item-key"), "type");
assert.equal(attr(drag, "disabled"), false);
assert.equal(
  attr(drag, "handle"),
  ".b-customers-filter-design-modern__handle",
  "Modern filters drag only by their dedicated handle, leaving edit actions usable.",
);
assert.equal(
  attr(drag, "move")({ draggedContext: { index: 2, futureIndex: 0 } }),
  false,
);
assert.equal(
  attr(drag, "move")({ draggedContext: { index: 1, futureIndex: 2 } }),
  true,
);
assert(
  !fixedView.html.includes('class="b-customers-filter-design-modern__actions"'),
  "The fixed rule has no edit/reorder/delete action group.",
);
assert(
  fixedView.records.some(
    (record) =>
      record.name === "VIcon" &&
      attr(record, "class") ===
        "b-customers-filter-design-modern__handle--fixed",
  ),
  "Subscribed exposes a muted position marker rather than a draggable handle.",
);
assert(
  !fixedView.records.some((record) =>
    String(attr(record, "class") || "")
      .split(/\s+/)
      .includes("b-customers-filter-design-modern__handle"),
  ),
  "The mandatory row is excluded from the sortable handle selector.",
);
assert.equal(
  attr(
    fixedView.records.find((record) => record.name === "BCustomersFilterItem"),
    "modern",
  ),
  true,
  "Modern filter rows pass their presentation mode to the native item.",
);
const draftRules = Object.freeze([
  Object.freeze({ type: "SUBSCRIBED", subscribed: true }),
  Object.freeze({ type: "LEVEL", levels: Object.freeze(["BRONZE"]) }),
]);
const draftEvents = [];
const draftDesigner = {
  ...filterDesign.data(),
  readOnly: false,
  modern: true,
  modelValue: draftRules,
  permanentFilters: frozenPermanent,
  types: Customer.Filters,
  $t: (key) => key,
  $emit: (...args) => draftEvents.push(args),
  AddOrUpdateItemByID: evaluate(read("../../../mixin/CoreMixin.ts")).default
    .methods.AddOrUpdateItemByID,
};
for (const [name, method] of Object.entries(filterDesign.methods))
  draftDesigner[name] = method.bind(draftDesigner);
draftDesigner.editDialog(draftRules[1]);
assert.notEqual(draftDesigner.add_item, draftRules[1]);
assert.notEqual(draftDesigner.add_item.levels, draftRules[1].levels);
draftDesigner.add_item.levels.push("GOLD");
draftDesigner.show_add = false;
assert.deepEqual(draftRules[1].levels, ["BRONZE"]);
assert.equal(
  draftEvents.length,
  0,
  "Closing an unapplied filter emits no changes.",
);
draftDesigner.editDialog(draftRules[1]);
assert.deepEqual(plain(draftDesigner.add_item.levels), ["BRONZE"]);
draftDesigner.add_item.levels = ["SILVER"];
draftDesigner.add();
const appliedRules = draftEvents.pop();
assert.equal(appliedRules[0], "update:modelValue");
assert.notEqual(appliedRules[1], draftRules);
assert.equal(appliedRules[1][0], draftRules[0]);
assert.deepEqual(plain(appliedRules[1][1]), {
  type: "LEVEL",
  levels: ["SILVER"],
});
assert.deepEqual(draftRules[1].levels, ["BRONZE"]);
assert.equal(draftDesigner.show_add, false);
assert.equal(draftDesigner.add_item, null);
draftDesigner.addDialog("LIMIT");
draftDesigner.add_item.limit = 15;
draftDesigner.add();
assert.deepEqual(
  plain(draftEvents.pop()[1].map((rule) => rule.type)),
  ["SUBSCRIBED", "LEVEL", "LIMIT"],
  "Adding a rule appends it to a fresh draft without changing fixed-rule order.",
);
assert.equal(draftRules.length, 2);
assert.equal(
  draftDesigner.getInputLabel({ title: "Custom field" }, "custom"),
  "Custom field",
  "Custom filter definitions retain their supplied field titles.",
);
const inputComponents = {
  date: "UDateInput",
  boolean: "USmartSwitch",
  number: "UNumberInput",
  enum: "VSelect",
  countries: "SCountrySelect",
  segments: "VCombobox",
};
const sampleInputs = {
  start: "2026-10-20T00:00:00.000Z",
  end: "2026-11-05T00:00:00.000Z",
  levels: ["BRONZE"],
  subscribed: true,
  sex: ["MALE"],
  countries: ["US"],
  limit: 15,
  segments: ["VIP"],
  or: false,
};
for (const definition of Object.values(Customer.Filters)) {
  const dialogView = await renderNative(
    filterDesignSfc,
    filterDesign,
    {
      modern: true,
      modelValue: draftRules,
      types: Customer.Filters,
      segments: ["VIP"],
    },
    {
      show_add: true,
      add_type: definition,
      add_item: { type: definition.type, ...sampleInputs },
    },
  );
  for (const [key, input] of Object.entries(definition.inputs || {})) {
    const field = dialogView.records.find(
      (record) =>
        record.name === inputComponents[input.type] &&
        attr(record, "label") === `user_funnel.workspace.fields.${key}`,
    );
    assert(field, `${definition.type}.${key} keeps its named native control.`);
    assert.deepEqual(plain(attr(field, "model-value")), sampleInputs[key]);
    if (input.type === "date") {
      assert.equal(attr(field, "return-utc"), "");
      assert.equal(attr(field, "clearable"), "");
    }
    if (input.type === "boolean") {
      assert.equal(attr(field, "accessible"), true);
      assert.equal(attr(field, "aria-label"), attr(field, "label"));
    }
    if (input.type === "enum") {
      assert.equal(attr(field, "multiple"), input.multiple);
      assert.equal(attr(field, "item-value"), input.item_value || "code");
      assert.deepEqual(plain(attr(field, "items")), plain(input.items));
    }
    if (input.type === "countries") {
      assert.equal(attr(field, "item-value"), "alpha2");
      assert.equal(attr(field, "multiple"), "");
    }
    if (input.type === "segments") {
      const logic = dialogView.records.find(
        (record) =>
          record.name === "USmartSwitch" &&
          attr(record, "label") === "user_funnel.workspace.logic",
      );
      assert(logic);
      assert.equal(attr(logic, "accessible"), true);
      assert.equal(attr(logic, "aria-label"), "user_funnel.workspace.logic");
      assert.equal(attr(logic, "model-value"), false);
      assert.equal(
        attr(logic, "false-title"),
        "user_funnel.workspace.all_segments",
      );
      assert.equal(
        attr(logic, "true-title"),
        "user_funnel.workspace.any_segment",
      );
    }
  }
  if (!definition.inputs)
    assert(dialogView.html.includes("user_funnel.workspace.no_options"));
}
const customDefinition = {
  type: "CUSTOM",
  title: "Custom filter",
  description: "Custom filter settings",
  inputs: { custom: { type: "combobox", title: "Custom tags" } },
};
const customView = await renderNative(
  filterDesignSfc,
  filterDesign,
  {
    modern: true,
    modelValue: draftRules,
    types: { ...Customer.Filters, CUSTOM: customDefinition },
    segments: ["VIP"],
  },
  {
    show_add: true,
    add_type: customDefinition,
    add_item: { type: "CUSTOM", custom: ["VIP"] },
  },
);
const customField = customView.records.find(
  (record) =>
    record.name === "VCombobox" && attr(record, "label") === "Custom tags",
);
assert(
  customField,
  "Custom combobox filters retain their native input branch.",
);
assert.deepEqual(plain(attr(customField, "model-value")), ["VIP"]);
assert.equal(attr(customField, "multiple"), "");
fixedDesigner.modern = false;
fixedDesigner.editDialog(fixedRules[0]);
assert.equal(
  fixedDesigner.show_add,
  true,
  "Default legacy editing keeps its original behavior.",
);
assert.equal(fixedDesigner.canMoveItem(2, 0), true);
const readonlyView = await renderNative(
  funnelSfc,
  { ...funnel, created() {} },
  {
    modern: true,
    readOnly: true,
    shop: { id: 7 },
    modelValue: frozenRules,
    permanentFilters: frozenPermanent,
    "onUpdate:modelValue": (...args) =>
      readonlyEvents.push(["update:modelValue", ...args]),
  },
);
const nativeDesigner = readonlyView.records.find(
  (record) => record.name === "BCustomersFilterDesign",
);
assert(nativeDesigner);
assert.equal(attr(nativeDesigner, "read-only"), true);
attr(nativeDesigner, "onUpdate:modelValue")([{ type: "LIMIT", limit: 99 }]);
assert(
  !readonlyEvents.some(([event]) => event === "update:modelValue"),
  "Readonly designer updates are not forwarded to the caller's rules.",
);
assert(
  readonlyView.records.some(
    (record) =>
      record.name === "VBtn" &&
      attr(record, "prepend-icon") === "refresh" &&
      !attr(record, "disabled"),
  ),
);
assert(
  readonlyView.records.some(
    (record) =>
      record.name === "VBtn" &&
      attr(record, "prepend-icon") === "download" &&
      !attr(record, "disabled"),
  ),
  "Readonly recipients retain report Refresh and Download controls.",
);
assert.equal(funnel.props.showFunnel.default, false);
const funnelReport = (counts) =>
  Object.freeze(
    counts.map((count, index) =>
      Object.freeze({ label: `Stage ${index + 1}`, count }),
    ),
  );
const funnelCases = [
  { counts: [45, 45, 45], shares: [1, 1, 1], removed: [0, 0, 0] },
  { counts: [100, 40, 0], shares: [1, 0.4, 0], removed: [0, 60, 40] },
  { counts: [0, 0], shares: [null, null], removed: [0, 0] },
  { counts: [null, 0], shares: [null, null], removed: [0, 0] },
  { counts: [100, null, 20], shares: [1, null, 0.2], removed: [0, 0, 0] },
  { counts: [100, 120], shares: [1, 1.2], removed: [0, 0] },
  {
    counts: [100, -1, NaN, Infinity],
    shares: [1, null, null, null],
    removed: [0, 0, 0, 0],
  },
];
for (const { counts, shares, removed } of funnelCases) {
  const report = funnelReport(counts);
  const stages = funnel.computed.funnelStages.call({ funnel_date: report });
  assert.deepEqual(
    Array.from(stages, (stage) => stage.count),
    counts,
    "A recognizable silhouette must not invent or replace server counts.",
  );
  assert.deepEqual(
    Array.from(stages, (stage) => stage.share),
    shares,
  );
  assert.deepEqual(
    Array.from(stages, (stage) => stage.removed),
    removed,
  );
  assert.deepEqual(
    Array.from(stages, (stage) => stage.hasCount),
    counts.map((count) => Number.isFinite(count) && count >= 0),
  );
  assert.deepEqual(
    Array.from(stages, (stage) => stage.label),
    report.map((stage) => stage.label),
  );
  for (const [index, stage] of stages.entries()) {
    assert(Number.isFinite(stage.top) && Number.isFinite(stage.height));
    assert(stage.top >= 0 && stage.height >= 0);
    assert(stage.top + stage.height <= 360);
    if (index) assert(stage.top > stages[index - 1].top);
  }
}
for (const report of [null, []]) {
  assert.deepEqual(
    plain(funnel.computed.funnelStages.call({ funnel_date: report })),
    [],
  );
}
const manyFunnelStages = funnel.computed.funnelStages.call({
  funnel_date: funnelReport(Array(100).fill(1)),
});
assert(
  manyFunnelStages.every(
    (stage) => Number.isFinite(stage.top) && stage.height >= 0,
  ),
  "Dense or unexpected reports cannot produce negative SVG rectangle heights.",
);
const visualFunnelDefinition = { ...funnel, created() {} };
const visualFunnelProps = {
  modern: true,
  showFunnel: true,
  readOnly: true,
  shop: { id: 7 },
  modelValue: frozenRules,
};
for (const counts of [
  [45, 45, 45],
  [100, 40, 0],
  [0, 0],
  [null, 0],
]) {
  const report = funnelReport(counts);
  const view = await renderNative(
    funnelSfc,
    visualFunnelDefinition,
    visualFunnelProps,
    {
      funnel_date: report,
    },
  );
  assert(view.html.includes('class="b-customers-funnel-modern__visual"'));
  assert.equal(
    [...view.html.matchAll(/class="b-customers-funnel-modern__visual-step"/g)]
      .length,
    counts.length,
  );
  assert(view.html.includes('aria-hidden="true"'));
  assert(!view.html.includes('class="b-customers-funnel-modern__steps"'));
  const rects = [...view.html.matchAll(/<rect\b[^>]*class="([^"]*)"[^>]*>/g)];
  assert.equal(rects.length, counts.length);
  assert.deepEqual(
    rects.map(([, classes]) => classes.includes("__fill--empty")),
    counts.map((count) => !(Number.isFinite(count) && count > 0)),
    "Zero and unavailable counts must not receive a positive-flow fill.",
  );
  const displayedCounts = [
    ...view.html.matchAll(/<strong>([^<]*)<\/strong>/g),
  ].map(([, value]) => value);
  assert.deepEqual(
    displayedCounts,
    counts.map((count) =>
      Number.isFinite(count) && count >= 0 ? String(count) : "—",
    ),
  );
  assert(!view.html.includes("NaN") && !view.html.includes("Infinity"));
  assert(
    view.records.some(
      (record) =>
        record.name === "VBtn" && attr(record, "prepend-icon") === "refresh",
    ),
  );
  assert(
    view.records.some(
      (record) =>
        record.name === "VBtn" && attr(record, "prepend-icon") === "download",
    ),
  );
}
const compactFunnel = await renderNative(
  funnelSfc,
  visualFunnelDefinition,
  { ...visualFunnelProps, showFunnel: false },
  { funnel_date: funnelReport([45, 45, 45]) },
);
assert(compactFunnel.html.includes('class="b-customers-funnel-modern__steps"'));
assert(
  !compactFunnel.html.includes('class="b-customers-funnel-modern__visual"'),
  "The compact audience report stays unchanged unless the caller opts into the funnel.",
);
for (const state of [
  { funnel_date: [] },
  { funnel_date: null },
  { funnel_date: funnelReport([45]), funnel_error: true },
  { funnel_date: funnelReport([45]), busy_refresh: true },
]) {
  const view = await renderNative(
    funnelSfc,
    visualFunnelDefinition,
    visualFunnelProps,
    state,
  );
  assert(!view.html.includes('class="b-customers-funnel-modern__visual"'));
}
let reportIndex = requests.length;
funnel.methods.refreshFunnel.call(readonlyFunnel);
assert.equal(requests[reportIndex].url, "/test/POST_FUNNEL_USERS_COUNT/7");
assert.equal(requests[reportIndex].payload.filters, frozenRules);
requests[reportIndex].resolve({
  data: { error: false, funnel_date: [{ label: "Subscribed", count: 24 }] },
});
await flush();
assert(
  readonlyEvents.some(
    ([event, count]) => event === "update:count" && count === 24,
  ),
);
assert(!readonlyEvents.some(([event]) => event === "update:modelValue"));
reportIndex = requests.length;
funnel.methods.downloadExcel.call(readonlyFunnel);
assert.equal(requests[reportIndex].url, "/test/POST_FUNNEL_USERS_DATA/7");
assert.equal(requests[reportIndex].payload.filters, frozenRules);
requests[reportIndex].resolve({ data: "disposable-report-stub", headers: {} });
await flush();
assert.equal(readonlyFunnel.busy_download, false);

let readAccess = true;
let writeAccess = true;
const structure = () => ({
  color_1: "#0066ef",
  color_2: "#8873ce",
  font_title: "Roboto",
  font_text: "Inter",
  header: { title: "Autumn collection", align: "center" },
  footer: { message: "Thank you" },
  sections: [{ type: "text", title: "Draft copy", text: "Local draft" }],
});
const savedEmail = () => ({
  id: 13,
  shop_id: 7,
  name: "Autumn campaign",
  currency: "EUR",
  schedule_at: null,
  structure: structure(),
  filter: [{ type: "SUBSCRIBED", subscribed: true }],
  subject: "The new collection",
  from: "team",
  cluster_id: 9,
  sent: false,
  in_que: false,
  approve: null,
});
function fixture(overrides = {}) {
  const emitted = [];
  const routes = [];
  const props = {
    shop: {
      id: 7,
      name: "test-shop",
      title: "Test shop",
      currencies: ["USD", "EUR"],
      user_id: 11,
      preferences: {},
    },
    email: savedEmail(),
    initialConfig: null,
    structure: structure(),
    service: { enable: true, cost: 0.01 },
    mailService: {
      enable: true,
      driver: "smtp",
      host: "mail.example.test",
      from: "team@mail.example.test",
    },
    hasEditMode: true,
    ...overrides,
  };
  const state = {
    ...props,
    $props: props,
    $refs: {
      form: { validate: () => Promise.resolve({ valid: true }) },
      send_form: { validate: () => Promise.resolve({ valid: true }) },
    },
    $emit: (...args) => emitted.push(args),
    $router: { push: (route) => routes.push(route) },
    $route: {
      name: "BPageEmailMarketingEdit",
      params: { shop_id: 7, email_id: props.email?.id },
    },
    readShopAccess: () => readAccess,
    writeShopAccess: () => writeAccess,
    USER: () => ({ id: 11 }),
    MergeObjects: (target, patch) => Object.assign(target, patch),
    $t: (key, params = {}) => key + (params.name ? ` ${params.name}` : ""),
    $tm: () => [],
    $rt: String,
    $n: (value) => String(value),
    $i18n: { locale: "en" },
    $vuetify: {
      theme: { current: { dark: false, colors: {} } },
      display: { width: 1200 },
    },
    GlobalRules: rules,
    $nextTick: (callback) => callback?.(),
  };
  Object.assign(state, component.data.call(state));
  for (const [name, method] of Object.entries(component.methods))
    state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(component.computed))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  component.created.call(state);
  return Object.assign(state, { emitted, routes });
}
const reviewState = (state) =>
  Object.fromEntries(state.reviewChecks.map((c) => [c.key, c.state]));

const requestsBeforeOpening = requests.length;
const existing = fixture();
assert.equal(existing.mail_name, "Autumn campaign");
assert.equal(existing.mail_currency, "EUR");
assert.equal(existing.mail_subject, "The new collection");
assert.equal(existing.mail_from, "team");
assert.equal(existing.cluster_id, 9);
assert.equal(existing.filter, existing.email.filter);
assert.deepEqual(plain(fonts.at(-1)), {
  google: { families: ["Roboto", "Inter"] },
});

const create = fixture({
  email: null,
  initialConfig: { name: "New draft", currency: "EUR", cluster_id: 4 },
});
assert.equal(create.mail_name, "New draft");
assert.equal(create.mail_currency, "EUR");
assert.equal(create.cluster_id, 4);
const invalidCurrency = fixture({
  email: null,
  initialConfig: { name: "New draft", currency: "INVALID" },
});
assert.equal(invalidCurrency.mail_currency, "USD");
const designOnly = fixture({ section: "design" });
fixture({ section: "general" });
fixture({ email: null, section: "send" });
assert.equal(
  requests.length,
  requestsBeforeOpening,
  "Opening a campaign outside Review & send, or a new draft, makes no request.",
);
const designKeyBefore = designOnly.audienceKey;
designOnly.email.filter = [{ type: "LIMIT", limit: 5 }];
assert.notEqual(designOnly.audienceKey, designKeyBefore);
component.watch.audienceKey.call(designOnly);
assert.equal(
  requests.length,
  requestsBeforeOpening,
  "Rule changes are not counted before Review & send loads.",
);

// Audience count: Review & send counts the saved rules (owned by the Audience tab).
const audienceStart = requests.length;
const audience = fixture({ section: "send" });
const [countRequest] = requests.slice(audienceStart);
assert.deepEqual(
  requests.slice(audienceStart).map(({ method, url }) => [method, url]),
  [
    ["post", "/test/POST_SHOP_AUDIENCE_PREVIEW/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_SETTINGS/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_BILLING/7"],
  ],
  "Opening Review & send counts the audience and reads its context.",
);
assert.equal(countRequest.payload.filters, audience.email.filter);
assert.equal(audience.users_count, null);
countRequest.resolve({ data: { error: false, total: 42 } });
await flush();
assert.equal(audience.users_count, 42);
assert.equal(audience.audience_error, false);
assert.equal(reviewState(audience).audience, "ok");
for (const failure of ["logical", "network"]) {
  const recount = audience.countAudience();
  if (failure === "logical")
    requests.at(-1).resolve({ data: { error: true, error_msg: "Count failed" } });
  else requests.at(-1).reject(new Error("Local count failure"));
  await recount;
  assert.equal(audience.users_count, null, "A failed count is unknown, not zero.");
  assert.equal(audience.audience_error, true);
  assert.equal(reviewState(audience).audience, "error");
  assert.equal(audience.requestReady, false);
}
const olderCount = audience.countAudience();
const olderRequest = requests.at(-1);
const newerCount = audience.countAudience();
requests.at(-1).resolve({ data: { error: false, total: 7 } });
await newerCount;
olderRequest.resolve({ data: { error: false, total: 99 } });
await olderCount;
assert.equal(audience.users_count, 7, "A late count for older rules is discarded.");
assert.equal(audience.audience_error, false);
const audienceKeyBefore = audience.audienceKey;
audience.email.filter = [
  ...audience.email.filter,
  { type: "LIMIT", limit: 5 },
];
assert.notEqual(audience.audienceKey, audienceKeyBefore);
const recountIndex = requests.length;
component.watch.audienceKey.call(audience);
assert.deepEqual(
  requests
    .slice(recountIndex)
    .map(({ method, url, payload }) => [method, url, plain(payload)]),
  [
    [
      "post",
      "/test/POST_SHOP_AUDIENCE_PREVIEW/7",
      { filters: plain(audience.email.filter) },
    ],
  ],
  "Changed audience rules are counted again once Review & send has loaded.",
);
// Another campaign: its count starts unknown and Review & send loads it again.
const switchIndex = requests.length;
audience.email = { ...savedEmail(), id: 21 };
component.watch.resourceKey.call(audience);
assert.equal(audience.users_count, null, "A count never carries over to another campaign.");
assert.deepEqual(
  requests.slice(switchIndex).map(({ method, url }) => [method, url]),
  [
    ["post", "/test/POST_SHOP_AUDIENCE_PREVIEW/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_SETTINGS/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_BILLING/7"],
  ],
);
requests[recountIndex].resolve({ data: { error: false, total: 64 } });
await flush();
assert.equal(audience.users_count, null, "A late count for the previous campaign is discarded.");

const rendered = await renderNative(editor, component, existing.$props);
assert(
  !rendered.records.some((record) => record.name === "UCurrencyInput"),
  "Persisted currency is immutable context, not an editable input.",
);
const currencyIcon = rendered.records.find(
  (record) => record.name === "UCurrencyIcon",
);
assert(currencyIcon);
assert.equal(attr(currencyIcon, "currency"), "EUR");
const lockedCurrency = rendered.records.find(
  (record) => attr(record, "class") === "b-email-editor__currency-field",
);
assert(lockedCurrency);
assert.notEqual(attr(lockedCurrency, "readonly"), undefined);
assert.equal(attr(lockedCurrency, "model-value"), "EUR");
assert.equal(attr(lockedCurrency, "onUpdate:modelValue"), undefined);
const createRendered = await renderNative(editor, component, create.$props);
const currencyInput = createRendered.records.find(
  (record) => record.name === "UCurrencyInput",
);
assert(currencyInput);
assert.equal(attr(currencyInput, "return-object"), false);
assert.deepEqual(plain(attr(currencyInput, "active-currencies")), [
  "USD",
  "EUR",
]);
assert(
  !rendered.records.some((record) => record.name === "BCustomersFunnel"),
  "The Audience tab owns the rules; the editor no longer mounts a funnel.",
);
// Design tab: the email designer edits this campaign's structure; File sits in its toolbar.
const designer = rendered.records.find(
  (record) => record.name === "BEmailDesigner",
);
assert(designer, "The Design tab mounts the email designer.");
assert.equal(vue.toRaw(attr(designer, "structure")), existing.structure);
assert.equal(vue.toRaw(attr(designer, "shop")), existing.shop);
assert.equal(vue.toRaw(attr(designer, "email")), existing.email);
assert.equal(attr(designer, "editable"), true);
assert.equal(
  attr(designer, "sender-name"),
  "Test shop",
  "Without settings the shop name is the From name.",
);
assert.equal(attr(designer, "subject"), "The new collection");
for (const event of ["drop-file", "apply-template", "use-design", "insert-tag"])
  assert.equal(
    typeof attr(designer, `on-${event}`),
    "function",
    `${event} reaches the editor.`,
  );
assert.deepEqual(designer.slots, ["toolbar"]);
const fileMenu = rendered.records.find(
  (record) =>
    record.name === "VList" &&
    String(attr(record, "class") || "")
      .split(/\s+/)
      .includes("b-email-editor__file-menu"),
);
assert(fileMenu, "The File menu renders.");
assert(
  fileMenu.within.includes("BEmailDesigner"),
  "The File menu sits in the designer toolbar.",
);
const fileItems = (view) =>
  view.records
    .filter(
      (record) =>
        record.name === "VListItem" && record.within.includes("BEmailDesigner"),
    )
    .map((record) => attr(record, "title"));
assert.deepEqual(fileItems(rendered), [
  "email_builder.design.file_import",
  "email_builder.design.file_export",
  "email_builder.design.file_html",
  "email_builder.design.file_open",
]);
const fileOpen = rendered.records.find(
  (record) =>
    record.name === "VListItem" &&
    attr(record, "title") === "email_builder.design.file_open",
);
assert.equal(attr(fileOpen, "href"), "/test/GET_EMAIL_RENDER/7/13");
assert.equal(attr(fileOpen, "rel"), "noopener noreferrer");
for (const [label, props, access] of [
  ["sent", { ...existing.$props, email: { ...savedEmail(), sent: true } }, true],
  ["queued", { ...existing.$props, email: { ...savedEmail(), in_que: true } }, true],
  ["view-only", { ...existing.$props, hasEditMode: false }, true],
  ["write", existing.$props, false],
]) {
  writeAccess = access;
  const view = await renderNative(editor, component, props);
  const locked = view.records.find((record) => record.name === "BEmailDesigner");
  assert.equal(
    attr(locked, "editable"),
    false,
    `${label} opens the designer read-only.`,
  );
  assert(
    !fileItems(view).includes("email_builder.design.file_import"),
    `${label} cannot import a design.`,
  );
  assert(fileItems(view).includes("email_builder.design.file_export"));
}
writeAccess = true;
const newDesigner = createRendered.records.find(
  (record) => record.name === "BEmailDesigner",
);
assert.equal(attr(newDesigner, "editable"), true);
assert.deepEqual(
  fileItems(createRendered),
  ["email_builder.design.file_import"],
  "A new draft has nothing saved to export.",
);
// Review & send: the fee comes from billing and a counted audience, never a guessed zero.
const reviewRender = await renderNative(editor, component, existing.$props, {
  active_section: "send",
});
const feeCard = reviewRender.records.find(
  (record) => record.name === "BEmailFeeCard",
);
assert(feeCard);
assert.equal(attr(feeCard, "recipients"), null, "An uncounted audience has no fee yet.");
assert.equal(attr(feeCard, "price"), null, "No price is shown before billing loads.");
assert(reviewRender.records.some((record) => record.name === "BEmailReviewChecks"));
assert.match(reviewRender.html, /b-email-editor__request/);
assert(!reviewRender.records.some((record) => record.name === "BEmailReviewState"));
const sentReview = await renderNative(
  editor,
  component,
  { ...existing.$props, email: { ...savedEmail(), sent: true } },
  { active_section: "send" },
);
assert(
  sentReview.records.some((record) => record.name === "BEmailReviewState"),
  "A sent campaign shows its review state instead of the request bar.",
);
assert(!sentReview.html.includes("b-email-editor__request"));
assert(
  !sentReview.records.some((record) =>
    ["BEmailReviewChecks", "BEmailFeeCard"].includes(record.name),
  ),
);
assert.deepEqual(plain(existing.editorSections.map((section) => section.key)), [
  "general",
  "design",
  "send",
]);
const sectionsBefore = plain(existing.structure);
const panelClasses = {
  general: "b-email-editor__panel",
  design: "b-email-editor__design",
  send: "b-email-editor__review",
};
for (const section of ["general", "design", "send"]) {
  const selected = await renderNative(editor, component, existing.$props, {
    active_section: section,
  });
  const panels = Array.from(selected.html.matchAll(/<section\b[^>]*>/g), ([markup]) => ({
    markup,
    panel: (markup.match(/class="([^"]*)"/)?.[1] || "")
      .split(/\s+/)
      .find((name) => Object.values(panelClasses).includes(name)),
  })).filter(({ panel }) => panel);
  assert.equal(
    panels.length,
    3,
    "Every section remains mounted while local navigation changes.",
  );
  assert.deepEqual(
    panels
      .filter(({ markup }) => !/display:none/.test(markup))
      .map(({ panel }) => panel),
    [panelClasses[section]],
  );
  assert.equal(
    (selected.html.match(/aria-current="location"/g) || []).length,
    1,
  );
  assert(
    selected.records.some(
      (record) =>
        record.name === "VTextField" &&
        attr(record, "id") === "mail_name" &&
        attr(record, "model-value") === "Autumn campaign",
    ),
  );
  assert(
    selected.records.some(
      (record) => record.name === "VForm" && attr(record, "onSubmit"),
    ),
    "Native save/send form handling stays available.",
  );
}
assert.deepEqual(
  plain(existing.structure),
  sectionsBefore,
  "Navigating sections retains the unsaved design.",
);
for (const action of rendered.records.filter(
  (record) =>
    record.name === "VBtn" &&
    attr(record, "color") === "primary" &&
    attr(record, "variant") === "flat",
)) {
  assert(
    attr(action, "prepend-icon"),
    "Every main action retains its purpose icon.",
  );
}

// Templates replace the design after a confirm; the preview text, subject and audience stay.
const updates = (state) =>
  state.emitted.filter(([event]) => event === "update:structure");
const templated = fixture();
templated.structure.preheader = "Kept preview text";
let noticeIndex = notices.length;
let updatesBefore = updates(templated).length;
templated.applyTemplate("holiday");
assert.equal(notices[noticeIndex]?.[0], "danger", "Replacing a design asks first.");
assert.equal(updates(templated).length, updatesBefore, "Nothing changes before the confirm.");
notices[noticeIndex][4]();
const holiday = updates(templated).at(-1)[1];
assert.deepEqual(
  plain(holiday),
  plain({
    ...designTemplates.buildEmailTemplate("holiday", templated.$t),
    preheader: "Kept preview text",
  }),
);
assert(designBlocks.emailIsValidDesign(holiday));
assert.deepEqual(plain(fonts.at(-1)), {
  google: { families: ["Playfair Display", "Inter"] },
});
const blankDesign = fixture({ structure: { sections: [] } });
noticeIndex = notices.length;
blankDesign.applyTemplate("arrivals");
assert.equal(notices.length, noticeIndex, "An empty design is replaced without a confirm.");
assert.deepEqual(
  plain(updates(blankDesign).at(-1)[1]),
  plain(designTemplates.buildEmailTemplate("arrivals", blankDesign.$t)),
);
for (const change of ["missing", "access"]) {
  const late = fixture();
  updatesBefore = updates(late).length;
  late.applyTemplate(change === "missing" ? "missing" : "flash");
  if (change === "access") writeAccess = false;
  notices.at(-1)[4]();
  writeAccess = true;
  assert.equal(
    updates(late).length,
    updatesBefore,
    `A ${change} template changes nothing after the confirm.`,
  );
}

// Use design: reads another campaign of this shop, checks it, then asks before replacing.
const pastDesign = designTemplates.buildEmailTemplate("winback", (key) => key);
const reuseResponse = (email) => ({ data: { error: false, email } });
const reusing = fixture();
let reuseIndex = requests.length;
let reuse = reusing.useDesign(21);
assert.deepEqual(
  [
    requests[reuseIndex].method,
    requests[reuseIndex].url,
    plain(requests[reuseIndex].payload),
  ],
  ["get", "/test/GET_EMAIL_INFO/7/21", { params: { offset: 0, days: 1 } }],
);
requests[reuseIndex].resolve(
  reuseResponse({ id: 21, name: "Win back", structure: pastDesign }),
);
await reuse;
assert.deepEqual(notices.at(-1).slice(0, 3), [
  "danger",
  "email_builder.design.replace_title",
  "email_builder.design.reuse_message Win back",
]);
updatesBefore = updates(reusing).length;
notices.at(-1)[4]();
const reused = updates(reusing).at(-1)[1];
assert.equal(updates(reusing).length, updatesBefore + 1);
assert.deepEqual(plain(reused), plain(pastDesign));
assert.notEqual(reused, pastDesign, "A reused design is a copy.");
for (const [label, result] of [
  ["unknown block", reuseResponse({ id: 21, structure: { sections: [{ type: "html" }] } })],
  ["no sections", reuseResponse({ id: 21, structure: { header: {} } })],
  ["another campaign", reuseResponse({ id: 22, structure: pastDesign })],
  ["missing", reuseResponse(null)],
  ["error", { data: { error: true, error_msg: "No access" } }],
  ["network", null],
]) {
  const refused = fixture();
  reuseIndex = requests.length;
  noticeIndex = notices.length;
  updatesBefore = updates(refused).length;
  reuse = refused.useDesign(21);
  if (result) requests[reuseIndex].resolve(result);
  else requests[reuseIndex].reject(new Error("Local read failure"));
  await reuse;
  assert.deepEqual(
    notices.slice(noticeIndex).map(([kind, , message]) => [kind, message]),
    [
      label === "network"
        ? ["network", undefined]
        : ["error", label === "error" ? "No access" : "email_builder.workspace.template_invalid"],
    ],
    `${label} is refused.`,
  );
  assert.equal(updates(refused).length, updatesBefore);
}
for (const change of ["email", "unmount"]) {
  const stale = fixture();
  reuseIndex = requests.length;
  reuse = stale.useDesign(21);
  if (change === "email") stale.email = { ...savedEmail(), id: 99 };
  noticeIndex = notices.length;
  updatesBefore = updates(stale).length;
  if (change === "unmount") {
    requests[reuseIndex].resolve(reuseResponse({ id: 21, structure: pastDesign }));
    await reuse;
    component.beforeUnmount.call(stale);
    notices.at(-1)[4]();
  } else {
    requests[reuseIndex].resolve(reuseResponse({ id: 21, structure: pastDesign }));
    await reuse;
    assert.equal(notices.length, noticeIndex, "A late design read for another campaign is ignored.");
  }
  assert.equal(updates(stale).length, updatesBefore, `${change} discards a late design.`);
}

// Merge tags type at the cursor, only in a field inside this editor.
const tagging = fixture({ section: "design" });
const tagField = { tagName: "INPUT" };
tagging.$el = { contains: (element) => element === tagField };
dom.activeElement = tagField;
noticeIndex = notices.length;
tagging.insertTag("first_name");
assert.deepEqual(dom.typed.at(-1), ["insertText", "{{first_name}}"]);
assert.equal(notices.length, noticeIndex);
dom.activeElement = { tagName: "INPUT" };
let typedBefore = dom.typed.length;
tagging.insertTag("shop_name");
assert.equal(dom.typed.length, typedBefore, "A field outside the editor is never typed into.");
assert.deepEqual(notices.at(-1), ["warning", null, "email_builder.design.tag_cursor"]);
dom.activeElement = null;

const payloadKeys = [
  "cluster_id",
  "currency",
  "from",
  "name",
  "schedule_at",
  "sender_name",
  "structure",
  "subject",
];
// Only a new campaign carries starting rules; the Audience tab saves them afterwards.
const createPayloadKeys = [...payloadKeys, "filter"].sort();
const updatedEmail = (state, patch = {}) => ({
  ...state.email,
  name: state.mail_name,
  structure: state.structure,
  filter: state.filter,
  ...patch,
});
const response = (email) => ({ data: { error: false, email } });
async function settle(operation, requestIndex, result) {
  requests[requestIndex].resolve(result);
  await operation;
  await flush();
}

const edit = fixture();
edit.mail_name = "Updated draft";
edit.mail_currency = "USD";
let index = requests.length;
let operation = edit.saveEmail();
await flush();
assert.equal(requests.length, index + 1);
assert.equal(requests[index].method, "put");
assert.equal(requests[index].url, "/test/PUT_UPDATE_EMAIL/7/13");
assert.deepEqual(Object.keys(requests[index].payload).sort(), payloadKeys);
assert.equal(
  requests[index].payload.currency,
  "EUR",
  "A persisted email keeps its original currency at the write boundary.",
);
assert.equal(requests[index].payload.structure, edit.structure);
assert(
  !("filter" in requests[index].payload),
  "Saving an existing campaign never overwrites the Audience tab's rules.",
);
assert.equal(
  requests[index].payload.sender_name,
  null,
  "An empty From name falls back to the defaults.",
);
assert.equal(requests[index].payload.name, "Updated draft");
await edit.saveEmail();
assert.equal(
  requests.length,
  index + 1,
  "An in-flight save cannot create a duplicate write.",
);
await settle(operation, index, response(updatedEmail(edit)));
assert.equal(edit.busy_save, false);
assert(
  edit.emitted.some(
    ([event, email]) =>
      event === "update:email" && email.name === "Updated draft",
  ),
);
const named = fixture({
  email: { ...savedEmail(), meta: { sender_name: "Autumn Team" } },
});
assert.equal(named.mail_sender_name, "Autumn Team");
named.mail_sender_name = "  Autumn Studio  ";
index = requests.length;
operation = named.saveEmail();
await flush();
assert.equal(requests[index].method, "put");
assert.deepEqual(Object.keys(requests[index].payload).sort(), payloadKeys);
assert.equal(requests[index].payload.sender_name, "Autumn Studio");
await settle(operation, index, response(updatedEmail(named)));
assert.equal(named.isDirty, false, "A saved From name is the new clean draft.");

const inactiveCurrency = fixture();
inactiveCurrency.shop.currencies = ["USD"];
index = requests.length;
operation = inactiveCurrency.saveEmail();
await flush();
assert.equal(
  requests.length,
  index + 1,
  "An existing email remains editable if its immutable currency is no longer active for new emails.",
);
assert.equal(requests[index].payload.currency, "EUR");
await settle(operation, index, response(updatedEmail(inactiveCurrency)));
const invalidNewCurrency = fixture({ email: null });
invalidNewCurrency.mail_name = "New draft";
invalidNewCurrency.mail_currency = "INVALID";
index = requests.length;
await invalidNewCurrency.saveEmail();
assert.equal(
  requests.length,
  index,
  "New emails still require an active currency.",
);

index = requests.length;
operation = create.saveEmail();
await flush();
assert.equal(requests.length, index + 1);
assert.equal(requests[index].method, "post");
assert.equal(requests[index].url, "/test/POST_CREATE_EMAIL/7");
assert.deepEqual(Object.keys(requests[index].payload).sort(), createPayloadKeys);
assert.equal(requests[index].payload.filter, create.filter);
assert.equal(requests[index].payload.currency, "EUR");
await settle(
  operation,
  index,
  response({ ...savedEmail(), id: 14, name: "New draft" }),
);
assert(
  create.routes.some(
    (route) =>
      route.name === "BPageEmailMarketingEdit" && route.params.email_id === 14,
  ),
);

for (const kind of ["sent", "read", "write", "form", "empty-name"]) {
  readAccess = kind !== "read";
  writeAccess = kind !== "write";
  const denied = fixture();
  if (kind === "sent") denied.email.sent = true;
  if (kind === "form")
    denied.$refs.form.validate = () => Promise.resolve({ valid: false });
  if (kind === "empty-name") denied.mail_name = "   ";
  const before = requests.length;
  await denied.saveEmail();
  await flush();
  assert.equal(requests.length, before, `${kind} cannot save.`);
}
readAccess = writeAccess = true;

const sending = fixture();
sending.users_count = 40;
index = requests.length;
operation = sending.SaveAndSendMail(true);
await flush();
assert.equal(
  requests.length,
  index + 1,
  "Send first persists the current draft.",
);
assert.equal(requests[index].url, "/test/PUT_UPDATE_EMAIL/7/13");
await sending.SaveAndSendMail(true);
assert.equal(
  requests.length,
  index + 1,
  "Repeated Send does not duplicate the save or queue request.",
);
requests[index].resolve(response(updatedEmail(sending)));
await flush();
assert.equal(requests.length, index + 2);
assert.equal(requests[index + 1].url, "/test/POST_SEND_EMAIL/7/13");
requests[index + 1].resolve(
  response(updatedEmail(sending, { in_que: true, approve: "PENDING" })),
);
await operation;
await flush();
assert.equal(sending.busy_send, false);

const cancel = fixture({ service: null, mailService: { enable: false } });
cancel.email.in_que = true;
cancel.users_count = 0;
cancel.mail_name = "";
cancel.$refs.form.validate = () => Promise.resolve({ valid: false });
index = requests.length;
operation = cancel.SaveAndSendMail(false);
await flush();
assert.equal(
  requests.length,
  index + 1,
  "Cancel remains available independently of audience, provider and form validity.",
);
assert.equal(requests[index].url, "/test/POST_CANCEL_EMAIL/7/13");
await cancel.SaveAndSendMail(false);
assert.equal(requests.length, index + 1);
await settle(
  operation,
  index,
  response(updatedEmail(cancel, { in_que: false })),
);
assert.equal(cancel.busy_send, false);

for (const failure of ["logical", "network"]) {
  const retry = fixture();
  index = requests.length;
  operation = retry.saveEmail();
  await flush();
  if (failure === "logical")
    requests[index].resolve({
      data: { error: true, error_msg: "Save failed" },
    });
  else requests[index].reject(new Error("Local stub failure"));
  await operation;
  await flush();
  assert.equal(retry.busy_save, false);
  assert(!retry.emitted.some(([event]) => event === "update:email"));
  const beforeRetry = requests.length;
  operation = retry.saveEmail();
  await flush();
  assert.equal(
    requests.length,
    beforeRetry + 1,
    "A failed request can be retried.",
  );
  await settle(operation, beforeRetry, response(updatedEmail(retry)));
}

for (const failure of ["save-error", "send-error", "send-network"]) {
  const failedSend = fixture();
  failedSend.users_count = 12;
  index = requests.length;
  operation = failedSend.SaveAndSendMail(true);
  await flush();
  assert.equal(requests[index].method, "put");
  if (failure === "save-error") {
    requests[index].resolve({
      data: { error: true, error_msg: "Save failed" },
    });
    await operation;
    await flush();
    assert.equal(
      requests.length,
      index + 1,
      "A failed save cannot be followed by a Send request.",
    );
  } else {
    requests[index].resolve(response(updatedEmail(failedSend)));
    await flush();
    assert.equal(requests[index + 1].url, "/test/POST_SEND_EMAIL/7/13");
    if (failure === "send-error")
      requests[index + 1].resolve({
        data: { error: true, error_msg: "Queue failed" },
      });
    else requests[index + 1].reject(new Error("Local queue failure"));
    await operation;
    await flush();
  }
  assert.equal(failedSend.busy_save, false);
  assert.equal(failedSend.busy_send, false);
  assert.equal(failedSend.email.in_que, false);
}

for (const restriction of [
  "sent",
  "read",
  "write",
  "provider",
  "audience",
  "form",
  "new",
]) {
  const deniedSend = fixture(restriction === "new" ? { email: null } : {});
  deniedSend.users_count = restriction === "audience" ? 0 : 12;
  if (restriction === "sent") deniedSend.email.sent = true;
  if (restriction === "read") readAccess = false;
  if (restriction === "write") writeAccess = false;
  if (restriction === "provider") deniedSend.service = null;
  if (restriction === "form")
    deniedSend.$refs.send_form.validate = () =>
      Promise.resolve({ valid: false });
  const before = requests.length;
  await deniedSend.SaveAndSendMail(true);
  await flush();
  assert.equal(requests.length, before, `${restriction} cannot queue mail.`);
  readAccess = writeAccess = true;
}

const validating = fixture();
let finishValidation;
validating.$refs.form.validate = () =>
  new Promise((resolve) => {
    finishValidation = resolve;
  });
index = requests.length;
operation = validating.saveEmail();
writeAccess = false;
finishValidation({ valid: true });
await operation;
assert.equal(
  requests.length,
  index,
  "Authorization is fresh after asynchronous validation.",
);
writeAccess = true;

for (const invalidEmail of [
  null,
  { ...savedEmail(), id: 99 },
  { ...savedEmail(), shop_id: 99 },
]) {
  const invalidResponse = fixture();
  const before = invalidResponse.emitted.length;
  index = requests.length;
  operation = invalidResponse.saveEmail();
  await flush();
  await settle(operation, index, response(invalidEmail));
  assert.equal(
    invalidResponse.emitted.length,
    before,
    "A response for another resource cannot update this editor.",
  );
  assert.equal(invalidResponse.busy_save, false);
}

for (const change of ["email", "shop", "access", "unmount"]) {
  const staleQueue = fixture();
  staleQueue.email.in_que = true;
  index = requests.length;
  operation = staleQueue.SaveAndSendMail(false);
  await flush();
  const before = staleQueue.emitted.length;
  const oldEmail = updatedEmail(staleQueue, { in_que: false });
  if (change === "email") staleQueue.email = { ...savedEmail(), id: 99 };
  if (change === "shop") staleQueue.shop = { ...staleQueue.shop, id: 99 };
  if (change === "access") writeAccess = false;
  if (change === "unmount") component.beforeUnmount.call(staleQueue);
  await settle(operation, index, response(oldEmail));
  assert.equal(
    staleQueue.emitted.length,
    before,
    `${change} discards a late queue response.`,
  );
  writeAccess = true;
}

for (const change of ["email", "shop", "access", "unmount"]) {
  const stale = fixture();
  index = requests.length;
  operation = stale.saveEmail();
  await flush();
  const emittedBefore = stale.emitted.length;
  const noticesBefore = notices.length;
  const oldEmail = updatedEmail(stale, { name: "Late response" });
  if (change === "email") stale.email = { ...savedEmail(), id: 99 };
  if (change === "shop") stale.shop = { ...stale.shop, id: 99 };
  if (change === "access") writeAccess = false;
  if (change === "unmount") component.beforeUnmount.call(stale);
  await settle(operation, index, response(oldEmail));
  assert.equal(
    stale.emitted.length,
    emittedBefore,
    `${change} discards a stale save response.`,
  );
  assert.equal(stale.routes.length, 0);
  assert.equal(notices.length, noticesBefore);
  writeAccess = true;
}

for (const restriction of ["sent", "write", "read"]) {
  readAccess = restriction !== "read";
  writeAccess = restriction !== "write";
  const readonly = fixture();
  if (restriction === "sent") readonly.email.sent = true;
  const before = plain(readonly.structure);
  const emittedBefore = readonly.emitted.length;
  const requestsBefore = requests.length;
  const noticesBefore = notices.length;
  const fileLoadsBefore = fileLoads.length;
  readonly.applyTemplate("holiday");
  await readonly.useDesign(21);
  readonly.showLoadFile();
  readonly.loadFileTemplate({ name: "template.smail" });
  const field = { tagName: "TEXTAREA" };
  readonly.$el = { contains: (element) => element === field };
  dom.activeElement = field;
  typedBefore = dom.typed.length;
  readonly.insertTag("first_name");
  dom.activeElement = null;
  assert.deepEqual(
    plain(readonly.structure),
    before,
    `${restriction} cannot replace or edit the design.`,
  );
  assert.equal(readonly.emitted.length, emittedBefore);
  assert.equal(requests.length, requestsBefore, `${restriction} reads no other design.`);
  assert.equal(fileLoads.length, fileLoadsBefore, `${restriction} opens no design file.`);
  assert.equal(readonly.load_file, false);
  assert.equal(dom.typed.length, typedBefore, `${restriction} cannot type merge tags.`);
  assert.deepEqual(notices.slice(noticesBefore), [
    ["warning", null, "email_builder.design.tag_cursor"],
  ]);
}
readAccess = writeAccess = true;

for (const change of ["none", "email", "access", "unmount"]) {
  const importing = fixture();
  const before = importing.emitted.length;
  const fileIndex = fileLoads.length;
  const importOperation = importing.loadFileTemplate({
    name: "template.smail",
  });
  const imported = structure();
  imported.sections[0].title = "Imported block";
  if (change === "email") importing.email = { ...savedEmail(), id: 99 };
  if (change === "access") writeAccess = false;
  if (change === "unmount") component.beforeUnmount.call(importing);
  fileLoads[fileIndex].resolve(imported);
  await importOperation;
  await flush();
  if (change === "none") {
    assert(
      importing.emitted
        .slice(before)
        .some(
          ([event, value]) =>
            event === "update:structure" && value === imported,
        ),
    );
  } else {
    assert.equal(
      importing.emitted.length,
      before,
      `${change} discards a late template import.`,
    );
  }
  writeAccess = true;
}
for (const [label, design] of [
  ["unknown block", { sections: [{ type: "html", html: "<script></script>" }] }],
  ["no sections", { header: { title: "Imported" } }],
  [
    "too many sections",
    {
      sections: Array.from(
        { length: designBlocks.EMAIL_LIMITS.sections + 1 },
        () => ({ type: "spacer" }),
      ),
    },
  ],
]) {
  const invalidImport = fixture();
  const emittedAt = invalidImport.emitted.length;
  const noticesAt = notices.length;
  const fileIndex = fileLoads.length;
  invalidImport.loadFileTemplate({ name: "template.smail" });
  fileLoads[fileIndex].resolve(design);
  await flush();
  assert.equal(invalidImport.emitted.length, emittedAt, `${label} is not imported.`);
  assert.deepEqual(notices.slice(noticesAt), [
    ["error", null, "email_builder.workspace.template_invalid"],
  ]);
}

// The visible journey must keep optional timing and actual review state in order.
const sendFlow = sfc(
  "./flow/BEmailMarketingSendFlow.vue",
  "BEmailMarketingSendFlow.vue",
);
const flowDefinition = evaluate(
  compileScript(sendFlow.descriptor, {
    id: "email-send-flow-check",
    inlineTemplate: true,
  }).content,
  {
    vuetify: {
      useLocale: () => ({ isRtl: vue.ref(false) }),
      useTheme: () => ({ current: vue.ref({}) }),
    },
  },
).default;
for (const [props, expectedSteps, expectedStatus] of [
  [{ email: null }, ["draft", "review", "provider", "recipients"], null],
  [
    { email: { in_que: true, approve: "PENDING" } },
    ["draft", "review", "provider", "recipients"],
    "pending",
  ],
  [
    {
      email: { in_que: true, approve: "ACCEPT" },
      scheduleEnabled: true,
      scheduleAt: "2030-01-01T10:00:00Z",
    },
    ["draft", "review", "schedule", "provider", "recipients"],
    "accepted",
  ],
  [
    { email: { approve: "REJECT" } },
    ["draft", "review", "provider", "recipients"],
    "rejected",
  ],
  [
    { email: { sent: true, approve: "ACCEPT" } },
    ["draft", "review", "provider", "recipients"],
    "sent",
  ],
]) {
  const app = vue.createSSRApp(flowDefinition, props);
  app.config.warnHandler = () => {};
  app.config.globalProperties.$t = (key) => key;
  const html = await renderToString(app);
  assert.deepEqual(
    Array.from(html.matchAll(/data-flow-node="([^"]+)"/g), ([, step]) => step),
    expectedSteps,
  );
  if (expectedStatus)
    assert(html.includes(`email_builder.workspace.${expectedStatus}`));
  else assert(!html.includes('class="sd-modern-status__dot"'));
}

// ━━━━━━━━━━━━━━━━━━━━━━ Campaign tabs (section mode) ━━━━━━━━━━━━━━━━━━━━━━
// A routed tab shows one section: the campaign header owns navigation.
const designTab = fixture({ section: "design" });
assert.equal(designTab.active_section, "design");
const designTabRender = await renderNative(editor, component, {
  ...designTab.$props,
});
assert.match(designTabRender.html, /b-email-editor--tab/);
assert.match(designTabRender.html, /b-email-editor--wide/);
assert(!designTabRender.html.includes("b-email-editor__nav"));
assert(!designTabRender.html.includes("b-email-editor__page-header"));
assert(!designTabRender.html.includes("b-email-editor__section-footer"));
const fullEditorRender = await renderNative(editor, component, existing.$props);
assert.match(fullEditorRender.html, /b-email-editor__nav/);
assert(!fullEditorRender.html.includes("b-email-editor--tab"));

// Unsaved-change tracking drives the route-leave confirm; discard restores the saved draft.
const dirtyTab = fixture({ section: "send" });
assert.equal(dirtyTab.isDirty, false, "A freshly loaded campaign is clean.");
dirtyTab.mail_subject = "Changed subject";
assert.equal(dirtyTab.isDirty, true);
dirtyTab.discardChanges();
assert.equal(dirtyTab.mail_subject, "The new collection");
assert.equal(dirtyTab.isDirty, false);
assert.deepEqual(
  plain(dirtyTab.emitted.at(-1)),
  ["update:structure", plain(structure())],
  "Discarding puts the saved design back into the campaign shell.",
);
dirtyTab.filter = [{ type: "LIMIT", limit: 3 }];
assert.equal(
  dirtyTab.isDirty,
  false,
  "Audience rules belong to the Audience tab; they are not part of this draft.",
);

// Tab routes reuse one editor instance: only `section` changes on a header click.
const switchTab = (state, section) => {
  const before = state.active_section;
  state.section = section;
  component.watch.section.call(state, section);
  if (state.active_section !== before)
    component.watch.active_section.call(state, state.active_section);
};
const reusedTab = fixture({
  section: "design",
  email: { ...savedEmail(), meta: { sender_name: "Autumn Team" } },
});
assert.equal(reusedTab.mail_sender_name, "Autumn Team", "The From name loads from campaign meta.");
let tabReads = requests.length;
switchTab(reusedTab, "send");
assert.equal(reusedTab.active_section, "send", "Review & send replaces Design.");
assert.equal(reusedTab.isDirty, false, "Switching tabs is not an edit.");
assert.deepEqual(
  requests.slice(tabReads).map(({ method, url }) => [method, url]),
  [
    ["post", "/test/POST_SHOP_AUDIENCE_PREVIEW/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_SETTINGS/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_BILLING/7"],
  ],
  "Switching to Review & send counts the audience and reads its context.",
);
assert.deepEqual(plain(requests[tabReads].payload), {
  filters: plain(reusedTab.email.filter),
});
switchTab(reusedTab, "general");
assert.equal(reusedTab.active_section, "general");
assert.equal(reusedTab.isDirty, false);
switchTab(reusedTab, null);
assert.equal(reusedTab.active_section, "general", "The full editor keeps the section.");
tabReads = requests.length;
switchTab(reusedTab, "send");
assert.equal(
  requests.length,
  tabReads,
  "The audience and Review & send context are read once per campaign.",
);
assert.equal(reusedTab.isDirty, false);
reusedTab.mail_sender_name = "Autumn Studio";
assert.equal(reusedTab.isDirty, true, "Editing the From name is an unsaved change.");
reusedTab.discardChanges();
assert.equal(reusedTab.mail_sender_name, "Autumn Team");
assert.equal(reusedTab.isDirty, false);
const fullToTab = fixture();
switchTab(fullToTab, "design");
assert.equal(fullToTab.active_section, "design");
assert.equal(fullToTab.isDirty, false);
const editedTab = fixture({ section: "design" });
editedTab.mail_subject = "Changed subject";
switchTab(editedTab, "send");
assert.equal(editedTab.isDirty, true, "A tab switch never hides unsaved edits.");
editedTab.discardChanges();
assert.equal(editedTab.isDirty, false);

// A queued request locks editing but keeps Cancel request available.
const queued = fixture({ email: { ...savedEmail(), in_que: true } });
assert.equal(queued.can_edit, false);
assert.equal(queued.sendDisabled, false, "Cancel stays enabled while queued.");
const queuedRender = await renderNative(editor, component, queued.$props);
assert.match(queuedRender.html, /email_builder\.workspace\.queued_locked/);
const sentCampaign = fixture({ email: { ...savedEmail(), sent: true } });
assert.equal(sentCampaign.sendDisabled, true);
// A rejected request stays queued: explain it and show the reviewer's note when present.
const rejectedEmail = {
  ...savedEmail(),
  in_que: true,
  approve: "REJECT",
  meta: { lifecycle: { review_note: "  Fix the hero image  " } },
};
const rejected = fixture({ email: rejectedEmail });
assert.equal(rejected.reviewNote, "Fix the hero image");
assert.equal(rejected.sendDisabled, false, "Cancel stays available after rejection.");
const rejectedRender = await renderNative(editor, component, rejected.$props);
assert.match(rejectedRender.html, /email_builder\.workspace\.rejected_locked/);
assert.match(rejectedRender.html, /Fix the hero image/);
assert(!rejectedRender.html.includes("email_builder.workspace.queued_locked"));
assert.equal(
  fixture({ email: { ...rejectedEmail, meta: null } }).reviewNote,
  null,
  "Campaigns without lifecycle metadata show no note.",
);

// Pre-flight: errors block, warnings only advise, schedule appears when used.
const checks = fixture({ section: "send" });
const checkState = (state) =>
  Object.fromEntries(state.preflightChecks.map((c) => [c.key, c.state]));
checks.users_count = null;
assert.deepEqual(checkState(checks), {
  provider: "ok",
  sender: "ok",
  subject: "warning",
  audience: "pending",
  unsubscribe: "ok",
  links: "ok",
  images: "ok",
});
checks.users_count = 0;
assert.equal(checkState(checks).audience, "error");
checks.users_count = 25;
assert.equal(checkState(checks).audience, "ok");
const richChecks = fixture({
  structure: {
    ...structure(),
    preheader: "Fresh arrivals inside",
    header: { title: "Hi", action: { title: "Shop", tracking: false } },
    sections: [{ type: "image", image: null }],
  },
});
assert.deepEqual(
  [
    checkState(richChecks).subject,
    checkState(richChecks).links,
    checkState(richChecks).images,
  ],
  ["ok", "warning", "warning"],
);
richChecks.mail_subject = "";
assert.equal(checkState(richChecks).subject, "error");
const noFrom = fixture({ mailService: { enable: true, driver: "smtp" } });
assert.equal(checkState(noFrom).sender, "warning", "A provider without a From address only advises.");
assert.equal(noFrom.fromAddress, null);
assert(!("schedule" in checkState(richChecks)));
richChecks.schedule_enable = true;
richChecks.mail_schedule = null;
assert.equal(checkState(richChecks).schedule, "error");
const providerOff = fixture({ mailService: { enable: false } });
assert.equal(checkState(providerOff).provider, "error");
assert.equal(providerOff.canSendTest, false);

// Request review: errors and unfinished checks block it; warnings only advise.
const ready = fixture({ section: "send" });
assert.equal(reviewState(ready).audience, "pending");
assert.equal(ready.requestReady, false, "An uncounted audience blocks the request.");
index = requests.length;
await ready.requestReview();
assert.equal(requests.length, index, "A blocked request sends nothing.");
ready.users_count = 25;
assert.deepEqual(
  Object.values(reviewState(ready)).filter((state) => state !== "ok"),
  ["warning"],
);
assert.equal(ready.requestReady, true, "Warnings never block the request.");
ready.mail_subject = "";
assert.equal(reviewState(ready).subject, "error");
assert.equal(ready.requestReady, false);
ready.mail_subject = "The new collection";
index = requests.length;
operation = ready.requestReview();
await flush();
assert.equal(requests[index].url, "/test/PUT_UPDATE_EMAIL/7/13", "The draft is saved first.");
requests[index].resolve(response(updatedEmail(ready)));
await flush();
await flush();
assert.equal(requests[index + 1].url, "/test/POST_SEND_EMAIL/7/13");
await settle(
  operation,
  index + 1,
  response(updatedEmail(ready, { in_que: true, approve: "PENDING" })),
);

// Wallet: read with Review & send; a short wallet warns but never blocks the request.
const walletStart = requests.length;
const wallet = fixture({ section: "send" });
const walletReads = requests.slice(walletStart);
assert.deepEqual(
  walletReads.map(({ method, url }) => [method, url]),
  [
    ["post", "/test/POST_SHOP_AUDIENCE_PREVIEW/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_SETTINGS/7"],
    ["get", "/test/GET_SHOP_EMAIL_MARKETING_BILLING/7"],
  ],
);
assert(!("wallet" in reviewState(wallet)), "No wallet check before billing loads.");
walletReads[0].resolve({ data: { error: false, total: 25 } });
walletReads[1].resolve({
  data: { error: false, is_owner: true, settings: { sender_name: "Studio" } },
});
walletReads[2].resolve({
  data: {
    error: false,
    price: { per_email: 0.001, currency: "USD" },
    wallet: { access: true, free: 0.01, currency: "USD" },
    limits: { batch_size: 500, run_minutes: 5 },
  },
});
await flush();
await flush();
assert.equal(wallet.users_count, 25);
assert.equal(wallet.senderName, "Studio", "Settings supply the default From name.");
assert.equal(wallet.canReview, true);
assert.equal(reviewState(wallet).wallet, "warning", "A wallet below the fee warns.");
assert.equal(wallet.requestReady, true, "A short wallet never blocks the request.");
wallet.billing.wallet.free = 1;
assert.equal(reviewState(wallet).wallet, "ok", "A wallet that covers the fee passes.");
assert.equal(wallet.requestReady, true);
wallet.billing.wallet.access = false;
assert.equal(reviewState(wallet).wallet, "ok", "A hidden balance is not a warning.");
wallet.billing = { price: null, wallet: null };
assert.equal(reviewState(wallet).wallet, "warning");
index = requests.length;
await wallet.loadReviewContext();
assert.equal(requests.length, index, "Review context is read once per campaign.");

// Send a test: posts to the requester's own address; unsaved edits are saved first.
const tester = fixture({ section: "send" });
assert.equal(tester.canSendTest, true);
index = requests.length;
operation = tester.sendTest();
await flush();
assert.equal(requests.length, index + 1);
assert.equal(requests[index].method, "post");
assert.equal(requests[index].url, "/test/POST_TEST_EMAIL/7/13");
assert.equal(tester.busy_test, true);
await settle(operation, index, { data: { error: false, to: "me@example.test" } });
assert.equal(tester.test_sent_to, "me@example.test");
assert.match(tester.test_sent_at, /^\d{4}-\d{2}-\d{2}T/);
assert.equal(tester.busy_test, false);
const dirtyTester = fixture({ section: "send" });
dirtyTester.mail_subject = "Edited before test";
index = requests.length;
operation = dirtyTester.sendTest();
await flush();
assert.equal(requests[index].method, "put", "Unsaved edits are saved first.");
requests[index].resolve(
  response(updatedEmail(dirtyTester, { subject: "Edited before test" })),
);
await flush();
await flush();
assert.equal(requests[index + 1]?.url, "/test/POST_TEST_EMAIL/7/13");
await settle(operation, index + 1, { data: { error: true, error_msg: "Limit" } });
assert.equal(dirtyTester.test_sent_to, null);
assert.equal(dirtyTester.test_sent_at, null);
assert.deepEqual(notices.at(-1), ["error", null, "Limit"]);
const lockedTester = fixture({ section: "send" });
writeAccess = false;
assert.equal(lockedTester.canSendTest, false);
writeAccess = true;

// Ctrl/Cmd+S saves while this editor is on the page; unmounting removes the listener.
const shortcut = fixture({ section: "design" });
const listenersBefore = listeners.length;
component.mounted.call(shortcut);
assert.deepEqual(listeners.slice(listenersBefore), [
  ["add", "keydown", shortcut.onSaveShortcut],
]);
let prevented = 0;
const keydown = (patch = {}) => ({
  key: "s",
  ctrlKey: true,
  preventDefault: () => prevented++,
  ...patch,
});
index = requests.length;
shortcut.onSaveShortcut(keydown());
assert.equal(requests.length, index, "A detached editor ignores the shortcut.");
shortcut.$el = { isConnected: true };
shortcut.onSaveShortcut(keydown({ ctrlKey: false }));
shortcut.onSaveShortcut(keydown({ altKey: true }));
assert.equal(prevented, 0);
shortcut.onSaveShortcut(keydown({ ctrlKey: false, metaKey: true, key: "S" }));
await flush();
assert.equal(prevented, 1);
assert.equal(requests.length, index + 1);
assert.equal(requests[index].url, "/test/PUT_UPDATE_EMAIL/7/13");
requests[index].resolve(response(updatedEmail(shortcut)));
await flush();
component.beforeUnmount.call(shortcut);
assert.deepEqual(listeners.at(-1), ["remove", "keydown", shortcut.onSaveShortcut]);

console.log(
  "Email editor: scoped SFCs, Design tab designer and File menu, templates/reuse/import/merge tags, guarded save/send/cancel, retry, audience count, campaign tabs, pre-flight, request/wallet readiness, test-send and save-shortcut checks passed.",
);
