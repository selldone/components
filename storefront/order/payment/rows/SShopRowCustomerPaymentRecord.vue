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
  <!-- A record of a bill (sub) sits indented under that bill. -->
  <tr :class="{ 'ps-4': sub }" class="s--shop-row-customer-payment-record">
    <td>
      <img
        v-if="gateway?.icon || gateway?.logo"
        :src="getShopImagePath(gateway.icon || gateway.logo)"
        class="me-2"
        height="24"
        alt=""
      />
      <bdi v-if="gateway?.name">{{ gateway.name }}</bdi>
      <template v-if="card_label">
        · <bdi>{{ card_label }}</bdi></template
      >
      <template v-else-if="payment.cod">
        · {{ $t("process_center.payment_widget.cod") }}
      </template>
      <small v-if="paymentLabel" class="d-block">{{ paymentLabel }}</small>

      <!-- Recurring payment: whether the subscription is still active -->
      <span
        v-if="isSubscribed || isUnsubscribed"
        :class="{ 's-order-status--green': isSubscribed }"
        class="s-order-status"
      >
        {{
          $t(
            isSubscribed
              ? "order_page.payment.subscribed"
              : "order_page.payment.unsubscribed",
          )
        }}
      </span>
    </td>
    <td class="text-left">
      <u-price :amount="payment.amount" :currency="payment.currency"></u-price>
    </td>
    <!-- Extra facts of this payment, kept under one line that opens them -->
    <td v-if="dated || payment.card?.blockchain || payment.billing_details">
      <time v-if="dated && payment.payment_at">
        {{ getLocalTimeStringSmall(payment.payment_at) }}
      </time>
      <u-payment-card
        v-if="payment.card?.blockchain"
        :card="payment.card"
        :currency="payment.currency"
        :method="payment.method"
        horizontal
      ></u-payment-card>
      <details v-if="payment.billing_details">
        <summary>
          {{ $t("order_page.payment.details") }}
          <v-icon aria-hidden="true" size="16">expand_more</v-icon>
        </summary>
        <u-payment-billing-details
          :billing-detail="payment.billing_details"
        ></u-payment-billing-details>
      </details>
    </td>
  </tr>
</template>

<script lang="ts">
import UPaymentCard from "../../../../ui/payment/card/UPaymentCard.vue";
import UPaymentBillingDetails from "../../../../ui/payment/billing-details/UPaymentBillingDetails.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

export default {
  name: "SShopRowCustomerPaymentRecord",
  mixins: [DateMixin],
  components: { UPaymentBillingDetails, UPaymentCard },
  props: {
    payment: {
      require: true,
    },
    paymentLabel: String,
    /** Show when this payment was made. */
    dated: Boolean,
    sub: {
      default: false,
      type: Boolean,
    },
    isSubscribed: {
      // Show this payment is subscription (recurring payment)
      default: false,
      type: Boolean,
    },

    isUnsubscribed: {
      // Show this payment is subscription but unsubscribed!
      default: false,
      type: Boolean,
    },
  },
  computed: {
    gateway() {
      if (!this.payment) return null;
      return this.payment.gateway;
    },

    /** Brand and last digits of a bank card, such as "Visa •••• 4242". */
    card_label() {
      const card = this.payment?.card;
      if (!card || card.blockchain) return null;
      const last = String(card.card_no ?? "")
        .replace(/\D/g, "")
        .slice(-4);
      const brand = card.brand
        ? card.brand.charAt(0).toUpperCase() + card.brand.slice(1)
        : null;
      return [brand, last && "•••• " + last].filter(Boolean).join(" ");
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
.s--shop-row-customer-payment-record {
  text-align: start;

  .s-order-status {
    display: flex;
    font-weight: 400;
  }
  summary {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }
  }
  details[open] > summary .v-icon {
    transform: rotate(180deg);
  }
}
</style>
