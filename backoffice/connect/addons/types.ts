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

import type { Component } from "vue";

/**
 * 🧩 Connect add-on contract.
 *
 * A service that needs more than the fields of its catalog entry ships one
 * folder under `addons/<service code>/`. The onboarding flow and the Settings
 * page never name a service: they ask the registry for an add-on and call the
 * functions below. Read `addons/README.md` before adding one.
 */

/** A service row of the Connect catalog (`GET connect-services`). */
export type ConnectService = Record<string, any>;

/** Sync choices every service shares. Each add-on picks the ones its server accepts. */
export interface ConnectSyncOptions {
  /** Limited sync: bring in a small sample first. */
  test: boolean;
  /** Migration only: keep the original image links. */
  keep_image_urls: boolean;
  import_out_of_stock_products: boolean;
  [key: string]: unknown;
}

export interface ConnectSetupContext {
  shop: { id: number | string; [key: string]: any };
  connect: ConnectService;
  /** The saved connection when the merchant reconnects from Settings. */
  shopConnect?: Record<string, any> | null;
  params: ConnectSyncOptions;
}

export type ConnectSetupKind = "direct" | "redirect";

/**
 * One kind of data a service moves: a chip on its card and a line of
 * "Data that moves". `label` and `text` are dashboard catalog keys.
 */
export interface ConnectDataFlow {
  /** A `ConnectIcon` name. */
  icon: string;
  label: string;
  text: string;
  /** The data goes from the shop to the service. */
  out?: boolean;
}

/** A translated message: a dashboard catalog key and its placeholders. */
export interface ConnectMessage {
  key: string;
  values?: Record<string, unknown>;
}

export interface ConnectAddon<Draft = Record<string, any>> {
  /** Catalog `code` of the service. */
  code: string;
  /** Catalog key of the short method line on the service card. */
  caption?: string;
  /** Catalog key of the one-line introduction of the access step. */
  intro?: string;
  /** Catalog key of the sign-in page's name, when it is not the service name. */
  place?: string;
  /**
   * The service's own access block. It receives `shop`, `connect`,
   * `shopConnect`, `draft`, `params`, `disabled` and, in Settings, `editing`
   * and `replacing`; it writes only to `draft`.
   */
  access: () => Promise<{ default: Component }>;
  /** A fresh, empty draft. Secrets live here and nowhere else. */
  draft(context: ConnectSetupContext): Draft;
  /** True when the draft can be sent. */
  ready(draft: Draft, context: ConnectSetupContext): boolean;
  /**
   * `direct` posts the params in the request body and stays in the app.
   * `redirect` opens the provider with the params in the address, so they
   * must never carry a secret.
   */
  kind(draft: Draft, context: ConnectSetupContext): ConnectSetupKind;
  /** What to send. Called only when `ready` is true. */
  params(draft: Draft, context: ConnectSetupContext): Record<string, unknown>;
  /** Forget write-only values after a connect, a cancel or a service change. */
  clear(draft: Draft): void;
  /** Set when the add-on also drives Settings › Provider connection. */
  settings?: {
    /** The stored secret to summarise, or `null` when nothing is stored. */
    credential(
      context: ConnectSetupContext,
    ): { label: string; detail?: string } | null;
    /** True when the merchant has typed a value that reconnecting would send. */
    dirty(draft: Draft): boolean;
  };
  /** What moves, when the catalog's read and write flags do not say it precisely. */
  data?: ConnectDataFlow[];
  /** What disconnecting does, when it differs from the service mode's default. */
  removal?(draft: Draft, context: ConnectSetupContext): ConnectMessage | null;
  /** Shown when the provider rejects the details. Never echo a server message that may hold a secret. */
  failure?: ConnectMessage;
  /** Shown after a successful direct connect. */
  success?: ConnectMessage;
}
