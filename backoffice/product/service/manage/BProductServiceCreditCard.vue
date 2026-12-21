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

<!-- Usage credit: the units a customer receives with each purchase. The merchant's integration uses them. -->
<template>
  <section class="sd-modern-widget b-svc-card">
    <header class="b-svc-head">
      <div class="b-svc-head__title">
        <v-icon icon="bolt" size="18" aria-hidden="true" />
        <div>
          <h2>{{ c('credit_title') }}</h2>
          <p>{{ c('credit_sub') }}</p>
        </div>
      </div>
    </header>
    <div class="b-svc-fields b-svc-fields--one">
      <label class="b-svc-field">
        <span>{{ tr('initial_credit') }}</span>
        <span class="b-svc-field__control">
          <input type="number" inputmode="numeric" min="0" max="2147483647" step="1" :value="modelValue ?? ''" :disabled="disabled" @input="set($event.target.value)">
          <span class="b-svc-field__affix b-svc-field__affix--end">{{ tr('units') }}</span>
        </span>
        <span class="b-svc-field__hint">{{ c('credit_hint') }}</span>
      </label>
    </div>
    <div v-if="units > 0" class="b-svc-line b-svc-line--wide b-svc-line--small b-svc-credit__line" aria-hidden="true">
      <span><span>{{ c('on_purchase') }}</span><b>{{ c('units_count', { count: $n(units) }, units) }}</b></span>
      <span class="b-svc-credit__bar"><span v-for="index in 20" :key="index" :class="{ 'is-on': index <= 13 }"></span></span>
      <span><span>{{ c('after_use') }}</span><b>{{ c('left_count', { count: $n(left) }) }}</b></span>
    </div>
    <div class="b-svc-notice b-svc-credit__notice">
      <v-icon icon="code" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ c('credit_notice_start') }}<b>{{ c('credit_notice_bold') }}</b>{{ c('credit_notice_end') }}</span>
    </div>
  </section>
</template>

<script lang="ts">
export default {
  name: "BProductServiceCreditCard",
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: [Number, String], default: null },
    disabled: Boolean,
  },
  computed: {
    units() {
      const value = Number(this.modelValue);
      return Number.isInteger(value) && value > 0 ? value : 0;
    },
    /** An example balance after some use: the bar shows 13 of 20 parts left. */
    left() { return Math.round(this.units * 0.65); },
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
  },
};
</script>

<style lang="scss" scoped>
.b-svc-credit {
  &__line { margin-block-start: 14px; }
  &__bar {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(20, minmax(0, 1fr));
    gap: 2px;
    > span { block-size: 14px; border-radius: 3px; background: rgba(var(--v-theme-on-surface), 0.12); }
    > span.is-on { background: rgb(var(--v-theme-primary)); }
  }
  &__notice { margin-block-start: 14px; }
}
</style>
