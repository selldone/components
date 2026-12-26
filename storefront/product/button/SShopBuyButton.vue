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
  <!--
  █████████████████████████████████████████████████████████████
  ――――――――――――― Buy ▶ 🎗️ Subscribe ――――――――――――
  █████████████████████████████████████████████████████████████
  -->
  <s-shop-subscribe-button
    v-if="isSubscription && !isCartSubscriptionMode"
    :product="product"
    :selected-subscription-price="selectedSubscriptionPrice"
    :vendor-product="vendorProduct"
  >
  </s-shop-subscribe-button>

  <!--
  █████████████████████████████████████████████████████████████
  ―――――――――――――――― Buy ▶ Normal ―――――――――――――
  █████████████████████████████████████████████████████████████
  -->
  <div
    v-else
    class="position-relative px-1"
    :class="{ 's--shop-measured-buy': measurement && quantity && canBuy }"
    style="min-height: 65px"
  >
    <!-- 🞇 Loading -->

    <u-loading-ellipsis
      v-show="
        busy && !measurement &&
        selected_order_count <= 1 /*Show loading for first action!*/
      "
      class="ma-auto"
      height="50px"
    />

    <!-- 🞇 Finished -->

    <v-btn
      v-if="!quantity && !busy && !(managedCapacity && serviceCapacityLimit === 0)"
      :class="{ 'waiting-mode': forAvailable }"
      :color="forAvailable ? default_color : '#eee'"
      class="s--shop-buy-button px-2"
      min-width="220"
      rounded
      v-bind="
        window.ExternalWidget
          ? {
              href: ShopURLs.GetProductLink(shop, product.id),
              target: '_blank',
            }
          : {}
      "
      variant="flat"
      @click.stop="
        forAvailable
          ? delete_from_waiting_when_available()
          : put_to_waiting_when_available()
      "
    >
      <img
        class="ms-2"
        src="../../../assets/icons/available-notify.svg"
        width="28"
        alt="Available Notify"
      />
      <span v-if="forAvailable" class="mx-2">
        {{ $t("buy_button.waiting_for_availability") }}
      </span>
      <span v-else class="mx-2">
        {{ $t("buy_button.inform_me_when_available") }}
      </span>
    </v-btn>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Save notification ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <v-slide-y-reverse-transition>
      <div v-if="show_success_save">
        <v-sheet
          :color="default_color"
          dark
          style="
            border-radius: 6px;
            position: absolute;
            top: -6px;
            left: 50%;
            transform: translate(-50%, -50%);
            padding: 2px 12px;
          "
        >
          <v-icon class="me-1" size="small">check_circle</v-icon>
          {{ $t("global.commons.saved") }}
        </v-sheet>
      </div>
    </v-slide-y-reverse-transition>
    <!--
      █████████████████████████████████████████████████████████████
      ――――――――――――――――――――――― Buy ▶ Change quantity ―――――――――――――――――――――
      █████████████████████████████████████████████████████████████
      -->
    <div v-if="measurement && quantity && canBuy" class="s--shop-measurement text-start">
      <!-- Match the quantity control without clamping a customer's cut while typing. -->
      <div class="s--shop-measurement__fields" :class="{ '-volume': volume_mode }">
        <v-text-field
          v-for="field in dimensionFields"
          :key="field.key"
          v-model="sizes[field.key]"
          class="select-order-count center-input"
          :bg-color="default_color"
          :label="$t('global.commons.' + field.axis) + ' (' + measurement.unit + ')'"
          :hint="field.hint"
          :error-messages="field.error"
          :aria-invalid="!!field.error"
          :disabled="busy"
          inputmode="decimal"
          variant="solo"
          rounded="lg"
          flat
          required
          clearable
          persistent-hint
          hide-details="auto"
        >
          <template #message="{ message }">
            <v-icon v-if="field.error" color="error" size="16" class="me-1">error_outline</v-icon>
            <bdi :dir="field.error ? 'auto' : 'ltr'">{{ message }}</bdi>
          </template>
        </v-text-field>
      </div>
      <div class="s--shop-measurement__summary text-body-2 mt-2" role="status" aria-live="polite" aria-atomic="true">
        <div>
          <div v-if="measuredCount" class="font-weight-bold">
            {{ $t("buy_button.measured", { count: measuredCount, unit: area_mode ? 'm²' : 'm³' }) }}
          </div>
          <div v-else-if="dimensionFields.every((field) => field.valid)">
            {{ $t("buy_button.size_unavailable") }}
          </div>
          <div v-else-if="dimensionFields.some((field) => field.error)">
            {{ $t("buy_button.check_dimensions") }}
          </div>
          <div v-else>
            {{ $t(volume_mode ? "buy_button.enter_volume" : "buy_button.enter_area") }}
          </div>
          <div v-if="billingMinimum" class="text-caption">
            {{ $t("buy_button.minimum_size", { count: billingMinimum, unit: area_mode ? 'm²' : 'm³' }) }}
          </div>
        </div>
        <div class="ms-auto text-end">
          <div class="text-caption">{{ $t("buy_button.estimated_total") }}</div>
          <u-price v-if="measuredTotal !== null" :amount="measuredTotal" class="text-h6 font-weight-bold" />
          <span v-else class="text-h6">—</span>
        </div>
      </div>
      <v-btn v-if="find_existed_in_basket" :disabled="!measuredCount || !sizeChanged" :loading="busy"
        :color="default_color" block rounded class="s--shop-buy-button mt-3 mx-0" @click.stop="physicalBuyAction()">
        {{ $t("buy_button.update_size") }}
      </v-btn>
    </div>
    <template
      v-else-if="
        quantity &&
        find_existed_in_basket &&
        (!busy /*!default_mode && changed to number input!*/ ||
          selected_order_count >
            1) /* Do not show loading in custom pricing input modes*/
      "
    >
      <!-- ―――――――――――――― 🞇 Price input: Default / Custom ―――――――――――――― -->
      <div v-if="isService" class="s-service-count">
        <strong>{{ $t('buy_button.quantity_in_basket') }}</strong>
        <s-shop-basket-item-count-select
          stepper has-delete
          :model-value="find_existed_in_basket.count"
          :min="product.limit_min || 0"
          :max="Math.min(quantity, product.limit_max || Infinity)"
          :decimal="unit_float ? 3 : 0"
          :unit="product.unit"
          :pending="busy || lock"
          :disabled="awaitingSlotCapacity"
          @change="changeServiceCount"
          @click:delete="buyRemoveAction"
        />
      </div>
      <u-number-input
        v-else-if="default_mode || custom_mode"
        v-model="selected_order_count"
        :background-color="default_color"
        :items="order_counts"
        :label="$t('buy_button.quantity_in_basket')"
        :max="quantity"
        :placeholder="$t('buy_button.quantity')"
        class="extendable select-order-count"
        clearable
        dark
        flat
        :decimal="unit_float?3:0"
        hide-details
        hot-update-mode
        rounded="lg"
        variant="solo"
        @change="lock ? undefined : debounceSpinnerSelectAction()"
        @clear="buyRemoveAction"
      >
      </u-number-input>

      <!-- ―――――――――――――― 🞇 Price input: Area / Volume ―――――――――――――― -->

      <div v-else-if="area_mode || volume_mode" class="d-flex align-center">
        <u-number-input
          v-model="dim_1"
          :background-color="default_color"
          :color="default_color"
          :label="$t('global.commons.width')"
          :placeholder="$t('buy_button.quantity')"
          class="extendable select-order-count"
          clearable
          dark
          flat
          :decimal="unit_float?3:0"
          hide-details
          hot-update-mode
          rounded="lg"
          variant="solo"
          @blur="calculatorCall"
          @change="lock ? undefined : calculatorCall()"
        >
        </u-number-input>
        <u-number-input
          v-model="dim_2"
          :background-color="default_color"
          :color="default_color"
          :label="$t('global.commons.length')"
          :placeholder="$t('buy_button.quantity')"
          class="extendable select-order-count"
          clearable
          dark
          flat
          :decimal="unit_float?3:0"
          hide-details
          hot-update-mode
          rounded="lg"
          variant="solo"
          @blur="calculatorCall"
          @change="lock ? undefined : calculatorCall()"
        >
        </u-number-input>

        <u-number-input
          v-if="volume_mode"
          v-model="dim_3"
          :background-color="default_color"
          :color="default_color"
          :label="$t('global.commons.height')"
          :placeholder="$t('buy_button.quantity')"
          class="extendable select-order-count"
          clearable
          dark
          flat
          :decimal="unit_float?3:0"
          hide-details
          hot-update-mode
          rounded="lg"
          variant="solo"
          @blur="calculatorCall"
          @change="lock ? undefined : calculatorCall()"
        >
        </u-number-input>
      </div>
    </template>

    <!--
  █████████████████████████████████████████████████████████████
  ―――――――――――――――――――――――― Buy ▶ First action ―――――――――――――――――――――――
  █████████████████████████████████████████████████████████████
  -->
    <!-- Add to basket Button -->

    <v-btn
      v-if="canBuy && quantity && (!busy || measurement) && !find_existed_in_basket"
      :loading="busy"
      :color="default_color"
      class="s--shop-buy-button"
      :min-width="measurement ? 0 : 220"
      rounded
      v-bind="
        window.ExternalWidget
          ? { href: ShopURLs.GetProductLink(shop, product.id), target: '' }
          : {}
      "
      :disabled="awaitingSlotCapacity || (managedCapacity && quantity < minimumServiceCount) || (!!measurement && !measuredCount && !window.ExternalWidget)"
      @click.stop="physicalBuyAction(managedCapacity ? minimumServiceCount : 1, true)"
    >
      <v-icon v-if="action_icon" class="me-2"> {{ action_icon }}</v-icon>
      {{ action_text }}
    </v-btn>

    <!--
