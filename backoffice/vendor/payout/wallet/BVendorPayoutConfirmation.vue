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

<!-- A payout's confirmation: deleted, confirmed automatically or by the vendor, or awaiting the vendor. -->
<template>
  <div class="b-payout-confirm">
    <span class="b-payout-confirm__line"
      ><i
        class="sd-modern-status__dot"
        :class="`sd-modern-status__dot--${state.dot}`"
        aria-hidden="true"
      ></i
      >{{ t(`${state.key}.label`) }}</span
    >
    <small>{{ sub }}</small>
    <v-tooltip
      v-if="help"
      activator="parent"
      location="top"
      max-width="300"
      open-on-focus
      content-class="sd-modern-tooltip text-start"
      >{{ t(`${state.key}.help`) }}</v-tooltip
    >
  </div>
</template>

<script lang="ts">
import {
  confirmationOf,
  daysSince,
  shortDate,
  shortTime,
} from "./vendorWallets";

export default {
  name: "BVendorPayoutConfirmation",
  props: {
    payment: { type: Object, required: true },
    /** Explain the state in a tooltip (list rows). */
    help: { type: Boolean, default: false },
  },
  computed: {
    state() {
      return confirmationOf(this.payment);
    },
    sub() {
      const locale = this.$i18n?.locale || "en";
      const date = shortDate(this.state.date, locale);
      if (this.state.key === "auto") return this.t("auto.sub");
      if (this.state.key === "awaiting") {
        const days = daysSince(this.state.date) ?? 0;
        return days
          ? this.t("awaiting.sub", {
              age: this.$t(
                "marketplace_payouts_list.days",
                { n: this.$n(days) },
                days,
              ),
            })
          : this.t("awaiting.today");
      }
      // A deletion keeps its time ("Nov 28, 15:00"); a confirmation shows the day.
      const time =
        this.state.key === "deleted" ? shortTime(this.state.date, locale) : "";
      return this.t(`${this.state.key}.sub`, {
        date: time ? `${date}, ${time}` : date,
      });
    },
  },
  methods: {
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_payouts_list.confirm.${key}`, values);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-payout-confirm {
  min-width: 0;
  &__line {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    line-height: 19px;
    white-space: nowrap;
  }
  small {
    display: block;
    margin-block-start: 1px;
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
