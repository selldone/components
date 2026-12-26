<!--
  Outline icons of the digital files screens, as drawn on the approved canvas: one 24px grid and one
  1.8px round stroke.
-->
<template>
  <svg
    :class="{ 'b-digital-files-icon--directional': name === 'forward' || name === 'next' }"
    :height="size"
    :width="size"
    aria-hidden="true"
    class="b-digital-files-icon"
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
// One list entry per stroke.
const ICONS: Record<string, string[]> = {
  alert: ["M12 4.5 21 19.5H3z", "M12 10.5v4M12 16.8v.2"],
  bell: ["M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5zM10 20.5h4"],
  calculator: ["M7.5 3.5h9a2 2 0 0 1 2 2v13a2 2 0 0 1 -2 2h-9a2 2 0 0 1 -2 -2v-13a2 2 0 0 1 2 -2z", "M9 7.5h6", "M9 12v.2M12 12v.2M15 12v.2M9 16v.2M12 16v.2M15 16v.2"],
  clock: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z", "M12 7.5V12l3 2"],
  close: ["m6.5 6.5 11 11M17.5 6.5l-11 11"],
  down: ["m7 10 5 5 5-5"],
  download: ["M12 4v11M7 10.5l5 5 5-5M5 19.5h14"],
  edit: ["M4 20h4L19.5 8.5l-4-4L4 16z", "m13.5 6.5 4 4"],
  errorc: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z", "M12 7.5v5.5M12 16v.2"],
  files: ["M8 3.5h7l4 4v9.5H8z", "M15 3.5v4h4M5 7.5v13h10.5", "M13.5 10.5v4.5M11.5 13l2 2 2-2"],
  forward: ["M5 12h14M13 6l6 6-6 6"],
  info: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z", "M12 11v5.5M12 7.5v.5"],
  lock: ["M7 10.5h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6a2 2 0 0 1 2 -2z", "M8 10.5V8a4 4 0 0 1 8 0v2.5"],
  ne: ["M9 6h9v9M18 6 6 18"],
  next: ["m9.5 6 6 6-6 6"],
  pause: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z", "M10 9v6M14 9v6"],
  people: ["M5.8 8.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z", "M3 19.5c.700-3.2 3-4.8 6-4.8s5.3 1.6 6 4.8M16 5.6a3 3 0 0 1 0 5.8M17.5 14.9c1.8.500 3 2 3.5 4.6"],
  plus: ["M12 5v14M5 12h14"],
  power: ["M12 3.5v8", "M7 6.2a7.5 7.5 0 1 0 10 0"],
  receipt: ["M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z", "M9 8h6M9 11.5h6M9 15h4"],
  refresh: ["M19.5 12a7.5 7.5 0 1 1-2.3-5.4", "M19.5 4v4h-4"],
  shield: ["M12 3.5 19.5 6v5.5c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6z", "m9 12 2.2 2.2L15.5 10"],
  shop: ["M5.5 4h13l2 5.5a2.8 2.8 0 0 1 -5.6 0a2.9 2.9 0 0 1 -5.8 0a2.8 2.8 0 0 1 -5.6 0z", "M5 12.5V20h14v-7.5", "M9.5 20v-4.5h5V20"],
  stop: ["M8 5.5h8a2.5 2.5 0 0 1 2.5 2.5v8a2.5 2.5 0 0 1 -2.5 2.5h-8a2.5 2.5 0 0 1 -2.5 -2.5v-8a2.5 2.5 0 0 1 2.5 -2.5z"],
  storage: ["M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -1.5 1.5h-14a1.5 1.5 0 0 1 -1.5 -1.5v-3a1.5 1.5 0 0 1 1.5 -1.5z", "M5 13.5h14a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -1.5 1.5h-14a1.5 1.5 0 0 1 -1.5 -1.5v-3a1.5 1.5 0 0 1 1.5 -1.5z", "M7 7.5h.2M7 16.5h.2"],
  tick: ["m5 12.5 4.5 4.5L19 7.5"],
  tickc: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0z", "m8.3 12.3 2.5 2.5 4.9-5.3"],
  trash: ["M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 10.5v5.5M14 10.5v5.5"],
  trend: ["M3.5 17 9.5 11l3.5 3.5 7.5-7.5", "M15.5 7h5v5"],
  tune: ["M4 7h9M17 7h3M4 17h3M11 17h9", "M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z", "M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z"],
  up: ["m7 14 5-5 5 5"],
  wallet: ["M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3", "M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8H6.5A2.5 2.5 0 0 1 4 7.5z", "M14.9 13.75a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0z"],
  zip: ["M6.5 3.5h8l4 4v13h-12z", "M14.5 3.5v4h4M10.5 5.5v1.5M10.5 9v1.5M10.5 12.5v1.5M9.5 16h2v2.5h-2z"],
};

export default {
  name: "BDigitalFilesIcon",
  props: {
    name: { type: String, required: true },
    size: { type: [Number, String], default: 18 },
  },
  created() {
    this.ICONS = ICONS;
  },
};
</script>

<style scoped>
.b-digital-files-icon {
  display: block;
  flex: none;
}

.v-locale--is-rtl .b-digital-files-icon--directional {
  transform: scaleX(-1);
}
</style>
