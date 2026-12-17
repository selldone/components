/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

import type { ConnectAddon } from "../types";
import {
  type AmazonDraft,
  amazonDraft,
  amazonKind,
  amazonParams,
  amazonReady,
  clearAmazonDraft,
  usesFeed,
} from "./amazon.ts";

/** 🛒 Amazon Seller Central add-on. Rules: `amazon.ts`; screens: `AmazonAccess.vue`. */
const amazon: ConnectAddon<AmazonDraft> = {
  code: "amazon",
  caption: "shop_connect.onboarding.amazon.caption",
  intro: "shop_connect.onboarding.amazon.intro",
  place: "shop_connect.onboarding.amazon.place",
  access: () => import("./AmazonAccess.vue"),
  draft: amazonDraft,
  ready: amazonReady,
  kind: amazonKind,
  params: amazonParams,
  clear: clearAmazonDraft,
  // Listings and the stock the merchant ships: no orders, nothing written to Amazon.
  data: [
    {
      icon: "list",
      label: "shop_connect.onboarding.amazon.listings",
      text: "shop_connect.onboarding.summary.data.products_in_marketplace",
    },
    {
      icon: "layers",
      label: "shop_connect.onboarding.amazon.stock",
      text: "shop_connect.onboarding.amazon.stock_body",
    },
  ],
  settings: {
    // Seller Central authorization stores nothing the merchant could replace here.
    credential: (context) =>
      usesFeed(amazonDraft(context), context)
        ? {
            label: "shop_connect.amazon.feed_key",
            detail: context.shopConnect?.settings?.feed_host,
          }
        : null,
    dirty: (draft) => !!(draft.feedUrl || draft.feedKey),
  },
  // A feed's products stay in the shop; Seller Central imports are taken off sale.
  removal: (draft, context) => ({
    key: usesFeed(draft, context)
      ? "shop_connect.onboarding.amazon.disconnect_feed"
      : "shop_connect.amazon.disconnect",
  }),
  // A feed error can repeat the key, so the server's own message is never shown.
  failure: { key: "shop_connect.amazon.feed_error" },
  success: { key: "shop_connect.amazon.feed_saved" },
};

export default amazon;
