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
  <s-shop-basket-row
    v-if="product"
    :product="product"
    :image="variant?.image"
    :to="{ name: window.$storefront.routes.PRODUCT_PAGE, params: { product_id: basketItem.product_id } }"
    class="s--shop-basket-item"
    :class="{ 'pa-3': smallWidth }"
  >
    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Product Info ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <template #meta>
      <small v-if="basketItem.vendor?.name">{{ basketItem.vendor.name }}</small>
      <variant-item-view-micro v-if="variant" :product-variant="variant" />
      <small v-if="['volume', 'area'].includes(product.price_input)">
        {{ preferences?.dim_1 }} × {{ preferences?.dim_2 }}<template v-if="product.price_input === 'volume'"> × {{ preferences?.dim_3 }}</template>
        {{ preferences?.dim_unit || product.unit || $t('basket_items.items_unit') }}
      </small>
      <small v-if="hasValuationChoices && valuationSummary.length">{{ valuationSummary.join(' · ') }}</small>
    </template>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Price ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <template #price>
      <div class="s-cart-item__amount">
        <span v-if="isServiceProduct && product.pricing === 'AGREEMENT' && !getBasketItemPrice($shop, basketItem)">{{ $t('global.service.cart.price_on_request') }}</span>
        <u-price v-else :amount="getBasketItemPrice($shop, basketItem) * basketItem.count - (basketItem.offer_amount || 0)" />
        <small v-if="subscription_price">/{{ subscription_period }}</small>
      </div>
      <u-price v-if="basketItem.dis" class="s-cart-item__discount"
        :amount="getBasketItemSumPriceDiscount($shop, basketItem) * basketItem.count" line-through />
      <div v-if="basketItem.cross_dis">
        <v-chip :title="$t('basket_page.cross_selling_discount')" color="success" label size="small" variant="tonal">
          <v-icon size="small" start>whatshot</v-icon>
          <u-price :amount="-basketItem.cross_dis" />
        </v-chip>
      </div>
      <div v-if="Math.abs(price_error_percent) > 0.01" class="s-cart-item__price-change">
        <p class="ma-0 text-medium-emphasis text-caption">
          {{ $t("basket_items.price_changed") }}<br />

          <u-price
            :amount="current_item_price"
            class="font-weight-medium"
          ></u-price>
          <!-- Change percent labels -->
          <v-chip
            v-if="price_error_percent > 1"
            class="mx-2 p-1"
            color="red"
            label
            size="x-small"
            variant="flat"
          >
            <v-icon size="small">arrow_drop_up</v-icon>
            {{ numeralFormat(price_error_percent, "0,0") }}%
          </v-chip>
          <v-chip
            v-if="price_error_percent < -1"
            class="mx-2 p-1"
            color="green"
            label
            size="x-small"
            variant="flat"
          >
            <v-icon size="small">arrow_drop_down</v-icon>
            {{ numeralFormat(price_error_percent, "0,0") }}%
          </v-chip>
        </p>
        <v-btn
          class="mx-1"
          color="success"
          :aria-label="$t('global.actions.accept')"
          :disabled="isServiceProduct && (serviceSaving || busy || busy_delete)"
          icon
          variant="text"
          @click="spinnerSelectAction(basketItem.count)"
        >
          <v-icon>check</v-icon>
        </v-btn>
        <v-btn
          class="mx-1"
          color="error"
          :aria-label="$t('global.commons.remove_item')"
          :disabled="isServiceProduct && (serviceSaving || busy || busy_delete)"
          icon
          variant="text"
          @click="spinnerSelectAction(0)"
        >
          <v-icon>close</v-icon>
        </v-btn>
      </div>
    </template>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Product Input Form ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <s-product-service-form
      v-if="isServiceProduct"
      :basket="getBasket(product.type)"
      :basket-item-id="basketItem.id"
      :product="product"
      :inert="busy || busy_delete || undefined"
      live-capacity cart-view modern
      @saving="serviceSaving = $event"
      @capacity-limit="serviceCapacityLimit = $event"
    />
    <basket-item-user-message-form
      :basket="getBasket(product.type)"
      :product="product"
      :variant-id="basketItem.variant_id"
      :basket-item-id="basketItem.id"
      modern
    />

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Count ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <template #actions>
      <div class="s-cart-item__details">
        <span v-if="stockStatus" class="s-cart-item__stock" :class="{ 's-cart-item__stock--short': !stockStatus.enough }">
          <package-check v-if="stockStatus.enough" :size="14" :stroke-width="1.75" aria-hidden="true" />
          <package-x v-else :size="14" :stroke-width="1.75" aria-hidden="true" />
          {{ $t(stockStatus.label) }}
        </span>
        <span v-if="basketItem.count !== 1 && getBasketItemPrice($shop, basketItem)">
          {{ basketItem.count }} {{ product.unit }} × <u-price :amount="getBasketItemPrice($shop, basketItem)" />
        </span>
        <span v-if="lead_time > 0" class="s-cart-item__detail"><clock-3 :size="14" :stroke-width="1.75" aria-hidden="true" />
          {{ lead_time }} {{ $t('basket_items.lead_unit') }}
        </span>
        <span v-if="offer" class="s-cart-item__detail"><gift :size="14" :stroke-width="1.75" aria-hidden="true" />
          {{ $t(offer.percent === 100 ? 'basket_items.offer_free' : 'basket_items.offer', { count: basketItem.offer_count, percent: offer.percent }) }}
        </span>
        <v-btn v-if="hasValuationChoices" ref="editValuationButton" variant="text"
          prepend-icon="edit" size="small" :disabled="busy || busy_delete" @click="openValuationEditor">
          {{ $t('basket_items.edit_add_ons') }}
        </v-btn>
      </div>
      <div class="s-cart-item__controls">
        <s-shop-basket-item-count-select
          :model-value="basketItem.count"
          @update:model-value="(count) => { if (!isServiceProduct) basketItem.count = count }"
          :stepper="isServiceProduct"
          :show-stock-warning="!stockStatus"
          :pending="isServiceProduct && serviceSaving"
          :disabled="managedCapacity ? available_quantity < Math.max(1, minimumCount) : ['area', 'volume'].includes(product.price_input)"
          :loading="busy"
          :loading-delete="busy_delete"
          :max="available_quantity"
          :min="minimumCount"
          :unit="product.unit"
          background-color="#1a2225"
          class="s-cart-item__quantity"
          dense
          dark
          flat
          :decimal="preferences?.dim_unit ? 4 : (product?.unit_float && !managedCapacity ? 3 : 0)"
          has-delete
          variant="solo"
          @change="(count) => spinnerSelectAction(count)"
          @click:delete="buyRemoveAction()"
        ></s-shop-basket-item-count-select>

        <s-shop-basket-item-tax-info
          v-if="basketItem.tax"
          :currency="basketItem.currency"
          :tax="basketItem.tax"
          align-end
          dense
        />
      </div>
    </template>
    <v-dialog
      v-if="editPreferences"
      :model-value="true"
      :persistent="savingValuation"
      max-width="520"
      scrollable
      @update:model-value="(open) => !open && closeValuationEditor()"
    >
      <v-card>
        <v-card-title>{{ $t('basket_items.edit_add_ons') }}</v-card-title>
        <v-card-text>
          <s-product-section-valuation
            ref="valuationEditor"
            :product="product"
            :current-variant="variant"
            :preferences="editPreferences"
            :corresponding-basket-item="basketItem"
            manual-save
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="savingValuation" @click="closeValuationEditor">
            {{ $t('global.actions.cancel') }}
          </v-btn>
          <v-btn color="primary" variant="flat" :loading="savingValuation" @click="saveValuationEditor">
            {{ $t('global.actions.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </s-shop-basket-row>
</template>

<script lang="ts">
import { Clock3, Gift, PackageCheck, PackageX } from "@lucide/vue";
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import BasketItemUserMessageForm from "../../../storefront/order/product-input/BasketItemUserMessageForm.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import SShopBasketItemCountSelect from "./SShopBasketItemCountSelect.vue";
import SProductServiceForm from "../../../storefront/product/service/form/SProductServiceForm.vue";
import SShopBasketRow from "./SShopBasketRow.vue";
import { getServiceQuantityLimit } from "../../product/service/service-appointment";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import SShopBasketItemTaxInfo from "./SShopBasketItemTaxInfo.vue";
import SProductSectionValuation from "../../product/section/valuation/SProductSectionValuation.vue";

export default {
  name: "SShopBasketItem",
  mixins: [CurrencyMixin, ProductMixin],
  components: {
    Clock3,
    Gift,
    PackageCheck,
    PackageX,
    SProductSectionValuation,
    SShopBasketItemTaxInfo,
    SProductServiceForm,
    SShopBasketRow,
    SShopBasketItemCountSelect,
    BasketItemUserMessageForm,
    VariantItemViewMicro,
  },
  inject: ["$shop"],
  props: {
    basketItem: {
      required: true,
      type: Object,
    },
    smallWidth: Boolean,
  },

  data: function () {
    return {
      busy: false,
      busy_delete: false,
      editPreferences: null,
      savingValuation: false,
      serviceCapacityLimit: null,
      serviceSaving: false,
    };
  },
  computed: {
    product() {
      return this.basketItem.product;
    },
    isServiceProduct() {
      return this.product?.type === ProductType.SERVICE.code;
    },
    managedCapacity() {
      return this.isServiceProduct && !!this.product.outputs?.capacity;
    },
    minimumCount() {
      const minimum = this.product.limit_min || 0;
      return this.managedCapacity ? Math.ceil(minimum) : minimum;
    },
    variant() {
      return this.basketItem.variant;
    },
    vendor_product() {
      return this.basketItem.vendor_product;
    },

    preferences() {
      return this.basketItem.preferences;
    },
    hasValuationChoices() {
      return this.product.type === ProductType.PHYSICAL.code &&
        this.product.price_input === "custom" && !!this.product.valuation?.structure?.length;
    },
    valuationSummary() {
      const values = this.preferences?.valuation;
      if (!values) return [];
      return this.product.valuation.structure.flatMap((field) => {
        if (field.type === "file") return [];
        const value = values[field.name];
        if (field.type === "switch") {
          return [true, 1, "1", "true"].includes(value) ? [field.title] : [];
        }
        if (value == null || value === "" || (Array.isArray(value) && !value.length)) return [];
        return [`${field.title}: ${Array.isArray(value) ? value.join(", ") : value}`];
      });
    },

    extra_pricing() {
      return this.basketItem.extra_pricing;
    },
    subscription_price() {
      return this.basketItem.subscription_price;
    },

    offer() {
      return this.basketItem.offer;
    },

    available_quantity() {
      if (this.managedCapacity) return getServiceQuantityLimit(this.product, this.vendor_product, this.serviceCapacityLimit);
      // File:
      if (this.product.type === ProductType.FILE.code) return 1;
      // Subscription:
      if (this.product.type === ProductType.SUBSCRIPTION.code) return 999;

      if (this.vendor_product || this.basketItem.vendor_product_id) return this.vendor_product?.quantity;
      if (this.variant || this.basketItem.variant_id) return this.variant?.quantity;
      return this.product.quantity;
    },
    stockStatus() {
      if (this.product.type !== ProductType.PHYSICAL.code || this.available_quantity == null) return null;
      const quantity = Number(this.available_quantity);
      if (!Number.isFinite(quantity) || this.available_quantity === "") return null;
      if (quantity <= 0) return { enough: false, label: "global.commons.out_of_stock" };
      if (quantity < this.basketItem.count) return { enough: false, label: "global.commons.not_in_stock" };
      return { enough: true, label: "global.variant_filter.only_available" };
    },

    current_item_price() {
      // ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀
      if (this.basketItem.vendor_product) {
        return this.CalcPriceProductCurrentCurrency(
          this.$shop,
          this.basketItem.vendor_product,
          null,
          this.preferences,
          this.product.valuation,
          this.subscription_price,
          this.extra_pricing, // 🌸 Add extra pricing 🌸
        );
      }

      return this.CalcPriceProductCurrentCurrency(
        this.$shop,
        this.product,
        this.variant,
        this.preferences,
        this.product.valuation,
        this.subscription_price,
        this.extra_pricing, // 🌸 Add extra pricing 🌸
      );
    },

    price_error_percent() {
      if (this.is_booking) return 0; // Does not work for service!

      const old_price = this.getBasketItemPrice(this.$shop, this.basketItem);
      return (
        (100 * (this.current_item_price - old_price)) / (0.00001 + old_price)
      );
    },

    subscription_period() {
      return (
        this.subscription_price &&
        this.$t(BillingPeriod[this.subscription_price.period]?.title)
      );
    },

    is_booking() {
      return (
        this.isServiceProduct &&
        this.product.outputs &&
        ServiceTypes[this.product.outputs.type]?.form?.includes("booking")
      );
    },

    lead_time() {
      return this.leadProduct(this.product, this.variant, this.vendor_product);
    },
  },
  methods: {
    openValuationEditor() {
      const draft = this.preferences && !Array.isArray(this.preferences)
        ? JSON.parse(JSON.stringify(this.preferences))
        : {};
      if (!draft.valuation || Array.isArray(draft.valuation)) draft.valuation = {};
      this.editPreferences = draft;
    },
    closeValuationEditor() {
      if (this.savingValuation) return;
      this.editPreferences = null;
      this.$nextTick(() => this.$refs.editValuationButton?.$el?.focus());
    },
    async saveValuationEditor() {
      if (this.savingValuation) return;
      this.savingValuation = true;
      let saved;
      try {
        saved = await this.$refs.valuationEditor.saveBasketItemPreferences();
      } finally {
        this.savingValuation = false;
      }
      if (saved) this.closeValuationEditor();
    },
    spinnerSelectAction(count) {
      //console.log('spinnerSelectAction',count)
      if (count) {
        this.buyAddAction(count);
      } else {
        this.buyRemoveAction();
      }
    },

    buyAddAction(count) {
      this.busy = true;
      this.AddToBasket(
        this.$shop.name,
        this.product,
        this.variant,
        count,
        (error) => {
          this.busy = false;
        },
        (basket) => {
          this.busy = false;
        },
        this.hasValuationChoices ? null : this.preferences, // Other order types, including services, use preferences here.
        this.basketItem.vendor_product, // 🟣 Marketplace 🟣
        this.subscription_price, // 🎗️ Subscription
        this.basketItem.id,
      );
    },

    buyRemoveAction() {
      this.busy_delete = true;

      let variant_id = this.variant ? this.basketItem.variant_id : null;

      this.RemoveFromBasket(
        this.basketItem.product_id,
        variant_id,
        (error) => {
          this.busy_delete = false;
        },
        (basket) => {
          this.busy_delete = false;
        },
        this.basketItem.id,
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.s-cart-item {
  &__amount { font-size: 15px; font-weight: 650; }
  &__amount > .u--price { font-weight: inherit; }
  &__amount small, &__discount, &__details { color: var(--cart-row-muted); }
  &__amount small, &__discount { font-size: 11.5px; font-weight: 450; }
  &__details {
    display: flex;
    flex: 1 1 120px;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px 12px;
    font-size: 12px;
    line-height: 1.45;
    min-width: 0;
    overflow-wrap: anywhere;
    &:empty { display: none; }
  }
  &__detail, &__stock {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    svg { flex: 0 0 auto; }
  }
  &__stock {
    svg { color: light-dark(#167762, #79cbb8); }
    &--short svg { color: rgb(var(--v-theme-error)); }
  }
  &__controls {
    min-width: 0;
    max-width: 100%;
    margin-inline-start: auto;
  }
  &__quantity { width: fit-content; max-width: 100%; margin-inline-start: auto; }
  &__price-change { margin-block-start: 4px; }
}
</style>
