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
  <s-order-card
    :title="$t('global.commons.items')"
    class="s--shop-basket-items-list"
    icon="shopping_bag"
  >
    <template #status>
      {{ $t("order_page.hero.items", { count: items.length }, items.length) }}
    </template>

    <s-shop-basket-row
      v-for="item in items"
      :key="item.id"
      :image="item.variant?.image"
      :product="item.product"
      :to="{
        name: window.$storefront.routes.PRODUCT_PAGE,
        params: { product_id: item.product_id },
      }"
      class="s-order-item"
    >
      <template #meta>
        <variant-item-view-micro
          v-if="item.variant"
          :product-variant="item.variant"
        />
        <!-- The way to the list of files while the Download button is away -->
        <small v-if="isGone(item)">{{ $t(ProductType.FILE.name) }}</small>
        <small v-else-if="paused">
          {{ $t(ProductType.FILE.name) }} ·
          <button
            class="s-order-item__files"
            type="button"
            @click="$emit('show-download-list', item)"
          >
            {{
              $t(
                "order_page.files.count",
                { count: item.product.files.length },
                item.product.files.length,
              )
            }}
          </button>
        </small>
        <small v-if="item.product.original">
          <v-icon color="primary" size="14">verified</v-icon>
          {{ $t("order_page.basket_items.original_warranty") }}
        </small>
        <small v-if="item.product.warranty">
          <v-icon color="success" size="14">shield</v-icon>
          {{ item.product.warranty }}
        </small>

        <!-- ▃▃▃▃▃▃▃▃▃ Price input mode for physical products ▃▃▃▃▃▃▃▃▃ -->
        <small v-if="item.preferences?.dim_1 && item.preferences?.dim_2">
          <span :title="$t('global.commons.width')">{{
            item.preferences.dim_1
          }}</span>
          ×
          <span :title="$t('global.commons.length')">{{
            item.preferences.dim_2
          }}</span>
          <template
            v-if="
              item.preferences.dim_3 && item.product?.price_input === 'volume'
            "
          >
            ×
            <span :title="$t('global.commons.height')">{{
              item.preferences.dim_3
            }}</span>
          </template>
          {{ item.preferences.dim_unit }}
        </small>

        <s-shop-basket-item-tax-info
          :currency="item.currency"
          :tax="item.tax"
          class="mt-1"
          dense
        />
      </template>

      <template #price>
        <u-price
          :amount="item.count * item.price - (item.offer_amount || 0)"
          :currency="item.currency"
        ></u-price>
        <div class="s-order-item__sub">
          <template v-if="item.dis">
            <u-price
              :amount="item.count * (item.price + item.dis)"
              :currency="item.currency"
              line-through
            ></u-price>
            ·
          </template>
          <u-text-decimal
            :decimals="item.product?.unit_float ? 3 : 0"
            :value="item.count + (item.count_adjustment || 0)"
            compact
          ></u-text-decimal>
          {{ item.product?.unit }} ×
          <u-price :amount="item.price" :currency="item.currency"></u-price>

          <!-- Seller confirmation of this line -->
          <v-icon
            v-if="
              !item.check &&
              basket.delivery_state ===
                Basket.PhysicalOrderStates.CheckQueue.code
            "
            size="14"
            :title="$t('order_page.basket_items.waiting_confirm')"
            >hourglass_empty</v-icon
          >
          <v-icon v-else-if="item.check" color="success" size="14"
            >check_circle</v-icon
          >
          <v-icon v-else color="error" size="14">cancel</v-icon>
        </div>
        <div v-if="item.offer_amount" class="s-order-item__sub">
          {{ $t("global.commons.offer") }}
          <u-price
            :amount="-item.offer_amount"
            :currency="item.currency"
          ></u-price>
        </div>
        <v-chip v-if="item.count_adjustment" size="x-small" variant="tonal">
          {{ $t("global.commons.adjusted") }}: {{ item.count_adjustment }}

          <v-tooltip
            activator="parent"
            content-class="bg-black text-start"
            location="bottom"
          >
            {{ $t("global.commons.original_amount") }}:
            <b>{{ item.count }} {{ item.product?.unit || "🞪" }}</b
            ><br />
            {{ $t("global.commons.adjustment_amount") }}:
            <b>{{ item.count_adjustment }} {{ item.product?.unit || "🞪" }}</b>

            <div class="border-top border-white mt-1 pt-1">
              {{ $t("global.commons.final_amount") }}:
              <b
                >{{ item.count + item.count_adjustment }}
                {{ item.product?.unit || "🞪" }}</b
              >
            </div>
          </v-tooltip>
        </v-chip>
      </template>

      <template v-if="hasActions(item)" #actions>
        <v-btn
          v-if="canDownload(item)"
          class="s-order-btn"
          color="primary"
          prepend-icon="cloud_download"
          variant="flat"
          @click="$emit('show-download-list', item)"
        >
          {{ $t("global.actions.download") }}
        </v-btn>

        <v-btn
          v-if="
            item.preferences?.valuation && item.product.price_input === 'custom'
          "
          class="s-order-btn"
          color="primary"
          variant="text"
          @click="showCustomizeDetail(item)"
          >{{ $t("order_page.basket_items.customized") }}
        </v-btn>

        <div v-if="item.product.inputs?.length">
          <v-btn
            class="s-order-btn"
            prepend-icon="add"
            variant="outlined"
            @click.stop="
              () => {
                selected_item = item;
                bottom_sheet_user_message = true;
              }
            "
          >
            {{ $t("global.basket_item_message.title") }}
          </v-btn>
          <v-progress-linear
            :model-value="getFilledPercent(item)"
            class="mt-1"
            color="success"
            rounded
          ></v-progress-linear>
        </div>

        <template v-if="isPhysical">
          <!-- A request exists: its state, and the request itself while it can still change -->
          <div v-if="item.return_request" class="s-order-item__return">
            <span
              :style="{
                '--order-status': getStateItemStateObject(
                  item.return_request.state,
                ).color,
              }"
              class="s-order-status"
            >
              {{ $t("order_page.basket_items.return_requested") }} ·
              {{ $t(getStateItemStateObject(item.return_request.state).name) }}
            </span>
            <v-btn
              v-if="canReturn(item)"
              class="s-order-btn s-order-item__link"
              color="primary"
              variant="text"
              @click.stop="showReturnForm(item)"
            >
              {{ $t("order_page.basket_items.view_request") }}
            </v-btn>
          </div>

          <div v-else-if="canReturn(item)" class="s-order-item__return">
            <v-btn
              class="s-order-btn"
              prepend-icon="undo"
              variant="outlined"
              @click.stop="showReturnForm(item)"
            >
              {{ $t("order_page.basket_items.return_item") }}
            </v-btn>
            <span class="s-order-muted">
              {{
                $t("order_page.basket_items.returnable_until", {
                  date: returnUntil(item),
                })
              }}
            </span>
          </div>
        </template>
      </template>

      <!-- The files of this item were deleted -->
      <div v-if="isGone(item)" class="s-order-part">
        <s-shop-file-notice>
          <s-order-contact-button :basket="basket" />
        </s-shop-file-notice>
      </div>
    </s-shop-basket-row>

    <!-- The store's downloads are paused: one notice for all items -->
    <div v-if="paused" class="s-order-part">
      <s-shop-file-notice :paused="paused">
        <s-order-contact-button :basket="basket" />
      </s-shop-file-notice>
    </div>

    <!-- -------------------------- Return request-------------------------- -->

    <s-shop-basket-item-return-form
      v-if="selected_item"
      v-model="bottom_sheet"
      :basket-item="selected_item"
    />

    <!-- ██████████████████████ Dialog >  User form ██████████████████████ -->

    <s-order-dialog
      v-model="bottom_sheet_user_message"
      :title="$t('global.basket_item_message.title')"
      icon="edit_note"
      max-width="640"
    >
      <template v-if="selected_item">
        <p class="s-order-subject">
          <v-avatar v-if="selected_item.product.icon" rounded="lg" size="32">
            <v-img
              :src="getShopImagePath(selected_item.product.icon, 128)"
              alt=""
            />
          </v-avatar>
          <strong>{{ selected_item.product.title }}</strong>
          <variant-item-view-micro
            v-if="selected_item.variant"
            :product-variant="selected_item.variant"
          />
        </p>
        <basket-item-user-message-form
          :basket="basket"
          :product="selected_item.product"
          :variant-id="selected_item.variant_id"
          :basket-item-id="selected_item.id"
          force-show
        />
      </template>
    </s-order-dialog>

    <!-- ██████████████████████ Dialog > Valuation (Pricing form) ██████████████████████ -->

    <s-order-dialog
      v-model="customize_detail_dialog"
      :title="$t('order_page.basket_items.customized')"
      icon="tune"
      max-width="720"
    >
      <template v-if="selected_item">
        <p class="s-order-subject">
          <v-avatar v-if="selected_item.product.icon" rounded="lg" size="32">
            <v-img
              :src="getShopImagePath(selected_item.product.icon, 128)"
              alt=""
            />
          </v-avatar>
          <strong>{{ selected_item.product.title }}</strong>
        </p>
        <s-product-section-valuation
          :current-variant="selected_item.variant"
          :preferences="selected_item.preferences"
          :product="selected_item.product"
          readonly
        ></s-product-section-valuation>
      </template>
    </s-order-dialog>
  </s-order-card>
