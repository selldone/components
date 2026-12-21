<template>
  <div class="u-service-date-availability" :class="{ 'u-service-date-availability--workspace': workspace, 'u-service-date-availability--range': highlightRange }">
    <div class="u-service-date-availability__heading">
      <span>{{ monthLabel }}</span>
      <div>
        <button
          v-if="workspace && !atCurrentMonth"
          type="button"
          class="sd-modern-button sd-modern-button--inline"
          :disabled="disabled"
          @click="monthAnchor = minimum"
        >{{ $t('service_design.refined.availability.today') }}</button>
        <v-tooltip location="top" content-class="sd-modern-tooltip">
          <template #activator="{ props }">
            <button v-bind="props" type="button" :class="workspace ? 'sd-modern-icon-button' : 'u-service-date-availability__navigation'" :disabled="previousDisabled" :aria-label="$t('global.service.availability.previous_month')" @click="moveMonth(-1)">
              <v-icon size="18" aria-hidden="true">{{ getCurrentLanguage().dir === 'rtl' ? 'chevron_right' : 'chevron_left' }}</v-icon>
            </button>
          </template>
          {{ $t('global.service.availability.previous_month') }}
        </v-tooltip>
        <v-tooltip location="top" content-class="sd-modern-tooltip">
          <template #activator="{ props }">
            <button v-bind="props" type="button" :class="workspace ? 'sd-modern-icon-button' : 'u-service-date-availability__navigation'" :disabled="disabled" :aria-label="$t('global.service.availability.next_month')" @click="moveMonth(1)">
              <v-icon size="18" aria-hidden="true">{{ getCurrentLanguage().dir === 'rtl' ? 'chevron_left' : 'chevron_right' }}</v-icon>
            </button>
          </template>
          {{ $t('global.service.availability.next_month') }}
        </v-tooltip>
      </div>
    </div>
    <div v-if="workspace && blockedList" class="u-service-date-availability__blocked-list">
      <div v-for="group in blockedRanges" :key="group[0]">
        <strong>{{ formatRange(group) }}</strong>
        <button type="button" class="sd-modern-button" :disabled="disabled" @click="setSelection(group)">
          {{ $t('service_design.refined.availability.select_dates_action') }}
        </button>
      </div>
      <p v-if="!blockedRanges.length">{{ $t('service_design.refined.availability.no_blocked_dates') }}</p>
    </div>
    <div v-else ref="calendar" class="u-service-date-availability__calendar" role="group" :aria-label="$t(editable ? 'global.service.availability.unavailable_dates' : 'global.service.availability.dates_title')">
      <small v-for="day in weekdays" :key="day">{{ day }}</small>
      <span v-for="empty in leadingDays" :key="`empty-${empty}`" aria-hidden="true"></span>
      <button
        v-for="key in month.dates"
        :key="key"
        type="button"
        :data-date="key"
        :disabled="disabled || (!checkoutExclusive && !isSelectable(key))"
        :aria-disabled="checkoutExclusive && !isSelectable(key) ? 'true' : undefined"
        :tabindex="checkoutExclusive && !isSelectable(key) ? -1 : undefined"
        :aria-pressed="highlightRange ? key >= selected[0] && key <= selected.at(-1) : selected.includes(key)"
        :aria-current="key === (workspace ? minimum : today) ? 'date' : undefined"
        :aria-label="dateLabel(key)"
        :class="{
          'u-service-date-availability__day--blocked': blockedDates.includes(key) && !isDeparture(key),
          'u-service-date-availability__day--closed': closedBySchedule(key),
        }"
        :data-range-edge="(workspace || highlightRange) && (key === selected[0] || key === selected.at(-1))"
        @click="selectDate(key)"
        @keydown="moveDayFocus($event, key)"
      >{{ dayLabel(key) }}</button>
    </div>
    <div v-if="!workspace || !blockedList" class="u-service-date-availability__legend">
      <span><i aria-hidden="true"></i>{{ $t('global.service.availability.available') }}</span>
      <span><i class="u-service-date-availability__blocked-symbol" aria-hidden="true"></i>{{ $t('global.service.availability.blocked') }}</span>
      <span v-if="workspace"><i class="u-service-date-availability__selected-symbol" aria-hidden="true">✓</i>{{ $t('service_design.refined.availability.selected') }}</span>
      <span v-if="workspace && allowedDates"><i class="u-service-date-availability__closed-symbol" aria-hidden="true"></i>{{ $t('service_design.refined.availability.closed_by_schedule') }}</span>
    </div>
    <div v-if="editable && !workspace" class="u-service-date-availability__selection">
      <p aria-live="polite">{{ selected.length ? $t('global.service.availability.selected_dates', { count: selected.length }) : $t('global.service.availability.select_dates') }}</p>
      <div>
        <button type="button" :disabled="disabled || !selected.length" @click="applyAvailability(true)">{{ $t('global.service.availability.make_available') }}</button>
        <button type="button" :disabled="disabled || !selected.length" @click="applyAvailability(false)">{{ $t('global.service.availability.block_dates') }}</button>
        <button type="button" class="u-service-date-availability__clear" :disabled="disabled || !selected.length" @click="setSelection([])">{{ $t('global.service.availability.clear_selection') }}</button>
      </div>
    </div>
    <p v-if="rangeError" role="alert" class="u-service-date-availability__error">{{ $t(workspace ? 'service_design.refined.availability.date_limit' : 'global.service.availability.blocked_range') }}</p>
  </div>
