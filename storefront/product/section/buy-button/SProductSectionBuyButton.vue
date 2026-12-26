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
  <div v-scroll="onScroll" class="mt-2">
    <!-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Product Locations ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ -->
    <v-sheet
      v-if="canBuy && has_location_rules"
      class="s-product-sales-location border rounded-lg pa-3 mx-sm-2 mb-3"
      role="group"
      :aria-label="$t('buy_button.sales_location')"
      :aria-busy="busy_location"
    >
      <p class="font-weight-medium mb-2">{{ $t("buy_button.sales_location") }}</p>
      <div class="s-product-sales-location__fields">
        <s-country-select
          :model-value="selected_country"
          :label="$t('buy_button.sales_location_country')"
          :filter="$shop.countries?.length ? $shop.countries : null"
          :disabled="busy_location"
          item-value="alpha2"
          variant="outlined"
          hide-details
          @update:model-value="changeLocationCountry"
        />
        <v-autocomplete
          v-if="needs_location_state"
          v-model="selected_state"
          :items="location_states"
          :label="$t('buy_button.sales_location_state')"
          :disabled="busy_location"
          item-title="name"
          item-value="code"
          variant="outlined"
          hide-details
        />
        <v-text-field
          v-if="needs_location_postal"
          v-model.trim="selected_postal"
          :label="$t('buy_button.sales_location_postal')"
          :disabled="busy_location"
          autocomplete="postal-code"
          maxlength="32"
          variant="outlined"
          hide-details
          @keydown.enter.prevent="confirmLocation"
        />
      </div>
      <div class="d-flex align-center flex-wrap ga-2 mt-2">
        <v-btn
          :disabled="!location_is_complete || location_is_saved"
          :loading="busy_location"
          variant="outlined"
          @click="confirmLocation"
        >{{ $t("buy_button.sales_location_use") }}</v-btn>
        <span v-if="location_is_saved" role="status" class="text-body-2">
          {{ $t("buy_button.sales_location_saved") }}
        </span>
      </div>
    </v-sheet>
    <div
      v-else-if="canBuy && has_product_locations_restriction"
      class="widget-buttons mx-n2 mx-sm-2 pa-1"
    >
      <v-sheet
        :color="buy_color"
        class="d-flex align-center position-relative border flex-grow-1 ma-1"
        dark
        style="padding: 0px 4px; border-radius: 12px"
      >
        <s-country-select
          v-model="selected_country"
          :filter="Object.keys(locations)"
          :no-country-name="$vuetify.display.xs"
          :style="$vuetify.display.xs ? 'max-width:80px' : ''"
          flat
          hide-details
          item-value="alpha2"
          :placeholder="$t('buy_button.sales_location_country')"
          persistent-placeholder
          rounded="lg"
          transparent
          variant="solo"
          @update:model-value="selected_postal = null"
        ></s-country-select>
        <v-autocomplete
          v-model="selected_postal"
          :disabled="!locations[selected_country]"
          :items="legacy_postal_codes"
          :no-data-text="$t('buy_button.zip_pin_not_available_msg')"
          :placeholder="$t('buy_button.zip_pin_placeholder')"
          bg-color="transparent"
          flat
          hide-details
          rounded="lg"
          variant="solo"
          @update:model-value="setMyLocation"
        >
          <template v-slot:prepend-inner>
            <span class="small me-2 single-line" style="line-height: normal"
              >{{ $t("buy_button.zip_pin_input") }}
            </span>
          </template>
        </v-autocomplete>

        <u-loading-progress v-if="busy_location"></u-loading-progress>
      </v-sheet>
    </div>

    <!-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Main Buy Button ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ -->

    <s-shop-buy-button
      v-if="has_buy_button"
      ref="buy_button"
      :service-capacity-limit="serviceCapacityLimit"
      v-intersect="onIntersect"
      :can-buy="canBuy"
      :class="{ disabled: hasVariants && !currentVariant }"
      :current-variant="currentVariant"
      :preferences="preferences"
      :prepare-service-inputs="prepareServiceInputs"
      :product="$product"
      :quick-buy-mode="quickBuyMode"
      :selected-subscription-price="selectedSubscriptionPrice"
      :vendor-product="selectedVendorProduct"
      class="mx-n2 mx-sm-2 widget-buttons mb-3 d-flex flex-column flex-grow-0"
      style="min-height: 72px"
    />

    <!-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ FILE:  Download list files dialog ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ -->

    <v-btn
      v-if="isFile && $product.buy_file"
      class="mx-n2 mx-sm-2 widget-buttons mt-2 mb-3 d-flex flex-column flex-grow-0"
      color="green"
      min-width="200"
      rounded
      size="x-large"
      @click="
        () => {
          files_show = true;
        }
      "
    >
      <v-icon class="me-2">cloud_download</v-icon>
      {{ $t("global.actions.download") }}
    </v-btn>

    <!-- █████████████████ Dialog > Files List █████████████████ -->
    <v-dialog
      v-if="isFile"
      v-model="files_show"
      fullscreen
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card>
        <v-card-title>
          <v-icon class="me-1" color="black">folder</v-icon>
          {{ $t("global.commons.files_list") }}
        </v-card-title>

        <v-card-text>
          <div class="widget-box mb-5">
            <v-list-subheader>
              <v-icon class="me-1" size="small">warning_amber</v-icon>
              After downloading files, check those with your antivirus.
            </v-list-subheader>

            <s-shop-product-files-list
              :files="$product.files"
              purchased
            ></s-shop-product-files-list>
          </div>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons">
            <v-btn size="x-large" variant="text" @click="files_show = false">
              <v-icon start>close</v-icon>
              {{ $t("global.actions.close") }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- █████████████████ Sticky But Button █████████████████ -->

    <div
      v-if="
        canBuy &&
        has_buy_button &&
        hssStickyButButton &&
        !($product.extra?.measurement && ['area', 'volume'].includes($product.price_input)) &&
        !(
          (
            $vuetify.display.mdAndDown && corresponding_basket_item
          ) /*Don't show in small screen if exist in cart!*/
        )
      "
      :class="{
        '-hide': isIntersecting || no_side_buy,
        '-in-cart': corresponding_basket_item,
      }"
      class="sticky-buy-widget border"
    >
      <div class="sticky-product">
        <v-avatar v-if="sticky_image" class="me-3" rounded size="64">
          <img
            :src="sticky_image"
            :style="{
              objectFit: $product?.style?.contain ? 'contain' : 'cover',
            }"
            alt="Product Image"
          />
        </v-avatar>
        <div class="sticky-content">
          <div class="sticky-title">{{ $product.title?.limitWords(10) }}</div>
          <div class="sticky-title-en">
            {{ $product.title_en?.limitWords(20) }}
          </div>
        </div>
      </div>
      <div class="sticky-action">
        <s-shop-buy-button
          :service-capacity-limit="serviceCapacityLimit"
          :can-buy="canBuy"
          :class="{ disabled: hasVariants && !currentVariant }"
          :current-variant="currentVariant"
          :preferences="preferences"
          :prepare-service-inputs="prepareServiceInputs"
          :product="$product"
          :quick-buy-mode="quickBuyMode"
          :selected-subscription-price="selectedSubscriptionPrice"
          :vendor-product="selectedVendorProduct"
          class="mx-2 widget-buttons mt-2 mb-3 d-flex flex-column flex-grow-0"
          style="min-height: 72px"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import SShopBuyButton from "../../../../storefront/product/button/SShopBuyButton.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import type { Product } from "@selldone/core-js/models/shop/product/product.model";
