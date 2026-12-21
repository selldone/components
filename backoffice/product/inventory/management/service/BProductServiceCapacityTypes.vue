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

<!-- Room or rental types of a tracked service: one row per type, then the confirmation summary. -->
<template>
  <div class="b-service-types" :class="{ 'b-service-types--rtl': getCurrentLanguage().dir === 'rtl' }">
    <div class="b-service-types__group">
      <div>
        <h3>{{ p(rental ? 'types_rental' : 'types_room') }}</h3>
        <p>{{ p(rental ? (unit === 'hour' ? 'types_rental_hour_help' : 'types_rental_day_help') : 'types_room_help') }}</p>
      </div>
      <div class="b-service-types__actions">
        <span>{{ p('of_types', { count: n(rooms.length), max: n(maxTypes) }) }}</span>
        <v-btn
          v-if="editable"
          class="sd-modern-button sd-modern-button--compact"
          variant="outlined"
          prepend-icon="add"
          :disabled="rooms.length >= maxTypes"
          @click="$emit('add')"
        >{{ p(rental ? 'add_rental' : 'add_room') }}</v-btn>
      </div>
    </div>

    <table v-if="rooms.length && !narrow" class="b-service-types__table">
      <thead>
        <tr>
          <!-- The remove column is fixed so its 32px button never spills past the card on tablets. -->
          <th scope="col" style="width: 29%">{{ p('th_name') }}</th>
          <th scope="col" style="width: 15%">{{ p('th_units_' + unit) }}</th>
          <th scope="col" style="width: 18%">{{ p('th_extra_' + unit) }}</th>
          <th scope="col" style="width: 16%">{{ p('th_exceptions') }}</th>
          <th scope="col" style="width: 12%">{{ todayLabel }}</th>
          <th scope="col" style="width: 52px"><span class="d-sr-only">{{ p('remove_type') }}</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(room, index) in rooms" :key="room.id">
          <td>
            <span class="b-service-types__name">
              <span class="b-service-types__marker" :style="{ background: color(index) }" aria-hidden="true"></span>
              <span class="b-service-types__box">
                <input
                  :ref="(element) => setInput(room.id, element)"
                  :value="room.title"
                  type="text"
                  maxlength="120"
                  :aria-label="p('th_name')"
                  :placeholder="p('untitled', { number: n(index + 1) })"
                  :aria-invalid="!room.title.trim()"
                  :disabled="!editable"
                  required
                  @input="$emit('change', room.id, 'title', $event.target.value)"
                >
              </span>
            </span>
          </td>
          <td>
            <span class="b-service-types__box b-service-types__box--units">
              <input
                :value="room.capacity"
                type="number"
                min="0"
                :max="maxUnits"
                step="1"
                inputmode="numeric"
                dir="ltr"
                :aria-label="p('th_units_' + unit)"
                :aria-invalid="!countValid(room.capacity)"
                :disabled="!editable"
                required
                @input="$emit('change', room.id, 'capacity', numberOf($event.target))"
              >
            </span>
          </td>
          <td>
            <span class="b-service-types__box b-service-types__box--price">
              <span v-if="currencySymbol" aria-hidden="true">{{ currencySymbol }}</span>
              <input
                :value="room.price ?? ''"
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                dir="ltr"
                :placeholder="n(0)"
                :aria-label="p('th_extra_' + unit)"
                :aria-invalid="!priceValid(room.price)"
                :disabled="!editable"
                @input="$emit('change', room.id, 'price', numberOf($event.target))"
              >
              <span v-if="unit !== 'night'" aria-hidden="true">{{ p('suffix_' + unit) }}</span>
            </span>
          </td>
          <td>
            <span v-if="exceptionDays(room)" class="b-service-types__exceptions">
              <span class="b-service-types__dot" aria-hidden="true"></span>{{ countLabel(exceptionDays(room)) }}
            </span>
            <span v-else class="b-service-types__muted">{{ p('none') }}</span>
          </td>
          <td><span class="b-service-types__left">{{ todayText(room) }}</span></td>
          <td class="b-service-types__end">
            <button
              v-if="editable"
              type="button"
              class="sd-modern-icon-button b-service-types__remove"
              :aria-label="p('remove_type')"
              :title="p('remove_type')"
              @click="$emit('remove', room.id)"
            >
              <v-icon icon="delete_outline" size="17" aria-hidden="true" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-else-if="rooms.length" class="b-service-types__stack">
      <div v-for="(room, index) in rooms" :key="room.id" class="b-service-types__card">
        <div class="b-service-types__name">
          <span class="b-service-types__marker" :style="{ background: color(index) }" aria-hidden="true"></span>
          <span class="b-service-types__box">
            <input
              :ref="(element) => setInput(room.id, element)"
              :value="room.title"
              type="text"
              maxlength="120"
              :aria-label="p('th_name')"
              :placeholder="p('untitled', { number: n(index + 1) })"
              :aria-invalid="!room.title.trim()"
              :disabled="!editable"
              required
              @input="$emit('change', room.id, 'title', $event.target.value)"
            >
          </span>
          <button
            v-if="editable"
            type="button"
            class="sd-modern-icon-button b-service-types__remove"
            :aria-label="p('remove_type')"
            :title="p('remove_type')"
            @click="$emit('remove', room.id)"
          >
            <v-icon icon="delete_outline" size="17" aria-hidden="true" />
          </button>
        </div>
        <div class="b-service-types__pair">
          <label>
            <span class="b-service-types__cap">{{ p('th_units_' + unit) }}</span>
            <span class="b-service-types__box b-service-types__box--units">
              <input
                :value="room.capacity"
                type="number"
                min="0"
                :max="maxUnits"
                step="1"
                inputmode="numeric"
                dir="ltr"
                :aria-invalid="!countValid(room.capacity)"
                :disabled="!editable"
                required
                @input="$emit('change', room.id, 'capacity', numberOf($event.target))"
              >
            </span>
          </label>
          <label>
            <span class="b-service-types__cap">{{ p('th_extra_' + unit) }}</span>
            <span class="b-service-types__box b-service-types__box--price">
              <span v-if="currencySymbol" aria-hidden="true">{{ currencySymbol }}</span>
              <input
                :value="room.price ?? ''"
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                dir="ltr"
                :placeholder="n(0)"
                :aria-invalid="!priceValid(room.price)"
                :disabled="!editable"
                @input="$emit('change', room.id, 'price', numberOf($event.target))"
              >
              <span v-if="unit !== 'night'" aria-hidden="true">{{ p('suffix_' + unit) }}</span>
            </span>
          </label>
        </div>
        <div class="b-service-types__facts">
          <span>{{ p('th_exceptions') }}: <b>{{ exceptionDays(room) ? countLabel(exceptionDays(room)) : p('none') }}</b></span>
          <span>{{ todayLabel }}: <b>{{ todayText(room) }}</b></span>
        </div>
      </div>
    </div>

    <p v-else class="b-service-types__empty">{{ p(rental ? 'no_rental_types' : 'no_room_types') }}</p>

    <div class="b-service-types__confirm">
      <v-icon :icon="approval === 'automatic' ? 'bolt' : 'verified_user'" size="17" aria-hidden="true" />
      <span>
        <b>{{ p('confirmation') }}: {{ p(approval === 'automatic' ? 'automatic' : 'manual') }}</b>
        <span> — {{ p(approval === 'automatic' ? 'automatic_help' : rental ? 'manual_help_items' : 'manual_help_rooms') }}</span>
      </span>
      <button type="button" class="b-service-types__link" @click="$emit('confirmation')">
        {{ p('change_confirmation') }}
        <v-icon :icon="getCurrentLanguage().dir === 'rtl' ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { MAX_TYPES, MAX_UNITS, slotDate, typeColor } from "./service-capacity-planner";

