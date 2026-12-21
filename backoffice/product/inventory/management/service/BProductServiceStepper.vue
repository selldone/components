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

<!-- A whole-number (or thousandths) stepper with 44px touch targets on coarse pointers. -->
<template>
  <span
    class="b-service-stepper"
    :class="{ 'b-service-stepper--small': small, 'b-service-stepper--invalid': invalid }"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      :aria-label="$t('service_design.refined.planner.step_decrease', { field: label })"
      :disabled="disabled || !valid || current <= min"
      @click="step(-1)"
    >
      <v-icon icon="remove" size="16" aria-hidden="true" />
    </button>
    <input
      :id="inputId"
      :value="modelValue"
      type="number"
      :min="min"
      :max="max"
      :step="decimals ? 0.001 : 1"
      :inputmode="decimals ? 'decimal' : 'numeric'"
      :disabled="disabled"
      :aria-label="label"
      :aria-invalid="invalid"
      dir="ltr"
      @input="input($event.target)"
      @keydown.up.prevent="step(1)"
      @keydown.down.prevent="step(-1)"
    >
    <button
      type="button"
      :aria-label="$t('service_design.refined.planner.step_increase', { field: label })"
      :disabled="disabled || !valid || max != null && current >= max"
      @click="step(1)"
    >
      <v-icon icon="add" size="16" aria-hidden="true" />
    </button>
  </span>
</template>

<script lang="ts">
export default {
  name: "BProductServiceStepper",
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: [Number, String], default: "" },
    label: { type: String, required: true },
    inputId: { type: String, default: undefined },
    min: { type: Number, default: 0 },
    max: { type: Number, default: undefined },
    decimals: Boolean,
    disabled: Boolean,
    small: Boolean,
  },
  computed: {
    current() { return Number(this.modelValue); },
    valid() {
      const value = this.current;
      return this.modelValue !== "" && Number.isFinite(value) && value >= this.min && (this.max == null || value <= this.max) &&
        value === Number(value.toFixed(this.decimals ? 3 : 0));
    },
    invalid() { return this.modelValue !== "" && !this.valid; },
  },
  methods: {
    input(target: HTMLInputElement) {
      this.$emit("update:modelValue", target.value === "" ? "" : target.valueAsNumber);
    },
    step(delta: number) {
      if (this.disabled || !this.valid) return;
      const next = Math.min(this.max ?? Infinity, Math.max(this.min, this.current + delta));
      this.$emit("update:modelValue", Number(next.toFixed(this.decimals ? 3 : 0)));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-stepper {
  display: inline-grid;
  grid-template-columns: 40px minmax(0, 1fr) 40px;
  align-items: stretch;
  inline-size: 132px;
  block-size: 40px;
  flex: none;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 10px;
  background: rgb(var(--v-theme-surface));

  &:focus-within { border-color: rgb(var(--v-theme-primary)); }
  &--invalid { border-color: rgb(var(--v-theme-error)); }
  &--small { grid-template-columns: 36px minmax(0, 1fr) 36px; inline-size: 120px; block-size: 36px; }

  > button {
    display: grid;
    place-items: center;
    border-radius: 9px;
    color: rgb(var(--v-theme-on-surface));
    &:hover:enabled { background: rgba(var(--v-theme-on-surface), 0.06); }
    &:disabled { opacity: 0.4; }
  }

  > input {
    min-inline-size: 0;
    inline-size: 100%;
    border: 0;
    background: transparent;
    color: inherit;
    text-align: center;
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    appearance: textfield;
    &::-webkit-inner-spin-button, &::-webkit-outer-spin-button { appearance: none; margin: 0; }
  }

  :is(button, input):focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }

  @media (pointer: coarse) {
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    block-size: 44px;
  }
}
</style>
