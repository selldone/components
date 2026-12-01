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
  <!-- Full-bleed admin insights band of the modern community pages. -->
  <section :aria-label="title" class="c-modern-band -cloud c-insights-band">
    <div class="c-modern-wrap">
      <header class="c-insights-band__head">
        <div>
          <span class="c-modern-flag"
            ><i aria-hidden="true" class="c-ms -s16">insights</i
            >{{ $t("community.page.insights") }}
            <template v-if="days">
              · {{ $t("community.page.last_days", { days: days }) }}</template
            ></span
          >
          <h2>{{ title }}</h2>
          <p v-if="subtitle">{{ subtitle }}</p>
        </div>
        <span class="c-insights-band__admin"
          ><i aria-hidden="true" class="c-ms -s16">visibility_lock</i
          >{{ $t("community.page.admins_only") }}</span
        >
      </header>
      <slot></slot>
    </div>
  </section>
</template>

<script lang="ts">
/**
 * <community-insights-section>
 */
export default {
  name: "CommunityInsightsSection",
  props: {
    title: { type: String, required: true },
    subtitle: String,
    /** Period in days, shown beside the Insights flag. */
    days: Number,
  },
};
</script>

<style lang="scss" scoped>
.c-insights-band__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;

  h2 {
    margin: 6px 0 0;
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.025em;
    overflow-wrap: anywhere;
  }

  p {
    margin: 3px 0 0;
    color: var(--cm-muted);
    font-size: 13.5px;
  }
}

.c-insights-band__admin {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding-inline: 12px;
  border: 1px solid var(--cm-line);
  border-radius: 999px;
  background: #fff;
  color: var(--cm-ink-2);
  font-size: 12.5px;

  .c-ms {
    color: var(--cm-indigo);
  }
}

.v-locale--is-rtl .c-insights-band__head h2 {
  letter-spacing: 0;
}
</style>
