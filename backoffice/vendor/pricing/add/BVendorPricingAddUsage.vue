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
    <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Where it is used ▂▂▂▂▂▂▂▂▂▂▂▂ -->
    <header class="b-vendor-pricing-add__widget-head">
      <v-icon size="19" aria-hidden="true">link</v-icon>
      <div>
        <h3>{{ t(pricing ? "editor.where" : "editor.where_new") }}</h3>
        <p>{{ t(pricing ? "editor.where_help" : "editor.where_new_help") }}</p>
      </div>
      <v-btn
        v-if="pricing"
        type="button"
        class="sd-modern-button sd-modern-button--small b-vendor-pricing-add__products"
        variant="outlined"
        prepend-icon="apps"
        :disabled="disabled"
        @click="$emit('products')"
        >{{ $t("marketplace_pricings_list.menu.products") }}</v-btn
      >
    </header>
    <div v-if="pricing" class="b-vendor-pricing-add__figures">
      <div v-for="figure in figures" :key="figure.key">
        <b>{{ $n(figure.count) }}</b>
        <span>{{ t(`editor.${figure.key}`) }}</span>
        <small>{{ t(`editor.${figure.key}_note`) }}</small>
      </div>
    </div>
    <ul v-else class="b-vendor-pricing-add__places">
      <li>
        <v-icon size="18" aria-hidden="true">apps</v-icon>
        <div>
          <b>{{ t("editor.on_offer") }}</b>
          <p>{{ t("editor.on_offer_help") }}</p>
        </div>
      </li>
      <li>
        <v-icon size="18" aria-hidden="true">storefront</v-icon>
        <div>
          <b>{{ t("editor.as_default") }}</b>
          <p>{{ t("editor.as_default_help") }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
import { PricingCopy } from "./vendorPricingAdd.ts";

/**
 * The editor's Where it is used card: a saved plan's offers, quantity tiers and vendor
 * defaults with View assigned products; for a new plan, the two places a plan is picked.
 */
export default {
  name: "BVendorPricingAddUsage",
  mixins: [PricingCopy],
  props: {
    /** The saved plan with the list's offers_count, tiers_count and vendors_count, or null. */
    pricing: {},
    disabled: Boolean,
  },
  /** products: open the plan's assigned products. */
  emits: ["products"],
  computed: {
    figures() {
      return [
        { key: "offers", count: this.pricing?.offers_count || 0 },
        { key: "tiers", count: this.pricing?.tiers_count || 0 },
        { key: "defaults", count: this.pricing?.vendors_count || 0 },
      ];
    },
  },
};
</script>

<style lang="scss" scoped>
// The card and its head come from BVendorPricingAddModern.
.b-vendor-pricing-add {
  &__products {
    flex: none;
  }
  &__figures {
    display: flex;
    gap: 10px;
    > div {
      flex: 1;
      min-width: 0;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--b-pricing-canvas);
    }
    b {
      display: block;
      font-size: 18px;
      font-weight: 600;
      line-height: 25px;
      font-variant-numeric: tabular-nums;
    }
    span {
      display: block;
      font-size: 12px;
      line-height: 17px;
    }
    small {
      display: block;
      color: var(--b-pricing-muted);
      font-size: 11px;
      line-height: 16px;
    }
  }
  &__places {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    li {
      display: flex;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--b-pricing-canvas);
    }
    .v-icon {
      flex: none;
      margin-block-start: 1px;
      color: var(--b-pricing-muted);
    }
    b {
      display: block;
      font-size: 13px;
      font-weight: 600;
      line-height: 19px;
    }
    p {
      margin: 2px 0 0;
      color: var(--b-pricing-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
}

@media (max-width: 899.98px) {
  .b-vendor-pricing-add__places {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 599.98px) {
  .b-vendor-pricing-add__products {
    width: 100%;
  }
  .b-vendor-pricing-add__widget .sd-modern-button {
    min-height: 44px;
  }
  .b-vendor-pricing-add__figures {
    flex-direction: column;
  }
}
</style>
