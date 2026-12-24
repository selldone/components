<template>
  <!-- Start times of the days this service is open. The hours the customer asked for are outlined, the chosen one is filled. -->
  <div class="b-order-service-time">
    <div class="b-order-service-time__head">
      <h3 class="service-block-title"><b-order-processing-icon name="clock" :size="18" />{{ title }}</h3>
      <template v-if="days.length">
        <v-btn icon variant="outlined" class="sd-modern-icon-button" :aria-label="$t('order_service.details.earlier')" :disabled="!earlier.length" @click="first = earlier[0].day">
          <b-order-processing-icon name="chevron" :size="18" class="service-back" />
        </v-btn>
        <v-btn icon variant="outlined" class="sd-modern-icon-button" :aria-label="$t('order_service.details.later')" :disabled="!later.length" @click="first = later[0].day">
          <b-order-processing-icon name="chevron" :size="18" class="service-next" />
        </v-btn>
      </template>
    </div>

    <div v-if="days.length" class="b-order-service-time__box">
      <div class="b-order-service-time__grid" :style="{ '--days': days.length }">
        <span v-for="column in days" :key="column.day" class="b-order-service-time__day" aria-hidden="true">{{ format.weekday(column.day) }}<strong>{{ format.day(column.day) }}</strong></span>
        <template v-for="hour in hours" :key="hour">
          <button
            v-for="column in days"
            :key="column.day"
            type="button"
            class="b-order-service-time__cell"
            :class="{ 'b-order-service-time__cell--asked': asked(column.day, hour) }"
            :disabled="!column.open.includes(hour)"
            :aria-pressed="chosen(column.day, hour)"
            :aria-label="format.moment({ day: column.day, hour }) + (asked(column.day, hour) ? ', ' + $t('order_service.details.asked') : '')"
            @click="model = { day: column.day, hour }"
          >{{ format.time({ day: column.day, hour }) }}</button>
        </template>
      </div>
      <p class="b-order-service-time__legend service-muted">
        <span v-if="request.from"><i class="b-order-service-time__key"></i>{{ $t("order_service.details.asked") }}</span>
        <span><i class="b-order-service-time__key b-order-service-time__key--chosen"></i>{{ $t("order_service.details.selected") }}</span>
        <v-btn variant="text" color="primary" class="service-link" :aria-expanded="other" @click="other = !other">{{ $t("order_service.details.other_time") }}</v-btn>
      </p>
    </div>
    <!-- The seller can agree any time with the customer, also outside the service's own hours. -->
    <label v-if="other || !days.length" class="service-field">
      <span>{{ $t("order_service.details.date_and_time", { zone }) }}</span>
      <input type="datetime-local" :value="typed" @change="type($event.target.value)" />
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useDisplay } from "vuetify";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { getAppointmentHours } from "../../../../storefront/product/service/service-appointment";
import { dayIndex, dayString, localMoment, requestedTimes, serviceFormat, weekdayOf, type Moment } from "../service/service-order";

const props = defineProps<{ item: Record<string, any>; zone: string; title: string; locale: string }>();
const model = defineModel<Moment | null>({ default: null });

const { smAndDown } = useDisplay();
const format = computed(() => serviceFormat(props.locale));
const today = localMoment(new Date(), props.zone)!.day;
const request = computed(() => requestedTimes(props.item, today));
const outputs = computed(() => ({ ...props.item.product?.outputs, timezone: props.zone }));
const other = ref(false);

type Column = { day: number; all: number[]; open: number[] };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Native hour 24 is midnight at the start of the day.
const clock = (list: number[]) => list.map((hour) => hour % 24).sort((a, b) => a - b);

/** The next days with working hours in one direction; closed weekdays are skipped. */
function openDays(from: number, step: 1 | -1): Column[] {
  const found: Column[] = [];
  const size = smAndDown.value ? 4 : 6;
  for (let day = from; found.length < size && day >= today && Math.abs(day - from) < 60; day += step) {
    const all = outputs.value.days?.[WEEKDAYS[weekdayOf(day)]] ?? [];
    if (all.length) found.push({ day, all: clock(all), open: clock(getAppointmentHours(outputs.value, dayString(day))) });
  }
  return step === 1 ? found : found.reverse();
}
const first = ref(Math.max(today, model.value?.day ?? request.value.from?.day ?? today));
const days = computed(() => openDays(first.value, 1));
const later = computed(() => (days.value.length ? openDays(days.value.at(-1)!.day + 1, 1) : []));
const earlier = computed(() => (days.value.length ? openDays(days.value[0].day - 1, -1) : []));
const hours = computed(() => [...new Set(days.value.flatMap((column) => column.all))].sort((a, b) => a - b));

const asked = (day: number, hour: number) =>
  request.value.weekly.length
    ? request.value.weekly.some((row) => row.weekday === weekdayOf(day) && row.hours.includes(hour))
    : request.value.from?.day === day && request.value.from.hour === hour;
const chosen = (day: number, hour: number) => model.value?.day === day && model.value.hour === hour;

const typed = computed(() => {
  if (!model.value) return "";
  const minutes = Math.round((model.value.hour ?? 0) * 60);
  return `${dayString(model.value.day)}T${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});
function type(value: string) {
  const [date, time] = value.split("T");
  if (!time) return (model.value = null);
  const [hour, minute] = time.split(":").map(Number);
  model.value = { day: dayIndex(date), hour: hour + minute / 60 };
}
</script>

<style lang="scss" scoped>
.b-order-service-time {
  min-width: 0;
  &__head {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    margin-block-end: 8px;
    > h3 { flex: 1; }
    > .v-btn { --sd-modern-icon-button-size: 32px; }
  }
  &__box { padding: 12px; border: 1px solid var(--sd-modern-border); border-radius: 12px; }
  &__grid { display: grid; grid-template-columns: repeat(var(--days), minmax(0, 1fr)); gap: 6px; }
  &__day {
    color: var(--sd-modern-muted);
    font-size: 11.5px;
    line-height: 16px;
    text-align: center;
    strong { display: block; color: rgb(var(--v-theme-on-surface)); font-size: 14px; font-weight: 600; line-height: 20px; }
  }
  &__cell {
    min-height: 36px;
    padding: 0;
    border: 1.5px solid var(--sd-modern-border);
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-size: 12.5px;
    line-height: 16px;
    white-space: nowrap;
    &--asked { border-color: rgb(var(--v-theme-primary)); color: color-mix(in srgb, rgb(var(--v-theme-primary)) 72%, rgb(var(--v-theme-on-surface))); font-weight: 600; }
    &[aria-pressed="true"] { border-color: rgb(var(--v-theme-primary)); background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary)); font-weight: 600; }
    &:disabled:not([aria-pressed="true"]) { border-color: transparent; background: transparent; color: rgba(var(--v-theme-on-surface), 0.52); text-decoration: line-through; }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  &__legend { display: flex; align-items: center; flex-wrap: wrap; gap: 0 18px; margin: 8px 0 0; > span { display: inline-flex; align-items: center; gap: 7px; } }
  &__key { width: 14px; height: 14px; border: 1.5px solid rgb(var(--v-theme-primary)); border-radius: 4px; &--chosen { background: rgb(var(--v-theme-primary)); } }
  > .service-field { margin-block-start: 12px; }

  @media (max-width: 600px), (pointer: coarse) {
    &__cell { min-height: 44px; }
    &__head > .v-btn { --sd-modern-icon-button-size: 44px; }
  }
}
</style>
