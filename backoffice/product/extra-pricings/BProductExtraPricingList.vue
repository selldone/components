<template>
  <div class="b-product-extra-pricing-list">
    <div class="b-product-extra-pricing-list__toolbar">
      <div class="b-product-extra-pricing-list__base">
        <span>{{ $t('add_product.pricing.workspace.tier_base_unit_price') }}</span>
        <u-price v-if="basePrice !== null" :amount="basePrice" :currency="product.currency" />
        <span v-else>—</span>
      </div>
      <v-btn class="sd-modern-button sd-modern-button--primary" type="button" color="primary" variant="flat" :disabled="disabled || atLimit" @click="$emit('add')">
        <template #prepend><b-product-edit-info-icon name="Plus" :size="16" /></template>
        {{ $t('add_product.pricing.workspace.add_tier') }}
      </v-btn>
    </div>

    <slot />

    <table v-if="rows.length" class="b-product-extra-pricing-list__table" :aria-label="$t('add_product.pricing.workspace.tier_table_label')">
      <caption class="d-sr-only">{{ $t('add_product.pricing.workspace.tier_table_help') }}</caption>
      <thead>
        <tr>
          <th scope="col">{{ $t('add_product.pricing.workspace.minimum_quantity') }}</th>
          <th scope="col">{{ $t('add_product.pricing.workspace.tier_unit_price') }}</th>
          <th scope="col">{{ $t('add_product.pricing.discount_input') }}</th>
          <th scope="col">{{ $t('add_product.pricing.workspace.after_discount') }}</th>
          <th scope="col" class="text-end">{{ $t('global.commons.actions') }}</th>
        </tr>
      </thead>
      <tbody>
        <b-product-extra-pricing-row
          v-for="row in rows"
          :key="row.tier.id"
          :extra-pricing="row.tier"
          :comparison="row.comparison"
          :product="product"
          :shop="shop"
          :vendor="vendor"
          :vendor-product="vendorProduct"
          :disabled="disabled"
          modern
          workspace
          light
          @activity="$emit('activity', $event)"
          @select="$emit('select', $event)"
          @on-delete="$emit('onDelete', $event)"
        />
      </tbody>
    </table>
    <p v-else class="b-product-extra-pricing-list__empty">{{ $t('add_product.pricing.workspace.tier_empty_base') }}</p>
    <p class="b-product-extra-pricing-list__scope">
      <b-product-edit-info-icon name="Info" :size="15" />
      {{ $t(atLimit ? 'add_product.pricing.workspace.tier_limit' : 'add_product.pricing.workspace.tier_scope') }}
    </p>
  </div>
</template>

<script lang="ts">
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import BProductEditInfoIcon from "../edit/info/BProductEditInfoIcon.vue";
import BProductExtraPricingRow from "./row/BProductExtraPricingRow.vue";

export default {
  name: "BProductExtraPricingList",
  components: { BProductEditInfoIcon, BProductExtraPricingRow },
  mixins: [ProductMixin],
  emits: ["add", "select", "onDelete", "activity"],
  props: {
    tiers: { type: Array, default: () => [] },
    product: { type: Object, required: true },
    basePricing: Object,
    shop: { type: Object, required: true },
    vendor: Object,
    vendorProduct: Object,
    disabled: Boolean,
  },
  computed: {
    atLimit() {
      return this.tiers.length >= 10;
    },
    basePrice() {
      const price = this.basePricing?.price;
      return price != null && price !== "" && Number.isFinite(Number(price)) ? Number(price) : null;
    },
    rows() {
      const base = this.basePrice === null ? null : this.configuredPrice(this.basePricing);
      const tiers = [...this.tiers].sort((a, b) => Number(a.min) - Number(b.min));
      const amounts = tiers.map(tier => this.configuredPrice(tier));
      const largest = Math.max(0, base ?? 0, ...amounts);
      return tiers.map((tier, index) => {
        const amount = amounts[index];
        const previous = index ? amounts[index - 1] : base;
        return {
          tier,
          comparison: {
            amount,
            width: largest && amount != null ? Math.max(0, amount / largest) * 100 : 0,
            warning: previous != null && amount != null && amount > previous
              ? `add_product.pricing.workspace.tier_higher_than_${index ? 'previous' : 'base'}`
              : null,
          },
        };
      });
    },
  },
  methods: {
    configuredPrice(pricing) {
      const currency = this.product.currency;
      // The list compares configured prices. Each discount keeps its original applicability dates.
      const amount = this.priceProductByCurrency(this.shop, {
        price: pricing.price, commission: pricing.commission, discount: pricing.discount, currency,
      }, null, currency);
      return Number.isFinite(amount) ? amount : null;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-extra-pricing-list {
  --sd-modern-muted: rgba(var(--v-theme-on-surface), .68);
  --sd-modern-border: rgba(var(--v-theme-on-surface), .14);
  container: product-extra-pricing-list / inline-size;
  min-inline-size: 0;
  color: rgb(var(--v-theme-on-surface));

  &__toolbar, &__base, &__scope {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  &__toolbar {
    justify-content: space-between;
    gap: 8px 16px;
    margin-block-end: 10px;
  }
  &__base {
    gap: 4px 8px;
    font-size: 13px;
    > span:first-child { color: var(--sd-modern-muted); }
  }
  &__table {
    inline-size: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
    th {
      padding: 8px 10px;
      color: var(--sd-modern-muted);
      font-size: 10px;
      font-weight: 500;
      letter-spacing: .05em;
      text-align: start;
      text-transform: uppercase;
    }
  }
  &__empty, &__scope {
    color: var(--sd-modern-muted);
    font-size: 12px;
  }
  &__empty { padding: 14px 0; border-block-start: 1px solid var(--sd-modern-border); }
  &__scope { gap: 6px; margin-block: 12px 0; }
}
@container product-extra-pricing-list (max-width: 520px) {
  .b-product-extra-pricing-list__table, .b-product-extra-pricing-list__table tbody { display: block; }
  .b-product-extra-pricing-list__table thead {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
@media (pointer: coarse) {
  .b-product-extra-pricing-list__toolbar :deep(.v-btn) { min-block-size: 44px; }
}
</style>
