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

<template>
  <b-order-service-card
    id="order-service-details"
    v-model:open="open"
    icon="service"
    :title="$t('order_service.details.title')"
    :count="basket.items.length > 1 ? basket.items.length : undefined"
    :status="unpriced ? (quoting ? 'active' : null) : 'complete'"
    :subtitle="$t(subtitle)"
    :done="done"
  >
    <template #summary>
      <i18n-t keypath="order_service.details.summary" tag="span" scope="global">
        <template #price><u-price :amount="basket.price" :currency="basket.currency" /></template>
      </i18n-t>
      <template v-if="deposit?.refund_reason"> · {{ $t(subtitle) }}</template>
      <template v-else-if="paid"> · {{ $t("order_service.details.paid") }}</template>
    </template>
    <template #end>
      <v-btn variant="text" color="primary" class="service-link" @click="copyLink">
        <template #prepend><b-order-processing-icon name="copy" :size="17" /></template>
        {{ $t("order_service.details.copy_link") }}
        <v-tooltip activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">
          {{ $t("order_service.details.copy_link_help") }}
        </v-tooltip>
      </v-btn>
    </template>

    <div v-if="basket.items.length > 1" class="service-details__head" :class="{ 'service-details__head--tree': marketplace }">
      <span class="service-eyebrow">{{ $t("order_service.service") }}</span>
      <span class="service-eyebrow">{{ $t("order_service.details.includes") }}</span>
      <span class="service-eyebrow">{{ $t("order_service.details.price") }}</span>
    </div>

    <section v-for="group in groups" :key="group.vendor_order?.id ?? 'shop'" class="service-details__group">
      <b-order-service-vendor v-if="marketplace" :shop="shop" :vendor-order="group.vendor_order" :note="vendorNote(group.vendor_order)">
        <span class="service-details__subtotal service-muted">
          <span>{{ $t("order_service.details.subtotal") }}</span>
          <strong><u-price :amount="subtotal(group.rows)" :currency="basket.currency" /></strong>
        </span>
      </b-order-service-vendor>
      <ul :class="{ 'service-tree': marketplace }">
        <li v-for="item in group.rows" :id="'order-service-item-' + item.id" :key="item.id" class="service-details__item" :class="{ 'service-details__item--open': item.id === open_item }">
          <div class="service-details__row" :class="{ 'service-press service-press--row': editable }" @click="editable && toggle(item)">
            <img class="service-thumb no-inv" :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)" alt="" />
            <div class="service-details__name">
              <span class="service-name">{{ item.product?.title }}<span v-if="item.count > 1" class="service-details__quantity">&nbsp;× {{ $n(item.count) }}</span></span>
              <span class="service-muted">{{ typeLabel(item) }}</span>
            </div>
            <div class="service-details__facts">
              <template v-if="item.id !== open_item">
                <span v-for="fact in facts(item)" :key="fact.icon" :class="{ 'service-details__missing': fact.missing }">
                  <b-order-processing-icon :name="fact.icon" :size="15" />
                  <bdi v-if="fact.text">{{ fact.text }}</bdi>
                  <i18n-t v-else keypath="order_service.details.deposit" tag="span" scope="global">
                    <template #amount><u-price :amount="fact.amount" :currency="basket.currency" /></template>
                  </i18n-t>
                </span>
              </template>
            </div>
            <strong class="service-details__price">
              <u-price v-if="servicePrice(item) !== null" :amount="servicePrice(item)" :currency="basket.currency" />
              <span v-else class="service-details__missing">{{ $t("order_service.details.not_priced") }}</span>
            </strong>
            <v-btn
              v-if="editable"
              icon
              variant="text"
              class="service-details__toggle"
              :aria-expanded="item.id === open_item"
              :aria-label="$t(item.id === open_item ? 'order_service.close' : 'order_service.details.edit', { title: item.product?.title })"
              @click.stop="toggle(item)"
            >
              <b-order-processing-icon name="chevron" :size="18" :class="{ 'rotate-180': item.id === open_item }" />
            </v-btn>
          </div>
          <b-order-service-item-editor
            v-if="editable && item.id === open_item"
            :shop="shop"
            :basket="basket"
            :item="item"
            @saved="open_item = null"
            @see-schedule="$emit('see-schedule')"
          />
        </li>
      </ul>
    </section>

    <footer class="service-details__footer">
      <dl>
        <div>
          <dt>{{ $t("order_service.details.before_tax") }}</dt>
          <dd>
            <u-price v-if="unpriced < basket.items.length" :amount="basket.price" :currency="basket.currency" />
            <span v-else class="service-details__missing">{{ $t("order_service.details.not_priced") }}</span>
          </dd>
        </div>
        <div v-if="tax">
          <dt>{{ $t("global.commons.tax") }}</dt>
          <dd><u-price :amount="tax" :currency="basket.currency" /></dd>
        </div>
        <template v-if="deposit">
          <div>
            <dt>{{ $t(deposit.paid ? "order_service.deposit.paid" : "order_service.deposit.advance") }}</dt>
            <dd><u-price :amount="deposit.amount" :currency="deposit.currency" /></dd>
          </div>
          <div>
            <dt>{{ $t(deposit.settled ? "order_service.deposit.settled" : "order_service.deposit.balance") }}</dt>
            <dd><u-price :amount="deposit.remaining" :currency="deposit.currency" /></dd>
          </div>
        </template>
        <div v-if="!deposit && (billed || quoting)">
          <dt>{{ $t("order_service.details.billed") }}</dt>
          <dd><u-price :amount="billed" :currency="basket.currency" /></dd>
        </div>
        <div v-if="!deposit && paid">
          <dt>{{ $t("order_service.details.paid") }}</dt>
          <dd class="service-details__paid"><u-price :amount="paid" :currency="basket.currency" /></dd>
        </div>
        <div v-if="!deposit">
          <dt>{{ $t("order_service.details.left_to_bill") }}</dt>
          <dd><u-price :amount="left" :currency="basket.currency" /></dd>
        </div>
      </dl>
      <template v-if="noShowQuote">
        <v-btn v-if="reviewNoShow !== noShowQuote" variant="text" class="sd-modern-button service-button" @click="reviewNoShow = noShowQuote">
          {{ $t("order_service.deposit.mark_absent") }}
        </v-btn>
        <div v-else class="service-details__no-show" role="group" :aria-label="$t('order_service.deposit.mark_absent')">
          <span>
            {{ $t("order_service.deposit.no_show_review") }}
            <u-price :amount="noShowQuote.amount" :currency="deposit.currency" />
          </span>
          <span v-if="!noShowQuote.automatic">{{ $t("order_service.deposit.manual_review") }}</span>
          <v-btn variant="text" class="sd-modern-button" :disabled="busyNoShow" @click="reviewNoShow = null">
            {{ $t("global.actions.back") }}
          </v-btn>
          <v-btn variant="flat" color="error" class="sd-modern-button" :loading="busyNoShow" @click="confirmNoShow">
            {{ $t("order_service.deposit.confirm_absent") }}
          </v-btn>
        </div>
      </template>
      <v-btn v-if="editable && (quoting || left > 0)" variant="outlined" class="sd-modern-button service-button" :disabled="left <= 0" @click="$emit('create-bill')">
        <template #prepend><b-order-processing-icon name="receipt" :size="18" /></template>
        {{ $t("order_service.details.create_bill") }}
      </v-btn>
    </footer>
  </b-order-service-card>
