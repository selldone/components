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
  <!-- A payment that is not settled yet: its state, the way to settle it and, for a direct payment, where to send the money -->
  <tr class="s-order-pay-pending text-start">
    <td>
      <img
        v-if="transaction.logo"
        :src="getShopImagePath(transaction.logo)"
        alt=""
        class="me-2"
        height="24"
      />
      {{ transaction.name }}
    </td>
    <!-- A direct payment names its amount in the transfer details below. -->
    <td class="text-left">
      <u-price
        v-if="!transaction.dir"
        :amount="transaction.amount"
        :currency="transaction.currency"
      ></u-price>
    </td>
    <td>
      {{
        transaction.status === "RequireAction"
          ? $t("global.commons.payment_not_settled")
          : getTransactionStatusName(transaction.status)
      }}
      <v-progress-circular
        v-if="transaction.status === 'Processing'"
        indeterminate
        size="12"
        width="2"
      />
      <template v-if="!transaction.livemode">
        · {{ $t("global.status.test") }}
      </template>
      <time class="d-block">
        {{ $t("global.commons.issued_at") }}:
        {{ getLocalTimeStringSmall(transaction.issued_at) }}
      </time>

      <div
        v-if="
          transaction.status === 'RequireAction' &&
          !transaction.expired &&
          !transaction.cod &&
          !transaction.cash &&
          !transaction.dir
        "
        class="s-order-pay-pending__actions"
      >
        <v-btn
          block
          class="s-order-btn"
          variant="outlined"
          @click="
            TryToPayOrder(
              transaction.gateway_code,
              transaction.id,
              $route.params.basket_id,
            )
          "
        >
          {{ $t("global.actions.pay_now") }}
          <img
            v-if="transaction.icon"
            :src="getShopImagePath(transaction.icon)"
            alt=""
            class="ms-2"
            height="18"
            width="18"
          />
        </v-btn>

        <v-btn
          v-if="!order?.cod_deposit && !order?.service_deposit"
          block
          class="s-order-btn"
          color="primary"
          variant="text"
          @click="changePaymentMethod(transaction)"
        >
          {{ $t("global.actions.change_payment_method") }}
        </v-btn>
      </div>

      <!-- ------------------------ Payment receipt in direct payment ----------------------------- -->
      <s-image-uploader
        v-if="transaction.dir && transaction.status !== 'Succeeded'"
        :image="payment_receipt ? getShopImagePath(payment_receipt) : undefined"
        :label="
          payment_receipt
            ? $t('pending_payment.upload_payment_receipt_done')
            : $t('pending_payment.upload_payment_receipt')
        "
        :placeholder-image="
          require('../../../../assets/placeholders/image/payment-check.png')
        "
        :server="
          window.XAPI.POST_UPLOAD_DIRECT_PAYMENT_RECEIPT(
            shop_name,
            transaction.id,
            transaction.currency,
          )
        "
        :extra-params="{
          code: order?.code /*Guest Code*/,
        }"
        allow-image-transform
        auto-compact
        class="mt-2"
        max-file-size="16MB"
        @new-path="
          (path) => {
            transaction.billing_details = { receipt: path };
            transaction.status = 'Processing';
            fetchBasketAndShop();
          }
        "
      ></s-image-uploader>
      <v-img
        v-else-if="transaction.dir && payment_receipt"
        :src="getShopImagePath(payment_receipt)"
        class="pointer-zoom-in mt-2"
        max-width="240"
        rounded="lg"
        @click="showFullscreen"
      ></v-img>

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Public Form Info ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <!-- Payment card to card or money transfer bank info in DIR (Direct) payments-->

      <div v-if="public_form" class="s-order-pay-pending__form">
        <span class="s-order-cap">
          {{ $t("pending_payment.public_form_title") }}
        </span>
        <template v-for="(val, key) in public_form" :key="key">
          <div v-if="key.toLowerCase() === 'qr'" class="text-center">
            <p v-if="val.includes('::')" class="text-start">
              {{ extractLabel(val, key) }}
            </p>

            <u-qrcode
              :options="{
                width: 200,
                color: { dark: '#333', light: '#FFFFFF00' },
              }"
              :value="extractValue(val)"
            />
          </div>

          <p v-else>
            {{ extractLabel(val, key) }}
            <strong>{{ extractValue(val) }}</strong>
          </p>
        </template>
      </div>
    </td>
  </tr>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { TransactionStatus } from "@selldone/core-js/enums/payment/TransactionStatus";
import SImageUploader from "../../../../ui/uploader/SImageUploader.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import ImageMixin from "@selldone/components-vue/mixin/image/ImageMixin.ts";

export default {
  name: "SShopRowCustomerPendingPayment",
  mixins: [DateMixin, ImageMixin],
  components: { SImageUploader },
  props: {
    transaction: {
      require: true,
    },
    order: {
      require: true,
    },
  },

  computed: {
    payment_receipt() {
      return (
        this.transaction.billing_details &&
        this.transaction.billing_details.receipt
      );
    },
    public_form() {
      return this.transaction.dir && this.transaction.public_form;
    },
  },
  methods: {
    getTransactionStatusName(status) {
      if (!TransactionStatus[status]) return "NOT FOUND!";
      return this.$t(TransactionStatus[status].name);
    },

    extractLabel(val, def) {
      const arr = val.split("::");
      if (arr.length < 2) return def;
      return arr[0];
    },
    extractValue(val) {
      const arr = val.split("::");
      if (arr.length < 2) return val;
      arr.splice(0, 1);
      return arr.join("::");
    },

    changePaymentMethod(transaction) {
      NotificationService.openConfirmationAlert(
        "Change the payment method",
        "Are you sure about switching payment methods?",
        "Yes, Show payment options",
        () => {
          this.TryToPayOrder(
            transaction.gateway_code,
            transaction.id,
            this.$route.params.basket_id,
            true,
          );
        },
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.s-order-pay-pending {
  &__actions {
    display: grid;
    gap: 4px;
    margin-block: 10px 2px;
  }
  // Transfer details of a direct payment: each value under its label.
  &__form {
    margin-block-start: 10px;
    padding: 12px;
    border-radius: 12px;
    background-color: rgb(var(--v-theme-surface));

    p + p {
      margin-block-start: 8px;
    }
    strong {
      display: block;
      font-size: 14px;
      line-height: 22px;
      color: rgb(var(--v-theme-on-surface));
      unicode-bidi: plaintext;
    }
  }
}
</style>
