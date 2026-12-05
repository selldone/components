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
    v-if="connect_shipping_options?.length"
    class="s--shop-connect-shipping-options"
  >
    <div
      v-for="(connect_shipping_option, i) in connect_shipping_options"
      :key="connect_shipping_option.connect_id"
    >
      <div
          class="spacer-line my-3"
          :caption="`${$t('global.commons.package')} ${startPackageIndex + i + 1}`"
      />

      <div v-if="connect_shipping_option.connect_name" class="connect-origin">
        <Warehouse :size="16" :stroke-width="1.75" aria-hidden="true" />
        <span>{{ $t("global.commons.origin") }}</span>
        <strong>{{ connect_shipping_option.connect_name }}</strong>
      </div>
      <s-order-shipping-package-items :items="packageItems(connect_shipping_option)">
        <template v-if="!connect_shipping_option.error && selectedRate(connect_shipping_option)?.rate != null">
          <span v-if="Number(selectedRate(connect_shipping_option).rate) === 0">{{ $t("basket_page.free_shipping") }}</span>
          <u-price v-else :amount="selectedRate(connect_shipping_option).rate" :currency="selectedRate(connect_shipping_option).currency" />
        </template>
      </s-order-shipping-package-items>

      <template v-if="connect_shipping_option.error">
        <div class="font-weight-bold d-flex align-center mb-1 mt-3">
          <Truck class="me-2" :size="17" :stroke-width="1.75" aria-hidden="true" />
          {{ $t("global.commons.shipping") }}
        </div>
        <v-sheet class="pa-2 text-subtitle-2 text-start" rounded="sm" role="alert">
          <TriangleAlert class="me-1 align-middle" :size="15" :stroke-width="1.75" aria-hidden="true" />
          {{ connect_shipping_option.error }}
        </v-sheet>
      </template>

      <template v-else-if="connect_shipping_option.options?.length">
        <div v-if="selectedRate(connect_shipping_option)" class="connect-method">
          <Truck :size="17" :stroke-width="1.75" aria-hidden="true" />
          <div>
            <strong>{{ selectedRate(connect_shipping_option).name }}</strong>
            <span v-if="selectedRate(connect_shipping_option).message">{{ selectedRate(connect_shipping_option).message }}</span>
          </div>
          <button type="button" class="connect-method__edit" :aria-expanded="editing === connect_shipping_option.connect_id"
            @click="editing = editing === connect_shipping_option.connect_id ? null : connect_shipping_option.connect_id">
            {{ $t(editing === connect_shipping_option.connect_id ? 'global.actions.close' : 'global.actions.change') }}
          </button>
        </div>
        <u-smart-select
          v-if="!selectedRate(connect_shipping_option) || editing === connect_shipping_option.connect_id"
          background-color="var(--choice-surface)"
          color="var(--receipt-mint, currentColor)"
          :dark="!light_checkout"
          :items="connect_shipping_option.options"
          :model-value="
            selectedRate(connect_shipping_option)?.id
          "
          class="s-checkout-methods my-3"
          force-show-all
          accessible
          :aria-label="$t('global.commons.delivery_options')"
          item-value="id"
          item-class="s-checkout-choice"
          @update:model-value="
            (val) => selectOption(connect_shipping_option, val)
          "
        >
          <template v-slot:prepend-title="{ item }">
            <u-price :amount="item.rate" :currency="item.currency"></u-price>
            <span class="mx-2">|</span>
          </template>
          <template #title="{ item }"><b>{{ item.name }}</b></template>
          <template #description="{ item }">
            <div v-if="item.message" class="op-0-7 small">{{ item.message }}</div>
          </template>
        </u-smart-select>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import "../../checkout-choice.scss";
import { TriangleAlert, Truck, Warehouse } from "@lucide/vue";
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import SOrderShippingPackageItems from "../SOrderShippingPackageItems.vue";

export default {
  name: "SShopConnectShippingOptions",
  components: { TriangleAlert, Truck, Warehouse, SOrderShippingPackageItems, USmartSelect },
  emits: ["change"],
  inject: ["$shop"],
  props: {
    basket: {
      required: true,
      type: Object,
    },
    deliveryInfo: Object,
    startPackageIndex: {
      default: 0,
    },
  },
  data: () => ({ editing: null }),
  computed: {
    selections() {
      return (this.deliveryInfo || this.basket.delivery_info)?.connect_shippings || [];
    },
    light_checkout() {
      return this.$shop.theme && this.$shop.theme.light_checkout;
    },

    bill() {
      return this.basket?.bill;
    },
    connect_shipping_options() {
      return this.bill?.connect_shipping_options;
    },
  },

  methods: {
    packageItems(option) {
      return this.basket.items.filter((item) => option.item_ids
        ? option.item_ids.includes(item.id)
        : item.connect_id === option.connect_id);
    },
    selectedRate(option) {
      const current = this.selections.find((item) => item.connect_id === option.connect_id);
      return option.options?.find((rate) => rate.id === current?.shipping_id) || option.options?.[0];
    },
    selectOption(option, shippingId) {
      if (!option.options.some((rate) => rate.id === shippingId)) return;
      const selections = this.selections.filter((item) => item.connect_id !== option.connect_id);
      this.$emit("change", [...selections, { connect_id: option.connect_id, shipping_id: shippingId }]);
      this.editing = null;
    },
  },
};
</script>

<style lang="scss" scoped>
.connect-origin {
  display: flex; align-items: baseline; gap: 7px; color: var(--receipt-muted, inherit); font-size: 12px;
  svg { flex: none; align-self: flex-start; margin-block-start: 2px; }
  strong { color: var(--receipt-ink, inherit); font-size: 12.5px; font-weight: 620; overflow-wrap: anywhere; }
}
.connect-method {
  display: grid; grid-template-columns: 17px minmax(0, 1fr) auto; align-items: start; gap: 7px;
  border-block-start: 1px solid var(--receipt-line, rgba(var(--v-theme-on-surface), .18));
  padding-block: 9px; font-size: 12.5px; line-height: 1.5;
  > svg { margin-block-start: 2px; color: var(--receipt-muted, currentColor); }
  > div { min-width: 0; overflow-wrap: anywhere; }
  strong, span { display: block; }
  strong { font-weight: 620; }
  span { color: var(--receipt-muted, currentColor); font-size: 12px; }
  &__edit {
    align-self: center; margin-block: -6px; min-block-size: 32px; padding-inline: 5px;
    font-size: 12px; color: inherit; text-decoration: underline; text-underline-offset: 3px;
    &:focus-visible { outline: 2px solid var(--receipt-mint, currentColor); outline-offset: -2px; }
    @media (pointer: coarse) { min-block-size: 44px; }
  }
}
</style>