</template>

<script lang="ts">
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import SShopBasketItemReturnForm from "../../../storefront/order/return/SShopBasketItemReturnForm.vue";
import BasketItemUserMessageForm from "../../../storefront/order/product-input/BasketItemUserMessageForm.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import SProductSectionValuation from "../../../storefront/product/section/valuation/SProductSectionValuation.vue";
import { Basket, BasketItemReturn } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import UTextDecimal from "@selldone/components-vue/ui/text/decimal/UTextDecimal.vue";
import SShopBasketItemTaxInfo from "../../../storefront/order/basket/SShopBasketItemTaxInfo.vue";
import SShopBasketRow from "./SShopBasketRow.vue";
import SOrderCard from "../card/SOrderCard.vue";
import SOrderDialog from "../card/SOrderDialog.vue";
import SOrderContactButton from "../chat/SOrderContactButton.vue";
import SShopFileNotice from "../../product/file/SShopFileNotice.vue";

export default {
  name: "SShopBasketItemsList",
  mixins: [DateMixin],
  components: {
    SOrderCard,
    SOrderContactButton,
    SOrderDialog,
    SShopFileNotice,
    SShopBasketRow,
    SShopBasketItemTaxInfo,
    UTextDecimal,
    SProductSectionValuation,
    BasketItemUserMessageForm,
    SShopBasketItemReturnForm,
    VariantItemViewMicro,
  },
  props: {
    items: {
      required: true,
      type: Array,
    },
    basket: {
      required: true,
      type: Object,
    },
  },

  data: function () {
    return {
      bottom_sheet_user_message: false,
      bottom_sheet: false,
      selected_item: null,

      //-----------------------------------
      customize_detail_dialog: false,
    };
  },

  computed: {
    Basket() {
      return Basket;
    },
    ProductType() {
      return ProductType;
    },
    type() {
      return this.basket.type;
    },
    isFile() {
      return this.type === ProductType.FILE.code;
    },
    isPhysical() {
      return this.type === ProductType.PHYSICAL.code;
    },
    isPayed() {
      return this.basket.status === "Payed";
    },
    /** The store's downloads are paused, and an item still has files to wait for. */
    paused() {
      return this.isFile &&
        this.isPayed &&
        this.items.some((item) => !this.isGone(item))
        ? this.basket.downloads_paused
        : null;
    },
  },

  emits: ["show-download-list"],

  methods: {
    /** The product has no files any more. */
    isGone(item) {
      return this.isFile && this.isPayed && !item.product.files?.length;
    },
    canDownload(item) {
      return this.isFile && this.isPayed && !this.paused && !this.isGone(item);
    },
    canReturn(item) {
      return (
        item.product.return_warranty &&
        this.inDayRange(
          this.basket.delivery_at,
          item.product.return_warranty,
        ) &&
        (!item.return_request || item.return_request.state === "Pending")
      );
    },
    /** Last day the item can be sent back: the return period starts on the delivery day. */
    returnUntil(item) {
      const date = new Date(this.basket.delivery_at);
      date.setDate(date.getDate() + item.product.return_warranty - 1);
      return this.getLocalDateStringSmall(date);
    },
    showReturnForm(item) {
      this.selected_item = item;
      this.bottom_sheet = true;
    },
    hasActions(item) {
      return (
        this.canDownload(item) ||
        (item.preferences?.valuation &&
          item.product.price_input === "custom") ||
        item.product.inputs?.length ||
        (this.isPhysical && (item.return_request || this.canReturn(item)))
      );
    },
    getStateItemStateObject(state) {
      return BasketItemReturn.States[state]
        ? BasketItemReturn.States[state]
        : {};
    },
    getFilledPercent(_basket_item) {
      if (!_basket_item.message) return 0;

      let out = 0;
      const x = 100 / _basket_item.product.inputs.length;
      _basket_item.product.inputs.forEach((item) => {
        out += _basket_item.message[item.name] ? x : 0;
      });

      return out;
    },

    showCustomizeDetail(item) {
      this.selected_item = item;
      this.customize_detail_dialog = true;
    },
  },
};
</script>
<style lang="scss" scoped>
// Rows of the shared cart item card, listed inside one order card in the order page type scale.
.s--shop-basket-items-list .s-order-item {
  padding: 16px 0;
  border: 0;
  border-radius: 0;
  background-color: transparent;

  & + .s-order-item {
    border-block-start: 1px solid var(--order-line);
  }
  &:last-of-type {
    padding-block-end: 0;
  }
  :deep(.s-cart-row__head) {
    grid-template-columns: 64px minmax(0, 1fr) fit-content(40%);
    align-items: start;
    gap: 6px 14px;
  }
  :deep(.s-cart-row__tile) {
    border-radius: 14px;
  }
  // Every line of one order has the same type, so the kind label is left out.
  :deep(.s-cart-row__identity .s-cart-row__kind) {
    display: none;
  }
  :deep(.s-cart-row__identity h3) {
    font-size: 14px;
    line-height: 22px;
    font-weight: 600;
    letter-spacing: 0;
  }
  :deep(.s-cart-row__identity small),
  :deep(.s--shop-basket-item-tax-info) {
    margin-block-start: 0;
    font-size: 13px;
    line-height: 20px;
  }
  :deep(.s-cart-row__price) {
    font-size: 14px;
    line-height: 22px;
    font-weight: 600;
    white-space: nowrap;
  }
  :deep(.s-cart-row__actions) {
    margin-block-start: 10px;
    padding-block-start: 0;
    padding-inline-start: 78px;
    border: 0;
  }
}
.s-order-item__sub {
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--order-muted);

  .u--price {
    font-weight: inherit;
  }
}
.s-order-item__files {
  color: inherit;
  font: inherit;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
}
// Return action with its deadline, or the state of the request that was sent.
.s-order-item__return {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;

  .s-order-status {
    font-weight: 400;
  }
  .v-btn.s-order-btn.s-order-item__link {
    min-height: 32px;
    padding: 0 4px;
    font-size: 13px;
  }
}
// The shared row drops the price under the title below this width.
@container (max-width: 360px) {
  .s--shop-basket-items-list .s-order-item {
    :deep(.s-cart-row__head) {
      grid-template-columns: 48px minmax(0, 1fr);
      gap: 6px 12px;
    }
    :deep(.s-cart-row__price) {
      white-space: normal;
    }
    :deep(.s-cart-row__actions) {
      padding-inline-start: 0;
    }
  }
}
</style>
