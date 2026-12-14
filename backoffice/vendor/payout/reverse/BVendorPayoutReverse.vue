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

<!--
  Reverse funds: move part of a payout back to the vendor's wallet, up to what
  remains. Modern shows the wallet now → after; without `modern` it keeps the
  older form used on the order page.
-->
<template>
  <v-card v-if="modern" class="b-payout-dialog b-vendor-payout-reverse" flat>
    <header class="b-payout-dialog__head">
      <div class="b-payout-dialog__heading">
        <h2 class="b-payout-dialog__title">{{ t("title") }}</h2>
        <p class="b-payout-dialog__sub">{{ t("subtitle") }}</p>
      </div>
      <v-btn
        icon
        variant="text"
        class="sd-modern-icon-button b-payout-dialog__close"
        :aria-label="$t('global.actions.close')"
        :disabled="busy"
        @click="$emit('close')"
      >
        <v-icon aria-hidden="true">close</v-icon>
        <v-tooltip
          activator="parent"
          location="top"
          open-on-focus
          content-class="sd-modern-tooltip text-start"
          >{{ $t("global.actions.close") }}</v-tooltip
        >
      </v-btn>
    </header>
    <div class="b-payout-dialog__body b-vendor-payout-reverse__body">
      <div class="b-payout-dialog__bar">
        <b-vendor-payout-mark kind="vendor" :vendor="vendor" :size="30" />
        <div class="b-payout-dialog__bar-copy">
          <b
            ><span dir="auto">{{ vendor?.name }}</span> ·
            {{ t("payout_id", { id: payment.id }) }}</b
          >
          <small
            ><b-vendor-payout-mark
              :kind="payment.option === 'stripe' ? 'stripe' : 'bank'"
              :size="14"
            />{{ methodName }} · {{ createdDate }}</small
          >
        </div>
        <dl class="b-payout-dialog__totals">
          <div>
            <dt class="b-payout-dialog__caption">{{ t("original") }}</dt>
            <dd>
              <strong
                ><bdi>{{ format(payment.amount) }}</bdi></strong
              >
            </dd>
          </div>
          <div>
            <dt class="b-payout-dialog__caption">{{ t("reversed") }}</dt>
            <dd>
              <strong
                ><bdi>{{
                  reversed ? format(-reversed) : format(0)
                }}</bdi></strong
              >
            </dd>
          </div>
          <div>
            <dt class="b-payout-dialog__caption">{{ t("remaining") }}</dt>
            <dd>
              <strong class="b-payout-dialog__total--strong"
                ><bdi>{{ format(remains_amount) }}</bdi></strong
              >
            </dd>
          </div>
        </dl>
      </div>

      <p
        v-if="payment.deleted_at || remains_amount <= 0"
        class="b-payout-dialog__notice"
        role="status"
      >
        <v-icon size="16" aria-hidden="true">info_outline</v-icon>
        <span class="b-payout-dialog__notice-body">{{
          t(payment.deleted_at ? "deleted" : "nothing_left")
        }}</span>
      </p>

      <div class="b-vendor-payout-reverse__fields">
        <div>
          <span class="b-payout-dialog__label">{{ t("currency") }}</span>
          <span class="b-vendor-payout-reverse__locked">
            <b-vendor-payout-mark
              kind="currency"
              :currency="currency"
              :size="20"
            />
            <b>{{ currency }}</b>
            <v-icon size="15" aria-hidden="true">lock</v-icon>
          </span>
          <p class="b-payout-dialog__field-hint">{{ t("currency_hint") }}</p>
        </div>
        <div>
          <div class="b-vendor-payout-reverse__amount-row">
            <u-price-input
              v-model="amount"
              :currency="currency"
              :prefix="symbol"
              :suffix="currency"
              :label="t('amount')"
              :disabled="locked"
              variant="underlined"
              class="b-payout-dialog__amount"
              update-on-input
              hide-details
            />
            <v-btn
              v-if="!locked && Number(amount) !== remains_amount"
              class="b-payout-dialog__small-button b-vendor-payout-reverse__all"
              variant="outlined"
              @click="amount = remains_amount"
              >{{ t("all", { amount: format(remains_amount) }) }}</v-btn
            >
          </div>
          <p
            class="b-payout-dialog__field-hint"
            :class="{ 'b-payout-dialog__field-hint--amber': tooMuch }"
            aria-live="polite"
          >
            {{ t("amount_hint", { amount: format(remains_amount) }) }}
          </p>
        </div>
      </div>

      <div>
        <label for="b-payout-reverse-reason" class="b-payout-dialog__label">{{
          t("reason")
        }}</label>
        <v-textarea
          id="b-payout-reverse-reason"
          v-model="reason"
          :disabled="locked"
          class="b-payout-dialog__note-box b-vendor-payout-reverse__reason"
          variant="outlined"
          rows="2"
          auto-grow
          hide-details
          dir="auto"
        />
        <p class="b-payout-dialog__seen">
          <v-icon size="14" aria-hidden="true">visibility</v-icon
          >{{ t("reason_seen", { vendor: vendor?.name || "" }) }}
        </p>
      </div>

      <b-vendor-payout-wallet-effect
        :vendor="vendor"
        :currency="currency"
        :before="walletsLoaded ? walletBalance : null"
        :after="walletsLoaded ? walletBalance + reverseAmount : null"
        :wallet-id="wallets[currency]?.id || null"
        :title="t('wallet_title')"
        :note="t('wallet_note')"
      />

      <div
        v-if="payment.option === 'stripe' && !locked"
        class="b-payout-dialog__notice"
      >
        <v-icon size="16" aria-hidden="true">swap_horiz</v-icon>
        <span class="b-payout-dialog__notice-body"
          ><b>{{
            t("stripe_title", { amount: format(reverseAmount) })
          }}</b>
          {{ t("stripe_text", { vendor: vendor?.name || "" }) }}</span
        >
      </div>
    </div>

    <footer class="b-payout-dialog__foot">
      <p class="b-payout-dialog__hint">
        <v-icon size="15" aria-hidden="true">info_outline</v-icon
        ><span>{{ t("footer") }}</span>
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :disabled="busy"
        @click="$emit('close')"
        >{{ $t("global.actions.cancel") }}</v-btn
      >
      <v-btn
        v-if="!payment.deleted_at"
        class="sd-modern-button"
        color="error"
        variant="flat"
        prepend-icon="undo"
        :disabled="!canReverseModern"
        :loading="busy"
        @click="reverseTransfer"
        >{{ t("submit", { amount: format(reverseAmount) }) }}</v-btn
      >
    </footer>
  </v-card>

  <v-card v-else class="text-start" flat>
    <v-card-title></v-card-title>
    <v-card-text>
      <div class="widget-box mb-5">
        <u-widget-header icon="move_up" title="Revers transfer">
        </u-widget-header>

        <v-list-subheader>
          <div>
            <b>Important! </b>
            Following each reversal, funds will be added to the vendor's virtual
            wallet within your marketplace. If you need to issue a refund for an
            order or provide a partial refund while simultaneously deducting the
            amount from the vendor's wallet, please perform a
            <b>Vendor Refund</b> on the order page.
          </div>
        </v-list-subheader>

        <!-- Visual fund flow -->
        <div class="text-center d-flex align-center justify-center" dir="ltr">
          <div class="min-width-100">
            <v-icon>wallet</v-icon>
            <small class="d-block">Vendor wallet</small>
          </div>
          <v-icon class="rotate-180 mb-4">trending_flat</v-icon>
          <div class="min-width-100">
            <v-icon>account_balance</v-icon>
            <small class="d-block">Vendor account</small>
          </div>
        </div>

        <v-list-subheader>
          This is the detailed information about the payment and the history of
          any reversal transactions associated with it.
        </v-list-subheader>
        <b-vendor-payout-history :payment="payment"></b-vendor-payout-history>
      </div>

      <div class="widget-box mb-5">
        <u-widget-header :title="option" icon="account_balance">
        </u-widget-header>

        <v-list-subheader>
          This payment is transferred to the vendor, but under certain
          circumstances, such as order cancellation or partial order refund, a
          reversal can be applied.
        </v-list-subheader>

        <u-pods-panel>
          <u-pod-node icon="business" title="You"></u-pod-node>
          <u-pod-wire backward></u-pod-wire>
          <u-pod-node :image="vendor?.icon" :title="`Vendor ${vendor?.name}`">
          </u-pod-node>
        </u-pods-panel>

        <u-text-value-box
          v-for="(it, k) in payment.meta"
          :key="k"
          :label="getName(k)"
          vb50
          >{{ it }}
        </u-text-value-box>
      </div>

      <div class="widget-box mb-5">
        <u-widget-header icon="paid" title="Reversing transfer">
        </u-widget-header>

        <v-list-subheader
          >Initiate a reverse transfer from the vendor account back to your
          primary account. This option can be utilized for partial refunds.
        </v-list-subheader>

        <u-currency-input
          :label="$t('global.commons.currency')"
          :return-object="false"
          :value="currency"
          disabled
          variant="underlined"
        ></u-currency-input>
        <u-price-input
          v-model="amount"
          :currency="currency"
          :error-messages="
            amount > remains_amount
              ? 'The remaining amount has been exceeded.'
              : undefined
          "
          :label="$t('global.commons.amount')"
          :messages="`Remains amount: ${remains_amount} ${currency}`"
          class="strong-field"
          variant="underlined"
        ></u-price-input>

        <v-textarea
          v-model="reason"
          :label="$t('global.commons.note')"
          append-inner-icon="sticky_note_2"
          auto-grow
          hide-details
          persistent-placeholder
          placeholder="You can attach a note here... It's visible to the vendor."
          rows="2"
          variant="underlined"
        >
        </v-textarea>
        <u-smart-suggestion
          :samples="$tm('suggestions.vendor_payment.reverse_fund_reason')"
          @select="(v) => (reason = v)"
        >
        </u-smart-suggestion>
      </div>
    </v-card-text>

    <v-card-actions>
      <div class="widget-buttons">
        <v-btn size="x-large" variant="text" @click="$emit('close')">
          <v-icon start>close</v-icon>
          {{ $t("global.actions.close") }}
        </v-btn>

        <v-btn
          :class="{ disabled: !amount || amount > remains_amount }"
          :loading="busy"
          color="red"
          size="x-large"
          variant="flat"
          @click="reverseTransfer"
        >
          <v-icon class="me-1">remove</v-icon>
          {{ $t("global.actions.reverse_fund") }}
        </v-btn>
      </div>
    </v-card-actions>
  </v-card>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import UCurrencyInput from "../../../../ui/currency/input/UCurrencyInput.vue";
