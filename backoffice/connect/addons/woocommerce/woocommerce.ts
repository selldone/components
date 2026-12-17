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

import type { ConnectSetupContext, ConnectSetupKind } from "../types";
import { syncParams } from "../../shop/add/connectSetup.ts";

/**
 * 🛍 WooCommerce: connection rules.
 *
 * Two ways to give access to the same store. Approving in WooCommerce sends
 * the merchant to their own WordPress admin, where WooCommerce creates the
 * keys. Pasting REST API keys posts them from the app, in the request body.
 */

export interface WooCommerceDraft {
  endpoint: string;
  method: "approve" | "keys";
  // Write-only: sent once in a request body, never placed in an address.
  key: string;
  secret: string;
}

export const wooCommerceDraft = ({
  params,
}: ConnectSetupContext): WooCommerceDraft => ({
  // A link from the WooCommerce side can open the flow with the address filled in.
  endpoint: typeof params.endpoint === "string" ? params.endpoint : "",
  method: "approve",
  key: "",
  secret: "",
});

/** The address of the WordPress site, with its scheme. */
export function validStoreAddress(address: string) {
  if (!address || address.length > 255 || /\s/.test(address)) return false;
  try {
    const { protocol, hostname } = new URL(address);
    return ["http:", "https:"].includes(protocol) && hostname.includes(".");
  } catch {
    return false;
  }
}

/** WooCommerce keys always carry these prefixes. */
export const validConsumerKey = (key: string) =>
  key.startsWith("ck_") && key.length > 3 && key.length <= 511;
export const validConsumerSecret = (secret: string) =>
  secret.startsWith("cs_") && secret.length > 3 && secret.length <= 512;

export function wooCommerceReady(draft: WooCommerceDraft) {
  return (
    validStoreAddress(draft.endpoint) &&
    (draft.method === "approve" ||
      (validConsumerKey(draft.key) && validConsumerSecret(draft.secret)))
  );
}

export const wooCommerceKind = (draft: WooCommerceDraft): ConnectSetupKind =>
  draft.method === "keys" ? "direct" : "redirect";

export function wooCommerceParams(
  draft: WooCommerceDraft,
  { connect, params }: ConnectSetupContext,
) {
  const { test, keep_image_urls, import_out_of_stock_products } = params;
  const common = {
    endpoint: draft.endpoint,
    ...syncParams(connect, {
      test: !!test,
      keep_image_urls: !!keep_image_urls,
      import_out_of_stock_products: !!import_out_of_stock_products,
    }),
  };
  // The keys are added only to the request that travels in a body.
  return draft.method === "keys"
    ? { ...common, consumer_key: draft.key, consumer_secret: draft.secret }
    : common;
}

/** Forget the keys; the store address and the chosen method stay. */
export function clearWooCommerceDraft(draft: WooCommerceDraft) {
  draft.key = draft.secret = "";
}
