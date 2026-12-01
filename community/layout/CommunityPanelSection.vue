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
  <!-- Modern community: one band for an opened tool (edit, moderators, new topic...). -->
  <section :aria-label="title" class="c-modern-band c-panel-section">
    <div class="c-modern-wrap -narrow">
      <header class="c-panel-section__head">
        <span aria-hidden="true" class="c-panel-section__icon">
          <i class="c-ms">{{ icon }}</i>
        </span>
        <div class="c-panel-section__title">
          <h2>{{ title }}</h2>
          <p v-if="subtitle">{{ subtitle }}</p>
        </div>
        <v-btn
          :aria-label="$t('global.actions.close')"
          icon
          size="small"
          variant="text"
          @click="$emit('close')"
        >
          <i aria-hidden="true" class="c-ms">close</i>
          <v-tooltip activator="parent" location="top">
            {{ $t("global.actions.close") }}
          </v-tooltip>
        </v-btn>
      </header>
      <!-- `card` also provides the design tokens the modern editors read. -->
      <div :class="{ 'sd-modern-widget c-panel-section__card': card }">
        <slot></slot>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
/**
 * <community-panel-section>
 */
export default {
  name: "CommunityPanelSection",
  props: {
    title: { type: String, required: true },
    subtitle: String,
    icon: { type: String, default: "tune" },
    /** Wrap the content in a white modern card. */
    card: Boolean,
  },
  emits: ["close"],
};
</script>

<style lang="scss" scoped>
.c-panel-section {
  border-bottom: 1px solid var(--cm-line-2);
}

.c-panel-section__head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}

.c-panel-section__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--cm-indigo-soft);
  color: var(--cm-indigo);
}

.c-panel-section__title {
  flex: 1 1 auto;
  min-width: 0;

  h2 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
  }

  p {
    margin: 2px 0 0;
    color: var(--cm-muted);
    font-size: 13.5px;
  }
}

.c-panel-section__card {
  @media (max-width: 600px) {
    padding: 18px;
  }
}

.v-locale--is-rtl .c-panel-section__title h2 {
  letter-spacing: 0;
}
</style>
