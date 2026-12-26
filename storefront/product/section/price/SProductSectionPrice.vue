<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <div
    v-if="!isService || calculated_price || (embedMode && !is_valid_embed_price)"
    :class="{
      'px-2': !$slots.valuation,
      'flex-column-reverse': revers_col && !$slots.valuation,
      's-product-section-price--configured': !!$slots.valuation,
    }"
    class="s-product-section-price mt-2 d-flex flex-grow-0"
  >
    <template v-if="$slots.valuation">
      <header class="s-product-section-price__form-header">
        <div>
          <h2>{{ $t('global.valuation_choices.customize_order') }}</h2>
          <p v-if="$product.valuation.title || $product.title">{{ $product.valuation.title || $product.title }}</p>
        </div>
        <div v-if="Number.isFinite(beforeAddOns)" class="s-product-section-price__base">
          <span>{{ $t('global.valuation_choices.before_add_ons') }}</span>
          <u-price :amount="beforeAddOns" />
        </div>
      </header>
      <div class="s-product-section-price__fields">
        <slot name="valuation" :price-for-preferences="priceForPreferences" />
      </div>
      <span class="s-product-section-price__total-label">{{ $t('global.valuation_choices.price_per_item') }}</span>
    </template>
    <div class="price" :aria-live="$slots.valuation ? 'polite' : undefined">
      <p v-if="discount_value" class="m-0">
        <u-price
          :amount="(discount_value + calculated_price + unit_extra) * price_multi"
          class="discount-value"
          line-through
        ></u-price>
      </p>

      <!-- ..................... Tips of pricing ..................... -->
      <v-tooltip
        v-if="$product.pricing === PricingTypes.ESTIMATION.code"
        location="top"
        max-width="420"
      >
        <template v-slot:activator="{ props }">
          <span class="d-block" v-bind="props">
            {{ $t("global.commons.starting_price") }}
          </span>
        </template>
        <div>
          {{ $t(PricingTypes.ESTIMATION.message) }}
          <v-img
            :src="PricingTypes.ESTIMATION.image"
            class="mx-auto"
            max-width="250"
          ></v-img>
        </div>
      </v-tooltip>

      <v-tooltip
        v-if="$product.pricing === PricingTypes.AGREEMENT.code"
        location="top"
        max-width="420"
      >
        <template v-slot:activator="{ props }">
          <span class="d-block" v-bind="props">
            {{ $t("global.commons.starting_price") }}
          </span>
        </template>
        <div>
          {{ $t(PricingTypes.AGREEMENT.message) }}
          <v-img
            :src="PricingTypes.AGREEMENT.image"
            class="mx-auto"
            max-width="250"
          ></v-img>
        </div>
      </v-tooltip>
      <!-- ............................................................... -->
      <!-- Price > ⛔ Invalid exchange rate -->
      <u-price-invalid
        v-if="embedMode ? !is_valid_embed_price : isNaN(calculated_price) || calculated_price === null"
        :currency="$product.currency"
        :embed-mode="embedMode"
      >
      </u-price-invalid>

      <u-price
        v-else
        :amount="service_price"
        class="price-value font-weight-black single-line"
      ></u-price>

      <small v-if="$product.unit && (!embedMode || is_valid_embed_price)" class="ms-2">/ {{ $product.unit }}</small>
      <small v-else-if="service_units && !embedMode" class="ms-2">{{ service_units }}</small>

      <span v-if="price_label" class="mx-1">{{ price_label }}</span>

      <span
        v-if="$variant && smart_price_enable && hasCountableVariants($variant)"
        class="mx-1"
        >(
        <s-product-price
          :product="$product"
          :variant="$variant"
        ></s-product-price>
        )</span
      >
      <div v-if="reservation_deposit" class="mt-1 small">
        <div class="d-flex flex-wrap ga-2">
          {{ $t("basket_page.service_deposit") }}
          <bdi v-if="reservation_deposit.percent">{{ reservation_deposit.percent }}%</bdi>
          <u-price v-else :amount="reservation_deposit.amount" :currency="reservation_deposit.currency" />
        </div>
        <div v-if="outputs.service_deposit_cancel_refund != null || outputs.service_deposit_no_show_refund != null">
          {{ $t("basket_page.service_cancel_refund") }}
          <bdi>{{ outputs.service_deposit_cancel_refund ?? 100 }}%</bdi>
          · {{ $t("basket_page.service_no_show_refund") }}
          <bdi>{{ outputs.service_deposit_no_show_refund ?? 100 }}%</bdi>
        </div>
      </div>
    </div>
    <v-spacer></v-spacer>

    <!-- 🞇 Discount -->

    <div
      v-if="discount_percent"
      :style="revers_col ? 'align-self: self-end' : ''"
      class="mx-3"
    >
      <p class="discount-text text-left">
        {{ $t("product_info.discount") }}
      </p>
      <span class="discount-percent text-nowrap"
        >{{ discount_percent }} %
        <v-icon class="ms-1" color="white" size="small">insert_emoticon</v-icon>
      </span>
    </div>
    <v-spacer></v-spacer>

    <!-- ▁▁▁▁▁▁ 🞇 For Auction Inform 🞇 ▁▁▁▁▁▁ -->

    <s-product-section-waiting-auction
      :current-variant="$variant"
      :class="{ 'service-price-alert': isService }"
      class="mb-2 min-width-200"
      style="max-width: 70%"
    ></s-product-section-waiting-auction>
  </div>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import { PricingTypes } from "@selldone/core-js/enums/product/PricingTypes";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import SProductPrice from "../../../../storefront/product/price/SProductPrice.vue";
