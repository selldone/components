/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Run: node backoffice/connect/shop/add/connectSetup.test.mjs
 */

import assert from "node:assert/strict";
import {
  CATALOG_SECTIONS,
  credentialFields,
  dataFlows,
  dataMoves,
  endpointField,
  filterServices,
  groupServices,
  isPrivate,
  isReady,
  isSecretField,
  loginLink,
  normalized,
  rememberPendingConnect,
  sectionOf,
  setupKind,
  syncDefaults,
  syncParams,
  takePendingConnect,
  textFields,
} from "./connectSetup.ts";

const field = (name, extra = {}) => ({ name, title: name, ...extra });
const service = (extra = {}) => ({
  id: 1,
  code: "sample",
  name: "Sample",
  description: "Print on demand",
  mode: "Dropshipping",
  enable: true,
  direct_setup: true,
  read_products: true,
  write_orders: true,
  form: [field("api_key")],
  ...extra,
});

// ━━━ Catalog form fields ━━━
{
  const connect = service({
    form: [
      field("endpoint"),
      field("token"),
      field("mode", { type: "select" }),
    ],
  });
  assert.deepEqual(
    textFields(connect).map((item) => item.name),
    ["endpoint", "token"],
  );
  assert.equal(endpointField(connect).name, "endpoint");
  assert.deepEqual(
    credentialFields(connect).map((item) => item.name),
    ["token"],
  );
  assert.deepEqual(textFields(null), []);
  assert.deepEqual(textFields({ form: null }), []);

  for (const name of [
    "api_key",
    "client_secret",
    "access_token",
    "Password",
    "webhook_signature",
  ])
    assert.equal(isSecretField({ name }), true, name);
  for (const name of ["endpoint", "billing_name", "tag_id", "support_email"])
    assert.equal(isSecretField({ name }), false, name);
}

// ━━━ Request ━━━
{
  // Limited sync is the default, and nothing optional is switched on.
  assert.deepEqual(syncDefaults(), {
    test: true,
    keep_image_urls: false,
    import_out_of_stock_products: false,
  });

  const params = { ...syncDefaults(), api_key: "k" };
  // Image handling belongs to migrations; stock handling to services that read products.
  assert.deepEqual(syncParams(service(), params), {
    test: true,
    import_out_of_stock_products: false,
    api_key: "k",
  });
  assert.deepEqual(
    syncParams(service({ mode: "Migration", read_products: false }), params),
    { test: true, keep_image_urls: false, api_key: "k" },
  );
  assert.equal(
    "keep_image_urls" in params,
    true,
    "the form itself is not changed",
  );

  // Posted from the app: every required field. Finished at the provider: only the store address.
  const direct = service({ form: [field("app_key"), field("private_key")] });
  assert.equal(isReady(direct, { app_key: "a" }), false);
  assert.equal(isReady(direct, { app_key: "a", private_key: "  " }), false);
  assert.equal(isReady(direct, { app_key: "a", private_key: "b" }), true);
  // The catalog marks an optional field in its hint or title; it never blocks Connect.
  const optional = service({
    form: [
      field("access_token"),
      field("webhook_secret", { hint: "Optional. Enter the signing secret." }),
      field("note", { title: "Note (Optional)" }),
    ],
  });
  assert.equal(isReady(optional, {}), false);
  assert.equal(isReady(optional, { access_token: "t" }), true);
  assert.equal(
    isReady(
      service({ form: [field("key", { hint: "Not optional here." })] }),
      {},
    ),
    false,
  );
  const redirect = service({
    direct_setup: false,
    form: [field("endpoint"), field("token")],
  });
  assert.equal(isReady(redirect, {}), false);
  assert.equal(isReady(redirect, { endpoint: "https://a.example" }), true);
  assert.equal(isReady(service({ direct_setup: false, form: [] }), {}), true);
  assert.equal(setupKind(direct), "direct");
  assert.equal(setupKind(redirect), "redirect");

  // Values are encoded, and empty ones are left out.
  const link = loginLink(13, "sample", {
    endpoint: "https://a.example/?x=1&y=2",
    test: true,
    skip: null,
    none: undefined,
  });
  assert.equal(
    link,
    "/connect/sample/login/13?endpoint=https%3A%2F%2Fa.example%2F%3Fx%3D1%26y%3D2&test=true",
  );

  assert.equal(
    JSON.stringify(normalized({ b: 1, a: 2, c: undefined })),
    JSON.stringify({ a: 2, b: 1 }),
  );
  assert.deepEqual(normalized(null), {});
}

