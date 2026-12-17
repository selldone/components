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
  <!-- ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ Remove connection ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ -->
  <div class="b-connect-settings-remove">
    <details
      ref="disclosure"
      class="sd-modern-widget sd-modern-disclosure sd-modern-critical"
      @toggle="onToggle"
    >
      <summary class="sd-modern-disclosure__summary">
        <v-icon size="20" color="error" aria-hidden="true"
          >warning_amber</v-icon
        >
        <div class="sd-modern-disclosure__copy">
          <h2>{{ $t("shop_connect.workspace.critical_title") }}</h2>
          <p>{{ $t("shop_connect.workspace.critical_subtitle") }}</p>
        </div>
        <v-icon
          class="sd-modern-disclosure__chevron"
          size="18"
          aria-hidden="true"
          >expand_more</v-icon
        >
      </summary>
      <div class="sd-modern-disclosure__content">
        <u-smart-verify
          v-model="accepted"
          role="checkbox"
          :tabindex="canWrite ? 0 : undefined"
          :aria-checked="accepted"
          :aria-disabled="!canWrite ? true : undefined"
          :disabled="!canWrite"
          :true-title="$t('shop_connect.edit.remove.verify')"
          :true-description="consequence"
          class="my-3"
          color="error"
          false-gray
          @keydown.space.self.prevent="canWrite && (accepted = !accepted)"
        />
        <div class="widget-buttons">
          <v-btn
            ref="removeButton"
            class="sd-modern-button sd-modern-button--danger"
            :disabled="!canRemove"
            :loading="busy"
            color="error"
            variant="elevated"
            size="x-large"
            @click="request"
          >
            <v-icon class="me-1" aria-hidden="true">delete</v-icon>
            {{ $t("shop_connect.edit.remove.action") }}
          </v-btn>
        </div>
      </div>
    </details>

    <v-dialog
      v-model="confirming"
      :aria-label="title"
      max-width="420"
      @after-leave="restoreFocus"
    >
      <v-card
        class="sd-modern-widget b-connect-settings-remove__confirm text-start"
      >
        <h2>{{ title }}</h2>
        <p>{{ consequence }}</p>
        <div class="b-connect-settings-remove__actions">
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            @click="confirming = false"
          >
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            class="sd-modern-button sd-modern-button--danger"
            color="error"
            variant="elevated"
            prepend-icon="delete"
            :disabled="!canRemove"
            @click="remove"
          >
            {{ $t("shop_connect.edit.remove.action") }}
          </v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import NotificationService from "../../../../plugins/notification/NotificationService.ts";
import USmartVerify from "../../../../ui/smart/verify/USmartVerify.vue";

/**
 * 🗑 Disconnect a service in three deliberate steps: open the section, tick the
 * statement, confirm. Leaving any step takes the merchant back to the start.
 */
export default {
  name: "ShopConnectSettingsRemove",
  components: { USmartVerify },
  emits: ["delete", "update:busy"],
  props: {
    shop: { type: Object, required: true },
    shopConnect: { type: Object, required: true },
    /** False while another settings section is on screen. */
    active: { type: Boolean, default: true },
    canWrite: { type: Boolean, default: false },
    /** Another write on this connection is in flight. */
    blocked: { type: Boolean, default: false },
    /** The delete request is in flight (v-model:busy). */
    busy: { type: Boolean, default: false },
    /** What disconnecting does, in the merchant's words. */
    consequence: { type: String, default: "" },
  },
  data: () => ({
    accepted: false,
    confirming: false,
  }),
  computed: {
    canRemove() {
      return this.canWrite && this.accepted && !this.busy && !this.blocked;
    },
    title() {
      return this.$t("shop_connect.workspace.confirm_remove", {
        name: this.shopConnect.connect?.name,
      });
    },
  },
  watch: {
    active(active) {
      if (!active) this.reset();
    },
    canWrite(allowed) {
      if (!allowed) this.reset();
    },
  },
  methods: {
    reset() {
      this.accepted = false;
      this.confirming = false;
      if (this.$refs.disclosure) this.$refs.disclosure.open = false;
    },
    onToggle(event: Event) {
      if (!(event.currentTarget as HTMLDetailsElement).open) this.reset();
    },
    request() {
      if (this.canRemove && this.$refs.disclosure?.open) this.confirming = true;
    },
    restoreFocus() {
      const disclosure = this.$refs.disclosure as HTMLDetailsElement;
      if (!this.active || !disclosure?.open) return;
      if (this.canRemove) this.$refs.removeButton?.$el.focus();
      else disclosure.querySelector("summary")?.focus();
    },
    remove() {
      // Every guard is read again at the request boundary.
      if (
        !this.canRemove ||
        !this.active ||
        !this.confirming ||
        !this.$refs.disclosure?.open
      )
        return;
      this.confirming = false;
      this.$emit("update:busy", true);

      axios
        .delete(
          window.API.DELETE_SHOP_CONNECT(this.shop.id, this.shopConnect.id),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.$emit("delete", data.id);
          this.$router.push({ name: "BPageShopChannelConnect" });
          NotificationService.showSuccessAlert(
            null,
            this.$t("shop_connect.workspace.remove_success"),
          );
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.$emit("update:busy", false);
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-settings-remove {
  .sd-modern-disclosure {
    padding: 0;
  }
  .sd-modern-disclosure__summary,
  .sd-modern-disclosure__content {
    padding: 24px;
  }
  .sd-modern-disclosure__copy {
    h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
    p {
      margin: 5px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 22px;
    }
  }
  .widget-buttons {
    flex-wrap: wrap;
    gap: 8px;
  }
  @media (max-width: 600px) {
    .sd-modern-disclosure__summary,
    .sd-modern-disclosure__content {
      padding: 20px;
    }
    .widget-buttons > .sd-modern-button {
      max-width: 100%;
      height: auto;
      min-height: 44px;
      white-space: normal;
    }
  }
}

.b-connect-settings-remove__confirm {
  padding: 20px;
  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }
  p {
    margin: 8px 0 16px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }
}
.b-connect-settings-remove__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
