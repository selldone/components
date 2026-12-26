<template>
  <section class="s-deposit-preview" :aria-label="$t('basket_page.service_deposit')">
    <header>
      <div>
        <h3>{{ item?.product?.title || $t("basket_page.service_deposit") }}</h3>
        <span v-if="duration" class="duration">
          <Clock :size="15" aria-hidden="true" /> {{ duration }}
        </span>
      </div>
      <div class="total">
        {{ $t("basket_page.total_price") }}
        <u-price :amount="total" :currency="deposit.currency" />
      </div>
    </header>

    <u-service-payment-path
      :block="flow"
      :class="{ 'u-service-payment-path--inline': $vuetify.display.mdAndUp }"
    >
      <template #amount="{ node }">
        <u-price :amount="node.id === 'deposit' ? deposit.amount : deposit.remaining" :currency="deposit.currency" />
      </template>
    </u-service-payment-path>
    <div v-if="deposit.deposit_amount != null && deposit.amount !== deposit.deposit_amount" class="deposit-portion">
      {{ $t("basket_page.service_deposit") }}
      <u-price :amount="deposit.deposit_amount" :currency="deposit.currency" />
    </div>
    <p class="note">{{ $t("basket_page.deposit_preview.note") }}</p>

    <template v-if="refunds.length">
      <h4>{{ $t("basket_page.deposit_preview.refunds") }}</h4>
      <details v-for="reason in refunds" :key="reason.key">
        <summary>
          <svg class="symbol no-inv" viewBox="0 0 40 40" aria-hidden="true">
            <template v-if="reason.key === 'cancel_refund_percent'">
              <rect x="4" y="7" width="28" height="26" rx="5" class="paper" />
              <path d="M4 15h28M11 4v6M25 4v6" />
              <path d="M9 21h2m5 0h2m-9 5h2m5 0h2" opacity=".55" stroke-width="2.3" />
              <circle cx="29" cy="28" r="9" fill="#1769e6" />
              <path d="m26.2 25.2 5.6 5.6m0-5.6-5.6 5.6" stroke="white" stroke-width="1.9" />
            </template>
            <template v-else>
              <circle cx="18" cy="19" r="14" class="paper" />
              <path d="M18 10v9l5 3M7 19h1m10 11v-1m11-10h-1" />
              <circle cx="29" cy="28" r="9" fill="currentColor" />
              <path d="M25 28h8" stroke="var(--receipt-paper)" stroke-width="2" />
            </template>
          </svg>
          <span>
            {{ $t(reason.label) }}
            <small v-if="deposit[reason.key] != null">
              {{ $t("basket_page.deposit_preview.rate", { percent: deposit[reason.key] }) }}
            </small>
          </span>
          <u-price :amount="reason.amount" :currency="deposit.currency" />
          <ChevronDown class="chevron" :size="16" aria-hidden="true" />
        </summary>
        <dl>
          <template v-if="deposit[reason.key] == null">
            <div v-for="rate in rates" :key="rate.product_id">
              <dt>{{ rate.title }}</dt>
              <dd>{{ $t("basket_page.deposit_preview.rate", { percent: rate[reason.key] }) }}</dd>
            </div>
          </template>
          <div>
            <dt>{{ $t("basket_page.service_deposit") }}</dt>
            <dd><u-price :amount="deposit.deposit_amount" :currency="deposit.currency" /></dd>
          </div>
          <div>
            <dt>{{ $t("basket_page.deposit_preview.kept") }}</dt>
            <dd><u-price :amount="reason.kept" :currency="deposit.currency" /></dd>
          </div>
          <div>
            <dt>{{ $t("global.commons.refund") }}</dt>
            <dd><u-price :amount="reason.amount" :currency="deposit.currency" /></dd>
          </div>
        </dl>
      </details>
      <p>{{ $t("basket_page.service_other_refund") }}</p>
    </template>
  </section>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import { ChevronDown, Clock } from "@lucide/vue";
import UPrice from "../../ui/price/UPrice.vue";
import UServicePaymentPath from "../../ui/service/payment-path/UServicePaymentPath.vue";

export type ServiceDepositQuote = {
  gateways: string[];
  separate?: boolean;
  available?: boolean;
  currency?: string;
  amount?: number;
  remaining?: number;
  deposit_amount?: number;
  cancel_refund?: number;
  no_show_refund?: number;
  cancel_refund_percent?: number | null;
  no_show_refund_percent?: number | null;
  refund_rates?: { product_id: number; cancel_refund_percent: number; no_show_refund_percent: number }[];
};

type ServiceLine = {
  product_id: number;
  product?: { title?: string; outputs?: { slot_minutes?: number } };
  preferences?: { appointment?: { slot_minutes?: number } };
};

