<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <!-- Selldone fee: what this campaign may cost and the wallet that pays it. -->
  <b-email-review-card
    icon="account_balance_wallet"
    :title="$t('email_builder.review.fee_title')"
    :subtitle="
      price
        ? $t('email_builder.review.fee_help', { price: money(price.per_1000) })
        : $t('email_builder.review.fee_no_wallet')
    "
  >
    <template #actions>
      <v-btn
        v-if="hasRoute('BPageShopMarketingEmailBilling')"
        class="sd-modern-button sd-modern-button--inline"
        variant="text"
        color="primary"
        size="small"
        :to="{ name: 'BPageShopMarketingEmailBilling' }"
        >{{ $t("email_builder.review.fee_billing") }}</v-btn
      >
    </template>

    <template v-if="price">
      <div class="b-email-fee__total">
        <strong>{{ fee === null ? "—" : money(fee) }}</strong>
        <span v-if="fee !== null">{{
          $t("email_builder.review.fee_formula", {
            count: $n(recipients),
            price: money(price.per_1000),
          })
        }}</span>
      </div>
      <dl class="b-email-fee__rows">
        <div v-if="holds.length">
          <dt>{{ $t("email_builder.review.fee_holds") }}</dt>
          <dd>{{ holds.join(" · ") }}</dd>
        </div>
        <div>
          <dt>{{ $t("email_builder.review.fee_paid_from") }}</dt>
          <dd>
            {{
              $t("email_builder.review.fee_wallet", { currency: price.currency })
            }}
          </dd>
        </div>
        <div>
          <dt>{{ $t("email_builder.review.fee_balance") }}</dt>
          <dd>
            {{
              wallet?.access && wallet.free != null
                ? money(wallet.free)
                : $t("email_builder.review.fee_balance_hidden")
            }}
          </dd>
        </div>
        <div v-if="wallet?.access && wallet.free != null && fee !== null">
          <dt>{{ $t("email_builder.review.fee_after") }}</dt>
          <dd
            class="is-strong"
            :class="{ 'is-short': wallet.free - fee < 0 }"
          >
            {{ money(wallet.free - fee) }}
          </dd>
        </div>
      </dl>
    </template>

    <div class="b-email-fee__note">
      <v-icon size="16" aria-hidden="true">info_outline</v-icon>
      <span>{{
        $t("email_builder.review.fee_note", { provider: provider })
      }}</span>
    </div>
  </b-email-review-card>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailReviewCard from "./BEmailReviewCard.vue";

export default defineComponent({
  name: "BEmailFeeCard",
  components: { BEmailReviewCard },
  props: {
    // Billing price: { currency, per_email, per_1000 }; null = no billing wallet linked.
    price: { type: Object, default: null },
    // Billing wallet: { currency, access, free? }; free only with accounting access.
    wallet: { type: Object, default: null },
    recipients: { type: Number, default: null },
    batchSize: { type: Number, default: 0 },
    provider: { type: String, default: "" },
  },
  computed: {
    // At most: every recipient accepted by the provider.
    fee() {
      if (!this.price || !(this.recipients >= 0) || this.recipients === null) return null;
      return this.recipients * this.price.per_email;
    },
    // Up to three per-batch holds; the job settles each on the emails the provider accepted.
    holds() {
      if (!this.price || !(this.recipients > 0) || !(this.batchSize > 0)) return [];
      const out = [];
      for (let left = this.recipients; left > 0 && out.length < 3; left -= this.batchSize)
        out.push(this.money(Math.min(left, this.batchSize) * this.price.per_email));
      if (this.recipients > this.batchSize * 3) out.push("…");
      return out;
    },
  },
  methods: {
    hasRoute(name) {
      return !!this.$router?.hasRoute?.(name);
    },
    money(amount) {
      const currency = this.price?.currency || this.wallet?.currency;
      const digits = amount > 0 && amount < 0.01 ? 4 : 2;   // under one cent stays visible
      try {
        return new Intl.NumberFormat(undefined, {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: digits,
        }).format(amount);
      } catch {
        return `${Number(amount).toFixed(digits)} ${currency || ""}`.trim();
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-fee {
  &__total {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    strong {
      font-size: 32px;
      font-weight: 500;
      line-height: 40px;
      font-variant-numeric: tabular-nums;
    }
    span {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
      font-variant-numeric: tabular-nums;
    }
  }
  &__rows {
    margin: 12px 0 0;
    > div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 0;
      border-block-start: 1px solid var(--sd-modern-border);
      font-size: 13px;
      line-height: 19px;
    }
    dt {
      color: var(--sd-modern-muted);
    }
    dd {
      margin: 0;
      text-align: end;
      font-variant-numeric: tabular-nums;
      &.is-strong {
        font-weight: 600;
      }
      &.is-short {
        color: rgb(var(--v-theme-error));
      }
    }
  }
  &__note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-block-start: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), 0.04);
    font-size: 13px;
    line-height: 19px;
    > .v-icon {
      margin-block-start: 2px;
      color: var(--sd-modern-muted);
    }
  }
}
</style>
