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
  <section class="s-order-card">
    <header v-if="title" class="s-order-card__head">
      <v-icon v-if="icon" aria-hidden="true" size="20">{{ icon }}</v-icon>
      <h2 class="s-order-card__title">{{ title }}</h2>
      <div v-if="$slots.status" class="s-order-card__trail">
        <slot name="status" />
      </div>
    </header>
    <slot />
  </section>
</template>

<script lang="ts">
import "./order-card.scss";

/** Card shell shared by the sections of the customer's order page. */
export default {
  name: "SOrderCard",
  props: {
    title: String,
    icon: String,
  },
};
</script>
