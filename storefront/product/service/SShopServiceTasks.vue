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
    :title="$t('order_page.service.title')"
    class="s--shop-service-tasks"
    icon="checklist"
  >
    <section v-if="basket.service_messages?.length" class="mb-4">
      <h3 class="text-subtitle-1 font-weight-bold">{{ $t('global.commons.messages') }}</h3>
      <article v-for="(message, index) in basket.service_messages" :key="index" class="mt-2">
        <strong>{{ $t('global.commons.vendor') }} · {{ items.find(item => item.id === message.item_id)?.product?.title }}</strong>
        <time class="ms-2 text-caption" :datetime="message.sent_at">{{ $d(new Date(message.sent_at)) }}</time>
        <p dir="auto" class="s--shop-service-tasks__message">{{ message.text }}</p>
      </article>
    </section>
    <service-billing-item
      v-for="item in items"
      :key="item.id"
      :basket="basket"
      :initial-expand="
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
      require: true,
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
    in_this_step() {
      return (
        this.basket.status === Basket.Status.Payed.code &&
        this.basket.delivery_state ===
          Basket.ServiceOrderStates.PreparingOrder.code
      );
    },
  },
  methods: {},
  created() {},
};
</script>

<style lang="scss" scoped>
// The shared service item keeps its own structure; here it takes the flat look and type scale of the order card.
.s--shop-service-tasks {
  &__message {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  &__item + &__item {
    margin-block-start: 16px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--order-line);
  }
  &__item :deep(.text-subtitle-2),
  &__item :deep(.v-list-subheader) {
    min-height: 0;
    padding-inline: 0;
    font-size: 13px;
    line-height: 20px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--order-muted);
  }
  // Sections of one service: tasks, appointment, booking, charges.
  &__item :deep(.widget-box) {
    margin: 12px 0 0 !important;
    padding: 14px;
    border: 0;
    border-radius: 14px;
    background: var(--order-soft);
    box-shadow: none;
  }
  // The legacy widget title size is forced, so the override has to be forced too.
  &__item :deep(.widget-box h2) {
    font-size: 14px !important;
    line-height: 22px;
    font-weight: 600;
    letter-spacing: 0;
  }
  &__item :deep(.widget-box h2 .v-icon) {
    font-size: 18px;
  }
  &__item :deep(.task-title) {
    margin: 0;
    font-size: 14px;
    line-height: 22px;
  }
}
</style>
