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
  <!-- ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ Provider connection ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ -->
  <section class="sd-modern-widget b-connect-settings-provider text-start">
    <header class="b-connect-settings-provider__heading">
      <h2>
        <v-icon size="18" aria-hidden="true">settings_ethernet</v-icon
        >{{ $t("shop_connect.settings_flow.setup_title") }}
      </h2>
      <p>
        {{
          $t("shop_connect.settings_flow.setup_body", {
            provider: connect.name,
          })
        }}
      </p>
    </header>

    <div class="b-connect-settings-provider__service">
      <connect-service-logo :connect="connect" :size="40" />
      <div>
        <strong>{{ connect.name }}</strong>
        <p>{{ modeDescription }}</p>
      </div>
    </div>
    <div v-if="resources.length" class="b-connect-settings-provider__tags">
      <span v-for="resource in resources" :key="resource" class="sd-modern-tag">
        {{ $t(`global.commons.${resource}`) }}
      </span>
    </div>

    <!-- ───── Saved access, and the fields that replace it ───── -->
    <div :class="{ 'b-connect-settings-provider__credentials': credential }">
      <div v-if="credential" class="b-connect-settings-provider__summary">
        <span class="b-connect-settings-provider__lock">
          <v-icon size="20" aria-hidden="true">lock_outline</v-icon>
        </span>
        <div class="b-connect-settings-provider__copy">
          <div class="b-connect-settings-provider__label">
            <strong>{{ credential.label }}</strong>
            <bdi v-if="credential.detail" dir="ltr" class="text-break">{{
              credential.detail
            }}</bdi>
            <span
              class="sd-modern-status sd-modern-status--plain b-connect-settings-provider__state"
            >
              <v-icon
                v-if="shopConnect.has_credentials === true"
                size="14"
                color="success"
                aria-hidden="true"
                >check</v-icon
              >
              {{ $t(`shop_connect.settings_flow.credential_${presence}`) }}
            </span>
          </div>
          <p>
            {{
              $t(
                presence === "missing"
                  ? "shop_connect.settings_flow.credential_missing_body"
                  : "shop_connect.settings_flow.credentials_replace_hint",
              )
            }}
          </p>
        </div>
        <v-btn
          v-if="replaceable && !showInputs"
          class="sd-modern-button sd-modern-button--compact"
          variant="outlined"
          :disabled="!canWrite"
          @click="$emit('replace')"
        >
          <v-icon start size="16" aria-hidden="true">edit</v-icon
          >{{
            $t("shop_connect.settings_flow.replace_credential", {
              field: credential.label,
            })
          }}
        </v-btn>
        <v-btn
          v-else-if="replacing"
          class="sd-modern-button sd-modern-button--compact"
          variant="text"
          :disabled="loading"
          @click="$emit('cancel')"
          >{{ $t("shop_connect.settings_flow.cancel_replacement") }}</v-btn
        >
      </div>

      <!-- 🧩 A service add-on draws its own fields; they write only to its draft. -->
      <component
        :is="accessComponent"
        v-if="accessComponent"
        class="b-connect-settings-provider__inputs"
        :shop="shop"
        :connect="connect"
        :shop-connect="shopConnect"
        :draft="draft"
        :params="params"
        :disabled="!canWrite || loading"
        :replacing="showInputs"
      />
      <v-expand-transition v-else>
        <div
          v-if="fields.length && showInputs"
          class="b-connect-settings-provider__inputs"
        >
          <v-text-field
            v-for="field in fields"
            :key="field.name"
            v-model="params[field.name]"
            class="sd-modern-underlined-field"
            :readonly="!canWrite || loading"
            type="password"
            autocomplete="new-password"
            :label="
              $t('shop_connect.settings_flow.new_credential', {
                field: field.title,
              })
            "
            :messages="field.hint"
            variant="underlined"
          />
        </div>
      </v-expand-transition>
    </div>

    <v-expand-transition>
      <div v-if="dirty || unsaved" class="sd-modern-notice my-4" role="status">
        <v-icon size="18" aria-hidden="true">sync_problem</v-icon>
        <div>
          <strong>{{
            $t(
              unsaved
                ? "shop_connect.settings_flow.settings_unsaved"
                : "shop_connect.workspace.reconnect_title",
            )
          }}</strong>
          <p class="ma-0">
            {{
              $t(
                unsaved
                  ? "shop_connect.settings_flow.save_before_reconnect"
                  : "shop_connect.settings_flow.reconnect_hint",
              )
            }}
          </p>
        </div>
      </div>
    </v-expand-transition>

    <div class="b-connect-settings-provider__help">
      {{ $t("shop_connect.settings_flow.reconnect_scope") }}
      <p v-if="!addon">
        {{ $t("shop_connect.settings_flow.reconnect_effects") }}
      </p>
    </div>

    <!-- A sign-in service is reached by the button's own link; the rest post from here. -->
    <div class="widget-buttons b-connect-settings-provider__actions">
      <v-btn
        class="sd-modern-button"
        :disabled="!canWrite || blocked || (redirect && !link)"
        :loading="loading"
        :variant="dirty ? 'elevated' : 'outlined'"
        :color="blocked ? undefined : 'primary'"
        :href="redirect ? link || undefined : undefined"
        size="x-large"
        @click="$emit(redirect ? 'leave' : 'connect')"
      >
        <v-icon start aria-hidden="true">sync</v-icon>
        {{ $t("shop_connect.settings_flow.reconnect_action") }}
        <connect-service-logo class="mx-2" :connect="connect" :size="22" />
        {{ connect.name }}
        <v-icon v-if="redirect" end aria-hidden="true">{{
          $t("icons.chevron_next")
        }}</v-icon>
      </v-btn>
    </div>
  </section>
