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
  <div>
    <v-row
      align="center"
      class="s--shop-basket-item"
      dense
      justify="start"
      no-gutters
    >
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Product Info ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <v-col class="text-start px-2" cols="12" sm="5" :md="smallWidth ? 5 : 6">
        <router-link
          :to="{
            name: window.$storefront.routes.PRODUCT_PAGE,
            params: { product_id: basketItem.product_id },
          }"
          title="See product details"
        >
          <v-sheet
            class="pa-1 overflow-hidden d-inline-block me-2 float-start"
            rounded="lg"
            color="#eee"
          >
            <v-img
              :src="
                product?.icon
                  ? getShopImagePath(
                      variant?.image ? variant.image : product.icon,
                      128,
                    )
                  : getProductImage(basketItem.product_id)
              "
              aspect-ratio="1"
              class="pp rounded-lg border elevation-3 bg-white hover-scale-tiny"
              height="84px"
              min-height="42px"
              min-width="42px"
              width="84px"
            />
          </v-sheet>
        </router-link>

        <router-link
          :to="{
            name: window.$storefront.routes.PRODUCT_PAGE,
            params: { product_id: basketItem.product_id },
          }"
          class="shop-item-title"
          title="See product details"
        >
          {{ product.title?.limitWords(12) }}

          <v-icon
            v-if="!product.original"
            :title="$t('global.commons.fake')"
            class="ms-1"
            color="red"
            >new_releases
          </v-icon>
        </router-link>
        <small class="d-block single-line"> {{ product.title_en?.limitWords(18) }}</small>
        <small v-if="basketItem.vendor?.name" class="d-block">{{ basketItem.vendor.name }}</small>
        <p class="mini-info">
          <!-- ▂▂▂▂▂▂▂▂▂▂▂ volume ▂▂▂▂▂▂▂▂▂▂▂ -->
          <span v-if="product.price_input === 'volume'"
            >{{ preferences?.dim_1 }} 🞬 {{ preferences?.dim_2 }} 🞬
            {{ preferences?.dim_3
            }}{{
              product.unit ? product.unit : $t("basket_items.items_unit")
            }}</span
          >
          <!-- ▂▂▂▂▂▂▂▂▂▂▂ area ▂▂▂▂▂▂▂▂▂▂▂ -->
          <span v-else-if="product.price_input === 'area'"
            >{{ preferences?.dim_1 }} 🞬 {{ preferences?.dim_2 }}
            {{
              product.unit ? product.unit : $t("basket_items.items_unit")
            }}</span
          >
          <!-- ▂▂▂▂▂▂▂▂▂▂▂ default ▂▂▂▂▂▂▂▂▂▂▂ -->
          <span v-else
            >{{ basketItem.count }}
            {{
              product.unit ? product.unit : $t("basket_items.items_unit")
            }}</span
          >

          <span v-if="lead_time > 0" class="mx-2">
            <i class="fas fa-hourglass small" />
            {{ lead_time }} {{ $t("basket_items.lead_unit") }}</span
          >
        </p>

        <variant-item-view-micro v-if="variant" :product-variant="variant" />

        <template v-if="hasValuationChoices">
          <small v-if="valuationSummary.length" class="d-block mt-1 text-medium-emphasis">
            {{ valuationSummary.join(' · ') }}
          </small>
          <v-btn
            ref="editValuationButton"
            variant="text"
            prepend-icon="edit"
            size="small"
            class="mt-1"
            :disabled="busy || busy_delete"
            @click="openValuationEditor"
          >
            {{ $t('basket_items.edit_add_ons') }}
          </v-btn>
        </template>

        <p v-if="offer" class="offer">
          <v-icon class="me-1" color="#00a89a" size="small"
            >fa:fas fa-gift
          </v-icon>
          <span v-if="offer.percent !== 100">{{
            $t("basket_items.offer", {
              count: basketItem.offer_count,
              percent: offer.percent,
            })
          }}</span>
          <span v-else>{{
            $t("basket_items.offer_free", { count: basketItem.offer_count })
          }}</span>
        </p>
      </v-col>

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Price ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <v-col cols="6" sm="3" :md="smallWidth ? 3 : 3">
        <p v-if="basketItem.dis" class="discount-value">
          <u-price
            :amount="
              getBasketItemSumPriceDiscount($shop, basketItem) *
              basketItem.count
            "
            line-through
          ></u-price>
        </p>
        <p class="shop-item-price m-0">
          <u-price
            :amount="
              getBasketItemPrice($shop, basketItem) * basketItem.count -
              basketItem.offer_amount
            "
          ></u-price>
          <small v-if="subscription_price">/{{ subscription_period }}</small>
        </p>
        <div v-if="basketItem.cross_dis">
          <v-chip
            :title="$t('basket_page.cross_selling_discount')"
            color="green"
            label
            size="small"
            variant="flat"
          >
            <v-icon size="small" start>whatshot</v-icon>
            <u-price :amount="-basketItem.cross_dis"></u-price>
          </v-chip>
        </div>

        <v-col v-if="Math.abs(price_error_percent) > 0.01">
          <p class="m-1 text-muted small">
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
            color="#8BC34A"
            icon
            variant="text"
            @click="spinnerSelectAction(basketItem.count)"
          >
            <v-icon>check</v-icon>
          </v-btn>
          <v-btn
            class="mx-1"
            color="#C2185B"
            icon
            variant="text"
            @click="spinnerSelectAction(0)"
          >
            <v-icon>close</v-icon>
          </v-btn>
        </v-col>
      </v-col>

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Count ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <v-col cols="6" sm="4" :md="smallWidth ? 4 : 3">
        <s-shop-basket-item-count-select
          v-model="basketItem.count"
          :disabled="['area', 'volume'].includes(product.price_input)"
          :loading="busy"
          :loading-delete="busy_delete"
          :max="available_quantity"
          :min="product?.limit_min ? product?.limit_min : 0"
          :unit="product.unit"
          background-color="#111"
          class="my-1"
          dark
          flat
          :decimal="product?.unit_float ? 3 : 0"
          has-delete
          variant="solo"
          @change="(count) => spinnerSelectAction(count)"
          @click:delete="buyRemoveAction()"
        ></s-shop-basket-item-count-select>

        <s-shop-basket-item-tax-info
          v-if="basketItem.tax"
          :currency="basketItem.currency"
          :tax="basketItem.tax"
          class="s--shop-basket-item-tax-under-count"
        />

        <p
          v-if="basketItem.count > available_quantity"
          class="m-1 text-danger small"
        ></p>
      </v-col>
    </v-row>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Service Form ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

    <s-product-service-form
      :basket="getBasket(product.type)"
      :product="product"
    ></s-product-service-form>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Product Input Form ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

    <basket-item-user-message-form
      :basket="getBasket(product.type)"
      :product="product"
      :variant-id="basketItem.variant_id"
      :basket-item-id="basketItem.id"
    ></basket-item-user-message-form>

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
  </div>
