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

<!-- Inert spreadsheet artwork for the virtual items importer (drop zone, file row, drop overlay). -->
<template>
  <svg
    class="b-spreadsheet-virtual-items-file-art"
    viewBox="0 0 52 52"
    :width="size"
    :height="size"
    aria-hidden="true"
    focusable="false"
  >
    <rect class="-sheet" x="7" y="5" width="34" height="40" rx="7" />
    <path class="-head" d="M7 12a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v4H7z" />
    <path class="-grid" d="M7.6 24h32.8M7.6 32h32.8M20 16v28.4" />
    <path class="-text" d="M11 20h5M24 20h12M11 28h6M24 28h9" />
    <template v-if="badge === 'upload'">
      <circle class="-badge" cx="40" cy="40" r="9" />
      <path class="-mark" d="M40 44.5v-8.5M36.6 39.2 40 35.8l3.4 3.4" />
    </template>
    <template v-else-if="badge === 'check'">
      <circle class="-badge -success" cx="40" cy="40" r="9" />
      <path class="-mark -light" d="m36.2 40.2 2.6 2.6 5-5" />
    </template>
    <template v-else-if="badge === 'alert'">
      <circle class="-badge -alert" cx="40" cy="40" r="9" />
      <path class="-mark -light -bold" d="M40 35.6v5M40 44v.2" />
    </template>
  </svg>
</template>

<script lang="ts">
export default {
  name: "BSpreadsheetVirtualItemsFileArt",
  props: {
    size: { type: Number, default: 52 },
    badge: { type: String, default: "upload" }, // upload | check | alert | none
  },
};
</script>

<style lang="scss" scoped>
.b-spreadsheet-virtual-items-file-art {
  --art-green: 29, 122, 80; // Spreadsheet accent, independent of theme actions.
  display: block;
  flex: none;
  pointer-events: none;

  .-sheet {
    fill: rgb(var(--v-theme-surface));
    stroke: rgba(var(--v-theme-on-surface), 0.16);
    stroke-width: 1.2;
  }
  .-head {
    fill: rgb(var(--art-green));
  }
  .-grid {
    fill: none;
    stroke: rgba(var(--v-theme-on-surface), 0.12);
    stroke-width: 1.2;
  }
  .-text {
    fill: none;
    stroke: rgba(var(--v-theme-on-surface), 0.28);
    stroke-width: 1.6;
    stroke-linecap: round;
  }
  .-badge {
    fill: rgb(var(--v-theme-on-surface));
    &.-success {
      fill: rgb(var(--art-green));
    }
    &.-alert {
      fill: rgb(var(--v-theme-error));
    }
  }
  .-mark {
    fill: none;
    stroke: rgb(var(--v-theme-surface));
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    &.-light {
      stroke: #fff;
    }
    &.-bold {
      stroke-width: 2;
    }
  }
}
</style>
