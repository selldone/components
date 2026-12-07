<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <!-- Conversation of the customer with the seller about one order -->
  <s-order-dialog
    :model-value="modelValue"
    :title="$t('global.commons.messages')"
    max-width="520"
    @update:model-value="(value) => $emit('update:modelValue', value)"
  >
    <template #icon>
      <v-avatar size="24">
        <v-img :src="getShopImagePath($shop.icon, IMAGE_SIZE_SMALL)" alt="" />
      </v-avatar>
    </template>

    <ol v-if="chat?.length" class="s-order-thread">
      <li
        v-for="(message, index) in chat"
        :key="index"
        :class="{ 's-order-thread__message--mine': !message.officer }"
        class="s-order-thread__message"
      >
        <v-avatar v-if="message.officer" color="primary" size="28">
          <v-img
            v-if="message.user_id"
            :src="getUserAvatar(message.user_id)"
            alt=""
          />
          <v-icon v-else size="16">person</v-icon>
        </v-avatar>
        <p class="s-order-thread__bubble">{{ message.body }}</p>
        <span class="s-order-muted s-order-thread__meta">
          <template v-if="message.officer">
            {{ message.user_name }} · {{ $t("global.commons.seller") }} ·
          </template>
          <time :title="getLocalTimeString(message.date)">
            {{ getFromNowString(message.date) }}
          </time>
          <!-- The customer can take back their own message -->
          <button
            v-if="!message.officer"
            :disabled="busy_delete !== null"
            type="button"
            @click="confirmDelete(index)"
          >
            {{ $t("global.actions.delete") }}
          </button>
        </span>
      </li>
    </ol>
    <p v-else class="s-order-muted">{{ $t("order_page.chat.empty") }}</p>

    <template #actions>
      <form class="s-order-thread__composer" @submit.prevent="addChat">
        <v-textarea
          v-model="body_input"
          :aria-label="$t('global.commons.message')"
          :placeholder="$t('order_page.chat.placeholder')"
          auto-grow
          density="comfortable"
          hide-details
          max-rows="5"
          maxlength="1024"
          rounded="lg"
          rows="1"
          variant="outlined"
          @keydown.ctrl.enter="addChat"
          @keydown.meta.enter="addChat"
        ></v-textarea>
        <v-btn
          :aria-label="$t('global.actions.send')"
          :disabled="!body_input?.trim()"
          :loading="busy_add"
          class="s-order-thread__send"
          color="primary"
          icon
          type="submit"
          variant="flat"
        >
          <v-icon class="flip-rtl" size="20">send</v-icon>
        </v-btn>
      </form>
    </template>
  </s-order-dialog>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import SOrderDialog from "../../card/SOrderDialog.vue";

export default {
  name: "SOrderChatBox",
  mixins: [DateMixin],

  components: { SOrderDialog },
  inject: ["$shop"],
  props: {
    modelValue: Boolean,
    basket: {
      require: true,
      type: Object,
    },
  },
  emits: ["update:modelValue"],

  data: () => ({
    busy_add: false,
    /** Index of the message being deleted. */
    busy_delete: null,
    body_input: null,
  }),

  computed: {
    chat() {
      return this.basket.chat;
    },

    /**
     * Staff open an order of a customer through a signed, time-limited link:
     * its signature and timestamp travel with every request of this conversation.
     */
    access() {
      return {
        signature: this.$route.query.signature,
        timestamp: this.$route.query.timestamp,
      };
    },
  },

  watch: {
    modelValue(open) {
      if (open) this.showLatest();
    },
  },

  methods: {
    /** Bring the newest message into view, once the dialog has drawn it. */
    showLatest() {
      setTimeout(() => {
        document
          .querySelector(".s-order-thread__message:last-child")
          ?.scrollIntoView({ block: "end" });
      }, 150);
    },

    addChat() {
      if (!this.body_input?.trim() || this.busy_add) return;
      this.busy_add = true;

      axios
        .post(
          window.XAPI.POST_CUSTOMER_BASKET_CHAT_ADD_MESSAGE(
            this.$shop.name,
            this.basket.id,
          ),
          { body: this.body_input, ...this.access },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.body_input = null;
            this.basket.chat = data.chat;
            this.showLatest();
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_add = false;
        });
    },

    confirmDelete(index) {
      NotificationService.openDangerAlert(
        this.$t("global.dialogs.delete.title"),
        this.$t("global.dialogs.delete.message"),
        this.$t("global.dialogs.delete.action"),
        () => this.deleteMessage(index),
      );
    },

    deleteMessage(index) {
      this.busy_delete = index;

      axios
        .delete(
          window.XAPI.DELETE_CUSTOMER_BASKET_CHAT_MESSAGE(
            this.$shop.name,
            this.basket.id,
            index,
          ),
          { params: this.access },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.basket.chat = data.chat;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = null;
        });
    },
  },
};
</script>

<style lang="scss">
// The dialog draws outside this component, so the thread is styled by its own namespace.
.s-order-thread {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 4px 0 0;
  list-style: none;

  // A message: avatar and bubble on one line, who and when under the bubble.
  &__message {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    justify-items: start;
    gap: 4px 8px;

    > .v-avatar {
      align-self: end;
    }
    &--mine {
      grid-template-columns: minmax(0, 1fr);
      justify-items: end;
    }
  }
  &__bubble {
    max-width: min(100%, 400px);
    padding: 9px 14px;
    border-radius: 16px;
    border-end-start-radius: 6px;
    background-color: var(--order-soft);
    white-space: pre-line;
  }
  &__message--mine &__bubble {
    border-end-start-radius: 16px;
    border-end-end-radius: 6px;
    background-color: rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-on-primary));
  }
  &__meta {
    grid-column: -2;

    button {
      margin-inline-start: 6px;
      color: inherit;
      text-decoration: underline;

      &:hover {
        color: #c62828;
      }
    }
  }

  &__composer {
    display: flex;
    flex: 1 1 100%;
    align-items: flex-end;
    gap: 10px;

    .v-field {
      font-size: 14px;
    }
  }
  &__send.v-btn {
    width: 44px;
    height: 44px;
    border-radius: 12px;
  }
}
</style>
