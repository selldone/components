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
  <!-- █████████████████████ 🞇 Service █████████████████████ -->

  <div v-if="isService" class="flex-grow-0" style="min-height: 1rem">
    <s-product-service-form
      :key="variantId"
      :basket="basket"
      :variant-id="variantId"
      :product="$product"
      live-capacity
      modern
      @update:preferences="(val) => $emit('update:preferences', val)"
      @capacity-limit="$emit('capacity-limit', $event)"
    ></s-product-service-form>
  </div>
</template>

<script lang="ts">
import SProductServiceForm from "../../../../storefront/product/service/form/SProductServiceForm.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";

export default {
  name: "SProductSectionService",
  components: {
    SProductServiceForm,
  },
  emits: ["update:preferences", "capacity-limit"],
  inject: ["$shop", "$product"],
  props: {
    preferences: {},
    variantId: [Number, String],
  },

  data: () => ({}),

  computed: {
    isService() {
      return this.$product.type === ProductType.SERVICE.code;
    },

    basket() {
      return this.getBasket(this.$product.type);
    },
  },
  methods: {},
};
</script>

<style lang="scss" scoped></style>
