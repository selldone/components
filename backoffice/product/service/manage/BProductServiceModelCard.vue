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

<!-- The service model card of Service configuration: the chosen model, what it brings, and the in-place picker. -->
<template>
  <section class="sd-modern-widget b-svc-card b-svc-card--model b-svc-model" :aria-labelledby="inputId + '-title'">
    <div class="b-svc-model__head">
      <span class="b-svc-model__tile" aria-hidden="true"><v-icon :icon="model ? meta(model.code).icon : 'tune'" size="23" /></span>
      <div class="b-svc-model__text">
        <span class="b-svc-cap">{{ tr('model') }}</span>
        <h2 :id="inputId + '-title'">
          {{ model ? title(model) : tr('choose_model') }}<span v-if="model && unit" class="b-svc-muted"> · {{ unit }}</span>
        </h2>
        <p>{{ model ? text(model) : tr('model_help') }}</p>
      </div>
      <b-product-service-model-picto v-if="model" :code="model.code" />
      <button
        v-if="model"
        ref="toggle"
        type="button"
        class="b-svc-button b-svc-button--38"
        :disabled="disabled"
        :aria-expanded="open"
        :aria-controls="open ? inputId + '-choices' : undefined"
        @click="$emit('toggle')"
      >
        {{ tr(open ? 'close_models' : 'change_model') }}
        <v-icon :icon="open ? 'expand_less' : 'expand_more'" size="15" aria-hidden="true" />
      </button>
    </div>
    <div v-if="model" class="b-svc-tags b-svc-model__tags">
      <span v-for="tag in meta(model.code).tags" :key="tag" class="b-svc-tag">{{ c('tags.' + tag) }}</span>
    </div>

    <template v-if="open">
      <hr v-if="model" class="b-svc-rule b-svc-rule--16">
      <div
        :id="inputId + '-choices'"
        ref="choices"
        class="b-svc-model__grid"
        role="radiogroup"
        :aria-label="tr('model')"
        @keydown.esc="$emit('toggle')"
      >
        <label
          v-for="item in models"
          :key="item.code"
          class="b-svc-choice b-svc-model__choice"
          :class="{ 'b-svc-choice--selected': item.code === code, 'b-svc-choice--disabled': disabled }"
        >
          <input
            type="radio"
            :name="inputId"
            :value="item.code"
            :checked="item.code === code"
            :disabled="disabled"
            :aria-labelledby="`${inputId}-${item.code}-label`"
            :aria-describedby="`${inputId}-${item.code}-description`"
            @change="$emit('select', item.code)"
          >
          <span class="b-svc-model__row">
            <span class="b-svc-choice__radio" aria-hidden="true"></span>
            <v-icon :icon="meta(item.code).icon" size="19" aria-hidden="true" />
            <span class="b-svc-choice__body">
              <span :id="`${inputId}-${item.code}-label`" class="b-svc-choice__title">{{ title(item) }}</span>
              <span :id="`${inputId}-${item.code}-description`" class="b-svc-choice__sub">{{ text(item) }}</span>
            </span>
            <b-product-service-model-picto :code="item.code" />
          </span>
          <span class="b-svc-tags b-svc-model__choice-tags">
            <span v-for="tag in meta(item.code).tags" :key="tag" class="b-svc-tag">{{ c('tags.' + tag) }}</span>
          </span>
        </label>
        <button type="button" class="b-svc-model__help" @click="$emit('guide')">
          <v-icon icon="alt_route" size="20" aria-hidden="true" />
          <span><b>{{ c('not_sure_title') }}</b><br><span>{{ c('not_sure_text') }}</span></span>
          <v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="16" aria-hidden="true" />
        </button>
      </div>
      <div v-if="model" class="b-svc-notice b-svc-model__notice" role="status">
        <v-icon icon="info_outline" size="17" aria-hidden="true" />
        <span class="b-svc-notice__text">
          {{ c('drafts') }} <b>{{ c('locked') }}</b>{{ c('locked_end') }}
          <b v-if="upcoming">{{ c('upcoming', { count: $n(upcoming) }, upcoming) }}</b>
          <template v-else-if="upcoming === 0">{{ c('upcoming_none') }}</template>
        </span>
      </div>
    </template>
  </section>
</template>

