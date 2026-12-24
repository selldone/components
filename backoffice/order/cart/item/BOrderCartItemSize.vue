<template>
  <b-order-cart-item-block icon="ruler" :title="$t('process_center.modern.basket_custom_size')">
    <div class="b-order-cart-item-size">
      <svg
        role="img"
        :aria-label="text"
        :width="drawing.width"
        :height="drawing.height"
        :viewBox="`0 0 ${drawing.width} ${drawing.height}`"
      >
        <path v-if="drawing.depth" class="b-order-cart-item-size__side" :d="drawing.side" />
        <path class="b-order-cart-item-size__front" :d="`M${LEFT} ${drawing.top}h${drawing.w}v${drawing.h}h${-drawing.w}z`" />
        <path class="b-order-cart-item-size__line" :d="drawing.lines" />
        <text :x="LEFT + drawing.w / 2" :y="drawing.top + drawing.h + 23" text-anchor="middle">{{ $n(size.sides[0]) }}</text>
        <text :transform="`translate(${LEFT - 15} ${drawing.top + drawing.h / 2}) rotate(-90)`" text-anchor="middle">{{ $n(vertical) }}</text>
        <text v-if="drawing.depth" :x="LEFT + drawing.w + drawing.depth / 2 + 9" :y="drawing.top + drawing.h - drawing.depth / 2 + 12">{{ $n(size.sides[1]) }}</text>
      </svg>
      <b-order-cart-item-facts :rows="facts" />
    </div>
  </b-order-cart-item-block>
</template>

<script lang="ts">
import type { PropType } from "vue";
import { sizeText, unitName, type CustomSize } from "./basket-item";
import BOrderCartItemBlock from "./BOrderCartItemBlock.vue";
import BOrderCartItemFacts, { type Fact } from "./BOrderCartItemFacts.vue";

/** Room for the height label. */
const LEFT = 34;

/** The size a customer entered, drawn to scale. */
export default {
  name: "BOrderCartItemSize",
  components: { BOrderCartItemBlock, BOrderCartItemFacts },
  props: {
    size: { type: Object as PropType<CustomSize>, required: true },
    /** The billed m² or m³. */
    billed: { type: Number, required: true },
    /** Price of one m² or m³; leave out where the customer's price is not shown. */
    price: Number,
    currency: String,
  },
  data: () => ({ LEFT }),
  computed: {
    /** An area has a width and a length; a volume stands on its width and length. */
    vertical(): number {
      return this.size.sides.at(-1)!;
    },
    text(): string {
      return sizeText(this.size.sides, this.size.unit && unitName(this.size.unit, this.getCurrentLanguage().full_locale));
    },
    drawing() {
      const box = 132;
      const [width, length] = this.size.sides;
      const solid = this.size.mode === "volume";
      const scale = (solid ? box * 0.72 : box) / Math.max(width, this.vertical);
      // A very narrow size stays visible.
      const w = Math.max(6, Math.round(width * scale));
      const h = Math.max(6, Math.round(this.vertical * scale));
      const depth = solid ? Math.max(4, Math.round(Math.min(length * scale * 0.5, box * 0.32))) : 0;
      const top = 8 + depth;
      const bottom = top + h;
      return {
        w, h, depth, top,
        width: LEFT + w + depth + (solid ? 44 : 14),
        height: bottom + 28,
        side: `M${LEFT} ${top}l${depth} ${-depth}h${w}v${h}l${-depth} ${depth}M${LEFT + w} ${top}l${depth} ${-depth}`,
        lines: `M${LEFT} ${bottom + 8}h${w}M${LEFT} ${bottom + 5}v6M${LEFT + w} ${bottom + 5}v6M${LEFT - 8} ${top}v${h}M${LEFT - 11} ${top}h6M${LEFT - 11} ${bottom}h6`,
      };
    },
    facts(): Fact[] {
      const { sides, mode, unit, actual } = this.size;
      const t = (key: string, values = {}) => this.$t("process_center.modern.basket_" + key, values);
      const locale = this.getCurrentLanguage().full_locale;
      const amount = (value: number) => t("in_" + mode, { value: this.$n(value, { maximumFractionDigits: 4 }) });
      const side = (value: number) => [this.$n(value), unit && unitName(unit, locale)].filter(Boolean).join(" ");
      const facts: Fact[] =
        mode === "area"
          ? [
              { label: this.$t("global.commons.width"), value: side(sides[0]) },
              { label: this.$t("global.commons.length"), value: side(sides[1]) },
            ]
          : [{ label: this.$t("global.commons.size"), value: this.text }];
      if (actual === null) return facts;
      // The product has a smallest size that is billed.
      const minimum = this.billed - actual > 0.0001;
      if (minimum || mode === "volume") facts.push({ label: t("actual_" + mode), value: amount(actual) });
      facts.push({ label: t("billed_" + mode), value: minimum ? t("the_minimum", { value: amount(this.billed) }) : amount(this.billed) });
      if (this.price !== undefined) facts.push({ label: t("price_" + mode), amount: this.price, currency: this.currency });
      return facts;
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-size {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 28px;

  > svg {
    flex: none;
    max-width: 100%;
    direction: ltr;
  }
  > .b-order-cart-item-facts {
    flex: 1 1 200px;
  }
  &__front,
  &__side {
    fill: rgba(var(--v-theme-primary), 0.11);
    stroke: rgb(var(--v-theme-primary));
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  &__side {
    fill: rgba(var(--v-theme-primary), 0.05);
  }
  &__line {
    fill: none;
    stroke: rgba(var(--v-theme-on-surface), 0.46);
  }
  text {
    fill: rgb(var(--v-theme-on-surface));
    font-size: 11.5px;
    font-weight: 500;
  }
}
</style>