</template>

<script lang="ts">
import { defineAsyncComponent } from "vue";
import { Connect } from "@selldone/core-js";
import ConnectServiceLogo from "../add/ConnectServiceLogo.vue";
import { dataFlows } from "../add/connectSetup.ts";

/**
 * 🔑 The saved access of a connection and the way to replace it. A view only:
 * the parent owns the values, the request and every rule that blocks it.
 */
export default {
  name: "ShopConnectSettingsProvider",
  components: { ConnectServiceLogo },
  emits: ["replace", "cancel", "connect", "leave"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    shopConnect: { type: Object, required: true },
    /** The service's add-on when it also drives this section. */
    addon: { type: Object, default: null },
    /** The add-on's own values; secrets live only here. */
    draft: { type: Object, default: null },
    /** Shared with the parent: catalog credential fields are typed into it. */
    params: { type: Object, required: true },
    /** Catalog fields that replace the saved credentials. */
    fields: { type: Array, default: () => [] },
    /** The saved access to show, or nothing when the provider keeps it all. */
    credential: { type: Object, default: null },
    showInputs: { type: Boolean, default: false },
    replacing: { type: Boolean, default: false },
    canWrite: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
    /** A new credential is typed and waits for Reconnect. */
    dirty: { type: Boolean, default: false },
    /** Shop settings are changed and not saved yet. */
    unsaved: { type: Boolean, default: false },
    /** The merchant finishes at the provider's own sign-in page. */
    redirect: { type: Boolean, default: false },
    /** That page's address, once the form is complete. */
    link: { type: String, default: null },
  },
  computed: {
    accessComponent() {
      return this.addon && defineAsyncComponent(this.addon.access);
    },
    presence() {
      const saved = this.shopConnect.has_credentials;
      return saved === true ? "saved" : saved === false ? "missing" : "private";
    },
    replaceable() {
      return !!this.addon || this.fields.length > 0;
    },
    modeDescription() {
      const mode = Connect.Modes[this.connect.mode];
      return mode && this.$t(mode.desc);
    },
    resources() {
      return dataFlows(this.connect)
        .filter((flow) => flow.read)
        .map((flow) => flow.resource);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-settings-provider {
  min-width: 0;
  padding: 24px;
  font-size: 13px;
  line-height: 22px;

  &__heading {
    margin-block-end: 16px;
    h2 {
      display: flex;
      align-items: center;
      gap: 9px;
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
    p {
      margin: 6px 0 0;
      color: var(--sd-modern-muted);
      overflow-wrap: anywhere;
    }
  }
  &__service {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-block: 16px 12px;
    strong {
      font-weight: 500;
      line-height: 20px;
    }
    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 20px;
    }
  }
  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-block-end: 8px;
    .sd-modern-tag {
      color: rgb(var(--v-theme-on-surface));
      background: var(--sd-modern-inset);
    }
  }
  &__credentials {
    margin-block: 20px 16px;
    padding: 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: var(--sd-modern-inset);
  }
  &__summary {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
  }
  &__lock {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
  }
  &__label {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  &__copy {
    min-width: 0;
    strong {
      font-weight: 600;
      line-height: 20px;
    }
    p {
      margin: 6px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 20px;
    }
  }
  &__state {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 7px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 6px;
    background: rgb(var(--v-theme-surface));
    font-size: 12px;
    line-height: 20px;
  }
  &__credentials &__inputs {
    margin-block-start: 12px;
  }
  &__help {
    margin-block: 16px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 20px;
    p {
      margin: 6px 0 0;
    }
  }
  &__actions.widget-buttons {
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    width: 100%;
    max-width: none;
    margin-inline: 0;
    padding: 0;
    > .sd-modern-button {
      flex: 0 1 auto;
      width: auto;
      margin: 0;
    }
  }

  @media (max-width: 600px) {
    padding: 20px;
    &__summary {
      grid-template-columns: 32px minmax(0, 1fr);
      align-items: start;
      > .v-btn {
        grid-column: 1 / -1;
        width: 100%;
        max-width: 100%;
        height: auto;
        min-height: 44px;
        :deep(.v-btn__content) {
          white-space: normal;
          text-align: start;
        }
      }
    }
    &__lock {
      width: 32px;
      height: 32px;
      border-radius: 8px;
    }
    &__actions.widget-buttons > .sd-modern-button {
      max-width: 100%;
      height: auto;
      min-height: 44px;
      white-space: normal;
    }
  }
}
</style>
