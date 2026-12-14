import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import {
  parse,
  compileScript,
  compileTemplate,
  compileStyleAsync,
} from "@vue/compiler-sfc";
import ts from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";

// Review of one vendor request (modern Backoffice): sections, documents checklist and the decision.
const transpile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
const run = (code, context = {}) => {
  const exports = {};
  vm.runInNewContext(transpile(code), {
    exports,
    Intl,
    Date,
    Set,
    Math,
    URL,
    ...context,
  });
  return exports;
};
const helpers = run(
  readFileSync(new URL("./vendorRequests.ts", import.meta.url), "utf8"),
);
const documentTypes = run(
  readFileSync(
    new URL(
      "../../../../core-js/enums/vendor/VendorDocumentType.ts",
      import.meta.url,
    ),
    "utf8",
  ),
).default;
const plain = (value) => JSON.parse(JSON.stringify(value));

async function compile(file) {
  const filename = new URL(file, import.meta.url);
  const { descriptor, errors } = parse(readFileSync(filename, "utf8"), {
    filename: filename.pathname,
  });
  assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id: file });
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: filename.pathname,
    id: file,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.deepEqual(template.errors, []);
  for (const style of descriptor.styles) {
    const compiled = await compileStyleAsync({
      source: style.content,
      filename: filename.pathname,
      id: `data-v-${file}`,
      scoped: style.scoped,
      preprocessLang: style.lang,
    });
    assert.deepEqual(compiled.errors, []);
  }
  return { script, template };
}
const SOURCES = {
  review: await compile("./BVendorRequestReview.vue"),
  decision: await compile("./BVendorRequestDecision.vue"),
  bar: await compile("./BVendorRequestDocsBar.vue"),
  avatar: await compile("./BVendorRequestAvatar.vue"),
};

const DOCUMENTS = [
  { type: "Business", title: "Business license", guide: "A current license." },
  { type: "Identification", title: "ID card" },
  { type: "Address", title: "Bank statement" },
  {
    type: "Link",
    title: "Seller agreement",
    link: "https://agreement.example.test",
  },
  { type: "Embed", title: "Tax form", code: "<form>tax</form>" },
  {
    type: "Link",
    title: "Return policy",
    link: "https://returns.example.test",
  },
  { type: "Business", title: "Repeated business file" },
];
const record = (extra = {}) => ({
  id: 318,
  shop_id: 7,
  user_id: 99,
  user: { id: 99, name: "Leila Haddad", email: "leila@example.test" },
  created_at: "2026-12-14T09:12:00Z",
  accepted_at: null,
  rejected_at: null,
  company: {
    name: "Saffron Spice House",
    email: "hello@saffron.example.test",
    phone: "+1 415 555 0100",
    web: "saffron.example.test",
    address: "1450 Mission St",
    postal_code: "94103",
  },
  personal: { name: "Leila Haddad", country: "US" },
  product: { description: "Spice blends" },
  bank: {
    name: "Bay Commerce Bank",
    account_name: "Saffron LLC",
    account_number: "4821",
    routing_number: "121000358",
  },
  attachments: [
    { id: 1, type: "Business", name: "license.pdf", size: 1200000 },
    { id: 2, type: "Identification", name: "id-front.jpg", size: 840000 },
    { id: 3, type: "Copyright", name: "trademark.pdf", size: 1000 },
  ],
  vendor: null,
  ...extra,
});
const shop = () => ({
  id: 7,
  name: "tradesphere",
  domain: "https://tradesphere.example.test",
  vendors: { waiting_count: 3 },
  marketplace: { documents: DOCUMENTS },
});
const t = (key, values) =>
  values && Object.keys(values).length
    ? `${key}${JSON.stringify(values)}`
    : key;

