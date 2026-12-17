/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Run: node backoffice/connect/addons/addons.test.mjs
 *
 * The contract every add-on keeps, and the rules of each one. A new add-on
 * passes the contract part without a change here; add its own rules below.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { connectAddons, findConnectAddon } from "./index.ts";
import { syncDefaults } from "../shop/add/connectSetup.ts";
import { AMAZON_MARKETS, validFeedKey, validFeedUrl } from "./amazon/amazon.ts";
import { receiveStores, validToken } from "./printify/printify.ts";
import {
  validConsumerKey,
  validConsumerSecret,
  validStoreAddress,
} from "./woocommerce/woocommerce.ts";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const context = (code, extra = {}) => ({
  shop: { id: 13 },
  connect: {
    id: 1,
    code,
    name: code,
    mode: "Dropshipping",
    read_products: true,
    ...extra,
  },
  shopConnect: null,
  params: syncDefaults(),
});

// ━━━━━━━━━━━━━━━━━━━━━━━ 🧩 Contract ━━━━━━━━━━━━━━━━━━━━━━━
{
  const codes = connectAddons().map((addon) => addon.code);
  assert.deepEqual(codes, [...new Set(codes)], "one add-on per service code");
  assert.equal(findConnectAddon({ code: "amazon" }).code, "amazon");
  assert.equal(findConnectAddon({ code: "not-registered" }), null);
  assert.equal(findConnectAddon(null), null);

  for (const addon of connectAddons()) {
    const folder = here(`./${addon.code}/`);
    // Family naming: the folder is the service code, with its guide next to the code.
    assert.ok(existsSync(`${folder}index.ts`), `${addon.code}/index.ts`);
    assert.ok(existsSync(`${folder}README.md`), `${addon.code}/README.md`);
    // Screens load only when the merchant opens the service.
    const source = readFileSync(`${folder}index.ts`, "utf8");
    assert.doesNotMatch(
      source,
      /^import .*\.vue["'];?$/m,
      `${addon.code} loads its screens lazily`,
    );
    assert.match(source, /access: \(\) => import\("\.\/\w+\.vue"\)/);

    const ctx = context(addon.code);
    const draft = addon.draft(ctx);
    assert.equal(
      addon.ready(draft, ctx),
      false,
      `${addon.code}: an empty draft is not ready`,
    );
    assert.match(addon.kind(draft, ctx), /^(direct|redirect)$/);
    addon.clear(draft);
    assert.equal(addon.ready(draft, ctx), false);
    for (const key of ["caption", "intro", "place"])
      if (addon[key])
        assert.match(
          addon[key],
          /^shop_connect\./,
          `${addon.code}.${key} is a catalog key`,
        );
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🛒 Amazon ━━━━━━━━━━━━━━━━━━━━━━━
{
  const amazon = findConnectAddon({ code: "amazon" });
  const KEY = `sdfeed_${"a".repeat(32)}`;
  const URL_OK = "https://feeds.example.com/amazon/catalog.json";

  assert.equal(AMAZON_MARKETS.length, 23);
  assert.equal(validFeedKey(KEY), true);
  assert.equal(validFeedKey(`sdfeed_${"a".repeat(31)}`), false);
  assert.equal(validFeedKey(`sdfeed_${"a".repeat(97)}`), false);
  assert.equal(validFeedKey(`amzn_${"a".repeat(40)}`), false);

  assert.equal(validFeedUrl(URL_OK, KEY), true);
  assert.equal(validFeedUrl("https://feeds.example.com:443/c.json", KEY), true);
  for (const bad of [
    "http://feeds.example.com/c.json", // not HTTPS
    "https://feeds.example.com/c.json?token=1", // query
    "https://feeds.example.com/c.json#top", // fragment
    "https://user:pass@feeds.example.com/c.json", // credentials
    "https://feeds.example.com:8443/c.json", // custom port
    "https://localhost/c.json",
    "https://feeds.internal/c.json",
    "https://192.168.1.4/c.json",
    "https://10.0.0.4/c.json",
    `https://feeds.example.com/${KEY}`, // the key is never part of the address
    "",
  ])
    assert.equal(validFeedUrl(bad, KEY), false, bad);
  // Replacing a saved feed keeps its host.
  assert.equal(validFeedUrl(URL_OK, KEY, "feeds.example.com"), true);
  assert.equal(validFeedUrl(URL_OK, KEY, "other.example.com"), false);

  // Feed (default): posted from the app with exactly the fields the server accepts.
  const ctx = context("amazon", { mode: "Marketplace" });
  const draft = amazon.draft(ctx);
  assert.equal(amazon.kind(draft, ctx), "direct");
  Object.assign(draft, { country: "US", feedUrl: URL_OK });
  assert.equal(amazon.ready(draft, ctx), false, "a feed needs its key");
  draft.feedKey = KEY;
  assert.equal(amazon.ready(draft, ctx), true);
  ctx.params.endpoint = "https://ignored.example";
  assert.deepEqual(amazon.params(draft, ctx), {
    marketplace: "US",
    test: true,
    import_out_of_stock_products: false,
    source: "feed",
    feed_url: URL_OK,
    feed_key: KEY,
  });
  draft.country = "XX";
  assert.equal(amazon.ready(draft, ctx), false, "an unknown marketplace");
  draft.country = "US";

  // Seller Central is offered only where it is set up, and its address carries no secret.
  draft.oauth = true;
  assert.equal(
    amazon.kind(draft, ctx),
    "direct",
    "not available: still the feed",
  );
  ctx.connect.amazon_oauth_available = true;
  assert.equal(amazon.kind(draft, ctx), "redirect");
  assert.equal(amazon.ready({ ...draft, feedUrl: "", feedKey: "" }, ctx), true);
  assert.deepEqual(amazon.params(draft, ctx), {
    marketplace: "US",
    test: true,
    import_out_of_stock_products: false,
  });
  assert.equal(
    amazon.removal(draft, ctx).key,
    "shop_connect.amazon.disconnect",
  );

  // A saved connection keeps its method, marketplace and feed host.
  const saved = {
    ...ctx,
    shopConnect: {
      settings: {
        source: "feed",
        country: "DE",
        feed_host: "feeds.example.com",
      },
    },
  };
  const again = amazon.draft(saved);
  assert.equal(again.country, "DE");
  assert.equal(amazon.kind({ ...again, oauth: true }, saved), "direct");
  assert.deepEqual(amazon.settings.credential(saved), {
    label: "shop_connect.amazon.feed_key",
    detail: "feeds.example.com",
  });
  assert.equal(amazon.settings.dirty(again), false);
  Object.assign(again, { feedUrl: URL_OK, feedKey: KEY });
  assert.equal(amazon.settings.dirty(again), true);
  assert.equal(amazon.ready(again, saved), true);
  assert.equal(
    amazon.ready({ ...again, country: "US" }, saved),
    false,
    "the marketplace cannot change",
  );
  assert.equal(
    amazon.ready(
      { ...again, feedUrl: "https://other.example.com/c.json" },
      saved,
    ),
    false,
  );
  assert.equal(
    amazon.removal(again, saved).key,
    "shop_connect.onboarding.amazon.disconnect_feed",
    "a feed leaves its products in the shop",
  );
  assert.deepEqual(
    amazon.data.map((move) => [move.icon, move.label, !!move.out]),
    [
      ["list", "shop_connect.onboarding.amazon.listings", false],
      ["layers", "shop_connect.onboarding.amazon.stock", false],
    ],
    "listings and stock come in; nothing goes to Amazon",
  );
  const oauthSaved = { ...ctx, shopConnect: { settings: { country: "US" } } };
  assert.equal(amazon.settings.credential(oauthSaved), null);

  amazon.clear(again);
  assert.deepEqual(
    [again.feedUrl, again.feedKey, again.country],
    ["", "", "DE"],
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🖨 Printify ━━━━━━━━━━━━━━━━━━━━━━━
{
  const printify = findConnectAddon({ code: "printify" });
  const ctx = context("printify");
  const draft = printify.draft(ctx);

  assert.equal(validToken("abc.DEF-123"), true);
  assert.equal(validToken(""), false);
  assert.equal(validToken("has space"), false);
  assert.equal(validToken("x".repeat(1025)), false);

  draft.token = "token-1";
  assert.equal(printify.ready(draft, ctx), false, "a store must be chosen");

  // Malformed rows from the lookup are dropped; several stores wait for a choice.
  receiveStores(draft, [
    { id: "10482137", title: "Apparel" },
    { id: "10497754", title: "Gifts" },
    { id: 5, title: "numeric id" },
    { id: "0123", title: "leading zero" },
    { id: "77" },
    null,
  ]);
  assert.deepEqual(
    draft.stores.map((store) => store.id),
    ["10482137", "10497754"],
  );
  assert.equal(draft.storeId, null);
  assert.equal(printify.ready(draft, ctx), false);
  draft.storeId = "999";
  assert.equal(printify.ready(draft, ctx), false, "only a listed store");
  draft.storeId = "10497754";
  assert.equal(printify.ready(draft, ctx), true);

  // Exactly the fields the server accepts, in a request body.
  assert.equal(printify.kind(draft, ctx), "direct");
  ctx.params.keep_image_urls = true;
  assert.deepEqual(printify.params(draft, ctx), {
    token: "token-1",
    store_id: "10497754",
    test: true,
    import_out_of_stock_products: false,
  });

  // One store is selected at once; none leaves nothing to connect.
  receiveStores(draft, [{ id: "42", title: "Only" }]);
  assert.equal(draft.storeId, "42");
  receiveStores(draft, "not a list");
  assert.deepEqual([draft.stores, draft.storeId], [[], null]);

  printify.clear(draft);
  assert.deepEqual(draft, { token: "", stores: null, storeId: null });
  assert.ok(printify.failure.key, "the provider's own message is never shown");
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🛍 WooCommerce ━━━━━━━━━━━━━━━━━━━━━━━
{
  const woo = findConnectAddon({ code: "woocommerce" });
  const ctx = context("woocommerce", { mode: "Migration" });

  for (const ok of [
    "https://shop.example.com",
    "http://shop.example.com/store",
  ])
    assert.equal(validStoreAddress(ok), true, ok);
  for (const bad of [
    "shop.example.com",
    "ftp://shop.example.com",
    "https://localhost",
    "https://a b.com",
    "",
  ])
    assert.equal(validStoreAddress(bad), false, bad);
  assert.equal(validConsumerKey("ck_1"), true);
  assert.equal(validConsumerKey("cs_1"), false);
  assert.equal(validConsumerKey("ck_"), false);
  assert.equal(validConsumerSecret("cs_1"), true);
  assert.equal(validConsumerSecret("ck_1"), false);

  // A link from the WooCommerce side can hand over the store address.
  ctx.params.endpoint = "https://shop.example.com";
  const draft = woo.draft(ctx);
  assert.equal(draft.endpoint, "https://shop.example.com");

  // Approve in WooCommerce: a sign-in address without any key.
  assert.equal(woo.kind(draft, ctx), "redirect");
  assert.equal(woo.ready(draft, ctx), true);
  Object.assign(draft, { key: "ck_1", secret: "cs_1" });
  assert.deepEqual(woo.params(draft, ctx), {
    endpoint: "https://shop.example.com",
    test: true,
    keep_image_urls: false,
    import_out_of_stock_products: false,
  });

  // Paste keys: both are needed, and they travel in the request body.
  draft.method = "keys";
  assert.equal(woo.kind(draft, ctx), "direct");
  assert.equal(woo.ready({ ...draft, secret: "" }, ctx), false);
  assert.equal(woo.ready(draft, ctx), true);
  assert.deepEqual(woo.params(draft, ctx), {
    endpoint: "https://shop.example.com",
    test: true,
    keep_image_urls: false,
    import_out_of_stock_products: false,
    consumer_key: "ck_1",
    consumer_secret: "cs_1",
  });

  woo.clear(draft);
  assert.deepEqual(
    [draft.key, draft.secret, draft.endpoint],
    ["", "", "https://shop.example.com"],
  );
}

console.log("Connect add-ons PASS: contract, Amazon, Printify, WooCommerce.");
