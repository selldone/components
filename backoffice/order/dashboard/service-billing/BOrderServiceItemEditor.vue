<template>
  <!-- Edits one service in place, with only the fields its type has. -->
  <form class="b-order-service-editor" @submit.prevent="save">
    <!-- The reservation owns its dates; the server keeps them whatever is saved here. -->
    <div v-if="item.service_reservation" class="b-order-service-editor__locked">
      <b-order-processing-icon name="calendar" :size="18" class="b-order-service-editor__muted" />
      <span>
        <strong><bdi>{{ period }}</bdi></strong>
        <span>{{ factLine([$t("order_service.details.locked"), item.service_reservation.room_title]) }}</span>
      </span>
      <v-btn variant="text" color="primary" class="service-link" @click="$emit('see-schedule')">
        {{ $t("order_service.details.see_schedule") }}<template #append><b-order-processing-icon name="chevron" :size="16" class="rotate-180" /></template>
      </v-btn>
    </div>

    <div class="b-order-service-editor__blocks" :class="{ 'b-order-service-editor__blocks--pair': edits_time && form.includes('tasks') }">
      <!-- ━━━━━━━━━ Visit or appointment ━━━━━━━━━ -->
      <b-order-service-time-picker
        v-if="edits_time && form.includes('reserve')"
        v-model="from"
        :item="item"
        :zone="zone"
        :locale="locale"
        :title="$t(type === 'APPOINTMENT' ? 'order_service.details.appointment_time' : 'order_service.details.visit_time')"
      />

      <!-- ━━━━━━━━━ Stay or rental ━━━━━━━━━ -->
      <div v-if="edits_time && form.includes('booking')">
        <div class="b-order-service-editor__head">
          <h3 class="service-block-title"><b-order-processing-icon :name="rental ? 'key' : 'calendar'" :size="18" />{{ $t(rental ? "order_service.details.rental_dates" : "order_service.details.stay_dates") }}</h3>
          <v-btn variant="text" color="primary" class="service-link" :aria-expanded="calendar" @click="calendar = !calendar">
            <template #prepend><b-order-processing-icon name="calendar" :size="17" /></template>
            {{ $t("order_service.details.calendar") }}
          </v-btn>
        </div>
        <div class="b-order-service-editor__fields">
          <label class="service-field">
            <span>{{ $t(rental ? "order_service.schedule.pickup" : "order_service.schedule.checkin") }}</span>
            <input type="date" :value="from && dayString(from.day)" @change="from = moment($event.target.value, from, 'checkin')" />
            <bdi v-if="from" aria-hidden="true">{{ format.date(from) }}</bdi>
          </label>
          <label class="service-field">
            <span>{{ $t(rental ? "order_service.schedule.return" : "order_service.schedule.checkout") }}</span>
            <input type="date" :value="to && dayString(to.day)" :min="from ? dayString(from.day) : undefined" @change="to = moment($event.target.value, to, 'checkout')" />
            <bdi v-if="to" aria-hidden="true">{{ format.date(to) }}</bdi>
          </label>
          <template v-if="hourly">
            <label class="service-field">
              <span>{{ $t("order_service.details.pickup_time") }}</span>
              <input type="time" step="3600" :value="clockValue(from)" :disabled="!from" @change="from = { ...from, hour: clockHour($event.target.value) }" />
            </label>
            <label class="service-field">
              <span>{{ $t("order_service.details.return_time") }}</span>
              <input type="time" step="3600" :value="clockValue(to)" :disabled="!to" @change="to = { ...to, hour: clockHour($event.target.value) }" />
            </label>
          </template>
        </div>
        <v-date-picker
          v-if="calendar"
          class="b-order-service-editor__calendar"
          multiple="range"
          hide-header
          show-adjacent-months
          width="100%"
          :model-value="range"
          :allowed-dates="(date) => !(outputs.disabled ?? []).some((day) => getAppointmentDate(date) === String(day).slice(0, 10))"
          @update:model-value="pickRange"
        />
        <p v-if="asked.from" class="b-order-service-editor__asked">
          <span>{{ $t("order_service.details.asked_dates", { dates: format.span(asked.from.day, (asked.to ?? asked.from).day) }) }}</span>
          <v-btn v-if="!same(from, asked.from) || !same(to, asked.to)" variant="text" color="primary" class="service-link" @click="[from, to] = [asked.from, asked.to]">{{ $t("order_service.details.use_dates") }}</v-btn>
        </p>
      </div>

      <!-- ━━━━━━━━━ Tasks ━━━━━━━━━ -->
      <div v-if="form.includes('tasks')">
        <div class="b-order-service-editor__head"><h3 class="service-block-title"><b-order-processing-icon name="checklist" :size="18" />{{ $t("order_service.details.tasks") }}</h3></div>
        <b-order-service-task-list v-model="tasks" />
        <p class="b-order-service-editor__hint">{{ $t("order_service.details.tasks_help") }}</p>
      </div>

      <!-- ━━━━━━━━━ Included days or units ━━━━━━━━━ -->
      <label v-if="amount_key" class="service-field b-order-service-editor__amount">
        <span>{{ $t("order_service.details." + amount_key + "_label") }}</span>
        <span class="service-field__box">
          <v-btn icon variant="text" :aria-label="$t('order_service.details.less')" :disabled="!(amount > 0)" @click="amount--"><b-order-processing-icon name="minus" :size="18" /></v-btn>
          <input v-model.number="amount" type="number" min="0" step="1" inputmode="numeric" />
          <span>{{ $t(amount_key === "subscription" ? "order_service.details.unit_days" : "order_service.details.unit_units") }}</span>
          <v-btn icon variant="text" :aria-label="$t('order_service.details.more')" @click="amount = Number(amount || 0) + 1"><b-order-processing-icon name="plus" :size="18" /></v-btn>
        </span>
      </label>
    </div>

    <!-- ━━━━━━━━━ Price ━━━━━━━━━ -->
    <div class="b-order-service-editor__price">
      <label class="service-field">
        <span>{{ $t("order_service.details.agreed_price") }}</span>
        <u-price-input v-model="price" class="b-order-service-editor__money" :currency="currency" :prefix="currency?.unicode" :suffix="basket.currency" variant="outlined" density="comfortable" placeholder="0.00" inputmode="decimal" hide-details update-on-input :aria-label="$t('order_service.details.agreed_price')" />
      </label>
      <p v-if="quote">{{ $t("order_service.details.then_bill") }}</p>
      <v-btn type="submit" variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary service-button" :loading="busy" :disabled="busy || price === null || price < 0">
        <template #prepend><b-order-processing-icon name="save" :size="18" /></template>
        {{ $t("order_service.details.save") }}
      </v-btn>
    </div>
  </form>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import { Basket } from "@selldone/core-js";
