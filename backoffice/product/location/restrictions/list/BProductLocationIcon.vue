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

<!-- The outline icons of the Sales locations tab: one 24px grid and one 1.7px round stroke. -->
<template>
  <svg
    :class="{ 'b-product-location-icon--directional': name === 'arrow' }"
    :height="size"
    :width="size"
    aria-hidden="true"
    class="b-product-location-icon"
    fill="none"
    focusable="false"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.7"
    viewBox="0 0 24 24"
  >
    <path :d="ICONS[name]" />
  </svg>
</template>

<script lang="ts">
const RING = "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0z";

const ICONS: Record<string, string> = {
  add: "M12 5v14M5 12h14",
  arrow: "M4.5 12h15m-6-6 6 6-6 6",
  block: `${RING}M6.2 6.2l11.6 11.6`,
  card: "M5.5 5.5h13a2.5 2.5 0 0 1 2.5 2.5v8a2.5 2.5 0 0 1-2.5 2.5h-13a2.5 2.5 0 0 1-2.5-2.5v-8a2.5 2.5 0 0 1 2.5-2.5zM3 10h18M7 14.8h3.5",
  chat: "M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.8v-3.8h-1a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM8 9h8M8 12.3h5",
  check: `${RING}M8.3 12.3l2.5 2.5 5-5.3`,
  close: "m6 6 12 12M18 6 6 18",
  done: "m5 12.5 4.5 4.5L19 7.5",
  down: "m6.5 9.5 5.5 5.5 5.5-5.5",
  download: "M12 4v11m-4.5-4.5L12 15l4.5-4.5M4.5 19.5h15",
  edit: "M4.5 19.5 5.5 15 16 4.5l3.5 3.5L9 18.5z",
  hold: `${RING}M10 9v6M14 9v6`,
  home: "M4 11 12 4.5 20 11v8.5h-5.5v-5.5h-5v5.5H4z",
  info: `${RING}M12 11v5M12 8h.01`,
  list: "M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01",
  page: "M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5zM3.5 9h17M7 6.8h.01M9.5 6.8h.01",
  pin: "M20 10c0 5-8 11.5-8 11.5S4 15 4 10a8 8 0 0 1 16 0zM9.2 10a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0z",
  receipt:
    "M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5zM9 8.5h6M9 12.5h6",
  scan: "M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M12 7.5c-2 0-3.5 1.5-3.5 3.5 0 2.5 3.5 5.5 3.5 5.5s3.5-3 3.5-5.5c0-2-1.5-3.5-3.5-3.5z",
  store:
    "M4.5 10.5v9h15v-9M3 7l1.6-3.5h14.8L21 7v.6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z",
  trash: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13",
  truck:
    "M3 6.5h11v10H3zM14 10h4l3 3.2v3.3h-7zM5.6 17.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0zM15.1 17.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0z",
  tune: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0z",
  user: "M8.2 8a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0-7.6 0zM4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5",
};

export default {
  name: "BProductLocationIcon",
  props: {
    name: { type: String, required: true },
    size: { type: Number, default: 20 },
  },
  data: () => ({ ICONS }),
};
</script>

<style lang="scss" scoped>
.b-product-location-icon {
  display: block;
  flex: none;
}

// The app marks RTL only on .v-application, so :dir(rtl) never matches here.
.v-locale--is-rtl .b-product-location-icon--directional {
  scale: -1 1;
}
</style>
