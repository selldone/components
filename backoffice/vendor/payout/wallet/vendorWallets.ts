/*
 * Copyright (c) 2023. Selldone® Business OS™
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

import { Currency } from "@selldone/core-js/enums/payment/Currency.ts";

/*
 * Vendor wallets and payouts, shared by the Wallets and Payouts tabs and the
 * payout dialogs: money in one currency, the currency badge, person avatars and
 * the wallet effect of a payout.
 */

/** Badge colors of the common currencies; any other uses the quiet inset. */
const CURRENCY_TONES: Record<string, [string, string]> = {
  USD: ["#e7effa", "#2a5fa8"],
  EUR: ["#efe8f7", "#6a4a9c"],
  GBP: ["#e6f2ec", "#2f6b4f"],
  CAD: ["#fbeaea", "#a23a3a"],
  AUD: ["#e8f1f4", "#2f6474"],
  JPY: ["#f6ece4", "#8a5a2f"],
};

export function currencyTone(code: string): [string, string] {
  return CURRENCY_TONES[code] || ["rgba(0,0,0,0.06)", "#1d1d1f"];
}

/** "$", "€" or the code when the currency has no short symbol. */
export function currencySymbol(code: string, locale = "en") {
  try {
    const part = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((item) => item.type === "currency");
    return part?.value || code;
  } catch {
    return code;
  }
}

export function decimals(code: string) {
  const floats = Currency[code]?.floats;
  return Number.isInteger(floats) ? Math.min(Math.max(floats, 0), 8) : 2;
}

/** "$4,820.40" or "−$36.20" (a real minus sign); "+$318.00" when signed. */
export function money(
  value: number | string | null | undefined,
  code: string,
  locale = "en",
  signed = false,
) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const digits = decimals(code);
  const scale = 10 ** digits;
  let amount = Math.round(Number(value) * scale) / scale;
  if (Object.is(amount, -0) || amount === 0) amount = 0;
  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? "exceptZero" : "auto",
  };
  const minus = (parts: Intl.NumberFormatPart[]) =>
    parts
      .map((part) => (part.type === "minusSign" ? "−" : part.value))
      .join("");
  try {
    return minus(
      new Intl.NumberFormat(locale, {
        ...options,
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol",
      }).formatToParts(amount),
    );
  } catch {
    return `${minus(new Intl.NumberFormat(locale, options).formatToParts(amount))} ${code}`;
  }
}

/** Rounds to the currency's minor units, so a balance after never shows −0.00. */
export function round(value: number, code: string) {
  const scale = 10 ** decimals(code);
  const result = Math.round(Number(value || 0) * scale) / scale;
  return Object.is(result, -0) ? 0 : result;
}

const PERSON_TONES = [
  "#5b6b8c",
  "#8a5a6c",
  "#4f7a6a",
  "#8a6a3f",
  "#6a5a93",
  "#3f7388",
  "#7d5c4a",
  "#57745a",
];

/** A steady avatar color for a name. */
export function personTone(name: string) {
  let hash = 0;
  for (const char of name || "") hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PERSON_TONES[hash % PERSON_TONES.length];
}

export function initials(name: string) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] || "")
    .join("")
    .toUpperCase();
}

/** bank, or the Stripe payout made by staff, or the automatic one for a paid vendor order. */
export function payoutMethod(
  payment: any,
): "bank" | "stripe_manual" | "stripe_auto" {
  if (payment?.option !== "stripe") return "bank";
  return payment.vendor_order_id ? "stripe_auto" : "stripe_manual";
}

/** What is left of a payout after its reversals. */
export function remainingOf(payment: any) {
  return Math.max(
    0,
    Number(payment?.amount || 0) - Number(payment?.reversal || 0),
  );
}

/** The Stripe transfer id kept in the payout meta (VendorPayment::META_STRIPE_TRANSFER_ID). */
export function transferId(payment: any): string | null {
  const id = payment?.meta?.stripe_transfer_id;
  return typeof id === "string" && id ? id : null;
}

/** "tr_3QfK…9Ld2": the start and end of a long provider id. */
export function shortId(id: string | null) {
  if (!id) return "";
  return id.length > 14 ? `${id.slice(0, 7)}…${id.slice(-4)}` : id;
}

/**
 * The vendor's wallets by currency: { USD: { id, balance }, EUR: … }.
 * One request per dialog; a vendor has one wallet per currency.
 */
export function fetchVendorWallets(shopId: number, vendorId: number) {
  return axios
    .get(window.API.GET_SHOP_VENDOR_ACCOUNTS(shopId), {
      params: {
        vendor_id: vendorId,
        offset: 0,
        limit: 50,
        sortBy: "currency",
        sortDesc: false,
      },
    })
    .then(({ data }) => {
      if (data.error) throw new Error(data.error_msg || "error");
      const wallets: Record<string, { id: number; balance: number }> = {};
      for (const account of data.accounts || [])
        wallets[account.currency] = {
          id: account.id,
          balance: Number(account.balance),
        };
      return wallets;
    });
}

const DAY = 24 * 60 * 60 * 1000;

/** Whole days since a date, or null. */
export function daysSince(date: string | null, now = Date.now()) {
  const time = Date.parse(date || "");
  return Number.isNaN(time)
    ? null
    : Math.max(0, Math.floor((now - time) / DAY));
}

/** "Dec 10" this year, "Dec 10, 2025" before. */
export function shortDate(
  date: string | null,
  locale = "en",
  now = new Date(),
) {
  const value = new Date(date || "");
  if (Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: value.getFullYear() === now.getFullYear() ? undefined : "numeric",
  }).format(value);
}

/** "11:05" in the viewer's time zone. */
export function shortTime(date: string | null, locale = "en") {
  const value = new Date(date || "");
  if (Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value);
}

/**
 * How a payout is confirmed: deleted, automatic (Stripe accepted it), by the
 * vendor in the vendor panel, or still awaiting the vendor.
 */
export function confirmationOf(payment: any): {
  key: "deleted" | "auto" | "vendor" | "awaiting";
  dot: string;
  date: string | null;
} {
  if (payment?.deleted_at)
    return { key: "deleted", dot: "error", date: payment.deleted_at };
  if (payment?.verified_at)
    return payment.option === "stripe"
      ? { key: "auto", dot: "success", date: payment.verified_at }
      : { key: "vendor", dot: "success", date: payment.verified_at };
  return { key: "awaiting", dot: "warning", date: payment?.created_at || null };
}
