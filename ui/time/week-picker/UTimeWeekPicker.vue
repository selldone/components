<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <div v-if="modern" class="u-time-week-modern" :class="{ 'u-time-week-modern--workspace': workspace }">
    <div class="u-time-week-modern__days" role="group" :aria-label="$t('global.service.availability.week_days')">
      <button
        v-for="day in modernDays"
        :key="day.value"
        type="button"
        :aria-pressed="selectedDay === day.value"
        :aria-label="`${$t(day.name)} · ${workspace ? hoursSummary(day.value) : $t('global.service.availability.selected_hours', { count: hoursForDay(day.value).length }, hoursForDay(day.value).length)}`"
        @click="selectedDay = day.value"
      >
        <span>{{ workspace ? $t(day.name) : shortDay(day) }}</span>
        <bdi v-if="workspace">{{ hoursSummary(day.value) }}</bdi>
        <span v-else-if="hoursForDay(day.value).length" class="u-time-week-modern__day-dot" aria-hidden="true"></span>
      </button>
    </div>
    <div class="u-time-week-modern__inspector">
    <div class="u-time-week-modern__caption" aria-live="polite">
      <span>{{ $t(WeekDaysSource[selectedDay].name) }}</span>
      <small>{{ $t('global.service.availability.selected_hours', { count: hoursForDay(selectedDay).length }, hoursForDay(selectedDay).length) }}</small>
    </div>
    <p v-if="workspace" class="u-time-week-modern__instruction">{{ $t('service_design.refined.availability.pick_hours') }}</p>
    <div class="u-time-week-modern__hours" dir="ltr">
      <button
        v-for="hour in modernHours"
        :key="hour"
        type="button"
        :disabled="!editable || !isAllowed(selectedDay, hour)"
        :aria-pressed="hoursForDay(selectedDay).includes(hour)"
        :aria-current="isPointed(selectedDay, hour) ? 'true' : undefined"
        :aria-label="`${$t(WeekDaysSource[selectedDay].name)} · ${hourRange(hour)}`"
        :class="{ 'u-time-week-modern__hour--pointed': isPointed(selectedDay, hour) }"
        @click="toggleModernHour(hour)"
      >
        <v-icon v-if="isPointed(selectedDay, hour)" size="14" aria-hidden="true">check</v-icon>
        {{ workspace ? hourRange(hour).slice(0, 5) : hourRange(hour) }}
      </button>
    </div>
    <div class="u-time-week-modern__tools">
      <button v-if="editable" type="button" @click="setModernDay(true)">{{ $t('global.service.availability.all_hours') }}</button>
      <button v-if="editable" type="button" @click="setModernDay(false)">{{ $t('global.service.availability.clear_day') }}</button>
      <button v-if="!workspace" type="button" :aria-expanded="showAllHours" @click="showAllHours = !showAllHours">
        {{ $t(showAllHours ? 'global.service.availability.show_daytime_hours' : 'global.service.availability.show_all_hours') }}
      </button>
    </div>
    <slot v-if="workspace" name="inspector" />
    </div>
  </div>
  <div v-else class="t-w">
    <div class="t-d">
      <div class="th-h -name">
        <v-btn
          v-if="editable"
          icon
          size="small"
          title="Clear all"
          variant="text"
          @click="resetAll"
        >
          <v-icon size="small">restart_alt</v-icon>
        </v-btn>
      </div>
      <div v-for="h in 24" :key="h" class="th-h" v-text="h"></div>
    </div>

    <div
      v-for="day in WeekDays"
      :key="day.value"
      :class="{ 'pointer-event-none': !editable }"
      :style="{ '--dis-color': disColor, '--active-color': activeColor }"
      class="t-d"
      @click="onClick"
      @mousedown="onDragstart"
      @mousemove="onDragover"
      @mouseup="onDragend"
    >
      <div
        class="th-h -name"
        @click="toggleDay(day.value)"
        v-text="$t(day.name)"
      ></div>
      <div
        v-for="h in 24"
        :key="h"
        :class="{
          '-active':
            (modelValue &&
              modelValue[day.value] &&
              modelValue[day.value].includes(h)) ||
            inDragMode(day.value, h),
          '-now': isNow(day.value, h),
          '-green': isPointed(day.value, h),
          '-dis': !isAllowed(day.value, h),
        }"
        :day="day.value"
        :hour="h"
        class="t-h"
      ></div>
    </div>
  </div>
