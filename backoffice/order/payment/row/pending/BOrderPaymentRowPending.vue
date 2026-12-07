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
  <tr
    :class="{
      'bg-amber': !modern && transaction.status === 'RequireAction',
      'bg-cyan text-white': !modern && transaction.status === 'Processing',
      'bg-red text-white': !modern && transaction.status === 'Canceled',
    }"
    class="text-start no-inv"
  >
    <td class="py-1">
      <img :src="getShopImagePath(transaction.logo)" class="mx-2" height="24" />
      {{ transaction.name }}
      <b v-if="!modern" class="ms-2 small">({{ $t("global.commons.payment_not_settled") }})</b>
      <i
        v-if="transaction.status === 'Processing'"
        class="fa fa-spinner fa-spin fa-fw mx-2"
      ></i>

      <v-chip
        class="mx-2 my-1 pointer-event-none"
        color="#fff"
        size="small"
        variant="flat"
      >
        <v-icon
          :color="transaction.livemode ? 'green' : 'amber'"
          size="small"
          start
          >{{ transaction.livemode ? "check" : "science" }}
        </v-icon>
        {{
          transaction.livemode
            ? $t("global.commons.livemode")
            : $t("global.commons.debug")
        }}
      </v-chip>

      <!-- ⬬⬬⬬⬬⬬⬬⬬ DIR Action (Direct payment) ⬬⬬⬬⬬⬬⬬⬬ -->
      <!-- ------------------------ Payment receipt in direct payment ----------------------------- -->

      <div v-if="transaction.dir" class="p-2">
        <div
          v-if="payment_receipt"
          class="d-inline-block pa-2 border rounded-lg"
        >
          <v-img
            :src="getShopImagePath(payment_receipt)"
            class="pointer-zoom-in"
            rounded="lg"
            width="160"
            @click="showFullscreen"
          ></v-img>
        </div>
        <v-alert v-else :class="{ 'sd-modern-notice': modern }" :border="modern ? undefined : 'bottom'" :color="modern ? undefined : 'red'"
          >{{
            $t(
              "process_center.payment_widget.payment_receipt_not_uploaded_error",
            )
          }}
        </v-alert>

        <p class="mt-2">
          <i class="fas fa-info-circle me-1"></i>
          {{ $t("process_center.payment_widget.dir_pay_info") }}
        </p>

        <v-btn
          v-if="!readonly"
          :class="{
            disabled:
              transaction.status === TransactionStatus.RequireAction.code,
            'sd-modern-button sd-modern-button--compact sd-modern-button--inline': modern,
          }"
          class="my-3"
          :color="modern ? 'primary' : '#fff'"
          :variant="modern ? 'text' : undefined"
          rounded
          size="large"
          @click="!readonly && $emit('show-confirm-payment-dir', transaction)"
        >
          <v-icon
            v-if="transaction.status === TransactionStatus.Processing.code"
            class="me-2 blink-me"
            color="success"
            size="small"
            >fiber_manual_record
          </v-icon>

          {{ $t("process_center.payment_widget.action_dir_pay") }}
        </v-btn>
      </div>
    </td>
    <td class="text-left">
      <u-price
        :amount="transaction.amount"
        :currency="transaction.currency"
      ></u-price>
    </td>
    <td class="text-subtitle-2">
      {{ $t("global.commons.issued_at") }}:
      {{ getLocalTimeString(transaction.issued_at) }}
      <br />
      {{ $t("global.commons.last_status") }}: {{ transaction.status }}
    </td>
    <td :class="modern ? 'text-start' : 'text-center'">
      <small v-if="modern" class="me-2">{{ $t("global.commons.payment_not_settled") }}</small>
      <v-btn
        v-if="!readonly && transaction.unique_id"
        :loading="busyCheck"
        :class="modern ? 'sd-modern-button sd-modern-button--compact sd-modern-button--inline' : 'mx-2'"
        :color="modern ? 'primary' : undefined"
        size="small"
        :variant="modern ? 'text' : 'flat'"
        @click="
          !readonly && $emit('check:payment', {
            gateway_code: transaction.gateway_code,
            unique_id: transaction.unique_id,
            gateway_name: transaction.name,
          })
        "
      >
        <v-icon>refresh</v-icon>
        check
        <img
          :src="getShopImagePath(transaction.logo)"
          class="mx-1"
          height="20"
        />
        <v-tooltip
          v-if="modern"
          :text="transaction.dir || transaction.cod
            ? $t('process_center.modern.payment_recorded_status_help')
            : $t('process_center.modern.payment_check_help', { gateway: transaction.name })"
          activator="parent" location="top" open-on-focus :persistent="false"
          content-class="sd-modern-tooltip text-start"
        />
      </v-btn>
    </td>
  </tr>
</template>

<script lang="ts">
import { TransactionStatus } from "@selldone/core-js/enums/payment/TransactionStatus";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import ImageMixin from "@selldone/components-vue/mixin/image/ImageMixin.ts";

export default {
  name: "BOrderPaymentRowPending",
  mixins: [DateMixin,ImageMixin],
  props: {
    readonly: Boolean,
    transaction: {
      require: true,
    },
    busyCheck: {},
    modern: { type: Boolean, default: false },
  },
  data: () => ({
    TransactionStatus: TransactionStatus,
    dialog_confirm_dir: false,
  }),

  computed: {
    payment_receipt() {
      return (
        this.transaction.billing_details &&
        this.transaction.billing_details.receipt
      );
    },
  },
};
</script>

<style scoped></style>
