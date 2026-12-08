import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { parse, compileScript, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";

// Synthetic connect orders only: no requests, no provider calls, no live values.
const Connect = {
  Modes: Object.fromEntries(
    ["Migration", "Dropshipping", "Marketplace", "Accounting", "Other"].map(
      (code) => [code, { code, title: `connect_mode.${code}.title` }],
    ),
  ),
};
// Values built inside the component realm are compared after a JSON round trip.
const plain = (value) => JSON.parse(JSON.stringify(value));
const notifications = [];
const NotificationService = new Proxy(
  {},
  { get: (_, name) => (...args) => notifications.push([name, ...args]) },
);
const sourceFile = fileURLToPath(
  new URL("./BOrderConnectItem.vue", import.meta.url),
);
function resolveModule(name) {
  const resolved = ts.resolveModuleName(
    name,
    sourceFile,
    {
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      allowImportingTsExtensions: true,
    },
    ts.sys,
  ).resolvedModule;
  assert.ok(resolved, `The real module must resolve: ${name}`);
  return readFileSync(resolved.resolvedFileName, "utf8");
}
function evaluate(source, require) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: {
        esModuleInterop: false,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    { exports, require },
  );
  return exports;
}
const DateConverter = {
  getFromNowString: (value) => `ago:${value}`,
  GetLocalTimeString: (value) => `local:${value}`,
};
const dateMixin = evaluate(
  resolveModule("@selldone/components-vue/mixin/date/DateMixin.ts"),
  (name) => {
    if (name === "@selldone/core-js/helper/date/DateConverter")
      return { DateConverter };
    throw new Error(`Unexpected date mixin import: ${name}`);
  },
).default;
const stepper = {
  props: ["state", "states", "showCaption"],
  render() {
    return Vue.h(
      "ol",
      { "data-state": this.state },
      Object.values(this.states).map((item) =>
        Vue.h("li", { "data-code": item.code }, item.name),
      ),
    );
  },
};
const menu = {
  props: { items: Array, title: String, modern: Boolean },
  render() {
    return Vue.h(
      "ul",
      { "data-menu": this.title, "data-modern": String(!!this.modern) },
      this.items.map((item) =>
        Vue.h("li", { "data-disabled": String(!!item.disabled) }, item.title),
      ),
    );
  },
};
const passthrough = {
  render() {
    return Vue.h("div", this.$slots.default?.());
  },
};
async function load(file, imports) {
  const filename = new URL(file, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"));
  assert.deepEqual(errors, []);
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: filename.pathname,
    id: "connect-test",
  });
  assert.deepEqual(template.errors, []);
  for (const style of descriptor.styles) {
    const result = await compileStyleAsync({
      source: style.content,
      filename: filename.pathname,
      id: "connect-test",
      scoped: style.scoped,
      preprocessLang: style.lang,
    });
    assert.deepEqual(result.errors, []);
    // A bare `.smart-invert {` rule would invert the whole layout (the :global pitfall).
    for (const rule of result.code.match(/[^{}]+\{/g) || [])
      if (rule.includes(".smart-invert"))
        assert.match(rule, /\.smart-invert \.b-order-connect/, rule.trim());
  }
  const component = evaluate(descriptor.script.content, (name) => {
    for (const [key, value] of Object.entries(imports))
      if (name.includes(key)) return value;
    throw new Error(`Unexpected import: ${name}`);
  }).default;
  component.render = evaluate(template.code, () => Vue).render;
  return component;
}
const iconSource = readFileSync(new URL("../../icon/BOrderProcessingIcon.vue", import.meta.url), "utf8");
const icon = evaluate(
  compileScript(parse(iconSource).descriptor, { id: "connect-icon", inlineTemplate: true }).content,
  () => Vue,
).default;
const status = evaluate(
  readFileSync(new URL("../ConnectOrderStatus.ts", import.meta.url), "utf8"),
  () => {
    throw new Error("ConnectOrderStatus has no imports");
  },
);
const item = await load("./BOrderConnectItem.vue", {
  "@selldone/core-js": { Connect },
  "BOrderProcessingIcon.vue": { default: icon },
  "ConnectOrderStatus.ts": status,
  "DateMixin.ts": { default: dateMixin },
  "NotificationService.ts": { default: NotificationService },
  "SOrderDeliveryStatusStepper.vue": { default: stepper },
  "USmartMenu.vue": { default: menu },
  "UTextValueDashed.vue": { default: passthrough },
  "UAvatarFolder.vue": { default: passthrough },
});
const list = await load("../list/BOrderConnectsList.vue", {
  "BOrderConnectItem.vue": { default: item },
  "ConnectOrderStatus.ts": status,
  "BOrderProcessingIcon.vue": { default: icon },
  "UWidgetHeader.vue": {
    default: {
      props: ["title", "icon"],
      render() {
        return Vue.h("header", [
          Vue.h("h2", { "data-icon": this.icon }, [
            this.$slots.icon?.(),
            this.$slots.title?.(),
            this.title,
          ]),
          this.$slots["append-actions"]?.(),
        ]);
      },
    },
  },
});
assert.equal(item.props.modern.default, false);
assert.equal(list.props.modern.default, false);
assert.equal(item.props.initiallyOpen.default, false);

