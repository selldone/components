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

<!-- Vendor panel order page: stage tracker, the one next step, and the order at a glance. -->
<template>
  <section class="sd-modern-widget b-order-vendor-progress text-start" :class="{ 'b-order-vendor-progress--stopped': progress.stopped }" :aria-label="$t('vendor_fulfillment.progress.title')">
    <!-- ━━━━━━━━━━━━━━━━━━━━━━ 🚚 Stages ━━━━━━━━━━━━━━━━━━━━━━ -->
    <ol class="b-order-vendor-progress__stages">
      <li v-for="stage in progress.stages" :key="stage.key" :aria-current="stage.state === 'now' ? 'step' : undefined" class="b-order-vendor-progress__stage" :class="['b-order-vendor-progress__stage--' + stage.state, stage.after ? 'b-order-vendor-progress__stage--to-' + stage.after : null]">
        <span class="b-order-vendor-progress__rail">
          <span class="b-order-vendor-progress__mark"><b-order-processing-icon :name="stageIcon(stage)" :size="14" :class="{ 'b-order-vendor-progress__turn': stageIcon(stage) === 'play' }" /></span>
        </span>
        <span class="b-order-vendor-progress__stage-text">
          <span class="b-order-vendor-progress__stage-label">{{ $t('vendor_fulfillment.progress.stage_' + stage.key) }}</span>
          <time v-if="stage.at" :datetime="stage.at" :title="getLocalTimeString(stage.at)" class="b-order-vendor-progress__stage-caption">{{ getLocalTimeString(stage.at, true) }}</time>
          <span v-else-if="stage.state !== 'done'" class="b-order-vendor-progress__stage-caption">{{ $t(stage.state === 'now' && progress.stopped ? 'vendor_fulfillment.progress.stopped_here' : stage.state === 'now' && progress.next.key === 'service_approval' ? 'vendor_fulfillment.progress.waits_shop' : 'vendor_fulfillment.progress.todo_' + stage.todo) }}</span>
        </span>
      </li>
    </ol>

    <!-- ━━━━━━━━━━━━━━━━━━━━━━ ▶ Next step ━━━━━━━━━━━━━━━━━━━━━━ -->
    <div class="b-order-vendor-progress__next">
      <span class="b-order-vendor-progress__next-icon" :class="{ 'b-order-vendor-progress__next-icon--done': progress.done, 'b-order-vendor-progress__next-icon--stopped': progress.stopped }" aria-hidden="true"><b-order-processing-icon :name="nextIcon" :size="20" :class="{ 'b-order-vendor-progress__turn': nextIcon === 'play' }" /></span>
      <div class="b-order-vendor-progress__next-body">
        <span class="b-order-vendor-progress__eyebrow">{{ $t('vendor_fulfillment.progress.eyebrow_' + (progress.stopped ? 'stopped' : progress.done ? 'done' : progress.waiting || ['sent', 'service_approval', 'virtual_missing'].includes(progress.next.key) ? 'now' : 'next')) }}</span>
        <strong>{{ nextTitle }}</strong>
        <span v-if="progress.rejected" class="b-order-vendor-progress__next-text">
          {{ $t('vendor_fulfillment.progress.next_rejected_body', { reason: rejectReason }) }}
          <span v-if="timeLeft" class="b-order-vendor-progress__countdown">{{ $t('vendor_fulfillment.progress.rejected_time_left') }} <bdi dir="ltr">{{ timeLeft }}</bdi></span>
        </span>
        <span v-else class="b-order-vendor-progress__next-text">{{ nextBody }}</span>
      </div>
      <v-btn v-if="progress.rejected" class="sd-modern-button b-order-vendor-progress__keep" variant="outlined" :loading="busy" :disabled="readonly || busy" @click="$emit('keep')">
        <b-vendor-order-icon name="rotate-ccw" :size="16" class="me-2" />
        {{ $t('vendor_fulfillment.progress.keep_order') }}
      </v-btn>
      <v-btn v-else-if="progress.next.target" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-vendor-progress__go" color="primary" variant="text" @click="go(progress.next.target)">
        {{ $t('vendor_fulfillment.progress.go_' + progress.next.target) }}
        <b-order-processing-icon name="chevron" :size="15" class="ms-1" />
      </v-btn>
    </div>

    <!-- ━━━━━━━━━━━━━━━━━━━━━━ 🧾 Order at a glance ━━━━━━━━━━━━━━━━━━━━━━ -->
    <dl class="b-order-vendor-progress__facts">
      <div>
        <dt class="b-order-vendor-progress__eyebrow">{{ $t(basket.status === 'COD' ? 'vendor_fulfillment.progress.fact_earn_cod' : 'vendor_fulfillment.progress.fact_earn') }}</dt>
        <dd><u-price :amount="earn" :currency="basket.currency" /></dd>
        <dd v-if="shipping" class="b-order-vendor-progress__fact-sub">{{ $t('vendor_fulfillment.progress.earn_items') }} <u-price :amount="basket.price" :currency="basket.currency" /> + {{ $t('vendor_fulfillment.progress.earn_shipping') }} <u-price :amount="shipping" :currency="basket.currency" /></dd>
      </div>
      <div>
        <dt class="b-order-vendor-progress__eyebrow">{{ $t('vendor_fulfillment.items') }}</dt>
        <dd>{{ service ? $t('order_service.services', { count: formatNumber(items.length) }, items.length) : $t('vendor_fulfillment.progress.products_count', items.length) }} · {{ $t('vendor_fulfillment.progress.units_count', { n: formatNumber(units) }, Math.ceil(units)) }}</dd>
        <dd class="b-order-vendor-progress__fact-sub">{{ itemsNote }}</dd>
      </div>
      <div v-if="shipped">
        <dt class="b-order-vendor-progress__eyebrow">{{ $t('global.commons.package') }}</dt>
        <dd><bdi dir="ltr">{{ packed ? packageSummary : $t('vendor_fulfillment.progress.package_items_weight', { weight: itemsWeight }) }}</bdi></dd>
        <dd class="b-order-vendor-progress__fact-sub">{{ [packed ? null : $t('vendor_fulfillment.progress.package_not_packed'), shippingMethod].filter(Boolean).join(' · ') }}</dd>
      </div>
      <div v-else-if="schedule.length">
        <dt class="b-order-vendor-progress__eyebrow">{{ $t('vendor_fulfillment.progress.fact_schedule') }}</dt>
        <dd><bdi>{{ scheduleDates || $t('order_service.schedule.state.ask') }}</bdi></dd>
        <dd v-if="scheduleDates" class="b-order-vendor-progress__fact-sub">{{ scheduleNote }}</dd>
      </div>
      <div v-else-if="digital">
        <dt class="b-order-vendor-progress__eyebrow">{{ digital.title }}</dt>
        <dd>{{ digital.value }}</dd>
        <dd v-if="digital.note" class="b-order-vendor-progress__fact-sub">{{ digital.note }}</dd>
      </div>
      <div v-if="shipToName || shipToRegion">
        <dt class="b-order-vendor-progress__eyebrow">{{ $t(service ? 'process_center.modern.service_location_title' : 'vendor_fulfillment.progress.fact_ship_to') }}</dt>
        <dd>{{ shipToName }}</dd>
        <dd class="b-order-vendor-progress__fact-sub">{{ shipToRegion }}</dd>
      </div>
    </dl>
  </section>
