<template>
  <dl class="b-order-cart-item-receipt">
    <div v-for="row in rows" :key="row.key" :class="{ 'b-order-cart-item-receipt__total': row.key === 'total' }">
      <dt>
        {{ row.label }}
        <small v-if="row.note"><bdi>{{ row.note }}</bdi></small>
      </dt>
      <dd>
        <bdi v-if="row.text !== undefined">{{ row.text }}</bdi>
        <bdi v-else dir="ltr">{{ row.sign }}<u-price :amount="Math.abs(row.amount)" :currency="item.currency" /></bdi>
      </dd>
    </div>
  </dl>
</template>

<script lang="ts">
import type { PropType } from "vue";
import { itemOffers, listText, plainDiscount, type CustomSize, type PricingForm } from "./basket-item";

type Row = { key: string; label: string; note?: string; text?: string; amount: number; sign?: string };

/** How one line total was made, step by step. A vendor sees only their own price. */
export default {
  name: "BOrderCartItemReceipt",
  props: {
    item: { type: Object, required: true },
    product: Object,
    basket: { type: Object, required: true },
    vendor: Boolean,
    form: Object as PropType<PricingForm | null>,
    size: Object as PropType<CustomSize | null>,
    /** "2 nights" for a price that covers a whole booking. */
    length: String,
  },
  computed: {
    rows(): Row[] {
      const { item, form, size, length } = this;
      const locale: string = this.getCurrentLanguage().full_locale;
      const t = (key: string, values = {}) => this.$t("process_center.modern.basket_" + key, values);
      const rows: Row[] = [];
      const add = (key: string, label: string, amount: number, more: Partial<Row> = {}) => rows.push({ key, label, amount, ...more });
      const minus = (key: string, label: string, amount: number, note?: string) => add(key, label, amount, { sign: "−", note });
      const measured = size?.unit ? size : null;
      const value = this.$n(Number(item.count), { maximumFractionDigits: 4 });
      const quantity = measured ? t("in_" + measured.mode, { value }) : [value, this.product?.unit].filter(Boolean).join(" ");
      const count = () => rows.push({ key: "quantity", label: measured ? t("billed_" + measured.mode) : this.$t("global.commons.quantity"), amount: 0, text: quantity });

      if (this.vendor) {
        const ordered = Number(item.count);
        if (item.vendor_price != null && ordered) add("unit", t("vendor_unit_price"), item.vendor_price / ordered);
        count();
        if (item.vendor_price != null) add("total", t("vendor_line_total"), Number(item.vendor_price));
        return rows;
      }

      const price = Number(item.price);
      // A pricing form starts from the price that already has the product discount.
      const discounted = form?.base ?? (plainDiscount(item) ? price : null);
      if (item.dis > 0 && discounted !== null) {
        add("regular", t("regular_price"), discounted + Number(item.dis));
        minus("discount", t("product_discount"), Number(item.dis));
      } else if (form && form.base !== null && form.base !== price) {
        add("base", t("base_price"), form.base);
      }
      if (form && form.base !== null && form.base !== price) {
        const choices = price - form.base;
        add("choices", t("form_choices"), choices, { sign: choices < 0 ? "−" : "+" });
      }

      const period = item.subscription_price?.period;
      if (item.extra_pricing_id) {
        const from = Number(item.extra_pricing?.min);
        add("unit", t("volume_price"), price, { note: from > 0 ? t("volume_from", { count: this.$n(from) }) : undefined });
      } else if (measured) add("unit", t("price_" + measured.mode), price);
      else if (length) add("unit", t("price_for", { length }), price);
      else if (this.$te("process_center.modern.basket_price_per." + period)) add("unit", t("price_per." + period), price);
      else add("unit", t("unit_price"), price);
      count();

      const offer = Number(item.offer_amount) || 0;
      if (offer) minus("offer", t("offer"), offer, listText(itemOffers(item, this.basket), locale));
      add("total", t("line_total"), item.count * price - offer);

      if (item.cross_dis > 0) minus("cross", t("bought_together"), Number(item.cross_dis), t("order_discount"));
      const tax = item.tax ?? {};
      if (Number.isFinite(parseFloat(tax.amount))) {
        const rate = Number(tax.tax_rate);
        add("tax", this.$t("global.commons.tax"), Number(tax.amount), {
          sign: tax.amount < 0 ? "−" : undefined,
          note: listText([
            rate > 0 && new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 3 }).format(rate),
            tax.region || tax.country,
            t(tax.included ? "tax_included" : "tax_added"),
          ], locale),
        });
      }
      if (tax.shipping > 0) add("shipping_tax", t("shipping_tax"), Number(tax.shipping));
      return rows;
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-receipt {
  margin: 0;
  font-size: 13px;
  line-height: 19px;

  > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    padding-block: 4px;
  }
  dt {
    min-width: 0;
    color: var(--sd-modern-muted);
    font-weight: 400;
  }
  small {
    display: block;
    font-size: 12px;
    line-height: 17px;
  }
  dd {
    flex: none;
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  &__total {
    margin-block-start: 5px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  > .b-order-cart-item-receipt__total {
    padding-block: 9px 8px;
  }
  &__total dt {
    color: inherit;
    font-weight: 600;
  }
  &__total dd {
    font-size: 15px;
    font-weight: 600;
  }
}
</style>