const t = (key, values) =>
  values?.time ? `${key}|${values.time}` : values?.name ? `${key}|${values.name}` : key;
const connect = { id: 7, name: "Fixture <provider>", icon: "p.png", mode: "Dropshipping", confirm: true };
const order = (extra = {}) => ({
  id: 31,
  connect_id: 7,
  connect,
  created_at: "c1",
  sync_at: null,
  confirm_at: null,
  fulfill_at: null,
  cancel_at: null,
  price: 12.4,
  currency: "USD",
  service_costs: { shipping: "3.00", subtotal: "9.40" },
  retail_costs: null,
  error: null,
  ...extra,
});
const basket = {
  items: [
    { id: 1, product_id: 47, product: { connect_id: 7, title: "Fixture <tee>" }, count: 2, check: true },
    { id: 2, product_id: 48, product: { connect_id: 7, title: "Other" }, count: 1, check: false },
    { id: 3, product_id: 49, product: { connect_id: 9, title: "Foreign" }, count: 1, check: true },
  ],
};
function context(connectOrder, modern = true) {
  const emitted = [];
  const target = {
    basket,
    connectOrder,
    shop: { id: 1 },
    modern,
    ...item.data.call({ initiallyOpen: false }),
    $t: t,
    // Only subtotal has a translation here, so shipping shows the getName fallback.
    $te: (key) => key === "order_connect_list.modern.cost_keys.subtotal",
    $emit: (...args) => emitted.push(args),
    getName: (key) => `name:${key}`,
    getFromNowString: dateMixin.methods.getFromNowString,
    getLocalTimeString: dateMixin.methods.getLocalTimeString,
  };
  for (const [key, getter] of Object.entries(item.computed))
    Object.defineProperty(target, key, { get: () => getter.call(target) });
  for (const [key, method] of Object.entries(item.methods))
    target[key] = method.bind(target);
  return { target, emitted };
}

