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
  <section
    class="b-vendor-pricing-add__widget b-vendor-pricing-add__widget--wide"
  >
    <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ How this plan prices an offer ▂▂▂▂▂▂▂▂▂▂▂▂ -->
    <header class="b-vendor-pricing-add__widget-head">
      <v-icon size="19" aria-hidden="true">calculate</v-icon>
      <div>
        <h3>{{ t("editor.flow") }}</h3>
        <p>{{ t("editor.flow_help") }}</p>
      </div>
    </header>
    <div class="b-vendor-pricing-add__flow">
      <template v-for="(tile, index) in flowTiles" :key="tile.key">
        <v-icon
          v-if="index"
          class="b-vendor-pricing-add__flow-arrow"
          size="18"
          aria-hidden="true"
          >{{ arrow }}</v-icon
        >
        <div
          class="b-vendor-pricing-add__flow-tile"
          :class="{
            'b-vendor-pricing-add__flow-tile--merchant': tile.merchant,
          }"
        >
          <small>{{ tile.label }}</small>
          <b
            ><bdi>{{ tile.value }}</bdi></b
          >
          <small>{{ tile.note }}</small>
        </div>
      </template>
    </div>
  </section>
</template>

<script lang="ts">
import { PricingCopy, pricedAt, validCommission } from "./vendorPricingAdd.ts";

/**
 * The editor's flow card: a vendor price of 100 through the plan commission to the product
 * price, before the product's own fixed commission and discount.
 */
export default {
  name: "BVendorPricingAddFlow",
  mixins: [PricingCopy],
  props: {
    commission: {},
  },
  computed: {
    flowTiles() {
      const invalid = !validCommission(this.commission);
      return [
        {
          key: "vendor",
          label: this.$t("marketplace_pricings_list.help.vendor_price"),
          value: this.$n(100),
          note: this.t("editor.flow_vendor_note"),
        },
        {
          key: "commission",
          label: this.$t("marketplace_pricings_list.help.commission"),
          value: invalid ? "—" : `+${this.percent(this.commission)}`,
          note: this.t("editor.flow_commission_note"),
          merchant: true,
        },
        {
          key: "product",
          label: this.$t("marketplace_pricings_list.help.product_price"),
          value: invalid
            ? "—"
            : this.$n(pricedAt(this.commission), { maximumFractionDigits: 2 }),
          note: this.t("editor.flow_product_note"),
        },
        {
          key: "rules",
          label: this.t("editor.flow_rules"),
          value: this.t("editor.flow_rules_value"),
          note: this.t("editor.flow_rules_note"),
        },
      ];
    },
    arrow() {
      return this.$vuetify?.locale?.isRtl ? "arrow_back" : "arrow_forward";
    },
  },
};
</script>

<style lang="scss" scoped>
// The card and its head come from BVendorPricingAddModern.
.b-vendor-pricing-add {
  &__flow {
    display: flex;
    align-items: stretch;
    gap: 6px;
  }
  &__flow-arrow {
    flex: none;
    align-self: center;
    padding: 0 4px;
    color: var(--b-pricing-muted);
  }
  &__flow-tile {
    flex: 1 1 0;
    min-width: 0;
    box-sizing: border-box;
    padding: 12px 14px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.14);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    small {
      display: block;
      color: var(--b-pricing-muted);
      font-size: 11px;
      line-height: 16px;
    }
    b {
      display: block;
      font-size: 18px;
      font-weight: 600;
      line-height: 25px;
      font-variant-numeric: tabular-nums;
    }
    &--merchant {
      border: 1.5px solid rgb(var(--v-theme-primary));
      small:last-child {
        color: rgb(var(--v-theme-primary));
      }
    }
  }
}

@media (max-width: 899.98px) {
  .b-vendor-pricing-add__flow {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .b-vendor-pricing-add__flow-arrow {
    display: none;
  }
}
</style>
