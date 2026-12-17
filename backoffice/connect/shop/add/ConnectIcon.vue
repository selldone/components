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

<!--
  The outline icons of "Connect a service" and its add-ons: one 24px grid and
  one 1.8px round stroke, so every screen of the flow shares a weight.
  Smart selects and switches keep the icons of their own components.
-->
<template>
  <svg
    :class="{ 'b-connect-icon--directional': DIRECTIONAL.includes(name) }"
    :height="size"
    :width="size"
    aria-hidden="true"
    class="b-connect-icon"
    fill="none"
    focusable="false"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.8"
    viewBox="0 0 24 24"
  >
    <path v-for="(d, index) in ICONS[name]" :key="index" :d="d" />
  </svg>
</template>

<script lang="ts">
const RING = "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z";

// One list entry per stroke: a path that starts with a relative move stays on its own.
const ICONS: Record<string, string[]> = {
  alert: ["M12 4.5 21 19.5H3z", "M12 10.5v4M12 16.8v.2"],
  arrowin: ["M12 4v10.5M8 10.5l4 4 4-4M5 19.5h14"],
  arrowout: ["M12 15V4.5M8 8.5l4-4 4 4M5 19.5h14"],
  back: ["M19 12H5M11 6l-6 6 6 6"],
  bag: ["M5 8h14l-1 12.5H6z", "M9 8V6.5a3 3 0 0 1 6 0V8"],
  box: [
    "M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z",
    "M3.5 7.5 12 11.5l8.5-4M12 11.5v9",
  ],
  check: [RING, "m8.5 12.3 2.4 2.4 4.6-5"],
  close: ["m6.5 6.5 11 11M17.5 6.5l-11 11"],
  copy: [
    "M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z",
    "M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8",
  ],
  down: ["m7 10 5 5 5-5"],
  edit: ["M4 20h4L19.5 8.5l-4-4L4 16z", "m13.5 6.5 4 4"],
  eye: [
    "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z",
    "M9.2 12a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0z",
  ],
  eyeoff: [
    "m3.5 3.5 17 17",
    "M10.6 5.6A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4M6.2 7.2A16.6 16.6 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9.4 9.4 0 0 0 4.3-1",
    "M9.9 9.9a3 3 0 0 0 4.2 4.2",
  ],
  feed: [
    "M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8",
    "M4.9 17.8a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0z",
  ],
  flask: [
    "M9.5 3.5h5M10.5 3.5v6L5.2 18.4a1.5 1.5 0 0 0 1.3 2.3h11a1.5 1.5 0 0 0 1.3-2.3L13.5 9.5v-6M7.7 15h8.6",
  ],
  folder: [
    "M3.5 7A1.5 1.5 0 0 1 5 5.5h4.5l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17z",
  ],
  forward: ["M5 12h14M13 6l6 6-6 6"],
  globe: [
    RING,
    "M3.5 12h17M12 3.5c2.5 2.5 3.8 5.3 3.8 8.5s-1.3 6-3.8 8.5c-2.5-2.5-3.8-5.3-3.8-8.5s1.3-6 3.8-8.5z",
  ],
  help: [RING, "M9.6 9.7a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.3 1-1.3 1.8M12 16.6v.2"],
  info: [RING, "M12 11v5.5M12 7.5v.5"],
  key: [
    "M4 15.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z",
    "M10.9 12.6 20 3.5M16.2 7.3l2.6 2.6M13.6 9.9l1.8 1.8",
  ],
  layers: [
    "m12 4 8.5 4.5L12 13 3.5 8.5z",
    "m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5",
  ],
  list: [
    "M8 6.5h12M8 12h12M8 17.5h12",
    "M3.7 6.5a.8.8 0 1 0 1.6 0a.8.8 0 1 0 -1.6 0z",
    "M3.7 12a.8.8 0 1 0 1.6 0a.8.8 0 1 0 -1.6 0z",
    "M3.7 17.5a.8.8 0 1 0 1.6 0a.8.8 0 1 0 -1.6 0z",
  ],
  lock: [
    "M7 10.5h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6a2 2 0 0 1 2 -2z",
    "M8 10.5V7.5a4 4 0 0 1 8 0v3",
  ],
  ne: ["M9 6h9v9M18 6 6 18"],
  people: [
    "M5.8 8.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z",
    "M3 19.5c.7-3.2 3-4.8 6-4.8s5.3 1.6 6 4.8M16 5.6a3 3 0 0 1 0 5.8M17.5 14.9c1.8.5 3 2 3.5 4.6",
  ],
  plug: ["M9 3.5v5M15 3.5v5M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0zM12 17v3.5"],
  plus: ["M12 5v14M5 12h14"],
  right: ["m10 7 5 5-5 5"],
  search: ["M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0z", "m16 16 4.5 4.5"],
  send: ["M20.5 3.5 3.5 10.5l7 3 3 7z", "m10.5 13.5 4-4"],
  shield: [
    "M12 3.5 19.5 6v5.5c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6z",
    "m9 12 2.2 2.2L15.5 10",
  ],
  store: [
    "M4.5 10.5v9h15v-9",
    "M3 7l1.6-3.5h14.8L21 7v.6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z",
    "M9.5 19.5v-5h5v5",
  ],
  sync: [
    "M19.5 12a7.5 7.5 0 0 1-12.9 5.2M4.5 12a7.5 7.5 0 0 1 12.9-5.2",
    "M17.6 3.4v3.6H14M6.4 20.6V17H10",
  ],
  tick: ["m5 12.5 4.5 4.5L19 7.5"],
  tune: [
    "M4 7h9M17 7h3M4 17h3M11 17h9",
    "M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z",
    "M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z",
  ],
  window: [
    "M5.5 5h13a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-13a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z",
    "M3.5 9h17M6.3 7h.2M8.8 7h.2",
  ],
};

/** Arrows that point onward or back follow the reading direction. */
const DIRECTIONAL = ["back", "forward", "right", "send"];

export default {
  name: "ConnectIcon",
  props: {
    name: { type: String, required: true },
    size: { type: Number, default: 18 },
  },
  data: () => ({ ICONS, DIRECTIONAL }),
};
</script>

<style lang="scss" scoped>
.b-connect-icon {
  display: block;
  flex: none;
  // Arrows follow the reading direction, whether the page declares it with
  // the dir attribute or with the app's locale class.
  &--directional:dir(rtl),
  .v-locale--is-rtl &--directional {
    transform: scaleX(-1);
  }
}
</style>
