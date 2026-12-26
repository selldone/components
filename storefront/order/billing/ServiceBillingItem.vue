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
  <article class="s-service-review">
    <component
      :is="hasDetails ? 'button' : 'div'"
      :type="hasDetails ? 'button' : undefined"
      class="s-service-review__summary"
      :aria-expanded="hasDetails ? expand : undefined"
      :aria-controls="hasDetails ? 'service-details-' + item.id : undefined"
      @click="hasDetails && (expand = !expand)"
    >
      <v-img
        :src="getProductImage(product.id, IMAGE_SIZE_SMALL)"
        class="s-service-review__image"
        cover
        alt=""
      />
      <span class="s-service-review__subject">
        <strong>{{ product.title }}</strong>
        <span v-if="product.title_en && product.title_en !== product.title" class="s-order-muted" dir="auto">
          {{ product.title_en }}
        </span>
        <span class="s-service-review__line">
          <span v-if="type" class="s-service-review__tag">{{ $t(type.title) }}</span>
          <bdi v-if="item.vendor?.name" class="s-order-muted">{{ item.vendor.name }}</bdi>
          <span v-if="tasks.length" class="s-service-review__count">
            {{ $t("global.commons.completed") }}
            <bdi dir="ltr">{{ number(done) }} / {{ number(tasks.length) }}</bdi>
          </span>
        </span>
      </span>
      <span class="s-service-review__amount">
        <u-price
          v-if="service_item?.price != null"
          :amount="service_item.price"
          :currency="service_item.currency"
        />
        <!-- A fixed price is known before the seller confirms the order. -->
        <u-price
          v-else-if="product.pricing === 'FIX' && item.price != null"
          :amount="item.price * item.count - (item.offer_amount || 0)"
          :currency="item.currency"
        />
        <span v-else-if="!vendorStep && !basket.reject && basket.status !== 'Canceled'" class="s-order-status s-order-status--amber">
          {{ $t("global.commons.waiting_review") }}
        </span>
      </span>
      <v-icon v-if="hasDetails" class="s-service-review__toggle" size="20" aria-hidden="true">
        {{ expand ? "expand_less" : "expand_more" }}
      </v-icon>
    </component>

    <div v-if="reservation || vendorStep" class="s-service-review__reservation" role="group" :aria-label="$t('order_page.service.title')">
      <span v-if="vendorStep" class="s-order-status" :class="'s-order-status--' + vendorStep.tone" role="status">
        {{ $t("global.commons.vendor") }} · {{ $t(vendorStep.label) }}
      </span>
      <span v-if="statusTone && !vendorStep?.terminal" class="s-order-status" :class="'s-order-status--' + statusTone" role="status">
        <v-icon size="17" aria-hidden="true">{{ statusTone === 'green' ? 'check_circle_outline' : statusTone === 'red' ? 'event_busy' : 'schedule' }}</v-icon>
        {{ $t("global.service.capacity.status_" + reservation.status) }}
      </span>
      <bdi v-if="reservation?.room_title">{{ reservation.room_title }}</bdi>
      <span v-if="reservation?.quantity != null" class="s-order-muted">
        {{ $t("global.service.capacity.reserved_units", { count: number(reservation.quantity) }) }}
      </span>
    </div>

    <v-expand-transition>
      <div v-if="hasDetails" v-show="expand" :id="'service-details-' + item.id">
        <div class="s-service-review__details">
          <!-- Appointment and weekly preferences are requests, never editable calendar controls. -->
          <section v-if="has_reserve">
            <h4><v-icon size="18" aria-hidden="true">event_available</v-icon>{{ $t("global.service.appointment.title") }}</h4>
            <dl class="s-service-review__facts">
              <div v-if="appointmentTime">
                <dt>{{ $t(customerAppointment ? "order_page.service.provider_time" : "global.service.cart.appointment_time") }}</dt>
                <dd><bdi>{{ appointmentTime }}</bdi><bdi v-if="customerAppointment"> · {{ zone }}</bdi></dd>
              </div>
              <div v-if="customerAppointment">
                <dt>{{ $t("order_page.service.your_timezone") }}</dt>
                <dd><bdi>{{ customerAppointment }}</bdi> · <bdi dir="ltr">{{ customerTimezone }}</bdi></dd>
              </div>
              <div v-if="requestedAppointmentLabel && requestedAppointmentLabel !== appointmentStart">
                <dt>{{ $t("global.service.availability.request_summary") }}</dt>
                <dd><bdi>{{ requestedAppointmentLabel }}</bdi><bdi v-if="customerAppointment"> · {{ requestedAppointmentTimezone }}</bdi></dd>
              </div>
              <div v-if="appointmentDuration">
                <dt>{{ $t("global.commons.duration") }}</dt>
                <dd>{{ appointmentDuration }}</dd>
              </div>
              <div v-if="!appointmentTime && !requestedAppointmentLabel && !weekly.length">
                <dt>{{ $t("global.service.cart.appointment_time") }}</dt>
                <dd>{{ $t("global.commons.not_selected") }}</dd>
              </div>
            </dl>
            <template v-if="weekly.length">
              <h4>{{ $t("global.service.cart.weekly_times") }}</h4>
              <dl class="s-service-review__facts">
                <div v-for="row in weekly" :key="row.day">
                  <dt>{{ row.day }}</dt><dd><bdi dir="ltr">{{ row.times }}</bdi></dd>
                </div>
              </dl>
            </template>
            <p v-if="!customerAppointment && (appointmentTime || requestedAppointmentLabel)" class="s-order-muted">
              {{ $t("global.service.availability.request_timezone", { timezone: zone }) }}
            </p>
            <button v-if="calendarVisit" type="button" class="s-service-review__calendar" @click="downloadCalendar">
              <v-icon size="18" aria-hidden="true">event</v-icon>
              {{ $t("order_page.service.add_to_calendar") }}
            </button>
          </section>

          <!-- Stay or rental -->
          <section v-if="has_booking" :aria-label="$t('service_bill.booking.title')">
            <s-service-rental-panel
              v-if="isRental"
              :basket="basket"
              :item="item"
              :product="product"
              :service-item="service_item"
              :requested-times="requestedDates"
            />
            <template v-else>
              <h4><v-icon size="18" aria-hidden="true">date_range</v-icon>{{ $t("service_bill.booking.title") }}</h4>
              <dl class="s-service-review__facts">
                <div v-for="(row, index) in stay" :key="index">
                  <dt>{{ $t(index ? "global.service.cart.checkout" : "global.service.cart.checkin") }}</dt>
                  <dd>
                    <del v-if="row.changed"><bdi>{{ requestedDates[index] }}</bdi></del>
                    <bdi>{{ row.value || $t("global.commons.not_selected") }}</bdi>
                  </dd>
                </div>
                <div v-if="nights > 0">
                  <dt>{{ $t("global.commons.duration") }}</dt>
                  <dd>{{ $t("global.service.cart.nights", { count: number(nights) }, nights) }}</dd>
                </div>
              </dl>
              <p class="s-order-muted">{{ $t("global.service.availability.request_timezone", { timezone: zone }) }}</p>
            </template>
          </section>

          <!-- Subscription and charge -->
          <section v-if="has_subscription || has_charge">
            <h4>
              <v-icon size="18" aria-hidden="true">{{ has_subscription ? "event_repeat" : "account_balance_wallet" }}</v-icon>
              {{ $t(has_subscription ? "service_bill.subscription.title" : "service_bill.charge.title") }}
            </h4>
            <dl class="s-service-review__facts">
              <div v-if="has_subscription">
                <dt>{{ $t("global.service.cart.access_period") }}</dt>
                <dd>{{ subscription == null ? $t("global.commons.not_selected") : $t("global.service.cart.days", { count: number(subscription) }, subscription) }}</dd>
              </div>
              <div v-else>
                <dt>{{ $t("global.commons.balance") }}</dt>
                <dd>{{ charge == null ? $t("global.commons.not_selected") : number(charge) + " " + $t("global.service.availability.units") }}</dd>
              </div>
            </dl>
          </section>

          <!-- Seller tasks -->
          <section v-if="tasks.length" class="s-order-inset">
            <h4><v-icon size="18" aria-hidden="true">task_alt</v-icon>{{ $t("service_bill.task.title") }}</h4>
            <ol class="s-service-review__tasks">
              <li v-for="(task, index) in tasks" :key="index">
                <span class="s-service-review__step" :class="{ 'is-active': task.progress > 0 && task.progress < 100 }">
                  <v-icon v-if="task.progress === 100" size="11" aria-hidden="true">check</v-icon>
                </span>
                <bdi>{{ task.title }}</bdi>
                <span>{{ task.progress === 100 ? $t("global.commons.done") : percent.format(task.progress / 100) }}</span>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </v-expand-transition>
  </article>
