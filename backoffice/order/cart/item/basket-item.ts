// What one recorded basket item says about itself, for its list row and its opened details in order processing.
import { ColorHelper } from "@selldone/core-js/helper/color/ColorHelper";
import { parseServerTime } from "../../../../storefront/product/service/service-rental";
import { serviceLength, serviceSchedule, type ScheduleEntry } from "../../dashboard/service/service-order";

type Item = Record<string, any>;
type Product = Record<string, any> | null | undefined;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Pricing form ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type FormEffect = { operation: "add" | "multiply"; value: number };
export type PricingForm = {
  /** The form was edited or removed after the order, so it can no longer explain the price. */
  changed: boolean;
  /** What each answer did to the unit price, by field name. */
  effects: Record<string, FormEffect>;
  /** The unit price before the form, when it can be worked out. */
  base: number | null;
};

/** Repeats `Valuation::CalculatePrice`: choices first, then numbers, then switches. The order stores the answers only. */
export function pricingForm(item: Item, product: Product, ordered_at: string | null | undefined): PricingForm {
  const answers = item.preferences?.valuation ?? {};
  const rows = Object.values<Item>(product?.valuation?.structure ?? {}).filter((row) => row?.pricing);
  const effects: Record<string, FormEffect> = {};
  const edited = parseServerTime(product?.valuation?.updated_at);
  const ordered = parseServerTime(ordered_at);
  if (!edited || !ordered || edited > ordered) return { changed: true, effects, base: null };

  let factor = 1;
  let added = 0;
  for (const type of ["select", "number", "switch"]) {
    for (const row of rows.filter((entry) => entry.type === type)) {
      const answer = answers[row.name];
      const filled = !!answer && answer !== "0";
      if (answer == null || (!filled && type !== "switch")) continue;
      const value = Number(type === "number" ? row.factor * answer : row.lookup?.[type === "switch" ? String(filled) : answer]);
      if (!value || (type !== "number" && row.sum == null)) continue;
      if (type === "number" || row.sum) {
        added += value;
        effects[row.name] = { operation: "add", value };
      } else {
        factor *= value;
        added *= value;
        if (value !== 1) effects[row.name] = { operation: "multiply", value };
      }
    }
  }
  const base = (Number(item.price) - added) / factor;
  // A service also multiplies by its length, and a price below zero was not made by this form.
  return { changed: false, effects, base: product?.outputs?.type || !(base >= 0) ? null : base };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Custom size ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const PER_METER: Record<string, number> = { mm: 1000, cm: 100, m: 1 };
export type CustomSize = {
  /** Width and length, then height when sold by volume. */
  sides: number[];
  mode: "area" | "volume";
  /** Null on orders from before the product had a measuring unit. */
  unit: string | null;
  /** m² or m³ of the entered size; the billed quantity can be higher because of a minimum. */
  actual: number | null;
};

export function customSize(item: Item, product: Product): CustomSize | null {
  const mode = product?.price_input;
  if (mode !== "area" && mode !== "volume") return null;
  const sides = (mode === "area" ? [1, 2] : [1, 2, 3]).map((side) => Number(item.preferences?.["dim_" + side]));
  if (!sides.every((side) => side > 0)) return null;
  const unit = PER_METER[item.preferences.dim_unit] ? item.preferences.dim_unit : null;
  const actual = unit && sides.reduce((size, side) => size * (side / PER_METER[unit]), 1);
  return { sides, mode, unit, actual: actual && Math.round(actual * 1e4) / 1e4 };
}

const INTL_UNITS: Record<string, string> = {
  mm: "millimeter", cm: "centimeter", m: "meter", in: "inch", ft: "foot", g: "gram", kg: "kilogram", lb: "pound", oz: "ounce",
};

/** The short name of a shop unit in the reader's language; an unknown unit stays as the merchant wrote it. */
export function unitName(unit: string, locale: string): string {
  if (!INTL_UNITS[unit]) return unit;
  return new Intl.NumberFormat(locale, { style: "unit", unit: INTL_UNITS[unit], unitDisplay: "short" })
    .formatToParts(2).find((part) => part.type === "unit")?.value ?? unit;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Customer form ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type CustomerAnswer = { name: string; title: string; type: string | null; value: any; files: Item[] };

/** Every question of the product's form with its saved answer and files; empty when the customer left nothing. */
export function customerForm(item: Item, product: Product): CustomerAnswer[] {
  const message: Item = item.message && typeof item.message === "object" ? item.message : {};
  const files: Item[] = item.files ?? [];
  const answered = (value: any) => (Array.isArray(value) ? value.length > 0 : value != null && String(value).trim() !== "");
  if (!files.length && !Object.values(message).some(answered)) return [];

  // Notes are texts for the customer, not questions.
  const questions = Object.values<Item>(product?.inputs ?? {}).filter((input) => input?.name && input.type !== "note");
  const known = new Set(questions.map((input) => input.name));
  // Answers to questions that were removed from the product since the order.
  const removed = [...new Set([...Object.keys(message).filter((name) => answered(message[name])), ...files.map((file) => file.key)])]
    .filter((name) => !known.has(name));
  return [...questions, ...removed.map((name) => ({ name, title: name, type: null }))].map((input) => ({
    name: input.name,
    title: input.title || input.name,
    type: input.type ?? null,
    value: answered(message[input.name]) ? message[input.name] : null,
    files: files.filter((file) => file.key === input.name),
  }));
}

export function fileSize(bytes: number, locale: string): string {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"];
  const step = bytes >= 1000 ? Math.min(units.length - 1, Math.floor(Math.log10(bytes) / 3)) : 0;
  return new Intl.NumberFormat(locale, { style: "unit", unit: units[step], unitDisplay: "short", maximumFractionDigits: 1 }).format(bytes / 1000 ** step);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Delivery codes ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type DeliveryCode = { key: string; status: string | null; values: string[] };

/** One row for each ordered unit of a virtual product; a row without a status has no code yet. */
export function deliveryCodes(item: Item, product: Product, basket: Item): { fields: { name: string; title: string }[]; rows: DeliveryCode[] } | null {
  const fields = Object.values<Item>(product?.outputs ?? {})
    .filter((output) => output?.name)
    .map(({ name, title }) => ({ name, title: title || name }));
  if (!Array.isArray(item.virtual_items) || !fields.length) return null;
  // Codes are due once the order is placed.
  if (!item.virtual_items.length && !["Payed", "COD"].includes(basket.status)) return null;
  const rows = item.virtual_items.map((entry: Item) => {
    const values = fields.map(({ name }) => String(entry.data?.[name] ?? "").trim());
    return { key: "VIT-" + entry.id, status: values.some(Boolean) ? entry.status : null, values };
  });
  const active = rows.filter((row) => row.status !== "Canceled").length;
  for (let index = active; index < Number(item.count); index++) rows.push({ key: "missing-" + index, status: null, values: fields.map(() => "") });
  return { fields, rows };
}

/** Codes the customer should receive for these items; an item the vendor cannot provide needs none. */
export function codeCount(items: Item[], basket: Item): { ready: number; total: number; missing: number } {
  const confirmed = !!basket.delivery_state && basket.delivery_state !== "CheckQueue";
  const rows = items
    .filter((item) => item.check || !confirmed)
    .flatMap((item) => deliveryCodes(item, item.product, basket)?.rows ?? [])
    .filter((row) => row.status !== "Canceled");
  const ready = rows.filter((row) => row.status).length;
  return { ready, total: rows.length, missing: rows.length - ready };
}

/** Codes are gift money or keys: only the last four characters of a long one stay readable. */
export const maskCode = (value: string) => (value.length > 7 ? "•••• " + value.slice(-4) : "••••");

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Service time ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** The time of a service, as the Service schedule card shows it; null when there is nothing to show. */
export function itemSchedule(item: Item, basket: Item): ScheduleEntry | null {
  const entry = serviceSchedule({ items: [item], status: basket.status })[0];
  return entry && (entry.from || entry.item.service_reservation || item.preferences?.location?.title) ? entry : null;
}

/** "2 nights"; the caller translates the count. */
export function scheduleLength(entry: ScheduleEntry | null, translate: (key: string, count: number) => string): string {
  const length = entry && !entry.weekly.length ? serviceLength(entry) : null;
  return length ? translate(length.unit === "hours" ? "global.service.rental.hours" : "global.service.cart." + length.unit, length.count) : "";
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Discounts ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** `dis` is taken off before a pricing form or the length of a booking, so it only adds up on a plain unit price. */
export const plainDiscount = (item: Item) =>
  item.dis > 0 && !Object.keys(item.preferences?.valuation ?? {}).length && !item.preferences?.dates ? Number(item.dis) : 0;

/** What the line total already has off; null when nothing is off. */
export const lineSaving = (item: Item): number | null =>
  (Number(item.offer_amount) || 0) + plainDiscount(item) * item.count || null;

/** The offers that gave this row its discount. */
export const itemOffers = (item: Item, basket: Item): string[] =>
  !(item.offer_amount > 0) ? [] : [...new Set<string>((basket.offer_orders ?? [])
    .filter((entry: Item) => entry.product_id === item.product_id && (entry.variant_id ?? null) === (item.variant_id ?? null))
    .map((entry: Item) => entry.offer?.title)
    .filter(Boolean))];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Text ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** "6%, New York, added" with the reader's own comma. */
export const listText = (parts: (string | null | undefined | false)[], locale: string) =>
  new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(parts.filter((part): part is string => !!part));

/** Sizes keep their order in right-to-left languages. */
export const sizeText = (sides: number[], unit: string | null) => `\u2066${sides.join(" × ")}\u2069${unit ? " " + unit : ""}`;

/** The color dot of a variant; a color of several parts is split evenly. Null for a name without a color code. */
export function swatch(color: string): { background: string } | null {
  const colors = ColorHelper.ExtractColors(color) ?? [];
  if (colors.length < 2) return colors.length ? { background: colors[0] } : null;
  const stops = colors.map((value, index) => `${value} ${(index / colors.length) * 100}% ${((index + 1) / colors.length) * 100}%`);
  return { background: `linear-gradient(90deg, ${stops.join(", ")})` };
}
