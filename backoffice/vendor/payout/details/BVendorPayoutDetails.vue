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
  Payout details: the original, reversed and remaining amounts, how it was
  paid and confirmed, the note the vendor sees and the reversal history.
  Reverse and Refund & delete open their own dialogs through events.
-->
<template>
  <v-card class="b-payout-dialog b-vendor-payout-details" flat>
    <header class="b-payout-dialog__head">
      <div class="b-payout-dialog__heading">
        <div class="b-vendor-payout-details__vendor">
          <b-vendor-payout-mark kind="vendor" :vendor="vendor" :size="34" />
          <div class="b-vendor-payout-details__vendor-copy">
            <router-link
              v-if="vendor"
              :to="{
                name: 'BPageMarketplaceVendors',
                query: { search: vendor.name },
              }"
              dir="auto"
              >{{ vendor.name }}</router-link
            >
            <small
              >{{ t("vendor_id") }} <bdi>#{{ payment.vendor_id }}</bdi
              ><template v-if="walletsLoaded">
                ·
                {{
                  t("wallet_line", {
                    currency: payment.currency,
                    amount: format(walletBalance),
                  })
                }}</template
              ></small
            >
          </div>
        </div>
        <h2 class="b-payout-dialog__title">
          {{ t("title", { id: payment.id }) }}
        </h2>
      </div>
      <v-btn
        icon
        variant="text"
        class="sd-modern-icon-button b-payout-dialog__close"
        :aria-label="$t('global.actions.close')"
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

    <div class="b-payout-dialog__body b-vendor-payout-details__body">
      <p
        v-if="payment.deleted_at"
        class="b-payout-dialog__notice"
        role="status"
      >
        <v-icon size="16" aria-hidden="true">delete_outline</v-icon>
        <span class="b-payout-dialog__notice-body">{{
          t("deleted", { date: dateOf(payment.deleted_at) })
        }}</span>
      </p>

      <div class="b-vendor-payout-details__amounts">
        <div class="b-vendor-payout-details__amount">
          <span class="b-payout-dialog__caption">{{ t("original") }}</span>
          <strong
            ><bdi>{{ format(payment.amount) }}</bdi></strong
          >
          <small>{{
            t("paid_out", { date: dateOf(payment.created_at) })
          }}</small>
        </div>
        <div class="b-vendor-payout-details__amount">
          <span class="b-payout-dialog__caption">{{ t("reversed") }}</span>
          <strong
            ><bdi>{{ reversed ? format(-reversed) : format(0) }}</bdi></strong
          >
          <small>{{
            $t(
              "marketplace_payouts_list.details.reversals",
              { n: $n(reversals.length) },
              reversals.length,
            )
          }}</small>
        </div>
        <div
          class="b-vendor-payout-details__amount b-vendor-payout-details__amount--strong"
        >
          <span class="b-payout-dialog__caption">{{ t("remaining") }}</span>
          <strong
            ><bdi>{{ format(remaining) }}</bdi></strong
          >
          <small>{{ t("still_paid") }}</small>
        </div>
      </div>

      <dl class="b-vendor-payout-details__facts">
        <div>
          <dt class="b-payout-dialog__caption">{{ t("method") }}</dt>
          <dd>
            <span class="b-vendor-payout-details__method"
              ><b-vendor-payout-mark
                :kind="payment.option === 'stripe' ? 'stripe' : 'bank'"
                :size="18"
              />{{ t(`methods.${method}`) }}</span
            >
            <small v-if="transfer"
              >{{ t("transfer") }}
              <button
                type="button"
                class="b-vendor-payout-details__copy"
                :title="t('copy')"
                @click="copy(transfer)"
              >
                <bdi>{{ transfer }}</bdi>
              </button></small
            >
            <small v-else-if="payment.option !== 'stripe'">{{
              t("recorded_only")
            }}</small>
          </dd>
        </div>
        <div>
          <dt class="b-payout-dialog__caption">{{ t("confirmation") }}</dt>
          <dd><b-vendor-payout-confirmation :payment="payment" /></dd>
        </div>
        <div>
          <dt class="b-payout-dialog__caption">{{ t("created") }}</dt>
          <dd>
            {{ dateOf(payment.created_at) }}, {{ timeOf(payment.created_at) }}
            <small class="b-vendor-payout-details__person"
              ><template v-if="payment.staff_id"
                ><b-vendor-payout-mark
                  kind="person"
                  :name="staffName"
                  :size="16"
                /><span dir="auto">{{ staffName }}</span></template
              ><template v-else
                ><b-vendor-payout-mark kind="system" :size="16" />{{
                  t("system")
                }}</template
              ></small
            >
          </dd>
        </div>
      </dl>

      <div>
        <div class="b-vendor-payout-details__note-caption">
          <span class="b-payout-dialog__caption">{{ t("note") }}</span>
          <v-icon size="12" aria-hidden="true">visibility</v-icon>
          <span>· {{ t("note_seen") }}</span>
        </div>
        <p v-if="payment.note" dir="auto" class="b-vendor-payout-details__note">
          {{ payment.note }}
        </p>
        <p
          v-else
          class="b-vendor-payout-details__note b-vendor-payout-details__muted"
        >
          {{ t("no_note") }}
        </p>
      </div>

      <section>
        <h3 class="b-payout-dialog__section-title mb-1">
          {{ t("history") }}
        </h3>
        <ol v-if="reversals.length" class="b-vendor-payout-details__history">
          <li v-for="(reversal, index) in reversals" :key="index">
            <strong
              ><bdi>{{
                money(
                  Math.abs(Number(reversal.amount || 0)),
                  reversal.currency || payment.currency,
                )
              }}</bdi></strong
            >
            <span class="b-vendor-payout-details__history-copy">
              <span dir="auto">{{ reversal.reason || t("no_reason") }}</span>
              <small>{{
                t("back_to_wallet", { date: dateOf(reversal.date) })
              }}</small>
            </span>
            <span class="b-vendor-payout-details__person"
              ><template v-if="reversal.user_id"
                ><b-vendor-payout-mark
                  kind="person"
                  :name="personName(reversal.user_id)"
                  :size="18"
                /><span dir="auto">{{
                  personName(reversal.user_id)
                }}</span></template
              ></span
            >
          </li>
        </ol>
        <p v-else class="b-vendor-payout-details__muted m-0">
          {{ t("no_reversals") }}
        </p>
      </section>

      <details v-if="metaRows.length" class="b-vendor-payout-details__meta">
        <summary>
          <v-icon size="17" aria-hidden="true">code</v-icon>
          <span
            >{{ t("metadata")
            }}<span class="b-vendor-payout-details__muted">
              · {{ t("metadata_sub") }}</span
            ></span
          >
          <v-icon size="16" aria-hidden="true">expand_more</v-icon>
        </summary>
        <dl>
          <div v-for="row in metaRows" :key="row.key">
            <dt class="b-payout-dialog__caption">{{ row.key }}</dt>
            <dd>
              <button
                type="button"
                class="b-vendor-payout-details__copy"
                :title="t('copy')"
                @click="copy(row.value)"
              >
                <bdi>{{ row.value }}</bdi>
              </button>
            </dd>
          </div>
        </dl>
      </details>
    </div>

    <footer class="b-payout-dialog__foot">
      <v-btn
        v-if="!payment.deleted_at"
        class="b-payout-dialog__danger-text"
        variant="text"
        prepend-icon="delete_outline"
        :disabled="readOnly"
        @click="$emit('delete', payment)"
        >{{ t("refund_delete") }}</v-btn
      >
      <span class="b-payout-dialog__spacer"></span>
      <v-btn
        v-if="!payment.deleted_at"
        class="sd-modern-button"
        variant="outlined"
        prepend-icon="undo"
        :disabled="readOnly || remaining <= 0"
        @click="$emit('reverse', payment)"
        >{{ t("reverse") }}</v-btn
      >
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        @click="$emit('close')"
        >{{ $t("global.actions.close") }}</v-btn
      >
    </footer>
  </v-card>