</template>

<script lang="ts">
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { appointmentCalendar, appointmentInstant, appointmentRange, formatAppointmentRequest, getAppointmentDate, getServiceTimezone } from "../../product/service/service-appointment";
import { parseServerTime, rentalClock, zonedParts } from "../../product/service/service-rental";
import SServiceRentalPanel from "./rental/SServiceRentalPanel.vue";

export default {
  name: "ServiceBillingItem",
  components: { SServiceRentalPanel },
  props: {
    basket: { required: true, type: Object },
    item: { required: true, type: Object },
    product: { required: true, type: Object },
    initialExpand: Boolean,
  },
  data() {
    return { expand: this.initialExpand };
  },
  watch: {
    initialExpand(value) { this.expand = value; },
  },
  methods: {
    downloadCalendar() {
      const visit = this.calendarVisit;
      if (!visit) return;
      const content = appointmentCalendar(visit.start, visit.end, this.$t("global.service.appointment.title"),
        this.customerTimezone || this.zone, this.locale, this.item.id);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
      link.download = "appointment.ics";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    },
  },
  computed: {
    outputs() { return this.product.outputs ?? {}; },
    preferences() { return this.item.preferences ?? {}; },
    service_item() { return this.item.service_item; },
    reservation() { return this.item.service_reservation; },
    type() {
      return ServiceTypes[this.service_item?.type] ?? ServiceTypes[this.outputs.type] ??
        (this.service_item?.tasks || this.outputs.tasks ? ServiceTypes.CUSTOM : null);
    },
    has_tasks() { return this.type?.form?.includes("tasks"); },
    has_reserve() { return this.type?.form?.includes("reserve"); },
    has_booking() { return this.type?.form?.includes("booking"); },
    has_subscription() { return this.type?.form?.includes("subscription"); },
    has_charge() { return this.type?.form?.includes("charge"); },
    isRental() { return this.type?.code === "RENTAL"; },
    hasDetails() {
      return this.has_reserve || this.has_booking || this.has_subscription || this.has_charge || this.tasks.length > 0;
    },
    statusTone() {
      return { held: "amber", pending: "amber", confirmed: "green", released: "red" }[this.reservation?.status];
    },
    vendorStep() {
      if (this.basket.reject || this.basket.status === "Canceled") return null;
      if ((this.basket.delivery_state === "ToCustomer" || this.basket.delivery_at) &&
          ["CheckQueue", "OrderConfirm", "PreparingOrder"].includes(this.item.vendor_service_state)) return null;
      return {
        CheckQueue: { label: "global.delivery_state.check_queue", tone: "amber" },
        OrderConfirm: { label: "order_page.hero.confirmed.title", tone: "theme" },
        PreparingOrder: { label: "global.delivery_state.preparing_order", tone: "theme" },
        ToCustomer: { label: "global.commons.completed", tone: "green", terminal: true },
        CustomerNoShow: { label: "order_page.service.no_show", tone: "amber", terminal: true },
        Canceled: { label: "global.status.canceled", tone: "red", terminal: true },
        Rejected: { label: "global.status.rejected", tone: "red", terminal: true },
      }[this.item.vendor_service_state];
    },
    tasks() {
      if (!this.has_tasks) return [];
      const list = this.service_item?.tasks ?? this.outputs.tasks ?? [];
      return Object.values(list).filter((task: any) => task?.title).map((task: any) => ({
        title: task.title,
        progress: Math.max(0, Math.min(100, Number(task.progress) || 0)),
      }));
    },
    done() { return this.tasks.filter((task) => task.progress === 100).length; },
    subscription() {
      return this.service_item?.subscription ?? this.outputs.subscription ??
        (typeof this.outputs.days === "number" ? this.outputs.days : null);
    },
    charge() { return this.service_item?.charge ?? this.outputs.charge; },
    locale() { return this.getCurrentLanguage().full_locale; },
    number() { return new Intl.NumberFormat(this.locale).format; },
    percent() { return new Intl.NumberFormat(this.locale, { style: "percent" }); },
    requestedAppointmentTimezone() {
      return getServiceTimezone(this.preferences?.appointment) || getServiceTimezone(this.outputs);
    },
    requestedAppointmentLabel() {
      return (this.reservation || this.has_reserve) && this.requestedAppointmentTimezone
        ? formatAppointmentRequest(this.preferences?.appointment, this.getCurrentLanguage().full_locale)
        : null;
    },
    zone() {
      return getServiceTimezone(this.reservation) ||
        (this.has_reserve ? this.requestedAppointmentTimezone : getServiceTimezone(this.outputs)) || "UTC";
    },
    dateTime() {
      return new Intl.DateTimeFormat(this.locale, {
        timeZone: this.zone, year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      });
    },
    visit() {
      const reserved = parseServerTime(this.service_item?.reserved_at);
      // Outside capacity management only the seller's reserved_at confirms a time.
      if (!this.reservation && reserved && this.has_reserve) {
        const duration = this.preferences.appointment?.slot_minutes ?? 60;
        const end = [15, 20, 30, 45, 60].includes(duration)
          ? new Date(reserved.getTime() + duration * 60000) : null;
        return { start: reserved, end };
      }
      const start = parseServerTime(this.reservation?.requested_start_at);
      if (this.reservation?.status === "confirmed" && start) {
        return { start, end: parseServerTime(this.reservation.requested_end_at) };
      }
      // A moved appointment must not inherit the old slot's end time.
      const end = !reserved || reserved.getTime() === start?.getTime()
        ? parseServerTime(this.reservation?.requested_end_at) : null;
      return { start: reserved ?? start, end };
    },
    appointmentStart() {
      return this.visit.start ? this.dateTime.format(this.visit.start) : null;
    },
    appointmentTime() {
      const { start, end } = this.visit;
      return start && end && end > start ? appointmentRange(start, end, this.zone, this.locale) : this.appointmentStart;
    },
    customerTimezone() {
      const timezone = this.reservation?.customer_timezone ?? this.preferences.appointment?.customer_timezone;
      return getServiceTimezone({ timezone });
    },
    customerAppointment() {
      if (!this.customerTimezone || this.customerTimezone === this.zone) return null;
      const request = this.preferences.appointment;
      const start = this.visit.start ?? appointmentInstant(request, this.requestedAppointmentTimezone);
      if (start == null) return null;
      const end = this.visit.start ? this.visit.end : start + (request.slot_minutes ?? 60) * 60000;
      return appointmentRange(start, end, this.customerTimezone, this.locale);
    },
    calendarVisit() {
      if (!this.has_reserve || !["Reserved", "COD", "Payed"].includes(this.basket.status) ||
        this.basket.reject || this.basket.reject_at || this.basket.cancel_at || this.basket.withdraw ||
        this.basket.withdraw_at || ["Canceled", "Rejected", "CustomerNoShow"].includes(this.item.vendor_service_state)) return null;
      const { start, end } = this.visit;
      if (this.reservation && this.reservation.status !== "confirmed") return null;
      return start && end > start ? { start, end } : null;
    },
    appointmentDuration() {
      const { start, end } = this.visit;
      let minutes;
      if (start && end && end > start) minutes = (end.getTime() - start.getTime()) / 60000;
      else if (this.requestedAppointmentLabel && (!start || this.requestedAppointmentLabel === this.appointmentStart)) {
        minutes = this.preferences.appointment.slot_minutes;
      }
      if (!(minutes > 0)) return null;
      return new Intl.NumberFormat(this.locale, { style: "unit", unit: "minute", unitDisplay: "long" }).format(minutes);
    },
    weekly() {
      if (!this.preferences.days || this.requestedAppointmentLabel) return [];
      return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].flatMap((key) => {
        const hours = this.preferences.days[key];
        if (!Array.isArray(hours)) return [];
        const times = hours.filter((hour) => Number.isInteger(hour) && hour >= 1 && hour <= 24)
          .map((hour) => hour % 24).sort((a, b) => a - b).map((hour) => rentalClock(hour, this.locale));
        return times.length ? [{ day: this.$t("global.week_day." + key), times: times.join(" · ") }] : [];
      });
    },
    requestedDays() {
      return [0, 1].map((index) => {
        const date = this.preferences.dates?.[index];
        return typeof date === "string" ? getAppointmentDate(date.slice(0, 10)) : null;
      });
    },
    requestedDates() {
      // Customer-picked dates are civil dates, not instants in the browser's zone.
      return this.requestedDays.map((day, index) => {
        if (!day) return null;
        const clock = index ? this.outputs.checkout : this.outputs.checkin;
        const hour = this.preferences.times?.[index] ?? clock?.HH;
        const minute = this.preferences.times?.[index] != null ? 0 : clock?.mm ?? 0;
        const local = new Date(day + "T00:00:00Z");
        if (hour != null) local.setUTCHours(Number(hour), Number(minute));
        if (!Number.isFinite(local.getTime())) return null;
        return new Intl.DateTimeFormat(this.locale, {
          timeZone: "UTC", dateStyle: "medium", timeStyle: hour != null ? "short" : undefined,
        }).format(local);
      });
    },
    stay() {
      return ["start_at", "end_at"].map((key, index) => {
        const date = parseServerTime(this.service_item?.[key]) ?? parseServerTime(this.reservation?.["requested_" + key]);
        const requested = this.requestedDays[index];
        const day = date ? zonedParts(date, this.zone).day : requested;
        return {
          day,
          value: date ? this.dateTime.format(date) : this.requestedDates[index],
          changed: requested && requested !== day,
        };
      });
    },
    nights() {
      const [start, end] = this.stay;
      return start.day && end.day ? (Date.parse(end.day) - Date.parse(start.day)) / 86400000 : null;
    },
  },
};
</script>