</template>

<script lang="ts">
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import BasketItemUserMessageForm from "../../../storefront/order/product-input/BasketItemUserMessageForm.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import SShopBasketItemCountSelect from "./SShopBasketItemCountSelect.vue";
import SProductServiceForm from "../../../storefront/product/service/form/SProductServiceForm.vue";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import UNumberInput from "@selldone/components-vue/ui/number/input/UNumberInput.vue";
import SShopBasketItemTaxInfo from "./SShopBasketItemTaxInfo.vue";
import SProductSectionValuation from "../../product/section/valuation/SProductSectionValuation.vue";

export default {
  name: "SShopBasketItem",
  mixins: [CurrencyMixin, ProductMixin],
  components: {
    SProductSectionValuation,
    SShopBasketItemTaxInfo,
    UNumberInput,
    SProductServiceForm,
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
    };
  },
  computed: {
    product() {
      return this.basketItem.product;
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
      // File:
      if (this.product.type === ProductType.FILE.code) return 1;
      // Subscription:
      if (this.product.type === ProductType.SUBSCRIPTION.code) return 999;

      let N = this.product.quantity;

      let found_variant_original = this.variant;
      if (found_variant_original) {
        N = found_variant_original.quantity;
      }

      return N;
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
        this.product.type === ProductType.SERVICE.code &&
        this.product.outputs &&
        ServiceTypes[this.product.outputs.type]?.form.includes("booking")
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
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */

.s--shop-basket-item {
  text-align: center;
  font-weight: 400;
  position: relative;

  //  margin: 2px 0px 10px 0px;
  padding: 6px 12px;
  min-height: 88px;

  &:hover {
    background: #fafafa;
  }

  .shop-item-title {
    display: block;
    margin: 0;
    min-height: 2em;
    cursor: pointer;
    font-weight: 500;
    color: currentColor;

    &:hover {
      // font-weight: bolder;
      text-decoration: underline !important;
    }
  }

  .mini-info {
    font-size: 0.9em;
    color: #6c757d;
    margin: 0;
  }

  .shop-item-price {
    font-size: 1.2rem;
    font-weight: 500;
  }

  .select-order-count {
    margin-top: 8px;
    margin-left: auto;
    margin-right: auto;
    max-width: 160px;
    font-size: 20px;
  }

  .options {
    margin: 8px 6px;
    font-size: 16px;
  }

  .discount-value {
    color: #666;
  }

  .offer {
    color: #00a89a;
    font-size: 0.9rem;
    font-weight: 500;

    i {
      vertical-align: baseline;
    }
  }
}

.s--shop-basket-item-tax-under-count {
  max-width: 160px;
  margin: 4px auto 0;
  text-align: start;
}
</style>
