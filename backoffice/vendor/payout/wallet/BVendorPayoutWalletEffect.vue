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
  The vendor's wallet now → after a payout, a reversal or a refund & delete.
  Shown by every payout dialog so the consequence is visible before saving.
-->
<template>
  <section class="b-wallet-effect" :aria-label="title" aria-live="polite">
    <div class="b-wallet-effect__head">
      <b-vendor-payout-mark kind="vendor" :vendor="vendor" :size="22" />
      <span class="b-wallet-effect__title"
        >{{ title
        }}<span class="b-wallet-effect__muted"
          >&nbsp;· <span dir="auto">{{ vendor?.name }}</span> ·
          <bdi>{{ currency }}</bdi></span
        ></span
      >
      <router-link
        v-if="transactionsRoute"
        :to="transactionsRoute"
        target="_blank"
        rel="noopener noreferrer"
        class="b-wallet-effect__link"
        >{{ $t("marketplace_payouts_list.dialog.wallet.transactions")
        }}<v-icon size="13" aria-hidden="true">north_east</v-icon></router-link
      >
    </div>
    <div class="b-wallet-effect__grid">
      <div class="b-wallet-effect__box">
        <span class="b-wallet-effect__caption">{{
          $t("marketplace_payouts_list.dialog.wallet.now")
        }}</span>
        <span
          class="b-wallet-effect__now"
          :class="{ 'b-wallet-effect__red': before !== null && before < 0 }"
          ><bdi>{{ format(before) }}</bdi></span
        >
      </div>
      <v-icon class="b-wallet-effect__arrow" size="18" aria-hidden="true"
        >east</v-icon
      >
      <div class="b-wallet-effect__box">
        <span class="b-wallet-effect__caption">{{
          $t("marketplace_payouts_list.dialog.wallet.after")
        }}</span>
        <span
          class="b-wallet-effect__after"
          :class="{ 'b-wallet-effect__red': after !== null && after < 0 }"
          ><bdi>{{ format(after) }}</bdi></span
        >
      </div>
    </div>
    <p v-if="note" class="b-wallet-effect__note">{{ note }}</p>
  </section>
</template>

<script lang="ts">
import BVendorPayoutMark from "./BVendorPayoutMark.vue";
import { money } from "./vendorWallets";

export default {
  name: "BVendorPayoutWalletEffect",
  components: { BVendorPayoutMark },
  props: {
    vendor: { type: Object, default: null },
    currency: { type: String, required: true },
    /** Wallet balance now; null while it loads. */
    before: { type: Number, default: null },
    after: { type: Number, default: null },
    title: { type: String, required: true },
    note: { type: String, default: "" },
    /** The wallet's ledger on the Wallets tab, opened in a new tab. */
    walletId: { type: Number, default: null },
  },
  computed: {
    transactionsRoute() {
      if (!this.vendor?.id) return null;
      return {
        name: "BPageMarketplaceWallets",
        query: {
          vendor_id: this.vendor.id,
          currency: this.currency,
          wallet: this.walletId || undefined,
        },
      };
    },
  },
  methods: {
    format(value) {
      return value === null
        ? "…"
        : money(value, this.currency, this.$i18n?.locale);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-wallet-effect {
  padding: 14px 16px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 14px;
  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-block-end: 10px;
  }
  &__title {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 19px;
  }
  &__muted {
    color: var(--sd-modern-muted);
    font-weight: 400;
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    line-height: 18px;
    text-decoration: none;
    white-space: nowrap;
    &:hover {
      text-decoration: underline;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: end;
    gap: 12px;
  }
  &__box {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  &__caption {
    color: var(--sd-modern-muted);
    font-size: 10px;
    letter-spacing: 0.65px;
    line-height: 15px;
    text-transform: uppercase;
  }
  &__now,
  &__after {
    font-weight: 600;
    line-height: 24px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  &__now {
    color: var(--sd-modern-muted);
    font-size: 15px;
  }
  &__after {
    font-size: 18px;
  }
  &__red {
    color: #c2333a;
  }
  &__arrow {
    margin-block-end: 3px;
    color: var(--sd-modern-muted);
    :global(.v-locale--is-rtl) & {
      transform: scaleX(-1);
    }
  }
  &__note {
    margin: 10px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
}
</style>