// ━━━ Catalog ━━━
{
  assert.deepEqual(dataFlows(service({ read_categories: true })), [
    { resource: "categories", read: true, write: false },
    { resource: "products", read: true, write: false },
    { resource: "orders", read: false, write: true },
  ]);
  assert.deepEqual(dataFlows(null), []);

  // One entry per direction, each with its icon.
  assert.deepEqual(
    dataMoves(service({ read_orders: true })).map((move) => [
      move.key,
      move.icon,
      move.incoming,
    ]),
    [
      ["products-read", "box", true],
      ["orders-read", "bag", true],
      ["orders-write", "bag", false],
    ],
  );
  // An add-on's own rows replace the catalog's flags.
  assert.deepEqual(
    dataMoves(service(), [
      { icon: "list", label: "l", text: "t" },
      { icon: "send", label: "o", text: "t", out: true },
    ]).map((move) => [move.icon, move.incoming, move.resource, move.label]),
    [
      ["list", true, null, "l"],
      ["send", false, null, "o"],
    ],
  );
  assert.deepEqual(dataMoves(null), []);

  const services = [
    service({ id: 1, name: "Printful" }),
    service({
      id: 2,
      name: "Shopify",
      mode: "Migration",
      description: "Move a store",
    }),
    service({ id: 3, name: "Amazon", code: "amazon", mode: "Marketplace" }),
    service({ id: 4, name: "Ledger", mode: "Accounting" }),
    service({ id: 5, name: "Odd", mode: "SomethingNew" }),
    service({ id: 6, name: "Lab", enable: false }),
  ];
  assert.equal(isPrivate(services[5]), true);
  assert.equal(isPrivate(services[0]), false);
  // An unpublished service has its own section, whatever its mode; an unknown mode is "Other".
  assert.deepEqual(services.map(sectionOf), [
    "Dropshipping",
    "Migration",
    "Marketplace",
    "Accounting",
    "Other",
    "Private",
  ]);
  assert.deepEqual(
    groupServices(services).map((group) => group.section),
    CATALOG_SECTIONS,
  );
  assert.deepEqual(
    groupServices([services[2], services[0]]).map((g) => g.section),
    ["Dropshipping", "Marketplace"],
  );

  const names = (list) => list.map((item) => item.name);
  assert.deepEqual(names(filterServices(services, { search: "  PRINT " })), [
    "Printful",
    "Amazon",
    "Ledger",
    "Odd",
    "Lab",
  ]); // "Print on demand" is the shared description
  assert.deepEqual(names(filterServices(services, { search: "move" })), [
    "Shopify",
  ]);
  assert.deepEqual(names(filterServices(services, { search: "amazon" })), [
    "Amazon",
  ]);
  assert.deepEqual(names(filterServices(services, { section: "Private" })), [
    "Lab",
  ]);
  assert.deepEqual(names(filterServices(services, { search: "zzz" })), []);
  assert.equal(filterServices(services, {}).length, services.length);
}

// ━━━ Return from the provider ━━━
{
  const data = new Map();
  const store = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  const MINUTE = 60 * 1000;

  rememberPendingConnect(store, 13, 7, 1000);
  // Only ids are kept.
  assert.deepEqual(Object.keys(JSON.parse([...data.values()][0])).sort(), [
    "at",
    "connect",
    "shop",
  ]);
  assert.equal(takePendingConnect(store, 13, 1000 + MINUTE), "7");
  assert.equal(takePendingConnect(store, 13, 1000 + MINUTE), null, "read once");

  rememberPendingConnect(store, 13, 7, 1000);
  assert.equal(takePendingConnect(store, 14, 2000), null, "another shop");
  assert.equal(data.size, 0, "and it is forgotten either way");

  rememberPendingConnect(store, 13, 7, 1000);
  assert.equal(
    takePendingConnect(store, 13, 1000 + 31 * MINUTE),
    null,
    "expired",
  );
  rememberPendingConnect(store, 13, 7, 5000);
  assert.equal(
    takePendingConnect(store, 13, 1000),
    null,
    "a clock that went backwards",
  );

  data.set("selldone:connect:pending", "{not json");
  assert.equal(takePendingConnect(store, 13, 1000), null);

  // Storage that refuses to work never breaks the flow.
  const broken = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
    removeItem() {},
  };
  rememberPendingConnect(broken, 13, 7);
  assert.equal(takePendingConnect(broken, 13), null);
}

console.log(
  "Connect setup rules PASS: fields, request, catalog sections, search, provider return.",
);
