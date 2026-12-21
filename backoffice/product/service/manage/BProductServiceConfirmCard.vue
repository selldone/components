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

<!-- Reservation confirmation: manual review or automatic confirmation. Automatic needs counted capacity. -->
<template>
  <section ref="root" class="sd-modern-widget b-svc-card" tabindex="-1">
    <header class="b-svc-head">
      <div class="b-svc-head__title">
        <v-icon icon="task_alt" size="18" aria-hidden="true" />
        <div>
          <h2 :id="id">{{ c('confirm_title') }}</h2>
          <p>{{ c('confirm_sub') }}</p>
        </div>
      </div>
      <button v-if="capacity" type="button" class="b-svc-text" @click="$emit('capacity')">
        {{ c('open_capacity') }}<v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
      </button>
    </header>
    <div class="b-svc-choices" role="radiogroup" :aria-labelledby="id">
      <label
        v-for="choice in ['manual', 'automatic']"
        :key="choice"
        class="b-svc-choice"
        :class="{ 'b-svc-choice--selected': selected === choice, 'b-svc-choice--disabled': disabled || choice === 'automatic' && !capacity }"
      >
        <input
          type="radio"
          :name="id + '-choice'"
          :value="choice"
          :checked="selected === choice"
          :disabled="disabled || choice === 'automatic' && !capacity"
          @change="$emit('update', choice)"
        >
        <span class="b-svc-choice__radio" aria-hidden="true"></span>
        <v-icon :icon="choice === 'manual' ? 'verified_user' : 'bolt'" size="19" aria-hidden="true" />
        <span class="b-svc-choice__body">
          <span class="b-svc-choice__title">
            {{ c(choice === 'manual' ? 'manual' : 'automatic') }}
            <span v-if="choice === 'automatic' && !capacity" class="b-svc-tag"><v-icon icon="lock" size="13" />{{ c('needs_capacity') }}</span>
          </span>
          <span class="b-svc-choice__sub">{{ c(`${choice}_sub_${what}`) }}</span>
          <span class="b-svc-flow" aria-hidden="true">
            <span>{{ c('flow_paid') }}</span>
            <template v-if="choice === 'manual'">
              <v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="14" />
              <span class="is-you">{{ c('flow_review') }}</span>
            </template>
            <v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="14" />
            <span>{{ c('flow_confirmed') }}</span>
          </span>
        </span>
      </label>
    </div>
    <div v-if="!capacity" class="b-svc-notice b-svc-confirm__notice">
      <v-icon icon="info_outline" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ c('needs_capacity_help') }}</span>
      <button type="button" class="b-svc-button b-svc-button--small" @click="$emit('capacity')">
        {{ c('set_up_capacity') }}<v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="17" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<script lang="ts">
import { useId } from "vue";

export default {
  name: "BProductServiceConfirmCard",
  emits: ["update", "capacity"],
  setup() { return { id: "service-confirm-" + useId() }; },
  props: {
    /** Capacity tracking is on, so a paid reservation can hold a counted unit. */
    capacity: Boolean,
    approval: { type: String, default: "manual" },
    /** booking, rental, appointment or request: names what the customer pays for. */
    what: { type: String, default: "booking" },
    disabled: Boolean,
  },
  computed: {
    rtl() { return this.getCurrentLanguage().dir === "rtl"; },
    selected() { return this.capacity && this.approval === "automatic" ? "automatic" : "manual"; },
  },
  methods: {
    c(key: string) { return this.$t("service_design.refined.config." + key); },
    focus() { (this.$refs.root as HTMLElement | undefined)?.focus(); },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-confirm__notice { margin-block-start: 12px; }
section:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
</style>