export default {
  name: "BProductServiceCapacityTypes",
  emits: ["add", "remove", "change", "confirmation"],
  props: {
    rooms: { type: Array, required: true },
    /** night (booking), day (daily rental) or hour (hourly rental). */
    unit: { type: String, default: "night" },
    rental: Boolean,
    currency: { type: String, default: null },
    /** Units left per type today: `{ [id]: { left, limit } }`, or null while unknown. */
    today: { type: Object, default: null },
    todayLabel: { type: String, required: true },
    approval: { type: String, default: "manual" },
    editable: Boolean,
    narrow: Boolean,
  },
  data: () => ({ maxTypes: MAX_TYPES, maxUnits: MAX_UNITS, inputs: {} as Record<string, HTMLInputElement> }),
  computed: {
    numberFormat() { return new Intl.NumberFormat(this.getCurrentLanguage().full_locale); },
    currencySymbol() {
      if (!this.currency) return "";
      try {
        return new Intl.NumberFormat(this.getCurrentLanguage().full_locale, { style: "currency", currency: this.currency })
          .formatToParts(0).find((part) => part.type === "currency")?.value ?? this.currency;
      } catch {
        return this.currency;
      }
    },
  },
  methods: {
    p(key: string, values: Record<string, unknown> = {}, plural?: number) {
      return plural === undefined ? this.$t(`service_design.refined.planner.${key}`, values)
        : this.$t(`service_design.refined.planner.${key}`, values, plural);
    },
    n(value: number) { return this.numberFormat.format(value); },
    color: typeColor,
    setInput(id: string, element: HTMLInputElement | null) {
      if (element) this.inputs[id] = element;
      else delete this.inputs[id];
    },
    /** Focus a type's name field, used right after adding a type. */
    focusType(id: string) { this.inputs[id]?.focus(); },
    numberOf(target: HTMLInputElement) { return target.value === "" ? "" : target.valueAsNumber; },
    countValid(value: unknown) { return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_UNITS; },
    priceValid(value: unknown) { return value === "" || value == null || typeof value === "number" && Number.isFinite(value) && value >= 0; },
    exceptionDays(room: { overrides?: Record<string, number> }) {
      return new Set(Object.keys(room.overrides ?? {}).map(slotDate)).size;
    },
    countLabel(count: number) { return this.p(this.unit === "night" ? "nights" : "days", { count: this.n(count) }, count); },
    todayText(room: { id: string }) {
      const value = this.today?.[room.id];
      if (!value) return "—";
      if (value.limit <= 0) return this.p("closed");
      return this.p("left", { left: this.n(value.left), total: this.n(value.limit) });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-types {
  min-width: 0;

  h3 { margin: 0; font-size: 14px; font-weight: 600; line-height: 21px; }
  p { margin: 2px 0 0; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }

  &__group {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-end: 12px;
    > div:first-child { flex: 1 1 240px; min-width: 0; }
  }
  &__actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    > span { font-size: 12px; color: var(--sd-modern-muted); }
  }

  &__table {
    inline-size: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    th {
      padding: 8px 10px;
      text-align: start;
      font-size: 10px;
      font-weight: 400;
      letter-spacing: 0.65px;
      text-transform: uppercase;
      line-height: 15px;
      color: var(--sd-modern-muted);
      white-space: nowrap;
      border-block-end: 1px solid var(--sd-modern-border);
    }
    td {
      padding: 9px 10px;
      font-size: 13px;
      line-height: 19px;
      vertical-align: middle;
      border-block-end: 1px solid var(--sd-modern-border);
    }
  }

  &__name { display: flex; align-items: center; gap: 10px; min-width: 0; }
  &__marker { flex: none; inline-size: 4px; block-size: 26px; border-radius: 2px; }
  &__box {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 auto;
    min-inline-size: 0;
    inline-size: 100%;
    block-size: 36px;
    padding-inline: 10px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
    border-radius: 9px;
    background: rgb(var(--v-theme-surface));
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    &:focus-within { border: 2px solid rgb(var(--v-theme-primary)); padding-inline: 9px; }
    &:has(input[aria-invalid="true"]:not(:placeholder-shown)) { border-color: rgb(var(--v-theme-error)); }
    > span { color: var(--sd-modern-muted); white-space: nowrap; }
    > input {
      flex: 1;
      min-inline-size: 0;
      inline-size: 100%;
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      appearance: textfield;
      &::-webkit-inner-spin-button, &::-webkit-outer-spin-button { appearance: none; margin: 0; }
      &::placeholder { color: rgba(var(--v-theme-on-surface), 0.45); }
    }
  }
  &__box--units { max-inline-size: 104px; > input { text-align: center; } }
  &__box--price { max-inline-size: 132px; }
  // Amounts are typed left-to-right; in RTL pages they still sit at the start of the box (approved RTL board).
  &--rtl &__box--price > input { text-align: right; }
  &__exceptions { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }
  &__dot { flex: none; inline-size: 6px; block-size: 6px; border-radius: 50%; background: rgb(var(--v-theme-primary)); }
  &__muted { color: var(--sd-modern-muted); }
  &__left { font-variant-numeric: tabular-nums; white-space: nowrap; }
  &__end { text-align: end; }
  &__remove { --sd-modern-icon-button-size: 32px; }

  &__stack { display: grid; gap: 10px; }
  &__card {
    display: grid;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    .b-service-types__remove { --sd-modern-icon-button-size: 44px; }
    // Approved phone board: 36px fields beside a 44px remove button.
    .b-service-types__box { max-inline-size: none; }
  }
  &__pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    > label { display: grid; gap: 3px; min-width: 0; }
  }
  &__cap {
    font-size: 10px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    line-height: 15px;
    color: var(--sd-modern-muted);
  }
  &__facts {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-size: 12px;
    line-height: 18px;
    color: var(--sd-modern-muted);
    b { font-weight: 500; color: rgb(var(--v-theme-on-surface)); }
  }
  &__empty {
    padding: 14px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 12px;
    text-align: center;
  }

  &__confirm {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    margin-block-start: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    font-size: 13px;
    line-height: 20px;
    > .v-icon { color: var(--sd-modern-muted); }
    > span { flex: 1 1 320px; min-width: 0; }
    b { font-weight: 600; }
    > span > span { color: var(--sd-modern-muted); }
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 32px;
    padding-inline: 10px;
    border-radius: 9px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    &:hover { background: rgba(var(--v-theme-primary), 0.06); }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
}
</style>