function load(name, context) {
  const leaf = (tag) =>
    Vue.defineComponent({
      name: tag,
      inheritAttrs: false,
      setup:
        (_, { attrs, slots }) =>
        () => {
          context.calls.push({ name: tag, attrs });
          return Vue.h(
            tag === "v-btn" && attrs.href ? "a" : "div",
            {
              "data-leaf": tag,
              href: attrs.href,
              "aria-label": attrs["aria-label"],
              disabled: attrs.disabled,
            },
            Object.values(slots).map((slot) => slot()),
          );
        },
    });
  const exports = run(SOURCES[name].script.content, {
    window: { API: context.api },
    axios: context.axios,
    require(path) {
      if (path.endsWith("/vendorRequests")) return helpers;
      if (path.includes("VendorDocumentType"))
        return { default: documentTypes };
      if (path.includes("NotificationService"))
        return { default: context.notification };
      if (path.includes("HtmlHelper"))
        return { SmartConvertTextToHtml: (value) => value };
      if (path.includes("DynamicScriptDirective"))
        return { default: { getSSRProps: () => ({}) } };
      if (path.includes("core-js/helper"))
        return { ShopURLs: { MainShopUrl: (value) => value.domain } };
      if (path.endsWith("BVendorRequestDecision.vue"))
        return {
          default: context.child
            ? load("decision", context).component
            : leaf("BVendorRequestDecision"),
        };
      if (path.endsWith("BVendorRequestDocsBar.vue"))
        return { default: load("bar", context).component };
      if (path.endsWith("BVendorRequestAvatar.vue"))
        return { default: load("avatar", context).component };
      return { default: leaf(path.split("/").at(-1)) };
    },
  });
  const rendered = run(SOURCES[name].template.code, { require: () => Vue });
  return { component: { ...exports.default, render: rendered.render }, leaf };
}

/** Mounts the review (SSR) and returns its live instance, recorded calls and requests. */
async function mount(props = {}, { child = false } = {}) {
  const context = {
    calls: [],
    requests: [],
    events: [],
    notices: [],
    child,
    api: {
      POST_SHOP_VENDOR_REQUESTS_ACCEPT: (sid, id) =>
        `/fixture/shops/${sid}/requests/${id}/accept`,
      GET_SHOP_VENDOR_REQUEST_ATTACHMENT_DOWNLOAD_LINK: (sid, id, file) =>
        `/fixture/shops/${sid}/requests/${id}/files/${file}`,
    },
    notification: {
      showErrorAlert: (...args) =>
        context.notices.push(["application", ...args]),
      showLaravelError: (...args) => context.notices.push(["network", ...args]),
    },
  };
  context.axios = {
    post: (url, payload) =>
      new Promise((resolve, reject) =>
        context.requests.push({
          url,
          payload,
          resolve: (data) => resolve({ data }),
          reject,
        }),
      ),
  };
  const { component, leaf } = load("review", context);
  let vm;
  const root = {
    ...component,
    created() {
      vm = this;
    },
  };
  const allProps = { shop: shop(), modelValue: record(), ...props };
  const app = Vue.createSSRApp(root, {
    ...allProps,
    ...Object.fromEntries(
      ["update", "updated", "close"].map((n) => [
        `on${n[0].toUpperCase()}${n.slice(1)}`,
        (...args) => context.events.push([n, ...args]),
      ]),
    ),
  });
  Object.assign(app.config.globalProperties, {
    $t: t,
    $te: () => true,
    $n: (value) => String(value),
    $i18n: { locale: "en-US" },
    getUserAvatar: (id) => `/fixture/avatars/${id}`,
    getCountryName: (code) => `Country ${code}`,
    numeralFormat: (value) => `bytes:${value}`,
  });
  for (const tag of [
    "v-card",
    "v-icon",
    "v-btn",
    "v-tooltip",
    "v-dialog",
    "v-card-title",
    "v-card-text",
    "v-card-actions",
    "v-container",
    "v-sheet",
    "flag",
  ])
    app.component(tag, leaf(tag));
  app.component(
    "v-avatar",
    Vue.defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          Vue.h("span", { class: "v-avatar" }, slots.default?.()),
    }),
  );
  app.component(
    "router-link",
    Vue.defineComponent({
      inheritAttrs: false,
      setup:
        (_, { attrs, slots }) =>
        () =>
          Vue.h(
            "a",
            { "data-to": JSON.stringify(attrs.to), target: attrs.target },
            slots.default?.(),
          ),
    }),
  );
  app.component(
    "i18n-t",
    Vue.defineComponent({
      props: ["keypath", "tag"],
      setup:
        (props, { slots }) =>
        () =>
          Vue.h(
            "span",
            { "data-keypath": props.keypath },
            Object.values(slots).map((slot) => slot()),
          ),
    }),
  );
  app.directive("copy", {});
  const html = await renderToString(app);
  return {
    ...context,
    vm,
    html: html.replaceAll("&quot;", '"').replaceAll("&amp;", "&"),
    props: allProps,
  };
}

