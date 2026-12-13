<template>
  <v-bottom-sheet
    :model-value="modelValue"
    :persistent="busy"
    :aria-label="text('title')"
    max-width="548"
    scrollable
    content-class="rounded-t-xl overflow-hidden"
    @update:model-value="!busy && $emit('update:modelValue', $event)"
  >
    <v-card
      class="sd-modern-widget b-capture text-start"
      :class="{ 'b-capture--inverted': USER()?.preferences?.dark }"
      :aria-busy="busy"
    >
      <div class="b-capture__grip" aria-hidden="true" />
      <header class="b-capture__header">
        <div class="b-capture__identity">
          <h2>{{ text('title') }}</h2>
          <button
            type="button"
            class="b-capture__details"
            :disabled="!payment.unique_id"
            :aria-expanded="payment.unique_id ? showReference : undefined"
            @click="showReference = !showReference"
          >
            <img v-if="gateway.icon" :src="getShopImagePath(gateway.icon)" width="17" height="17" alt="" />
            <strong>{{ gateway.name || gateway.code }}</strong>
            <bdi v-if="payment.card?.last4" dir="ltr">
              {{ payment.card.brand }} •••• {{ payment.card.last4 }}
            </bdi>
            <span v-if="payment.livemode != null" class="sd-modern-status sd-modern-status--plain">
              <span class="sd-modern-status__dot" :class="payment.livemode ? 'sd-modern-status__dot--success' : 'sd-modern-status__dot--warning'" />
              {{ $t(payment.livemode ? 'shop_gateway.transactions.live_mode' : 'shop_gateway.transactions.test_mode') }}
            </span>
            <v-icon v-if="payment.unique_id" size="16" aria-hidden="true">{{ showReference ? 'expand_less' : 'expand_more' }}</v-icon>
          </button>
        </div>
        <v-btn icon variant="text" class="sd-modern-icon-button" :aria-label="$t('global.actions.close')" :disabled="busy" @click="close">
          <v-icon size="18" aria-hidden="true">close</v-icon>
          <v-tooltip activator="parent" location="top" open-on-focus :persistent="false" content-class="sd-modern-tooltip text-start">
            {{ $t('global.actions.close') }}
          </v-tooltip>
        </v-btn>
      </header>

      <v-card-text class="b-capture__body">
        <div v-if="showReference" class="b-capture__reference">
          {{ text('reference') }} <bdi dir="ltr">{{ payment.unique_id }}</bdi>
        </div>
        <div class="b-capture__editor">
          <div class="b-capture__main">
            <label class="b-capture__field">
              {{ text('amount') }}
              <span dir="ltr" class="b-capture__entry" :class="{ 'is-invalid': !valid, 'is-long': draft.length > 7 }">
                <span v-if="unit?.unicode" aria-hidden="true">{{ unit.unicode }}</span>
                <input
                  :value="draft"
                  :aria-invalid="!valid"
                  :aria-label="text('amount') + ' (' + payment.currency + ')'"
                  :aria-describedby="valid ? undefined : errorId"
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  spellcheck="false"
                  :disabled="busy"
                  required
                  @input="edit($event.target.value)"
                  @focus="$event.target.select()"
                  @blur="formatDraft"
                  @keydown.enter.prevent="$event.target.blur()"
                />
                <span class="b-capture__unit">{{ payment.currency }}</span>
              </span>
            </label>
            <div class="b-capture__presets" role="group" :aria-label="text('presets')">
              <button
                v-for="share in [25, 50, 75, 100]"
                :key="share"
                type="button"
                :disabled="busy || !preset(share)"
                :aria-pressed="valid && amount === preset(share)"
                @click="edit(decimal(preset(share)))"
              >
                {{ share === 100 ? text('full') : share + '%' }}
              </button>
            </div>
          </div>

          <div class="b-capture__dial" dir="ltr" aria-hidden="true">
            <svg viewBox="0 0 164 164" focusable="false" fill="none">
              <g transform="rotate(-90 82 82)">
                <circle cx="82" cy="82" r="63" stroke-width="12" class="rail" />
                <circle cx="82" cy="82" r="63" stroke-width="12" pathLength="100" class="arc" :stroke-dasharray="Math.min(100, percent) + ' 100'" />
                <circle cx="82" cy="82" r="76" stroke-width="4" pathLength="200" stroke-dasharray=".46 3.54" class="ticks" />
                <circle cx="82" cy="82" r="77" stroke-width="7" pathLength="200" stroke-dasharray=".68 19.32" class="major" />
                <circle cx="82" cy="82" r="76" stroke-width="7" pathLength="100" class="extra" :stroke-dasharray="Math.min(100, Math.max(0, percent - 100)) + ' 100'" />
                <g
                  class="needle"
                  :class="{ 'is-over': over }"
                  :style="{ transform: 'rotate(' + Math.min(200, percent) * 3.6 + 'deg) translateX(' + (over ? 13 : 0) + 'px)', opacity: valid ? 1 : 0 }"
                >
                  <circle cx="145" cy="82" r="8" fill="currentColor" stroke="var(--paper)" stroke-width="2" />
                  <circle cx="145" cy="82" r="3" fill="var(--paper)" />
                </g>
              </g>
            </svg>
            <div class="b-capture__center">
              <bdi :class="{ 'is-long': percentLabel.length > 5 }">{{ percentLabel }}</bdi>
              <span dir="auto">{{ text(state) }}</span>
            </div>
          </div>
        </div>
        <div v-if="!valid" :id="errorId" class="b-capture__error" role="alert">
          <v-icon size="18" color="error" aria-hidden="true">error_outline</v-icon>
          {{ text(errorKey, { currency: payment.currency, digits }) }}
        </div>
        <div class="b-capture__totals" aria-live="polite" aria-atomic="true">
          <div>
            <span><v-icon size="16" aria-hidden="true">lock_outline</v-icon>{{ text('authorized') }}</span>
            <bdi dir="ltr">{{ money(authorized) }}</bdi>
          </div>
          <div>
            <span>
              <v-icon size="16" :color="over ? 'warning' : undefined" aria-hidden="true">{{ over ? 'trending_up' : state === 'less' ? 'undo' : 'drag_handle' }}</v-icon>
              {{ text(!valid ? 'difference' : over ? 'extra' : stripe ? 'release_stripe' : 'release') }}
            </span>
            <bdi dir="ltr">{{ valid ? money(difference) : '—' }}</bdi>
          </div>
          <span v-if="valid" class="d-sr-only">{{ text('ratio', { percent: percentLabel }) }}</span>
        </div>
        <div class="sd-modern-notice b-capture__notice" role="status">
          <v-icon :color="over ? 'warning' : undefined" size="18" aria-hidden="true">{{ over ? 'warning_amber' : 'info_outline' }}</v-icon>
          <div class="sd-modern-notice__content">
            <strong>{{ text(over ? (stripe ? 'title_more_stripe' : 'title_more') : 'title_one') }}</strong>
            <p>{{ text(bodyKey, { authorized: money(authorized) }) }}</p>
          </div>
        </div>
        <label class="b-capture__verify">
          <input v-model="accepted" type="checkbox" :disabled="!valid || busy" />
          <span><v-icon v-if="accepted" size="16" aria-hidden="true">check</v-icon></span>
          {{ text(!valid ? 'review' : over ? 'extra_verify' : 'verify', { total: money(amount), extra: money(difference) }) }}
        </label>
      </v-card-text>

      <v-card-actions class="b-capture__actions">
        <v-btn variant="outlined" class="sd-modern-button" :disabled="busy" @click="close">{{ $t('global.actions.cancel') }}</v-btn>
        <v-btn
          class="sd-modern-button sd-modern-button--primary sd-modern-button--x-large b-capture__submit"
          color="primary"
          variant="flat"
          size="x-large"
          :disabled="!valid || !accepted || busy"
          :loading="busy"
          @click="submit"
        >
          <v-icon start aria-hidden="true">done_all</v-icon>
          {{ valid ? text('action', { total: money(amount) }) : text('title') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>
</template>

<script lang="ts">
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import { NumberHelper } from "@selldone/core-js/helper/number/NumberHelper";

export default {
  name: "BOrderPaymentCaptureSheet",
  props: {
    modelValue: Boolean,
    payment: { type: Object, required: true },
    busy: Boolean,
    bill: Boolean,
  },
  emits: ["update:modelValue", "capture"],
  data() {
    return { draft: "", accepted: false, showReference: false };
  },
  computed: {
    gateway() { return this.payment.gateway; },
    stripe() { return /^stripe(_|$)/i.test(this.gateway.code); },
    unit() {
      const unit = Currency[this.payment.currency];
      return unit && Number.isInteger(unit.floats) ? unit : null;
    },
    digits() { return this.unit?.floats; },
    errorId() { return "capture-error-" + this.payment.id; },
    authorized() {
      const value = Number(this.payment.amount);
      if (!this.unit || !Number.isFinite(value) || value <= 0) return null;
      const raw = value.toFixed(this.digits);
      return Number(raw) === value ? this.minorUnits(raw) : null;
    },
    normalized() { return NumberHelper.toEnglishDigits(this.draft).trim().replace("٫", "."); },
    amount() { return this.minorUnits(this.normalized); },
    valid() { return !!this.amount && !!this.authorized; },
    errorKey() {
      if (/^\d*\.\d+$/.test(this.normalized) && this.normalized.split(".")[1].length > this.digits) {
        return this.digits ? "amount_error_precision" : "amount_error_whole";
      }
      return "error";
    },
    state() {
      if (!this.valid) return "invalid";
      if (this.amount === this.authorized) return "exact";
      return this.amount > this.authorized ? "more" : "less";
    },
    over() { return this.state === "more"; },
    bodyKey() {
      if (!this.valid) return "invalid_body";
      const provider = this.stripe && this.state === "less" ? "_stripe" : "";
      return this.state + (this.bill ? "_bill" : "") + provider + "_body";
    },
    difference() { return Math.abs(this.authorized - this.amount); },
    percent() { return this.valid ? this.amount / this.authorized * 100 : 0; },
    percentLabel() {
      if (!this.valid) return "—";
      if (this.percent < 0.1) return "<0.1%";
      const rounded = Number(this.percent.toFixed(1));
      if (rounded === 100 && this.state !== "exact") return this.over ? ">100%" : "<100%";
      return this.percent > 999.9 ? ">999%" : rounded + "%";
    },
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(open) {
        if (!open) return;
        this.showReference = false;
        this.edit(this.authorized ? this.decimal(this.authorized) : "");
      },
    },
  },
  methods: {
    text(key: string, values = {}) { return this.$t("process_center.capture_sheet." + key, values); },
    // Validate the actual draft before rounding. A malformed amount must never become a different charge.
    minorUnits(raw: string) {
      if (!this.unit || !/^(?:\d+\.?\d*|\.\d+)$/.test(raw)) return null;
      const [whole, fraction = ""] = raw.split(".");
      if (fraction.length > this.digits) return null;
      const units = Number(whole + fraction.padEnd(this.digits, "0"));
      if (!Number.isSafeInteger(units) || units <= 0) return null;
      return Number(this.decimal(units).replace(".", "")) === units ? units : null;
    },
    decimal(units: number) { return (units / 10 ** this.digits).toFixed(this.digits); },
    money(units: number) {
      if (units == null || !this.unit) return "—";
      const value = (units / 10 ** this.digits).toLocaleString("en-US", {
        minimumFractionDigits: this.digits, maximumFractionDigits: this.digits,
      });
      return "\u2066" + (this.unit.unicode || this.payment.currency + " ") + value + "\u2069";
    },
    preset(share: number) {
      if (!this.authorized || share === 100) return this.authorized;
      const amount = Math.round(this.authorized * (share / 100));
      // With very small holds, a partial preset can round up to the entire charge.
      if (amount === this.authorized || (share !== 50 && amount === Math.round(this.authorized / 2))) return 0;
      return amount;
    },
    edit(raw: string) {
      this.accepted = false;
      this.draft = raw;
    },
    formatDraft() {
      if (this.valid) this.draft = this.decimal(this.amount);
    },
    close() {
      if (!this.busy) this.$emit("update:modelValue", false);
    },
    submit() {
      if (!this.modelValue || !this.valid || !this.accepted || this.busy) return;
      this.$emit("capture", Number(this.decimal(this.amount)));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-capture {
  --sd-modern-icon-button-size: 38px;
  --paper: rgb(var(--v-theme-surface));
  --ink: rgb(var(--v-theme-on-surface));
  --muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .68));
  --line: var(--sd-modern-border, rgba(var(--v-theme-on-surface), .12));
  --inset: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), .045));
  --accent: rgb(var(--v-theme-primary));
  --gutter: 24px;
  &.v-card { padding: 0; border: 0; border-radius: 24px 24px 0 0; }
  max-height: 94dvh;
  min-width: 0;
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: var(--sd-modern-font-body, 14px);
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;

  &__grip { margin: 10px auto 13px; width: 38px; height: 4px; flex: none; background: rgba(var(--v-theme-on-surface), .18); border-radius: 4px; }
  &__header { display: flex; flex: none; align-items: center; justify-content: space-between; gap: 8px; padding-inline: var(--gutter); }
  &__identity { min-width: 0; overflow-wrap: anywhere; }
  &__identity h2 { margin: 0; font-size: 22px; font-weight: 600; line-height: 1.32; letter-spacing: -.4px; }
  &__details, &__presets button, &__entry input { background: transparent; padding: 0; border: 0; appearance: none; font-family: inherit; }
  &__details { display: flex; min-height: 34px; align-items: center; gap: 4px 8px; flex-wrap: wrap; text-align: start; font-size: 13px; color: var(--muted); border-radius: 6px; }
  &__details strong { font-weight: 600; color: var(--ink); }
  &__details bdi { text-transform: capitalize; }
  &__details .sd-modern-status { gap: 5px; font-size: 13px; }
  &__body.v-card-text { padding: 0 var(--gutter); line-height: 1.5; font-size: inherit; letter-spacing: normal; }
  &__reference { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; font-size: 13px; color: var(--muted); }
  &__reference bdi { color: var(--ink); overflow-wrap: anywhere; user-select: all; }
  &__editor { display: grid; grid-template-columns: minmax(0, 1fr) 156px; align-items: center; gap: 34px; margin-block: 17px 22px; }
  &__main { min-width: 0; }
  &__field { display: block; font-size: 14px; font-weight: 500; color: var(--muted); }
  &__entry {
    display: flex;
    align-items: baseline;
    gap: 5px;
    font-size: 36px;
    font-weight: 400;
    line-height: 1.3;
    padding-block: 3px 6px;
    border-bottom: 1px solid rgba(var(--v-theme-on-surface), .28);
    &:focus-within { border-color: var(--accent); box-shadow: 0 1px var(--accent); }
    &.is-invalid { border-color: rgb(var(--v-theme-error)); box-shadow: 0 1px rgb(var(--v-theme-error)); }
    &.is-long { font-size: 22px; }
    input { width: 100%; min-width: 0; font: inherit; letter-spacing: -.02em; font-weight: 600; color: var(--ink); caret-color: var(--accent); text-align: left; font-variant-numeric: tabular-nums; outline: none; }
  }
  &__unit { font-size: 14px; font-weight: 500; align-self: center; }
  &__presets {
    display: flex;
    gap: 3px;
    padding: 3px;
    border-radius: 11px;
    margin-block-start: 12px;
    background: var(--inset);
    button { flex: 1; min-height: 32px; border-radius: 8px; color: var(--muted); font-size: 13px; font-weight: 500; }
    button[aria-pressed="true"] { color: var(--ink); background: var(--paper); box-shadow: 0 1px 5px rgba(var(--v-theme-on-surface), .16); }
    button:enabled:hover { color: var(--accent); }
    button:disabled { opacity: .6; }
  }
  &__dial {
    display: grid; place-items: center;
    svg { grid-area: 1/1; display: block; width: 100%; aspect-ratio: 1; }
    .rail { stroke: rgba(var(--v-theme-on-surface), .09); }
    .ticks { stroke: rgba(var(--v-theme-on-surface), .3); }
    .major { stroke: var(--muted); }
    .arc { stroke: var(--accent); }
    .extra { stroke: rgb(var(--v-theme-warning)); }
    .needle { color: var(--accent); transform-origin: 82px 82px; }
    .needle.is-over { color: rgb(var(--v-theme-warning)); }
    @media (prefers-reduced-motion: no-preference) {
      .arc, .extra { transition: stroke-dasharray .44s cubic-bezier(.22,.7,.25,1); }
      .needle { transition: transform .44s cubic-bezier(.22,.7,.25,1), opacity .14s; }
    }
  }
  &__center {
    grid-area: 1/1;
    display: grid;
    justify-items: center;
    gap: 2px;
    bdi { font-size: 26px; font-weight: 600; line-height: 1.16; letter-spacing: -.7px; }
    bdi.is-long { font-size: 19px; }
    span { color: var(--muted); font-size: 12px; font-weight: 500; }
  }
  &__error { display: flex; gap: 7px; align-items: flex-start; font-size: 13px; margin-block: -8px 15px; }
  &__totals {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-block-end: 18px;
    > div { display: grid; align-content: space-between; gap: 3px; }
    > div + div { border-inline-start: 1px solid var(--line); padding-inline-start: var(--gutter); }
    > div > span { display: flex; align-items: center; gap: 7px; color: var(--muted); font-size: 13px; }
    bdi { font-size: 19px; font-weight: 600; justify-self: start; letter-spacing: -.25px; overflow-wrap: anywhere; }
  }
  &__notice.sd-modern-notice { display: flex; gap: 10px; padding: 13px 15px; border-radius: 13px; background: var(--inset); line-height: 1.55; }
  &__notice strong { display: block; font-size: 14px; font-weight: 600; }
  &__notice p { margin: 3px 0 0; color: var(--muted); font-size: 13px; line-height: 1.55; }
  &__verify {
    display: flex; align-items: center; gap: 12px; min-height: 60px; padding-block: 8px; margin-block: 5px; cursor: pointer; position: relative; font-size: 14px; font-weight: 500;
    input { position: absolute; opacity: 0; height: 22px; width: 22px; cursor: inherit; }
    > span { display: grid; place-items: center; flex: 0 0 22px; height: 22px; border: 1.5px solid var(--muted); border-radius: 50%; }
    input:checked + span { background: var(--accent); border-color: var(--accent); color: rgb(var(--v-theme-on-primary)); }
    &:has(input:disabled) { cursor: default; color: var(--muted); }
  }
  &__presets button:focus-visible, &__details:focus-visible, &__verify input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 3px; }
  &__actions { gap: 12px; padding: 14px var(--gutter) max(18px, env(safe-area-inset-bottom)); border-block-start: 1px solid var(--line); }
  &__actions > .v-btn { margin-inline: 0; border-radius: 11px; }
  &__actions > .v-btn:first-child { padding-inline: 22px; min-height: 44px; border-color: var(--line); }
  &__submit { flex: 1; min-width: 0; }
  &__submit :deep(.v-btn__content) { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
  // The sheet is teleported outside the order window's Smart invert boundary.
  &--inverted {
    filter: invert(1);
    img, .sd-modern-status__dot, .arc, .extra, .needle, .b-capture__verify input:checked + span,
    .text-warning, .text-error,
    .b-capture__submit:not(.v-btn--disabled) { filter: invert(1); }
    .needle { --paper: rgb(var(--v-theme-on-surface)); }
  }
  @media (max-width: 500px) {
    --gutter: 18px;
    &__editor { gap: 16px; grid-template-columns: minmax(0, 1fr) 126px; }
    &__center bdi { font-size: 21px; }
    &__center bdi.is-long { font-size: 15px; }
    &__entry { font-size: 29px; }
    &__entry.is-long { font-size: 18px; }
    &__actions > .v-btn:first-child { padding-inline: 16px; }
    &__actions > .b-capture__submit { padding-inline: 12px; }
  }
  @media (pointer: coarse), (max-width: 600px) {
    --sd-modern-icon-button-size: 44px;
    &__details, &__presets button { min-height: 44px; }
  }
  @media (max-width: 410px) {
    &__identity h2 { font-size: 20px; }
    &__editor { grid-template-columns: minmax(0, 1fr) 113px; gap: 8px 12px; margin-block: 12px 18px; }
    &__main { display: contents; }
    &__dial { grid-row: 1; grid-column: 2; }
    &__presets { grid-column: 1/-1; margin-block-start: 0; }
    &__center bdi { font-size: 19px; }
    &__center span { font-size: 11px; }
    &__entry.is-long { font-size: 16px; }
    &__details, &__details .sd-modern-status { font-size: 12px; gap: 4px; }
    &__totals bdi { font-size: 17px; }
    &__totals > div > span { gap: 5px; font-size: 12px; }
    &__notice.sd-modern-notice { padding: 12px; gap: 8px; }
    &__actions { gap: 9px; }
  }
  @media (max-width: 350px) {
    --gutter: 14px;
    &__entry { font-size: 25px; }
    &__actions > .v-btn:first-child { padding-inline: 12px; }
    &__actions > .b-capture__submit { padding-inline: 8px; font-size: 14px; }
  }
}
</style>
