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
  type WooCommerceDraft,
  clearWooCommerceDraft,
  wooCommerceDraft,
  wooCommerceKind,
  wooCommerceParams,
  wooCommerceReady,
} from "./woocommerce.ts";

/**
 * 🛍 WooCommerce add-on: store address, then approve in WooCommerce or paste
 * REST API keys. Settings keeps the standard reconnect flow.
 */
const woocommerce: ConnectAddon<WooCommerceDraft> = {
  code: "woocommerce",
  caption: "shop_connect.onboarding.woocommerce.caption",
  intro: "shop_connect.onboarding.woocommerce.intro",
  access: () => import("./WooCommerceAccess.vue"),
  draft: wooCommerceDraft,
  ready: wooCommerceReady,
  kind: wooCommerceKind,
  params: wooCommerceParams,
  clear: clearWooCommerceDraft,
  failure: { key: "shop_connect.onboarding.woocommerce.failure" },
};

export default woocommerce;
