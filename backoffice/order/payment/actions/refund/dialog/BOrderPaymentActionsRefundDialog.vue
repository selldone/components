<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <v-bottom-sheet
    :model-value="modelValue"
    :persistent="busy"
    @update:model-value="(v) => $emit('update:modelValue', v)"
    content-class="rounded-t-xl"
    max-width="640"
    width="98vw"
    scrollable
  >
    <v-card rounded="t-xl" class="b-order-refund text-start">
      <v-card-title>
        <img
          :src="getShopImagePath(gateway?.icon)"
          alt=""
          class="me-2"
          height="24"
        />

        {{ $t("payment_refund_dialog.title") }}
      </v-card-title>

      <v-card-text>
        <p class="mb-3">
          {{ $t("payment_refund_dialog.message") }}
        </p>
        <v-table density="compact">
          <template v-slot:default>
            <tbody>
              <tr>
                <td>{{ $t("payment_refund_dialog.payment_amount") }}</td>
                <td>
                  <u-price
                    :amount="payment.amount"
                    :currency="payment.currency"
                  ></u-price>
                </td>
              </tr>

              <tr>
                <td>{{ $t("payment_refund_dialog.total_refund_amount") }}</td>
                <td>
                  <u-price
                    :amount="payment.refund_amount"
                    :currency="payment.currency"
                  ></u-price>
                </td>
              </tr>

              <tr>
                <td>{{ $t("payment_refund_dialog.can_refund") }}</td>
                <td>
                  <u-price
                    :amount="max_amount"
                    :currency="payment.currency"
                  ></u-price>
                </td>
              </tr>

              <tr>
                <td>{{ $t("global.commons.payment_date") }}</td>
                <td>
                  <b>{{ getFromNowString(payment.payment_at) }}</b><br />
                  <small> {{ getLocalTimeString(payment.payment_at) }}</small>
                </td>
              </tr>
            </tbody>
          </template>
        </v-table>

        <div v-if="optionsLoading" class="mt-4 text-body-2" role="status">
          {{ $t("payment_refund_dialog.items.checking") }}
        </div>
        <div v-else-if="optionsError" class="sd-modern-notice sd-modern-notice--compact mt-4" role="alert">
          <v-icon size="18" aria-hidden="true">error_outline</v-icon>
          <p class="sd-modern-notice__content">
            {{ $t("payment_refund_dialog.items.options_error") }}
          </p>
          <v-btn
            class="sd-modern-button sd-modern-button--inline"
            variant="text"
            min-height="44"
            @click="loadItemOptions"
          >
            {{ $t("payment_refund_dialog.items.retry") }}
          </v-btn>
        </div>

        <div
          v-if="amountRefundModes?.partial === false"
          class="sd-modern-notice sd-modern-notice--compact mt-4"
          role="status"
        >
          <v-icon size="18" aria-hidden="true">info_outline</v-icon>
          <p class="sd-modern-notice__content">
            {{
              $t(
                selectionAvailable
                  ? "payment_refund_dialog.items.tax_allocation_required"
                  : fullBalanceOnly
                    ? "payment_refund_dialog.items.tax_full_only"
                    : "payment_refund_dialog.items.tax_reconciliation_required",
              )
            }}
          </p>
        </div>

        <v-radio-group
          v-if="selectionAvailable && amountRefundModes?.full !== false"
          v-model="mode"
          :label="$t('payment_refund_dialog.items.method')"
          :disabled="busy || quoteLoading || !!itemRequest"
          class="mt-4"
          hide-details
          inline
        >
          <v-radio
            :label="
              $t(
                fullBalanceOnly
                  ? 'payment_refund_dialog.items.full_balance'
                  : 'payment_refund_dialog.items.by_amount',
              )
            "
            value="amount"
          />
          <v-radio
            :label="
              $t(
                shippingLimit > 0
                  ? 'payment_refund_dialog.shipping.by_selection'
                  : 'payment_refund_dialog.items.by_item',
              )
            "
            value="items"
          />
        </v-radio-group>

        <div v-if="mode === 'items'" class="mt-4" :aria-busy="quoteLoading">
          <p
            v-if="itemOptions?.items.length && !itemRequest"
            class="mb-2 text-body-2"
          >
            {{ $t("payment_refund_dialog.items.instructions") }}
          </p>
          <ul v-if="itemOptions?.items.length" class="b-order-refund__items">
            <li
              v-for="item in itemOptions?.items"
              :key="item.item_id"
              class="b-order-refund__item"
            >
              <div>
                <b>{{ itemTitle(item) }}</b>
                <div class="text-body-2">
                  {{
                    $t("payment_refund_dialog.items.available", {
                      quantity: formatQuantity(item.available_quantity),
                    })
                  }}
                </div>
                <div v-if="quotedLines.has(item.item_id)" class="text-body-2">
                  {{
                    $t("payment_refund_dialog.items.line_amount", {
                      net: formatQuoteAmount(
                        quotedLines.get(item.item_id)!.net_minor,
                      ),
                      tax: formatQuoteAmount(
                        quotedLines.get(item.item_id)!.tax_minor,
                      ),
                    })
                  }}
                </div>
              </div>
              <v-text-field
                v-model="quantities[item.item_id]"
                :label="$t('payment_refund_dialog.items.quantity')"
                :aria-label="
                  $t('payment_refund_dialog.items.item_quantity', {
                    title: itemTitle(item),
                  })
                "
                :error="!!quantityError(item)"
                :error-messages="quantityError(item)"
                :disabled="busy || quoteLoading || !!itemRequest"
                class="b-order-refund__quantity"
                inputmode="decimal"
                variant="outlined"
                density="compact"
                hide-details="auto"
                @update:model-value="clearQuote"
              />
            </li>
          </ul>

          <div v-if="shippingLimit > 0" class="mt-4">
            <h3 class="text-subtitle-2">
              {{ $t("payment_refund_dialog.shipping.title") }}
            </h3>
            <p class="mb-2 text-body-2">
              {{
                $t("payment_refund_dialog.shipping.available", {
                  amount: shippingAvailableAmount,
                })
              }}
            </p>
            <v-text-field
              v-model="shippingAmount"
              :label="$t('payment_refund_dialog.shipping.amount')"
              :suffix="itemOptions?.currency"
              :error="!!shippingError"
              :error-messages="shippingError"
              :disabled="busy || quoteLoading || !!itemRequest"
              class="b-order-refund__quantity"
              inputmode="decimal"
              variant="outlined"
              density="compact"
              hide-details="auto"
              @update:model-value="clearQuote"
            />
            <v-btn
              variant="text"
              min-height="44"
              :disabled="
                busy ||
                quoteLoading ||
                !!itemRequest ||
                shippingAmountMinor === shippingLimit
              "
              @click="selectFullShipping"
            >
              {{
                $t(
                  shippingLimit === itemOptions?.shipping?.total_minor
                    ? "payment_refund_dialog.shipping.full"
                    : "payment_refund_dialog.shipping.use_maximum",
                )
              }}
            </v-btn>
          </div>

          <div class="mt-3">
            <v-btn
              v-if="!itemRequest && !allocation"
              variant="outlined"
              min-height="44"
              :loading="quoteLoading"
              :disabled="!canPreview"
              @click="loadQuote"
            >
              {{ $t("payment_refund_dialog.items.preview") }}
            </v-btn>
            <p
              v-if="selection.length > selectionLimit"
              class="mt-2 text-body-2"
              role="alert"
            >
              {{
                $t("payment_refund_dialog.items.selection_limit", {
                  count: formatQuantity(selectionLimit),
                })
              }}
            </p>

            <div aria-live="polite" aria-atomic="true">
              <dl v-if="allocation" class="b-order-refund__quote">
                <div v-if="allocation.shipping">
                  <dt>{{ $t("payment_refund_dialog.shipping.portion") }}</dt>
                  <dd>
                    {{
                      $t("payment_refund_dialog.items.line_amount", {
                        net: formatQuoteAmount(allocation.shipping.net_minor),
                        tax: formatQuoteAmount(allocation.shipping.tax_minor),
                      })
                    }}
                  </dd>
                </div>
                <div>
                  <dt>{{ $t("payment_refund_dialog.items.before_tax") }}</dt>
                  <dd>{{ formatQuoteAmount(allocation.net_minor) }}</dd>
                </div>
                <div>
                  <dt>{{ $t("payment_refund_dialog.items.tax") }}</dt>
                  <dd>{{ formatQuoteAmount(allocation.tax_minor) }}</dd>
                </div>
                <div class="font-weight-bold">
                  <dt>{{ $t("payment_refund_dialog.items.total") }}</dt>
                  <dd>{{ formatQuoteAmount(allocation.total_minor) }}</dd>
                </div>
              </dl>
            </div>

            <div
              v-if="itemMessage"
              :role="itemRequest ? 'status' : 'alert'"
              class="sd-modern-notice sd-modern-notice--compact mt-3"
            >
              <v-icon size="18" aria-hidden="true">{{
                itemRequest ? "info_outline" : "error_outline"
              }}</v-icon>
              <p class="sd-modern-notice__content">{{ $t(itemMessage) }}</p>
            </div>
          </div>
        </div>

        <u-price-input
          v-else-if="amountRefundModes?.full !== false"
          v-model="amount_input"
          :currency="payment.currency"
          :disabled="busy || fullBalanceOnly"
          variant="solo"
          :label="$t('payment_refund_dialog.refund_amount')"
          class="strong-field mt-5"
          @update:model-value="confirmed = false"
        ></u-price-input>

        <u-smart-verify
          v-if="
            (mode === 'amount' && amountRefundModes?.full !== false) ||
            (allocation && !itemRequest)
          "
          :model-value="confirmed"
          :true-title="$t('payment_refund_dialog.verify.title')"
          :true-description="$t('payment_refund_dialog.verify.description')"
          :disabled="busy"
          :tabindex="busy ? -1 : 0"
          :aria-checked="confirmed"
          :aria-disabled="busy"
          :aria-label="$t('payment_refund_dialog.verify.title')"
          role="checkbox"
          class="mt-3"
          @update:model-value="(v) => !busy && (confirmed = v)"
          @keydown.space.prevent="!busy && (confirmed = !confirmed)"
          @keydown.enter.prevent="!busy && (confirmed = !confirmed)"
        ></u-smart-verify>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn
            size="x-large"
            variant="text"
            :disabled="busy"
            @click="$emit('update:modelValue', false)"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.close") }}
          </v-btn>

          <v-btn
            size="x-large"
            variant="elevated"
            color="red"
            @click="confirmRefund"
            :loading="busy"
            :disabled="!canRefund"
          >
            <v-icon start>check</v-icon>

            {{ $t(actionLabel) }}

            <u-price
              v-if="mode === 'amount' && amount_input"
              :amount="amount_input"
              :currency="payment.currency"
              class="ms-2"
            ></u-price>
            <bdi v-else-if="allocation && !itemRequest" class="ms-2">
              {{ formatQuoteAmount(allocation.total_minor) }}
            </bdi>
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import UPrice from "@selldone/components-vue/ui/price/UPrice.vue";
import UPriceInput from "@selldone/components-vue/ui/price/input/UPriceInput.vue";
import USmartVerify from "@selldone/components-vue/ui/smart/verify/USmartVerify.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { NumberHelper } from "@selldone/core-js/helper/number/NumberHelper";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

