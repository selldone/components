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

<!-- "Which setup fits your service?": built-in models, a custom layout, an app server or resource metadata. -->
<template>
  <section class="sd-modern-widget b-svc-card b-svc-card--flush">
    <details ref="details" class="b-svc-guide">
      <summary>
        <v-icon icon="alt_route" size="18" aria-hidden="true" />
        <span>{{ tr('guide_title') }}</span>
        <v-icon class="b-svc-guide__chevron" icon="expand_more" size="17" aria-hidden="true" />
      </summary>
      <div class="b-svc-guide__grid">
        <section v-for="item in items" :key="item.key">
          <span class="b-svc-guide__tile" aria-hidden="true"><v-icon :icon="item.icon" size="17" /></span>
          <div>
            <h3>{{ c('guide_' + item.key + '_title') }}</h3>
            <p>{{ c('guide_' + item.key) }}</p>
            <button v-if="item.target" type="button" class="b-svc-text b-svc-text--pull" :disabled="disabled" @click="$emit('navigate', item.target)">
              {{ tr(item.target === 'metadata' ? 'open_metadata' : 'open_availability') }}<v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </details>
  </section>
</template>

<script lang="ts">
export default {
  name: "BProductServiceGuideCard",
  emits: ["navigate"],
  props: {
    metadataAvailable: Boolean,
    disabled: Boolean,
  },
  computed: {
    rtl() { return this.getCurrentLanguage().dir === "rtl"; },
    items() {
      return [
        { key: "builtin", icon: "tune", target: "availability" },
        { key: "layout", icon: "web" },
        { key: "server", icon: "dns" },
        { key: "metadata", icon: "data_object", target: this.metadataAvailable ? "metadata" : null },
      ];
    },
  },
  methods: {
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string) { return this.$t("service_design.refined.config." + key); },
    /** Opens the guide and brings it into view, for "Not sure which one fits?". */
    show() {
      const details = this.$refs.details as HTMLDetailsElement | undefined;
      if (!details) return;
      details.open = true;
      details.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
      details.querySelector<HTMLElement>("summary")?.focus();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-guide {
  > summary {
    display: flex;
    align-items: center;
    gap: 10px;
    min-block-size: 52px;
    padding-inline: 20px;
    font-size: 14px;
    font-weight: 600;
    list-style: none;
    cursor: pointer;
    &::-webkit-details-marker { display: none; }
    > .v-icon { color: var(--sd-modern-muted); }
    > span { flex: 1; }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; border-radius: 18px; }
  }
  &[open] &__chevron { transform: rotate(180deg); }
  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 24px;
    padding: 4px 20px 20px;
    > section { display: flex; align-items: flex-start; gap: 12px; > div { min-width: 0; } }
    h3 { font-size: 14px; font-weight: 600; line-height: 21px; }
    p { margin-block-start: 2px; font-size: 13px; line-height: 20px; color: var(--sd-modern-muted); }
  }
  &__tile {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 32px;
    block-size: 32px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
  }
}
@container service-inventory (max-width: 720px) {
  .b-svc-guide__grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
