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

<!-- Request rules: the service time zone, and the arrival and departure times of stays and daily rentals. -->
<template>
  <section class="sd-modern-widget b-svc-card b-svc-rules">
    <header class="b-svc-head">
      <div class="b-svc-head__title">
        <v-icon icon="tune" size="18" aria-hidden="true" />
        <div>
          <h2>{{ tr('request_rules') }}</h2>
          <p>{{ c('rules_sub_' + kind) }}</p>
        </div>
      </div>
      <span v-if="localTime" class="b-svc-count">{{ c('local_time', { time: localTime }) }}</span>
    </header>

    <v-autocomplete
      ref="timezone"
      :model-value="timezone"
      :items="timezones"
      :custom-filter="serviceTimezoneFilter"
      :disabled="disabled"
      :label="tr('timezone')"
      :placeholder="kind === 'reserve' ? c('zone_placeholder') : undefined"
      :hint="c('zone_hint_' + kind)"
      persistent-hint
      persistent-placeholder
      clearable
      prepend-inner-icon="public"
      variant="underlined"
      class="sd-modern-underlined-field b-svc-rules__zone"
      @update:model-value="$emit('update:timezone', $event || null)"
    />

    <template v-if="kind === 'booking' || kind === 'rental'">
      <div class="b-svc-fields b-svc-rules__times">
        <label v-for="field in ['checkin', 'checkout']" :key="field" class="b-svc-field">
          <span>{{ tr(timeKey(field)) }}</span>
          <span class="b-svc-field__control">
            <v-icon icon="schedule" size="17" aria-hidden="true" />
            <!-- A 24-hour list keeps the same clock in every browser locale (approved canvas). -->
            <select :value="timeValue(field === 'checkin' ? checkin : checkout)" :disabled="disabled" required @change="$emit('time', field, $event.target.value)">
              <option value="" disabled hidden>—</option>
              <option v-for="time in timeChoices(field === 'checkin' ? checkin : checkout)" :key="time" :value="time">{{ time }}</option>
            </select>
          </span>
        </label>
      </div>
      <div class="b-svc-line b-svc-rules__line" aria-hidden="true">
        <span><span>{{ c(kind === 'booking' ? 'arrive_from' : 'pickup_from') }}</span><b>{{ timeValue(checkin) || '—' }}</b></span>
        <span class="b-svc-line__mid"><i></i><span><v-icon :icon="kind === 'booking' ? 'dark_mode' : 'key'" size="14" />{{ c(kind === 'booking' ? 'nights' : 'rental_days') }}</span><i></i></span>
        <span><span>{{ c(kind === 'booking' ? 'leave_by' : 'return_by') }}</span><b>{{ timeValue(checkout) || '—' }}</b></span>
      </div>
    </template>

    <div v-if="kind === 'hourly'" class="b-svc-notice b-svc-rules__notice">
      <v-icon icon="schedule" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ c('hourly_notice_start') }}<b>{{ c('hourly_notice_bold') }}</b>{{ c('hourly_notice_end') }}</span>
    </div>
    <div v-if="kind === 'reserve' && timezone" class="b-svc-notice b-svc-rules__notice">
      <v-icon icon="event_available" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ c('reserve_notice') }}</span>
      <button type="button" class="b-svc-text" @click="$emit('weekly')">
        {{ c('edit_weekly') }}<v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<script lang="ts">
import { serviceTimezoneFilter } from "@selldone/core-js/utils/date/service-timezones";
export default {
  name: "BProductServiceRulesCard",
  emits: ["update:timezone", "time", "weekly"],
  props: {
    /** booking, rental (by the day), hourly (rental by the hour) or reserve (weekly hours). */
    kind: { type: String, required: true },
    timezone: { type: String, default: null },
    timezones: { type: Array, default: () => [] },
    checkin: { type: Object, default: null },
    checkout: { type: Object, default: null },
    disabled: Boolean,
  },
  data: () => ({ now: Date.now(), timer: null as ReturnType<typeof setInterval> | null }),
  computed: {
    rtl() { return this.getCurrentLanguage().dir === "rtl"; },
    localTime() {
      if (!this.timezone) return "";
      try {
        return new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, { timeZone: this.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
          .format(this.now);
      } catch {
        return "";
      }
    },
  },
  mounted() { this.timer = setInterval(() => { this.now = Date.now(); }, 30000); },
  beforeUnmount() { if (this.timer !== null) clearInterval(this.timer); },
  methods: {
    serviceTimezoneFilter,
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string, values: Record<string, unknown> = {}) { return this.$t("service_design.refined.config." + key, values); },
    timeKey(field: string) {
      if (this.kind === "rental") return field === "checkin" ? "pickup" : "return";
      return field;
    },
    timeValue(value) {
      const hour = Number(value?.HH);
      const minute = Number(value?.mm);
      if (value?.HH == null || value?.mm == null || !Number.isInteger(hour) || !Number.isInteger(minute)) return "";
      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    },
    // Quarter-hour choices; a saved value off that grid stays selectable.
    timeChoices(value) {
      const times = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);
      const saved = this.timeValue(value);
      return saved && !times.includes(saved) ? [...times, saved].sort() : times;
    },
    focus() { (this.$refs.timezone as { focus?: () => void } | undefined)?.focus?.(); },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-rules {
  &__zone {
    max-inline-size: min(448px, 100%);
    // Approved canvas: a muted 12px label and hint; touch screens keep Vuetify's always-visible clear button, kept quiet.
    :deep(.v-field:not(.v-field--focused) .v-label) { color: var(--sd-modern-muted); font-weight: 400; opacity: 1; }
    :deep(.v-messages) { color: var(--sd-modern-muted); opacity: 1; }
    :deep(.v-field__clearable .v-icon) { font-size: 18px; opacity: 0.45; }
  }
  &__times { margin-block-start: 16px; }
  &__line { margin-block-start: 14px; }
  &__notice { margin-block-start: 14px; }
}
</style>