</template>

<script lang="ts">
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";

export default {
  name: "UTimeWeekPicker",
  emits: ["update:modelValue", "change"],
  props: {
    modern: {
      type: Boolean,
      default: false,
    },
    workspace: Boolean,
    modelValue: {},
    pointedTimeUtc: {},
    editable: {
      type: Boolean,
      default: false,
    },
    restrictions: {}, // Available times. Ex. {"Thursday": [ 14, ... ], "Friday": [ 14, ... ], "Saturday": [ 10 ] }
    disColor: {
      default: "#666",
    },
    activeColor: {
      default: "#0288d1",
    },
  },

  data: () => ({
    WeekDaysSource: WeekDays,
    selectedDay: "Monday",
    showAllHours: false,
    drag_day: null,
    drag_hour: null,
    drag_day_end: null,
    drag_hour_end: null,
  }),
  computed: {
    modernDays() {
      const days = Object.values(WeekDays);
      const first = this.day_offset;
      return [...days.slice(first), ...days.slice(0, first)];
    },
    modernHours() {
      return this.workspace || this.showAllHours
        ? [24, ...Array.from({ length: 23 }, (_, hour) => hour + 1)]
        : Array.from({ length: 12 }, (_, hour) => hour + 7);
    },
    day_offset() {
      return this.getCurrentLanguage().calendar.first_day_of_week;
    },

    WeekDays() {
      return Object.values(WeekDays).rotateRight(this.day_offset);
    },
  },
  watch: {},
  created() {
    if (!this.modelValue || !this.isObject(this.modelValue)) {
      this.$emit("update:modelValue", {});
      // Not emit change! only change by user interaction emit change!
    }
  },
  methods: {
    hoursForDay(day) {
      return Array.isArray(this.modelValue?.[day])
        ? [...new Set(this.modelValue[day].filter((hour) => Number.isInteger(hour) && hour >= 1 && hour <= 24))]
        : [];
    },
    shortDay(day) {
      return new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, { weekday: "short" })
        .format(new Date(2026, 10, 1 + day.day));
    },
    hourRange(hour) {
      // Native 24 means midnight on the selected day; other values are literal hours.
      const start = hour === 24 ? 0 : hour;
      return `${String(start).padStart(2, "0")}:00–${String(start + 1).padStart(2, "0")}:00`;
    },
    hoursSummary(day) {
      const hours = this.hoursForDay(day).map((hour) => hour % 24).sort((a, b) => a - b);
      if (!hours.length) return this.$t('service_design.refined.availability.no_hours');
      const ranges = [];
      for (const hour of hours) {
        const previous = ranges.at(-1);
        if (previous && previous[1] === hour) previous[1] = hour + 1;
        else ranges.push([hour, hour + 1]);
      }
      const clock = (hour) => `${String(hour).padStart(2, "0")}:00`;
      return ranges.map(([start, end]) => `${clock(start)}–${clock(end)}`).join(" · ");
    },
    emitModernDay(hours) {
      const value = { ...(this.modelValue && typeof this.modelValue === "object" && !Array.isArray(this.modelValue) ? this.modelValue : {}), [this.selectedDay]: hours };
      this.$emit("update:modelValue", value);
      this.$emit("change", value);
    },
    toggleModernHour(hour) {
      if (!this.editable || !this.isAllowed(this.selectedDay, hour)) return;
      const hours = this.hoursForDay(this.selectedDay);
      this.emitModernDay(hours.includes(hour) ? hours.filter((value) => value !== hour) : [...hours, hour].sort((a, b) => a - b));
    },
    setModernDay(available) {
      if (!this.editable) return;
      this.emitModernDay(available ? Array.from({ length: 24 }, (_, hour) => hour + 1).filter((hour) => this.isAllowed(this.selectedDay, hour)) : []);
    },
    onClick(e) {
      this.resetDrag();
      const day = e.target.getAttribute("day");
      const hour = parseInt(e.target.getAttribute("hour"));
      if (!day || !hour) return;

      if (!this.modelValue[day] || !Array.isArray(this.modelValue[day]))
        this.modelValue[day] = [hour];
      else if (!this.modelValue[day].includes(hour))
        this.modelValue[day].push(hour);
      else this.remove(this.modelValue[day], hour);

      const new_val = Object.assign(this.modelValue);
      this.$emit("update:modelValue", new_val);

      this.$forceUpdate();
      this.$emit("change", new_val);
      //console.log("onClick", day, hour, this.modelValue);
    },

    resetDrag() {
      this.drag_day = null;
      this.drag_hour = null;
      this.drag_day_end = null;
      this.drag_hour_end = null;
    },
    onDragstart(e) {
      const day = e.target.getAttribute("day");
      const hour = parseInt(e.target.getAttribute("hour"));
      if (!day || !hour) {
        this.resetDrag();
        return;
      }

      this.drag_day = day;
      this.drag_hour = hour;
      //  console.log("onDragstart", e,day,hour);
    },
    onDragover(e) {
      //console.log("onDragover", e.buttons);
      if (!e.buttons) {
        // Mouse button released!
        this.resetDrag();
      }

      if (!this.drag_day || !this.drag_hour) return;

      const day = e.target.getAttribute("day");
      const hour = parseInt(e.target.getAttribute("hour"));
      if (!day || !hour) return;

      this.drag_day_end = day;
      this.drag_hour_end = hour;
    },
    onDragend(e) {
      const day = e.target.getAttribute("day");
      const hour = parseInt(e.target.getAttribute("hour"));
      if (
        !this.drag_day ||
        !this.drag_hour ||
        !day ||
        !hour ||
        (this.drag_day === day && this.drag_hour === hour)
      )
        return; // Prevent onClick conflict!

      const i_1 = Object.keys(WeekDays).indexOf(this.drag_day);
      const i_2 = Object.keys(WeekDays).indexOf(day);

      const d_s = Math.min(i_1, i_2);
      const d_e = Math.max(i_1, i_2);

      const h_s = Math.min(hour, this.drag_hour);
      const h_e = Math.max(hour, this.drag_hour);

      for (let d = d_s; d <= d_e; d++) {
        const day = Object.keys(WeekDays)[d];
        for (let hour = h_s; hour <= h_e; hour++) {
          // Check allowed:
          if (!this.isAllowed(day, hour)) {
            //console.log('isAllowed' , false)
            continue;
          }

          if (!this.modelValue[day] || !Array.isArray(this.modelValue[day]))
            this.modelValue[day] = [hour];
          else if (!this.modelValue[day].includes(hour))
            this.modelValue[day].push(hour);
        }
      }

      const new_val = Object.assign(this.modelValue);

      this.$emit("update:modelValue", new_val);
      this.$forceUpdate();
      this.resetDrag();

      this.$emit("change", new_val);

      //console.log("onDragend", e,day,hour);
    },

    //------------------------------------------------
    inDragMode(day, hour) {
      if (
        !this.drag_day ||
        !this.drag_hour ||
        !this.drag_day_end ||
        !this.drag_hour_end
      )
        return false;

      const i_1 = Object.keys(WeekDays).indexOf(this.drag_day);
      const i_2 = Object.keys(WeekDays).indexOf(this.drag_day_end);

      const d_s = Math.min(i_1, i_2);
      const d_e = Math.max(i_1, i_2);

      const h_s = Math.min(this.drag_hour_end, this.drag_hour);
      const h_e = Math.max(this.drag_hour_end, this.drag_hour);

      const day_i = Object.keys(WeekDays).indexOf(day);

      return day_i >= d_s && day_i <= d_e && hour >= h_s && hour <= h_e;
    },
    //--------------------------------------------------------

    isNow(day, hour) {
      const date = new Date();
      const day_i = Object.keys(WeekDays).indexOf(day);

      return date.getDay() === day_i && date.getHours() === (this.modern && hour === 24 ? 0 : hour);
    },
    isPointed(day, hour) {
      // Green color!
      if (!this.pointedTimeUtc) return false;

      const date = DateConverter.convertToLocalTime(this.pointedTimeUtc);
      const day_i = Object.keys(WeekDays).indexOf(day);

      // console.log(date);
      return date.getDay() === day_i && date.getHours() === (this.modern && hour === 24 ? 0 : hour);
    },
    //--------------------------------------------------------
    toggleDay(day) {
      if (!this.editable) return;
      if (
        !this.modelValue[day] ||
        !Array.isArray(this.modelValue[day]) ||
        !this.modelValue[day].includes(1)
      ) {
        // toggle base on hour 1
        this.modelValue[day] = Array.from({ length: 24 }, (_, i) => i + 1);
      } else {
        this.modelValue[day] = null;
      }
      const new_val = Object.assign(this.modelValue);

      this.$emit("update:modelValue", new_val);
      this.$forceUpdate();
      this.$emit("change", new_val);
    },

    resetAll() {
      const new_val = {};

      this.$emit("update:modelValue", new_val);
      this.$forceUpdate();
      this.$emit("change", new_val);
    },

    //--------------------------------------------------------
    isAllowed(day, hour) {
      if (!this.restrictions) return true;
      if (this.modern) return Array.isArray(this.restrictions[day]) && this.restrictions[day].includes(hour);
      return this.restrictions[day] && this.restrictions[day].includes(hour);
    },
  },
};
</script>

