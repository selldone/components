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

import type {
  ConnectDataFlow,
  ConnectService,
  ConnectSetupKind,
  ConnectSyncOptions,
} from "../../addons/types";

/**
 * 🔌 Connect setup rules shared by the onboarding flow and the Settings page.
 *
 * Everything here is service-neutral and has no Vue or browser dependency, so
 * it runs in plain Node tests. A service that needs its own rule gets an
 * add-on (`../../addons/README.md`), never a branch in this file.
 */

/** The catalog's value for a one-time import; the other modes keep syncing. */
const MIGRATION = "Migration";

/** A section of its own for services that are not published yet. */
export const PRIVATE_SECTION = "Private";

/** Catalog sections, in the order the merchant reads them. */
export const CATALOG_SECTIONS = [
  "Dropshipping",
  "Migration",
  "Marketplace",
  "Accounting",
  "Other",
  PRIVATE_SECTION,
];

/** Limited sync is the safe start: the merchant checks a sample first. */
export const syncDefaults = (): ConnectSyncOptions => ({
  test: true,
  keep_image_urls: false,
  import_out_of_stock_products: false,
});

// ━━━━━━━━━━━━━━━━━━━━━━━ 🧾 Catalog form fields ━━━━━━━━━━━━━━━━━━━━━━━

/** Text inputs the catalog defines for a service. */
export function textFields(connect: ConnectService | null | undefined) {
  return (connect?.form || []).filter((item: any) => !item.type);
}

/** The store address some services need. It is saved and shown again; secrets are not. */
export function endpointField(connect: ConnectService | null | undefined) {
  return textFields(connect).find((item: any) => item.name === "endpoint");
}

/** Fields that hold a secret: every text field except the store address. */
export function credentialFields(connect: ConnectService | null | undefined) {
  return textFields(connect).filter((item: any) => item.name !== "endpoint");
}

/**
 * While the merchant types during onboarding, only values that are keys are
 * hidden; a billing name or a store id stays readable.
 */
export function isSecretField(item: { name?: string }) {
  return /key|secret|token|password|passphrase|signature|credential/i.test(
    item?.name || "",
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🚀 Request ━━━━━━━━━━━━━━━━━━━━━━━

/** Keeps only the sync choices this service's server accepts. */
export function syncParams<T extends Record<string, unknown>>(
  connect: ConnectService | null | undefined,
  params: T,
): Partial<T> {
  const out: Record<string, unknown> = { ...params };
  if (connect?.mode !== MIGRATION) delete out.keep_image_urls;
  if (!connect?.read_products) delete out.import_out_of_stock_products;
  return out as Partial<T>;
}

/**
 * A field the merchant may leave empty. Shortcut: the catalog has no required
 * flag and says it in the text ("Consumer Key (Optional)", a hint starting
 * "Optional."); switch to a flag once the catalog gets one.
 */
export function isOptionalField(item: { title?: string; hint?: string }) {
  return (
    /\(optional\)/i.test(item?.title || "") ||
    /^optional\b/i.test(item?.hint || "")
  );
}

/**
 * A service that posts its fields from the app needs all but its optional
 * ones. A service that sends the merchant to the provider needs only the
 * store address.
 */
export function isReady(
  connect: ConnectService,
  params: Record<string, unknown>,
) {
  const filled = (item: any) => String(params[item.name] ?? "").trim() !== "";
  const required = connect.direct_setup
    ? textFields(connect).filter((item: any) => !isOptionalField(item))
    : textFields(connect).filter((item: any) => item.name === "endpoint");
  return required.every(filled);
}

/** How a service without an add-on connects: from the app, or at the provider. */
export function setupKind(connect: ConnectService): ConnectSetupKind {
  return connect.direct_setup ? "direct" : "redirect";
}

/** The provider sign-in address. Values are encoded, so an address or `&` in a field cannot break it. */
export function loginLink(
  shopId: number | string,
  code: string,
  query: Record<string, unknown>,
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) search.set(key, String(value));
  }
  return `/connect/${code}/login/${shopId}?${search}`;
}