import UPodsPanel from "../../../../ui/pod/panel/UPodsPanel.vue";
import UPodNode from "../../../../ui/pod/node/UPodNode.vue";
import UPodWire from "../../../../ui/pod/wire/UPodWire.vue";
import UTextValueBox from "../../../../ui/text/value-box/UTextValueBox.vue";
import BVendorPayoutHistory from "../../../vendor/payout/history/BVendorPayoutHistory.vue";
import USmartSuggestion from "../../../../ui/smart/suggestion/USmartSuggestion.vue";
import BVendorBox from "../../../vendor/box/BVendorBox.vue";
import BVendorPayoutMark from "../wallet/BVendorPayoutMark.vue";
import BVendorPayoutWalletEffect from "../wallet/BVendorPayoutWalletEffect.vue";
import {
  currencySymbol,
  fetchVendorWallets,
  money,
  remainingOf,
  shortDate,
} from "../wallet/vendorWallets";

export default {
  name: "BVendorPayoutReverse",
  mixins: [],
  components: {
    BVendorBox,
    USmartSuggestion,
    BVendorPayoutHistory,

    UTextValueBox,
    UPodWire,
    UPodNode,
    UPodsPanel,

    UCurrencyInput,
    UPriceInput,
    BVendorPayoutMark,
    BVendorPayoutWalletEffect,
  },
  props: {
    modern: { type: Boolean, default: false },
    shop: {
      required: true,
    },

    payment: { required: true },
  },
  emits: ["update", "update:account", "close"],
  data: () => ({
    busy: false,
    reverseRequest: null,

    amount: 0,
    reason: null,

    wallets: {}, // { USD: { id, balance } }
    walletsLoaded: false,
    walletsRequest: 0,
  }),
  computed: {
    canReverseModern() {
      return !!(
        this.payment?.id &&
        !this.payment.deleted_at &&
        !this.busy &&
        Number.isFinite(Number(this.amount)) &&
        Number(this.amount) > 0 &&
        Number(this.amount) <= this.remains_amount
      );
    },
    option() {
      return this.payment.option;
    },
    vendor() {
      return this.payment.vendor;
    },
    currency() {
      return this.payment.currency;
    },
    remains_amount() {
      return this.payment.amount - (this.payment.reversal || 0);
    },

    // ▃▃▃▃▃▃▃▃▃▃▃▃▃ Modern ▃▃▃▃▃▃▃▃▃▃▃▃▃
    locked() {
      return this.busy || !!this.payment.deleted_at || this.remains_amount <= 0;
    },
    reversed() {
      return Number(this.payment.reversal || 0);
    },
    reverseAmount() {
      const amount = Number(this.amount);
      return Number.isFinite(amount) && amount > 0 ? amount : 0;
    },
    tooMuch() {
      return this.reverseAmount > remainingOf(this.payment);
    },
    walletBalance() {
      return Number(this.wallets[this.currency]?.balance || 0);
    },
    symbol() {
      return currencySymbol(this.currency, this.$i18n?.locale);
    },
    methodName() {
      return this.t(
        this.payment.option === "stripe" ? "method_stripe" : "method_bank",
      );
    },
    createdDate() {
      return shortDate(this.payment.created_at, this.$i18n?.locale);
    },
  },

  watch: {
    payment() {
      this.amount = 0;
      this.reason = null;
      if (this.modern) {
        this.reverseRequest = null;
        this.busy = false;
        this.fetchWallets();
      }
    },
    "shop.id"() {
      if (!this.modern) return;
      this.reverseRequest = null;
      this.busy = false;
      this.amount = 0;
      this.reason = null;
    },
  },

  created() {
    if (this.modern) this.fetchWallets();
  },

  beforeUnmount() {
    this.reverseRequest = null;
    this.walletsRequest++;
  },

  methods: {
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_payouts_list.reverse.${key}`, values);
    },
    format(value) {
      return money(value, this.currency, this.$i18n?.locale);
    },
    fetchWallets() {
      const request = ++this.walletsRequest;
      this.wallets = {};
      this.walletsLoaded = false;
      const vendorId = this.payment?.vendor_id;
      if (!vendorId) return;
      fetchVendorWallets(this.shop.id, vendorId)
        .then((wallets) => {
          if (request !== this.walletsRequest) return;
          this.wallets = wallets;
          this.walletsLoaded = true;
        })
        .catch(() => {
          // The wallet preview shows "…"; reversing does not depend on it.
        });
    },
    //――――――――――――――――――――――― Revers transfer ―――――――――――――――――――――――
    reverseTransfer() {
      if (this.modern && !this.canReverseModern) return;
      const modern = this.modern;
      const payment = this.payment;
      const paymentId = payment.id;
      const shopId = this.shop.id;
      const request = Symbol();
      if (modern) this.reverseRequest = request;
      // A completed request must only affect the dialog that submitted it.
      const isCurrent = () =>
        !modern ||
        (this.modern &&
          this.reverseRequest === request &&
          this.payment === payment &&
          this.payment.id === paymentId &&
          this.shop.id === shopId);
      this.busy = true;

      return axios
        .post(
          window.API.POST_SHOP_VENDOR_PAYMENT_REVERSE_TRANSFER(
            shopId,
            paymentId,
          ),
          {
            currency: this.currency,
            amount: this.modern
              ? Number(this.amount)
              : (this.reverse ? -1 : 1) * this.amount,
            reason: this.reason,
          },
        )
        .then(({ data }) => {
          if (!isCurrent()) return;
          if (!data.error) {
            Object.assign(this.payment, data.payment); // Update current payment.
            this.$emit("update", data.payment);
            if (data.account) this.$emit("update:account", data.account);
            if (!isCurrent()) return;
            this.$emit("close");
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          if (!isCurrent()) return;
          NotificationService.showLaravelError(error);
        })

        .finally(() => {
          if (!isCurrent()) return;
          this.busy = false;
          if (modern) this.reverseRequest = null;
        });
    },
  },
};
</script>

<style lang="scss" scoped src="../wallet/payoutDialog.scss"></style>
<style lang="scss" scoped>
.b-vendor-payout-reverse {
  &__body {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  &__fields {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    align-items: start;
    gap: 18px;
  }
  &__locked {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    border-block-end: 1px dashed rgba(0, 0, 0, 0.38);
    b {
      flex: 1;
      font-size: 14px;
      font-weight: 500;
    }
    .v-icon {
      color: var(--sd-modern-muted);
    }
  }
  &__amount-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 10px;
  }
  &__all.v-btn {
    height: 28px;
    margin-block-end: 10px;
  }
  &__reason :deep(textarea) {
    min-height: 56px;
  }
}
@media (max-width: 599px) {
  .b-vendor-payout-reverse__fields {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
}
</style>