import { ExtraPricingHelper } from "@selldone/core-js/helper/shop/ExtraPricingHelper";
import { BasketHelper } from "@selldone/core-js/helper/shop/BasketHelper";
import SProductSectionWaitingAuction from "../auction/SProductSectionWaitingAuction.vue";
import UPriceInvalid from "@selldone/components-vue/ui/price/invalid/UPriceInvalid.vue";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import { isHourlyRental, rentalUnits, serviceAmount } from "../../service/service-rental";

export default {
  name: "SProductSectionPrice",
  mixins: [ProductMixin, CurrencyMixin],

  components: { UPriceInvalid, SProductSectionWaitingAuction, SProductPrice },
  inject: {
    $shop: {},
    $product: {},
    $variant: {
      default: null, // Provide a default value if $variant is not injected
    },
  },
  props: {
    embedMode: { type: Boolean, default: false },
    selectedVendorProduct: {},
    preferences: {},
  },

  data: () => ({
    PricingTypes: PricingTypes,
  }),

  computed: {
    theme() {
      return this.$shop.theme;
    },

    revers_col() {
      return (
        this.$vuetify.display.xs &&
        this.service_price > 9999999
      ); /*Long number!*/
    },

    outputs() {
      return this.$product.outputs;
    },

    isService() {
      return this.$product.type === ProductType.SERVICE.code;
    },

    calculated_price() {
      return this.priceForPreferences(this.preferences);
    },
    beforeAddOns() {
      return this.priceForPreferences(null);
    },

    is_valid_embed_price() {
      return Number.isFinite(this.calculated_price);
    },

    //

    discount_value() {
      return this.getProductDiscountAmount(
        this.$shop,
        this.$product,
        this.$variant,
      );
    },

    discount_percent() {
      // The unavailable price state takes precedence over a discount percentage.
      if ((this.embedMode || this.$slots?.valuation) && !this.is_valid_embed_price) return 0;
      return this.discountProductPercent(
        this.$shop,
        this.$product,
        this.$variant,
      );
    },

    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄

    price_multi() {
      if (!this.isService || !ServiceTypes[this.outputs?.type]?.form?.includes("booking")) return 1;
      // The server's count: whole nights or days, or clock hours for an hourly rental.
      return rentalUnits(this.outputs, this.preferences) ?? 1;
    },
    /** The chosen room or rental type adds its price to each night, day or hour, as the cart does. */
    unit_extra() {
      if (!this.isService || !ServiceTypes[this.outputs?.type]?.form?.includes("booking")) return 0;
      const room = this.outputs?.capacity?.rooms?.find((item) => item?.id === this.preferences?.room_type);
      const extra = Number(room?.price);
      if (!(extra > 0) || !this.$product.currency) return 0;
      return serviceAmount(this.$shop, extra, this.$product.currency, this.GetUserSelectedCurrency()?.code).amount;
    },
    /** "/ 1 night" until the dates are chosen, then the counted nights, days or hours. */
    service_units() {
      if (!this.isService || !ServiceTypes[this.outputs?.type]?.form?.includes("booking")) return null;
      const key = isHourlyRental(this.outputs) ? "global.service.rental.hours"
        : this.outputs.type === "RENTAL" ? "global.service.cart.days" : "global.service.cart.nights";
      const units = rentalUnits(this.outputs, this.preferences);
      return units ? this.$t(key, units) : `/ ${this.$t(key, 1)}`;
    },
    service_price() {
      return (this.calculated_price + this.unit_extra) * this.price_multi;
    },
    reservation_deposit() {
      if (!this.isService || !(this.outputs?.service_deposit > 0) || this.selectedVendorProduct ||
        this.$product.pricing !== PricingTypes.FIX.code || !Number.isFinite(this.service_price)) return null;
      if (this.outputs.service_deposit_type === "percent") {
        return this.service_price > 0 && this.outputs.service_deposit < 100
          ? { percent: this.outputs.service_deposit } : null;
      }
      const currency = this.GetUserSelectedCurrency()?.code ?? this.$product.currency;
      const deposit = serviceAmount(this.$shop, this.outputs.service_deposit, this.$product.currency, currency);
      return deposit.currency === currency && deposit.amount < this.service_price ? deposit : null;
    },
    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄

    smart_price_enable() {
      return this.theme && this.theme.smart_price;
    },

    price_label() {
      return this.$variant && this.$variant.pricing
        ? this.$variant.price_label
        : this.$product.price_label;
    },

    // 🌸 Add extra pricing 🌸
    extra_pricings() {
      return ExtraPricingHelper.GetListOfExtraPricings(
        this.$product,
        this.$variant,
        this.selectedVendorProduct,
      );
    },
    current_extra_pricing() {
      return ExtraPricingHelper.FindMatchInList(
        this.extra_pricings,
        this.corresponding_item_in_basket?.count,
      );
    },

    corresponding_item_in_basket() {
      return BasketHelper.FindItem(
        this.basket,
        this.$product,
        this.$variant,
        this.selectedVendorProduct?.id,
      );
    },

    basket() {
      return this.getBasket(this.$product.type);
    },
  },

  watch: {
    preferences: {
      handler(preferences) {
        //  console.log('Change preferences',preferences)
      },
      deep: true,
    },
  },
  methods: {
    priceForPreferences(preferences) {
      // The offer supplies the price, while the parent product owns the valuation and its type.
      const subject = this.selectedVendorProduct
        ? { ...this.selectedVendorProduct, type: this.$product.type }
        : this.$product;
      return this.CalcPriceProductCurrentCurrency(
        this.$shop,
        subject,
        this.selectedVendorProduct ? null : this.$variant,
        preferences,
        this.$product.valuation,
        null,
        this.current_extra_pricing,
      );
    },
    hasCountableVariants(variant) {
      return variant.weight || variant.volume || variant.pack;
    },
  },
};
</script>