// Stage precedence, status label and the single visible next step.
const expectations = [
  [{}, "created_at", "awaiting_sync", "order_connect_list.sync"],
  [{ sync_at: "s1" }, "sync_at", "awaiting_confirmation", "order_connect_list.confirm_action"],
  [{ sync_at: "s1", confirm_at: "k1" }, "confirm_at", "awaiting_fulfillment", null],
  [{ sync_at: "s1", confirm_at: "k1", fulfill_at: "f1" }, "fulfill_at", "fulfilled", null],
  [{ sync_at: "s1", cancel_at: "x1" }, "cancel_at", "canceled", null],
];
for (const [extra, state, status, next] of expectations) {
  const { target } = context(order(extra));
  assert.equal(target.state, state, JSON.stringify(extra));
  assert.equal(target.status_code, status);
  assert.equal(target.next_action?.title ?? null, next);
}
// A provider without a confirmation step goes straight to fulfillment after sync.
{
  const { target } = context(order({ sync_at: "s1", connect: { ...connect, confirm: false } }));
  assert.equal(target.status_code, "awaiting_fulfillment");
  assert.equal(target.next_action, null);
  assert.deepEqual(plain(Object.keys(target.states)), ["created_at", "sync_at", "fulfill_at"]);
}
// Stage names carry the relative time only once a step is recorded.
{
  const { target } = context(order({ sync_at: "s1" }));
  assert.equal(target.states.created_at.name, "order_connect_list.stages.created|ago:c1");
  assert.equal(target.states.sync_at.name, "order_connect_list.stages.synced|ago:s1");
  assert.equal(target.states.confirm_at.name, "order_connect_list.stages.confirm");
  assert.equal(target.states.fulfill_at.name, "order_connect_list.stages.fulfill");
}
// Canceled orders only keep the steps that happened plus the cancel step.
{
  const { target } = context(order({ cancel_at: "x1" }));
  assert.deepEqual(plain(Object.keys(target.states)), ["created_at", "cancel_at"]);
  assert.equal(target.states.cancel_at.name, "order_connect_list.stages.canceled|ago:x1");
}
// Menu guards are unchanged: closed orders block address/sync, confirmed blocks confirm.
{
  const open = context(order()).target.menu_items;
  const disabled = (entries) => plain(entries.map((entry) => !!entry.disabled));
  assert.deepEqual(disabled(open), [false, false, false, false, false]);
  const fulfilled = context(order({ sync_at: "s1", confirm_at: "k1", fulfill_at: "f1" })).target.menu_items;
  assert.deepEqual(disabled(fulfilled), [true, true, true, false, false]);
  const canceled = context(order({ cancel_at: "x1" })).target.menu_items;
  assert.deepEqual(disabled(canceled), [true, true, true, false, true]);
  const migration = context(order({ connect: { ...connect, mode: "Migration" } })).target.menu_items;
  assert.equal(migration.length, 4, "cancel stays limited to dropshipping, marketplace and other");
  const { target, emitted } = context(order());
  target.menu_items[0].click();
  assert.equal(emitted[0][0], "show-edit-address");
  emitted[0][1](true);
  assert.equal(target.busy_edit, true);
}
// Modern menu: the manual steps only (Refresh status is a visible action), each disabled one says why.
{
  const view = (connectOrder) =>
    plain(context(connectOrder).target.modern_menu_items.map((entry) => [entry.title, !!entry.disabled, entry.subtitle ?? null]));
  assert.deepEqual(view(order()), [
    ["order_connect_list.modern.menu_send|Fixture <provider>", false, "order_connect_list.modern.menu_send_hint"],
    ["order_connect_list.confirm", false, "order_connect_list.modern.menu_confirm_hint|Fixture <provider>"],
    ["order_connect_list.change_address", false, null],
    ["order_connect_list.cancel", false, "order_connect_list.modern.menu_cancel_hint|Fixture <provider>"],
  ]);
  assert.deepEqual(view(order({ sync_at: "s1", confirm_at: "k1", fulfill_at: "f1" })).map((row) => row.slice(1)), [
    [true, "order_connect_list.modern.reason_shipped"],
    [true, "order_connect_list.modern.reason_confirmed"],
    [true, "order_connect_list.modern.reason_shipped"],
    [false, "order_connect_list.modern.menu_cancel_hint|Fixture <provider>"],
  ]);
  assert.deepEqual(view(order({ cancel_at: "x1" })).map((row) => row[1]), [true, true, true, true]);
  assert.equal(view(order({ connect: { ...connect, mode: "Migration" } })).length, 3);
  const { target, emitted } = context(order());
  target.modern_menu_items[2].click();
  assert.equal(emitted[0][0], "show-edit-address");
}
// Track and stepper: done = ink, current = primary, a reported problem or cancel halts it.
{
  const kinds = (extra, key = "track") =>
    plain(context(order(extra)).target[key].map((step) => `${step.key}:${step.kind}`));
  assert.deepEqual(kinds({}), ["created:done", "sent:now", "confirmed:next", "shipped:next"]);
  assert.deepEqual(kinds({ sync_at: "s1" }), ["created:done", "sent:done", "confirmed:now", "shipped:next"]);
  assert.deepEqual(kinds({ sync_at: "s1", confirm_at: "k1", fulfill_at: "f1" }), ["created:done", "sent:done", "confirmed:done", "shipped:done"]);
  assert.deepEqual(kinds({ error: "Failed" }), ["created:done", "sent:halt", "confirmed:next", "shipped:next"]);
  assert.deepEqual(kinds({ sync_at: "s1", connect: { ...connect, confirm: false } }), ["created:done", "sent:done", "shipped:now"]);
  assert.deepEqual(kinds({ sync_at: "s1", cancel_at: "x1", error: "order is canceled" }, "steps"), ["created:done", "sent:done", "canceled:halt"]);
  const canceled = context(order({ sync_at: "s1", cancel_at: "x1", error: "order is canceled" })).target;
  assert.equal(canceled.needs_attention, false, "a canceled order's last error is history, not a problem");
  assert.equal(canceled.status_label, "order_connect_list.status.canceled");
  const problem = context(order({ error: "Failed" })).target;
  assert.equal(problem.status_label, "order_connect_list.status.attention");
  assert.equal(problem.status_dot_class, "sd-modern-status__dot--error");
}
// Provider problems: real stored messages pick the hint and the single fix; the text stays unchanged.
{
  const kinds = [
    ["Authentication failed.", "connection"],
    ["Malformed Authorization header.", "connection"],
    ["Lulu token refresh failed. Reconnect the Lulu account.", "connection"],
    ["Order imported. Pay for the supplier order in Doba before it can ship.", "payment"],
    ["Review and pay this supplier order in PrintKK.", "payment"],
    ["Recipient address is incomplete", "address"],
    ["Variant 4012 is out of stock", "items"],
    ["Order not found in Printful.", "missing"],
    ["Webhook configuration failed! 500", "other"],
    ["Display settings changed", "other"],
    [null, "other"],
  ];
  for (const [message, kind] of kinds) assert.equal(status.connectOrderProblem(message), kind, String(message));

  const target = (extra, error_msg = null) => {
    const t = context(order(extra)).target;
    t.error_msg = error_msg;
    return t;
  };
  // Stored error and the last action's error, each once; a canceled order's error is not a problem.
  assert.deepEqual(plain(target({ error: " Failed " }, "Failed").problem_messages), ["Failed"]);
  assert.deepEqual(plain(target({ error: "A" }, "B").problem_messages), ["A", "B"]);
  assert.deepEqual(plain(target({ sync_at: "s1", cancel_at: "x1", error: "order is canceled" }).problem_messages), []);

  const connection = target({ sync_at: "s1", error: "Authentication failed." });
  assert.equal(connection.problem_hint, "connection");
  assert.equal(connection.problem_fix.title, "order_connect_list.modern.reconnect|Fixture <provider>");
  assert.deepEqual(plain(connection.problem_fix.to), { name: "BPageShopChannelConnect", params: { shop_id: 1 } });
  // Reconnecting still matters once shipped (later syncs); the other fixes stop at shipped or canceled.
  assert.ok(target({ sync_at: "s1", fulfill_at: "f1", error: "Authentication failed." }).problem_fix);

  const { target: address, emitted } = context(order({ sync_at: "s1", error: "Recipient address is incomplete" }));
  assert.equal(address.problem_fix.title, "order_connect_list.change_address");
  address.problem_fix.click();
  assert.equal(emitted[0][0], "show-edit-address");
  assert.equal(target({ sync_at: "s1", fulfill_at: "f1", error: "Recipient address is incomplete" }).problem_fix, null);

  assert.equal(target({ sync_at: "s1", error: "Order not found in Printful." }).problem_fix.title, "order_connect_list.modern.send_again");
  const unsent = target({ error: "Webhook configuration failed!" });
  assert.equal(unsent.problem_hint, "other_unsent");
  assert.equal(unsent.problem_fix.title, "order_connect_list.modern.send_again");
  const sent = target({ sync_at: "s1", error: "Webhook configuration failed!" });
  assert.equal(sent.problem_hint, "other");
  assert.equal(sent.problem_fix, null, "Refresh status stays in the actions row");
  assert.equal(target({ sync_at: "s1", error: "Variant 4012 is out of stock" }).problem_fix, null);
}
// Provider costs: non-zero charges without total/currency; details keep numbers as amounts.
{
  const target = context(order({ service_costs: { currency: "USD", subtotal: "9.40", discount: "0.00", shipping: 3, total: "12.40" }, retail_costs: { currency: "EUR", total: "20.00" } })).target;
  assert.deepEqual(plain(target.cost_lines), [
    { key: "subtotal", label: "order_connect_list.modern.cost_keys.subtotal", amount: 9.4 },
    { key: "shipping", label: "name:shipping", amount: 3 },
  ]);
  assert.equal(target.retail_total, 20);
  assert.deepEqual(plain(target.cost_detail_groups.map((group) => [group.key, group.currency, group.rows.map((row) => row.key)])), [
    ["service_costs", "USD", ["subtotal", "discount", "shipping", "total"]],
    ["retail_costs", "EUR", ["total"]],
  ]);
}
// Tracking comes from the order's delivery info as comma lists; duplicates collapse.
{
  const { target } = context(order());
  assert.deepEqual(plain(target.splitList("A1, B2,A1 , ")), ["A1", "B2"]);
  assert.deepEqual(plain(target.splitList(null)), []);
}
// Modern confirm / cancel open the in-card dialog; the accept runs the matching request.
{
  const { target } = context(order({ sync_at: "s1" }));
  target.modern = true;
  const calls = [];
  target.confirmNow = () => calls.push("confirm");
  target.cancelNow = () => calls.push("cancel");
  target.confirmNowAsk();
  assert.equal(target.dialog_open, true);
  assert.equal(target.dialog_kind, "confirm");
  item.methods.acceptDialog.call(target);
  target.cancelNowAsk();
  assert.equal(target.dialog_kind, "cancel");
  item.methods.acceptDialog.call(target);
  assert.deepEqual(calls, ["confirm", "cancel"]);
  assert.equal(target.dialog_open, false);
}
// Cost groups keep only recorded groups; known keys are translated, others go through getName.
assert.deepEqual(plain(context(order()).target.cost_groups), [
  {
    key: "service_costs",
    rows: [
      { key: "shipping", label: "name:shipping", value: "3.00" },
      { key: "subtotal", label: "order_connect_list.modern.cost_keys.subtotal", value: "9.40" },
    ],
  },
]);
assert.deepEqual(plain(context(order({ service_costs: {}, retail_costs: null })).target.cost_groups), []);
// Items belong to this provider only.
assert.deepEqual(plain(context(order()).target.items.map((entry) => entry.id)), [1, 2]);

