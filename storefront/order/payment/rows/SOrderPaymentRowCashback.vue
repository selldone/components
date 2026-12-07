<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <!------------ Cashback ------------>
  <tr v-if="cashback_order" class="s-order-pay-cashback text-start">
    <!-- One line; a long program name is cut and stays readable on hover -->
    <td
      :title="
        [cashback?.title, cashback?.description].filter(Boolean).join(' · ')
      "
    >
      <img
        class="me-2"
        height="24"
        src="@selldone/components-vue/assets/icons/cashback-outline.svg"
        width="24"
      />
      {{ $t("global.commons.cashback") }}
      <template v-if="cashback?.title"> · {{ cashback.title }}</template>
    </td>
    <td class="text-left">
      <u-price
        :amount="cashback_order.amount_cashback"
        :currency="cashback_order.currency"
      ></u-price>
    </td>
  </tr>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "SOrderPaymentRowCashback",
  props: {
    order: Object,
  },
  computed: {
    cashback_order() {
      return this.order?.cashback_order;
    },
    cashback() {
      return this.cashback_order?.cashback;
    },
  },
});
</script>

<style scoped lang="scss">
.s-order-pay-cashback > td:first-child {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
