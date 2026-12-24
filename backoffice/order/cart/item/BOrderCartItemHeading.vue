<template>
  <div class="b-order-cart-item-heading" :class="{ 'b-order-cart-item-heading--open': open, 'b-order-cart-item-heading--excluded': excluded }">
    <button
      type="button"
      class="b-order-cart-item-heading__chevron"
      :aria-expanded="open"
      :aria-label="$t('process_center.modern.basket_details') + ': ' + title"
      @click.stop="$emit('toggle')"
    >
      <b-order-processing-icon name="chevron" :size="19" />
    </button>

    <component
      :is="hyper ? 'button' : 'span'"
      class="b-order-cart-item-heading__picture"
      :type="hyper ? 'button' : undefined"
      :aria-label="hyper ? $t('process_center.modern.hyper_product_image') + ': ' + title : undefined"
      @click="hyper && $emit('picture')"
    >
      <img v-if="picture" :src="picture" alt="" width="44" height="44" loading="lazy" />
      <b-order-processing-icon v-else name="package" :size="22" />
    </component>

    <button type="button" class="b-order-cart-item-heading__title" :aria-expanded="open" @click.stop="$emit('toggle')">{{ title }}</button>

    <div class="b-order-cart-item-heading__line">
      <b-order-cart-item-code v-for="code in codes" :key="code.label" :label="code.label" :value="code.value" />
      <span v-if="options.length || signals.length" class="b-order-cart-item-heading__signals">
        <span v-if="options.length" class="b-order-cart-item-heading__variant">
          <i v-if="color" class="no-inv" :style="color" aria-hidden="true" />
          <b-order-processing-icon v-else name="tag" :size="14" />
          <span>{{ options_text }}</span>
          <template v-for="{ key, raw, value } in options" :key="key"><u-variant-asset-image v-if="!value" :value="raw" :size="18" /></template>
        </span>
        <span v-for="signal in signals" :key="signal.text">
          <b-order-processing-icon v-if="signal.icon" :name="signal.icon" :size="14" />
          <span v-else class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + signal.tone" aria-hidden="true" />
          <span :class="{ 'b-order-cart-item-heading__state': signal.tone }">{{ signal.text }}</span>
        </span>
      </span>
    </div>
  </div>
</template>

<script lang="ts">
import type { PropType } from "vue";
import UVariantAssetImage from "../../../../ui/variant/asset/image/UVariantAssetImage.vue";
import { momentDate, serviceFormat } from "../../dashboard/service/service-order";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { customerForm, customSize, deliveryCodes, itemOffers, itemSchedule, listText, scheduleLength, sizeText, swatch, unitName } from "./basket-item";
import BOrderCartItemCode from "./BOrderCartItemCode.vue";

export type ItemOption = { key: string; label: string; value: string; raw: string };
type Signal = { icon?: string; tone?: "success" | "warning" | "error"; text: string };

