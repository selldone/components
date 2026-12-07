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
    :title="$t('global.virtual_item_info.title')"
    class="s-virtual-item"
    icon="vpn_key"
  >
    <template #status>VIT-{{ virtualItem.id }}</template>

    <p class="s-virtual-item__product">
      <v-avatar rounded="lg" size="24">
        <v-img
          :alt="item.product.title"
          :src="getProductImage(item.product_id)"
        />
      </v-avatar>
      <strong>{{ item.product.title }}</strong>
      <variant-item-view-micro
        v-if="item.variant"
        :product-variant="item.variant"
      ></variant-item-view-micro>
    </p>

    <!-- ================== OUTPUT VALUES (SECRETS) =========================-->
    <!-- Each delivered value copies on click. -->

    <dl v-if="hasOutputForm" class="s-order-rows s-order-inset">
      <template v-for="(value, key) in virtualItem.data" :key="key">
        <dt>{{ findElementNameOutput(key) }}</dt>
        <dd v-copy>{{ value }}</dd>
      </template>
    </dl>
  </s-order-card>
</template>

<script lang="ts">
import SOrderCard from "../../order/card/SOrderCard.vue";
import VariantItemViewMicro from "../variant/VariantItemViewMicro.vue";

export default {
  name: "VirtualItemInfo",
  components: { SOrderCard, VariantItemViewMicro },
  props: {
    virtualItem: {
      required: true,
      type: Object,
    },
    basket: {
      require: true,
      type: Object,
    },
    item: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    message: {},

    confirm_by_buyer: false,
  }),

  computed: {
    product() {
      return this.item.product;
    },

    hasOutputForm() {
      return this.product.outputs && this.product.outputs.length > 0;
    },
  },
  created() {
    this.message = this.item.message ? this.item.message : {};
  },

  methods: {
    findElementNameOutput(key) {
      for (let i = 0; i < this.product.outputs.length; i++)
        if (this.product.outputs[i].name === key)
          return this.product.outputs[i].title;
      return key;
    },
  },
};
</script>

<style lang="scss" scoped>
.s-virtual-item {
  &__product {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
  }
  .s-order-inset {
    margin-block-start: 14px;
  }
  dd {
    font-weight: 600;
    cursor: pointer;
  }
}
</style>