<style lang="scss" scoped>
.s-service-review {
  --review-accent: light-dark(#00705e, #6addbd);
  --review-tint: color-mix(in srgb, var(--review-accent) 8%, transparent);
  container-type: inline-size;
  min-width: 0;
  overflow-wrap: anywhere;

  &__summary {
    width: 100%;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 12px;
    color: inherit;
    font: inherit;
    text-align: start;
    border-radius: 12px;
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
  }

  &__image { width: 56px; height: 56px; border-radius: 14px; }
  &__subject { display: grid; gap: 2px; min-width: 0; }
  &__subject strong { font-size: 16px; }
  &__amount { font-weight: 600; }
  &__line, &__reservation, h4 {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
  }
  &__tag {
    display: inline-flex; padding: 3px 10px; border-radius: 20px;
    color: var(--review-accent); background: var(--review-tint); font-size: 12px; font-weight: 550;
  }
  &__reservation {
    margin-block-start: 16px;
    background: var(--order-soft);
    padding: 12px 14px;
    border-radius: 13px;
    font-variant-numeric: tabular-nums;
    .s-order-status::before { display: none; }
    .s-order-status--green { color: var(--review-accent); }
    &:has(.s-order-status--green) { background: var(--review-tint); }
    .s-order-muted { margin-inline-start: auto; }
  }
  &__count {
    display: inline-flex;
    gap: 6px;
    padding: 1px 9px;
    border-radius: 12px;
    background: var(--order-soft);
    font-size: 12px;
    font-weight: 500;
  }
  &__details { display: grid; gap: 16px; padding-block-start: 16px; }
  &__calendar {
    display: inline-flex; align-items: center; gap: 8px; min-height: 44px;
    margin-block-start: 10px; padding-inline: 14px; border-radius: 12px;
    font: inherit; font-weight: 600; color: var(--review-accent); background: var(--review-tint);
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
  }
  h4 { margin: 0; font-size: 14px; font-weight: 600; gap: 7px; }
  h4 .v-icon { color: var(--order-muted); }
  p.s-order-muted { margin-block-start: 6px; }

  &__facts {
    margin: 4px 0 0;
    > div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      column-gap: 12px;
      padding-block: 9px;
    }
    > div + div { border-block-start: 1px solid var(--order-line); }
    dt { color: var(--order-muted); font-weight: 400; }
    dd { margin: 0; margin-inline-start: auto; font-weight: 500; text-align: end; }
    del { display: block; font-size: 13px; font-weight: 400; color: var(--order-muted); }
  }
  &__tasks {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    li {
      display: grid;
      grid-template-columns: 16px minmax(0, 1fr) auto;
      gap: 10px;
      align-items: baseline;
      padding-block: 7px;
    }
    li > span:last-child { color: var(--order-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
  }
  &__step {
    width: 16px;
    height: 16px;
    display: grid;
    place-items: center;
    align-self: start;
    margin-block-start: 3px;
    border-radius: 50%;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.32);
    &.is-active { background: rgb(var(--v-theme-primary)); border-color: transparent; }
  }
  @container (max-width: 460px) {
    &__summary { grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px 10px; }
    &__image { width: 46px; height: 46px; }
    &__amount { grid-column: 2 / -1; grid-row: 2; }
    &__toggle { grid-column: 3; grid-row: 1; }
  }
}
</style>