<style lang="scss">
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */
:root {
  // Define CSS variables for product price section colors
  --s--product-section-price-discount-value: #222;
  --s--product-section-price: #3265ba;
  --s--product-section-price-discount-text: #c2185b;
  --s--product-section-price-discount-percent-bg: #c2185b;
  --s--product-section-price-discount-percent-color: #ffffff;
}

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */
.s-product-section-price {
  .discount-value {
    color: var(--s--product-section-price-discount-value);
    font-size: 1.4rem;
  }

  .price {
    font-weight: 500;
    color: var(--s--product-section-price);
    line-height: 1.5;

    .price-value {
      font-weight: 400;
      font-size: 2.5rem;
    }

    .currency {
      font-size: 1.4em;
      margin-right: 8px;
    }
  }

  .discount-text {
    font-size: 12px;
    font-weight: 500;
    margin-top: 8px;
    margin-bottom: 8px;
    color: var(--s--product-section-price-discount-text);
  }

  .discount-percent {
    font-weight: 500;
    background-color: var(--s--product-section-price-discount-percent-bg);
    color: var(--s--product-section-price-discount-percent-color);
    border-radius: 0 19px 19px 19px;
    padding: 4px 12px;
  }

  &--configured {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: clamp(14px, 2.4vw, 24px);
    border: 1px solid rgba(var(--v-theme-on-surface), .12);
    border-radius: 14px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    text-align: start;

    .s-product-section-price__form-header {
      display: flex;
      flex: 0 0 100%;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px 16px;
      border-block-end: 1px solid rgba(var(--v-theme-on-surface), .12);
      padding-block-end: 15px;
      overflow-wrap: anywhere;
    }
    .s-product-section-price__form-header h2 {
      margin: 0;
      font: inherit;
      font-size: 20px;
      line-height: 1.25;
      font-weight: 600;
    }
    .s-product-section-price__form-header p, .s-product-section-price__base > span:first-child {
      display: block;
      margin-block: 2px 0;
      font-size: 12px;
      color: rgba(var(--v-theme-on-surface), .68);
    }
    .s-product-section-price__base { margin-inline-start: auto; text-align: end; font-variant-numeric: tabular-nums; }
    .s-product-section-price__fields {
      flex: 0 0 100%;
      min-width: 0;
      padding-block: 8px 16px;
      border-block-end: 1px solid rgba(var(--v-theme-on-surface), .12);
    }
    .s-product-section-price__total-label { margin-inline-end: auto; font-size: 14px; font-weight: 600; }
    .price { color: inherit; max-width: 100%; }
    .price-value { font-size: 22px; font-weight: 600 !important; }
    > .v-spacer { display: none; }
  }
}
</style>