test("helpers check required documents like VendorRequestStates.php: every Embed/Link, each upload type once", () => {
  assert.deepEqual(
    plain(helpers.requirementsOf(DOCUMENTS).map((doc) => doc.title)),
    [
      "Business license",
      "ID card",
      "Bank statement",
      "Seller agreement",
      "Tax form",
      "Return policy",
    ],
  );
  const progress = helpers.documentProgress(DOCUMENTS, record().attachments);
  assert.deepEqual(
    [progress.present, progress.total, progress.missing.map((doc) => doc.type)],
    [2, 3, ["Address"]],
  );
  const checklist = helpers.documentChecklist(DOCUMENTS, record().attachments);
  assert.deepEqual(
    plain(checklist.rows.map((row) => row.files.map((file) => file.id))),
    [[1], [2], [], [], [], []],
  );
  assert.deepEqual(plain(checklist.others.map((file) => file.id)), [3]);
  assert.equal(helpers.documentProgress([], []).total, 0);
  assert.equal(helpers.inSentence("Bank statement"), "bank statement");
  assert.equal(helpers.inSentence("ID card"), "ID card");
  assert.equal(helpers.fileExtension("a.b/statement.PDF"), "PDF");
  assert.equal(helpers.filledCount(record().bank, helpers.PAYOUT_FIELDS), 4);
  assert.deepEqual(
    ["pending", "accepted", "rejected"],
    [record(), record({ accepted_at: "x" }), record({ rejected_at: "x" })].map(
      helpers.requestStatus,
    ),
  );
  const now = new Date(2026, 11, 14, 12).getTime();
  assert.equal(
    helpers.when(new Date(2026, 11, 14, 9, 12), "en-US", now).kind,
    "today",
  );
  assert.equal(
    helpers.when(new Date(2026, 11, 13, 16, 40), "en-US", now).time,
    "16:40",
  );
  const older = helpers.when(new Date(2026, 11, 11, 8), "en-US", now);
  assert.deepEqual([older.kind, older.date, older.days], ["date", "Dec 11", 3]);
  assert.equal(
    helpers.when(new Date(2025, 11, 11), "en-US", now).date,
    "Dec 11, 2025",
  );
  assert.equal(helpers.dayStart(now), new Date(2026, 11, 14).toISOString());
});

test("rail lists the six sections with their counts and dots, and the summary describes the request", async () => {
  const f = await mount();
  assert.deepEqual(
    plain(f.vm.sections.map((item) => [item.key, item.badge, item.dot])),
    [
      ["company", null, null],
      ["person", null, null],
      ["merchandise", null, null],
      [
        "payout",
        'marketplace_requests_list.review.of{"present":"4","total":"7"}',
        null,
      ],
      [
        "documents",
        'marketplace_requests_list.review.of{"present":"2","total":"3"}',
        "warning",
      ],
      ["decision", null, "warning"],
    ],
  );
  assert.match(f.html, /<select[^>]*>/, "narrow screens get a section select");
  assert.match(f.html, /marketplace_requests_list\.review\.summary\.files/);
  assert.match(
    f.html,
    /\/fixture\/avatars\/99/,
    "the applicant shows their account photo",
  );
  const empty = await mount({ modelValue: record({ product: {}, bank: {} }) });
  assert.equal(
    empty.vm.sections[2].badge,
    "marketplace_requests_list.review.empty",
  );
  assert.equal(
    empty.vm.sections[3].badge,
    'marketplace_requests_list.review.of{"present":"0","total":"7"}',
  );
});

test("the four detail sections show every stored field, read only, with Not provided for empty ones", async () => {
  const f = await mount();
  assert.deepEqual(plain(f.vm.facts.map((fact) => [fact.key, fact.value])), [
    ["company_name", "Saffron Spice House"],
    ["website", "saffron.example.test"],
    ["email", "hello@saffron.example.test"],
    ["phone", "+1 415 555 0100"],
    ["address", "1450 Mission St"],
    ["postal_code", "94103"],
  ]);
  assert.equal(f.vm.facts[1].link, "https://saffron.example.test");
  assert.match(f.html, /marketplace_requests_list\.review\.company\.note/);
  f.vm.go("person");
  assert.deepEqual(plain(f.vm.facts.map((fact) => fact.value)), [
    "Leila Haddad",
    "US",
    "Leila Haddad",
    "leila@example.test",
  ]);
  f.vm.go("merchandise");
  assert.deepEqual(plain(f.vm.facts.map((fact) => fact.value)), [
    "Spice blends",
  ]);
  f.vm.go("payout");
  assert.deepEqual(
    plain(f.vm.facts.map((fact) => fact.key)),
    plain(helpers.PAYOUT_FIELDS.map((key) => `bank_${key}`)),
  );
  assert.equal(f.vm.facts.filter((fact) => fact.value).length, 4);
  f.vm.go("unknown");
  assert.equal(f.vm.step, "payout");
  const sparse = await mount({
    modelValue: record({ company: { name: "Only name" } }),
  });
  assert.equal(
    (
      sparse.html.match(/marketplace_requests_list\.review\.not_provided/g) ||
      []
    ).length,
    5,
  );
});

