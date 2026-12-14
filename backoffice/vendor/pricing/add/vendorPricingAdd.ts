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

/*
 * Marketplace › Pricing editor: the price rules and copy its parts share.
 */

/** Price decimals, like ShopVendorPricingController::PRICE_ROUND_DIGITS. */
export const PRICE_FACTOR = 100;

/** A title the API accepts: 1 to 255 characters after trimming. */
export function validTitle(value: unknown) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= 255
  );
}

/** A commission the API accepts: a finite number from 0 to 1000. */
export function validCommission(value: unknown) {
  return (
    (typeof value === "number" ||
      (typeof value === "string" && value.trim() !== "")) &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= 1000
  );
}

/** A vendor price on a commission, rounded like the backend reprice; null when either is invalid. */
export function pricedAt(commission: unknown, base: unknown = 100) {
  const rate = Number(commission);
  const price = Number(base);
  if (
    base === "" ||
    base === null ||
    !Number.isFinite(rate) ||
    !Number.isFinite(price) ||
    price < 0
  )
    return null;
  return Math.round(price * (1 + rate / 100) * PRICE_FACTOR) / PRICE_FACTOR;
}

/** `marketplace_pricings_list` copy for every part of the editor. */
export const PricingCopy = {
  methods: {
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_pricings_list.${key}`, values);
    },
    percent(value: unknown) {
      return this.t("percent", {
        value: this.$n(Number(value) || 0, { maximumFractionDigits: 2 }),
      });
    },
    /** "412 offers", "1 quantity tier", ... */
    countText(kind: string, count: number) {
      return this.$t(
        `marketplace_pricings_list.list.${kind}`,
        { count: this.$n(count) },
        count,
      );
    },
  },
};