</template>

<script lang="ts">
import { BasketHelper } from "@selldone/core-js/helper/shop/BasketHelper";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { Order } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import UPrice from "@selldone/components-vue/ui/price/UPrice.vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BVendorOrderIcon from "../../../process-center/list/icon/BVendorOrderIcon.vue";
import { codeCount } from "../../cart/item/basket-item.ts";
import { localMoment, serviceFormat, serviceSchedule } from "../../dashboard/service/service-order.ts";
import { vendorOrderProgress } from "./VendorOrderProgress.ts";

/** Cards of a service order that bring their own id; the page names the others `vendor-order-…`. */
const SERVICE_CARDS = { schedule: "order-service-schedule", progress: "order-service-progress" };

export default {
  name: "BOrderVendorProgress",
  mixins: [DateMixin],
  components: { BOrderProcessingIcon, BVendorOrderIcon, UPrice },
  emits: ["keep"],
  props: {
    shop: { required: true, type: Object },
    vendor: { type: Object, default: null },
    /** The vendor order. */
    basket: { required: true, type: Object },
    /** When a pending cancellation takes effect. */
    rejectEnd: { type: Date, default: null },
    readonly: { type: Boolean, default: false },
    busy: { type: Boolean, default: false },
  },
  data: () => ({ now: Date.now(), timer: null }),
  watch: {
    // The clock only ticks while a cancellation is pending.
    rejectEnd: {
      immediate: true,
      handler(end) {
        clearInterval(this.timer);
        this.timer = end ? setInterval(() => (this.now = Date.now()), 1000) : null;
      },
    },
  },
  beforeUnmount() {
    clearInterval(this.timer);
  },
  computed: {
    /** Time until the pending cancellation takes effect, as hours:minutes:seconds of one sentence. */
    timeLeft() {
      const seconds = this.rejectEnd ? Math.floor((this.rejectEnd.getTime() - this.now) / 1000) : 0;
      if (seconds <= 0) return null;
      return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, "0")).join(":");
    },
    progress() {
      return vendorOrderProgress(this.basket, this.pending.length || this.codes.missing);
    },
    service() {
      return this.basket.type === "SERVICE";
    },
    /** Services, codes and files have no package and no address to send it to. */
    shipped() {
      return !["SERVICE", "VIRTUAL", "FILE"].includes(this.basket.type);
    },
    /** Collective marketplaces receive vendor packages at their own warehouse. */
    collective() {
      return this.shipped && this.shop.marketplace?.mode !== "Direct";
    },
    nextIcon() {
      if (this.progress.stopped) return "ban";
      if (this.progress.waiting || this.progress.next.key === "service_approval") return "pending";
      if (this.progress.next.key === "virtual_missing") return "alert";
      return this.progress.done ? "check" : this.progress.stages[this.progress.reached].icon;
    },
    nextCopy() {
      const key = this.progress.next.key;
      return this.collective && ["ready", "sent"].includes(key) ? key + "_collective" : key;
    },
    /** Copy about codes has a form for none, one and many of them. */
    nextTitle() {
      const { total, missing } = this.codes;
      return this.$t("vendor_fulfillment.progress.next_" + this.nextCopy + "_title", { n: this.formatNumber(missing) }, this.nextCopy === "virtual_missing" ? missing : total);
    },
    nextBody() {
      const p = "vendor_fulfillment.progress.";
      const [n, total] = [this.pending.length, this.schedule.length];
      if (this.nextCopy === "service_approval" && total > 1)
        return this.$t(p + "next_service_approval_many_body", { shop: this.shop.title, n: this.formatNumber(n), total: this.formatNumber(total) }, n);
      const { ready, total: due, missing } = this.codes;
      const copy = this.nextCopy === "virtual_confirmed" && missing ? "virtual_confirmed_missing" : this.nextCopy;
      const body = this.$t(p + "next_" + copy + "_body", { shop: this.shop.title, ready: this.formatNumber(ready), total: this.formatNumber(due), n: this.formatNumber(missing) }, missing || due);
      const at = this.nextCopy === "service_delivered" && this.basket.delivery_at;
      if (!at) return body;
      return this.$t("order_service.progress.sub_finished", { date: this.format.moment(localMoment(new Date(at), Intl.DateTimeFormat().resolvedOptions().timeZone)) }) + " " + body;
    },
    rejectReason() {
      const reason = Order.RejectReasons[this.basket.reject];
      // The copy places the reason inside a sentence, so a title's own full stop is dropped.
      return this.$t(reason ? reason.title : "global.basket_delivery_state.reject_reason_not_found").replace(/[.。]+$/, "");
    },

    // ―――――――――――――――― 💳 You earn ――――――――――――――――
    shipping() {
      return this.basket.delivery_price > 0 ? this.basket.delivery_price : 0;
    },
    earn() {
      return this.basket.price + this.shipping;
    },

    // ―――――――――――――――― 🧾 Items ――――――――――――――――
    items() {
      return this.basket.items || [];
    },
    units() {
      return this.items.reduce((sum, item) => sum + Number(item.count || 0) + Number(item.count_adjustment || 0), 0);
    },
    itemsNote() {
      const p = "vendor_fulfillment.progress.";
      if (this.progress.stopped) return this.$t(p + "items_stopped");
      if (!this.progress.confirmed) return this.$t(p + "items_waiting");
      const unavailable = this.items.filter((item) => !item.check).length;
      if (unavailable) return this.$t(p + "items_unavailable", unavailable);
      const adjusted = this.items.filter((item) => item.count_adjustment).length;
      return adjusted ? this.$t(p + "items_adjusted", adjusted) : this.$t(p + "items_all");
    },

    // ―――――――――――――――― 🔑 What the customer receives (virtual, file) ――――――――――――――――
    codes() {
      return codeCount(this.items, this.basket);
    },
    digital() {
      const { type, payment_at } = this.basket;
      const { waiting, canceled } = this.progress;
      if (canceled || !["VIRTUAL", "FILE"].includes(type)) return null;
      const t = (key, values = {}, count = 1) => this.$t("vendor_fulfillment.progress." + key, values, count);
      if (type === "FILE") {
        const title = t("fact_downloads");
        if (waiting) return { title, value: t("downloads_closed"), note: t("downloads_after_payment") };
        return { title, value: t("downloads_open"), note: payment_at && t("downloads_since", { date: this.getLocalTimeString(payment_at, true) }) };
      }
      const title = this.$t("process_center.modern.basket_codes");
      const { ready, total, missing } = this.codes;
      if (waiting) return this.items.some((item) => item.product?.outputs?.length) ? { title, value: t("codes_not_reserved"), note: t("codes_after_payment") } : null;
      if (!total) return null;
      return {
        title,
        value: t("codes_ready", { ready: this.formatNumber(ready), total: this.formatNumber(total) }),
        note: missing ? t("codes_missing", { n: this.formatNumber(missing) }, missing) : t("codes_shown"),
      };
    },

    // ―――――――――――――――― 📅 Schedule (service) ――――――――――――――――
    format() {
      return serviceFormat(this.getCurrentLanguage().full_locale);
    },
    schedule() {
      return this.service ? serviceSchedule(this.basket) : [];
    },
    /** Reservations the shop has not approved yet. */
    pending() {
      return this.schedule.filter((entry) => entry.state === "pending");
    },
    /** First to last reserved date; a time the customer only asked for is not reserved. */
    scheduleDates() {
      const days = this.schedule.filter((entry) => entry.from && entry.state !== "ask").flatMap((entry) => [entry.from.day, entry.to?.day ?? entry.from.day]);
      return days.length ? this.format.span(Math.min(...days), Math.max(...days)) : null;
    },
    /** The state that needs attention first speaks for all dates. */
    scheduleNote() {
      const total = this.schedule.length;
      const count = (state) => this.schedule.filter((entry) => entry.state === state).length;
      const state = ["pending", "released", "held", "ask", "confirmed"].find(count);
      if (total === 1 || state === "held") return this.$t("order_service.schedule.state." + (state === "pending" ? "shop_approves" : state));
      return this.$t("vendor_fulfillment.progress.schedule_" + state, { n: this.formatNumber(count(state)), total: this.formatNumber(total) }, count(state));
    },

    // ―――――――――――――――― 📦 Package ――――――――――――――――
    massUnit() {
      return ShopOptionsHelper.GetMassUnit(this.shop);
    },
    packed() {
      return this.progress.reached >= 3 && !!this.basket.delivery_info?.weight;
    },
    packageSummary() {
      const info = this.basket.delivery_info;
      const size = ["width", "length", "height"].map((side) => info?.volume?.[side]);
      return [
        `${info.weight} ${this.massUnit}`,
        size.every(Boolean) ? `${size.join(" × ")} ${ShopOptionsHelper.GetSizeUnit(this.shop)}` : null,
      ].filter(Boolean).join(" · ");
    },
    itemsWeight() {
      return `${this.formatNumber(BasketHelper.GetTotalBasketItemsWeight(this.basket))} ${this.massUnit}`;
    },
    shippingMethod() {
      const type = this.basket.delivery_info?.type;
      const own = this.vendor?.transportations?.find((item) => item.type === type);
      return own?.title || (ShopTransportations[type] ? this.$t(ShopTransportations[type].name) : null);
    },

    // ―――――――――――――――― 🚚 Ship to, or where the service takes place ――――――――――――――――
    shipToName() {
      const receiver = this.basket.receiver_info;
      // A shop can sell services without asking for an address, and codes and files are sent nowhere.
      if (!this.shipped && !(this.service && receiver)) return null;
      if (this.collective) return receiver ? this.$t("vendor_fulfillment.progress.ship_to_warehouse", { shop: this.shop.title }) : null;
      return receiver?.name || this.basket.buyer?.name || null;
    },
    shipToRegion() {
      const receiver = ((this.shipped || this.service) && this.basket.receiver_info) || {};
      return [receiver.city, receiver.state, receiver.country && this.getCountryName(receiver.country)].filter(Boolean).join(", ");
    },
  },
  methods: {
    formatNumber(value) {
      return new Intl.NumberFormat(this.$i18n?.locale, { maximumFractionDigits: 3 }).format(value || 0);
    },
    stageIcon({ state, icon }) {
      return state === "done" ? "check" : state === "now" && this.progress.stopped ? "ban" : icon;
    },
    /** Each card has its id on the page; a card that is not rendered yet is skipped. */
    go(target) {
      document.getElementById(SERVICE_CARDS[target] ?? "vendor-order-" + target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-vendor-progress {
  --progress-ink: rgb(var(--v-theme-on-surface));
  --progress-line: var(--sd-modern-border);

  &.sd-modern-widget { padding: 20px; margin-block-end: 18px; border-radius: 16px; font-family: inherit; font-size: 13px; line-height: 1.5; }
  &__eyebrow { color: var(--sd-modern-muted); font-size: 11px; font-weight: 500; line-height: 16px; letter-spacing: .04em; text-transform: uppercase; }

  // ━━━ Stages: every stage draws the line before and after its mark.
  &__stages { display: flex; margin: 0; padding: 0; list-style: none; }
  &__stage { display: grid; flex: 1 1 0; align-content: start; justify-items: center; gap: 8px; min-width: 0; text-align: center; }
  &__rail { display: flex; align-items: center; width: 100%; }
  &__rail::before, &__rail::after { content: ""; flex: 1 1 0; height: 2px; background: var(--progress-line); }
  &__stage:first-child &__rail::before, &__stage:last-child &__rail::after { background: transparent; }
  &__stage--done &__rail::before, &__stage--to-done &__rail::after { background: var(--progress-ink); }
  &__stage--now &__rail::before, &__stage--to-now &__rail::after { background: rgb(var(--v-theme-primary)); }
  &__mark { display: grid; flex: none; place-items: center; width: 30px; height: 30px; border: 1.5px solid var(--progress-line); border-radius: 50%; color: var(--sd-modern-muted); }
  &__stage--done &__mark { border-color: var(--progress-ink); color: rgb(var(--v-theme-surface)); background: var(--progress-ink); }
  &__stage--now &__mark { border: 2px solid rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-primary)); }
  &__stage-text { display: grid; justify-items: center; min-width: 0; padding-inline: 6px; }
  &__stage-label { color: var(--sd-modern-muted); line-height: 19px; overflow-wrap: anywhere; }
  &__stage--done &__stage-label { color: var(--progress-ink); font-weight: 500; }
  &__stage--now &__stage-label { color: var(--progress-ink); font-weight: 600; }
  &__stage-caption { color: var(--sd-modern-muted); font-size: 12px; line-height: 17px; }
  &__stage--now &__stage-caption { color: rgb(var(--v-theme-primary)); font-weight: 500; }

  // A stopped order keeps what was reached in a quiet tone and marks where it stopped.
  &--stopped &__stage--done &__rail::before, &--stopped &__stage--to-done &__rail::after { background: var(--sd-modern-muted); }
  &--stopped &__stage--done &__mark { border-color: var(--sd-modern-muted); background: var(--sd-modern-muted); }
  &--stopped &__stage--now &__rail::before, &--stopped &__stage--to-now &__rail::after { background: var(--progress-line); }
  &--stopped &__stage--now &__mark { border-color: rgb(var(--v-theme-error)); color: rgb(var(--v-theme-error)); }
  &--stopped &__stage--now &__stage-caption { color: rgb(var(--v-theme-error)); }

  // ━━━ Next step
  &__next { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 16px; margin-block-start: 18px; padding-block: 16px; border-block: 1px solid var(--progress-line); }
  &__next-icon { display: grid; flex: none; place-items: center; width: 40px; height: 40px; border-radius: 12px; color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), .1); }
  &__next-icon--done { color: rgb(var(--v-theme-success)); background: rgba(var(--v-theme-success), .12); }
  &__next-icon--stopped { color: rgb(var(--v-theme-error)); background: var(--sd-modern-inset); }
  &__next-body { display: grid; flex: 1 1 260px; gap: 2px; min-width: 0; }
  &__next-body > strong { font-size: 15px; font-weight: 600; line-height: 22px; }
  &__next-text { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__countdown { color: var(--progress-ink); font-weight: 500; font-variant-numeric: tabular-nums; white-space: nowrap; }
  &__go :deep(.b-order-processing-icon) { flex: none; }
  // "Start" points in the reading direction.
  .v-locale--is-rtl &__turn { transform: scaleX(-1); }

  // ━━━ Facts
  &__facts { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 0; margin: 16px 0 0; }
  &__facts > div { display: grid; align-content: start; gap: 2px; min-width: 0; padding-inline: 20px; border-inline-start: 1px solid var(--progress-line); }
  &__facts > div:first-child { padding-inline-start: 0; border-inline-start: 0; }
  &__facts > div:last-child { padding-inline-end: 0; }
  &__facts dd { margin: 0; font-size: 14px; font-weight: 500; line-height: 21px; overflow-wrap: anywhere; }
  &__facts dd.b-order-vendor-progress__fact-sub { color: var(--sd-modern-muted); font-size: 12px; font-weight: 400; line-height: 18px; }

  @media (max-width: 700px) {
    &.sd-modern-widget { padding: 18px 16px; }
    &__stages { display: grid; gap: 12px; }
    &__stage { display: flex; align-items: center; justify-items: start; gap: 12px; text-align: start; }
    &__rail { width: auto; }
    &__rail::before, &__rail::after { content: none; }
    &__stage-text { justify-items: start; padding-inline: 0; }
    &__keep { flex: 1 1 100%; }
    &__facts { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 14px; }
    &__facts > div { padding-inline: 0; border-inline-start: 0; }
  }
}
</style>