</template>

<script lang="ts">
import BVendorPayoutMark from "../wallet/BVendorPayoutMark.vue";
import BVendorPayoutConfirmation from "../wallet/BVendorPayoutConfirmation.vue";
import {
  fetchVendorWallets,
  money,
  payoutMethod,
  remainingOf,
  shortDate,
  shortTime,
  transferId,
} from "../wallet/vendorWallets";

export default {
  name: "BVendorPayoutDetails",
  components: { BVendorPayoutMark, BVendorPayoutConfirmation },
  props: {
    shop: { type: Object, required: true },
    payment: { type: Object, required: true },
    /** No Marketplace write access: Reverse and Refund & delete stay off. */
    readOnly: { type: Boolean, default: false },
  },
  emits: ["reverse", "delete", "close"],
  data: () => ({
    wallets: {},
    walletsLoaded: false,
    walletsRequest: 0,
  }),
  computed: {
    vendor() {
      return this.payment.vendor || null;
    },
    reversed() {
      return Number(this.payment.reversal || 0);
    },
    remaining() {
      return remainingOf(this.payment);
    },
    reversals() {
      return Array.isArray(this.payment.reversal_detail)
        ? this.payment.reversal_detail
        : [];
    },
    method() {
      return payoutMethod(this.payment);
    },
    transfer() {
      return transferId(this.payment);
    },
    staffName() {
      return (
        this.payment.staff?.name ||
        this.t("user", { id: this.payment.staff_id })
      );
    },
    walletBalance() {
      return Number(this.wallets[this.payment.currency]?.balance || 0);
    },
    metaRows() {
      const meta = this.payment.meta;
      if (!meta || typeof meta !== "object") return [];
      return Object.entries(meta)
        .filter(([, value]) => value !== null && value !== "")
        .map(([key, value]) => ({
          key,
          value:
            typeof value === "object" ? JSON.stringify(value) : String(value),
        }));
    },
  },
  watch: {
    "payment.vendor_id"() {
      this.fetchWallets();
    },
  },
  created() {
    this.fetchWallets();
  },
  beforeUnmount() {
    this.walletsRequest++;
  },
  methods: {
    money(value, currency) {
      return money(value, currency, this.$i18n?.locale);
    },
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_payouts_list.details.${key}`, values);
    },
    format(value) {
      return money(value, this.payment.currency, this.$i18n?.locale);
    },
    dateOf(date) {
      return shortDate(date, this.$i18n?.locale) || "—";
    },
    timeOf(date) {
      return shortTime(date, this.$i18n?.locale);
    },
    personName(userId) {
      return userId === this.payment.staff_id && this.payment.staff?.name
        ? this.payment.staff.name
        : this.t("user", { id: userId });
    },
    copy(value) {
      this.copyToClipboard?.(value);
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
          // The wallet line is optional context; the payout facts still show.
        });
    },
  },
};
</script>

<style lang="scss" scoped src="../wallet/payoutDialog.scss"></style>
<style lang="scss" scoped>
.b-vendor-payout-details {
  &__vendor {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-block-end: 10px;
  }
  &__vendor-copy {
    min-width: 0;
    a {
      display: block;
      color: rgb(var(--v-theme-on-surface));
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
    }
    small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  &__body {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  &__amounts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  &__amount {
    min-width: 0;
    padding: 12px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    strong {
      display: block;
      margin-block-start: 3px;
      font-size: 17px;
      font-weight: 600;
      line-height: 26px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
    &--strong {
      border-color: transparent;
      background: #f5f5f5;
      strong {
        font-size: 20px;
      }
    }
  }
  &__facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px 22px;
    margin: 0;
    > div {
      min-width: 0;
    }
    dd {
      margin: 3px 0 0;
      font-size: 13px;
      font-weight: 500;
      line-height: 19px;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
      > small {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
        color: var(--sd-modern-muted);
        font-size: 12px;
        font-weight: 400;
        line-height: 17px;
      }
      :deep(.b-payout-confirm__line) {
        font-weight: 500;
      }
    }
  }
  &__method {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  &__copy {
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    text-decoration: underline dotted rgba(0, 0, 0, 0.3);
    text-underline-offset: 3px;
    overflow-wrap: anywhere;
    cursor: copy;
  }
  &__person {
    display: inline-flex !important;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
  }
  &__note-caption {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--sd-modern-muted);
    font-size: 10px;
    line-height: 15px;
    > span:last-child {
      font-size: 10px;
    }
  }
  &__note {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 20px;
    white-space: pre-line;
  }
  &__muted {
    color: var(--sd-modern-muted);
    font-size: 13px;
    font-weight: 400;
  }
  &__history {
    margin: 0;
    padding: 0;
    list-style: none;
    li {
      display: grid;
      grid-template-columns: 96px minmax(0, 1fr) auto;
      align-items: center;
      gap: 14px;
      padding: 10px 0;
      border-block-start: 1px solid var(--sd-modern-border);
    }
    strong {
      font-size: 13px;
      font-weight: 600;
      line-height: 19px;
      font-variant-numeric: tabular-nums;
    }
  }
  &__history-copy {
    min-width: 0;
    > span {
      display: block;
      font-size: 13px;
      line-height: 19px;
    }
    small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  &__meta {
    border-block-start: 1px solid var(--sd-modern-border);
    > summary {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 0 2px;
      font-size: 13px;
      font-weight: 500;
      line-height: 19px;
      list-style: none;
      cursor: pointer;
      &::-webkit-details-marker {
        display: none;
      }
      > span {
        flex: 1;
        min-width: 0;
      }
      > .v-icon {
        color: var(--sd-modern-muted);
      }
    }
    &[open] > summary > .v-icon:last-child {
      transform: rotate(180deg);
    }
    dl {
      display: grid;
      gap: 10px;
      margin: 0 0 8px;
    }
    dd {
      margin: 2px 0 0;
      font-size: 13px;
      line-height: 19px;
    }
  }
}
@media (max-width: 599px) {
  .b-vendor-payout-details {
    &__amounts,
    &__facts {
      grid-template-columns: minmax(0, 1fr);
    }
    &__history li {
      grid-template-columns: 80px minmax(0, 1fr);
      > :last-child {
        grid-column: 2;
      }
    }
  }
}
</style>
