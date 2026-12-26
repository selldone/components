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
    v-if="basket && (services.length || basket.service_messages?.length)"
    :title="$t('order_page.service.title')"
    class="s--shop-service-tasks"
    icon="checklist"
  >
    <section v-if="basket.service_messages?.length" class="s--shop-service-tasks__messages s-order-inset">
      <h3>{{ $t("global.commons.messages") }}</h3>
      <article v-for="(message, index) in basket.service_messages" :key="index">
        <header>
          <strong>{{ [$t("global.commons.vendor"), serviceTitles[message.item_id]].filter(Boolean).join(" · ") }}</strong>
          <time v-if="message.sent_at && Number.isFinite(Date.parse(message.sent_at))" class="s-order-muted" :datetime="message.sent_at">{{ $d(new Date(message.sent_at), { dateStyle: "medium", timeStyle: "short" }) }}</time>
        </header>
        <p dir="auto">{{ message.text }}</p>
      </article>
    </section>
    <service-billing-item
      v-for="item in services"
      :key="basket.id + '-' + item.id"
      :basket="basket"
      :initial-expand="
        services.length === 1 ||
        !!item.service_reservation ||
        ['RENTAL', 'BOOKING'].includes(item.product.outputs?.type) ||
        in_this_step ||
        basket.delivery_state === ServiceOrderStates.ToCustomer.code
      "
      :item="item"
      :product="item.product"
      class="s--shop-service-tasks__item"
    ></service-billing-item>
  </s-order-card>
</template>

<script lang="ts">
import ServiceBillingItem from "../../../storefront/order/billing/ServiceBillingItem.vue";
import SOrderCard from "../../order/card/SOrderCard.vue";
import { Basket } from "@selldone/core-js";

export default {
  name: "SShopServiceTasks",
  components: { SOrderCard, ServiceBillingItem },
  props: {
    basket: {
      required: true,
      type: Object,
    },
    items: {
      required: true,
      type: Array,
    },
  },

  data: function () {
    return {
      ServiceOrderStates: Basket.ServiceOrderStates,
    };
  },

  computed: {
    services() {
      return this.items?.filter((item) => item?.product) ?? [];
    },
    serviceTitles() {
      return Object.fromEntries(this.services.map((item) => [item.id, item.product.title]));
    },
    in_this_step() {
      return (
        this.basket.status === Basket.Status.Payed.code &&
        this.basket.delivery_state ===
          Basket.ServiceOrderStates.PreparingOrder.code
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.s--shop-service-tasks {
  &__messages {
    display: grid;
    gap: 12px;
    margin-block-end: 18px;

    h3 { margin: 0; font-size: 15px; font-weight: 600; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; }
    p { white-space: pre-wrap; overflow-wrap: anywhere; }
    article + article { padding-block-start: 10px; border-block-start: 1px solid var(--order-line); }
  }
  &__item + &__item {
    margin-block-start: 16px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--order-line);
  }
}
</style>
