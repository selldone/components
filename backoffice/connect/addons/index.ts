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

import type { ConnectAddon, ConnectService } from "./types";
import amazon from "./amazon/index.ts";
import printify from "./printify/index.ts";
import woocommerce from "./woocommerce/index.ts";

/**
 * 🧩 Connect add-on registry.
 *
 * The one place that maps a catalog service code to its add-on. A service
 * that is not listed here connects with the fields of its catalog entry and
 * needs no code at all. To add one, follow `README.md` in this folder.
 *
 * Only the small rule files are loaded here; each add-on loads its own screens
 * when the merchant opens that service.
 */
const ADDONS: ConnectAddon<any>[] = [amazon, printify, woocommerce];

const BY_CODE = new Map(ADDONS.map((addon) => [addon.code, addon]));

export function findConnectAddon(
  connect: ConnectService | null | undefined,
): ConnectAddon<any> | null {
  return (connect?.code && BY_CODE.get(connect.code)) || null;
}

/** Every registered add-on, for the contract test. */
export const connectAddons = () => [...ADDONS];
