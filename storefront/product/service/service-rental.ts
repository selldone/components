// Rental helpers shared by the storefront form, the cart and the order page.
// They mirror `ServiceConfiguration` on the server; the server stays the authority.
import { PriceHelper } from "@selldone/core-js/helper/price/PriceHelper";

export type RentalOutputs = {
  type?: string | null;
  timezone?: string | null;
  rental?: { unit?: string; min?: number; max?: number; hours?: [number, number]; deposit?: number; locations?: { id: string; title: string; address?: string }[] } | null;
};
export type RentalPreferences = { dates?: string[]; times?: [number, number] | number[]; location?: { id: string; title: string; address?: string } | string | null };
export type LocalEnd = { end: string; to_hour: number | null };

export function isRental(outputs?: RentalOutputs | null) {
  return outputs?.type === "RENTAL";
}

export function isHourlyRental(outputs?: RentalOutputs | null) {
  return isRental(outputs) && outputs?.rental?.unit === "hour";
}

/** Opening hours of an hourly rental: [first pickup hour 0–23, last return hour 1–24]. */
export function rentalHours(outputs?: RentalOutputs | null): [number, number] {
  const hours = outputs?.rental?.hours;
  return Array.isArray(hours) && hours.length === 2 ? [Number(hours[0]), Number(hours[1])] : [0, 24];
}

function dayIndex(date: string) {
  return Math.round(Date.parse(date.slice(0, 10) + "T00:00:00Z") / 86400000);
}

/** Whole days, or clock hours for an hourly rental; null until the request is complete. */
export function rentalUnits(outputs: RentalOutputs | null | undefined, preferences: RentalPreferences | null | undefined): number | null {
  const [start, end] = preferences?.dates ?? [];
  if (!start || !end) return null;
  const days = dayIndex(end) - dayIndex(start);
  if (!Number.isFinite(days)) return null;
  if (!isHourlyRental(outputs)) return Math.max(0, days);
  const times = preferences?.times;
  if (!Array.isArray(times) || times.length !== 2) return null;
  return Math.max(0, days * 24 + Number(times[1]) - Number(times[0]));
}

/** The merchant's length limit that a complete request breaks, or null. */
export function rentalLengthProblem(outputs: RentalOutputs | null | undefined, preferences: RentalPreferences | null | undefined): "short" | "long" | null {
  const units = rentalUnits(outputs, preferences);
  if (units === null) return null;
  const terms = outputs?.rental ?? {};
  if (units < Math.max(1, terms.min ?? 1)) return "short";
  if (terms.max != null && units > terms.max) return "long";
  return null;
}

/** A server time: `Y-m-d H:i:s` in UTC, or an ISO string. */
export function parseServerTime(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value) ? value.replace(" ", "T") + "Z" : value;
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? date : null;
}

/** A moment as the calendar day, hour and minute of a time zone. */
export function zonedParts(date: Date, zone?: string | null) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone || "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: string) => parts.find((row) => row.type === type)?.value ?? "00";
  return { day: `${part("year")}-${part("month")}-${part("day")}`, hour: Number(part("hour")), minute: Number(part("minute")) };
}

/** The return as a local date, plus the return hour of an hourly rental (24 is midnight after that date). */
export function localRentalEnd(date: Date, zone: string | null | undefined, hourly: boolean): LocalEnd {
  const local = zonedParts(date, zone);
  if (!hourly) return { end: local.day, to_hour: null };
  const hour = local.hour + (local.minute > 0 ? 1 : 0);
  if (hour > 0) return { end: local.day, to_hour: hour };
  const previous = new Date(Date.parse(local.day + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
  return { end: previous, to_hour: 24 };
}

/** Units between two returns: days, or hours for an hourly rental. */
export function unitsBetween(from: LocalEnd, to: LocalEnd, hourly: boolean): number {
  const days = dayIndex(to.end) - dayIndex(from.end);
  return hourly ? days * 24 + Number(to.to_hour ?? 0) - Number(from.to_hour ?? 0) : days;
}

/** A product-currency amount in another currency at the shop's rate, or unchanged when no rate exists. */
export function serviceAmount(shop: any, amount: number, from: string, to: string | null | undefined): { amount: number; currency: string } {
  const rate = shop && to && to !== from ? PriceHelper.getBuyRateValue(shop, from as any, to as any) : null;
  return rate ? { amount: amount * rate, currency: to as string } : { amount, currency: from };
}

/** `serviceAmount` as text, for labels that cannot hold a price component. */
export function serviceMoney(shop: any, amount: number, from: string, to: string | null | undefined, locale: string): string {
  const { amount: value, currency } = serviceAmount(shop, amount, from, to);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
  } catch {
    return `${new Intl.NumberFormat(locale).format(value)} ${currency}`;
  }
}

/** A clock hour 0–24 as "09:00"; 24 is midnight at the end of the day. */
export function rentalClock(hour: number, locale: string): string {
  const digits = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return `${digits.format(hour)}:${digits.format(0)}`;
}
