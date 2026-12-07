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
  <ul v-if="modern" class="orders-que--modern" role="list">
    <li v-for="item in list" :key="item.code">
      <v-icon size="16" aria-hidden="true">{{ item.icon }}</v-icon>
      <span class="orders-que__stage">
        <span class="orders-que__stage-label">{{ $t(item.name) }}</span>
        <span class="orders-que__bar" aria-hidden="true"
          ><span :style="{ width: share(item.code) }"
        /></span>
      </span>
      <b>{{ numeralFormat(getQueCountBasketsByType(item.code), "0,0") }}</b>
    </li>
    <!-- Files are delivered on payment; other types have no stages on this card yet. -->
    <li v-if="!list.length" class="orders-que__auto">
      <v-icon size="16" aria-hidden="true">emoji_food_beverage</v-icon>
      <span class="orders-que__stage-label">{{
        $t(
          type === ProductType.FILE.code
            ? "b_product_dashboard.overview.stages_file"
            : "b_product_dashboard.overview.stages_none",
        )
      }}</span>
    </li>
  </ul>
  <div
    v-else
    class="d-flex justify-content-between align-items-center text-center"
  >
    <div
      v-for="(item, index) in list"
      :key="item.code"
      :title="$t(item.name)"
      class="flex-grow-1 d-flex align-center"
    >
      <span :title="$t(item.name)" class="flex-grow-1">
        <v-icon class="me-1" size="16"> {{ item.icon }}</v-icon>
        <b>
          {{ numeralFormat(getQueCountBasketsByType(item.code), "0,0") }}
        </b>
      </span>

      <v-icon
        v-if="index !== list.length - 1"
        :color="dark ? '#fff' : '#000'"
        class="flex-grow-1 op-0-7 flip-rtl"
        size="16"
      >
        trending_flat
      </v-icon>
    </div>

    <span v-if="!list.length" class="ma-auto"
      ><v-icon class="me-1">emoji_food_beverage</v-icon>
      {{ $t("global.commons.auto") }}</span
    >
  </div>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import { Basket } from "@selldone/core-js";

export default {
  name: "OrdersQue",
  props: {
    modern: Boolean,
    orderQue: {
      required: true,
      type: Array,
    },
    type: {
      required: true,
      type: String,
    },
    dark: {
      deafult: false,
      type: Boolean,
    },
  },

  data: () => ({ ProductType }),
  computed: {
    list() {
      if (this.type === ProductType.PHYSICAL.code || this.type === "AVO")
        return [
          Basket.PhysicalOrderStates.CheckQueue,
          Basket.PhysicalOrderStates.OrderConfirm,
          Basket.PhysicalOrderStates.PreparingOrder,
          Basket.PhysicalOrderStates.SentOrder,
        ];
      else if (this.type === ProductType.VIRTUAL.code)
        return [
          Basket.VirtualOrderStates.CheckQueue,
          Basket.VirtualOrderStates.OrderConfirm,
          Basket.VirtualOrderStates.PreparingOrder,
        ];
      else if (this.type === ProductType.FILE.code) return [];

      return [];
    },
  },
  methods: {
    share(delivery_state) {
      const total = this.list.reduce(
        (sum, item) => sum + this.getQueCountBasketsByType(item.code),
        0,
      );
      const count = this.getQueCountBasketsByType(delivery_state);
      return total && count ? `${Math.max(2, (100 * count) / total)}%` : "0%";
    },
    getQueCountBasketsByType(delivery_state) {
      let order_que = this.orderQue.find((basket) => {
        return (
          (basket.type === this.type || this.type === "AVO") &&
          basket.delivery_state === delivery_state
        );
      });
      return order_que ? order_que.count : 0;
    },
  },
};
</script>

<style scoped>
.orders-que--modern {
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}
.orders-que--modern > li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) 44px;
  gap: 10px;
  align-items: center;
  padding-block: 7px;
}
.orders-que__stage {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.orders-que__stage-label {
  font-size: 13px;
  line-height: 19px;
}
.orders-que__bar {
  display: block;
  height: 6px;
  overflow: hidden;
  border-radius: 3px;
  background: var(--sd-modern-inset);
}
.orders-que__bar > span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: rgb(var(--v-theme-on-surface));
  opacity: 0.78;
}
.orders-que--modern b {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.orders-que__auto {
  grid-template-columns: 18px minmax(0, 1fr) !important;
  align-items: start !important;
  color: var(--sd-modern-muted);
}
</style>