</template>

<script lang="ts">
import { addServiceDays, serviceCalendarMonth, serviceDateKey, serviceDateRange } from "./service-calendar";

export default {
  name: "UServiceDateAvailability",
  emits: ["update:modelValue", "update:selection", "change", "visible-month"],
  props: {
    modelValue: { type: Array, default: () => [] },
    selection: { type: Array, default: null },
    selectionMode: { type: String, default: "range", validator: (value) => ["range", "single"].includes(value) },
    editable: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    min: { type: [String, Date], default: null },
    allowedDates: { type: Function, default: null },
    checkoutExclusive: Boolean,
    highlightRange: Boolean,
    workspace: Boolean,
    blockedList: Boolean,
  },
  data() {
    const today = serviceDateKey(new Date());
    return { today, monthAnchor: serviceDateKey(this.selection?.[0]) || serviceDateKey(this.min) || today, selected: [], rangeError: false, rangeAnchor: null, rangeOpen: false };
  },
  computed: {
    calendarType() { return this.getCurrentLanguage().calendar.calendar === "persian" ? "persian" : "gregory"; },
    minimum() { return serviceDateKey(this.min) || this.today; },
    blockedDates() { return this.normalizeDates(this.modelValue); },
    month() { return serviceCalendarMonth(this.monthAnchor, this.calendarType); },
    monthLabel() { return this.formatDate(this.month.start, { month: "long", year: "numeric" }); },
    firstWeekday() { return this.getCurrentLanguage().calendar.first_day_of_week; },
    leadingDays() { return (new Date(`${this.month.start}T12:00:00Z`).getUTCDay() - this.firstWeekday + 7) % 7; },
    weekdays() {
      return Array.from({ length: 7 }, (_, index) => this.formatDate(addServiceDays("2026-11-01", (this.firstWeekday + index) % 7), { weekday: "short" }));
    },
    atCurrentMonth() { return this.month.start <= serviceCalendarMonth(this.minimum, this.calendarType).start; },
    previousDisabled() { return this.disabled || this.atCurrentMonth; },
    blockedRanges() {
      const ranges = [];
      for (const key of this.blockedDates) {
        if (key < this.minimum || key < this.month.start || key > this.month.end) continue;
        const previous = ranges.at(-1);
        if (previous && addServiceDays(previous.at(-1), 1) === key) previous.push(key);
        else ranges.push([key]);
      }
      return ranges;
    },
  },
  watch: {
    'month.start': { immediate: true, handler() {
      this.$emit('visible-month', { start: this.month.start, end: this.month.end });
    } },
    selection: { immediate: true, deep: true, handler(value) {
      this.selected = this.normalizeDates(value);
      this.rangeError = false;
      if (!this.selected.length) {
        this.rangeAnchor = null;
        this.rangeOpen = false;
      }
    } },
    min() {
      if (this.workspace && this.month.end < this.minimum) this.monthAnchor = this.minimum;
    },
    blockedList() { this.rangeAnchor = null; this.rangeOpen = false; },
    modelValue() { this.selected = this.normalizeDates(this.selection); this.rangeError = false; },
  },
  methods: {
    normalizeDates(value) { return Array.isArray(value) ? [...new Set(value.map(serviceDateKey).filter(Boolean))].sort() : []; },
    formatDate(key, options) { return new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, { ...options, calendar: this.calendarType, timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`)); },
    formatRange(days) {
      const format = new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, { calendar: this.calendarType, timeZone: "UTC", month: "short", day: "numeric" });
      return format.formatRange(new Date(`${days[0]}T12:00:00Z`), new Date(`${days.at(-1)}T12:00:00Z`));
    },
    closedBySchedule(key) {
      return this.workspace && key >= this.minimum && !this.blockedDates.includes(key) && this.allowedDates && !this.allowedDates(key);
    },
    dayLabel(key) { return this.formatDate(key, { day: "numeric" }); },
    dateLabel(key) {
      if (this.workspace && key < this.minimum) return `${this.formatDate(key, { dateStyle: "full" })} · ${this.$t('service_design.refined.availability.past')}`;
      if (this.closedBySchedule(key)) return `${this.formatDate(key, { dateStyle: "full" })} · ${this.$t('service_design.refined.availability.closed_by_schedule')}`;
      const available = this.isDeparture(key) || !this.beyondDeparture(key) && key >= this.minimum && !this.blockedDates.includes(key) && (this.editable || !this.allowedDates || this.allowedDates(key));
      return `${this.formatDate(key, { dateStyle: "full" })} · ${this.$t(available ? 'global.service.availability.available' : 'global.service.availability.blocked')}`;
    },
    /** The latest return day: the first blocked night after the start, since that night is never used. */
    departureLimit() {
      if (!this.checkoutExclusive || this.selected.length !== 1) return null;
      return this.blockedDates.find(date => date > this.selected[0]) ?? null;
    },
    isDeparture(key) {
      if (!this.checkoutExclusive || this.selected.length !== 1 || key <= this.selected[0]) return false;
      const limit = this.departureLimit();
      return !limit || key <= limit;
    },
    beyondDeparture(key) {
      const limit = this.departureLimit();
      return !!limit && key > limit;
    },
    isSelectable(key) { return !this.disabled && key >= this.minimum && !this.beyondDeparture(key) && (this.editable || this.isDeparture(key) || !this.blockedDates.includes(key) && (!this.allowedDates || this.allowedDates(key))); },
    moveMonth(offset) {
      if (this.disabled || offset < 0 && this.previousDisabled) return;
      this.monthAnchor = serviceCalendarMonth(this.monthAnchor, this.calendarType, offset).start;
    },
    setSelection(dates) { this.selected = dates; this.rangeError = false; this.$emit("update:selection", [...dates]); },
    selectDate(key) {
      if (!this.isSelectable(key)) return;
      if (this.workspace) {
        if (this.rangeOpen) {
          if (this.selectWorkspaceRange(this.rangeAnchor, key)) this.rangeOpen = false;
        } else {
          this.rangeAnchor = key;
          this.rangeOpen = true;
          this.setSelection([key]);
        }
        return;
      }
      if (this.checkoutExclusive && this.selected.length === 1 && key <= this.selected[0]) {
        this.setSelection([key]);
        return;
      }
      if (this.selectionMode === "range" && this.selected.length === 1 && Math.abs(Date.parse(key) - Date.parse(this.selected[0])) > 3660 * 86400000) {
        this.rangeError = true;
        return;
      }
      const selected = this.selectionMode === "range" && this.selected.length === 1 ? serviceDateRange(this.selected[0], key) : [key];
      // The next guest can arrive on the current guest's departure day.
      if (this.checkoutExclusive && selected.length > 1) {
        if (selected.slice(0, -1).some(date => this.blockedDates.includes(date))) { this.rangeError = true; return; }
      } else if (selected.some(date => !this.isSelectable(date))) { this.rangeError = true; return; }
      this.setSelection(selected);
    },
    selectWorkspaceRange(anchor, key) {
      if (Math.abs(Date.parse(key) - Date.parse(anchor)) >= 3660 * 86400000) {
        this.rangeError = true;
        return false;
      }
      this.setSelection(serviceDateRange(anchor, key));
      return true;
    },
    applyAvailability(available) {
      if (this.disabled || !this.editable || !this.selected.length) return;
      const value = available ? this.blockedDates.filter((key) => !this.selected.includes(key)) : [...new Set([...this.blockedDates, ...this.selected])].sort();
      this.$emit("update:modelValue", value);
      this.$emit("change", value);
      this.setSelection([]);
    },
    moveDayFocus(event, key) {
      const direction = this.getCurrentLanguage().dir === "rtl" ? -1 : 1;
      const offset = { ArrowLeft: -direction, ArrowRight: direction, ArrowUp: -7, ArrowDown: 7 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = addServiceDays(key, offset);
      // Arrow navigation can reach a night while its new calendar page is still loading.
      if (this.checkoutExclusive ? this.disabled || next < this.minimum : !this.isSelectable(next)) return;
      if (this.workspace && event.shiftKey) {
        this.rangeAnchor ||= this.selected[0] || key;
        if (!this.selectWorkspaceRange(this.rangeAnchor, next)) return;
        this.rangeOpen = false;
      }
      this.monthAnchor = next;
      this.$nextTick(() => this.$refs.calendar?.querySelector(`[data-date="${next}"]`)?.focus());
    },
  },
};
</script>

<style lang="scss" scoped>
.u-service-date-availability {
  min-width: 0;
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  button { font: inherit; font-size: 12px; line-height: 18px; color: inherit; }
  button:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  button:disabled, button[aria-disabled="true"] { opacity: .4; cursor: default; }
  &__heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-block-end: 14px; font-size: 13px; font-weight: 500; }
  &__heading > div { display: flex; gap: 6px; }
  &__navigation { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 7px; background: transparent; }
  &__navigation:hover { background: rgba(var(--v-theme-on-surface), .05); }
  &__calendar { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  &__calendar > small { padding-block: 4px; text-align: center; font-size: 11px; line-height: 18px; color: rgba(var(--v-theme-on-surface), .65); }
  &__calendar > button { min-width: 0; min-height: 38px; padding: 6px 2px; border-radius: 7px; background: transparent; }
  &__calendar > button:hover:not(:disabled, [aria-disabled="true"], [aria-pressed="true"]) { background: rgba(var(--v-theme-on-surface), .06); }
  &__calendar > &__day--blocked { background: rgba(var(--v-theme-on-surface), .05); text-decoration: line-through; color: rgba(var(--v-theme-on-surface), .65); }
  &__calendar > button[aria-pressed="true"] { background: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); text-decoration: none; }
  &--range &__calendar > button[aria-pressed="true"][data-range-edge="false"] {
    background: rgba(var(--v-theme-on-surface), .10); color: rgb(var(--v-theme-on-surface)); border-radius: 0;
  }
  &__calendar > button[aria-current="date"] { box-shadow: inset 0 0 0 1px rgba(var(--v-theme-on-surface), .3); }
  &__legend { display: flex; flex-wrap: wrap; gap: 15px; margin-block-start: 14px; color: rgba(var(--v-theme-on-surface), .65); font-size: 11px; line-height: 18px; }
  &__legend > span { display: inline-flex; align-items: center; gap: 6px; }
  &__legend i { display: block; width: 13px; height: 13px; border: 1px solid rgba(var(--v-theme-on-surface), .12); border-radius: 3px; }
  &__blocked-symbol { background: rgba(var(--v-theme-on-surface), .05); position: relative; }
  &__blocked-symbol::after { content: ''; position: absolute; inset-inline: 1px; top: 5px; height: 1px; background: currentColor; transform: rotate(-35deg); }
  &__selection { margin-block-start: 16px; padding: 13px; border-radius: 9px; background: rgba(var(--v-theme-on-surface), .04); }
  &__selection p { margin: 0 0 10px; font-size: 12px; line-height: 19px; }
  &__selection > div { display: flex; flex-wrap: wrap; gap: 8px; }
  &__selection button { min-height: 36px; padding: 7px 10px; border: 1px solid rgba(var(--v-theme-on-surface), .12); border-radius: 7px; background: rgb(var(--v-theme-surface)); }
  &__selection &__clear { border: 0; background: transparent; color: rgb(var(--v-theme-primary)); }
  &__error { margin: 12px 0 0; font-size: 12px; line-height: 19px; }
  &__blocked-list > div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__blocked-list > p { color: var(--sd-modern-muted); }
  &--workspace &__heading {
    font-size: 14px;
    font-weight: 500;
    border-block-end: 1px solid var(--sd-modern-border);
    padding-block-end: 10px;
    margin-block-end: 8px;
  }
  &--workspace &__legend { gap: 12px; font-size: 11px; }
  &--workspace &__calendar > button {
    min-height: 38px;
    border: 1px solid transparent;
    font-size: 13px;
    font-weight: 500;
  }
  &--workspace &__calendar > &__day--closed { border: 1px dashed var(--sd-modern-border); color: var(--sd-modern-muted); }
  &--workspace &__calendar > button[aria-pressed="true"], &__selected-symbol {
    border-color: rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), .10);
    color: rgb(var(--v-theme-primary));
  }
  &--workspace &__calendar > button[aria-pressed="true"][data-range-edge="true"] {
    background: rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-on-primary));
  }
  &--workspace &__calendar > &__day--blocked[aria-pressed="true"] { text-decoration: line-through; }
  &__legend &__closed-symbol { border-style: dashed; }
  &__legend &__selected-symbol { display: inline-grid; place-items: center; line-height: 1; }
  .smart-invert .s--card-window-content &--workspace &__calendar > button[aria-pressed="true"],
  .smart-invert .s--card-window-content &--workspace &__selected-symbol {
    filter: invert(1);
    color: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-surface)));
  }
  .smart-invert .s--card-window-content &--workspace &__calendar > button[aria-pressed="true"][data-range-edge="true"] {
    color: rgb(var(--v-theme-on-primary));
  }
  @media (pointer: coarse) {
    button, &--workspace &__calendar > button { min-height: 44px; }
    &__navigation { width: 44px; height: 44px; }
    &__calendar { gap: 2px; }
  }
}
</style>
