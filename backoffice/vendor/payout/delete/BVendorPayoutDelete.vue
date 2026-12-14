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
  Refund & delete a payout: the remaining amount goes back to the vendor's
  wallet and the payout leaves the vendor's history. One confirm tick, no undo.
-->
<template>
  <v-card class="b-payout-dialog b-vendor-payout-delete" flat>
    <header class="b-payout-dialog__head">
      <div class="b-payout-dialog__heading">
        <h2 class="b-payout-dialog__title">{{ t("title") }}</h2>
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

    <div class="b-payout-dialog__body b-vendor-payout-delete__body">
      <div class="b-payout-dialog__bar">
        <b-vendor-payout-mark kind="vendor" :vendor="vendor" :size="30" />
        <div class="b-payout-dialog__bar-copy">
          <b
            ><span dir="auto">{{ vendor?.name }}</span> ·
            {{ t("payout_id", { id: payment.id }) }}</b
          >
          <small
            ><b-vendor-payout-mark
              :kind="isStripe ? 'stripe' : 'bank'"
              :size="14"
            />{{ t(isStripe ? "method_stripe" : "method_bank") }} ·
            {{ createdDate }} ·
            <span class="b-vendor-payout-delete__state"
              ><i
                class="sd-modern-status__dot"
                :class="`sd-modern-status__dot--${confirmation.dot}`"
                aria-hidden="true"
              ></i
              >{{
                $t(`marketplace_payouts_list.confirm.${confirmation.key}.label`)
              }}</span
            ></small
          >
        </div>
        <div class="b-vendor-payout-delete__remaining">
          <span class="b-payout-dialog__caption">{{ t("remaining") }}</span>
          <strong
            ><bdi>{{ format(remaining) }}</bdi></strong
          >
        </div>
      </div>

      <ul class="b-vendor-payout-delete__points">
        <li>
          <v-icon size="16" aria-hidden="true">undo</v-icon>
          <i18n-t
            keypath="marketplace_payouts_list.delete.point_wallet"
            tag="span"
            scope="global"
          >
            <template #amount
              ><b>{{ format(remaining) }}</b></template
            >
            <template #vendor
              ><span dir="auto">{{ vendor?.name }}</span></template
            >
            <template #currency>{{ payment.currency }}</template>
          </i18n-t>
        </li>
        <li>
          <v-icon size="16" aria-hidden="true">{{
            isStripe ? "swap_horiz" : "account_balance"
          }}</v-icon>
          <span>{{ t(isStripe ? "point_stripe" : "point_bank") }}</span>
        </li>
        <li>
          <v-icon size="16" aria-hidden="true">visibility</v-icon>
          <span>{{ t("point_history") }}</span>
        </li>
        <li>
          <v-icon size="16" aria-hidden="true">lock</v-icon>
          <span>{{ t("point_final") }}</span>
        </li>
      </ul>

      <b-vendor-payout-wallet-effect
        :vendor="vendor"
        :currency="payment.currency"
        :before="walletsLoaded ? walletBalance : null"
        :after="walletsLoaded ? walletBalance + remaining : null"
        :wallet-id="wallets[payment.currency]?.id || null"
        :title="t('wallet_title')"
      />

      <label class="b-payout-dialog__check">
        <v-checkbox-btn
          v-model="accept"
          color="error"
          density="compact"
          :disabled="busy"
        />
        <span>{{ t("accept", { amount: format(remaining) }) }}</span>
      </label>
    </div>

    <footer class="b-payout-dialog__foot">
      <span class="b-payout-dialog__spacer"></span>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :disabled="busy"
        @click="$emit('close')"
        >{{ $t("global.actions.cancel") }}</v-btn
      >
      <v-btn
        class="sd-modern-button"
        color="error"
        variant="flat"
        prepend-icon="delete_outline"
        :disabled="!accept || !!payment.deleted_at"
        :loading="busy"
        @click="remove"
        >{{ t("submit") }}</v-btn
      >
    </footer>
  </v-card>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BVendorPayoutMark from "../wallet/BVendorPayoutMark.vue";
import BVendorPayoutWalletEffect from "../wallet/BVendorPayoutWalletEffect.vue";
import {
  confirmationOf,
  fetchVendorWallets,
  money,
  remainingOf,
  shortDate,
} from "../wallet/vendorWallets";

export default {
  name: "BVendorPayoutDelete",
  components: { BVendorPayoutMark, BVendorPayoutWalletEffect },
  props: {
    shop: { type: Object, required: true },
    payment: { type: Object, required: true },
  },
  emits: ["remove", "close"],
  data: () => ({
    accept: false,
    busy: false,
    wallets: {},
    walletsLoaded: false,
    walletsRequest: 0,
    removeRequest: 0,
  }),
  computed: {
    vendor() {
      return this.payment.vendor || null;
    },
    isStripe() {
      return this.payment.option === "stripe";
    },
    remaining() {
      return remainingOf(this.payment);
    },
    confirmation() {
      return confirmationOf(this.payment);
    },
    createdDate() {
      return shortDate(this.payment.created_at, this.$i18n?.locale);
    },
    walletBalance() {
      return Number(this.wallets[this.payment.currency]?.balance || 0);
    },
  },
  watch: {
    payment() {
      this.accept = false;
      this.busy = false;
      this.removeRequest++;
      this.fetchWallets();
    },
  },
  created() {
    this.fetchWallets();
  },
  beforeUnmount() {
    this.walletsRequest++;
    this.removeRequest++;
  },
  methods: {
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_payouts_list.delete.${key}`, values);
    },
    format(value) {
      return money(value, this.payment.currency, this.$i18n?.locale);
    },
    fetchWallets() {
      const request = ++this.walletsRequest;
      this.walletsLoaded = false;
      if (!this.payment?.vendor_id) return;
      fetchVendorWallets(this.shop.id, this.payment.vendor_id)
        .then((wallets) => {
          if (request !== this.walletsRequest) return;
          this.wallets = wallets;
          this.walletsLoaded = true;
        })
        .catch(() => {
          // The wallet preview shows "…"; the delete itself does not depend on it.
        });
    },
    remove() {
      if (!this.accept || this.busy || this.payment.deleted_at) return;
      const request = ++this.removeRequest;
      this.busy = true;
      axios
        .delete(
          window.API.DELETE_SHOP_VENDOR_PAYMENT(this.shop.id, this.payment.id),
        )
        .then(({ data }) => {
          if (request !== this.removeRequest) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.$emit("remove", data.id);
          this.$emit("close");
          NotificationService.showSuccessAlert(
            this.t("done_title"),
            this.t("done_text", { amount: this.format(this.remaining) }),
          );
        })
        .catch((error) => {
          if (request === this.removeRequest)
            NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (request === this.removeRequest) this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped src="../wallet/payoutDialog.scss"></style>
<style lang="scss" scoped>
.b-vendor-payout-delete {
  &__body {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  &__state {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  &__remaining {
    flex: none;
    text-align: end;
    strong {
      display: block;
      font-size: 16px;
      font-weight: 600;
      line-height: 22px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
  }
  &__points {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    li {
      display: flex;
      gap: 10px;
      font-size: 13px;
      line-height: 20px;
      > .v-icon {
        flex: none;
        margin-block-start: 2px;
        color: var(--sd-modern-muted);
      }
      b {
        font-weight: 600;
      }
    }
  }
}
</style>
