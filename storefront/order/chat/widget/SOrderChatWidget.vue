<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <s-order-card
    v-bind="$attrs"
    :title="$t('global.commons.messages')"
    icon="chat_bubble_outline"
  >
    <!-- Latest message of the conversation -->
    <div v-if="last_chat" class="s-order-chat">
      <v-avatar :size="32" color="primary">
        <v-img
          v-if="last_chat.user_id"
          :src="getUserAvatar(last_chat.user_id)"
          alt=""
        />
        <v-icon v-else size="18">person</v-icon>
      </v-avatar>
      <div class="s-order-chat__text">
        <p>
          <strong>{{ last_chat.user_name }}</strong>
          <span :title="getFromNowString(last_chat.date)" class="s-order-muted">
            · {{ getLocalTimeStringSmall(last_chat.date) }}</span
          >
        </p>
        <p class="s-order-chat__body">{{ last_chat.body }}</p>
      </div>
    </div>
    <p v-else class="s-order-muted">{{ $t("order_page.chat.empty") }}</p>

    <v-btn
      block
      class="s-order-btn s-order-chat__reply"
      prepend-icon="chat_bubble_outline"
      variant="outlined"
      @click="dialog_chat = true"
    >
      {{
        last_chat
          ? $t("global.actions.continue_chat")
          : $t("global.actions.add_message")
      }}
    </v-btn>
  </s-order-card>

  <!-- ██████████████████████ Dialog > Chat ██████████████████████ -->
  <s-order-chat-box v-model="dialog_chat" :basket="basket"></s-order-chat-box>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import SOrderChatBox from "@selldone/components-vue/storefront/order/chat/box/SOrderChatBox.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import SOrderCard from "../../card/SOrderCard.vue";

export default defineComponent({
  name: "SOrderChatWidget",
  mixins: [DateMixin],

  components: { SOrderChatBox, SOrderCard },
  inject: ["$shop"],

  props: {
    basket: {
      type: Object,
      require: true,
    },
  },
  data: function () {
    return {
      dialog_chat: false,
    };
  },

  computed: {
    chat() {
      return this.basket.chat;
    },

    last_chat() {
      return this.chat && this.chat.length && this.chat[this.chat.length - 1];
    },
  },
});
</script>

<style scoped lang="scss">
.s-order-chat {
  display: flex;
  gap: 10px;

  &__text {
    min-width: 0;
  }
  // A preview: the full conversation opens from the button.
  &__body {
    display: -webkit-box;
    margin-block-start: 2px;
    overflow: hidden;
    white-space: pre-line;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
  }
  &__reply {
    margin-block-start: 14px;
  }
}
</style>
