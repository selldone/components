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
  type PrintifyDraft,
  clearPrintifyDraft,
  printifyDraft,
  printifyParams,
  printifyReady,
} from "./printify.ts";

/**
 * 🖨 Printify add-on: token, then store choice, without leaving the app.
 * Settings keeps the standard reconnect flow, so there is no `settings` part.
 */
const printify: ConnectAddon<PrintifyDraft> = {
  code: "printify",
  caption: "shop_connect.onboarding.printify.caption",
  intro: "shop_connect.onboarding.printify.intro",
  access: () => import("./PrintifyAccess.vue"),
  draft: printifyDraft,
  ready: printifyReady,
  kind: () => "direct",
  params: printifyParams,
  clear: clearPrintifyDraft,
  // The provider's answer can repeat the token, so it is never shown.
  failure: { key: "shop_connect.onboarding.printify.failure" },
};

export default printify;
