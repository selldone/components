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
  <svg
    :height="size"
    :width="size"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.8"
    viewBox="0 0 24 24"
  >
    <path :d="PATHS[name]" />
  </svg>
</template>

<script lang="ts">
const PATHS = {
  archive:
    "M6.5 3.5h8l4 4v13h-12zM14.5 3.5v4h4M10.5 5.5V7M10.5 9v1.5M10.5 12.5V14M9.5 16h2v2.5h-2z",
  document: "M6.5 3.5h8l4 4v13h-12zM14.5 3.5v4h4M9.5 12.5H15M9.5 16H15",
  download: "M12 4v11M7 10.5l5 5 5-5M5 19.5h14",
  paused: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM10 9v6M14 9v6",
  gone: "M7 18.5a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.2a4.7 4.7 0 0 1 .2 9.3zM12 10.5v5M9.8 13.5l2.2 2.2 2.2-2.2",
  chat: "M4.5 5.5h15V16h-9l-4 3.5V16h-2zM8.5 9.5h7M8.5 12.5H13",
};

/** Line icons of the buyer's digital files: the file rows, the notices and the contact button. */
export default {
  name: "SShopFileIcon",
  props: {
    name: { type: String, required: true },
    size: { type: Number, default: 20 },
  },
  setup: () => ({ PATHS }),
};
</script>