type ItemOption = {
  item_id: number;
  title: string | null;
  available_quantity: string;
};

type Selection = { item_id: number; quantity: string };
type RefundSelection = { items?: Selection[]; shipping_amount?: string };
type ItemRequest = RefundSelection & {
  quote_token: string;
  request_id: string;
};
type RefundCurrency = {
  currency: string;
  minor_units: number;
};
type RefundAmounts = {
  net_minor: number;
  tax_minor: number;
  total_minor: number;
};
type ItemAllocation = RefundCurrency &
  RefundAmounts & {
    shipping?: RefundAmounts | null;
    lines: Array<Selection & { net_minor: number; tax_minor: number }>;
  };
type RefundOptions = RefundCurrency & {
  items: ItemOption[];
  remaining_minor: number;
  shipping?: RefundAmounts | null;
};
type AmountRefundModes = { partial: boolean; full: boolean };

export default defineComponent({
  name: "BOrderPaymentActionsRefundDialog",
  mixins: [DateMixin],
  components: { USmartVerify, UPriceInput, UPrice },
  emits: ["update:modelValue", "payment-refunded"],
  props: {
    modelValue: {},

    payment: {
      required: true,
      type: Object,
    },
    suggestedAmount: {
      default: 0,
      type: Number,
    },
  },

  data() {
    return {
      amount_input: 0,
      confirmed: false,
      busy: false,
      mode: "amount",
      itemOptions: null as RefundOptions | null,
      amountRefundModes: null as AmountRefundModes | null,
      quantities: {} as Record<number, string>,
      shippingAmount: "",
      optionsLoading: false,
      optionsError: false,
      quoteLoading: false,
      allocation: null as ItemAllocation | null,
      quoteToken: "",
      itemMessage: "",
      itemRequest: null as ItemRequest | null,
      previewRequest: null as AbortController | null,
      selectionLimit: 100,
    };
  },

  computed: {
    gateway() {
      return this.payment.gateway;
    },

    max_amount() {
      return this.payment.amount - this.payment.refund_amount;
    },
    fullBalanceOnly() {
      return (
        this.amountRefundModes?.partial === false && this.amountRefundModes.full
      );
    },

    refundUrl() {
      if (!this.gateway?.code) return null;
      return window.API.POST_PAYMENT_GATEWAY_ACTIONS_REFUND(
        this.payment.shop_id,
        this.gateway.code,
        this.payment.id,
      );
    },

    refundContext() {
      return { open: this.modelValue, url: this.refundUrl };
    },

    selection(): Selection[] {
      return (this.itemOptions?.items ?? [])
        .map((item) => ({
          item_id: item.item_id,
          quantity: this.normalizedQuantity(item),
        }))
        .filter((line) => Number(line.quantity) > 0);
    },

    selectionAvailable(): boolean {
      return !!this.itemOptions?.items.length || this.shippingLimit > 0;
    },

    shippingLimit(): number {
      if (!this.itemOptions?.shipping) return 0;
      return Math.min(
        this.itemOptions.shipping.total_minor,
        this.itemOptions.remaining_minor,
      );
    },

    shippingAvailableAmount(): string {
      return this.itemOptions
        ? this.formatMinorAmount(this.shippingLimit, this.itemOptions)
        : "";
    },

    shippingAmountMinor(): number {
      const amount = this.normalizedDecimal(this.shippingAmount);
      if (!amount || this.shippingLimit <= 0 || !this.itemOptions) return 0;
      const [whole, fraction = ""] = amount.split(".");
      const digits = this.itemOptions.minor_units;
      if (!/^\d+(?:\.\d+)?$/.test(amount) || fraction.length > digits)
        return NaN;
      const minor = Number(whole + fraction.padEnd(digits, "0"));
      return Number.isSafeInteger(minor) ? minor : NaN;
    },

    shippingError(): string {
      if (
        this.shippingLimit <= 0 ||
        this.shippingAmountMinor <= this.shippingLimit
      )
        return "";
      return this.$t("payment_refund_dialog.shipping.error", {
        amount: this.shippingAvailableAmount,
      });
    },

    refundSelection(): RefundSelection {
      return {
        ...(this.selection.length ? { items: this.selection } : {}),
        ...(this.shippingAmountMinor > 0
          ? { shipping_amount: this.normalizedDecimal(this.shippingAmount) }
          : {}),
      };
    },

    quantitiesValid(): boolean {
      return (
        this.itemOptions?.items.every((item) => !this.quantityError(item)) ??
        false
      );
    },

    canPreview(): boolean {
      return (
        (this.selection.length > 0 || this.shippingAmountMinor > 0) &&
        this.selection.length <= this.selectionLimit &&
        this.quantitiesValid &&
        !this.shippingError
      );
    },

    decimalSeparator(): string {
      return (
        new Intl.NumberFormat(this.$i18n.locale)
          .formatToParts(1.1)
          .find((part) => part.type === "decimal")?.value ?? "."
      );
    },

    quotedLines() {
      return new Map(
        this.allocation?.lines.map((line) => [line.item_id, line]),
      );
    },

    canRefund(): boolean {
      if (this.busy || this.optionsLoading) return false;
      if (this.mode === "items") {
        return !!this.itemRequest || (!!this.quoteToken && this.confirmed);
      }
      return (
        this.confirmed &&
        this.amountRefundModes?.full !== false &&
        (!this.fullBalanceOnly || this.amount_input === this.max_amount) &&
        this.amount_input > 0 &&
        this.amount_input <= this.max_amount
      );
    },

    actionLabel(): string {
      if (
        this.itemRequest &&
        this.itemMessage === "payment_refund_dialog.items.refund_unknown"
      ) {
        return "payment_refund_dialog.items.retry_submission";
      }
      if (
        this.itemRequest &&
        this.itemMessage === "payment_refund_dialog.items.refund_pending"
      ) {
        return "payment_refund_dialog.items.check_status";
      }
      return "payment_refund_dialog.action";
    },
  },

  watch: {
    refundContext: {
      immediate: true,
      handler({ open, url }, previous) {
        if (previous && url !== previous.url) {
          this.itemRequest = null;
          this.busy = false;
          this.resetDraft();
        }
        if (open) {
          if (!this.itemRequest) this.loadItemOptions();
          return;
        }
        this.previewRequest?.abort();
        if (!this.itemRequest) this.resetDraft();
      },
    },
    mode() {
      if (!this.itemRequest) this.clearQuote();
      if (this.mode === "amount" && this.fullBalanceOnly)
        this.amount_input = this.max_amount;
    },
  },
  created() {
    this.amount_input = this.suggestedAmount;
  },
  beforeUnmount() {
    this.previewRequest?.abort();
  },

  methods: {
    resetDraft() {
      this.previewRequest?.abort();
      this.previewRequest = null;
      this.mode = "amount";
      this.amount_input = 0;
      this.itemOptions = null;
      this.amountRefundModes = null;
      this.optionsLoading = false;
      this.optionsError = false;
      this.quoteLoading = false;
      this.quantities = {};
      this.shippingAmount = "";
      this.clearQuote();
    },

    clearQuote() {
      this.allocation = null;
      this.quoteToken = "";
      this.confirmed = false;
      this.itemMessage = "";
    },

    formatQuantity(quantity: string | number) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        maximumFractionDigits: 20,
      }).format(Number(quantity));
    },

    itemTitle(item: ItemOption) {
      return (
        item.title?.trim() ||
        this.$t("payment_refund_dialog.items.untitled", { id: item.item_id })
      );
    },

    normalizedQuantity(item: ItemOption) {
      return this.normalizedDecimal(this.quantities[item.item_id]);
    },

    normalizedDecimal(value: string | null | undefined) {
      return NumberHelper.toEnglishDigits(value ?? "")
        .trim()
        .replace(this.decimalSeparator, ".")
        .replace("٫", ".")
        .replace(/^\./, "0.");
    },

    quantityError(item: ItemOption): string {
      const quantity = this.normalizedQuantity(item);
      if (!quantity) return "";
      if (
        /^\d+(?:\.\d{1,6})?$/.test(quantity) &&
        Number(quantity) <= Number(item.available_quantity)
      ) {
        return "";
      }
      return this.$t("payment_refund_dialog.items.quantity_error", {
        quantity: this.formatQuantity(item.available_quantity),
      });
    },

    formatQuoteAmount(amount: number) {
      return this.allocation
        ? this.formatMinorAmount(amount, this.allocation)
        : "";
    },

    formatMinorAmount(
      amount: number,
      { currency, minor_units }: RefundCurrency,
    ) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        style: "currency",
        currency,
        currencyDisplay: "code",
        minimumFractionDigits: minor_units,
        maximumFractionDigits: minor_units,
      }).format(amount / 10 ** minor_units);
    },

    selectFullShipping() {
      if (this.shippingLimit <= 0 || !this.itemOptions) return;
      const exponent = this.itemOptions.minor_units;
      const amount = this.shippingLimit / 10 ** exponent;
      this.shippingAmount = amount
        .toFixed(exponent)
        .replace(".", this.decimalSeparator);
      this.clearQuote();
    },

    async loadItemOptions() {
      // Stripe payment options are still checked by the authorized refund endpoint.
      const url = this.refundUrl;
      if (
        !url ||
        !/^stripe(?:_|$)/.test(this.gateway?.code ?? "") ||
        this.max_amount <= 0
      )
        return;
      this.previewRequest?.abort();
      const request = new AbortController();
      this.previewRequest = request;
      this.optionsLoading = true;
      this.optionsError = false;
      try {
        const { data } = await axios.post(
          url,
          { preview: true },
          { signal: request.signal },
        );
        if (request.signal.aborted) return;
        this.itemOptions = data.options ?? null;
        this.amountRefundModes = data.amount_refund_modes ?? null;
        this.optionsError = data.error === true;
        if (data.pending_attempt) {
          const {
            items,
            shipping_amount,
            quote_token,
            request_id,
            allocation,
          } = data.pending_attempt as ItemRequest & {
            allocation: ItemAllocation;
          };
          this.itemRequest = {
            ...(items?.length ? { items } : {}),
            ...(shipping_amount ? { shipping_amount } : {}),
            quote_token,
            request_id,
          };
          this.allocation = allocation;
          this.quantities = Object.fromEntries(
            (items ?? []).map(({ item_id, quantity }) => [item_id, quantity]),
          );
          this.shippingAmount = shipping_amount ?? "";
          this.mode = "items";
          this.itemMessage = "payment_refund_dialog.items.refund_unknown";
        } else if (
          this.selectionAvailable &&
          this.amountRefundModes?.partial === false
        ) {
          this.mode = "items";
        } else if (!this.selectionAvailable) {
          this.mode = "amount";
          if (this.fullBalanceOnly) this.amount_input = this.max_amount;
        }
      } catch {
        if (!request.signal.aborted) this.optionsError = true;
      } finally {
        if (this.previewRequest === request) {
          this.previewRequest = null;
          this.optionsLoading = false;
        }
      }
    },

    async loadQuote() {
      const url = this.refundUrl;
      if (!url || !this.canPreview || this.quoteLoading || this.optionsLoading)
        return;
      this.clearQuote();
      const request = new AbortController();
      this.previewRequest = request;
      this.quoteLoading = true;
      try {
        const { data } = await axios.post(
          url,
          { preview: true, ...this.refundSelection },
          { signal: request.signal },
        );
        if (request.signal.aborted) return;
        if (data.error || !data.allocation || !data.quote_token) {
          this.itemMessage = "payment_refund_dialog.items.quote_error";
          return;
        }
        this.allocation = data.allocation;
        this.quoteToken = data.quote_token;
      } catch {
        if (!request.signal.aborted)
          this.itemMessage = "payment_refund_dialog.items.quote_error";
      } finally {
        if (this.previewRequest === request) {
          this.previewRequest = null;
          this.quoteLoading = false;
        }
      }
    },

    async confirmRefund() {
      const url = this.refundUrl;
      if (!url || !this.canRefund) return;
      const byItem = this.mode === "items";
      if (byItem && !this.itemRequest) {
        this.itemRequest = {
          ...this.refundSelection,
          quote_token: this.quoteToken,
          request_id: crypto.randomUUID(),
        };
      }
      this.busy = true;
      try {
        const { data } = await axios.post(
          url,
          byItem ? this.itemRequest : { amount: this.amount_input },
        );
        if (url !== this.refundUrl) return;
        if (byItem && data.status !== "succeeded") {
          if (
            data.status === "failed" ||
            data.status === "canceled" ||
            (data.error && !data.retry_same)
          ) {
            this.itemRequest = null;
            this.clearQuote();
            this.itemMessage = "payment_refund_dialog.items.refund_failed";
            this.loadItemOptions();
          } else {
            this.itemMessage =
              data.status === "pending" || data.status === "requires_action"
                ? "payment_refund_dialog.items.refund_pending"
                : "payment_refund_dialog.items.refund_unknown";
          }
          return;
        }
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        Object.assign(this.payment, data.payment);
        this.itemRequest = null;
        this.$emit("payment-refunded", data.amount);
        this.$emit("update:modelValue", false);
        NotificationService.showSuccessAlert(
          null,
          this.$t("payment_refund_dialog.refunded"),
        );
      } catch (error) {
        if (url !== this.refundUrl) return;
        if (byItem) {
          this.itemMessage = "payment_refund_dialog.items.refund_unknown";
        } else {
          NotificationService.showLaravelError(error);
        }
      } finally {
        if (url === this.refundUrl) this.busy = false;
      }
    },
  },
});
</script>

<style scoped lang="scss">
.b-order-refund {
  &__items {
    list-style: none;
    padding: 0;
  }

  &__item {
    align-items: start;
    border-block-end: 1px solid
      rgba(var(--v-border-color), var(--v-border-opacity));
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr) minmax(92px, 30%);
    overflow-wrap: anywhere;
    padding: 12px;
  }

  &__quantity {
    --v-input-control-height: 44px;
    min-width: 0;

    :deep(.v-messages__message) {
      color: rgb(var(--v-theme-on-surface));
    }
  }

  &__quote {
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 12px;
    padding: 12px;

    div {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
      justify-content: space-between;
    }

    dd {
      margin: 0;
      text-align: end;
      unicode-bidi: isolate;
    }
  }
}
</style>