import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { isHourlyRental } from "../../../../storefront/product/service/service-rental";
import { getAppointmentDate } from "../../../../storefront/product/service/service-appointment";
import { dayIndex, dayString, factLine, localMoment, momentInstant, requestedTimes, serviceForm, serviceFormat, servicePrice, serviceTimes, serviceZone } from "../service/service-order";
import BOrderServiceTaskList from "./BOrderServiceTaskList.vue";
import BOrderServiceTimePicker from "./BOrderServiceTimePicker.vue";

const same = (a, b) => a?.day === b?.day && a?.hour === b?.hour;

export default {
  name: "BOrderServiceItemEditor",
  components: { BOrderProcessingIcon, BOrderServiceTaskList, BOrderServiceTimePicker, UPriceInput },
  emits: ["saved", "see-schedule"],
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    item: { type: Object, required: true },
  },
  data() {
    // The draft starts from what is saved, or from the product and the customer's request.
    const { item } = this;
    const service = item.service_item;
    const outputs = item.product?.outputs ?? {};
    const form = serviceForm(item);
    const zone = serviceZone(item);
    const { start, end } = serviceTimes(item);
    const asked = requestedTimes(item, localMoment(new Date(), zone).day);
    const booking = form.includes("booking");
    const from = localMoment(start, zone) ?? (booking ? asked.from : null);
    const to = booking ? (localMoment(end, zone) ?? asked.to) : null;
    const amount_key = ["subscription", "charge"].find((key) => form.includes(key)) ?? null;
    return {
      form, zone, asked, from, to, amount_key,
      saved: { from, to },
      amount: amount_key ? (service?.[amount_key] ?? outputs[amount_key] ?? 0) : null,
      tasks: (service?.tasks ?? outputs.tasks ?? []).map((task) => ({ ...task })),
      price: servicePrice(item),
      calendar: false,
      busy: false,
    };
  },
  computed: {
    locale() {
      return this.getCurrentLanguage().full_locale;
    },
    format() {
      return serviceFormat(this.locale);
    },
    outputs() {
      return this.item.product?.outputs ?? {};
    },
    type() {
      return this.outputs.type;
    },
    rental() {
      return this.type === "RENTAL";
    },
    hourly() {
      return isHourlyRental(this.outputs);
    },
    edits_time() {
      return !this.item.service_reservation && (this.form.includes("reserve") || this.form.includes("booking"));
    },
    currency() {
      return Currency[this.basket.currency];
    },
    quote() {
      return this.basket.status === Basket.Status.Reserved.code && !this.basket.payment;
    },
    period() {
      return [this.from, this.to].filter(Boolean).map(this.format.moment).join(" – ");
    },
    range() {
      return [this.from, this.to].filter(Boolean).map((moment) => new Date(dayString(moment.day) + "T12:00:00"));
    },
  },
  methods: {
    getAppointmentDate,
    dayString,
    factLine,
    same,
    /** A new date keeps the clock time it had, or takes the product's check-in or check-out time. */
    moment(value, previous, key) {
      if (!value) return null;
      const clock = this.outputs[key];
      return { day: dayIndex(value), hour: previous?.hour ?? (clock?.HH != null ? Number(clock.HH) + Number(clock.mm ?? 0) / 60 : null) };
    },
    pickRange(dates) {
      const list = dates.map((date) => getAppointmentDate(date)).sort();
      if (!list.length) return;
      this.from = this.moment(list[0], this.from, "checkin");
      this.to = list.length > 1 ? this.moment(list.at(-1), this.to, "checkout") : null;
    },
    clockValue(moment) {
      return moment ? `${String(Math.floor(moment.hour ?? 0) % 24).padStart(2, "0")}:00` : "";
    },
    clockHour(value) {
      return Number(value.slice(0, 2)) || 0;
    },
    /** Only what this service type has and the seller changed; the server keeps every field that is left out. */
    payload() {
      const data = { price: this.price };
      if (this.form.includes("tasks")) {
        // Progress may have moved in the Progress card while this draft was open.
        const current = this.item.service_item?.tasks ?? [];
        data.tasks = this.tasks.filter((task) => task.title?.trim())
          .map((task) => ({ ...task, progress: current.find((row) => row.title === task.title)?.progress ?? task.progress ?? 0 }));
      }
      if (this.amount_key) data[this.amount_key] = Number(this.amount) || 0;
      if (this.edits_time) {
        const time = (moment) => (moment ? momentInstant(moment, this.zone).toISOString() : null);
        if (this.form.includes("reserve")) {
          if (!same(this.from, this.saved.from)) data.reserved_at = time(this.from);
        } else if (!same(this.from, this.saved.from) || !same(this.to, this.saved.to)) {
          data.start_at = time(this.from);
          data.end_at = time(this.to);
        }
      }
      return data;
    },
    async save() {
      if (this.busy || this.price === null || this.price < 0) return;
      const { basket, item } = this;
      this.busy = true;
      try {
        const { data } = await axios.put(window.API.PUT_SERVICE_ITEM(this.shop.id, basket.id, item.id), this.payload());
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        item.service_item = data.service_item;
        item.price = data.item_price;
        basket.price = data.basket_price;
        NotificationService.showSuccessAlert(null, this.$t("process_center.modern.service_item_saved"));
        this.$emit("saved");
      } catch (error) {
        NotificationService.showLaravelError(error);
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-service-editor {
  display: grid;
  gap: 20px;
  min-width: 0;
  padding: 4px 16px 16px;

  &__muted { color: var(--sd-modern-muted); }
  &__locked {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
    > span { display: grid; flex: 1 1 200px; min-width: 0; > span { color: var(--sd-modern-muted); } }
    strong { font-weight: 500; }
  }
  &__blocks { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px 24px; &:empty { display: none; } }
  &__blocks--pair { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
  &__head { display: flex; align-items: center; min-height: 32px; margin-block-end: 8px; > h3 { flex: 1; } }
  &__fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  &__asked { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0 12px; min-height: 36px; margin: 6px 0 0; color: var(--sd-modern-muted); }
  &__calendar { margin-block-start: 12px; border: 1px solid var(--sd-modern-border); border-radius: 12px; }
  &__hint { margin: 10px 0 0; color: var(--sd-modern-muted); }
  &__amount { width: 240px; max-width: 100%; }
  &__price {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px 20px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
    > .service-field { flex: 0 1 260px; }
    > p { flex: 1 1 200px; min-width: 0; margin: 0; padding-block-end: 12px; color: var(--sd-modern-muted); }
  }
  &__money {
    :deep(.v-field) { --v-input-control-height: 44px; border-radius: 9px; font-size: 16px; }
    :deep(.v-field__input) { min-height: 44px; padding-block: 0; font-weight: 600; }
    :deep(.v-field:not(.v-field--focused) .v-field__outline) { --v-field-border-opacity: 0.22; }
    // The currency also shows while the field is empty.
    :deep(:is(.v-text-field__prefix, .v-text-field__suffix)) { opacity: var(--v-medium-emphasis-opacity) !important; min-height: 44px; padding-block: 0; font-size: 13px; }
  }

  @container service-card (max-width: 760px) {
    &__blocks--pair { grid-template-columns: minmax(0, 1fr); }
  }
  @container service-card (max-width: 640px) {
    padding: 4px 0 8px;
    &__price > :is(.service-field, p, .v-btn) { flex-basis: 100%; padding-block-end: 0; }
  }
}
</style>
