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

<!-- Service subscription: how many days one purchase covers. Selldone records the period; nothing renews. -->
<template>
  <section class="sd-modern-widget b-svc-card">
    <header class="b-svc-head">
      <div class="b-svc-head__title">
        <v-icon icon="timer" size="18" aria-hidden="true" />
        <div>
          <h2>{{ tr('duration_title') }}</h2>
          <p>{{ c('duration_sub') }}</p>
        </div>
      </div>
    </header>
    <div class="b-svc-duration__row">
      <label class="b-svc-field b-svc-duration__field">
        <span>{{ c('duration') }}</span>
        <span class="b-svc-field__control">
          <input type="number" inputmode="numeric" min="1" max="36500" step="1" :value="modelValue ?? ''" :disabled="disabled" @input="set($event.target.value)">
          <span class="b-svc-field__affix b-svc-field__affix--end">{{ tr('days') }}</span>
        </span>
        <span class="b-svc-field__hint">{{ c('duration_hint') }}</span>
      </label>
      <div class="b-svc-duration__presets" role="group" :aria-label="c('common_durations')">
        <button
          v-for="days in presets"
          :key="days"
          type="button"
          :aria-pressed="modelValue === days"
          :disabled="disabled"
          @click="$emit('update:modelValue', days)"
        >{{ c('preset_' + days) }}</button>
      </div>
    </div>
    <div v-if="until" class="b-svc-line b-svc-line--wide b-svc-line--small b-svc-duration__line" aria-hidden="true">
      <span><span>{{ c('bought') }}</span><b>{{ format(today) }}</b></span>
      <span class="b-svc-line__mid"><i></i><span><v-icon icon="timer" size="14" />{{ c('days_count', { count: $n(modelValue) }, modelValue) }}</span><i></i></span>
      <span><span>{{ c('covers_until') }}</span><b>{{ format(until) }}</b></span>
    </div>
    <div class="b-svc-notice b-svc-duration__notice">
      <v-icon icon="event_repeat" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ c('one_time_start') }}<b>{{ c('one_time_bold') }}</b>{{ c('one_time_end') }}</span>
    </div>
    <details class="b-svc-duration__details">
      <summary><v-icon icon="expand_more" size="15" aria-hidden="true" />{{ c('recurring_title') }}</summary>
      <p>{{ c('recurring_text') }}</p>
    </details>
  </section>
</template>

<script lang="ts">
export default {
  name: "BProductServiceDurationCard",
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: Number, default: null },
    disabled: Boolean,
  },
  data: () => ({ presets: [1, 7, 30, 90, 180, 365], today: new Date() }),
  computed: {
    until() {
      const days = this.modelValue;
      if (!Number.isInteger(days) || days < 1 || days > 36500) return null;
      const date = new Date(this.today);
      date.setDate(date.getDate() + days);
      return date;
    },
  },
  methods: {
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string, values: Record<string, unknown> = {}, plural?: number) {
      const path = "service_design.refined.config." + key;
      return plural === undefined ? this.$t(path, values) : this.$t(path, values, plural);
    },
    set(value: string) {
      const trimmed = value.trim();
      this.$emit("update:modelValue", trimmed === "" ? null : Number(trimmed));
    },
    format(date: Date) {
      const language = this.getCurrentLanguage();
      return new Intl.DateTimeFormat(language.full_locale, { calendar: language.calendar?.calendar === "persian" ? "persian" : "gregory", month: "short", day: "numeric", year: "numeric" })
        .format(date);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-duration {
  &__row { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 14px 22px; }
  &__field { inline-size: 176px; }
  &__presets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-block-end: 22px;
    > button {
      block-size: 34px;
      padding-inline: 12px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 9px;
      background: rgb(var(--v-theme-surface));
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      &[aria-pressed="true"] { border: 1.5px solid rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), 0.06); color: rgb(var(--v-theme-primary)); }
      &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
      @media (pointer: coarse) { block-size: 44px; }
    }
  }
  &__line { margin-block-start: 4px; }
  &__notice { margin-block-start: 14px; }
  &__details {
    margin-block-start: 12px;
    > summary {
      display: flex;
      align-items: center;
      gap: 8px;
      min-block-size: 36px;
      font-size: 13px;
      font-weight: 500;
      list-style: none;
      cursor: pointer;
      &::-webkit-details-marker { display: none; }
      > .v-icon { color: var(--sd-modern-muted); transition: transform 0.15s; }
    }
    &[open] > summary > .v-icon { transform: rotate(180deg); }
    > p { margin: 2px 0 0; padding-inline-start: 23px; font-size: 13px; line-height: 20px; color: var(--sd-modern-muted); }
  }
}
</style>
