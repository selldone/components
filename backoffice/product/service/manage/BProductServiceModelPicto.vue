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

<!-- A small drawing of how a service model uses time: a stay, a slot grid, a pickup and return, a balance. -->
<template>
  <svg class="b-svc-picto" viewBox="0 0 72 40" width="72" height="40" aria-hidden="true" focusable="false">
    <template v-if="code === 'DEMAND'">
      <rect class="m" x="3" y="6" width="40" height="7" rx="3.5" />
      <rect class="m" x="3" y="17" width="30" height="7" rx="3.5" />
      <rect class="m" x="3" y="28" width="36" height="7" rx="3.5" />
      <circle class="s" cx="58" cy="20" r="10" />
      <path class="s" d="M58 14v6l4 2.5" />
    </template>
    <template v-else-if="code === 'BOOKING' || code === 'RENTAL'">
      <rect v-for="index in 7" :key="index" :class="dayOn(index - 1) ? 'p' : 'm'" :x="3 + (index - 1) * 9.6" y="15" width="7.6" height="10" rx="2.5" />
      <template v-if="code === 'BOOKING'">
        <path class="s" d="M22.2 33h28" />
        <circle class="p" cx="22.2" cy="33" r="2.5" />
        <circle class="s s--fill" cx="50.2" cy="33" r="2.5" />
        <path class="p" d="M57 5.5a4.5 4.5 0 1 0 5.5 5.5 3.6 3.6 0 0 1-5.5-5.5z" />
      </template>
      <template v-else>
        <circle class="s" cx="12" cy="33" r="3" />
        <path class="s" d="M15 33h44M59 33l-4-3M59 33l-4 3" />
        <path class="s s--muted" d="M8 6h10M26 6h6" />
      </template>
    </template>
    <template v-else-if="code === 'APPOINTMENT'">
      <rect v-for="index in 12" :key="index" :class="index === 7 ? 'p' : 'm'" :x="4 + ((index - 1) % 4) * 16.5" :y="4 + Math.floor((index - 1) / 4) * 11.5" width="14" height="9" rx="3" />
    </template>
    <template v-else-if="code === 'SUBSCRIPTION'">
      <circle class="s s--muted s--thick" cx="20" cy="20" r="13" />
      <path class="s s--thick" d="M20 7a13 13 0 0 1 11.3 19.5" />
      <rect class="m" x="42" y="12" width="26" height="6" rx="3" />
      <rect class="m" x="42" y="22" width="18" height="6" rx="3" />
    </template>
    <template v-else-if="code === 'CHARGE'">
      <rect class="s s--muted" x="6" y="9" width="52" height="22" rx="6" />
      <rect class="m" x="60" y="15" width="5" height="10" rx="2" />
      <rect class="p" x="11" y="14" width="9" height="12" rx="2.5" />
      <rect class="p" x="23" y="14" width="9" height="12" rx="2.5" />
      <rect class="p" x="35" y="14" width="9" height="12" rx="2.5" opacity="0.35" />
    </template>
    <template v-else-if="code === 'CUSTOM'">
      <template v-for="index in 3" :key="index">
        <rect :class="index < 3 ? 'p' : 's s--muted'" x="4" :y="4 + (index - 1) * 12" width="9" height="9" rx="3" />
        <rect class="m" x="20" :y="6 + (index - 1) * 12" :width="[44, 34, 40][index - 1]" height="5.5" rx="2.75" />
      </template>
    </template>
  </svg>
</template>

<script lang="ts">
export default {
  name: "BProductServiceModelPicto",
  props: { code: { type: String, default: "" } },
  methods: {
    dayOn(index: number) { return this.code === "BOOKING" ? index >= 2 && index <= 4 : index >= 1 && index <= 5; },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-picto {
  flex: none;
  display: block;
  .p { fill: rgb(var(--v-theme-primary)); }
  .m { fill: rgba(var(--v-theme-on-surface), 0.16); }
  .s { fill: none; stroke: rgb(var(--v-theme-primary)); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .s--fill { fill: rgb(var(--v-theme-surface)); }
  .s--muted { stroke: rgba(var(--v-theme-on-surface), 0.16); }
  .s--thick { stroke-width: 4; }
  circle.s:not(.s--fill):not(.s--thick) { stroke-width: 2.2; }
  path.s.s--muted { stroke-width: 3; }
}
</style>
