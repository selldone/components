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

<template>
  <v-dialog
    :max-width="maxWidth"
    :model-value="modelValue"
    @update:model-value="(value) => $emit('update:modelValue', value)"
  >
    <section class="s-order-card s-order-dialog">
      <header class="s-order-card__head s-order-dialog__head">
        <slot name="icon">
          <v-icon v-if="icon" aria-hidden="true" size="20">{{ icon }}</v-icon>
        </slot>
        <h2 class="s-order-card__title">{{ title }}</h2>
        <div class="s-order-card__trail">
          <slot name="status" />
          <v-btn
            :aria-label="$t('global.actions.close')"
            density="comfortable"
            icon="close"
            variant="text"
            @click="$emit('update:modelValue', false)"
          />
        </div>
      </header>
      <div class="s-order-dialog__body"><slot /></div>
      <footer v-if="$slots.actions" class="s-order-dialog__actions">
        <slot name="actions" />
      </footer>
    </section>
  </v-dialog>
</template>

<script lang="ts">
import "./order-card.scss";

/**
 * Dialog shell shared by the customer's order page: the card family's surface
 * with a fixed header, a scrolling body and an optional row of actions.
 */
export default {
  name: "SOrderDialog",
  props: {
    modelValue: Boolean,
    title: String,
    icon: String,
    maxWidth: { type: [Number, String], default: 560 },
  },
  emits: ["update:modelValue"],
};
</script>
