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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div class="s--product-info" :class="{ 's--product-info--embed': embedMode, 's--product-info--embed-vertical': embedMode && vertical }">
    <!-- ████████████████████ Main Product Info View  ████████████████████ -->

    <v-container fluid class="s-product-overview__main">
      <v-row class="s-product-overview__layout">
        <!--  ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Product Title (Large) ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
        <v-col v-if="!embedMode && !$vuetify.display.lgAndUp" cols="12">
          <h1>
            {{ $product.title }}
            <v-chip
              v-if="!has_original_warranty"
              class="mx-2"
              color="red"
              size="small"
              variant="tonal"
            >
              <v-icon start>fa:fas fa-exclamation</v-icon>
              {{ $t("product_info.fake") }}
            </v-chip>
          </h1>
        </v-col>

        <!--  ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Images ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

        <v-col
          v-if="showCover"
          :lg="vertical ? 12 : 6"
          class="image-gallery-root s-product-overview__media"
          cols="12"
        >
          <!-- ▁▁▁▁▁▁ 🞇 Slide Show 🞇 ▁▁▁▁▁▁ -->

          <s-shop-product-slide-show
            :current-variant="current_variant"
            :vertical="!embedMode && $vuetify.display.smAndUp"
            :embed-mode="embedMode"
          ></s-shop-product-slide-show>

          <!-- ▁▁▁▁▁▁ 🞇 Share 🞇 ▁▁▁▁▁▁ -->
          <component :is="embedMode ? 'details' : 'div'" :class="embedMode ? 's-product-overview__share' : 'd-flex align-center flex-wrap mt-3'">
            <summary v-if="embedMode"><v-icon size="15" aria-hidden="true">share</v-icon>{{ $t('global.commons.share') }}</summary>
            <div :class="embedMode ? 's-product-overview__share-channels' : 'd-flex align-center flex-wrap flex-grow-1'">
            <template v-if="!embedMode">
            <div class="text-start small me-2"><v-icon class="me-1">share</v-icon> {{$t('global.commons.share')}}</div>
            <v-spacer></v-spacer>
            </template>
            <u-button-share-group
                :embed-mode="embedMode"
                :title="$product.title"
                :url="ShopURLs.GetProductLink(shop, $product.id, $product.slug)"

                small
                :description="$product.title_en"
                :media="getShopImagePath($product.icon)"
            ></u-button-share-group>
            <v-spacer v-if="!embedMode"></v-spacer>
            </div>
          </component>
        </v-col>

        <!--  ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Info ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

        <v-col
          :lg="vertical ? 12 : 6"
          class="text-start d-flex flex-column ps-3 ps-sm-6 ps-md-16 s-product-overview__details"
          cols="12"
        >
          <!--  ▃▃▃▃▃▃▃▃▃▃ Product Title En (Small) ▃▃▃▃▃▃▃▃▃▃ -->

          <div
            class="s--title-en d-flex flex-column flex-sm-row align-start align-sm-center mb-2"
          >
            <div class="d-flex align-center">
              <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Type ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

              <img
                :src="getProductTypeImage($product.type)"
                :title="getProductTypeName($product.type)"
                alt="Product Type"
                class="m-1 me-2 flex-grow-0"
                height="16"
                width="16"
              />

              <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Brand ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

              <component
                :is="!window.ExternalWidget ? 'router-link' : 'a'"
                v-if="$product.brand"
                :title="$t('product_info.brand')"
                :to="{
                  name: 'ShopPage',
                  query: { search: $product.brand },
                }"
                class="link-underlined single-line d-inline-block flex-grow-0 me-2"
                v-bind="
                  window.ExternalWidget
                    ? {
                        href: ShopURLs.GetShopPageLink(shop, {
                          search: $product.brand,
                        }),
                        target: '_blank',
                        rel: 'noopener noreferrer',
                      }
                    : {}
                "
                ><b>{{ $product.brand }}</b>
              </component>
              <span
                v-if="$product.brand && $product.title_en"
                class="mx-1 d-none d-sm-inline"
                >/</span
              >
            </div>

            <div class="flex-grow-1 ps-0 ps-sm-1 py-2">
              {{ $product.title_en?.limitWords(limit_title_en) }}
            </div>

            <v-btn
              v-if="$product.title_en?.wordsCount() > 20"
              class="tnt"
              slim
              color="#444"
              variant="text"
              @click="limit_title_en = limit_title_en > 20 ? 20 : 2000"
              >{{
                limit_title_en > 20
                  ? $t("global.actions.collapse")
                  : $t("global.actions.view_all")
              }}
              <v-icon
                end
                class="t-all-400"
                :class="{ 'rotate-180': limit_title_en > 20 }"
                >expand_more
              </v-icon>
            </v-btn>

            <template v-if="$product.rate_count && $product.rate">
              <b class="mx-2 -rate-value">{{
                numeralFormat($product.rate, "0.0")
              }}</b>

              <v-rating
                v-model="$product.rate"
                active-color="yellow-darken-3"
                color="grey-darken-1"
                density="compact"
                half-increments
                readonly
                size="small"
              />
            </template>
          </div>

          <!--  ▃▃▃▃▃▃▃▃▃▃ Product Title (Large) ▃▃▃▃▃▃▃▃▃▃ -->

          <h1 v-if="embedMode || $vuetify.display.lgAndUp">
            {{ $product.title }}
            <v-chip
              v-if="!has_original_warranty"
              class="mx-2"
              color="red"
              size="small"
            >
              <v-icon size="x-small" start>fa:fas fa-exclamation</v-icon>
              {{ $t("product_info.fake") }}
            </v-chip>
          </h1>

          <!-- ▁▁▁▁▁▁ 🞇 Under title buttons (Add to compare, like , ..) 🞇 ▁▁▁▁▁▁ -->
          <s-product-section-extra-buttons
            :current-variant="current_variant"
            class="s-product-overview__extra-actions"
          ></s-product-section-extra-buttons>

          <!-- ▁▁▁▁▁▁ 🞇 Badges 🞇 ▁▁▁▁▁▁ -->
          <s-product-section-badges
            :vertical="vertical"
            class="mt-5 s-product-overview__assurances"
          ></s-product-section-badges>

          <hr v-if="!embedMode && !isService" />

          <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Product info ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
          <v-container class="pt-0 pb-0 flex-grow-1 d-flex flex-column s-product-overview__commerce"
            v-intersect="onCommerceVisibility"
            :class="{ 's-service-configurator': isService }" fluid>
            <template v-if="isService">
              <header class="s-service-configurator__identity">
                <span class="s-service-configurator__picture">
                  <img v-if="serviceImage" :src="getShopImagePath(serviceImage, 128)" alt="" />
                  <v-icon v-else size="28" aria-hidden="true">{{ serviceIcon }}</v-icon>
                </span>
                <div>
                  <h2>{{ $product.title }}</h2>
                  <button v-if="vendor_products?.length && !hasServiceAnswers" type="button"
                    ref="serviceVendorButton"
                    :aria-expanded="showServiceVendors" @click="showServiceVendors = !showServiceVendors">
                    {{ selected_vendor_product?.vendor?.name || $t('global.commons.vendors') }}
                    <v-icon size="18" aria-hidden="true">{{ showServiceVendors ? 'expand_less' : 'expand_more' }}</v-icon>
                  </button>
                  <small v-else-if="selected_vendor_product?.vendor">{{ selected_vendor_product.vendor.name }}</small>
                </div>
                <span v-if="serviceType" class="s-service-configurator__tag">{{ $t(serviceType.title) }}</span>
              </header>
              <s-smart-select-vendor
                v-if="showServiceVendors && vendor_products?.length && !hasServiceAnswers"
                v-model="selected_vendor_product_id"
                service
                :hint="$t('product_info.select_a_vendor_message')"
                :vendorProducts="vendor_products"
                force-show-all
                @change="selectServiceVendor"
              />
            </template>
            <!-- ▁▁▁▁▁▁ 🞇 Variants 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-variants
              v-model:current-variant="current_variant"
              v-model:filter="filter"
              v-model:selection-values="selection_values"
              :embed-mode="embedMode"
            ></s-product-section-variants>

            <!-- ▁▁▁▁▁▁ 🞇 Service 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-service
              v-model:preferences="preferences"
              :variant-id="current_variant?.id"
              @capacity-limit="serviceCapacityLimit = $event"
            ></s-product-section-service>

            <basket-item-user-message-form
              v-if="serviceInputs"
              ref="service_inputs"
              :key="[shop.id, $product.id, current_variant?.id, selected_vendor_product?.id, user?.id].join(':')"
              :product="$product"
              :basket="basket"
              :variant-id="current_variant?.id ?? null"
              :vendor-product-id="selected_vendor_product?.id ?? null"
              service-draft modern
            />

            <v-spacer></v-spacer>

            <!-- ▁▁▁▁▁▁ 🞇 Valuation 🞇 ▁▁▁▁▁▁ -->

            <s-product-section-valuation
              v-if="preferences?.valuation && !photoValuation"
              :correspondingBasketItem="corresponding_basket_item"
              :current-variant="current_variant"
              :preferences="preferences"
            ></s-product-section-valuation>

            <!-- ▁▁▁▁▁▁ 🞇 🎗️ Subscription Price 🞇 ▁▁▁▁▁▁ -->
            <s-subscription-price-select
              v-if="isSubscription"
              v-model="selected_subscription_price"
              :class="{
                pen:
                  !!corresponding_basket_item?.subscription_price_id /*An item exists in the basket*/ ||
                  !!membership_subscribed_plan /* 🦄 Membership > Subscribed before*/,
              }"
              :disabled="!$product.quantity"
              :subscription-prices="subscription_prices"
              class="my-3"
              return-object
            ></s-subscription-price-select>

            <!-- ▁▁▁▁▁▁ 🞇 Price 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-price
              v-else
              :class="{ 's-service-configurator__price': isService }"
              :embed-mode="embedMode"
              :preferences="preferences"
              :selected-vendor-product="selected_vendor_product"
            >
              <template v-if="photoValuation" #valuation="{ priceForPreferences }">
                <s-product-section-valuation
                  v-model:preferences="preferences"
                  :current-variant="current_variant"
                  :price-for-preferences="priceForPreferences"
                  :price-currency="GetUserSelectedCurrency()?.code"
                  photo-cards
                />
              </template>
            </s-product-section-price>

            <!-- ▁▁▁▁▁▁ 🞇 Tax + Shipping 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-tax :selected-vendor-product="selected_vendor_product"></s-product-section-tax>

            <!-- ▁▁▁▁▁▁ 🞇 Cashback Program  🞇 ▁▁▁▁▁▁ -->
            <s-product-section-cashback
              :currency="GetUserSelectedCurrency()?.code"
              :amount="0"
            ></s-product-section-cashback>

            <!-- ▁▁▁▁▁▁ 🞇 Extra Pricings 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-extra-pricings
              :applied-tier-id="corresponding_basket_item?.extra_pricing_id ?? null"
              :can-buy="canBuy"
              :current-variant="current_variant"
              :preferences="preferences"
              :quantity="corresponding_basket_item?.count"
              :selected-vendor-product="selected_vendor_product"
              @select="(val) => $refs.buy_section.triggerBuyButton(val.min)"
            >
            </s-product-section-extra-pricings>

            <!-- ▁▁▁▁▁▁ 🞇 Coupon 🞇 ▁▁▁▁▁▁ -->

            <s-storefront-coupons-list
              :product-id="$product.id"
              :variant-id="current_variant ? current_variant.id : undefined"
            ></s-storefront-coupons-list>

            <!--
                  █████████████████████████████████████████████████████████████
                  ―――――――――――――――― Buy Button ―――――――――――――――
                  █████████████████████████████████████████████████████████████
                  -->

            <!-- ▁▁▁▁▁▁ 🞇 Buy Button 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-buy-button
              ref="buy_section"
              :prepare-service-inputs="serviceInputs ? prepareServiceInputs : undefined"
              :service-capacity-limit="serviceCapacityLimit"
              :can-buy="canBuy"
              :current-variant="current_variant"
              :hss-sticky-but-button="hssStickyButButton && !(isService && commerceVisible)"
              :preferences="preferences"
              :quick-buy-mode="quickBuyMode"
              :selected-subscription-price="selected_subscription_price"
              :selected-vendor-product="selected_vendor_product"
              class="mt-3 mb-3"
              :class="{ 's-product-overview__purchase-controls--external': embedMode && !canBuy }"
            ></s-product-section-buy-button>
            <!-- ▁▁▁▁▁▁ 🞇 Embed Mode 🞇 ▁▁▁▁▁▁ -->
            <div
              v-if="embedMode"
              class="s-product-overview__embed-buy"
            >
              <v-btn
                color="primary"
                :href="embed_product_link"
                variant="flat"
                min-height="40"
                class="s-product-overview__store-link"
                target="_blank"
                rel="noopener noreferrer"
                append-icon="north_east"
              >
                {{ $t("product_embed.buy_in_store") }}
              </v-btn>
              <p>{{ $t('product_embed.buy_handoff') }}</p>
            </div>

            <!-- ▁▁▁▁▁▁ 🞇 Sells & Inventory progress 🞇 ▁▁▁▁▁▁ -->
            <s-product-section-incentivise
              :variant="current_variant"
              :vendorProduct="selected_vendor_product"
            ></s-product-section-incentivise>

            <u-payment-stripe-split
              :basket="corresponding_basket_item ? basket : null"
              :country-code="basket?.receiver_info?.country"
              :preferences="preferences"
              :selected-subscription-price="selected_subscription_price"
              :selected-vendor-product="selected_vendor_product"
              :variant="current_variant"
              :vendor-product="selected_vendor_product"
              class="px-2"
            ></u-payment-stripe-split>
          </v-container>
        </v-col>
      </v-row>
    </v-container>

    <!-- ████████████████████ 🟣 Marketplace (Vendors) 🟣 ████████████████████ -->

    <v-container
      v-if="!isService && vendor_products && vendor_products.length"
      class="my-0 my-sm-5 my-md-10"
    >
      <s-smart-select-vendor
        v-model="selected_vendor_product_id"
        :hint="$t('product_info.select_a_vendor_message')"
        :label="$t('global.commons.vendors')"
        :vendorProducts="vendor_products"
        force-show-all
        @change="changeVendor"
      >
      </s-smart-select-vendor>
    </v-container>

    <!-- ████████████████████ USER MESSAGE > Physical (All now!) ████████████████████ -->

    <v-container>
      <basket-item-user-message-form
        v-if="!serviceInputs && basket && corresponding_basket_item"
        :basket="basket"
        :product="$product"
        :variant-id="current_variant ? current_variant.id : null"
        :basket-item-id="corresponding_basket_item.id"
        class="my-10"
      ></basket-item-user-message-form>
    </v-container>

    <!-- ████████████████████ Discount Countdown ████████████████████ -->

    <product-discount-countdown></product-discount-countdown>
  </div>
