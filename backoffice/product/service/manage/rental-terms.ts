/** `product.outputs.rental`, as the server normalizes it (`ServiceConfiguration::rentalTerms`). */
export type RentalLocation = { id: string; title: string; address?: string };
export type RentalTerms = {
  unit?: "day" | "hour";
  min?: number;
  max?: number;
  hours?: [number, number];
  deposit?: number;
  locations?: RentalLocation[];
};

/** Mirrors the server limits: whole days up to ten years, or hours up to 31 days. */
export const RENTAL_MAX_DAYS = 3660;
export const RENTAL_MAX_HOURS = 744;
export const RENTAL_MAX_LOCATIONS = 50;

const whole = (value: unknown, max: number) => value == null || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max);

/** The translation key of the first problem, or '' when the terms can be saved. */
export function rentalTermsError(terms: RentalTerms | null | undefined): string {
  if (!terms) return "";
  const hourly = terms.unit === "hour";
  const longest = hourly ? RENTAL_MAX_HOURS : RENTAL_MAX_DAYS;
  if (!whole(terms.min, longest) || !whole(terms.max, longest) || (terms.min != null && terms.max != null && terms.max < terms.min))
    return "rental.invalid_length";
  if (hourly && terms.hours && !(terms.hours[0] >= 0 && terms.hours[1] <= 24 && terms.hours[0] < terms.hours[1]))
    return "rental.invalid_hours";
  if (terms.deposit != null && !(Number.isFinite(terms.deposit) && terms.deposit >= 0)) return "rental.invalid_deposit";
  const locations = terms.locations ?? [];
  if (locations.length > RENTAL_MAX_LOCATIONS || locations.some((row) => !row.title?.trim() || row.title.trim().length > 120 || (row.address ?? "").length > 300))
    return "rental.invalid_location";
  return "";
}

/** Drop empty values so the saved document matches what the server keeps. */
export function compactRentalTerms(terms: RentalTerms): RentalTerms {
  const hourly = terms.unit === "hour";
  const locations = (terms.locations ?? []).map((row) => ({
    id: row.id,
    title: row.title.trim(),
    ...(row.address?.trim() ? { address: row.address.trim() } : {}),
  }));
  return {
    unit: hourly ? "hour" : "day",
    ...(terms.min != null ? { min: terms.min } : {}),
    ...(terms.max != null ? { max: terms.max } : {}),
    ...(hourly && terms.hours ? { hours: [terms.hours[0], terms.hours[1]] as [number, number] } : {}),
    ...(terms.deposit ? { deposit: terms.deposit } : {}),
    ...(locations.length ? { locations } : {}),
  };
}
