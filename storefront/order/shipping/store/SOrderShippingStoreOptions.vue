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
  <s-cart-shipping-options
    :basket="basket"
    :transportations="storeShippingOption.transportations"
    v-model:transportation="transportation"
    :item-ids="storeShippingOption.item_ids"
    :deliveryInfo="deliveryInfo"
    @set-basket-config="setBasketConfig"
    :weight="storeShippingOption.weight"
    :volume="storeShippingOption.volume"
    :distance="storeShippingOption.distance"
    :cost="storeShippingOption.cost"
    :warehouse="storeShippingOption.warehouse"
    :selectedPickup="selected_pickup"
    @pickupSelected="selectPickup"
    :delivery-needs-address="!!selected_pickup && selected_pickup.address === basket.receiver_info?.address"
    @select-address="$emit('select-address', !!selected_pickup)"
  ></s-cart-shipping-options>
</template>

<script lang="ts">
import SCartShippingOptions from "@app-storefront/pages/basket/cart/SCartShippingOptions.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";

export default {
  name: "SOrderShippingStoreOptions",
  components: {
    SCartShippingOptions,
  },
  inject: ["$shop"],

  emits: ["set-basket-config", "select-address"],
  props: {
    basket: {
      required: true,
      type: Object,
    },
    deliveryInfo: {
      required: true,
      type: Object,
    },

    dark: {
      default: false,
      type: Boolean,
    },
    storeShippingOption: {
      required: true,
    },
  },
  data: () => ({
    transportation: null,
  }),

  computed: {
    selected_pickup() {
      if (this.deliveryInfo.type !== ShopTransportations.Pickup.code) return null;
      const method = this.storeShippingOption.transportations?.find((item) => item.type === ShopTransportations.Pickup.code);
      const address = this.deliveryInfo.pickup_address || this.basket.receiver_info?.address;
      return method?.pickups?.find((pickup) => pickup.address === address);
    },
  },

  methods: {
    setBasketConfig() {
      if (!this.transportation) return;
      this.deliveryInfo.type = this.transportation.type;
      if (this.transportation.type !== ShopTransportations.Pickup.code) delete this.deliveryInfo.pickup_address;
      this.$emit("set-basket-config");
    },

    // ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Pickup ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅
    selectPickup({ pickup, transportation }) {
      this.transportation = transportation;
      this.deliveryInfo.pickup_address = pickup.address;
      const bill = this.basket.bill;
      if (!bill?.connect_shipping_options?.length && !bill?.vendor_shipping_options?.length && !bill?.extra_shipping_counts) {
        const receiver = this.basket.receiver_info;
        this.basket.receiver_info = { ...pickup, phone: receiver?.phone || pickup.phone, name: receiver?.name || pickup.name };
      }
      this.setBasketConfig();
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
.s--shop-connect-shipping-options {
}
</style>
