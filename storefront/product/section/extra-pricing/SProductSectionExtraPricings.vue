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
  <!-- ▀▀▀▀▀▀▀▀▀ 🌸 Extra pricing 🌸 ▀▀▀▀▀▀▀▀▀ -->

  <div v-if="tier_rows.length" class="s-quantity-pricing mt-2">
    <table>
      <caption>
        <v-icon aria-hidden="true" size="18">layers</v-icon>
        {{ $t("global.quantity_pricing.title") }}
      </caption>
      <thead>
        <tr>
          <th scope="col">{{ $t("global.commons.quantity") }}</th>
          <th scope="col">{{ $t("global.quantity_pricing.unit_price") }}</th>
          <th v-if="canBuy" class="s-quantity-pricing__action" scope="col">
            <span class="d-sr-only">{{ $t("global.commons.action") }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="{ tier, range, price, action } in tier_rows"
          :key="tier.id"
          :class="{ 's-quantity-pricing__current': current_tier_id === tier.id }"
        >
          <th scope="row">
            <bdi>{{ range }}</bdi>
            <small v-if="appliedTierId === tier.id">
              <v-icon aria-hidden="true" size="14">check_circle</v-icon>
              {{ $t("global.quantity_pricing.applied") }}
            </small>
            <small v-if="total_quantity < tier.min">
              {{ $t("global.quantity_pricing.insufficient_stock") }}
            </small>
            <v-progress-linear
              v-if="
                canBuy &&
                total_quantity > 0 &&
                (quantity >= 0 || isLoading(tier))
              "
              :color="default_color"
              :indeterminate="isLoading(tier)"
              :model-value="Math.min((100 * (quantity ?? 0)) / tier.min, 100)"
              aria-hidden="true"
              class="s-quantity-pricing__progress"
              rounded
            ></v-progress-linear>
          </th>
          <td class="s-quantity-pricing__price">
            <u-price v-if="Number.isFinite(price)" :amount="price"></u-price>
            <small v-else>{{ $t("product_embed.price_unavailable") }}</small>
          </td>
          <td v-if="canBuy" class="s-quantity-pricing__action">
            <button
              :aria-label="action"
              :disabled="total_quantity < tier.min"
              :title="action"
              type="button"
              @click="selectTier(tier)"
            >
              <v-icon aria-hidden="true" size="18">add_shopping_cart</v-icon>
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script lang="ts">
import { ExtraPricingHelper } from "@selldone/core-js/helper/shop/ExtraPricingHelper";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";

export default {
  name: "SProductSectionExtraPricings",
  mixins: [ProductMixin],

  inject: ["$shop", "$product"],
  emits: ["select"],
  props: {
    currentVariant: {},
    selectedVendorProduct: {},

    preferences: {},
    quantity: {}, // Items count in the cart
    appliedTierId: Number,
    canBuy: { type: Boolean, default: true },
  },

  data: () => ({
    selected_id: null,
  }),
  computed: {
    // 🌸 Add extra pricing 🌸
    extra_pricings() {
      return ExtraPricingHelper.GetListOfExtraPricings(
        this.$product,
        this.currentVariant,
        this.selectedVendorProduct,
      );
    },

    current_tier_id() {
      if (this.appliedTierId !== undefined) return this.appliedTierId;

      return ExtraPricingHelper.FindMatchInList(
        this.extra_pricings,
        this.quantity,
      )?.id;
    },

    total_quantity() {
      if (this.selectedVendorProduct)
        return this.selectedVendorProduct.quantity;
      if (this.currentVariant) return this.currentVariant.quantity;

      return this.$product.quantity;
    },

    default_color() {
      return this.$shop.theme?.color_buy || "#0061e0";
    },

    tier_rows() {
      return (this.extra_pricings ?? []).map((tier, i) => ({
        tier,
        range: this.quantityRange(tier.min, this.extra_pricings[i + 1]?.min),
        price: this.calculatedPrice(tier),
        action: this.$t("global.quantity_pricing.choose_quantity", {
          quantity: this.$n(tier.min),
        }),
      }));
    },
  },

  watch: {
    quantity() {
      this.selected_id = null;
    },
  },
  methods: {
    selectTier(tier) {
      if (!this.canBuy || this.total_quantity < tier.min) return;

      this.$emit("select", tier);
      this.selected_id = tier.id;
    },

    isLoading(extra_pricing) {
      return (
        this.selected_id === extra_pricing.id &&
        this.quantity !== extra_pricing.min
      );
    },

    quantityRange(min: number, next: number | undefined) {
      const start = this.$n(min);
      if (next === undefined) {
        return this.$t("global.quantity_pricing.at_least", { min: start });
      }
      if (this.$product.unit_float) {
        return this.$t("global.quantity_pricing.below_next", {
          min: start,
          next: this.$n(next),
        });
      }
      return next - 1 === min ? start : `${start}–${this.$n(next - 1)}`;
    },

    calculatedPrice(extra_pricing) {
      return this.CalcPriceProductCurrentCurrency(
        this.$shop,
        this.selectedVendorProduct || this.$product,
        this.selectedVendorProduct ? null : this.currentVariant,
        this.preferences,
        this.$product.valuation,
        null,
        extra_pricing,
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.s-quantity-pricing {
  border: 1px solid rgba(var(--v-theme-on-surface), var(--v-border-opacity));
  border-radius: 12px;
  font-size: 13px;
  text-align: start;

  table {
    border-collapse: collapse;
    inline-size: 100%;
  }

  caption {
    padding: 10px 12px;
    text-align: start;
    font-weight: 600;
    font-size: 15px;

    .v-icon {
      margin-inline-end: 4px;
    }
  }

  th,
  td {
    padding: 6px 12px;
    border-block-start: 1px solid
      rgba(var(--v-theme-on-surface), var(--v-border-opacity));
    overflow-wrap: anywhere;
    text-align: start;
  }

  thead th,
  small {
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
    font-size: 12px;
  }

  small {
    display: block;
    font-weight: 400;
  }

  &__price {
    font-weight: 600;
  }

  &__current {
    background: rgba(var(--v-theme-on-surface), 0.06);
  }

  &__progress {
    margin-block-start: 4px;
    max-inline-size: 72px;
  }

  .s-quantity-pricing__action {
    inline-size: 1%;
    padding-block: 0;
    padding-inline: 0 6px;

    button {
      display: grid;
      place-items: center;
      min-inline-size: 44px;
      min-block-size: 44px;
      border-radius: 8px;

      &:hover:not(:disabled) {
        background: rgba(var(--v-theme-on-surface), 0.08);
      }

      &:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: -2px;
      }

      &:disabled {
        opacity: var(--v-disabled-opacity);
      }
    }
  }
}
</style>
