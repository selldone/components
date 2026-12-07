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
  <!-- Review & send card: icon, title, one-line purpose and an optional link. -->
  <section class="sd-modern-widget b-email-review-card text-start" :aria-label="title">
    <header class="b-email-review-card__head">
      <span class="b-email-review-card__icon" aria-hidden="true"
        ><v-icon size="18">{{ icon }}</v-icon></span
      >
      <div class="b-email-review-card__titles">
        <h2>
          {{ title }}<span v-if="badge" class="b-email-review-card__badge">{{
            badge
          }}</span>
        </h2>
        <p v-if="subtitle">{{ subtitle }}</p>
      </div>
      <slot name="actions" />
      <v-btn
        v-if="info"
        class="sd-modern-icon-button sd-modern-info-button"
        icon
        variant="text"
        :aria-label="info"
        ><v-icon size="15" aria-hidden="true">info_outline</v-icon
        ><v-tooltip
          activator="parent"
          location="top"
          open-on-click
          content-class="sd-modern-tooltip text-start"
          >{{ info }}</v-tooltip
        ></v-btn
      >
    </header>
    <slot />
  </section>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailReviewCard",
  props: {
    icon: { type: String, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: null },
    badge: { type: String, default: null },
    info: { type: String, default: null },
  },
});
</script>

<style lang="scss" scoped>
.b-email-review-card {
  padding: 20px 22px 22px;
  font-size: 14px;
  line-height: 21px;
  min-width: 0;

  &__head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-block-end: 16px;
  }
  &__icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: rgba(var(--v-theme-on-surface), 0.05);
  }
  &__titles {
    flex: 1;
    min-width: 0;
    h2 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 24px;
    }
    p {
      margin: 2px 0 0;
      font-size: 13px;
      line-height: 19px;
      color: var(--sd-modern-muted);
    }
  }
  &__badge {
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(var(--v-theme-primary), 0.1);
    color: rgb(var(--v-theme-primary));
    font-size: 11px;
    font-weight: 500;
    line-height: 17px;
  }
}
</style>
