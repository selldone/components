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

<!-- Required files as segments: one per required upload, blue when a file is in. -->
<template>
  <span class="b-request-docs-bar" role="img" :aria-label="label">
    <span
      v-for="(doc, index) in progress.required"
      :key="index"
      :class="{ '-missing': progress.missing.includes(doc) }"
      :style="{ width: `${width}px` }"
    ></span>
  </span>
</template>

<script lang="ts">
export default {
  name: "BVendorRequestDocsBar",
  props: {
    /** documentProgress(...) of vendorRequests.ts. */
    progress: { type: Object, required: true },
    width: { type: Number, default: 12 },
  },
  computed: {
    label() {
      return this.$t("marketplace_requests_list.documents.bar", {
        present: this.$n(this.progress.present),
        total: this.$n(this.progress.total),
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-request-docs-bar {
  display: inline-flex;
  flex: none;
  gap: 2px;
  > span {
    height: 4px;
    border-radius: 2px;
    background: #2a78d6;
    &.-missing {
      background: rgba(var(--v-theme-on-surface), 0.12);
    }
  }
}
</style>
