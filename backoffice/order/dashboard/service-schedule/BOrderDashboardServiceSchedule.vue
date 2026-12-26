<template>
  <b-order-service-card
    id="order-service-schedule"
    v-model:open="open"
    icon="calendar"
    :title="$t('order_service.schedule.title')"
    :count="ticket ? undefined : entries.length"
    :status="step"
    :subtitle="subtitle"
    :done="delivered"
  >
    <template #summary>{{ summary }}</template>
    <template v-if="waiting.length && !ticket" #end>
      <span class="service-status"><span class="service-dot service-dot--warn" aria-hidden="true"></span>{{ $t("order_service.schedule.waiting", { count: $n(waiting.length) }) }}</span>
    </template>

    <!-- ━━━━━━━━━━━━━━━━ One reservation: the card is its ticket ━━━━━━━━━━━━━━━━ -->
    <div v-if="ticket" class="service-ticket">
      <div class="service-ticket__service">
        <img class="service-thumb service-ticket__thumb no-inv" :src="getProductImage(ticket.item.product_id, IMAGE_SIZE_SMALL)" alt="" />
        <div class="service-ticket__name">
          <span class="service-name">{{ ticket.item.product?.title }}</span>
          <span class="service-muted">{{ unit(ticket) }}</span>
        </div>
        <span class="service-status"><span class="service-dot" :class="tone(ticket)" aria-hidden="true"></span>{{ stateLabel(ticket) }}</span>
      </div>
      <dl class="service-ticket__time" :class="{ 'service-ticket__time--period': ticket_parts.period }">
        <template v-for="(part, index) in ticket_parts.parts" :key="part.label">
          <div v-if="index && ticket_parts.period" class="service-ticket__length" aria-hidden="true"><span>{{ lengthLabel(ticket) }}</span></div>
          <div class="service-ticket__part">
            <dt>{{ part.label }}</dt>
            <dd>
              <bdi>{{ part.value }}</bdi>
              <bdi v-if="part.time" class="service-ticket__clock">{{ part.time }}</bdi>
            </dd>
          </div>
        </template>
      </dl>
      <div v-if="localTimes[ticket.item.id].length" class="service-local-times">
        <bdi v-for="line in localTimes[ticket.item.id]" :key="line">{{ line }}</bdi>
      </div>
      <b-order-service-decision
        v-if="waiting.length"
        class="service-ticket__decision"
        :waiting="1"
        :services="basket.items.length"
        :busy="!!approving.length"
        :loading="!!approving.length"
        @approve="approve(waiting)"
        @decline="$emit('decline')"
      />
    </div>

    <!-- ━━━━━━━━━━━━━━━━ Several services on one date line ━━━━━━━━━━━━━━━━ -->
    <div v-else class="service-schedule" :style="{ '--columns': columns.length }">
      <div class="service-schedule__head">
        <span class="service-eyebrow">{{ $t("order_service.service") }}</span>
        <span class="service-eyebrow">{{ $t("order_service.schedule.when") }}</span>
        <span class="service-schedule__days" aria-hidden="true">
          <span v-for="(column, index) in columns" :key="column.from" :class="{ 'service-schedule__today': index === today_column }">
            {{ columnLabel(column, index)[0] }}<strong>{{ columnLabel(column, index)[1] }}</strong>
          </span>
        </span>
        <span class="service-eyebrow">{{ $t("order_service.schedule.status") }}</span>
      </div>
      <div v-for="group in groups" :key="group.key" class="service-schedule__group" :class="'service-schedule__group--' + group.key">
        <ul>
          <li v-for="entry in group.entries" :key="entry.item.id" class="service-schedule__row">
            <div class="service-schedule__who">
              <img class="service-thumb no-inv" :src="getProductImage(entry.item.product_id, IMAGE_SIZE_SMALL)" alt="" />
              <span class="service-schedule__tile" aria-hidden="true">
                <template v-if="entry.from && !entry.weekly.length">{{ format.month(entry.from.day) }}<strong>{{ format.day(entry.from.day) }}</strong></template>
                <b-order-processing-icon v-else name="calendar" :size="20" />
              </span>
              <div class="service-schedule__name">
                <span class="service-name">{{ entry.item.product?.title }}</span>
                <span v-if="unit(entry)" class="service-muted">{{ unit(entry) }}</span>
              </div>
            </div>
            <div class="service-schedule__when">
              <bdi>{{ when(entry)[0] }}</bdi>
              <bdi class="service-muted">{{ when(entry)[1] }}</bdi>
            </div>
            <div class="service-schedule__lane" aria-hidden="true">
              <span v-for="(column, index) in columns" :key="column.from" :class="{ 'service-schedule__today': index === today_column }"></span>
              <b
                v-if="bars[entry.item.id]"
                class="service-schedule__bar"
                :class="'service-schedule__bar--' + entry.state"
                :style="{ insetInlineStart: bars[entry.item.id].start + '%', inlineSize: bars[entry.item.id].size + '%' }"
              >{{ barLabel(entry) }}</b>
            </div>
            <div class="service-schedule__state">
              <span class="service-status"><span class="service-dot" :class="tone(entry)" aria-hidden="true"></span>{{ stateLabel(entry) }}</span>
              <v-btn
                v-if="entry.state === 'ask' && editable && !basket.service_deposit"
                variant="text"
                color="primary"
                class="service-link"
                :aria-label="$t('order_service.schedule.set_time_for', { service: entry.item.product?.title })"
                @click="$emit('set-time', entry.item)"
              >{{ $t("order_service.schedule.set_time") }}</v-btn>
              <v-btn
                v-if="group.key === 'waiting' && waiting.length > 1"
                variant="text"
                color="primary"
                class="service-link"
                :loading="approving.length === 1 && approving[0] === entry.item.id"
                :disabled="!!approving.length"
                :aria-label="$t('order_service.schedule.approve_named', { service: entry.item.product?.title })"
                @click="approve([entry])"
              >{{ $t("order_service.schedule.approve") }}</v-btn>
            </div>
            <div v-if="localTimes[entry.item.id].length" class="service-local-times">
              <bdi v-for="line in localTimes[entry.item.id]" :key="line">{{ line }}</bdi>
            </div>
          </li>
        </ul>
        <b-order-service-decision
          v-if="group.key === 'waiting'"
          class="service-schedule__decision"
          :waiting="waiting.length"
          :services="basket.items.length"
          :busy="!!approving.length"
          :loading="approving.length > 1 || (waiting.length === 1 && approving.length === 1)"
          @approve="approve(waiting)"
          @decline="$emit('decline')"
        />
      </div>
    </div>
  </b-order-service-card>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { Basket } from "@selldone/core-js";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BOrderServiceCard from "../service/BOrderServiceCard.vue";
