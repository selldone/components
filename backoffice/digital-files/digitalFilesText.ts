/*
 * Sizes, amounts and dates of the digital files screens: Settings › Digital files and the storage card of a product.
 * Days are UTC days, as in the bills.
 */

export const MB = 1024 ** 2;
export const GB = 1024 ** 3;

/** A transaction number in the digits of the language, without separators. */
export const numberText = (value: string | number, locale: string) => local(String(value), locale);

/** Persian text keeps "$12.50" and "6.40 GB" in left-to-right order. */
function local(text: string, locale: string): string {
  if (locale !== "fa") return text;
  return `\u2066${text.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)])}\u2069`;
}
const intl = (locale: string) => (locale === "fa" ? "en" : locale);

export function moneyText(amount: number, locale: string, currency = "USD"): string {
  const value = Number(amount) || 0;
  let text: string;
  try {
    text = new Intl.NumberFormat(intl(locale), { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(Math.abs(value));
  } catch {
    text = `${new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 2 }).format(Math.abs(value))} ${currency}`;
  }
  return local((value < 0 ? "−" : "") + text, locale);
}

export function countText(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(Number(value) || 0);
}

/** 180 MB, 6.40 GB. `digits` null drops trailing zeros: 2.5 GB, 10 GB. `inGb` keeps a list in one unit: 0.94 GB. */
export function sizeText(bytes: number, locale: string, digits: number | null = 2, inGb = false): string {
  const value = Math.max(0, Number(bytes) || 0);
  const small = inGb ? value > 0 && value < 0.1 * GB : Math.round(value / MB) < 1024;
  const amount = small ? value / MB : value / GB;
  const places = small ? (amount > 0 && amount < 10 && amount % 1 ? 1 : 0) : digits;
  const text = new Intl.NumberFormat(intl(locale), {
    minimumFractionDigits: places === null || small ? 0 : places,
    maximumFractionDigits: places ?? 2,
  }).format(small && amount > 0 ? Math.max(amount, 0.1) : amount);
  return local(`${text} ${small ? "MB" : "GB"}`, locale);
}

const DATE_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  short: { day: "numeric", month: "short" }, // 27 Nov
  medium: { day: "numeric", month: "short", year: "numeric" }, // 27 Nov 2026
  day: { day: "numeric", month: "long" }, // 27 November
  full: { day: "numeric", month: "long", year: "numeric" }, // 27 November 2026
  weekday: { weekday: "short", day: "numeric", month: "short", year: "numeric" }, // Fri, 27 Nov 2026
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" }, // Friday, 27 November 2026
};

export function dateText(value: string | null, locale: string, style = "medium"): string {
  if (!value) return "";
  const date = new Date(value);
  const options = { ...DATE_STYLES[style], timeZone: "UTC" };
  if (locale !== "en" && locale !== "fa") return new Intl.DateTimeFormat(locale, options).format(date);

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat(locale, options).formatToParts(date).map(({ type, value: text }) => [type, text]),
  );
  const weekday = parts.weekday && parts.weekday + (locale === "fa" ? "،" : ",");
  return [weekday, parts.day, parts.month, parts.year].filter(Boolean).join(" ");
}

/** Mixin: the same formats in every template of the page. */
export const digitalFilesFormat = {
  computed: {
    formatLocale() {
      return String(this.$i18n?.locale || "en").split("-")[0];
    },
    /** Between two facts on one line. Beside Persian digits a middle dot reads as a zero (۰). */
    dot() {
      return this.formatLocale === "fa" ? "، " : " · ";
    },
  },
  methods: {
    money(amount: number, currency = "USD") {
      return moneyText(amount, this.formatLocale, currency);
    },
    size(bytes: number, digits: number | null = 2, inGb = false) {
      return sizeText(bytes, this.formatLocale, digits, inGb);
    },
    /** Downloads are counted in GB: 84.2 GB, 0.3 GB. */
    downloadSize(bytes: number) {
      return sizeText(bytes, this.formatLocale, 1, true);
    },
    count(value: number) {
      return countText(value, this.formatLocale);
    },
    date(value: string | null, style = "medium") {
      return dateText(value, this.formatLocale, style);
    },
    dates(start: string, end: string) {
      const year = (value: string) => this.date(value).split(" ").pop();
      return this.$t("shop_digital_files.range", {
        from: this.date(start, year(start) === year(end) ? "short" : "medium"),
        to: this.date(end),
      });
    },
  },
};