test("documents: a checklist against the required documents, with private downloads and Other files", async () => {
  const f = await mount({ section: "documents" });
  assert.equal(f.vm.step, "documents");
  assert.match(
    f.html,
    /"name":"BPageMarketplaceSetting","query":\{"section":"documents"\}/,
  );
  for (const title of [
    "Business license",
    "ID card",
    "Bank statement",
    "Seller agreement",
    "Tax form",
    "Return policy",
  ])
    assert.ok(f.html.includes(title), `${title} is listed`);
  assert.ok(
    !f.html.includes("Repeated business file"),
    "a repeated upload type is listed once",
  );
  assert.equal(
    (
      f.html.match(
        /marketplace_requests_list\.review\.documents\.not_submitted/g,
      ) || []
    ).length,
    1,
  );
  assert.equal(
    (
      f.html.match(
        /marketplace_requests_list\.review\.documents\.link_note/g,
      ) || []
    ).length,
    2,
  );
  assert.match(f.html, /href="https:\/\/returns\.example\.test"/);
  assert.match(
    f.html,
    /trademark\.pdf/,
    "files of a type no longer required stay visible",
  );
  assert.match(f.html, /\/fixture\/shops\/7\/requests\/318\/files\/1/);
  assert.match(f.html, /\/fixture\/shops\/7\/requests\/318\/files\/3/);
  f.vm.showEmbed(DOCUMENTS[4]);
  assert.equal(f.vm.dialog_embed, true);
});

test("decision: only an explicit choice on Decision, with edit access, sends that exact decision", async () => {
  const f = await mount();
  f.vm.choice = "accept";
  f.vm.decide(true);
  assert.equal(f.requests.length, 0, "not from another section");
  f.vm.go("decision");
  f.vm.choice = null;
  f.vm.decide(true);
  f.vm.choice = "reject";
  f.vm.decide(true);
  f.vm.decide("true");
  assert.equal(f.requests.length, 0, "not without the matching choice");
  f.vm.decide(false);
  assert.deepEqual(
    plain(f.requests.map((request) => [request.url, request.payload])),
    [["/fixture/shops/7/requests/318/accept", { accept: false }]],
  );
  f.vm.decide(false);
  assert.equal(f.requests.length, 1, "one request while busy");

  const locked = await mount({
    readOnly: true,
    section: "decision",
    decision: "accept",
  });
  assert.equal(
    locked.vm.choice,
    null,
    "view only ignores a preselected choice",
  );
  locked.vm.choice = "accept";
  locked.vm.decide(true);
  assert.equal(locked.requests.length, 0, "view only never sends");
  assert.match(locked.html, /marketplace_requests_list\.review\.footer_locked/);

  const preset = await mount({ section: "decision", decision: "reject" });
  assert.deepEqual([preset.vm.step, preset.vm.choice], ["decision", "reject"]);
  assert.equal(
    preset.requests.length,
    0,
    "opening at Decision changes nothing",
  );
});

test("success merges the response, keeps relations, reports the created vendor and counts a first decision once", async () => {
  const f = await mount({ section: "decision", decision: "accept" });
  const request = f.props.modelValue;
  const done = f.vm.decide(true);
  f.requests[0].resolve({
    success: true,
    vendor_request: {
      id: 318,
      accepted_at: "2026-12-14T10:00:00Z",
      rejected_at: null,
    },
    vendor: { id: 52, name: "Saffron Spice House", enable: true },
  });
  await done;
  assert.equal(request.accepted_at, "2026-12-14T10:00:00Z");
  assert.equal(request.attachments.length, 3, "attachments stay");
  assert.equal(request.user.name, "Leila Haddad", "the applicant stays");
  assert.deepEqual(plain(request.vendor), {
    id: 52,
    name: "Saffron Spice House",
    enable: true,
  });
  assert.deepEqual(
    f.events.map((event) => event[0]),
    ["update", "updated", "close"],
  );
  assert.equal(f.events[1][1], request);
  assert.equal(f.events[1][2].id, 52);
  assert.equal(f.props.shop.vendors.waiting_count, 2);

  const again = await mount({
    section: "decision",
    decision: "reject",
    modelValue: record({
      accepted_at: "2026-12-08T10:00:00Z",
      vendor: { id: 40, name: "Saffron", enable: true },
    }),
  });
  const second = again.vm.decide(false);
  again.requests[0].resolve({
    success: true,
    vendor_request: { accepted_at: null, rejected_at: "2026-12-14T10:00:00Z" },
    vendor: null,
  });
  await second;
  assert.equal(
    again.props.shop.vendors.waiting_count,
    3,
    "a changed decision is not a new one",
  );
  assert.equal(
    again.props.modelValue.vendor.id,
    40,
    "rejecting keeps the existing vendor",
  );
  assert.equal(again.events[1][2], null);
});

