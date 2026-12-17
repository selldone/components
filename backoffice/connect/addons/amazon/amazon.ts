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

/**
 * 🛒 Amazon Seller Central: connection rules.
 *
 * Two methods. The catalog feed is the default: the merchant hosts a JSON feed
 * and gives Selldone a read-only key, so no Amazon credential is ever typed
 * here. Seller Central authorization is offered only where the platform has it
 * configured (`connect.amazon_oauth_available`). A saved connection keeps the
 * method it was created with.
 */

/** Marketplaces Selldone can read: country code and the storefront's address. */
const AMAZON_SITES: Record<string, string> = {
  IT: "amazon.it",
  ES: "amazon.es",
  GB: "amazon.co.uk",
  FR: "amazon.fr",
  BE: "amazon.com.be",
  NL: "amazon.nl",
  DE: "amazon.de",
  IE: "amazon.ie",
  SE: "amazon.se",
  ZA: "amazon.co.za",
  PL: "amazon.pl",
  EG: "amazon.eg",
  TR: "amazon.com.tr",
  SA: "amazon.sa",
  AE: "amazon.ae",
  IN: "amazon.in",
  CA: "amazon.ca",
  US: "amazon.com",
  MX: "amazon.com.mx",
  BR: "amazon.com.br",
  SG: "amazon.sg",
  AU: "amazon.com.au",
  JP: "amazon.co.jp",
};

export const AMAZON_MARKETS = Object.keys(AMAZON_SITES);

/** The storefront a marketplace is known by, for example `amazon.it`. */
export const amazonSite = (country: string) => AMAZON_SITES[country];

export interface AmazonDraft {
  country: string | null;
  /** The merchant chose Seller Central authorization instead of the feed. */
  oauth: boolean;
  // Write-only: never copied into shared settings, the address bar or a saved snapshot.
  feedUrl: string;
  feedKey: string;
}

export const amazonDraft = ({
  shopConnect,
}: ConnectSetupContext): AmazonDraft => ({
  country: shopConnect?.settings?.country || null,
  oauth: false,
  feedUrl: "",
  feedKey: "",
});

export function usesFeed(
  draft: AmazonDraft,
  {
    connect,
    shopConnect,
  }: Pick<ConnectSetupContext, "connect" | "shopConnect">,
) {
  if (shopConnect) return shopConnect.settings?.source === "feed";
  return !(connect.amazon_oauth_available === true && draft.oauth);
}

export const validMarket = (country: unknown) =>
  typeof country === "string" && AMAZON_MARKETS.includes(country);

/** A key made for Selldone: `sdfeed_` and 32–96 URL-safe characters. */
export const validFeedKey = (key: string) =>
  /^sdfeed_[A-Za-z0-9_-]{32,96}$/.test(key);

/**
 * A public HTTPS address without query, fragment, credentials or custom port.
 * When replacing a saved feed, the host must stay the same. The server also
 * verifies public DNS and pins the destination on every read.
 */
export function validFeedUrl(
  url: string,
  key: string,
  savedHost?: string | null,
) {
  if (!url || url.length > 1024 || (validFeedKey(key) && url.includes(key)))
    return false;
  const match = url.match(
    /^https:\/\/([A-Za-z\d.-]+)(?::443)?(?:\/[A-Za-z\d._~%+/-]*)?$/,
  );
  if (!match) return false;
  try {
    const { hostname } = new URL(url);
    const privateIp =
      /^\d+(?:\.\d+){3}$/.test(hostname) &&
      /^(?:0|10|127|169\.254|172\.(?:1[6-9]|2\d|3[01])|192\.168)\./.test(
        hostname,
      );
    return (
      !privateIp &&
      match[1].toLowerCase() === hostname &&
      hostname.includes(".") &&
      !/\.(?:localhost|local|internal)?$/.test(hostname) &&
      (savedHost == null || savedHost === hostname)
    );
  } catch {
    return false;
  }
}

/** The feed host is fixed once saved; `undefined` means a new connection. */
const savedHost = ({ shopConnect }: ConnectSetupContext) =>
  shopConnect ? (shopConnect.settings?.feed_host ?? "") : undefined;

export function amazonReady(draft: AmazonDraft, context: ConnectSetupContext) {
  if (!validMarket(draft.country)) return false;
  if (!usesFeed(draft, context)) return true;
  return (
    validFeedKey(draft.feedKey) &&
    validFeedUrl(draft.feedUrl, draft.feedKey, savedHost(context)) &&
    // Account and marketplace of a saved feed cannot change.
    (!context.shopConnect ||
      context.shopConnect.settings?.country === draft.country)
  );
}

/** The feed is posted from the app; Seller Central authorization happens at Amazon. */
export const amazonKind = (
  draft: AmazonDraft,
  context: ConnectSetupContext,
): ConnectSetupKind => (usesFeed(draft, context) ? "direct" : "redirect");

export function amazonParams(draft: AmazonDraft, context: ConnectSetupContext) {
  // The server accepts exactly these choices for Amazon, whatever else the form holds.
  const params = {
    marketplace: draft.country,
    test: !!context.params.test,
    import_out_of_stock_products: !!context.params.import_out_of_stock_products,
  };
  // Only the public choices may enter the sign-in address.
  return usesFeed(draft, context)
    ? {
        ...params,
        source: "feed",
        feed_url: draft.feedUrl,
        feed_key: draft.feedKey,
      }
    : params;
}

/** Forget the feed address and key; the marketplace and method stay selected. */
export function clearAmazonDraft(draft: AmazonDraft) {
  draft.feedUrl = draft.feedKey = "";
}

/** Shown in "How to prepare your feed". */
export const AMAZON_FEED_EXAMPLE = JSON.stringify(
  {
    version: 1,
    account: "store-1",
    marketplace: "IT",
    total: 1,
    items: [
      { sku: "CUP", title: "Cup", price: 12.5, currency: "EUR", quantity: 4 },
    ],
  },
  null,
  2,
);
