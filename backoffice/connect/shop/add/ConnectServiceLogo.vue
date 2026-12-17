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
  A service's logo on a white tile, or its initials when it has none. The name
  next to it says what it is.
-->
<template>
  <span
    class="b-connect-logo"
    :style="{ '--b-connect-logo-size': `${size}px` }"
    aria-hidden="true"
  >
    <img
      v-if="connect.icon"
      :src="getShopImagePath(connect.icon, 128)"
      alt=""
      loading="lazy"
    />
    <span v-else>{{ initials }}</span>
  </span>
</template>

<script lang="ts">
export default {
  name: "ConnectServiceLogo",
  props: {
    connect: { type: Object, required: true },
    size: { type: Number, default: 44 },
  },
  computed: {
    /** Two letters: one per word, or the first two of a single word. */
    initials() {
      const words = String(this.connect.name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const letters =
        words.length > 1
          ? words.slice(0, 2).map((word) => Array.from(word)[0])
          : Array.from(words[0] || "").slice(0, 2);
      return letters.join("").toUpperCase();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-logo {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--b-connect-logo-size);
  height: var(--b-connect-logo-size);
  overflow: hidden;
  border: 1px solid var(--sd-modern-border);
  border-radius: calc(var(--b-connect-logo-size) * 0.27);
  // Logos are drawn for a light background in both themes.
  background: #fff;
  color: rgba(0, 0, 0, 0.55);
  > img {
    width: 66%;
    height: 66%;
    object-fit: contain;
  }
  > span {
    font-size: calc(var(--b-connect-logo-size) * 0.32);
    font-weight: 600;
    line-height: 1;
  }
}
</style>