</template>

<script lang="ts">
import SShopProductRatingView from "../rating/SShopProductRatingView.vue";
import BasketItemUserMessageForm from "../../order/product-input/BasketItemUserMessageForm.vue";
import SStorefrontCouponsList from "../../coupon/list/SStorefrontCouponsList.vue";
import { ProductVariants } from "@selldone/core-js/enums/product/ProductVariants.ts";
import SSmartSelectVendor from "../../vendor/selector/SSmartSelectVendor.vue";

import SShopProductSlideShow from "../images/SShopProductSlideShow.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType.ts";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import SSubscriptionPriceSelect from "../../order/subscription/SSubscriptionPriceSelect.vue";
import { RibbonHelper } from "@selldone/core-js/helper/ribbon/RibbonHelper.ts";
import ProductDiscountCountdown from "../count-down/ProductDiscountCountdown.vue";
import SShopBuyButton from "../button/SShopBuyButton.vue";
import UPaymentStripeSplit from "../../../ui/payment/stripe/split/UPaymentStripeSplit.vue";
import SProductSectionService from "../section/service/SProductSectionService.vue";
import SProductSectionValuation from "../section/valuation/SProductSectionValuation.vue";
import { withValuationDefaults } from "@selldone/components-vue/storefront/product/section/valuation/withValuationDefaults.ts";
import SProductSectionExtraPricings from "../section/extra-pricing/SProductSectionExtraPricings.vue";
import SProductSectionTax from "../section/tax/SProductSectionTax.vue";
import SProductSectionBuyButton from "../section/buy-button/SProductSectionBuyButton.vue";
import SProductSectionExtraButtons from "../section/extra-buttons/SProductSectionExtraButtons.vue";
import SProductSectionPrice from "../section/price/SProductSectionPrice.vue";
import SProductSectionWaitingAuction from "../section/auction/SProductSectionWaitingAuction.vue";
import SProductSectionBadges from "../section/badges/SProductSectionBadges.vue";
import SProductSectionVariants from "../section/variants/SProductSectionVariants.vue";
import SProductSectionCashback from "@selldone/components-vue/storefront/product/section/cashback/SProductSectionCashback.vue";
import SProductSectionIncentivise from "@selldone/components-vue/storefront/product/section/incentivise/SProductSectionIncentivise.vue";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import { Product } from "@selldone/core-js/models";
import { ShopURLs } from "@selldone/core-js";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import UButtonShareGroup from "@selldone/components-vue/ui/button/share/group/UButtonShareGroup.vue";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";