<script lang="ts">
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import BProductServiceModelPicto from "./BProductServiceModelPicto.vue";

/** Icon and capability tags of each built-in model. */
const META = {
  DEMAND: { icon: "build", tags: ["weekly_hours", "checklist", "hourly_capacity"] },
  BOOKING: { icon: "king_bed", tags: ["date_range", "checkin_checkout", "room_types", "checklist"] },
  APPOINTMENT: { icon: "event_available", tags: ["weekly_hours", "dated_hour", "hourly_capacity"] },
  RENTAL: { icon: "key", tags: ["day_or_hour", "deposit", "locations", "rental_types"] },
  SUBSCRIPTION: { icon: "timer", tags: ["duration"] },
  CHARGE: { icon: "bolt", tags: ["initial_units", "api"] },
  CUSTOM: { icon: "checklist", tags: ["checklist"] },
};

export default {
  name: "BProductServiceModelCard",
  components: { BProductServiceModelPicto },
  emits: ["toggle", "select", "guide"],
  props: {
    code: { type: String, default: null },
    open: Boolean,
    disabled: Boolean,
    /** "by the day" or "by the hour" for rentals. */
    unit: { type: String, default: "" },
    /** Upcoming reservations, or null while unknown. */
    upcoming: { type: Number, default: null },
    inputId: { type: String, required: true },
  },
  computed: {
    models() { return Object.values(ServiceTypes); },
    model() { return this.code && Object.hasOwn(ServiceTypes, this.code) ? ServiceTypes[this.code] : null; },
    rtl() { return this.getCurrentLanguage().dir === "rtl"; },
  },
  methods: {
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string, values: Record<string, unknown> = {}, plural?: number) {
      const path = "service_design.refined.config." + key;
      return plural === undefined ? this.$t(path, values) : this.$t(path, values, plural);
    },
    meta(code: string) { return META[code] ?? { icon: "tune", tags: [] }; },
    title(item) { return this.copy(item, "title") || item.code.replaceAll("_", " "); },
    text(item) { return this.copy(item, "description"); },
    copy(item, field: "title" | "description") {
      const key = `service_design.refined.models.${item.code}.${field}`;
      if (this.$te(key)) return this.$t(key);
      const registry = field === "title" ? item.title : item.desc;
      return registry && this.$te(registry) ? this.$t(registry) : "";
    },
    focusChoice() {
      const choices = this.$refs.choices as HTMLElement | undefined;
      (choices?.querySelector<HTMLInputElement>("input:checked") || choices?.querySelector<HTMLInputElement>("input"))?.focus();
    },
    focusToggle() { (this.$refs.toggle as HTMLElement | undefined)?.focus(); },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-model {
  &__head { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 16px; }
  &__tile {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 46px;
    block-size: 46px;
    border-radius: 14px;
    background: rgba(var(--v-theme-primary), 0.07);
    color: rgb(var(--v-theme-primary));
  }
  &__text {
    flex: 1 1 300px;
    min-width: 0;
    h2 { margin-block-start: 1px; font-size: 18px; font-weight: 600; line-height: 26px; letter-spacing: -0.2px; }
    p { margin-block-start: 1px; font-size: 13px; line-height: 20px; color: var(--sd-modern-muted); }
  }
  &__tags { margin-block-start: 12px; }
  &__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  &__choice { flex-direction: column; gap: 10px; }
  &__row { display: flex; align-items: flex-start; gap: 10px; inline-size: 100%; > .v-icon { flex: none; margin-block-start: 1px; color: var(--sd-modern-muted); } }
  &__choice.b-svc-choice--selected &__row > .v-icon { color: rgb(var(--v-theme-primary)); }
  &__choice-tags { gap: 5px; padding-inline-start: 26px; }
  &__help {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.2);
    border-radius: 14px;
    font-size: 13px;
    line-height: 19px;
    text-align: start;
    > .v-icon { flex: none; color: var(--sd-modern-muted); }
    > span { flex: 1; min-width: 0; }
    b { font-weight: 600; }
    span span { color: var(--sd-modern-muted); }
    &:hover { border-color: rgba(var(--v-theme-primary), 0.6); }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  &__notice { margin-block-start: 14px; }
}
@container service-inventory (max-width: 720px) {
  .b-svc-model__grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
