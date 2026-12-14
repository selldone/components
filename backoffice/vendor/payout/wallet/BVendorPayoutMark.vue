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
  The small marks of the Wallets and Payouts tabs: a vendor logo, a person's
  initials, the currency badge and the bank / Stripe / System method marks.
-->
<template>
  <span
    v-if="kind === 'vendor'"
    class="b-payout-mark b-payout-mark--vendor"
    :class="{ 'b-payout-mark--off': vendor && vendor.enable === false }"
    :style="box"
    role="img"
    :aria-label="vendor?.name || ''"
  >
    <img
      v-if="vendor?.icon"
      :src="getShopImagePath(vendor.icon, 64)"
      alt=""
      loading="lazy"
    />
    <v-icon v-else :size="Math.round(size * 0.6)" aria-hidden="true"
      >storefront</v-icon
    >
  </span>
  <span
    v-else-if="kind === 'person'"
    class="b-payout-mark b-payout-mark--person"
    :style="{
      ...box,
      background: tone,
      fontSize: `${Math.round(size * 0.42)}px`,
    }"
    aria-hidden="true"
    >{{ letters }}</span
  >
  <span
    v-else-if="kind === 'currency'"
    class="b-payout-mark b-payout-mark--currency"
    :style="{
      ...box,
      background: currencyColors[0],
      color: currencyColors[1],
      fontSize: `${Math.round(size * (symbol.length > 1 ? 0.36 : 0.55))}px`,
    }"
    aria-hidden="true"
    >{{ symbol }}</span
  >
  <span
    v-else-if="kind === 'stripe'"
    class="b-payout-mark b-payout-mark--stripe"
    :style="{ ...box, fontSize: `${Math.round(size * 0.55)}px` }"
    role="img"
    aria-label="Stripe"
    >S</span
  >
  <span
    v-else-if="kind === 'system'"
    class="b-payout-mark b-payout-mark--system"
    :style="box"
    aria-hidden="true"
    ><v-icon :size="Math.round(size * 0.62)">repeat</v-icon></span
  >
  <span
    v-else
    class="b-payout-mark b-payout-mark--bank"
    :style="box"
    aria-hidden="true"
    ><v-icon :size="Math.round(size * 0.64)">account_balance</v-icon></span
  >
</template>

<script lang="ts">
import {
  currencySymbol,
  currencyTone,
  initials,
  personTone,
} from "./vendorWallets";

export default {
  name: "BVendorPayoutMark",
  props: {
    /** vendor, person, currency, bank, stripe or system. */
    kind: { type: String, default: "bank" },
    size: { type: Number, default: 22 },
    vendor: { type: Object, default: null },
    name: { type: String, default: "" },
    currency: { type: String, default: "" },
  },
  computed: {
    box() {
      const radius =
        this.kind === "person" || this.kind === "system"
          ? "50%"
          : this.kind === "vendor"
            ? `${Math.round(this.size * 0.28)}px`
            : this.kind === "currency"
              ? `${Math.round(this.size * 0.32)}px`
              : "6px";
      return {
        width: `${this.size}px`,
        height: `${this.size}px`,
        borderRadius: radius,
      };
    },
    tone() {
      return personTone(this.name);
    },
    letters() {
      return initials(this.name);
    },
    currencyColors() {
      return currencyTone(this.currency);
    },
    symbol() {
      return currencySymbol(this.currency, this.$i18n?.locale || "en");
    },
  },
};
</script>

<style lang="scss" scoped>
.b-payout-mark {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-sizing: border-box;
  font-weight: 600;
  line-height: 1;
  vertical-align: middle;
  &--vendor {
    background: var(--sd-modern-inset, rgba(0, 0, 0, 0.035));
    color: var(--sd-modern-muted, #5a5a5e);
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
  &--off {
    opacity: 0.55;
  }
  &--person {
    color: #fff;
    letter-spacing: 0.2px;
  }
  &--stripe {
    background: #635bff;
    color: #fff;
    font-weight: 700;
  }
  &--bank {
    background: var(--sd-modern-inset, rgba(0, 0, 0, 0.035));
    color: rgb(var(--v-theme-on-surface));
  }
  &--system {
    background: var(--sd-modern-inset, rgba(0, 0, 0, 0.035));
    color: var(--sd-modern-muted, #5a5a5e);
  }
}
</style>
