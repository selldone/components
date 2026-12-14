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

/**
 * Vendor requests: the marketplace's required documents
 * (`shop.marketplace.documents`) checked against a request's files, its
 * decision status and short dates. Same document rules as
 * VendorRequestStates.php: each upload type counts once; Embed and Link
 * requirements hold no file.
 */

/** Requirement types that never hold a file. */
export const NO_FILE_TYPES = ["Embed", "Link"];

/** Bank fields an applicant can fill (Payout section, "4 of 7"). */
export const PAYOUT_FIELDS = [
  "name",
  "account_name",
  "account_number",
  "routing_number",
  "iban",
  "swift",
  "branch_address",
];

export function isUpload(doc: any) {
  return !!doc?.type && !NO_FILE_TYPES.includes(doc.type);
}

/** Every Embed and Link requirement, and each upload type once, in the merchant's order. */
export function requirementsOf(documents: any[] | null | undefined) {
  const seen = new Set<string>();
  return (documents || []).filter((doc) => {
    if (!doc?.type) return false;
    if (!isUpload(doc)) return true;
    if (seen.has(doc.type)) return false;
    seen.add(doc.type);
    return true;
  });
}

/** Required uploads, the ones without a file, and the count of those with one. */
export function documentProgress(
  documents: any[] | null | undefined,
  attachments: any[] | null | undefined,
) {
  const required = requirementsOf(documents).filter(isUpload);
  const types = new Set((attachments || []).map((file) => file.type));
  const missing = required.filter((doc) => !types.has(doc.type));
  return {
    required,
    missing,
    present: required.length - missing.length,
    total: required.length,
  };
}

/** Each requirement with its files, then files of types no longer required. */
export function documentChecklist(
  documents: any[] | null | undefined,
  attachments: any[] | null | undefined,
) {
  const requirements = requirementsOf(documents);
  const files = attachments || [];
  const types = new Set(requirements.map((doc) => doc.type));
  return {
    rows: requirements.map((doc) => ({
      doc,
      files: isUpload(doc)
        ? files.filter((file) => file.type === doc.type)
        : [],
    })),
    others: files.filter((file) => !types.has(file.type)),
  };
}

/** "PDF" from "license.pdf"; empty when the name has no extension. */
export function fileExtension(name: string | null | undefined) {
  return /\.([^./\\]+)$/.exec(name || "")?.[1]?.toUpperCase() || "";
}

/** A title inside a sentence: "Business license" → "business license"; "ID card" stays. */
export function inSentence(title: string) {
  return /^\p{Lu}\p{Ll}/u.test(title)
    ? title.charAt(0).toLowerCase() + title.slice(1)
    : title;
}

/** Filled values of the given keys, e.g. bank details "4 of 7". */
export function filledCount(
  group: Record<string, any> | null | undefined,
  keys: string[],
) {
  return keys.filter((key) => {
    const value = group?.[key];
    return value !== null && value !== undefined && String(value).trim() !== "";
  }).length;
}

/** pending, accepted or rejected, like the backend's decision timestamps. */
export function requestStatus(request: any) {
  return request?.accepted_at
    ? "accepted"
    : request?.rejected_at
      ? "rejected"
      : "pending";
}

/** The newest decision time, or null while pending. */
export function decidedAt(request: any) {
  return request?.accepted_at || request?.rejected_at || null;
}

//―――――――――――――――――――――― Dates ――――――――――――――――――――――

/** Calendar days from the date to now, in the viewer's time zone. */
export function calendarDays(value: string | number | Date, now = Date.now()) {
  const start = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round(
    (start(new Date(now)) - start(new Date(value))) / 86_400_000,
  );
}

/**
 * Today, yesterday or a short date, with the clock time and the age in days:
 * `{ kind: "date", date: "Dec 8", time: "16:40", days: 6 }`.
 */
export function when(
  value: string | number | Date,
  locale: string | undefined,
  now = Date.now(),
) {
  const date = new Date(value);
  const days = calendarDays(date, now);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return {
    kind: days === 0 ? "today" : days === 1 ? "yesterday" : "date",
    date: new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      ...(sameYear ? {} : { year: "numeric" }),
    }).format(date),
    time: new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date),
    days,
  };
}

/** Local midnight as ISO 8601, for the backend's "new today" counts. */
export function dayStart(now = Date.now()) {
  const date = new Date(now);
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).toISOString();
}
