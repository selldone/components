<!--
  - Copyright (c) 2023. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<template>
  <div v-if="extraPricings.length" class="b-extra-pricing-levels">
    <ol
      v-if="workspaceMode"
      class="b-extra-pricing-levels__path"
      :aria-label="$t('global.quantity_pricing.title')"
    >
      <li v-for="tier in tiers" :key="tier.key">
        <span>{{ tierLabel(tier) }}</span>
        <u-price :amount="tier.net" :currency="product.currency" />
      </li>
    </ol>

    <button
      v-else
      type="button"
      class="b-extra-pricing-levels__summary cursor-interaction"
      @click.stop
    >
      <span class="b-extra-pricing-levels__profile" :style="{ blockSize: height }" aria-hidden="true">
        <span
          v-for="tier in tiers"
          :key="tier.key"
          class="b-extra-pricing-levels__mark"
          :class="{
            'b-extra-pricing-levels__mark--reference': tier.base,
            'b-extra-pricing-levels__mark--muted':
              tier.unavailable || (activeExtraPriceId != null && tier.id !== activeExtraPriceId),
          }"
          :style="{ blockSize: `${maximumPrice ? Math.max(0, tier.net) / maximumPrice * 100 : 0}%` }"
        />
      </span>
      <span>{{ $t('add_product.pricing.modern.tier_count', { count: $n(extraPricings.length) }, extraPricings.length) }}</span>
      <v-tooltip
        activator="parent"
        location="top"
        content-class="sd-modern-tooltip text-start"
        :open-on-focus="true"
        :open-on-click="true"
      >
        <table class="b-extra-pricing-levels__details">
          <caption>{{ $t("global.quantity_pricing.title") }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ $t("add_product.pricing.workspace.minimum_quantity") }}</th>
              <th scope="col">{{ $t("add_product.pricing.workspace.tier_unit_price") }}</th>
              <th scope="col">{{ $t("global.commons.discount") }}</th>
              <th scope="col">{{ $t("add_product.pricing.workspace.after_discount") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tier in tiers" :key="tier.key">
              <th scope="row">
                {{ tierLabel(tier) }}
                <small v-if="tier.unavailable">{{ $t("global.quantity_pricing.insufficient_stock") }}</small>
              </th>
              <td><u-price :amount="tier.price" :currency="product.currency" /></td>
              <td>
                <template v-if="tier.discount">
                  <u-price :amount="tier.discount" :currency="product.currency" />
                  <small v-if="tier.scheduled">{{ $t("add_product.pricing.workspace.tier_date_restricted") }}</small>
                </template>
                <span v-else>—</span>
              </td>
              <td><u-price :amount="tier.net" :currency="product.currency" /></td>
            </tr>
          </tbody>
        </table>
      </v-tooltip>
    </button>
  </div>
</template>

<script lang="ts">
export default {
  name: "ExtraPricingLevels",
  props: {
    modern: { type: Boolean, default: false },
    workspace: { type: Boolean, default: false },
    product: {
      required: true,
      type: Object,
    },
    extraPricings: {
      type: Array,
      required: true,
    },
    originalPricing: Object,
    activeExtraPriceId: {},
    height: { default: "24px" },
    inventoryQuantity: { default: null },
  },
  computed: {
    workspaceMode() {
      return this.modern && this.workspace;
    },
    tiers() {
      const entries = [...this.extraPricings].sort((a, b) => Number(a.min) - Number(b.min));
      if (this.originalPricing) entries.unshift(this.originalPricing);

      return entries.map((tier, index) => {
        const base = index === 0 && !!this.originalPricing;
        const minimum = Number(tier.min);
        const price = Number(tier.price ?? 0);
        const discount = Number(tier.discount ?? 0);
        return {
          key: base ? "base" : (tier.id ?? index),
          id: tier.id,
          base,
          minimum,
          price,
          discount,
          scheduled: !!(tier.dis_start || tier.dis_end),
          net: price + Number(tier.commission ?? 0) - discount,
          unavailable: !base && this.inventoryQuantity !== null && minimum > this.inventoryQuantity,
        };
      });
    },
    maximumPrice() {
      return Math.max(0, ...this.tiers.map((tier) => tier.net).filter(Number.isFinite));
    },
  },
  methods: {
    tierLabel(tier) {
      return tier.base
        ? this.$t("add_product.pricing.workspace.tier_base_unit_price")
        : `${this.$n(tier.minimum)}+`;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-extra-pricing-levels {
  min-inline-size: 0;

  &__summary {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    min-block-size: 28px;
    max-inline-size: 100%;
    gap: 4px 7px;
    border-radius: 4px;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.72));
    font-size: 11px;
    line-height: 16px;
    text-align: start;

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 3px;
    }

    @media (pointer: coarse) {
      min-block-size: 44px;
    }
  }

  &__profile {
    display: flex;
    align-items: end;
    gap: 2px;
    inline-size: 40px;
    max-inline-size: 100%;
  }

  &__mark {
    flex: 1;
    min-block-size: 2px;
    border-radius: 2px;
    background: rgb(var(--v-theme-primary));

    &--reference { background: rgba(var(--v-theme-on-surface), 0.72); }
    &--muted { opacity: 0.4; }
  }

  &__details {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;

    caption {
      color: inherit;
      text-align: start;
      font-weight: 600;
    }

    th, td {
      padding: 5px 4px;
      text-align: start;
      vertical-align: top;
    }

    thead th {
      color: var(--sd-modern-muted);
      font-size: 11px;
      font-weight: 400;
    }

    tbody tr {
      border-block-start: 1px solid var(--sd-modern-border);
    }

    small { display: block; }
  }

  &__path {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 8px 14px;
    list-style: none;
    padding: 0;
    margin: 0;
    text-align: start;

    li {
      display: grid;
      gap: 2px;
      font-size: 12px;
      border-block-start: 2px solid var(--sd-modern-border);
      padding-block-start: 5px;
      span { color: var(--sd-modern-muted); }
    }
  }
}
</style>