█████████████████████████████████████████████████████████████
―――――――――――――――――――――――― External ▶ Second  Call to Action ―――――――――――――――――――――――
█████████████████████████████████████████████████████████████
-->
    <s-product-external-button :product="product"></s-product-external-button>
  </div>
</template>

<script lang="ts">
import { getServiceQuantityLimit } from "../service/service-appointment";
import SShopBasketItemCountSelect from "../../order/basket/SShopBasketItemCountSelect.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import ULoadingEllipsis from "../../../ui/loading/ellipsis/ULoadingEllipsis.vue";
import { GtagEcommerce } from "../../../plugins/gtag/GtagEcommerce";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { BusinessModel } from "@selldone/core-js/enums/shop/BusinessModel";
import UNumberInput from "../../../ui/number/input/UNumberInput.vue";
import SShopSubscribeButton from "./SShopSubscribeButton.vue";
import { SubscriptionMode } from "@selldone/core-js/enums/subscription/SubscriptionMode";
import { BasketHelper } from "@selldone/core-js/helper/shop/BasketHelper";
import { ExtraPricingHelper } from "@selldone/core-js/helper/shop/ExtraPricingHelper";
import { NumberHelper } from "@selldone/core-js/helper/number/NumberHelper";
import { BuyButtonHelper } from "@selldone/core-js/helper/shop/BuyButtonHelper";
import { debounce, delay } from "lodash-es";
import SProductExternalButton from "@selldone/components-vue/storefront/product/external/button/SProductExternalButton.vue";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import { ShopURLs } from "@selldone/core-js/helper";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";


