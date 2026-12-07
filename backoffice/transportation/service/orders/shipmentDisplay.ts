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

// Display helpers shared by the shipping method Shipments list and its Details panel.

export const SHIPMENT_STATUSES = [
  "PENDING",
  "DELIVERED",
  "RETURNED",
  "CANCELED",
];

/** `sd-modern-status__dot` modifier of each shipment status (dot + label, never a filled badge). */
export const STATUS_DOT: Record<string, string> = {
  PENDING: "sd-modern-status__dot--warning",
  DELIVERED: "sd-modern-status__dot--success",
  RETURNED: "sd-modern-status__dot--warning",
  CANCELED: "sd-modern-status__dot--error",
};

/** flag-icons classes; the vendor `<flag>` adds a native title that would stack on the tooltip. */
export function flagClass(code?: string | null) {
  return code ? ["fi", `fi-${String(code).toLowerCase()}`] : [];
}

export function countryName(locale: string, code?: string | null) {
  if (!code) return "";
  try {
    return (
      new Intl.DisplayNames([locale], { type: "region" }).of(
        String(code).toUpperCase(),
      ) || String(code)
    );
  } catch {
    return String(code); // Not an ISO region code.
  }
}

/** Labelled destination rows, street first and country last. The phone number is never part of it. */
export function addressRows(
  receiver: Record<string, any> | null | undefined,
  locale: string,
) {
  const { address, no, unit, city, state, postal, country } = receiver ?? {};
  return Object.entries({
    address,
    no,
    unit,
    city,
    state,
    postal,
    country: country && countryName(locale, country),
  })
    .filter(([, value]) => value)
    .map(([key, value]) => ({ key, value: String(value) }));
}

/** Only an http(s) value opens as a page; any other tracking value is a plain code. */
export function isWebLink(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

/** The reference a row shows: the provider shipment id first, else a tracking code that is not a link. */
export function shipmentReference(item: Record<string, any>) {
  if (item?.uid) return { kind: "shipment_reference", value: String(item.uid) };
  if (item?.track && !isWebLink(item.track))
    return { kind: "tracking_code", value: String(item.track) };
  return null;
}

/** Provider tracking history, oldest first; entries without a usable date are kept at their position. */
export function historyEntries(history: unknown) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (entry) =>
        entry && typeof entry === "object" && (entry.status || entry.detail),
    )
    .map((entry, index) => ({ entry, index, time: Date.parse(entry.date) }))
    .sort((a, b) =>
      Number.isFinite(a.time) && Number.isFinite(b.time)
        ? a.time - b.time
        : a.index - b.index,
    )
    .map(({ entry }) => entry);
}