/** What an item is, its copyable codes, and what is special about it. */
export default {
  name: "BOrderCartItemHeading",
  components: { BOrderCartItemCode, BOrderProcessingIcon, UVariantAssetImage },
  emits: ["toggle", "picture"],
  props: {
    item: { type: Object, required: true },
    product: Object,
    basket: { type: Object, required: true },
    sku: String,
    mpn: String,
    options: { type: Array as PropType<ItemOption[]>, required: true },
    /** Number of saved answers of the pricing form. */
    valuation: { type: Number, default: 0 },
    /** Customer prices stay out of the vendor panel. */
    pricing: Boolean,
    open: Boolean,
    excluded: Boolean,
    /** A Hyper order opens the picture, to compare it with the goods on the shelf. */
    hyper: Boolean,
  },
  computed: {
    title(): string {
      return this.product?.title || this.$t("global.commons.product");
    },
    picture(): string | null {
      if (this.product?.icon) return this.getShopImagePath(this.product.icon, this.IMAGE_SIZE_SMALL);
      return this.hyper ? this.getProductImage(this.item.product_id) : null;
    },
    codes(): { label: string; value: string }[] {
      const codes = [
        { label: this.$t("global.commons.sku"), value: this.sku },
        { label: this.$t("global.commons.mpn"), value: this.mpn },
      ].filter((code) => code.value);
      const id = this.product?.id ?? this.item.product_id;
      // There is always something to copy.
      return codes.length || !id ? codes : [{ label: this.$t("process_center.modern.basket_id"), value: "P-" + id }];
    },
    locale(): string {
      return this.getCurrentLanguage().full_locale;
    },
    color() {
      const option = this.options.find(({ key }) => key === "color");
      return option ? swatch(option.raw) : null;
    },
    options_text(): string {
      return listText(this.options.map(({ value }) => value), this.locale);
    },
    signals(): Signal[] {
      const { item, product, basket, locale } = this;
      const t = (key: string, values = {}, plural = 1) => this.$t("process_center.modern.basket_" + key, values, plural);
      const counted = (key: string, count: number) => t(key, { count: this.$n(count) }, count);
      const signals: Signal[] = [];
      const add = (icon: string, text: string) => signals.push({ icon, text });

      // ━━━━━━━━━━━━━━━━ When and where ━━━━━━━━━━━━━━━━
      const entry = itemSchedule(item, basket);
      if (entry?.from) add(this.scheduleIcon(entry), this.scheduleText(entry));
      if (entry?.state === "pending") signals.push({ tone: "warning", text: t("awaiting_approval") });
      if (item.preferences?.location?.title) add("pin", item.preferences.location.title);

      // ━━━━━━━━━━━━━━━━ What was bought ━━━━━━━━━━━━━━━━
      const days = Number(item.service_item?.subscription ?? product?.outputs?.subscription ?? product?.outputs?.days);
      if (product?.outputs?.type === "SUBSCRIPTION" && days > 0) add("clock", counted("days_from_start", days));
      const units = Number(item.service_item?.charge ?? product?.outputs?.charge);
      if (product?.outputs?.type === "CHARGE" && units > 0) add("units", this.$t("order_service.details.units", { count: this.$n(units) }, units));
      const plan = item.subscription_price;
      if (plan) add("repeat", listText([plan.title || this.$t("process_center.modern.subscription_unnamed_plan"), this.pricing && this.planPrice(plan)], locale));

      // ━━━━━━━━━━━━━━━━ What the customer asked for ━━━━━━━━━━━━━━━━
      if (this.valuation) add("sliders", counted("priced_by_form", this.valuation));
      const size = customSize(item, product);
      if (size) add("ruler", sizeText(size.sides, size.unit && unitName(size.unit, locale)));
      const form = customerForm(item, product);
      const answered = form.filter((row) => row.value !== null && !row.files.length).length;
      if (answered) add("note", counted("form_answers", answered));
      const files = form.reduce((total, row) => total + row.files.length, 0);
      if (files) add("file", counted("files", files));
      if (this.pricing) for (const offer of itemOffers(item, basket)) add("tag", offer);

      // ━━━━━━━━━━━━━━━━ What needs a look ━━━━━━━━━━━━━━━━
      const codes = deliveryCodes(item, product, basket);
      if (codes?.rows.length) {
        const ready = codes.rows.filter((row) => row.status).length;
        const total = codes.rows.length;
        signals.push({ tone: ready < total ? "warning" : "success", text: t("codes_ready", { ready: this.$n(ready), total: this.$n(total) }, total) });
      }
      const request = item.return_request;
      if (request)
        signals.push({
          tone: ({ Accepted: "success", Rejected: "error" } as const)[request.state] ?? "warning",
          text: listText([t("return_" + String(request.state).toLowerCase()), this.$t("process_center.modern.basket_of", { count: this.$n(request.count), total: this.$n(Number(item.count)) })], locale),
        });
      return signals;
    },
  },
  methods: {
    planPrice(plan): string {
      const key = "process_center.modern.basket_plan_price." + plan.period;
      if (plan.price == null || !this.$te(key)) return "";
      return this.$t(key, { price: serviceFormat(this.locale).money(plan.price, plan.currency) });
    },
    scheduleIcon({ weekly, item }) {
      if (weekly.length) return "repeat";
      return { BOOKING: "moon", RENTAL: "clock" }[item.product?.outputs?.type] ?? "calendar";
    },
    scheduleText(entry): string {
      const { from, to, weekly, zone } = entry;
      const format = serviceFormat(this.locale);
      if (weekly.length) {
        const days = this.$t("process_center.modern.basket_every", { days: format.weekdays(weekly.map((row) => row.weekday)) });
        const [only] = weekly;
        return listText([days, weekly.length === 1 && only.hours.map((hour: number) => format.time({ day: 0, hour })).join(" / ")], this.locale);
      }
      const length = scheduleLength(entry, (key, count) => this.$t(key, { count: this.$n(count) }, count));
      if (to && to.day !== from.day) return listText([format.span(from.day, to.day), length], this.locale);
      if (to && to.hour !== null && from.hour !== null) return listText([format.date(from), format.hours(from, to)], this.locale);
      if (from.hour === null) return format.date(from);
      return `${format.moment(from)} \u2068${zone.split("/").pop().replaceAll("_", " ")}\u2069`;
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-heading {
  display: grid;
  grid-template-columns: 32px 44px minmax(0, 1fr);
  align-content: center;
  align-items: start;
  column-gap: 14px;
  min-width: 0;
  min-height: 44px;
  text-align: start;

  button {
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }
  &__chevron {
    grid-row: 1 / 3;
    align-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 44px;
    border-radius: 9px;
  }
  > .b-order-cart-item-heading__chevron {
    color: var(--sd-modern-muted);
  }
  &__chevron > svg {
    transition: transform 0.16s;
  }
  &--open &__chevron > svg {
    transform: rotate(180deg);
  }
  &__picture {
    grid-row: 1 / 3;
    align-self: center;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 9px;
    box-shadow: inset 0 0 0 1px var(--sd-modern-border);
    color: var(--sd-modern-muted);
    overflow: hidden;
  }
  &__picture > img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  &--excluded &__picture {
    opacity: 0.55;
  }
  &__title {
    grid-column: 3;
    align-self: end;
    justify-self: start;
    max-width: 100%;
  }
  > .b-order-cart-item-heading__title {
    font-size: 13.5px;
    font-weight: 500;
    line-height: 20px;
    text-align: start;
    overflow-wrap: anywhere;
  }
  > .b-order-cart-item-heading__title:hover {
    color: rgb(var(--v-theme-primary));
  }
  &__line {
    grid-column: 3;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1px 7px;
    min-width: 0;
    margin-block-start: 1px;
  }
  &__signals {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1px 14px;
    min-width: 0;
  }
  &__signals > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
    overflow-wrap: anywhere;
  }
  &__signals > span > :is(svg, i, .sd-modern-status__dot) {
    flex: none;
  }
  &__signals > .b-order-cart-item-heading__variant,
  &__state {
    color: rgb(var(--v-theme-on-surface));
  }
  &__variant > i {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.16);
  }
  @media (max-width: 700px) {
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    column-gap: 12px;

    &__chevron {
      grid-column: 3;
      align-self: start;
      width: 44px;
    }
    &__picture {
      grid-column: 1;
      align-self: start;
    }
    &__title,
    &__line {
      grid-column: 2;
    }
    > .b-order-cart-item-heading__title {
      align-self: start;
      min-height: 24px;
      font-size: 14px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    &__chevron > svg {
      transition: none;
    }
  }
}
</style>
