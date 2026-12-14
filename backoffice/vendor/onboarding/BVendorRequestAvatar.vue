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

<!-- A person avatar: the account photo in the thin gradient ring, or white initials on a color from the name. -->
<template>
  <v-avatar
    :size="size"
    class="b-request-avatar"
    :class="{ 'avatar-gradient -thin -user': showPhoto }"
    :style="
      showPhoto
        ? undefined
        : { backgroundColor: tone, fontSize: `${Math.round(size * 0.4)}px` }
    "
    aria-hidden="true"
    ><img
      v-if="showPhoto"
      :src="getUserAvatar(userId)"
      alt=""
      loading="lazy"
      @error="failed = true"
    /><span v-else>{{ letters }}</span></v-avatar
  >
</template>

<script lang="ts">
const TONES = [
  "#B58A6A",
  "#6A8AB5",
  "#8A6AB5",
  "#5E9E8A",
  "#C27A5A",
  "#7D8A99",
  "#A68A4E",
  "#4E7DA6",
  "#B5728A",
  "#6AA07A",
];

export default {
  name: "BVendorRequestAvatar",
  props: {
    userId: { type: Number, default: null },
    name: { type: String, default: "" },
    size: { type: Number, default: 26 },
  },
  data: () => ({ failed: false }),
  computed: {
    showPhoto() {
      return !!this.userId && !this.failed;
    },
    letters() {
      return (this.name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join("")
        .toUpperCase();
    },
    tone() {
      let hash = 0;
      for (const char of this.name || "")
        hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
      return TONES[hash % TONES.length];
    },
  },
  watch: {
    userId() {
      this.failed = false;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-request-avatar {
  flex: none;
  > span:not(.v-avatar__underlay) {
    color: #fff;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.02em;
  }
}
</style>
