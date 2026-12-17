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

<!-- How a typed key is kept. Shown under every block that asks for one. -->
<template>
  <p class="b-connect-privacy">
    <connect-icon name="lock" :size="14" />
    <span>{{ $t("shop_connect.onboarding.setup.privacy", { name }) }}</span>
  </p>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";

export default {
  name: "ConnectSetupPrivacy",
  components: { ConnectIcon },
  props: {
    /** The service's name. */
    name: { type: String, required: true },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-privacy {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 14px 0 0;
  color: var(--sd-modern-muted);
  font-size: 12px;
  line-height: 19px;
  > svg {
    margin-block-start: 2px;
  }
}
</style>
