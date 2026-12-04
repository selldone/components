<template>
  <details
    v-if="marketplaceTax"
    class="b-order-credit-notes b-order-credit-notes__marketplace text-start"
    :class="{ 'b-order-credit-notes--embedded': embedded }"
  >
    <summary class="b-order-credit-notes__title">
      {{ $t("shop_tax.marketplace_responsibility.order_title") }}
      <v-icon class="b-order-credit-notes__chevron" size="18" aria-hidden="true">expand_more</v-icon>
    </summary>
    <ul class="b-order-credit-notes__list">
      <li v-for="vendor in marketplaceTax.vendors" :key="vendor.vendor_id" class="b-order-credit-notes__vendor">
        <strong>{{ $t("shop_tax.marketplace_responsibility.vendor", { id: vendor.vendor_id }) }}</strong>
        <dl>
          <div v-if="vendor.ship_from">
            <dt>{{ $t("shop_tax.marketplace_responsibility.ship_from") }}</dt>
            <dd><bdi>{{ [vendor.ship_from.country, vendor.ship_from.region].filter(Boolean).join(" · ") }}</bdi></dd>
          </div>
          <div>
            <dt>{{ $t("tax_reconciliation.item_tax") }}</dt>
            <dd><bdi>{{ fiscalMoney(vendor.item_tax) }}</bdi></dd>
          </div>
          <div>
            <dt>{{ $t("tax_reconciliation.shipping_tax") }}</dt>
            <dd><bdi>{{ fiscalMoney(vendor.shipping_tax) }}</bdi></dd>
          </div>
          <div v-if="vendor.shop_responsible_tax != null">
            <dt>{{ $t("shop_tax.marketplace_responsibility.shop_tax") }}</dt>
            <dd><bdi>{{ fiscalMoney(vendor.shop_responsible_tax) }}</bdi></dd>
          </div>
          <div v-if="vendor.vendor_merchandise_amount != null">
            <dt>{{ $t("shop_tax.marketplace_responsibility.vendor_amount") }}</dt>
            <dd><bdi>{{ fiscalMoney(vendor.vendor_merchandise_amount) }}</bdi></dd>
          </div>
          <div v-if="vendor.vendor_delivery_amount">
            <dt>{{ $t("shop_tax.marketplace_responsibility.vendor_delivery") }}</dt>
            <dd><bdi>{{ fiscalMoney(vendor.vendor_delivery_amount) }}</bdi></dd>
          </div>
        </dl>
        <small v-if="vendor.needs_review">{{ $t("shop_tax.marketplace_responsibility.needs_review") }}</small>
      </li>
    </ul>
  </details>

  <section
    v-if="notes?.length || listError || actionMessage"
    v-bind="$attrs"
    class="b-order-credit-notes text-start"
    :class="{ 'b-order-credit-notes--embedded': embedded }"
    :aria-label="$t('order_credit_notes.title')"
    :aria-busy="loading"
  >
    <v-progress-linear
      v-if="loading"
      :aria-label="$t('order_credit_notes.loading')"
      :height="2"
      absolute
      indeterminate
    />
    <component :is="embedded ? 'h4' : 'h3'" class="b-order-credit-notes__title">
      <b-order-processing-icon name="credit-note" :size="18" />
      {{ $t("order_credit_notes.title") }}
    </component>

    <div v-if="listError" class="sd-modern-notice sd-modern-notice--compact" role="alert">
      <v-icon size="18" aria-hidden="true">error_outline</v-icon>
      <p class="sd-modern-notice__content">{{ $t(listError) }}</p>
      <v-btn
        v-if="!denied"
        variant="text"
        min-height="44"
        :disabled="loading"
        @click="load"
      >
        {{ $t("order_credit_notes.retry") }}
      </v-btn>
    </div>

    <ul v-if="notes?.length" class="b-order-credit-notes__list">
      <li
        v-for="note in notes"
        :key="note.key"
        class="b-order-credit-notes__row"
      >
        <div class="b-order-credit-notes__record">
          <strong
            ><bdi>{{
              note.number || $t(`order_credit_notes.status.${note.status}`)
            }}</bdi></strong
          >
          <small v-if="note.invoice_number">
            {{
              $t("order_credit_notes.invoice", {
                number: note.invoice_number,
              })
            }}
          </small>
          <small v-if="note.refund_at">{{
            $t("order_credit_notes.refund_date", {
              date: getLocalDateString(note.refund_at),
            })
          }}</small>
          <small v-if="note.status === 'needs_reconciliation'">
            {{ $t("order_credit_notes.reconciliation") }}
          </small>
          <small v-else-if="note.status === 'available' && !canIssue">
            {{ $t("order_credit_notes.issue_access") }}
          </small>
        </div>

        <div class="b-order-credit-notes__total">
          <strong
            ><bdi>{{ formatAmount(note) }}</bdi></strong
          >
          <small>{{
            $t(`order_credit_notes.refund_type.${note.refund_type}`)
          }}</small>
        </div>

        <div
          v-if="note.status === 'issued' && note.id"
          class="b-order-credit-notes__actions"
        >
          <v-btn
            variant="text"
            min-height="44"
            :aria-label="
              $t('order_credit_notes.view_named', { number: note.number })
            "
            :loading="actionKey === note.key && actionType === 'view'"
            :disabled="!!actionKey"
            @click="openPdf(note, false, $event.currentTarget)"
          >
            <v-icon start size="18" aria-hidden="true">visibility</v-icon>
            {{ $t("order_credit_notes.view") }}
          </v-btn>
          <v-btn
            variant="text"
            min-height="44"
            :aria-label="
              $t('order_credit_notes.download_named', { number: note.number })
            "
            :loading="actionKey === note.key && actionType === 'download'"
            :disabled="!!actionKey"
            @click="openPdf(note, true)"
          >
            <v-icon start size="18" aria-hidden="true">download</v-icon>
            {{ $t("order_credit_notes.download") }}
          </v-btn>
        </div>
        <v-btn
          v-else-if="note.status === 'available' && canIssue"
          class="b-order-credit-notes__issue"
          variant="outlined"
          min-height="44"
          :loading="actionKey === note.key"
          :disabled="!!actionKey || loading"
          @click="issue(note)"
        >
          {{ $t("order_credit_notes.issue") }}
        </v-btn>
        <v-btn
          v-else-if="
            note.status === 'needs_reconciliation' &&
            canIssue &&
            $router?.hasRoute('BPageShopFinanceTax')
          "
          class="b-order-credit-notes__issue"
          variant="outlined"
          min-height="44"
          :disabled="loading || !!actionKey"
          :to="refundReviewRoute(note)"
        >
          {{ $t("tax_reconciliation.review.action") }}
        </v-btn>
      </li>
    </ul>

    <div
      v-if="actionMessage"
      class="sd-modern-notice sd-modern-notice--compact"
      :role="actionFailed ? 'alert' : 'status'"
    >
      <v-icon size="18" aria-hidden="true">{{
        actionFailed ? "error_outline" : "info_outline"
      }}</v-icon>
      <p class="sd-modern-notice__content">{{ $t(actionMessage) }}</p>
    </div>
  </section>

  <v-dialog
    :model-value="!!preview"
    :aria-label="
      $t('order_credit_notes.view_named', { number: preview?.note.number })
    "
    max-width="960"
    @update:model-value="(value) => !value && closePreview()"
  >
    <v-card v-if="preview" class="text-start">
      <v-card-title>{{
        $t("order_credit_notes.view_named", { number: preview.note.number })
      }}</v-card-title>
      <v-card-text>
        <iframe
          :src="preview.url"
          :title="
            $t('order_credit_notes.view_named', { number: preview.note.number })
          "
          referrerpolicy="no-referrer"
          class="b-order-credit-notes__pdf"
        />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" min-height="44" @click="closePreview">
          {{ $t("global.actions.close") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import type { AxiosError } from "axios";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

type CreditNote = {
  key: string;
  id: number | null;
  number: string | null;
  issued_at: string | null;
  refund_at: string | null;
  invoice_number: string;
  currency: string;
  minor_units: number;
  total_minor: number;
  refund_type: "full" | "partial";
  status: "issued" | "available" | "needs_reconciliation";
};
type CreditNoteAction = "view" | "download" | "issue";
type MarketplaceTax = {
  currency: string;
  vendors: {
    vendor_id: number;
    ship_from: { country: string; region?: string | null } | null;
    item_tax: number | null;
    shipping_tax: number | null;
    shop_responsible_tax: number | null;
    vendor_merchandise_amount: number | null;
    vendor_delivery_amount: number | null;
    needs_review: boolean;
  }[];
};

export default defineComponent({
  name: "BOrderCreditNotes",
  inheritAttrs: false,
  components: { BOrderProcessingIcon },
  mixins: [DateMixin],
  props: {
    shopId: { type: [Number, String], required: true },
    orderId: { type: [Number, String], required: true },
    refundedAmount: [Number, String],
    embedded: Boolean,
  },
  data() {
    return {
      notes: null as CreditNote[] | null,
      marketplaceTax: null as MarketplaceTax | null,
      canIssue: false,
      loading: false,
      denied: false,
      listError: "",
      actionMessage: "",
      actionFailed: false,
      actionKey: "",
      actionType: null as CreditNoteAction | null,
      listRequest: null as AbortController | null,
      actionRequest: null as AbortController | null,
      preview: null as {
        note: CreditNote;
        url: string;
        trigger: EventTarget | null;
      } | null,
    };
  },
  computed: {
    scope() {
      return `${this.shopId}:${this.orderId}`;
    },
  },
  watch: {
    scope: {
      immediate: true,
      handler() {
        this.cancel();
        this.closePreview(false);
        this.notes = null;
        this.marketplaceTax = null;
        this.canIssue = false;
        this.denied = false;
        this.listError = "";
        this.actionMessage = "";
        this.load();
      },
    },
    refundedAmount() {
      this.load();
    },
  },
  beforeUnmount() {
    this.cancel();
    this.closePreview(false);
  },
  methods: {
    refundReviewRoute(note: CreditNote) {
      return {
        name: "BPageShopFinanceTax",
        params: { shop_id: this.shopId },
        hash: "#refunds",
        query: {
          review_order: String(this.orderId),
          review_date: note.refund_at?.slice(0, 10),
        },
      };
    },
    cancel() {
      this.listRequest?.abort();
      this.actionRequest?.abort();
      this.listRequest = null;
      this.actionRequest = null;
      this.loading = false;
      this.actionKey = "";
      this.actionType = null;
    },
    closePreview(restoreFocus = true) {
      if (!this.preview) return;
      const { url, trigger } = this.preview;
      this.preview = null;
      URL.revokeObjectURL(url);
      if (restoreFocus && trigger instanceof HTMLElement) {
        this.$nextTick(() => trigger.isConnected && trigger.focus());
      }
    },
    formatAmount(note: CreditNote) {
      return Intl.NumberFormat(this.$i18n.locale, {
        style: "currency",
        currency: note.currency,
        currencyDisplay: "code",
        minimumFractionDigits: note.minor_units,
        maximumFractionDigits: note.minor_units,
      }).format(note.total_minor / 10 ** note.minor_units);
    },
    fiscalMoney(value: number | null) {
      if (value === null || !this.marketplaceTax) return "—";
      const { currency } = this.marketplaceTax;
      const isIso = /^[A-Z]{3}$/.test(currency);
      const number = new Intl.NumberFormat(this.$i18n.locale, {
        ...(isIso ? { style: "currency", currency, currencyDisplay: "code" } : {}),
        maximumFractionDigits: 8,
      }).format(value);
      return isIso ? number : `${currency} ${number}`;
    },
    async load() {
      if (this.actionRequest) return;
      this.listRequest?.abort();
      const request = new AbortController();
      const scope = this.scope;
      this.listRequest = request;
      this.loading = true;
      try {
        const { data } = await axios.get(
          window.API.GET_ORDER_CREDIT_NOTES(this.shopId, this.orderId),
          { signal: request.signal },
        );
        if (request.signal.aborted || scope !== this.scope) return;
        if (!Array.isArray(data?.credit_notes))
          throw new Error("Missing credit notes");
        this.notes = data.credit_notes;
        this.marketplaceTax = data.marketplace_tax?.vendors?.length ? data.marketplace_tax : null;
        this.canIssue = data.can_issue === true;
        this.denied = false;
        this.listError = "";
      } catch (error) {
        if (request.signal.aborted || scope !== this.scope) return;
        const showError =
          this.notes?.length ||
          this.marketplaceTax ||
          this.listError ||
          Number(this.refundedAmount) > 0;
        this.denied = [401, 403, 404].includes(
          (error as AxiosError).response?.status ?? 0,
        );
        if (this.denied) {
          this.notes = null;
          this.marketplaceTax = null;
          this.canIssue = false;
          this.closePreview(false);
        }
        if (showError) {
          this.listError = this.denied
            ? "order_credit_notes.denied"
            : "order_credit_notes.load_error";
        }
      } finally {
        if (this.listRequest === request) {
          this.listRequest = null;
          this.loading = false;
        }
      }
    },
    async issue(note: CreditNote) {
      if (!this.canIssue || this.loading || note.status !== "available") return;
      await this.runAction(note, "issue", async (request, scope) => {
        const { data } = await axios.post(
          window.API.POST_ORDER_CREDIT_NOTE_ISSUE(
            this.shopId,
            this.orderId,
            note.key,
          ),
          {},
          { signal: request.signal },
        );
        if (request.signal.aborted || scope !== this.scope) return;
        if (data.credit_note?.status !== "issued")
          throw new Error("Credit note was not issued");
        this.notes =
          this.notes?.map((row) =>
            row.key === note.key ? data.credit_note : row,
          ) ?? null;
        this.actionMessage = "order_credit_notes.issued";
      });
    },
    async openPdf(
      note: CreditNote,
      download: boolean,
      trigger: EventTarget | null = null,
    ) {
      const id = note.id;
      if (note.status !== "issued" || !id) return;
      await this.runAction(
        note,
        download ? "download" : "view",
        async (request, scope) => {
          const { data } = await axios.get(
            window.API.GET_ORDER_CREDIT_NOTE_PDF(
              this.shopId,
              this.orderId,
              id,
              download,
            ),
            { responseType: "blob", signal: request.signal },
          );
          if (request.signal.aborted || scope !== this.scope) return;
          if (
            !(data instanceof Blob) ||
            data.type.split(";")[0] !== "application/pdf"
          )
            throw new Error("Invalid credit note PDF");
          const url = URL.createObjectURL(data);
          if (!download) {
            this.closePreview(false);
            this.preview = { note, url, trigger };
            return;
          }
          const link = document.createElement("a");
          try {
            link.href = url;
            link.download = `credit-note-${note.number || note.id}.pdf`;
            document.body.append(link);
            link.click();
          } finally {
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
        },
      );
    },
    async runAction(
      note: CreditNote,
      type: CreditNoteAction,
      action: (request: AbortController, scope: string) => Promise<void>,
    ) {
      if (this.actionRequest) return;
      const request = new AbortController();
      const scope = this.scope;
      this.actionRequest = request;
      this.actionKey = note.key;
      this.actionType = type;
      this.actionMessage = "";
      this.actionFailed = false;
      try {
        await action(request, scope);
      } catch (error) {
        if (request.signal.aborted || scope !== this.scope) return;
        const denied = [401, 403].includes(
          (error as AxiosError).response?.status ?? 0,
        );
        if (denied) {
          this.canIssue = false;
          if (type !== "issue") {
            this.notes = null;
            this.marketplaceTax = null;
          }
        }
        this.actionFailed = true;
        this.actionMessage = denied
          ? "order_credit_notes.denied"
          : `order_credit_notes.${type}_error`;
      } finally {
        if (this.actionRequest === request) {
          this.actionRequest = null;
          this.actionKey = "";
          this.actionType = null;
        }
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-order-credit-notes__marketplace {
  summary { cursor: pointer; justify-content: space-between; }
  &[open] .b-order-credit-notes__chevron { transform: rotate(180deg); }
}

.b-order-credit-notes__vendor {
  grid-column: 1 / -1;
  padding: 12px 16px;
  & + & {
    border-block-start: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    margin: 8px 0;
  }
  dt { font-size: 0.75rem; }
  dd { margin: 0; }
}
.b-order-credit-notes {
  position: relative;
  display: grid;
  gap: 12px;
  container-type: inline-size;
  margin-block: 20px;
  border-block-start: 1px solid
    rgba(var(--v-border-color), var(--v-border-opacity));
  padding-block-start: 16px;

  &--embedded {
    margin: 0;
    padding-block-start: 12px;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }

  &__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    list-style: none;
    margin: 0;
    padding: 0;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 12px;
  }

  &__row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    gap: 8px 16px;
    padding: 12px 16px;
    overflow-wrap: anywhere;
  }

  &__row + &__row {
    border-block-start: 1px solid
      rgba(var(--v-border-color), var(--v-border-opacity));
  }

  &__record,
  &__total {
    display: grid;
    gap: 2px;
    min-width: 0;

    strong {
      font-size: 13px;
      font-weight: 600;
    }

    small {
      font-size: 12px;
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.72));
    }
  }

  &__total {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__actions :deep(.v-btn),
  &__issue {
    text-transform: none;
  }

  &__pdf {
    display: block;
    width: 100%;
    height: min(65dvh, 720px);
    border: 0;
  }

  @container (max-width: 520px) {
    &__list {
      grid-template-columns: minmax(0, 1fr) minmax(0, max-content);
    }

    &__actions,
    &__issue {
      grid-column: 1 / -1;
      justify-self: start;
    }
  }
}
</style>