async function render(connectOrder, modern = true) {
  const app = Vue.createSSRApp({
    render: () =>
      Vue.h(list, {
        basket: { ...basket, connect_orders: [connectOrder] },
        shop: { id: 1 },
        modern,
      }),
  });
  app.config.globalProperties.$t = t;
  app.config.globalProperties.$te = () => false;
  app.mixin({
    methods: {
      getName: (key) => `name:${key}`,
      getProductImage: (id) => `/fixture/products/${id}.png`,
      getShopImagePath: (path) => `/fixture/shop/${path}`,
    },
  });
  const button = {
    props: ["loading", "variant", "icon"],
    render() {
      return Vue.h("button", { "data-variant": this.variant, "data-loading": String(!!this.loading) }, this.$slots.default?.());
    },
  };
  const badge = {
    props: ["color", "content"],
    render() {
      return Vue.h("span", { "data-badge": this.content, "data-color": this.color }, this.$slots.default?.());
    },
  };
  app.component("v-btn", button);
  app.component("i18n-t", {
    props: ["keypath", "tag"],
    render() {
      return Vue.h("span", { "data-keypath": this.keypath }, [this.$slots.name?.(), " ", this.$slots.amount?.()]);
    },
  });
  app.component("v-dialog", {
    props: ["modelValue"],
    render() {
      return this.modelValue ? Vue.h("div", { role: "dialog" }, this.$slots.default?.()) : null;
    },
  });
  app.component("u-smart-menu", menu);
  app.component("v-badge", badge);
  app.component("v-tooltip", {
    render() {
      return Vue.h("aside", [this.$slots.activator?.({ props: {} }), this.$slots.default?.()]);
    },
  });
  for (const name of ["v-icon", "v-avatar", "v-img", "v-list-subheader", "v-row", "v-col", "v-menu", "v-sheet", "v-container", "v-spacer", "u-loading-progress", "u-price", "v-expand-transition", "v-card"])
    app.component(name, passthrough);
  return renderToString(app);
}
const html = await render(order({ error: "Access <token> invalid" }));
assert.match(html, /sd-modern-widget b-order-connect-modern/);
const assertHeaderIcon = (markup) => {
  const heading = markup.match(/<h2[^>]*>.*?<\/h2>/)?.[0];
  assert.ok(heading);
  assert.doesNotMatch(heading, /data-icon=/);
  assert.equal(heading.match(/<svg\b/g)?.length, 1);
  assert.match(heading, /<svg[^>]*aria-hidden="true"[^>]*><path d="M[^"]+"/);
};
assertHeaderIcon(html);
assert.match(html, /order_connect_list\.modern\.title/);
assert.match(html, /role="status"[\s\S]*?order_connect_list\.modern\.summary_attention/);
assert.match(html, /order_connect_list\.modern\.help_title/);
assert.doesNotMatch(html, /order_connect_list\.modern\.stages_label/, "stage columns only for two or more providers");
assert.match(html, /aria-expanded="true"[^>]*aria-controls="connect-order-31-details"/, "a single provider starts open");
assert.match(html, /connect_mode\.Dropshipping\.title/);
assert.match(html, /Fixture &lt;provider&gt;/);
assert.match(html, /order_connect_list\.modern\.no_external_id/);
assert.match(html, /order_connect_list\.status\.attention/);
assert.match(html, /sd-modern-status__dot--error/);
assert.match(html, /b-order-connect-item-modern__meter--halted/);
assert.match(html, /\/fixture\/shop\/p\.png/);
assert.match(html, /\/fixture\/products\/47\.png/);
assert.doesNotMatch(html, /\/fixture\/products\/49\.png/, "foreign items stay out");
assert.match(html, /b-order-connect-item-modern__badge b-order-connect-item-modern__badge--ok[^>]*>2</);
assert.match(html, /b-order-connect-item-modern__badge"[^>]*>1</);
assert.match(
  html,
  /b-order-connect-item-modern__problem" role="alert" aria-labelledby="connect-order-31-details-problem"[\s\S]*id="connect-order-31-details-problem"[\s\S]*order_connect_list\.modern\.problem_impact_unsent[\s\S]*order_connect_list\.modern\.problem_message[\s\S]*order_connect_list\.modern\.copy_problem[\s\S]*<p dir="auto">\s*Access &lt;token&gt; invalid\s*<\/p>[\s\S]*order_connect_list\.modern\.problem_fix\.connection[\s\S]*sd-modern-button--primary[\s\S]*?order_connect_list\.modern\.reconnect/,
);
const unsentProblem = await render(order({ error: "Webhook configuration failed!" }));
assert.match(unsentProblem, /order_connect_list\.modern\.problem_fix\.other_unsent[\s\S]*sd-modern-button--primary[\s\S]*?order_connect_list\.modern\.send_again/);
assert.doesNotMatch(unsentProblem, /order_connect_list\.modern\.reconnect/);
assert.doesNotMatch(html, /order_connect_list\.modern\.next_sync_title/, "the problem notice replaces the next step");
assert.match(html, /b-order-connect-item-modern__step--halt[\s\S]*?order_connect_list\.modern\.steps\.sent/);
assert.match(html, /local:c1/);
assert.match(html, /name:shipping/);
assert.match(html, /order_connect_list\.modern\.provider_ships\|Fixture &lt;provider&gt;/);
assert.match(html, /order_connect_list\.modern\.no_tracking/);
assert.match(html, /order_connect_list\.modern\.refresh/);
assert.match(html, /order_connect_list\.modern\.open_connect/);
assert.match(html, /data-menu="order_connect_list\.menu_title" data-modern="true"/);
assert.doesNotMatch(html, /role="dialog"/);
assert.doesNotMatch(html, /text-gradient/);
const confirming = await render(order({ sync_at: "s1" }));
assert.match(confirming, /order_connect_list\.modern\.next_confirm_title\|Fixture &lt;provider&gt;/);
assert.match(confirming, /data-keypath="order_connect_list\.modern\.next_confirm_body"/);
assert.match(confirming, /sd-modern-button--primary[\s\S]*?order_connect_list\.confirm_action/);
assert.match(confirming, /order_connect_list\.modern\.charges_on_confirm/);
const fulfilled = await render(order({ sync_at: "s1", confirm_at: "k1", fulfill_at: "f1", retail_costs: null, service_costs: null }));
assert.doesNotMatch(fulfilled, /order_connect_list\.modern\.next_(sync|confirm)_title/, "no next step once fulfilled");
assert.match(fulfilled, /sd-modern-status__dot--success/);
assert.doesNotMatch(fulfilled, /order_connect_list\.modern\.costs_show/, "no detail toggle without recorded costs");
assert.doesNotMatch(fulfilled, /role="alert"/);
assert.equal(fulfilled.match(/order_connect_list\.change_address/g)?.length, 1, "only the disabled menu entry once shipped");
assert.equal(html.match(/order_connect_list\.change_address/g)?.length, 2, "inline action and menu entry while open");
const legacy = await render(order(), false);
assertHeaderIcon(legacy);
assert.match(legacy, /widget shadow/);
assert.match(legacy, /text-gradient/);
assert.match(legacy, /data-modern="false"/);
assert.doesNotMatch(legacy, /sd-modern-widget/);
assert.equal(notifications.length, 0);

// Every modern copy key the card reads exists, non-empty, in EN and FA.
function dictionary(locale) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(new URL(`../../../../../translate/dashboard/${locale}.ts`, import.meta.url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    { exports },
  );
  return exports.default.order_connect_list;
}
const sources = [
  readFileSync(new URL("./BOrderConnectItem.vue", import.meta.url), "utf8"),
  readFileSync(new URL("../list/BOrderConnectsList.vue", import.meta.url), "utf8"),
].join("\n");
// Static keys only; template-literal families are listed below.
const staticKeys = [...sources.matchAll(/order_connect_list\.modern\.([a-z_]+)(?![a-z_.$])/g)].map((m) => m[1]);
const dynamicKeys = [
  ...["created", "sent", "confirmed", "shipped", "canceled"].map((k) => `steps.${k}`),
  ...["awaiting_sync", "awaiting_confirmation", "awaiting_fulfillment", "fulfilled", "canceled"].map((k) => `columns.${k}`),
  ...["confirm", "cancel"].flatMap((k) => ["eyebrow", "title", "body"].map((p) => `${k}_${p}`)),
  "service_costs",
  "retail_costs",
  ...["connection", "payment", "address", "items", "missing", "other", "other_unsent"].map((k) => `problem_fix.${k}`),
  ...["subtotal", "discount", "shipping", "product", "tax", "vat", "digitization", "additional_fee", "fulfillment_fee", "retail_delivery_fee", "service_fee", "handling", "total", "total_cost_incl_tax"].map((k) => `cost_keys.${k}`),
];
const keys = new Set([...staticKeys, ...dynamicKeys]);
assert.ok(keys.size > 70, "the card reads its copy from order_connect_list.modern");
for (const locale of ["en", "fa"]) {
  const messages = dictionary(locale);
  const lookup = (path) => path.split(".").reduce((node, part) => node?.[part], messages.modern);
  for (const key of keys) {
    assert.equal(typeof lookup(key), "string", `${locale}: order_connect_list.modern.${key}`);
    assert.ok(lookup(key).trim(), `${locale}: order_connect_list.modern.${key} is not empty`);
  }
  for (const code of ["awaiting_sync", "awaiting_confirmation", "awaiting_fulfillment", "fulfilled", "canceled", "attention"])
    assert.ok(messages.status[code]?.trim(), `${locale}: order_connect_list.status.${code}`);
  for (const key of ["subtitle_one", "summary_attention", "summary_to_confirm", "cost_items", "items_count"])
    assert.equal(lookup(key).split("|").length, 2, `${locale}: ${key} has two plural forms`);
  assert.match(lookup("next_confirm_body"), /\{name\}[\s\S]*\{amount\}/);
  assert.match(lookup("summary_shipped"), /\{shipped\}[\s\S]*\{total\}/);
}

// Every order-processing glyph the card asks for exists (a missing name draws nothing).
const glyphs = new Set(
  [...sources.matchAll(/<b-order-processing-icon\b[^>]*>/g)].flatMap((tag) => {
    const [, bound, value] = tag[0].match(/\s(:?)name="([^"]+)"/);
    // Static name="box", or the string literals of a bound :name="a ? 'b' : 'c'".
    return bound ? [...value.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]) : [value];
  }),
);
// Glyphs chosen in the script: next_glyph (send, basket) and problem_fix (link, pin, send).
for (const glyph of [...glyphs, "send", "basket", "link", "pin"])
  assert.match(iconSource, new RegExp(`\\n  "?${glyph}"?: "M`), `BOrderProcessingIcon has "${glyph}"`);
assert.ok(glyphs.size >= 14, "the card draws its icons from BOrderProcessingIcon");

console.log(`Connect OS card: stages, status, next step, menus, costs, dialog, rendering, ${keys.size} copy keys and ${glyphs.size} glyphs passed.`);