<style lang="scss" scoped>
.u-time-week-modern {
  min-width: 0;
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;

  button { font-family: inherit; font-size: 12px; font-weight: 400; line-height: 18px; color: inherit; }
  button:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  &__days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-block-end: 16px; }
  &__days button { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 4px; min-width: 0; min-height: 40px; padding: 6px 2px; border-radius: 7px; background: transparent; }
  &__days button[aria-pressed="true"] { background: rgba(var(--v-theme-on-surface), .07); font-weight: 500; }
  &__day-dot { display: block; width: 3px; height: 3px; border-radius: 50%; background: currentColor; }
  &__caption { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-block-end: 12px; font-size: 12px; line-height: 18px; }
  &__caption small { font-size: 11px; color: rgba(var(--v-theme-on-surface), .65); }
  &__hours { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
  &__hours button { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 40px; padding: 8px 4px; border: 1px solid rgba(var(--v-theme-on-surface), .12); border-radius: 7px; background: rgb(var(--v-theme-surface)); }
  &__hours button[aria-pressed="true"] { background: rgb(var(--v-theme-on-surface)); border-color: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); }
  &__hours button:disabled { opacity: .45; cursor: default; }
  &__hours &__hour--pointed { box-shadow: inset 0 0 0 2px rgb(var(--v-theme-primary)); }
  &__tools { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 16px; margin-block-start: 12px; }
  &__tools button { min-height: 34px; padding-block: 6px; color: rgb(var(--v-theme-primary)); background: transparent; }
  &--workspace {
    display: grid;
    // Approved canvas: day list 5 parts, hour inspector 4 parts.
    grid-template-columns: minmax(0, 5fr) minmax(260px, 4fr);
    align-items: start;
    gap: 22px;
  }
  &--workspace &__days {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    min-width: 0;
    margin: 0;
  }
  &--workspace &__days button {
    width: 100%;
    min-height: 40px;
    border-radius: 10px;
    flex-direction: row;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 2px 12px;
    padding-inline: 12px;
    text-align: start;
    font-size: 13px;
    color: inherit;
    bdi { color: var(--sd-modern-muted); font-weight: 400; }
  }
  &--workspace &__days button:hover { background: var(--sd-modern-inset); }
  &--workspace &__days button[aria-pressed="true"] { background: rgba(var(--v-theme-primary), .07); color: inherit; font-weight: 400; }
  &--workspace &__inspector {
    min-width: 0;
    border-inline-start: 1px solid var(--sd-modern-border);
    padding-inline-start: 20px;
  }
  &--workspace &__caption { margin-block-end: 2px; font-weight: 600; font-size: 14px; line-height: 21px; }
  &--workspace &__caption small { font-size: 12px; font-weight: 400; color: var(--sd-modern-muted); }
  &--workspace &__instruction { margin-block-end: 10px; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }
  &__instruction { margin-block-end: 10px; color: var(--sd-modern-muted); }
  &--workspace &__hours { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; }
  &--workspace &__hours button { min-height: 34px; padding: 0 2px; border-radius: 9px; font-weight: 500; }
  &--workspace &__hours button[aria-pressed="true"] { background: rgba(var(--v-theme-primary), .07); border-color: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-primary)); }
  &--workspace &__tools { margin-block-start: 6px; }
  &--workspace &__tools button { min-height: 32px; font-size: 13px; font-weight: 500; }
  &--workspace &__tools button + button { color: rgb(var(--v-theme-on-surface)); }
  .smart-invert .s--card-window-content &--workspace :is(
    .u-time-week-modern__days button[aria-pressed="true"],
    .u-time-week-modern__hours button[aria-pressed="true"],
    .u-time-week-modern__tools button
  ) {
    filter: invert(1);
    color: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-surface)));
    bdi { color: rgba(var(--v-theme-surface), .72); }
  }
  @container service-availability (max-width: 620px) {
    &--workspace { grid-template-columns: minmax(0, 1fr); }
    &--workspace &__inspector { border-inline-start: 0; padding-inline-start: 0; border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 16px; }
  }
  @media (max-width: 460px) { &__hours { grid-template-columns: repeat(2, minmax(0, 1fr)); } &__days button { font-size: 11px; } }
  @media (pointer: coarse) { button { min-height: 44px; } }
}

