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

<!-- The line icon of a service model (approved canvas). Drawn inside its own box, so it never crops at any size. -->
<template>
  <svg class="b-svc-model-icon" viewBox="0 0 24 24" :width="size" :height="size" fill="none" stroke="currentColor"
       stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path v-if="code === 'DEMAND'" d="M14.5 6.2a4.2 4.2 0 0 0-5.6 5.3L3.5 17l3.5 3.5 5.5-5.4a4.2 4.2 0 0 0 5.3-5.6l-2.6 2.6-2.3-.6-.6-2.3z" />
    <template v-else-if="code === 'BOOKING'">
      <path d="M3.5 18.5v-12M3.5 14.5h17v4M20.5 14.5V12a3 3 0 0 0-3-3h-6v5.5" />
      <circle cx="7.3" cy="10.8" r="1.7" />
    </template>
    <template v-else-if="code === 'APPOINTMENT'">
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3M8.8 14.6l2.2 2.2 4.2-4.4" />
    </template>
    <template v-else-if="code === 'RENTAL'">
      <circle cx="8" cy="15" r="4.2" />
      <path d="m11 12 8.5-8.5M16 7l2.5 2.5M13.5 9.5l2 2" />
    </template>
    <template v-else-if="code === 'SUBSCRIPTION'">
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4l2.5 1.5M9.5 3.5h5" />
    </template>
    <path v-else-if="code === 'CHARGE'" d="M13 3.5 5.5 13.5H11l-1 7 7.5-10H12z" />
    <path v-else-if="code === 'CUSTOM'" d="m4 6.5 1.7 1.7L8.5 5M4 12.5l1.7 1.7 2.8-3.2M4 18.5l1.7 1.7 2.8-3.2M12 7h8M12 13h8M12 19h8" />
    <path v-else d="M4 7h9M17 7h3M4 17h3M11 17h9" />
  </svg>
</template>

<script lang="ts">
export default {
  name: "BProductServiceModelIcon",
  props: {
    /** ServiceTypes code; an unknown code draws the neutral settings icon. */
    code: String,
    size: { type: [Number, String], default: 22 },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-model-icon { display: block; flex: none; }
</style>