/** Stable form of a settings object, for "has this changed?" checks. */
export function normalized(params: Record<string, unknown> | null | undefined) {
  return Object.keys(params || {})
    .sort()
    .reduce((out: Record<string, unknown>, key) => {
      if (params![key] !== undefined) out[key] = params![key];
      return out;
    }, {});
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🗂 Catalog ━━━━━━━━━━━━━━━━━━━━━━━

const RESOURCES = ["categories", "products", "orders", "customers"] as const;

/** Which data moves, and in which direction: `read` comes into the shop, `write` goes out. */
export function dataFlows(connect: ConnectService | null | undefined) {
  return RESOURCES.map((resource) => ({
    resource,
    read: !!connect?.[`read_${resource}`],
    write: !!connect?.[`write_${resource}`],
  })).filter((flow) => flow.read || flow.write);
}

const RESOURCE_ICONS = {
  categories: "folder",
  products: "box",
  orders: "bag",
  customers: "people",
};

/**
 * What a service moves, one entry per direction, for its card and for "Data
 * that moves". `own` is the add-on's list; without it the catalog flags decide.
 */
export function dataMoves(
  connect: ConnectService | null | undefined,
  own?: ConnectDataFlow[] | null,
) {
  if (own?.length)
    return own.map((flow) => ({
      key: flow.label,
      icon: flow.icon,
      incoming: !flow.out,
      resource: null as string | null,
      label: flow.label as string | null,
      text: flow.text as string | null,
    }));
  return dataFlows(connect).flatMap((flow) =>
    (["read", "write"] as const)
      .filter((direction) => flow[direction])
      .map((direction) => ({
        key: `${flow.resource}-${direction}`,
        icon: RESOURCE_ICONS[flow.resource],
        incoming: direction === "read",
        resource: flow.resource as string | null,
        label: null as string | null,
        text: null as string | null,
      })),
  );
}

/** An unpublished service is visible to its owner only, for testing. */
export function isPrivate(connect: ConnectService) {
  return !connect.enable;
}

/** The catalog section a service is listed in. */
export function sectionOf(connect: ConnectService) {
  if (isPrivate(connect)) return PRIVATE_SECTION;
  return CATALOG_SECTIONS.includes(connect.mode) ? connect.mode : "Other";
}

/** Matches the name, the short description and the code. */
export function filterServices(
  services: ConnectService[],
  {
    search = "",
    section = null,
  }: { search?: string | null; section?: string | null },
) {
  const needle = (search || "").trim().toLowerCase();
  return services.filter(
    (connect) =>
      (!section || sectionOf(connect) === section) &&
      (!needle ||
        [connect.name, connect.description, connect.code].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(needle),
        )),
  );
}

/** Non-empty catalog sections in reading order. */
export function groupServices(services: ConnectService[]) {
  return CATALOG_SECTIONS.map((section) => ({
    section,
    services: services.filter((connect) => sectionOf(connect) === section),
  })).filter((group) => group.services.length);
}

// ━━━━━━━━━━━━━━━━━━━━━━━ 🔁 Return from the provider ━━━━━━━━━━━━━━━━━━━━━━━

const PENDING_KEY = "selldone:connect:pending";
/** Provider sign-in links stay valid for 30 minutes; so does the reminder. */
const PENDING_TTL = 30 * 60 * 1000;

type PendingStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** This tab's storage, or `null` where the browser blocks it. */
export function tabStore(): PendingStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Before the merchant leaves for the provider, remember which service they
 * were connecting, so the app can show the Connected step when they return.
 * Only ids are stored, in this tab, never a field value.
 */
export function rememberPendingConnect(
  store: PendingStore | null,
  shopId: number | string,
  connectId: number | string,
  now = Date.now(),
) {
  try {
    store?.setItem(
      PENDING_KEY,
      JSON.stringify({
        shop: String(shopId),
        connect: String(connectId),
        at: now,
      }),
    );
  } catch {
    // Storage can be unavailable; the merchant then simply lands in the workspace.
  }
}

/** Reads the reminder once and forgets it. Returns the service id for this shop, or null. */
export function takePendingConnect(
  store: PendingStore | null,
  shopId: number | string,
  now = Date.now(),
): string | null {
  try {
    const raw = store?.getItem(PENDING_KEY);
    if (!raw) return null;
    store?.removeItem(PENDING_KEY);
    const pending = JSON.parse(raw);
    const fresh =
      now - Number(pending?.at) >= 0 && now - Number(pending.at) <= PENDING_TTL;
    return fresh && pending.shop === String(shopId)
      ? String(pending.connect)
      : null;
  } catch {
    return null;
  }
}
