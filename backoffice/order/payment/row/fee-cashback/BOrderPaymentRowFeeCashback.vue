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
  <tr
    class="text-start"
    :class="{
      'b-order-payment-fee-cashback--modern': modern,
      'b-order-payment-fee-cashback--multiple': multipleEntries,
    }"
  >
    <td>
      <div class="d-flex align-center">
        <img
          alt=""
          class="mx-2"
          height="24"
          src="../../../../../assets/icons/samin-token.svg"
        />
        <div :class="modern ? 'b-order-payment-fee-cashback__label' : 'd-flex flex-column align-start ga-1'" tabindex="0">
          <span>
            {{ $t("process_center.payment_widget.samin.title") }}
            {{ $t("global.commons.cashback") }}
          </span>
          <small v-if="modern" class="b-order-payment-fee-cashback__badge">
            {{ $t("process_center.payment_widget.samin.special_cashback") }}
          </small>
          <b-fee-cashback-deal-badge
            v-else
            compact
            :label="$t('process_center.payment_widget.samin.special_cashback')"
          />
          <v-tooltip
            :text="$t(modern ? 'process_center.modern.payment_fee_cashback_help' : 'process_center.payment_widget.samin.cashback_tooltip')"
            activator="parent"
            :content-class="modern ? 'sd-modern-tooltip text-start' : 'text-start'"
            :location="modern ? 'top' : 'bottom'"
            :max-width="modern ? undefined : 320"
            :open-on-click="modern ? true : undefined"
            open-on-focus
            open-on-hover
          />
        </div>
      </div>
    </td>

    <td class="text-left">
      <div
        v-for="(cashback, index) in cashbacks"
        :key="`fee-cashback-amount-${index}`"
        :class="{
          'text-decoration-line-through text-medium-emphasis':
            cashback.status === 'reversed',
        }"
        class="my-1"
      >
        <span class="d-inline-flex align-center" dir="ltr">
          <span v-if="isFiniteNumericValue(cashback.cashback_amount)">−</span>
          <u-price
            :amount="cashbackAmountMagnitude(cashback.cashback_amount)"
            :currency="cashback.currency"
          />
        </span>
      </div>
    </td>

    <td>
      <div
        v-for="wallet in cashbackWallets"
        :key="wallet.accountNumber"
        :class="modern ? 'b-order-payment-fee-cashback__wallet' : 'my-1'"
      >
        <b-account-box
          v-if="wallet.account"
          :account="wallet.account"
          :readonly="isRolePanel"
          :activator-color="modern ? 'on-surface' : undefined"
          compact
        />
        <small v-else class="d-flex align-center text-medium-emphasis">
          <v-icon class="me-1" size="small">wallet</v-icon>
          {{ formatCard(wallet.accountNumber) }}
        </small>
      </div>
    </td>

    <td class="text-start">
      <template
        v-for="(cashback, index) in cashbacks"
        :key="`fee-cashback-transactions-${index}`"
      >
        <div :class="modern ? 'b-order-payment-fee-cashback__entry' : 'd-flex flex-column align-stretch ga-1 py-2'">
          <div :class="modern ? 'b-order-payment-fee-cashback__heading' : 'd-flex align-center justify-space-between flex-wrap ga-1'">
            <div :class="modern ? 'b-order-payment-fee-cashback__identity' : 'd-flex align-center flex-wrap ga-1'">
              <span v-if="modern" class="sd-modern-status sd-modern-status--plain">
                <span class="sd-modern-status__dot" :class="cashback.status === 'reversed' ? 'bg-warning' : cashback.transferred ? 'bg-success' : 'bg-secondary'" />
                {{ $t(cashbackStatusLabel(cashback)) }}
              </span>
              <v-chip
                v-else
                :color="
                  cashback.status === 'reversed'
                    ? 'warning'
                    : !cashback.transferred
                      ? null
                      : 'success'
                "
                size="x-small"
                variant="tonal"
              >
                <v-icon size="12" start>
                  {{
                    cashback.status === "reversed"
                      ? "undo"
                      : !cashback.transferred
                        ? "pending"
                        : "check_circle"
                  }}
                </v-icon>
                {{
                  cashback.status === "reversed"
                    ? $t("global.actions.reverse_fund")
                    : !cashback.transferred
                      ? $t("global.commons.pending")
                      : $t("global.commons.credit")
                }}
              </v-chip>
              <small class="d-inline-flex align-center ga-1" :class="{ 'b-order-payment-fee-cashback__source': modern }">
                <v-icon aria-hidden="true" size="14">
                  {{ cashback.component === "gift_card" ? "redeem" : "paid" }}
                </v-icon>
                <template v-if="multipleEntries && cashback.stage">
                  {{ $t(cashback.stage === 'advance' ? 'global.payment_form.cod_advance.advance' : 'global.payment_form.cod_advance.at_delivery') }}
                </template>
                <template v-else>{{
                  cashback.component === "gift_card"
                    ? $t("process_center.payment_widget.gift_card")
                    : $t("process_center.payment_widget.payment_gateway")
                }}</template>
              </small>
            </div>

            <strong class="text-subtitle-2" :class="{ 'b-order-payment-fee-cashback__rate': modern }">
              <template v-if="isFiniteNumericValue(cashback.cashback_bps)">
                {{
                  numeralFormat(
                    cashbackPercent(cashback.cashback_bps),
                    "0.[00]",
                  )
                }}%
              </template>
              <template v-else>—</template>
              <v-btn
                v-if="modern && index === 0"
                class="sd-modern-icon-button sd-modern-info-button"
                icon
                variant="text"
                :aria-label="$t(showFeeStages ? 'process_center.modern.fee_stage_title' : 'process_center.payment_widget.samin.cashback_deal')"
              >
                <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                <v-tooltip
                  activator="parent"
                  content-class="sd-modern-tooltip text-start"
                  location="top"
                  :interactive="showFeeStages"
                  open-on-focus
                  open-on-hover
                  open-on-click
                >
                  <table v-if="showFeeStages" class="b-order-payment-fee-cashback__stages">
                    <caption class="sd-modern-tooltip__title">
                      {{ $t("process_center.modern.fee_stage_title") }}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{{ $t("process_center.modern.fee_stage_stage") }}</th>
                        <th scope="col">{{ $t("process_center.modern.fee_stage_received") }}</th>
                        <th scope="col">{{ $t("process_center.modern.fee_stage_selldone_fee") }}</th>
                        <th scope="col">{{ $t("process_center.modern.fee_stage_cashback") }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in feeStageRows" :key="row.stage">
                        <th scope="row">
                          {{ $t(row.label) }}
                          <small>{{ $t(row.status) }}</small>
                        </th>
                        <td>
                          <u-price v-if="row.received !== null" :amount="row.received" :currency="paymentStages.currency" />
                          <span v-else>—</span>
                        </td>
                        <td>
                          <u-price v-if="row.fee !== null" :amount="row.fee" :currency="paymentStages.currency" />
                          <span v-else-if="row.reversed">{{ $t("process_center.modern.fee_stage_reversed") }}</span>
                          <span v-else>—</span>
                        </td>
                        <td>
                          <span v-if="row.cashback !== null" class="d-inline-flex align-center" dir="ltr">
                            <span v-if="row.cashback > 0">+</span>
                            <u-price :amount="row.cashback" :currency="paymentStages.currency" />
                          </span>
                          <span v-else-if="row.reversed">{{ $t("process_center.modern.fee_stage_reversed") }}</span>
                          <span v-else>—</span>
                        </td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">{{ $t("process_center.modern.fee_stage_total") }}</th>
                        <td>
                          <u-price v-if="feeStageTotals.received !== null" :amount="feeStageTotals.received" :currency="paymentStages.currency" />
                          <span v-else>—</span>
                        </td>
                        <td>
                          <u-price v-if="feeStageTotals.fee !== null" :amount="feeStageTotals.fee" :currency="paymentStages.currency" />
                          <span v-else>—</span>
                        </td>
                        <td>
                          <span v-if="feeStageTotals.cashback !== null" class="d-inline-flex align-center" dir="ltr">
                            <span v-if="feeStageTotals.cashback > 0">+</span>
                            <u-price :amount="feeStageTotals.cashback" :currency="paymentStages.currency" />
                          </span>
                          <span v-else>—</span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                  <template v-else>
                    {{ $t("process_center.modern.payment_fee_cashback_percent_help") }}
                  </template>
                </v-tooltip>
              </v-btn>
            </strong>
          </div>

          <v-progress-linear
            v-if="isFiniteNumericValue(cashback.cashback_bps)"
            :class="{ 'b-order-payment-fee-cashback__progress': modern }"
            :aria-label="`${$t('process_center.payment_widget.samin.percent')}: ${numeralFormat(cashbackPercent(cashback.cashback_bps), '0.[00]')}%`"
            bg-color="surface-variant"
            bg-opacity="0.12"
            :color="cashback.status === 'reversed' ? 'warning' : modern ? 'success' : 'primary'"
            :height="modern ? 4 : 6"
            :model-value="cashbackProgress(cashback.cashback_bps)"
            rounded
          />

          <div
            v-if="isFiniteNumericValue(cashback.fee_amount) || isFiniteNumericValue(cashback.cashback_bps)"
            :class="modern ? 'b-order-payment-fee-cashback__meta' : 'd-flex align-center justify-space-between flex-wrap ga-x-3 ga-y-1 text-caption text-medium-emphasis'"
          >
            <span v-if="isFiniteNumericValue(cashback.cashback_bps)">
              {{ cashback.cashback_bps }} bps
            </span>
            <span
              v-if="isFiniteNumericValue(cashback.fee_amount)"
              class="d-inline-flex align-center ga-1"
            >
              {{ $t(modern ? "process_center.payment_widget.gateway_wage" : "process_center.payment_widget.samin.title") }}:
              <u-price
                :amount="cashback.fee_amount"
                :currency="cashback.currency"
              />
            </span>
          </div>
        </div>
        <v-divider v-if="!modern && index < cashbacks.length - 1" />
      </template>
    </td>
  </tr>
</template>

<script lang="ts">
import type { PropType } from "vue";
import AccountMixin from "@selldone/components-vue/mixin/account/AccountMixin.ts";
import BAccountBox from "@selldone/components-vue/backoffice/account/box/BAccountBox.vue";
import BFeeCashbackDealBadge from "./BFeeCashbackDealBadge.vue";

interface AccountSummary {
  user_id: number;
  account_number: string;
  account_name: string | null;
  balance: number | string;
  locked: number | string;
  currency: string;
}

interface CashbackWallet {
  accountNumber: string;
  account: AccountSummary | null;
}

type NumericValue = number | string | null | undefined;
type FeeStage = "advance" | "balance";
type FeeStageValues = { received: number | null; fee: number | null; cashback: number | null };

interface PaymentStage {
  status: string;
  payment_at?: string | null;
  currency: string;
  amount?: NumericValue;
  wage?: NumericValue;
}

interface PaymentStages {
  advance?: PaymentStage | null;
  balance?: PaymentStage | null;
  currency: string;
  canceled?: boolean;
}

interface SelldoneFeeCashbackSnapshot {
  event: "credit";
  component: "gateway" | "gift_card";
  currency: string;
  fee_amount?: number | string | null;
  cashback_bps?: number | string | null;
  cashback_amount?: number | string | null;
  status: "credited" | "reversed";
  transferred: boolean;
  wallet_account_number: string | null;
  stage?: FeeStage;
}

export default {
  name: "BOrderPaymentRowFeeCashback",
  components: { BAccountBox, BFeeCashbackDealBadge },
  mixins: [AccountMixin],
  props: {
    accounts: {
      type: Array as PropType<AccountSummary[]>,
      default: () => [],
    },
    cashbacks: {
      type: Array as PropType<SelldoneFeeCashbackSnapshot[]>,
      required: true,
    },
    paymentStages: {
      type: Object as PropType<PaymentStages | null>,
      default: null,
    },
    isRolePanel: Boolean,
    modern: { type: Boolean, default: false },
  },
  computed: {
    showFeeStages() {
      return this.modern && this.paymentStages !== null;
    },

    feeStageRows() {
      if (!this.paymentStages) return [];
      const { advance, balance, currency, canceled } = this.paymentStages;

      return ([
        ["advance", advance],
        ["balance", balance],
      ] as const).map(([stage, payment]) => {
        const settled = payment?.status === "Succeeded" && !!payment.payment_at && payment.currency === currency;
        const entry = this.cashbacks.find((cashback) => cashback.stage === stage && cashback.currency === currency);
        const credit = this.feeStageAmount(entry?.cashback_amount);
        const reversed = settled && entry?.status === "reversed";
        const status = settled ? "recorded" : canceled || payment?.status === "Canceled" ? "canceled" : `awaiting_${stage}`;

        return {
          stage,
          label: `process_center.modern.fee_stage_${stage}`,
          status: `process_center.modern.fee_stage_${status}`,
          received: settled ? this.feeStageAmount(payment?.amount) : null,
          fee: settled && !reversed ? this.feeStageAmount(entry?.fee_amount) ?? this.feeStageAmount(payment?.wage) : null,
          cashback: settled && entry?.status === "credited" && (entry.transferred || credit === 0) ? credit : null,
          reversed,
        };
      });
    },

    feeStageTotals(): FeeStageValues {
      const total: FeeStageValues = { received: null, fee: null, cashback: null };
      for (const row of this.feeStageRows) {
        for (const column of ["received", "fee", "cashback"] as const) {
          const value = row[column];
          if (value !== null) total[column] = (total[column] ?? 0) + value;
        }
      }
      return total;
    },

    multipleEntries() {
      return this.modern && this.cashbacks.length > 1;
    },

    cashbackWallets() {
      const seenAccountNumbers = new Set<string>();
      const wallets: CashbackWallet[] = [];

      this.cashbacks.forEach((cashback) => {
        const accountNumber = cashback.wallet_account_number;
        if (!accountNumber || seenAccountNumbers.has(accountNumber)) return;

        seenAccountNumbers.add(accountNumber);
        wallets.push({
          accountNumber,
          account:
            this.accounts.find(
              (account) => account.account_number === accountNumber,
            ) || null,
        });
      });

      return wallets;
    },
  },
  methods: {
    cashbackStatusLabel(cashback: SelldoneFeeCashbackSnapshot): string {
      if (cashback.status === "reversed") {
        return cashback.stage ? "process_center.modern.fee_stage_reversed" : "global.actions.reverse_fund";
      }
      if (cashback.transferred) return "global.commons.credit";
      if (cashback.stage && this.feeStageAmount(cashback.cashback_amount) === 0) {
        return "process_center.modern.fee_stage_recorded";
      }
      return "global.commons.pending";
    },
    feeStageAmount(value: NumericValue): number | null {
      return this.isFiniteNumericValue(value) ? Number(value) : null;
    },
    isFiniteNumericValue(value: NumericValue) {
      if (value === null || value === undefined) return false;
      if (typeof value === "string" && !value.trim()) return false;
      return Number.isFinite(Number(value));
    },
    cashbackAmountMagnitude(amount: NumericValue) {
      if (!this.isFiniteNumericValue(amount)) return amount;
      return Math.abs(Number(amount));
    },
    cashbackPercent(bps: NumericValue) {
      const percent = Number(bps) / 100;
      return Number.isFinite(percent) ? percent : 0;
    },
    cashbackProgress(bps: NumericValue) {
      return Math.min(100, Math.max(0, this.cashbackPercent(bps)));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-payment-fee-cashback__stages {
  border-collapse: collapse;
  font-size: 11px;
  line-height: 1.4;

  caption {
    text-align: start;
    font-size: 13px;
  }

  :is(th, td) {
    padding: 5px 4px;
    border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-border-color), var(--v-border-opacity)));
    text-align: start;
    vertical-align: middle;
  }

  :is(th, td):not(:first-child) {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  thead th,
  small {
    color: var(--sd-modern-muted, currentColor);
  }

  tbody th {
    font-weight: 500;
  }

  small {
    display: block;
    font-size: inherit;
    font-weight: 400;
  }

  tfoot :is(th, td) {
    border: 0;
    font-weight: 650;
  }
}

.b-order-payment-fee-cashback--modern {
  .b-order-payment-fee-cashback__label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 5px; min-width: 0; }
  .b-order-payment-fee-cashback__badge { color: var(--sd-modern-muted); }
  .b-order-payment-fee-cashback__wallet + .b-order-payment-fee-cashback__wallet { margin-block-start: 4px; }
  .b-order-payment-fee-cashback__wallet :deep(.v-btn) { height: 32px !important; margin-block: 0 !important; }
  .b-order-payment-fee-cashback__entry { display: grid; grid-template-columns: minmax(0, min(84px, 32%)) minmax(0, 1fr); gap: 4px 8px; }
  .b-order-payment-fee-cashback__heading { grid-column: 1 / -1; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-width: 0; }
  .b-order-payment-fee-cashback__identity { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-width: 0; }
  .b-order-payment-fee-cashback__identity > .sd-modern-status { font-size: 11px; font-weight: 400; line-height: 17px; }
  .b-order-payment-fee-cashback__source { color: var(--sd-modern-muted); font-size: 11px; font-weight: 400; line-height: 17px; }
  .b-order-payment-fee-cashback__rate { display: inline-flex; align-items: center; gap: 3px; font-size: 11px !important; font-weight: 400 !important; line-height: 17px; }
  .b-order-payment-fee-cashback__rate > .sd-modern-info-button { margin-block: -6px; }
  .b-order-payment-fee-cashback__progress { grid-column: 1; grid-row: 2; align-self: center; width: 100%; }
  .b-order-payment-fee-cashback__meta { grid-column: 1 / -1; grid-row: 2; display: flex; align-items: center; flex-wrap: wrap; gap: 2px 8px; min-width: 0; color: var(--sd-modern-muted); font-size: 11px; font-weight: 400; line-height: 17px; }
  .b-order-payment-fee-cashback__progress + .b-order-payment-fee-cashback__meta { grid-column: 2; }
  .b-order-payment-fee-cashback__meta :deep(.u--price) { font-size: 11px; font-weight: 400; }

  .b-order-payment-fee-cashback__entry + .b-order-payment-fee-cashback__entry {
    margin-block-start: 4px;
    padding-block-start: 4px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  @media (max-width: 680px), (pointer: coarse) {
    .b-order-payment-fee-cashback__wallet :deep(.v-btn) { min-height: 44px; }
    .b-order-payment-fee-cashback__rate > .sd-modern-info-button { margin-block: 0; }
  }
}
</style>