import SShopProductFilesList from "../../../../storefront/product/file/SShopProductFilesList.vue";
import SCountrySelect from "../../../../ui/country/select/SCountrySelect.vue";

export default {
  name: "SProductSectionBuyButton",
  components: { SCountrySelect, SShopProductFilesList, SShopBuyButton },
  inject: ["$shop", "$product"],
  props: {
    currentVariant: {},

    preferences: {},
    serviceCapacityLimit: { type: Number, default: null },

    canBuy: {
      type: Boolean,
      default: false,
    },

    hssStickyButButton: {
      type: Boolean,
      default: true,
    },

    selectedVendorProduct: {},
    prepareServiceInputs: Function,

    quickBuyMode: {
      // Show basket sidebar after add to cart
      required: false,
      type: Boolean,
      default: false,
    },

    // ▀▀▀▀▀▀▀▀▀ 🎗️ Subscription ▀▀▀▀▀▀▀▀▀

    selectedSubscriptionPrice: { type: Object },
  },

  data: () => ({
    // 🞇 File
    files_show: false,

    isIntersecting: true,
    no_side_buy: true,

    //-------------------------
    selected_country: null,
    selected_postal: null,
    selected_state: null,
    busy_location: false,
  }),

  computed: {
    sticky_image() {
      return this.getShopImagePath(
        this.currentVariant?.image
          ? this.currentVariant.image
          : this.$product.icon,
      );
    },

    has_buy_button() {
      return (
        (!this.isFile || !this.$product.buy_file) /*File not purchased yet!*/ &&
        (this.is_available_location || this.corresponding_basket_item)
      );
    },

    isFile() {
      return this.$product.type === ProductType.FILE.code;
    },

    hasVariants() {
      return this.$product.product_variants?.length > 0;
    },

    files() {
      return this.$product.files;
    },
    basket() {
      return this.getBasket(this.$product.type);
    },

    corresponding_basket_item() {
      if (!this.basket) return null;
      return this.basket.items?.find(
        (item) =>
          item.product_id === this.$product.id &&
          item.variant_id ===
            (this.currentVariant ? this.currentVariant.id : null),
      );
    },

    //━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ Product Locations ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    locations() {
      return this.$product?.locations;
    },
    legacy_postal_codes() {
      return this.locations?.[this.selected_country]?.map(String) ?? [];
    },
    location_rules(): Product.LocationRule[] {
      return this.$product?.location_rules ?? [];
    },
    has_location_rules() {
      return this.location_rules.length > 0;
    },
    has_product_locations_restriction() {
      return this.has_location_rules || Object.keys(this.locations ?? {}).length > 0;
    },
    country_location_rules() {
      return this.location_rules.filter((rule) => rule.country === this.selected_country);
    },
    location_states() {
      const country = this.$store.getters.getCountries?.find(
        (entry) => entry.alpha2 === this.selected_country,
      );
      return Array.isArray(country?.states) ? country.states : [];
    },
    needs_location_state() {
      return this.country_location_rules.some((rule) => rule.kind === "state");
    },
    needs_location_postal() {
      return !!this.locations?.[this.selected_country] || this.country_location_rules.some(
        (rule) => rule.kind === "postal" || rule.kind === "range" || rule.kind === "prefix",
      );
    },
    location_is_complete() {
      return !!this.selected_country &&
        (!this.needs_location_state || !!this.selected_state) &&
        (!this.needs_location_postal || !!this.selected_postal?.trim());
    },
    location_is_saved() {
      const location = this.basket?.receiver_info;
      return this.location_is_complete &&
        location?.country === this.selected_country &&
        (!this.needs_location_state || location.state_code === this.selected_state) &&
        (!this.needs_location_postal || location.postal === this.selected_postal);
    },
    is_available_location() {
      if (!this.has_product_locations_restriction) return true;
      if (this.busy_location) return false;
      if (this.has_location_rules) return this.location_is_saved;

      return this.legacy_postal_codes.includes(this.selected_postal) &&
        this.basket?.receiver_info?.country === this.selected_country &&
        this.basket?.receiver_info?.postal === this.selected_postal;
    },
    theme() {
      return this.$shop.theme;
    },
    buy_color() {
      return this.theme && this.theme.color_buy
        ? this.theme.color_buy
        : "#0061e0";
    },
  },
  watch: {
    $product() {
      this.init();
    },
    basket(basket, previous) {
      if (basket && !previous && !this.busy_location) this.init();
    },
  },
  created() {
    this.init();
  },
  methods: {
    onScroll() {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const scrollProgress = (scrollTop + windowHeight) / documentHeight;
      this.no_side_buy = scrollProgress >= 0.8 || scrollProgress < 0.2; // Prevent showing sidebar buy button at the beginning and end of the page.
    },

    init() {
      const location = this.basket?.receiver_info;
      this.selected_country = location?.country ?? null;
      this.selected_postal = location?.postal == null ? null : String(location.postal);
      this.selected_state = location?.state_code ?? null;

      if (!this.has_location_rules && !this.locations?.[this.selected_country]) {
        this.selected_country = Object.keys(this.locations ?? {})[0] ?? null;
        this.selected_postal = null;
      }
    },

    changeLocationCountry(country) {
      if (country === this.selected_country) return;
      this.selected_country = country;
      const location = this.basket?.receiver_info;
      this.selected_state = location?.country === country ? location.state_code ?? null : null;
      this.selected_postal = location?.country === country && location.postal != null
        ? String(location.postal)
        : null;
    },

    confirmLocation() {
      if (this.location_is_complete && !this.location_is_saved) this.setMyLocation();
    },

    setMyLocation() {
      if (!this.selected_country || this.busy_location) return;

      const isAdvanced = this.has_location_rules;
      const params = {
        country: this.selected_country,
        ...(!isAdvanced || this.needs_location_postal ? { postal: this.selected_postal } : {}),
        ...(isAdvanced && this.needs_location_state ? { state_code: this.selected_state } : {}),
      };
      this.busy_location = true;

      axios
        .post(
          window.XAPI.POST_SET_MY_LOCATION(this.$shop.name, this.$product.type),
          params,
        )
        .then(({ data }) => {
          if (!data.error) {
            if (data.basket) {
              this.setBasket(data.basket);
              this.init();
            }
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_location = false;
        });
    },

    //█████████████████████████████████████████████████████████████
    //―――――――――――――――――――――― External Function ▶ Buy ―――――――――――――――――――――
    //█████████████████████████████████████████████████████████████
    triggerBuyButton(count = 1) {
      this.$refs.buy_button?.physicalBuyAction(count);
    },

    onIntersect(isIntersecting) {
      this.isIntersecting = isIntersecting;
    },
  },
};
</script>