.t-w {
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 8px;
  overflow: auto;
  padding: 8px;
  @media only screen and (max-width: 600px) {
    flex-direction: unset;
  }

  .t-d {
    display: flex;
    flex-grow: 1;
    font-size: 11px;
    @media only screen and (max-width: 600px) {
      font-size: 9px;
      flex-direction: column;
    }

    .th-h,
    .t-h {
      height: 20px;
      background-color: #fafafa;
      margin: 1px;

      justify-content: center;
      display: flex;
      align-items: center;
      user-select: none;
      flex: 1 1 0px; // Make all same size!
    }

    .t-h {
      cursor: pointer;
      transition: all 0.4s ease-in-out;

      &:hover {
        background-color: #eee;
      }

      &.-active {
        background-color: var(--active-color);
        color: #fff;
      }

      &.-now,
      &.-green {
        position: relative;

        &:after {
          content: "●";
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
      }

      &.-green {
        background-color: #4caf50;

        &:after {
          content: "✓";
        }
      }

      &.-dis {
        background-color: var(--dis-color);
        pointer-events: none;
      }
    }

    .th-h {
      background-color: #fff;
      font-weight: bold;
    }
  }

  .-name {
    cursor: pointer;
    padding: 0 2px;
    flex: 1 1 60px !important;
  }
}
</style>