</template>

<script lang="ts">
import { Basket, ShopURLs } from "@selldone/core-js";
import UPrice from "../../../../ui/price/UPrice.vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { orderPaymentProgress } from "../payment/orderPaymentProgress";
import BOrderServiceCard from "../service/BOrderServiceCard.vue";
import BOrderServiceVendor from "../service/BOrderServiceVendor.vue";
import BOrderServiceItemEditor from "./BOrderServiceItemEditor.vue";
import { leftToBill, rentalDepositAmount, serviceForm, serviceFormat, serviceLength, serviceLengthKeys, servicePrice, serviceSchedule, serviceWork, vendorGroups } from "../service/service-order";

export default {
  name: "BOrderDashboardServiceBilling",
  components: { BOrderProcessingIcon, BOrderServiceCard, BOrderServiceItemEditor, BOrderServiceVendor, UPrice },
  emits: ["see-schedule", "create-bill", "no-show"],
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
  },
  data() {
    // A new quote starts at the first service without a price.
    const quoting = this.basket.status === Basket.Status.Reserved.code && this.basket.delivery_state === Basket.ServiceOrderStates.CheckQueue.code;
    return {
      open: false,
      reviewNoShow: null,
      busyNoShow: false,
      open_item: (quoting && this.basket.items.find((item) => servicePrice(item, this.basket) === null)?.id) || null,
    };
  },
  computed: {
    deposit() {
      return this.basket.service_deposit;
    },
    noShowQuote() {
      return this.deposit?.no_show_quote && this.writeShopAccess("ORDERS") &&
        this.basket.status === Basket.Status.Payed.code && !this.basket.reject && !this.basket.withdraw &&
        !this.deposit.refund_reason ? this.deposit.no_show_quote : null;
    },
    subtitle() {
      if (!this.deposit) return this.quoting && this.unpriced ? "order_service.details.sub_quote" : "order_service.details.sub";
      if (this.deposit.refund_reason === "no_show") return "order_service.deposit.no_show";
      if (this.deposit.refund_reason === "customer_cancel") return "order_service.deposit.customer_cancel";
      if (this.basket.status === Basket.Status.Canceled.code || this.basket.reject || this.basket.withdraw) return "order_service.deposit.stopped";
      if (!this.deposit.paid) return "order_service.deposit.wait";
      if (this.deposit.settled) return "order_service.deposit.complete";
      return this.deposit.bill_id ? "order_service.deposit.collect" : "order_service.deposit.confirm";
    },
    editable() {
      return !this.deposit && this.writeShopAccess("ORDERS") && this.basket.status !== Basket.Status.Canceled.code;
    },
    quoting() {
      return this.basket.status === Basket.Status.Reserved.code;
    },
    /** Services that still need a price. */
    unpriced() {
      return this.basket.items.filter((item) => this.servicePrice(item) === null).length;
    },
    done() {
      return !this.noShowQuote && (!this.deposit || this.deposit.settled) && !this.unpriced && !this.left &&
        [Basket.ServiceOrderStates.PreparingOrder.code, Basket.ServiceOrderStates.ToCustomer.code].includes(this.basket.delivery_state);
    },
    groups() {
      return vendorGroups(this.basket, this.basket.items, (item) => item);
    },
    marketplace() {
      return this.groups.some((group) => group.vendor_order);
    },
    schedule() {
      return Object.fromEntries(serviceSchedule(this.basket).map((entry) => [entry.item.id, entry]));
    },
    format() {
      return serviceFormat(this.getCurrentLanguage().full_locale);
    },

    // ━━━━━━━━━ Totals ━━━━━━━━━
    tax() {
      return Number(this.basket.tax ?? 0) + Number(this.basket.tax_shipping ?? 0);
    },
    paid() {
      return orderPaymentProgress(this.basket, "service", false)?.received ?? 0;
    },
    billed() {
      return (this.basket.bills ?? []).reduce((sum, bill) => sum + (bill.status === "CANCELED" ? 0 : Number(bill.price)), 0);
    },
    left() {
      return leftToBill(this.basket);
    },
    customer_order_page() {
      return `${ShopURLs.MainShopUrl(this.shop)}/orders/service/${this.getBasketOrderCode(this.basket)}`;
    },
  },
  methods: {
    confirmNoShow() {
      if (!this.noShowQuote || this.busyNoShow || this.reviewNoShow !== this.noShowQuote) return;
      this.busyNoShow = true;
      this.$emit("no-show", { refund: this.noShowQuote.amount, callback: () => {
        this.busyNoShow = false;
        this.reviewNoShow = null;
      } });
    },
    servicePrice(item) {
      return servicePrice(item, this.basket);
    },
    copyLink() {
      this.copyToClipboard(this.customer_order_page);
    },
    toggle(item) {
      this.open_item = item.id === this.open_item ? null : item.id;
    },
    /** Opens one service for editing, also from the other cards. */
    async edit(item) {
      if (!this.editable) return;
      this.open = true;
      this.open_item = item.id;
      await this.$nextTick();
      document.getElementById("order-service-item-" + item.id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    typeLabel(item) {
      const type = item.product?.outputs?.type;
      return type ? this.$t(`global.ServiceTypes.${type}.title`) : "";
    },
    vendorNote(vendor_order) {
      return vendor_order
        ? `VND-${vendor_order.vendor_id} · ${this.$t(vendor_order.vendor?.access ? "order_service.vendor.has_access" : "order_service.vendor.no_access")}`
        : this.$t("order_service.vendor.own");
    },
    subtotal(items) {
      return items.reduce((sum, item) => sum + (this.servicePrice(item) ?? 0), 0);
    },
    /** What the price covers, in a few words with their icons. */
    facts(item) {
      const list = [];
      const form = serviceForm(item);
      const outputs = item.product?.outputs ?? {};
      const entry = this.schedule[item.id];
      const length = entry?.from && entry.state !== "ask" ? serviceLength(entry) : null;
      if (length) {
        const key = serviceLengthKeys[length.unit];
        list.push({ icon: length.unit === "nights" ? "moon" : "clock", text: this.$t(key, { count: this.$n(length.count) }, length.count) });
      } else if (entry && entry.state !== "ask") list.push({ icon: "clock", text: this.format.moment(entry.from) });
      if (item.service_reservation?.room_title) list.push({ icon: outputs.type === "RENTAL" ? "key" : "bed", text: item.service_reservation.room_title });
      const tasks = serviceWork(item, this.basket.bills).tasks.length;
      if (tasks) list.push({ icon: "checklist", text: this.$t("order_service.tasks", { count: this.$n(tasks) }, tasks) });
      const deposit = outputs.type === "RENTAL" ? rentalDepositAmount(item, this.basket.currency) : 0;
      if (deposit) list.push({ icon: "shield", amount: deposit });
      if (form.includes("subscription")) {
        const days = Number(item.service_item?.subscription ?? outputs.subscription ?? 0);
        list.push({ icon: "repeat", text: this.$t("global.service.cart.days", { count: this.$n(days) }, days) });
      }
      if (form.includes("charge")) {
        const units = Number(item.service_item?.charge ?? outputs.charge ?? 0);
        list.push({ icon: "units", text: this.$t("order_service.details.units", { count: this.$n(units) }, units) });
      }
      if (entry?.state === "ask") list.push({ icon: "clock", text: this.$t("order_service.schedule.state.ask"), missing: true });
      return list;
    },
  },
};
</script>

<style lang="scss" scoped>
.service-details {
  &__head,
  &__row {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) minmax(0, 1.1fr) 96px 32px;
    align-items: center;
    gap: 0 10px;
    padding-block: 4px;
    padding-inline: 10px 8px;
  }
  &__head {
    padding-block: 0 4px;
    > :first-child { grid-column: 1 / 3; }
    > :last-child { text-align: end; }
    &--tree { margin-inline-start: 38px; }
  }
  // A long title grows downwards; the image stays where its branch ends.
  &__row { border-radius: 9px; > .service-thumb { align-self: start; width: 28px; height: 28px; margin-block: 2px; border-radius: 7px; } }
  &__group {
    & + & { margin-block-start: 8px; }
    ul { margin: 0; padding: 0; list-style: none; }
  }
  &__item {
    --branch-y: 21px;
    & + &:not(&--open) { border-block-start: 1px solid var(--sd-modern-border); }
    &--open {
      // The frame moves the row, not its branch.
      --branch-x: -17px;
      --branch-gap: 7px;
      margin-block: 6px;
      border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
      border-radius: 12px;
      box-shadow: 0 6px 20px rgba(var(--v-theme-on-surface), 0.05);
      + .service-details__item { border-block-start-color: transparent; }
    }
  }
  &__name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-width: 0; > .service-name { font-size: 13.5px; } }
  &__quantity { color: var(--sd-modern-muted); font-weight: 400; }
  &__facts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 14px;
    > span { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; line-height: 20px; }
    svg { flex: none; color: var(--sd-modern-muted); }
  }
  &__missing { &, svg { color: var(--service-warn) !important; } font-size: 13px; font-weight: 500; }
  &__facts &__missing { font-weight: 400; }
  &__price { font-size: 13.5px; font-weight: 600; line-height: 20px; text-align: end; }
  &__toggle.v-btn { --v-btn-height: 26px; width: 32px; height: 32px; border-radius: 8px; }
  &__subtotal {
    white-space: nowrap;
    strong { margin-inline-start: 8px; color: rgb(var(--v-theme-on-surface)); font-size: 13.5px; font-weight: 600; }
    // The shop's own heading has no menu; its sum stays above the prices.
    &:last-child { margin-inline-end: 42px; }
  }

  &__no-show {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 13px;
    > span { flex: 1 1 230px; }
  }
  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 28px;
    margin-block-start: 8px;
    padding-block-start: 12px;
    border-block-start: 1px solid var(--sd-modern-border);
    dl { display: flex; flex-wrap: wrap; gap: 4px 28px; margin: 0; > div { display: flex; align-items: baseline; gap: 8px; } }
    dt { color: var(--sd-modern-muted); font-size: 12.5px; font-weight: 400; line-height: 18px; }
    dd { margin: 0; font-size: 14.5px; font-weight: 600; line-height: 22px; }
    .service-details__missing { font-size: 14.5px; font-weight: 600; }
  }
  &__paid { color: var(--service-ok); }

  @container service-card (max-width: 640px) {
    &__head { display: none; }
    &__item { --branch-y: 26px; }
    &__row { grid-template-columns: 28px minmax(0, 1fr) auto auto; gap: 0 10px; padding: 4px 0; > .service-thumb { margin-block: 8px; } }
    &__facts { grid-area: 2 / 2 / auto / -1; &:not(:empty) { padding-block-end: 6px; } }
    &__toggle.v-btn { width: 44px; max-width: none; height: 44px; margin-inline: -6px -10px; }
    &__item--open { --branch-x: -16px; border: 0; border-radius: 0; box-shadow: none; }
    // The sum stands above its prices; the short line has no room for the word.
    &__subtotal { > span { display: none; } &:last-child { margin-inline-end: 38px; } }
    // On a phone the totals read as a receipt.
    &__footer {
      dl { display: grid; gap: 4px; width: 100%; > div { justify-content: space-between; } }
      > .v-btn { width: 100%; }
    }
  }
}
</style>