<style lang="scss" scoped>
.s-product-sales-location__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 8px;
}

.sticky-buy-widget {
  --max-width: 460px;
  --bottom: 8px;
  --right: 8px;

  position: fixed;
  right: var(--right);
  bottom: var(--bottom);
  width: var(--max-width);
  border-radius: 12px;
  background-color: #fff;
  padding: 8px;
  transition: all 0.3s;
  z-index: 999;
  max-width: calc(100% - 16px);

  @media screen and (max-width: 960px) {
    --bottom: 86px;
  }
  @media screen and (max-width: 460px) {
    --bottom: 0;
    --right: 0;
    max-width: 100%;
    border-radius: 0;
  }

  &.-hide {
    --bottom: 0;
    transform: translateY(calc(100% + 24px));
  }

  &.-in-cart {
    --bottom: 52px; // Green strip!
    transform: translateX(90%);

    &:hover {
      transform: translateX(0);
    }

    &.-hide {
      --bottom: 0;
      transform: translateX(90%) translateY(calc(100% + 24px));
    }
  }

  .sticky-product {
    display: flex;
    align-items: center;

    .sticky-content {
      flex-grow: 1;

      .sticky-title {
        font-weight: 600;
        margin: 6px 0;
      }

      .sticky-title-en {
        opacity: 0.7;
      }
    }
  }
}
</style>
