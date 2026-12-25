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
  <!-- Opens the conversation with the store about this order -->
  <v-btn
    class="s-order-btn s-order-contact"
    variant="outlined"
    @click="chat = true"
  >
    <s-shop-file-icon :size="17" class="s-order-contact__icon" name="chat" />
    {{ $t("order_page.files.contact") }}
  </v-btn>
  <s-order-chat-box v-model="chat" :basket="basket" />
</template>

<script lang="ts">
import SOrderChatBox from "./box/SOrderChatBox.vue";
import SShopFileIcon from "../../product/file/SShopFileIcon.vue";

export default {
  name: "SOrderContactButton",
  components: { SOrderChatBox, SShopFileIcon },

  props: {
    basket: { type: Object, required: true },
  },

  data: () => ({ chat: false }),
};
</script>

<style lang="scss" scoped>
.s-order-contact {
  flex: none;

  &__icon {
    margin-inline-end: 8px;
  }
}
</style>