export default {
  name: "SProductOverview",
  mixins: [CurrencyMixin, ProductMixin],
  components: {
    UWidgetHeader,
    UButtonShareGroup,
    SProductSectionIncentivise,
    SProductSectionCashback,
    UPaymentStripeSplit,
    SShopBuyButton,
    ProductDiscountCountdown,
    SProductSectionTax,
    SProductSectionExtraPricings,
    SSubscriptionPriceSelect,
    SProductSectionValuation,
    SShopProductSlideShow,
    SProductSectionExtraButtons,
    SProductSectionBuyButton,
    SProductSectionWaitingAuction,
    SProductSectionPrice,
    SProductSectionBadges,
    SProductSectionVariants,
    SProductSectionService,
    SSmartSelectVendor,
    SStorefrontCouponsList,
    BasketItemUserMessageForm,
    SShopProductRatingView,
  },
  inject: ["$product"],
  props: {
    canBuy: {
      required: false,
      type: Boolean,
      default: false,
    },
    showCover: {
      required: false,
      type: Boolean,
      default: false,
    },
    vertical: {
      type: Boolean,
      default: false,
    },
    quickBuyMode: {
      // Show basket sidebar after add to cart
      required: false,
      type: Boolean,
      default: false,
    },

    embedMode: {
      required: false,
      type: Boolean,
      default: false,
    },

    hssStickyButButton: {
      // Show floating stick buy button in the bottom right corner
      type: Boolean,
      default: true,
    },
  },
  data: () => ({
    ShopURLs: ShopURLs,
    Product: Product,

    ProductType: ProductType,

    //▅▅▅▅▅▅▅▅ 🟣 Marketplace 🟣 ▅▅▅▅▅▅▅▅
    selected_vendor_product_id: null,
    //████████████████████▅▅▅▅▅▅▅▅
    ProductVariants: ProductVariants,

    loading: true,
    rotation: {
      x: -Math.PI / 2,
      y: 0,
      z: 0,
    },

    busy: false,

    current_variant: null,

    selected_subscription_price: null,

    filter: { available: false }, // true: show only available variants

    // Service preferences:
    preferences: {},
    serviceCapacityLimit: null,
    showServiceVendors: false,
    commerceVisible: true,

    // Smart filter:
    selection_values: [],

    limit_title_en: 20,
  }),

  computed: {
    photoValuation() {
      return (
        !this.embedMode &&
        this.$product.type === ProductType.PHYSICAL.code &&
        this.$product.price_input === "custom" &&
        !!this.$product.valuation?.structure?.length &&
        !!this.preferences?.valuation
      );
    },
    embed_product_link() {
      const link = ShopURLs.GetProductLink(this.shop, this.$product.id, this.$product.slug);
      const variant = this.current_variant;
      if (!variant || !Number.isSafeInteger(variant.id) || variant.id <= 0 ||
        !this.product_variants.some((item) => item.id === variant.id &&
          item.product_id === this.$product.id && item.enable !== false)) return link;

      const url = new URL(link, window.location.origin);
      // Selection only: opening the store must never add an item or start checkout.
      url.searchParams.set("variant_id", String(variant.id));
      return url.href;
    },
    shop() {
      return this.getShop();
    },

    basket() {
      return this.getBasket(this.$product.type);
    },

    user() {
      return this.USER();
    },
    busy_user() {
      return this.$store.getters.getBusyUser;
    },

    corresponding_basket_item() {
      // Pricing choices on a physical product are a draft for the next add.
      if (!this.basket || (
        this.$product.type === ProductType.PHYSICAL.code &&
        this.$product.price_input === "custom" && (this.$product.valuation || this.$product.valuation_id)
      )) return null;
      return this.basket.items.find(
        (item) =>
          item.product_id === this.$product.id &&
          item.variant_id === (this.current_variant ? this.current_variant.id : null) &&
          (this.$product.type !== ProductType.PHYSICAL.code ||
            !this.selected_vendor_product_id ||
            item.vendor_product_id === this.selected_vendor_product_id),
      );
    },

    has_original_warranty() {
      return this.$product?.original;
    },

    product_variants() {
      if (!this.$product?.product_variants?.length) return [];
      return this.$product.product_variants;
    },

    AvailableProductVariants() {
      return Object.values(ProductVariants).filter((it) => {
        return this.product_variants.some((variant) => !!variant[it.code]);
      });
    },

    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ 🟣 Marketplace 🟣 ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
    vendor_products() {
      return this.$product.vendor_products?.filter(
        (v) =>
          v.variant_id === (this.current_variant && this.current_variant.id),
      );
    },

    selected_vendor_product() {
      return (
        this.selected_vendor_product_id &&
        this.$product.vendor_products?.find(
          (v) => v.id === this.selected_vendor_product_id,
        )
      );
    },

    isService() {
      return this.$product.type === ProductType.SERVICE.code;
    },
    serviceType() {
      const code = this.$product.outputs?.type;
      return Object.hasOwn(ServiceTypes, code) ? ServiceTypes[code] : null;
    },
    serviceIcon() {
      return {
        APPOINTMENT: "event_available", BOOKING: "date_range", RENTAL: "key",
        DEMAND: "handyman", SUBSCRIPTION: "event_repeat", CHARGE: "account_balance_wallet",
      }[this.serviceType?.code] || "assignment";
    },
    serviceImage() {
      return this.selected_vendor_product?.vendor?.icon || this.$product.icon;
    },
    serviceInputs() {
      return this.isService && this.canBuy && !!this.$product.inputs?.length;
    },
    hasServiceAnswers() {
      // Changing a service offer reuses its basket line, including the original buyer's answers.
      const item = this.corresponding_basket_item;
      return !!item?.files?.length || !!Object.keys(item?.message ?? {}).length;
    },

    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄

    // ▀▀▀▀▀▀▀▀▀ 🍁 Valuation (Pricing form) 🍁 ▀▀▀▀▀▀▀▀▀

    valuation() {
      return this.$product.valuation;
    },

    structure() {
      return this.valuation && this.valuation.structure;
    },

    // ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ 🎗️ Subscription ▀▀▀▀▀▀▀▀▀▀▀▀▀▀

    isSubscription() {
      return this.$product.type === ProductType.SUBSCRIPTION.code;
    },

    subscription_prices() {
      return this.$product.subscription_prices;
    },

    // 🦄 Membership > Subscribed
    membership_subscribed_plan() {
      return RibbonHelper.isMembershipSubscribed(this.$product);
    },
  },
  watch: {
    "$route.query.variant_id"() {
      this.applyQueryVariant();
    },
    $product(product, previous) {
      if (product?.id !== previous?.id) this.showServiceVendors = false;
      // The detail response replaces the preloaded product after the form is already interactive.
      const formId = product?.valuation_id ?? product?.valuation?.id;
      const keepDraft = this.photoValuation && previous?.price_input === "custom" &&
        previous.type === ProductType.PHYSICAL.code && product.id === previous.id &&
        (product.shop_id ?? this.shop?.id) === (previous.shop_id ?? this.shop?.id) &&
        formId != null && formId === (previous.valuation_id ?? previous.valuation?.id) &&
        (!previous.valuation?.updated_at || !product.valuation?.updated_at ||
          previous.valuation.updated_at === product.valuation.updated_at);
      const currentService = previous?.type === ProductType.SERVICE.code && product?.type === previous.type &&
        product.id === previous.id && product.shop_id === previous.shop_id;
      const capacity = this.serviceCapacityLimit;
      if (!keepDraft) this.resetToDefault();
      // The form stays mounted across a refresh of the same product and emits only changed limits.
      if (currentService) this.serviceCapacityLimit = capacity;
      const refreshedVariant = keepDraft && this.current_variant && this.product_variants.find(
        (variant) => variant.id === this.current_variant.id && variant.enable !== false &&
          variant.enable !== 0 && (variant.product_id == null || variant.product_id === product.id),
      );
      this.init(refreshedVariant);
    },
    current_variant(variant) {
      // Not supported in dashboard!
      this.$store.commit("setCurrentSelectedVariant", variant);

      this.autoVarF();

      // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ 🟣 Marketplace 🟣 ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
      this.assignVendor();
      // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
    },

    corresponding_basket_item() {
      this.assignValuesByCurrentItemInBasket();
    },

    user() {
      this.autoBuy();
    },
  },
  created() {
    this.init();
  },

  mounted() {
    //  this.assignValuesByCurrentItemInBasket();
  },
  beforeUnmount() {
    this.$store.commit("setCurrentSelectedVariant", null); // Reset
  },

  methods: {
    /**
     * Use to automatically add product to cart
     */
    autoBuy() {
      if (this.$route?.query.buy !== "true" || this.busy_user) return;

      console.log("🧺 Auto buy...");
      let variant = null;
      if (
        this.$product.product_variants.length &&
        this.$route?.query.variant_id
      ) {
        variant = this.$product.product_variants.find(
          (v) => v.id === parseInt(this.$route?.query.variant_id),
        );
      }

      if (!this.$product.product_variants.length || variant) {
        console.log("🧺 Buy now", variant);
        this.$nextTick(() => {
          this.buy(variant);
        });
      }
    },

    init(refreshedVariant = null) {
      // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ 🟣 Marketplace 🟣 ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
      this.assignVendor();
      // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄

      if (refreshedVariant) this.current_variant = refreshedVariant;
      else this.selectFirstVariant();

      if (this.isService) {
        this.$nextTick(() => {
          // Make sure all preferences updated by components (In service preferences will be created by <product-section-box-service>)
          this.assignValuesByCurrentItemInBasket();
        });
      } else {
        // In physical and virtual we should update preferences immediately otherwise price will not update by user inputs!
        this.assignValuesByCurrentItemInBasket();
      }

      // Set initial selected price for subscription:
      if (this.isSubscription) {
        this.selected_subscription_price =
          this.corresponding_basket_item?.subscription_price;

        //  🦄 Membership:
        if (this.membership_subscribed_plan) {
          this.selected_subscription_price = this.membership_subscribed_plan;
        }
      }

      // Auto buy (Check query)
      this.autoBuy();
    },

    assignValuesByCurrentItemInBasket() {
      const item = this.corresponding_basket_item;
      // console.log("Find item in cart!",item);
      if (item) this.preferences = item.preferences;

      if (!this.preferences) this.preferences = {};

      // ▀▀▀▀▀▀▀▀▀ 🍁 Valuation (Pricing form) 🍁 ▀▀▀▀▀▀▀▀▀
      if (this.$product.price_input === "custom") {
        let preferences = this.preferences;
        if (!preferences || Array.isArray(preferences)) preferences = {};

        preferences.valuation = withValuationDefaults(this.structure, preferences.valuation);

        this.preferences = preferences;

        //this.$forceUpdate();
      }
    },

    //█████████████████████████████████████████████████████████████
    //―――――――――――――――――――――― External Function ▶ Buy ―――――――――――――――――――――
    //█████████████████████████████████████████████████████████████
    buy(variant = null) {
      if (variant) {
        this.current_variant = variant;
      }
      this.$nextTick(() => {
        this.$refs.buy_section.triggerBuyButton(1);
      });
    },

    onLoad() {
      this.loading = false;
      this.rotate();
    },
    rotate() {
      requestAnimationFrame(this.rotate);
      this.rotation.z += 0.01;
    },

    //█████████████████████████████████████████████████████████████
    //――――――――――――――――――――――――― Buy ▶ Basket ―――――――――――――――――――――――
    //█████████████████████████████████████████████████████████████
    // Nothing!

    applyQueryVariant() {
      // A product deep link selects public product data; it never adds anything to the cart.
      if (!this.canBuy || this.embedMode || this.quickBuyMode) return false;
      const requested_id = this.$route?.query.variant_id;
      if (typeof requested_id !== "string" || !/^[1-9]\d*$/.test(requested_id)) return false;
      const id = Number(requested_id);
      if (!Number.isSafeInteger(id)) return false;
      const variant = this.product_variants.find(
        (item) => Number(item.id) === id && item.enable !== false && item.enable !== 0 &&
          (item.product_id == null || Number(item.product_id) === Number(this.$product.id)),
      );
      if (!variant) return false;
      this.current_variant = variant;
      this.autoVarF();
      return true;
    },

    selectFirstVariant() {
      if (this.applyQueryVariant()) return;
      // 1. Try to find first variant existed in the basket:
      const basket_items =
        this.basket &&
        this.basket.items.find((item) => item.product_id === this.$product.id);
      this.current_variant =
        basket_items &&
        basket_items.variant_id &&
        this.product_variants.find((v) => v.id === basket_items.variant_id);

      // 2. Try to select first variant:
      if (!this.current_variant)
        this.current_variant = this.product_variants.length
          ? this.product_variants[0]
          : null;

      this.autoVarF();
    },

    //█████████████████████████████████████████████████████████████
    //―――――――――――――――――――――――― Smart Variants Show ――――――――――――――――――――――
    //█████████████████████████████████████████████████████████████

    // Auto set selection_values by current variant:
    autoVarF() {
      if (!this.current_variant) return;
      this.selection_values = [];

      this.AvailableProductVariants.forEach((it) => {
        this.selection_values.push({
          code: it.code,
          value: this.current_variant[it.code],
        });
      });
    },

    //█████████████████████████████████████████████████████████████
    //―――――――――――――――――――――――― 🟣 Marketplace 🟣 ――――――――――――――――――――――
    //█████████████████████████████████████████████████████████████
    prepareServiceInputs() {
      return this.$refs.service_inputs?.prepareForAdd();
    },
    onCommerceVisibility(visible) {
      this.commerceVisible = visible;
    },
    selectServiceVendor(id) {
      this.showServiceVendors = false;
      if (this.corresponding_basket_item?.vendor_product_id !== id) this.changeVendor();
      this.$nextTick(() => this.$refs.serviceVendorButton?.focus());
    },
    changeVendor() {
      // A physical vendor change selects a different offer for the next add action.
      if (this.$product.type === ProductType.PHYSICAL.code) return;

      let found = this.corresponding_basket_item;
      // If current variant (product) exist in the basket we send a request to server to update vendor of the item!
      if (found) {
        this.$nextTick(() => {
          this.$refs.buy_section.triggerBuyButton(found.count);
        });
      }
    },

    assignVendor() {
      const found = this.basket?.items?.find((item) =>
        item.product_id === this.$product.id &&
        item.variant_id === (this.current_variant?.id ?? null) &&
        this.vendor_products?.some((vendor) => vendor.id === item.vendor_product_id),
      );
      this.selected_vendor_product_id = found?.vendor_product_id ?? null;

      // Try assign first vendor:
      if (
        !this.selected_vendor_product_id &&
        this.vendor_products &&
        this.vendor_products.length
      ) {
        this.selected_vendor_product_id = this.vendor_products[0].id;
      }
    },
  },
};
</script>