export default defineComponent({
  name: "SServiceDepositPreview",
  components: { ChevronDown, Clock, UPrice, UServicePaymentPath },
  props: {
    deposit: { type: Object as PropType<ServiceDepositQuote>, required: true },
    total: { type: Number, required: true },
    items: { type: Array as PropType<ServiceLine[]>, required: true },
  },
  computed: {
    item() {
      return this.items.length === 1 ? this.items[0] : null;
    },
    duration() {
      const appointment = this.item?.preferences?.appointment;
      const minutes = appointment?.slot_minutes ?? this.item?.product?.outputs?.slot_minutes;
      if (!appointment || !minutes) return "";
      return new Intl.NumberFormat(this.getCurrentLanguage().full_locale, {
        style: "unit", unit: "minute", unitDisplay: "short",
      }).format(minutes);
    },
    flow() {
      // The first payment can also include services paid in full.
      const depositOnly = this.deposit.amount === this.deposit.deposit_amount;
      const step = (id: string, label: string, caption = "") => ({
        id, label, caption, isAmount: id !== "confirm", description: "", icon: "", outcome: null,
      });
      return {
        type: "flow" as const,
        title: this.$t("basket_page.service_deposit"),
        description: "",
        animated: true,
        nodes: [
          step("deposit", this.$t(depositOnly ? "basket_page.deposit_preview.now" : "global.actions.pay_now")),
          step("confirm", this.$t("basket_page.deposit_preview.confirms"), this.$t("basket_page.deposit_preview.manual")),
          step("balance", this.$t("basket_page.deposit_preview.later")),
        ],
        edges: [
          { from: "deposit", to: "confirm", label: "" },
          { from: "confirm", to: "balance", label: "" },
        ],
      };
    },
    refunds() {
      const { deposit_amount, cancel_refund, no_show_refund } = this.deposit;
      if (deposit_amount == null || cancel_refund == null || no_show_refund == null) return [];
      return [
        { key: "cancel_refund_percent", label: "basket_page.service_cancel_refund", amount: cancel_refund, kept: deposit_amount - cancel_refund },
        { key: "no_show_refund_percent", label: "basket_page.service_no_show_refund", amount: no_show_refund, kept: deposit_amount - no_show_refund },
      ] as const;
    },
    rates() {
      return this.deposit.refund_rates?.map(rate => ({
        ...rate,
        title: this.items.find(line => line.product_id === rate.product_id)?.product?.title || this.$t("basket_page.service_deposit"),
      }));
    },
  },
});
</script>

<style lang="scss" scoped>
.s-deposit-preview {
  --service-payment-amount-size: 18px;
  --service-payment-amount-line-height: 24px;
  container-type: inline-size;
  margin-block: 16px 6px;
  padding-block-start: 16px;
  border-block-start: 1px solid var(--receipt-line);
  color: var(--receipt-ink);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  .deposit-portion, dl div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) fit-content(45%);
    align-items: center;
    gap: 12px;
    margin-block-end: 18px;
  }
  h3, h4 { margin: 0; font-weight: 600; line-height: 1.35; }
  h3 { font-size: 18px; }
  .duration, .total, p, small, dt, .chevron { color: var(--receipt-muted); }
  .duration { display: flex; align-items: center; gap: 5px; margin-block-start: 3px; }
  .total {
    text-align: end;
    margin-inline-start: auto;
    .u--price { display: block; color: var(--receipt-ink); font-size: 20px; }
  }
  p { margin: 0; text-wrap: pretty; }
  .note { margin-block-start: 14px; text-align: center; }
  .deposit-portion { margin-block-start: 14px; }
  h4 {
    font-size: 15px;
    margin-block-start: 16px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--receipt-line);
  }
  details + details { border-block-start: 1px solid var(--receipt-line); }
  summary {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) fit-content(38%) 16px;
    align-items: center;
    gap: 10px;
    padding-block: 13px;
    list-style: none;
    cursor: pointer;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    &::-webkit-details-marker { display: none; }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    small { display: block; font-size: 13px; font-weight: 400; line-height: 18px; }
    .u--price { font-size: 16px; text-align: end; }
  }
  details[open] .chevron { transform: rotate(180deg); }
  .symbol {
    width: 100%;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linejoin: round;
    stroke-linecap: round;
    .paper { fill: color-mix(in srgb, #408aff 10%, var(--receipt-paper)); }
    circle:not(.paper) { stroke: var(--receipt-paper); stroke-width: 2.5; }
  }
  dl { margin: 0 0 14px; }
  dl div { padding-block: 2px; }
  dd { margin: 0; margin-inline-start: auto; text-align: end; }
  @container (max-width: 480px) {
    .note { text-align: start; }
    summary { grid-template-columns: 26px minmax(0, 1fr) fit-content(36%) 16px; gap: 7px; }
    summary small { font-size: 12px; }
    summary .u--price { font-size: 15px; }
  }
}
</style>