import BOrderServiceDecision from "./BOrderServiceDecision.vue";
import { dateBar, dateColumns, factLine, localMoment, serviceFormat, serviceLength, serviceLengthKeys, serviceLocalTimes, serviceSchedule } from "../service/service-order";

const TONES = { pending: "warn", ask: "warn", confirmed: "ok" };

export default {
  name: "BOrderDashboardServiceSchedule",
  components: { BOrderProcessingIcon, BOrderServiceCard, BOrderServiceDecision },
  emits: ["fetch-order", "decline", "set-time"],
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    /** Vendors confirm their times with the booking. Only shop staff edit the schedule here. */
    vendor: { type: Boolean, default: false },
  },
  data: () => ({
    open: false,
    now: Date.now(),
    /** Items whose approval is being sent, the current one first. */
    approving: [],
  }),
  computed: {
    format() {
      return serviceFormat(this.getCurrentLanguage().full_locale, this.now);
    },
    entries() {
      return serviceSchedule(this.basket, this.now);
    },
    /** A single reservation needs no list or date line. */
    ticket() {
      return this.entries.length === 1 && this.entries[0].from && this.entries[0].state !== "ask" ? this.entries[0] : null;
    },
    editable() {
      if (this.basket.service_deposit && (!this.basket.service_deposit.paid || this.basket.withdraw)) return false;
      return !this.vendor && !this.delivered && !this.basket.reject && this.writeShopAccess("ORDERS") &&
        [Basket.Status.Reserved.code, Basket.Status.COD.code, Basket.Status.Payed.code].includes(this.basket.status);
    },
    delivered() {
      return this.basket.delivery_state === Basket.ServiceOrderStates.ToCustomer.code;
    },
    waiting() {
      return this.editable ? this.entries.filter((entry) => entry.state === "pending") : [];
    },
    groups() {
      const rest = this.entries.filter((entry) => !this.waiting.includes(entry));
      return [{ key: "waiting", entries: this.waiting }, { key: "rest", entries: rest }].filter((group) => group.entries.length);
    },
    step() {
      if (this.waiting.length) return "active";
      return !this.vendor && this.entries.every((entry) => entry.state === "confirmed") ? "complete" : null;
    },

    // ━━━━━━━━━ Time zones: products of one order can each have their own ━━━━━━━━━
    zones() {
      return [...new Set(this.entries.map((entry) => entry.zone))];
    },
    localTimes() {
      const locale = this.getCurrentLanguage().full_locale;
      return Object.fromEntries(this.entries.map(({ item }) => [
        item.id,
        serviceLocalTimes(item, locale).map(({ label, zone, time }) =>
          factLine([this.$t("order_service.schedule." + label), zone, time])),
      ]));
    },
    subtitle() {
      const states = (state) => this.entries.every((entry) => entry.state === state);
      const text = this.vendor ? "sub_vendor" : states("released") ? "sub_released" : states("held") ? "sub_held"
        : this.ticket ? "sub_one" : states("confirmed") ? "sub_confirmed" : "sub";
      return this.$t("order_service.schedule." + text, { zone: this.zones.length > 1 ? this.$t("order_service.schedule.zones") : this.zones[0] });
    },
    summary() {
      const days = this.entries.filter((entry) => entry.from && entry.state !== "ask").flatMap((entry) => [entry.from.day, entry.to?.day ?? entry.from.day]);
      return days.length ? this.format.span(Math.min(...days), Math.max(...days)) : "";
    },

    // ━━━━━━━━━ Date line ━━━━━━━━━
    today() {
      return localMoment(new Date(this.now), this.zones[0]).day;
    },
    columns() {
      return dateColumns(this.entries, this.today);
    },
    today_column() {
      return this.columns.findIndex((column) => !column.gap && this.today >= column.from && this.today <= column.to);
    },
    bars() {
      return Object.fromEntries(this.entries.map((entry) => [entry.item.id, dateBar(entry, this.columns)]));
    },

    ticket_parts() {
      const { from, to, item } = this.ticket;
      const label = (key) => this.$t("order_service.schedule." + key);
      if (to && to.day !== from.day) {
        const [start, end] = item.product?.outputs?.type === "RENTAL" ? ["pickup", "return"] : ["checkin", "checkout"];
        return { period: true, parts: [
          { label: label(start), value: this.format.date(from), time: this.format.time(from) },
          { label: label(end), value: this.format.date(to), time: this.format.time(to) },
        ] };
      }
      return { period: false, parts: [
        { label: label("date"), value: this.format.date(from) },
        { label: label("time"), value: to ? this.format.hours(from, to) : this.format.time(from) },
        { label: label("length"), value: this.lengthLabel(this.ticket) },
      ].filter((part) => part.value) };
    },
  },
  methods: {
    unit({ item }) {
      const reservation = item.service_reservation;
      const quantity = reservation?.quantity ?? item.count;
      const vendor = this.basket.vendor_orders?.find((vendor_order) => vendor_order.vendor_id === item.vendor_id)?.vendor?.name;
      return factLine([[reservation?.room_title, quantity > 1 ? `× ${this.$n(quantity)}` : ""].filter(Boolean).join(" "), vendor]);
    },
    when(entry) {
      const zone = this.zones.length > 1 ? ` · ${entry.zone}` : "";
      const { from, to } = entry;
      const range = (a, b) => this.$t("order_service.schedule.range", { from: a, to: b });
      if (!from) return [this.$t("order_service.schedule.not_asked"), ""];
      if (entry.weekly.length) {
        // The customer named weekdays, not a date.
        const days = this.format.weekdays(entry.weekly.map((row) => row.weekday));
        const hours = [...new Set(entry.weekly.flatMap((row) => row.hours))].sort((a, b) => a - b);
        const shown = hours.slice(0, 3).map((hour) => this.format.time({ day: from.day, hour })).join(" · ");
        return [this.$t("order_service.schedule.asked_for", { date: days }), this.$t("order_service.schedule.around", { time: shown }) + (hours.length > 3 ? ` +${this.$n(hours.length - 3)}` : "") + zone];
      }
      const several_days = to && to.day !== from.day;
      const date = several_days ? range(this.format.date(from), this.format.date(to)) : this.format.date(from);
      const time = !to ? this.format.time(from)
        : several_days ? (this.format.time(from) && this.format.time(to) ? range(this.format.time(from), this.format.time(to)) : "")
        : this.format.hours(from, to);
      if (entry.state !== "ask") return [date, time && time + zone];
      return [this.$t("order_service.schedule.asked_for", { date }), time && this.$t("order_service.schedule.around", { time }) + zone];
    },
    lengthLabel(entry, short = false) {
      const length = serviceLength(entry);
      if (!length) return "";
      const count = this.$n(length.count);
      if (length.unit === "hours" && short) return this.$t("order_service.schedule.hours_short", { count });
      if (length.unit === "minutes" && short) return this.$t("order_service.schedule.minutes_short", { count });
      return this.$t(serviceLengthKeys[length.unit], { count }, length.count);
    },
    /** A bar over one day has room for a few characters only. */
    barLabel(entry) {
      return this.lengthLabel(entry, true) || this.format.time(entry.from).replace(":00", "");
    },
    columnLabel(column, index) {
      if (column.gap) return ["", "···"];
      if (index === this.today_column && column.from === column.to) return [this.$t("global.commons.today"), this.format.day(this.today)];
      // Name the month where the line jumps to it or enters it.
      if (column.from !== column.to) return [this.format.month(column.from), this.format.day(column.from)];
      const before = this.columns[index - 1];
      const jumped = before && (before.gap || this.format.month(before.to) !== this.format.month(column.from));
      return [this.format.weekday(column.from), (jumped ? this.format.month(column.from) + " " : "") + this.format.day(column.from)];
    },
    tone({ state }) {
      return TONES[state] ? "service-dot--" + TONES[state] : "";
    },
    stateLabel({ state }) {
      return this.$t("order_service.schedule.state." + (state === "pending" && this.vendor ? "shop_approves" : state));
    },
    /** One request per reservation, in order; a failure keeps the rest waiting. */
    async approve(entries) {
      if (this.approving.length || !this.waiting.length) return;
      const basket = this.basket;
      let approved = false;
      this.approving = entries.map((entry) => entry.item.id);
      try {
        for (const { item } of entries) {
          const { data } = await axios.put(window.API.PUT_CONFIRM_SERVICE_RESERVATION(this.shop.id, basket.id, item.id));
          if (this.basket !== basket) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            break;
          }
          item.service_reservation.status = data.status;
          approved = true;
        }
      } catch (error) {
        if (this.basket === basket) NotificationService.showLaravelError(error);
      } finally {
        this.approving = [];
        if (approved && this.basket === basket) this.$emit("fetch-order");
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.service-local-times {
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  gap: 4px 20px;
  padding-block: 6px;
  color: var(--sd-modern-muted);
  font-size: 12.5px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.service-ticket > .service-local-times { padding: 10px 16px; }

// ━━━━━━━━━━━━━━━━ Date line ━━━━━━━━━━━━━━━━
.service-schedule {
  &__head,
  &__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 190px calc(var(--columns) * 41px) 118px;
    align-items: center;
    gap: 0 16px;
  }
  &__head { padding: 0 12px 6px; align-items: end; }
  &__row { padding: 7px 12px; }
  &__days {
    display: flex;
    > span {
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      align-items: center;
      min-width: 0;
      color: var(--sd-modern-muted);
      font-size: 10px;
      line-height: 14px;
      white-space: nowrap;
      min-height: 32px;
      justify-content: flex-end;
    }
    strong { color: rgb(var(--v-theme-on-surface)); font-size: 13px; font-weight: 600; line-height: 18px; }
    > .service-schedule__today { &, strong { color: rgb(var(--v-theme-primary)); font-weight: 600; } }
  }

  &__group {
    ul { margin: 0; padding: 0; list-style: none; }
    li + li { border-block-start: 1px solid var(--sd-modern-border); }
  }
  &__group--waiting {
    margin: 0 -1px 6px;
    border: 1px solid var(--service-warn-line);
    border-radius: 12px;
    background: var(--service-warn-tint);
    li + li { border-block-start: 0; }
  }
  &__decision { margin: 4px 12px 0; padding: 12px 0; border-block-start: 1px solid var(--service-warn-line); }

  &__who { display: flex; align-items: center; gap: 12px; min-width: 0; }
  &__name { display: grid; min-width: 0; }
  &__tile {
    display: none;
    flex: none;
    place-items: center;
    width: 48px;
    padding: 5px 0 6px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
    color: var(--sd-modern-muted);
    font-size: 10.5px;
    line-height: 14px;
    text-align: center;
    strong { display: block; color: rgb(var(--v-theme-on-surface)); font-size: 18px; font-weight: 600; line-height: 22px; }
  }
  &__when {
    display: grid;
    min-width: 0;
    overflow-wrap: anywhere;
    > :first-child { font-size: 13px; font-weight: 500; line-height: 19px; }
  }
  &__lane {
    position: relative;
    display: flex;
    align-self: stretch;
    min-height: 48px;
    > span { flex: 1 1 0; }
    > span + span { border-inline-start: 1px solid var(--sd-modern-border); }
    > .service-schedule__today { background: rgba(var(--v-theme-primary), 0.05); }
  }
  &__bar {
    position: absolute;
    inset-block-start: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: 28px;
    overflow: hidden;
    transform: translateY(-50%);
    border: 1px solid color-mix(in srgb, rgb(var(--v-theme-primary)) 30%, rgb(var(--v-theme-surface)));
    border-radius: 8px;
    background: color-mix(in srgb, rgb(var(--v-theme-primary)) 11%, rgb(var(--v-theme-surface)));
    color: color-mix(in srgb, rgb(var(--v-theme-primary)) 72%, rgb(var(--v-theme-on-surface)));
    font-size: 11.5px;
    font-weight: 600;
    line-height: 16px;
    white-space: nowrap;

    &--pending {
      border: 1.5px solid color-mix(in srgb, rgb(var(--v-theme-warning)) 78%, rgb(var(--v-theme-on-surface)));
      background: repeating-linear-gradient(-45deg, color-mix(in srgb, rgb(var(--v-theme-warning)) 34%, rgb(var(--v-theme-surface))) 0 5px, var(--service-warn-tint) 5px 10px);
      color: var(--service-warn);
    }
    &--ask { border: 1.5px dashed color-mix(in srgb, rgb(var(--v-theme-warning)) 78%, rgb(var(--v-theme-on-surface))); background: rgb(var(--v-theme-surface)); color: var(--service-warn); }
    &--held { border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.42); background: rgb(var(--v-theme-surface)); color: rgba(var(--v-theme-on-surface), 0.72); }
    &--released { border-color: rgba(var(--v-theme-on-surface), 0.14); background: rgba(var(--v-theme-on-surface), 0.05); color: var(--sd-modern-muted); text-decoration: line-through; }
  }
  &__state { display: grid; justify-items: start; }

  // Without room for the date line the dates stay in words.
  @container service-card (max-width: 900px) {
    &__head, &__row { grid-template-columns: minmax(0, 1fr) 190px 130px; }
    &__days, &__lane { display: none; }
  }
  @container service-card (max-width: 640px) {
    &__head, &__who > .service-thumb { display: none; }
    &__row { grid-template-columns: 48px minmax(0, 1fr); gap: 0 12px; padding: 12px 0; align-items: start; }
    &__who, &__name { display: contents; }
    &__tile { display: grid; grid-area: 1 / 1 / span 4; }
    &__name > * { grid-column: 2; }
    &__name > .service-name { grid-row: 1; }
    &__name > .service-muted { grid-row: 3; }
    &__when { grid-area: 2 / 2; }
    &__when > .service-muted { color: inherit; font-size: 13px; line-height: 19px; }
    &__state { grid-area: 4 / 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 28px; }
    &__group--waiting { margin: 0; .service-schedule__row { padding-inline: 12px; } }
  }
}

// ━━━━━━━━━━━━━━━━ Ticket of a single reservation ━━━━━━━━━━━━━━━━
.service-ticket {
  overflow: hidden;
  border: 1px solid var(--sd-modern-border);
  border-radius: 14px;

  &__service { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; padding: 14px 16px; }
  &__thumb.service-thumb { width: 52px; height: 52px; border-radius: 11px; }
  &__name { display: grid; flex: 1; min-width: 150px; .service-name { font-size: 15px; line-height: 22px; } .service-muted { font-size: 13px; line-height: 19px; } }
  &__time {
    display: flex;
    align-items: stretch;
    gap: 20px;
    margin: 0;
    padding: 18px 24px 20px;
    border-block-start: 1px solid var(--sd-modern-border);
    background: var(--sd-modern-inset);
  }
  &__part {
    min-width: 150px;
    dt { color: var(--sd-modern-muted); font-size: 12.5px; line-height: 18px; }
    dd { display: grid; margin: 0; font-size: 22px; font-weight: 600; line-height: 30px; }
    & + & { padding-inline-start: 20px; border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.12); }
  }
  &__clock { font-size: 14px; font-weight: 400; line-height: 20px; }
  &__time--period {
    align-items: center;
    .service-ticket__part + .service-ticket__part { padding: 0; border: 0; }
    .service-ticket__part:last-child { text-align: end; }
  }
  // Check-in to check-out, with the length on the line.
  &__length {
    position: relative;
    display: flex;
    flex: 1 1 60px;
    align-items: center;
    justify-content: center;
    min-width: 60px;
    &::before { content: ""; position: absolute; inset-inline: 0; inset-block-start: calc(50% - 1px); height: 2px; background: rgb(var(--v-theme-on-surface)); }
    span { position: relative; padding: 6px 13px; border: 1.5px solid rgb(var(--v-theme-on-surface)); border-radius: 20px; background: rgb(var(--v-theme-surface)); font-size: 13px; font-weight: 600; line-height: 18px; white-space: nowrap; }
  }
  &__decision { padding: 14px 16px; border-block-start: 1px solid var(--service-warn-line); background: var(--service-warn-tint); }

  @container service-card (max-width: 640px) {
    &__time { gap: 8px; padding: 14px; }
    &__part { flex: 1 1 0; min-width: 0; dd { font-size: 18px; line-height: 24px; } & + & { padding-inline-start: 10px; } }
    &__length { flex: 0 1 auto; min-width: 0; span { padding: 4px 8px; font-size: 12px; } }
  }
}
</style>