test("denied, failed and stale answers keep the choice and never touch another request", async () => {
  const f = await mount({ section: "decision", decision: "accept" });
  let done = f.vm.decide(true);
  f.requests[0].resolve({ error: true, error_msg: "Daily limit reached" });
  await done;
  assert.deepEqual(
    [f.vm.busy, f.vm.choice, f.events.length],
    [null, "accept", 0],
  );
  assert.deepEqual(f.notices[0], ["application", null, "Daily limit reached"]);
  done = f.vm.decide(true);
  f.requests[1].reject(new Error("offline"));
  await done;
  assert.equal(f.notices[1][0], "network");
  assert.equal(f.vm.busy, null);

  done = f.vm.decide(true);
  f.vm.reset(); // another request opened in the same review
  f.requests[2].resolve({ vendor_request: { accepted_at: "late" } });
  await done;
  assert.equal(
    f.props.modelValue.accepted_at,
    null,
    "a late answer is dropped",
  );
  assert.deepEqual(
    [f.vm.step, f.vm.choice, f.events.length],
    ["company", null, 0],
  );
});

test("decision section explains both outcomes as the controller performs them", async () => {
  const fresh = await mount(
    { section: "decision", decision: "accept" },
    { child: true },
  );
  for (const key of [
    "pending_title",
    "accept.what",
    "flow.applicant",
    "flow.you",
    "flow.vendor",
    "flow.panel",
    "accept.named",
    "accept.owner",
    "accept.details",
    "accept.no_plan",
    "accept.no_email",
    "accept.limit",
  ])
    assert.ok(
      fresh.html.includes(`marketplace_requests_list.review.decision.${key}`),
      key,
    );
  assert.match(
    fresh.html,
    /accept\.files\{"count":"3"\}/,
    "every attachment is copied",
  );
  assert.match(fresh.html, /accept\.no_files\{"names":"bank statement"\}/);
  assert.match(fresh.html, /tradesphere\.example\.test\/vendors/);
  assert.match(fresh.html, /accept\.text\{"name":"Saffron Spice House"\}/);
  assert.match(fresh.html, /"name":"BPageMarketplaceVendors"/);

  const vendor = { id: 40, name: "Saffron Spice House", enable: true };
  const rejecting = await mount(
    {
      section: "decision",
      decision: "reject",
      modelValue: record({ accepted_at: "2026-12-08T10:00:00Z", vendor }),
    },
    { child: true },
  );
  assert.match(rejecting.html, /decision\.accept\.text_vendor/);
  assert.match(rejecting.html, /decision\.current/);
  assert.match(rejecting.html, /decision\.reject\.text_vendor/);
  assert.match(rejecting.html, /decision\.reject\.replaced\{"date":"Dec 8"\}/);
  assert.match(rejecting.html, /decision\.reject\.stays_vendor/);
  assert.match(rejecting.html, /decision\.reject\.stop_title/);
  assert.match(rejecting.html, /href="\/shuttle\/vendors\/40"/);
  assert.match(
    rejecting.html,
    /decision\.is_vendor\{"name":"Saffron Spice House","id":40\}/,
  );
  assert.ok(!rejecting.html.includes("decision.accept.what"));

  const existing = await mount(
    { section: "decision", decision: "accept", modelValue: record({ vendor }) },
    { child: true },
  );
  assert.match(
    existing.html,
    /decision\.accept\.existing\{"name":"Saffron Spice House"\}/,
  );
  assert.ok(
    !existing.html.includes("decision.flow.you"),
    "no vendor-created flow when one exists",
  );
  assert.match(existing.html, /review\.accept_only/);

  const locked = await mount(
    { section: "decision", readOnly: true },
    { child: true },
  );
  assert.match(locked.html, /decision\.view_only_title/);
  assert.match(locked.html, /decision\.accept\.text_would/);
  assert.match(locked.html, /decision\.reject\.text_would/);
  assert.ok(!locked.html.includes("decision.accept.what"));
  assert.equal(
    (locked.html.match(/type="radio"[^>]*disabled/g) || []).length,
    2,
  );
});