export default {
  name: "SShopBuyButton",
  mixins: [CurrencyMixin, ProductMixin, AuthMixin],
  components: {
    SShopBasketItemCountSelect,
    SProductExternalButton,
    SShopSubscribeButton,
    UNumberInput,
    ULoadingEllipsis,
  },
  props: {
    product: {
      required: true,
      type: Object,
    },
    currentVariant: {
      required: false,
    },
    canBuy: {
      required: false,
      type: Boolean,
      default: false,
    },
    preferences: {
      // Can be set before buy item! (Used in services)
    },
    serviceCapacityLimit: { type: Number, default: null },
    prepareServiceInputs: Function,

    quickBuyMode: {
      // Show basket sidebar after add to cart
      required: false,
      type: Boolean,
      default: false,
    },

    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ 🟣 Marketplace 🟣 ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
    vendorProduct: {
      required: false,
      type: Object,
    },
    // ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄

    // ▀▀▀▀▀▀▀▀▀ 🎗️ Subscription ▀▀▀▀▀▀▀▀▀
    selectedSubscriptionPrice: { type: Object },
  },
  data: () => ({
    ShopURLs: ShopURLs,

    busy: false,

    // 🞇 Physical
    selected_order_count: null,

    pre_order_count: null, // Pre physical order count

    /*
    selected_vendor_product_id:null,
    vendors:[],
    busy_vendor:false,
*/

    dim_1: 1,
    dim_2: 1,
    dim_3: 1,
    sizes: {},

    lock: false, // Prevent set anything by sending request to the server!

    show_success_save: false,
  }),
  computed: {
    custom_action() {
      return BuyButtonHelper.ExtractIconCaption(this.product.action);
    },

    action_text() {
      return this.custom_action?.text
        ? this.custom_action.text
        : this.$t("buy_button.add_to_basket");
    },
    action_icon() {
      return this.custom_action?.icon
        ? this.custom_action.icon
        : "shopping_cart";
    },

    checkout() {
      return ShopOptionsHelper.GetCheckout(this.shop);
    },
    is_express() {
      // Redirect user to the checkout page after click add to cart
      return this.checkout && this.checkout.express;
    },

    default_mode() {
      return this.price_input === "default";
    },
    custom_mode() {
      return this.price_input === "custom";
    },
    hasValuationChoices() {
      return this.isPhysical && this.custom_mode && !!(this.product.valuation || this.product.valuation_id);
    },
    area_mode() {
      return this.price_input === "area";
    },
    volume_mode() {
      return this.price_input === "volume";
    },
    shop() {
      return this.getShop();
    },

    is_marketplace() {
      return this.shop.model === BusinessModel.MARKETPLACE.code;
    },

    theme() {
      return this.shop.theme;
    },
    default_color() {
      return this.theme && this.theme?.color_buy
        ? this.theme?.color_buy
        : "#0061e0";
    },

    unit() {
      return this.product.unit
        ? this.product.unit
        : this.$t("buy_button.count_unit");
    },

    managedCapacity() {
      return this.product.type === ProductType.SERVICE.code && !!this.product.outputs?.capacity;
    },
    awaitingSlotCapacity() {
      return this.managedCapacity && this.product.outputs.capacity.hourly != null &&
        !!this.preferences?.appointment && this.serviceCapacityLimit == null;
    },
    minimumServiceCount() {
      return Math.max(1, Math.ceil(this.product.limit_min || 1));
    },
    unit_float() {
      return !this.managedCapacity && this.product.unit_float;
    },

    basket() {
      return this.getBasket(this.product.type);
    },
    inform() {
      if (!this.product.informs) return null;
      return this.product.informs.find((item) => {
        return (
          item.variant_id ===
          (this.currentVariant ? this.currentVariant.id : null)
        );
      });
    },

    forAvailable() {
      return this.inform ? this.inform.available : false;
    },

    isVirtual() {
      return this.product && this.product.type === ProductType.VIRTUAL.code;
    },
    isService() {
      return this.product.type === ProductType.SERVICE.code;
    },
    isPhysical() {
      return this.product && this.product.type === ProductType.PHYSICAL.code;
    },
    isFile() {
      return this.product && this.product.type === ProductType.FILE.code;
    },
    isSubscription() {
      return (
        this.product && this.product.type === ProductType.SUBSCRIPTION.code
      );
    },
    isCartSubscriptionMode() {
      return (
        this.shop.ribbon?.cart &&
        this.product.ribbon?.mode !== SubscriptionMode.Membership.code
      ); /*🦄 Not Membership*/
    },
    quantity() {
      if (this.managedCapacity) return getServiceQuantityLimit(this.product, this.vendorProduct, this.serviceCapacityLimit);
      //file:
      if (this.isFile) return 1;
      //subscription:
      if (this.isSubscription) return this.product.quantity > 0 ? 999 : 0;

      // 🟣 Marketplace 🟣
      if (this.vendorProduct) return this.vendorProduct.quantity;

      if (this.currentVariant) return this.currentVariant.quantity;
      return this.product ? this.product.quantity : 0;
    },

    need_user_fill_input_data() {
      return this.product.inputs && this.product.inputs.length;
    },

    order_counts() {
      let N = Math.min(this.quantity, 20);

      let foo = [];
      for (let i = 0; i <= N; i++) {
        if (this.managedCapacity && i > 0 && i < this.minimumServiceCount) continue;
        foo.push(i);
      }
      return foo;
    },

    // 🞇 Find item in basket by product id and variant code
    find_existed_in_basket() {
      if (this.hasValuationChoices || !this.basket) return undefined;

      let found = BasketHelper.FindItem(
        this.basket,
        this.product,
        this.currentVariant,
        this.is_marketplace && this.isPhysical ? (this.vendorProduct?.id ?? null) : undefined,
      );

      // 🞇 If change found item in basket change => set select order count
      this.setSelectedOrderCountByItemInBasket(found);

      return found;
    },

    measurement() {
      return (this.area_mode || this.volume_mode) && !this.product.valuation_id
        ? this.product.extra?.measurement : null;
    },
    dimensionFields() {
      if (!this.measurement) return [];
      const axes = this.volume_mode ? ["width", "length", "height"] : ["width", "length"];
      return axes.map((axis, index) => {
        const key = "dim_" + (index + 1);
        const min = this.measurement["min_" + axis];
        const max = this.measurement["max_" + axis];
        const input = NumberHelper.toEnglishDigits(this.sizes[key] ?? "").trim().replace("٫", ".");
        const value = /^(?:\d+\.?\d*|\.\d+)$/.test(input) ? Number(input) : NaN;
        const valid = Number.isFinite(value) && value > 0 && (!min || value >= min) && (!max || value <= max);
        const hint = min && max ? min + "–" + max : min ? "≥ " + min : max ? "≤ " + max : "";
        let error = "";
        if (input && !valid) {
          const unit = this.measurement.unit;
          if (min && value < min) error = this.$t("buy_button.min_dimension", { min, unit });
          else if (max && value > max) error = this.$t("buy_button.max_dimension", { max, unit });
          else error = this.$t("buy_button.invalid_dimension", { range: hint || "> 0", unit });
        }
        return { key, axis, value, valid, hint, error };
      });
    },
    billingMinimum() {
      return Math.max(this.measurement?.minimum || 0, this.product.limit_min || 0);
    },
    measuredCount() {
      if (!this.measurement || this.dimensionFields.some((field) => !field.valid)) return null;
      const scale = { mm: 1000, cm: 100, m: 1 }[this.measurement.unit];
      const size = this.dimensionFields.reduce((total, field) => total * field.value, 1) / scale ** this.dimensionFields.length;
      const billed = Math.max(size, this.billingMinimum);
      const count = Math.round((billed + Number.EPSILON) * 10000) / 10000;
      return Number.isFinite(count) && count > 0 && count <= this.quantity &&
        (!this.product.limit_max || count <= this.product.limit_max) ? count : null;
    },
    measuredTotal() {
      if (!this.measuredCount || !this.shop) return null;
      if (this.product.product_variants?.length && !this.currentVariant) return null;
      if (this.product.vendors?.length && !this.vendorProduct) return null;
      // Price the requested cut, even while the cart still contains the previous size.
      const tiers = ExtraPricingHelper.GetListOfExtraPricings(this.product, this.currentVariant, this.vendorProduct);
      const tier = ExtraPricingHelper.FindMatchInList(tiers, this.measuredCount);
      const pricedVariant = this.currentVariant?.pricing ? this.currentVariant : null;
      if ((tier || this.vendorProduct || pricedVariant || this.product).price == null) return null;
      const unitPrice = this.CalcPriceProductCurrentCurrency(
        this.shop,
        this.vendorProduct || this.product,
        this.vendorProduct ? null : this.currentVariant,
        this.preferences,
        null,
        null,
        tier,
      );
      return Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice * this.measuredCount : null;
    },
    sizeChanged() {
      const item = this.find_existed_in_basket;
      return item?.count !== this.measuredCount || item?.preferences?.dim_unit !== this.measurement?.unit ||
        this.dimensionFields.some((field) => field.value !== Number(item?.preferences?.[field.key]));
    },
    price_input() {
      return this.product.type === ProductType.PHYSICAL.code &&
        this.product.price_input
        ? this.product.price_input
        : "default";
    },

    // ――――――――――――― Valuation ―――――――――――――
    /*
    valuation() {
      return this.product.valuation;
    },

    structure() {
      return this.valuation && this.valuation.structure;
    },

    validate_valuation(){
      console.log('preferences',this.preferences)
      console.log('structure',this.structure)
      return !this.structure || (  this.preferences &&
          // Make sure all select input selected by user:
          !this.structure.filter(i=>['select'].includes(i.type)).some(i=>!this.preferences[i.name])
      )
    }

    */
  },

  watch: {
    selected_order_count(new_value, old_value) {
      if (new_value === this.pre_order_count) return; // Initial state filled by current basket state!

      if (new_value > old_value)
        GtagEcommerce.AddingProductToShoppingCart(
          this.shop,
          this.product,
          this.currentVariant,
          new_value - old_value,
          this.GetUserSelectedCurrency().code,
        );
      else if (old_value > new_value)
        GtagEcommerce.RemovingProductFromShoppingCart(
          this.shop,
          this.product,
          this.currentVariant,
          old_value - new_value,
          this.GetUserSelectedCurrency().code,
        );

      //    this.pre_order_count = new_value;
    },

    "product.id"() {
      this.sizes = {};
    },
    currentVariant() {
      this.resetToDefault(); // 🞇 Reset to default
      this.pre_order_count = this.selected_order_count;
    },
    product() {
      this.pre_order_count = this.selected_order_count;
    },
  },

  created() {
    // Solve problem in change state in instagram mode:
    /*  if(!this.inform){
      this.product.informs=[];
      this.product.product.variants.forEach(variant=>{
        this.product.informs.push({variant_id:variant.id,available:false,auction:false})

      })
    }*/
    this.pre_order_count = this.selected_order_count;
  },

  methods: {
    //█████████████████████████████████████████████████████████████
    //――――――――――――――――――――――――― Buy ▶ Item ―――――――――――――――――――――――
    // External Function!
    //█████████████████████████████████████████████████████████████

    // 🟡 Important: This function call externally!
    physicalBuyAction(count = 1, directAdd = false) {
      if (this.measurement && (!this.measuredCount || this.busy)) return;
      if (this.hasValuationChoices && this.busy) return;
      if (
        !this.USER() &&
        !ShopOptionsHelper.HasGuestCheckout(this.getShop()) /*🥶 Guest*/
      ) {
        this.NeedLogin();
        return;
      }

      if (this.hasValuationChoices) {
        this.buyAddAction(count);
        return;
      }

      this.selected_order_count = this.measuredCount ?? count;

      this.buyAddAction(null, directAdd);

      /*
       * 💡 Google Analytic  Event      🞇 Event : Physical ▶ button-buy-click ▶ Product title
       */
      /*if (this.$ga)
        this.$ga.event(
          "Physical",
          "button-buy-click",
          this.product.title,
          this.selected_order_count
        );*/
    },

    debounceSpinnerSelectAction: debounce(
      function () {
        // console.log("Auto get rates...");
        this.spinnerSelectAction();
      },
      1000,
      { maxWait: 3000, trailing: true },
    ),

    changeServiceCount(count) {
      if (this.busy || this.lock || this.awaitingSlotCapacity || !this.find_existed_in_basket) return;
      this.selected_order_count = count;
      this.spinnerSelectAction();
    },

    spinnerSelectAction() {
      if (this.selected_order_count) {
        if (
          this.find_existed_in_basket &&
          this.find_existed_in_basket.count === this.selected_order_count
        )
          return;

        this.buyAddAction();
      } else {
        if (!this.find_existed_in_basket) return;

        this.buyRemoveAction();
      }

      /*
       * 💡 Google Analytic      🞇 Event : Physical ▶ spinner-buy-set ▶ Product title
       */
      /* if (this.$ga)
        this.$ga.event(
          "Physical",
          "spinner-buy-set",
          this.product.title,
          this.selected_order_count
        );*/
    },

    calculatorCall: debounce(
      function () {
        // console.log("Auto get rates...");
        this.calculateNow();
      },
      1000,
      { maxWait: 3000, trailing: true },
    ),

    calculateNow() {
      let new_count = 1;
      if (this.area_mode) {
        new_count = this.dim_1 * this.dim_2;
      } else if (this.volume_mode) {
        new_count = this.dim_1 * this.dim_2 * this.dim_3;
      } else {
        NotificationService.showWarningAlert(null, "Invalid pricing input configuration!");
      }

      if (new_count === this.selected_order_count) return;
      this.selected_order_count = new_count;

      if (this.selected_order_count) {
        this.buyAddAction();
      } else {
        this.buyRemoveAction();
      }
    },

    // 🟡 Important: This function call externally!
    buyAddAction(quantityToAdd = null, directAdd = false) {
      if (this.measurement && !this.measuredCount) return;
      if (typeof this.AddToBasket !== "function") {
        // safe to use the function
        return;
      }

      // Vendor updates and quantity changes also use this method. Only a
      // deliberate first add can submit the buyer's service answers.
      const finishInputs = directAdd && this.product.type === ProductType.SERVICE.code
        ? this.prepareServiceInputs?.()
        : undefined;
      if (finishInputs === false) return;
      this.busy = true;

      let preferences = this.preferences;

      // Update preferences: (Used in physical order price input types)
      if (this.measurement) {
        preferences = { ...preferences, dim_unit: this.measurement.unit };
        for (const field of this.dimensionFields) preferences[field.key] = field.value;
        this.selected_order_count = this.measuredCount;
        quantityToAdd = null;
      } else if (this.area_mode || this.volume_mode) {
        this.dim_1 = this.dim_1 ? this.dim_1 : 1;
        this.dim_2 = this.dim_2 ? this.dim_2 : 1;
        this.dim_3 = this.dim_3 ? this.dim_3 : 1;

        if (!preferences || Array.isArray(preferences)) preferences = {};
        preferences.dim_1 = this.dim_1;
        preferences.dim_2 = this.dim_2;
        preferences.dim_3 = this.dim_3;

        if (this.area_mode) {
          this.selected_order_count = this.dim_1 * this.dim_2;
        } else if (this.volume_mode) {
          this.selected_order_count = this.dim_1 * this.dim_2 * this.dim_3;
        }
      }

      this.AddToBasket(
        this.shop_name,
        this.product,
        this.currentVariant,
        quantityToAdd ?? this.selected_order_count,
        (error) => {
          // ❌ Error Callback
          finishInputs?.(null);
          this.busy = false;
        },
        async (basket) => {
          // ✅ Success Callback
          const saved = !finishInputs || await finishInputs(basket);
          this.busy = false;
          if (!saved) return;

          if (quantityToAdd !== null) {
            GtagEcommerce.AddingProductToShoppingCart(
              this.shop,
              this.product,
              this.currentVariant,
              quantityToAdd,
              this.GetUserSelectedCurrency().code,
            );
          }

          if (this.is_express) {
            // Redirect user to the checkout page after click add to cart
            this.$router.push({
              name: window.$storefront.routes.BASKET_PAGE,
              params: { type: this.product.type },
            });
          } else {
            this.show_success_save = true;
            delay(() => {
              this.show_success_save = false;
            }, 1000);

            if (this.quickBuyMode) {
              // Show basket on side menu
              this.OpenCartSideMenu(true, basket.type);
            }
          }
        },
        preferences,
        this.vendorProduct, // 🟣 Marketplace 🟣
        this.selectedSubscriptionPrice, // 🎗️ Subscription
        quantityToAdd === null && this.is_marketplace && this.isPhysical ? this.find_existed_in_basket?.id : undefined,
        quantityToAdd !== null ? true : undefined,
      );
    },
    buyRemoveAction() {
      const itemId = this.find_existed_in_basket?.id;
      if (!itemId) return;
      this.busy = true;

      let variant_id = this.currentVariant ? this.currentVariant.id : null;

      this.RemoveFromBasket(
        this.product.id,
        variant_id,
        (error) => {
          this.busy = false;
        },
        (basket) => {
          this.busy = false;
        },
        itemId,
      );
    },

    // ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Physical ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬
    // 🞇 If change found item in basket change => set select order count
    setSelectedOrderCountByItemInBasket(found) {
      this.lock = true; // Prevent set anything by sending request to the server!

      //console.log('setSelectedOrderCountByItemInBasket',found)
      this.pre_order_count = found ? found.count : 0;
      this.selected_order_count = found ? found.count : 0;

      // console.log("found", found);
      if (found && found.preferences) {
        if (this.measurement) {
          const { dim_1, dim_2, dim_3, dim_unit } = found.preferences;
          this.sizes = dim_unit === this.measurement.unit ? { dim_1, dim_2, dim_3 } : {};
        }
        this.dim_1 = found.preferences.dim_1 ? found.preferences.dim_1 : 1;
        this.dim_2 = found.preferences.dim_2 ? found.preferences.dim_2 : 1;
        this.dim_3 = found.preferences.dim_3 ? found.preferences.dim_3 : 1;
      }

      this.$nextTick(() => {
        this.lock = false; // Unlock!
      });
    },

    // ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Inform when available ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬

    put_to_waiting_when_available() {
      if (!this.USER()) {
        this.NeedLogin();
        return;
      }

      this.busy = true;
      axios
        .put(
          window.XAPI.PUT_TO_WAITING_FOR_BE_AVAILABLE(
            this.getShop().name,
            this.product.id,
          ),
          {
            variant_id: this.currentVariant ? this.currentVariant.id : null,
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert(
              this.$t("global.notification.congratulation"),
              this.$t("buy_button.notifications.inform_add_success"),
            );
            this.product.informs = data.informs;
          } else {
            NotificationService.showErrorAlert(
              this.$t("global.notification.error"),
              data.error_msg,
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },

    delete_from_waiting_when_available() {
      this.busy = true;

      axios
        .delete(
          window.XAPI.DELETE_FROM_WAITING_FOR_BE_AVAILABLE(
            this.getShop().name,
            this.product.id,
          ),
          {
            params: {
              variant_id: this.currentVariant ? this.currentVariant.id : null,
            },
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert(
              this.$t("global.notification.confirm"),
              this.$t("buy_button.notifications.inform_remove_success"),
            );
            this.product.informs = data.informs;
          } else {
            NotificationService.showErrorAlert(
              this.$t("global.notification.error"),
              data.error_msg,
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-service-count {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  background: var(--visit-tint, rgba(var(--v-theme-on-surface), .05));
  color: var(--visit-ink, rgb(var(--v-theme-on-surface)));
  padding: 10px 12px;
  border-radius: 13px;
  font-size: 14px;
}

/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */

.s--shop-measured-buy {
  display: flex;
  flex-flow: column nowrap;
}

.s--shop-measurement {
  margin: 4px;
  container-type: inline-size;
  &__summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-variant-numeric: tabular-nums;
  }
  &__fields {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 8px;

    :deep(.v-field--focused) {
      outline: 2px solid rgb(var(--v-theme-on-surface));
      outline-offset: 2px;
    }

    :deep(.v-field--error .v-field-label),
    :deep(.v-field--error .v-field__clearable > .v-icon) {
      color: inherit;
    }

    :deep(.v-input__details) {
      padding-inline: 4px;
      text-align: center;
    }
    :deep(.v-messages__message) {
      color: rgb(var(--v-theme-on-surface));
    }

    @container (width < 380px) {
      &.-volume { grid-auto-flow: row; }
    }
    @container (width < 250px) {
      grid-auto-flow: row;
    }
  }
}

.s--shop-buy-button {
  font-size: 18px !important;
  font-weight: 500;
  min-height: 54px !important;
  //  min-width: 164px !important;

  transition: all 0.4s;

  &.waiting-mode {
    box-shadow:
      20px 5px 40px #cf77f3,
      0px 5px 40px #009bff,
      -20px 5px 40px #2ac9db !important;
    background-image: linear-gradient(
      -90deg,
      #cf77f3 0%,
      #009bff 47%,
      #2ac9db 100%
    );
  }
}

.select-order-count {
  font-size: 18px;
  font-weight: 500;
}

.options {
  margin: 8px 6px;
  font-size: 1.2rem;
}
</style>