<style lang="scss">
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

.s--product-info {
  --h1-size: clamp(1.6rem, 5vw, 3rem);
  --h1-margin: 8px 12px 32px 12px;
  --title-en-margin: 8px 12px 0 12px;
  --hr-color: #efefef;
}

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */
.s--product-info {
  line-height: normal;

  // Product Title
  h1 {
    margin: var(--h1-margin);
    text-align: start;
    flex-grow: 0;
    font-size: var(--h1-size) !important;
  }

  .s--title-en {
    color: #444;
    margin: var(--title-en-margin);
    text-align: start;
    flex-grow: 0;

    .-rate-value {
      color: #222;
    }
  }

  h1 {
    font-size: 1.4rem;
  }

  .image-gallery-root {
  }
}
</style>

<style lang="scss" scoped>
.s--product-info .s-product-overview__commerce.s-service-configurator {
  --visit-ink: light-dark(#192631, #f2f5f8);
  --visit-line: light-dark(#e2e7eb, #393f46);
  --visit-accent: light-dark(#00705e, #6addbd);
  --visit-tint: color-mix(in srgb, var(--visit-accent) 8%, rgb(var(--v-theme-surface)));
  container: service-card / inline-size;
  min-width: 0;
  margin-block: 20px;
  padding: clamp(14px, 2vw, 26px) !important;
  background: rgb(var(--v-theme-surface));
  color: var(--visit-ink);
  border: 1px solid var(--visit-line);
  border-radius: 23px;
  box-shadow: 0 6px 22px light-dark(#192b3910, #0002);
  text-align: start;
  > .v-spacer { display: none; }
  .s-service-configurator__identity {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 21px;
    overflow-wrap: anywhere;
    h2 { font-size: 20px; font-weight: 730; line-height: 1.4; margin: 0; color: inherit; }
    small, button { font: inherit; font-size: 13px; line-height: 1.5; color: var(--visit-accent); }
    button { text-align: start; padding-block: 7px; cursor: pointer; }
    button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  }
  .s-service-configurator__picture {
    flex: none; display: grid; place-items: center; overflow: hidden;
    width: 58px; aspect-ratio: 1; background: var(--visit-tint); color: var(--visit-accent); border-radius: 18px;
    img { width: 100%; height: 100%; object-fit: cover; }
  }
  .s-service-configurator__tag {
    margin-inline-start: auto; border-radius: 22px; background: var(--visit-tint); color: var(--visit-accent);
    padding: 5px 11px; font-size: 12px; line-height: 1.5; font-weight: 550; max-width: 38%;
  }
  .s-service-configurator__price {
    --s--product-section-price: var(--visit-ink);
    margin-top: 20px !important; border-block-start: 1px solid var(--visit-line);
    padding: 14px 0 0 !important; align-items: center; flex-wrap: wrap;
    :deep(.price-value) { font-size: 25px; font-weight: 650 !important; }
    :deep(.price) { font-size: 13px; }
    :deep(.service-price-alert) {
      min-width: 0 !important; max-width: 100% !important;
      .text-body-2 { white-space: normal; font-size: 12px !important; line-height: 1.4; }
    }
  }
  :deep(.widget-buttons) { margin: 0 !important; padding-inline: 0 !important; min-height: 0 !important; }
  :deep(.widget-buttons .s--shop-buy-button:not(.waiting-mode):enabled) {
    width: 100%; min-width: 0 !important; min-height: 48px; border-radius: 13px !important; margin: 0 !important;
    background: light-dark(#172b32, #edf4f6) !important; color: light-dark(#fff, #16232a) !important;
    font: inherit; font-size: 15px; font-weight: 600; letter-spacing: normal; text-transform: none;
  }
  @container service-card (max-width: 385px) {
    .s-service-configurator__identity {
      display: grid; grid-template-columns: auto 1fr; gap: 6px 12px;
      h2 { font-size: 17px; }
    }
    .s-service-configurator__picture { width: 46px; }
    .s-service-configurator__tag { grid-column: 2; justify-self: start; margin: 0; max-width: 100%; }
  }
}

.s--product-info--embed {
  --embed-line: rgba(var(--v-theme-on-surface), .12);
  --embed-muted: rgba(var(--v-theme-on-surface), .66);
  --embed-inset: rgba(var(--v-theme-on-surface), .035);
  --h1-size: 24px;
  --h1-margin: 0;
  --title-en-margin: 0;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  border: 1px solid var(--embed-line);
  border-radius: 12px;
  padding: 20px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  text-align: start;

  .s-product-overview__main { padding: 0; }
  .s-product-overview__layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 24px; margin: 0; }
  &.s--product-info--embed-vertical .s-product-overview__layout { grid-template-columns: minmax(0, 1fr); }
  .s-product-overview__media, .s-product-overview__details { min-width: 0; width: 100%; max-width: none; padding: 0 !important; flex: none; }
  .s-product-overview__details:first-child { grid-column: 1 / -1; }
  .s-product-overview__details > h1 { order: 0; font-size: 24px !important; line-height: 30px; letter-spacing: -.3px; font-weight: 500; margin: 0; overflow-wrap: anywhere; }
  .s-product-overview__details > .s--title-en { order: 1; margin: 6px 0 0 !important; padding: 0; color: var(--embed-muted); font-size: 13px; line-height: 20px; gap: 4px 8px; }
  .s--title-en > .flex-grow-1 { padding: 0 !important; }
  .s--title-en .-rate-value { color: inherit; font-weight: 500; }
  .s--title-en :deep(span.v-rating__hidden) { position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; border: 0; overflow: hidden !important; clip: rect(0, 0, 0, 0); clip-path: inset(50%); white-space: nowrap; }
  .s-product-overview__extra-actions { order: 2; }
  .s-product-overview__assurances { order: 3; }
  .s-product-overview__commerce { order: 4; padding: 0; min-width: 0; margin-block-start: 20px; }
  .s-product-overview__commerce > .v-spacer { display: none; }
  // Keep native download/availability controls, without reserving an empty in-store buy button.
  .s-product-overview__purchase-controls--external { margin-block: 0 !important; }
  :deep(.s-product-overview__purchase-controls--external > div.widget-buttons) { min-height: 0 !important; margin-block: 0 !important; }

  .s-product-overview__share { margin-block-start: 12px; color: var(--embed-muted); font-size: 12px; line-height: 19px; }
  .s-product-overview__share > summary { display: flex; align-items: center; gap: 6px; min-height: 34px; width: max-content; max-width: 100%; padding: 4px 0; cursor: pointer; list-style: none; }
  .s-product-overview__share > summary::-webkit-details-marker { display: none; }
  .s-product-overview__share > summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; border-radius: 4px; }
  .s-product-overview__share-channels { margin-block-start: 6px; }
  .s-product-overview__share-channels :deep(.social-btns) { display: flex; flex-wrap: wrap; gap: 4px; }
  .s-product-overview__share-channels :deep(.social-btns .btn) { display: inline-flex; align-items: center; justify-content: center; margin: 0 !important; padding: 0; width: 32px; height: 32px; border: 1px solid var(--embed-line); border-radius: 7px; box-shadow: none !important; background: var(--embed-inset); color: var(--embed-muted); transition: none; }
  .s-product-overview__share-channels :deep(.social-btns .btn i) { font-size: 15px; color: currentColor; transform: none; }
  .s-product-overview__share-channels :deep(.social-btns .btn::before) { display: none; }

  :deep(.s--shop-product-section-box-badges) { padding: 0; margin-block: 16px 0 !important; }
  :deep(.s--shop-product-section-box-badges .-badge) { margin: 0; justify-content: flex-start !important; gap: 8px 14px; }
  :deep(.s--shop-product-section-box-badges .-badge > div) { display: inline-flex; align-items: center; gap: 5px; flex-grow: 0; padding: 0; }
  :deep(.s--shop-product-section-box-badges .-badge img) { width: 16px; height: 16px; object-fit: contain; }
  :deep(.s--shop-product-section-box-badges .-badge.-custom img) { width: 24px; height: 24px; }
  :deep(.s--shop-product-section-box-badges .-badge-title) { margin: 0; padding: 0; min-height: 0; color: var(--embed-muted); font-size: 11px; font-weight: 400; line-height: 17px; }
  :deep(.s--shop-product-section-box-badges.-small .-badge-title) { font-size: 11px !important; }
  :deep(.s--product-variants) { margin: 0; }

  :deep(.s-product-section-price) { padding-inline: 0 !important; margin-block-start: 16px !important; flex-wrap: wrap; align-items: center; gap: 8px; color: inherit; }
  :deep(.s-product-section-price .price) { min-width: 0; color: rgb(var(--v-theme-on-surface)); }
  :deep(.s-product-section-price .price-value) { font-size: 24px !important; font-weight: 500 !important; line-height: 32px; white-space: normal; overflow-wrap: anywhere; }
  :deep(.s-product-section-price .price > small) { font-size: 12px; color: var(--embed-muted); }
  :deep(.s-product-section-price .discount-value) { color: var(--embed-muted); font-size: 13px; font-weight: 400; }
  :deep(.s-product-section-price .price-value .currency), :deep(.s-product-section-price .discount-value .currency) { font-size: inherit; margin-inline: 0 4px; }
  :deep(.s-product-section-price .discount-text) { font-size: 11px; line-height: 17px; color: var(--embed-muted); }
  :deep(.s-product-section-price .discount-percent) { font-size: 13px; line-height: 20px; border-radius: 6px; padding: 4px 7px; background: var(--embed-inset); color: inherit; box-shadow: none; }
  :deep(.s-product-section-price .discount-percent .v-icon) { color: inherit !important; font-size: 14px; }
  :deep(.s--product-section-tax) { padding-inline: 0 !important; font-size: 11px; line-height: 18px; color: var(--embed-muted); overflow-wrap: anywhere; }
  :deep(.s--product-section-incentivise) { padding-inline: 0 !important; font-size: 11px; line-height: 18px; color: var(--embed-muted); }
  :deep(.s--product-section-incentivise b) { font-weight: 500; }
  :deep(.s--product-section-incentivise .v-progress-linear) { height: 4px !important; border-radius: 3px; }

  .s-product-overview__embed-buy { display: flex; flex-direction: column; gap: 7px; margin-block: 14px; }
  .s-product-overview__store-link { min-width: 0; width: 100%; border-radius: 8px; font-family: inherit; font-size: 13px; line-height: 20px; letter-spacing: 0; font-weight: 500; text-transform: none; box-shadow: none; }
  .s-product-overview__store-link :deep(.v-btn__content) { font: inherit; letter-spacing: inherit; white-space: normal; }
  .s-product-overview__store-link :deep(.v-icon) { font-size: 16px; }
  .s-product-overview__embed-buy > p { margin: 0; color: var(--embed-muted); font-size: 12px; line-height: 19px; }
}
.s-product-embed.v-theme--dark .s--product-info--embed :deep(.s--shop-product-section-box-badges .-badge:not(.-custom) img) { filter: invert(1); }
@media (max-width: 620px) {
  .s--product-info--embed {
    padding: 16px;
    .s-product-overview__layout { grid-template-columns: minmax(0, 1fr); gap: 18px; }
    .s-product-overview__details > h1 { font-size: 23px !important; line-height: 30px; }
  }
}
@media (max-width: 420px) {
  .s--product-info--embed { padding: 12px; }
}
@media (max-width: 600px), (pointer: coarse) {
  .s--product-info--embed {
    .s-product-overview__store-link { min-height: 44px !important; }
    .s-product-overview__share > summary { min-height: 44px; }
    .s-product-overview__share-channels :deep(.social-btns .btn) { width: 44px; height: 44px; }
  }
}
</style>
