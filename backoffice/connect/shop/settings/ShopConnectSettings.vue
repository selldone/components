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
  <div class="b-shop-connect-settings sd-modern-form text-start">
    <shop-connect-settings-policies
      v-show="showPolicySettings"
      v-model:enable="enable"
      v-model:overwrite="overwrite"
      v-model:auto-confirm="auto_confirm"
      v-model:shipping="shipping"
      :shop="shop"
      :connect="connect"
      :section="settingsSection"
      :can-write="can_write"
    />

    <shop-connect-settings-imports
      v-show="showsSettingsSection('imports')"
      :shop="shop"
      :connect="connect"
      :params="params"
      :overwrite="overwrite"
      :can-write="can_write"
      :endpoint-field="endpointFormField"
    />

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Save Action  ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <s-widget-buttons v-show="showSettingsSave" class="sd-modern-form-actions">
      <div class="b-shop-connect-settings__save-copy" role="status">
        <strong>{{
          $t(
            hasSettingsChanges
              ? "shop_connect.settings_flow.settings_unsaved"
              : "shop_connect.settings_flow.settings_saved",
          )
        }}</strong>
        <p>{{ $t("shop_connect.settings_flow.save_hint") }}</p>
      </div>
      <v-btn
        class="sd-modern-button"
        :disabled="!can_write || !hasSettingsChanges || loading || busy_delete"
        :loading="busy_set"
        :color="hasSettingsChanges ? 'primary' : undefined"
        size="x-large"
        variant="elevated"
        @click="updateConnect"
      >
        <v-icon start aria-hidden="true">save</v-icon>
        {{ $t("shop_connect.settings_flow.save_action") }}
      </v-btn>
    </s-widget-buttons>

    <shop-connect-settings-provider
      v-show="showsSettingsSection('provider')"
      :shop="shop"
      :connect="connect"
      :shop-connect="shopConnect"
      :addon="settingsAddon"
      :draft="draft"
      :params="params"
      :fields="setupFormFields"
      :credential="credentialSummary"
      :show-inputs="showCredentialInputs"
      :replacing="replacingCredentials"
      :can-write="can_write"
      :loading="loading"
      :blocked="setupActionBlocked || missingEndpoint"
      :dirty="hasConnectSetupChanges"
      :unsaved="hasSettingsChanges"
      :redirect="setupKind === 'redirect'"
      :link="connect_link"
      @replace="replacingCredentials = true"
      @cancel="cancelCredentialReplacement"
      @connect="setupDirect"
      @leave="loading = true"
    />

    <shop-connect-settings-remove
      v-show="showsSettingsSection('remove')"
      v-model:busy="busy_delete"
      :shop="shop"
      :shop-connect="shopConnect"
      :active="showsSettingsSection('remove')"
      :can-write="can_write"
      :blocked="busy_set || loading"
      :consequence="delete_label"
      @delete="$emit('delete', $event)"
    />
  </div>
</template>

<script lang="ts">
import SWidgetButtons from "../../../../ui/widget/buttons/SWidgetButtons.vue";
import NotificationService from "../../../../plugins/notification/NotificationService.ts";
import { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions";
import { findConnectAddon } from "../../addons/index.ts";
import {
  credentialFields,
  endpointField,
  loginLink,
  normalized,
  setupKind,
  syncDefaults,
  syncParams,
} from "../add/connectSetup.ts";
import ShopConnectSettingsPolicies from "./ShopConnectSettingsPolicies.vue";
import ShopConnectSettingsImports from "./ShopConnectSettingsImports.vue";
import ShopConnectSettingsProvider from "./ShopConnectSettingsProvider.vue";
import ShopConnectSettingsRemove from "./ShopConnectSettingsRemove.vue";

/** Shop preferences that one Save stores, in the order they are compared. */
const SYNC_KEYS = [
  "endpoint",
  "test",
  "keep_image_urls",
  "import_out_of_stock_products",
];

/**
 * ⚙️ Settings of one saved connection.
 *
 * Two separate writes live here and never mix:
 *  - Save stores shop preferences (policies and import choices). It can never
 *    carry a credential.
 *  - Reconnect sends new credentials, or opens the provider's sign-in page. It
 *    waits until the preferences are saved.
 * A service add-on (`../../addons`) may take over the credential part.
 */
export default {
  name: "ShopConnectSettings",
  components: {
    SWidgetButtons,
    ShopConnectSettingsPolicies,
    ShopConnectSettingsImports,
    ShopConnectSettingsProvider,
    ShopConnectSettingsRemove,
  },
  emits: ["edit", "delete"],
  props: {
    shop: { type: Object, required: true },
    shopConnect: { type: Object, required: true },
    /** The one section on screen, or nothing to show them all. */
    settingsSection: { type: String, default: null },
  },
  data: () => ({
    connect: null,
    enable: false,
    auto_confirm: false,
    shipping: false,
    overwrite: false,

    // Import choices, the store address and, while they are being replaced,
    // the catalog credential fields by name.
    params: syncDefaults(),
    // The add-on's own values. Write-only inputs stay out of every snapshot.
    draft: null,
    saved_settings: null,
    replacingCredentials: false,

    loading: false, // Reconnect
    busy_set: false, // Save
    busy_delete: false, // Remove
  }),
  computed: {
    addon() {
      return findConnectAddon(this.connect);
    },
    /** The add-on, when it also drives the credential part of this page. */
    settingsAddon() {
      return this.addon?.settings ? this.addon : null;
    },
    context() {
      return {
        shop: this.shop,
        connect: this.connect,
        shopConnect: this.shopConnect,
        params: this.params,
      };
    },
    can_write() {
      return this.writeShopAccess(ShopPermissionRegions.CHANNELS.code);
    },
    showPolicySettings() {
      return (
        !this.settingsSection ||
        ["behavior", "products", "orders", "shipping"].includes(
          this.settingsSection,
        )
      );
    },
    showSettingsSave() {
      return this.showPolicySettings || this.settingsSection === "imports";
    },
    credentialFormFields() {
      return this.settingsAddon ? [] : credentialFields(this.connect);
    },
    endpointFormField() {
      return endpointField(this.connect);
    },
    // The store address is an import setting, not a secret to replace.
    setupFormFields() {
      return this.credentialFormFields;
    },
    credentialFieldLabel() {
      return this.credentialFormFields.length === 1
        ? this.credentialFormFields[0].title
        : this.$t("shop_connect.settings_flow.credentials_title");
    },
    /** What the Provider card says is saved; nothing when the provider keeps it all. */
    credentialSummary() {
      if (!this.settingsAddon) return { label: this.credentialFieldLabel };
      const saved = this.settingsAddon.settings.credential(this.context);
      return saved && { label: this.$t(saved.label), detail: saved.detail };
    },
    showCredentialInputs() {
      return (
        this.shopConnect.has_credentials === false || this.replacingCredentials
      );
    },
    connectionSettingsSnapshot() {
      return {
        enable: this.enable,
        auto_confirm: this.auto_confirm,
        shipping: this.shipping,
        overwrite: this.overwrite,
        endpoint: this.params.endpoint,
        test: this.params.test,
        keep_image_urls: this.request_params.keep_image_urls,
        import_out_of_stock_products:
          this.request_params.import_out_of_stock_products,
      };
    },
    hasSettingsChanges() {
      return (
        !!this.saved_settings &&
        JSON.stringify(normalized(this.connectionSettingsSnapshot)) !==
          JSON.stringify(this.saved_settings)
      );
    },
    /** A new credential is typed and waits for Reconnect. */
    hasConnectSetupChanges() {
      if (this.settingsAddon)
        return this.settingsAddon.settings.dirty(this.draft);
      return this.credentialFormFields.some((item) =>
        String(this.params[item.name] || "").trim(),
      );
    },
    setupActionBlocked() {
      if (this.busy_set || this.busy_delete) return true;
      // Save first: a reconnect must not apply preferences nobody confirmed.
      if (this.hasSettingsChanges) return true;
      if (this.settingsAddon) {
        if (!this.settingsAddon.ready(this.draft, this.context)) return true;
        return !!this.credentialSummary && !this.showCredentialInputs;
      }
      if (!this.credentialFormFields.length) return false;
      return !this.showCredentialInputs || !this.hasConnectSetupChanges;
    },
    /** The store address is an import preference; without it there is nothing to reach. */
    missingEndpoint() {
      return (
        !this.settingsAddon && !!this.endpointFormField && !this.params.endpoint
      );
    },
    /** `direct` posts from here; `redirect` finishes at the provider. */
    setupKind() {
      return this.settingsAddon
        ? this.settingsAddon.kind(this.draft, this.context)
        : setupKind(this.connect);
    },
    /** The shop's own choices for the service; never an add-on's secret. */
    request_params() {
      return syncParams(this.connect, this.params);
    },
    connect_link() {
      if (this.setupKind !== "redirect") return null;
      if (this.settingsAddon)
        return this.settingsAddon.ready(this.draft, this.context)
          ? loginLink(
              this.shop.id,
              this.connect.code,
              this.settingsAddon.params(this.draft, this.context),
            )
          : null;
      if (this.missingEndpoint) return null;
      return loginLink(this.shop.id, this.connect.code, this.request_params);
    },
    /** What disconnecting does: the add-on's wording, or the mode's. */
    delete_label() {
      const own = this.addon?.removal?.(this.draft, this.context);
      if (own) return this.$t(own.key, own.values);
      const key =
        { Migration: "remove_migration", Dropshipping: "remove_dropshipping" }[
          this.connect.mode
        ] || "remove_service";
      return this.$t(`shop_connect.workspace.${key}`, {
        name: this.connect.name,
      });
    },
  },
  watch: {
    // A half-typed credential never follows the merchant to another shop,
    // another connection or a session that lost its access.
    can_write(allowed) {
      if (!allowed) this.cancelCredentialReplacement();
    },
    "shop.id"() {
      this.cancelCredentialReplacement();
    },
    "shopConnect.id"() {
      this.cancelCredentialReplacement();
    },
  },

  created() {
    const saved = this.shopConnect;
    this.connect = saved.connect;
    this.enable = saved.enable;
    this.auto_confirm = saved.auto_confirm;
    this.shipping = saved.shipping;
    this.overwrite = saved.overwrite;

    if (saved.endpoint) this.params.endpoint = saved.endpoint;
    // A service that is not published yet only ever runs a limited sync.
    this.params.test = saved.test || !this.connect.enable;
    this.params.keep_image_urls = saved.settings?.keep_image_urls === true;
    this.params.import_out_of_stock_products =
      saved.settings?.import_out_of_stock_products === true;

    this.draft = this.addon ? this.addon.draft(this.context) : null;
    this.rememberSavedConnectionSettings();
  },
  beforeUnmount() {
    this.cancelCredentialReplacement();
  },

  methods: {
    showsSettingsSection(section: string) {
      return !this.settingsSection || this.settingsSection === section;
    },
    cancelCredentialReplacement() {
      if (this.addon && this.draft) this.addon.clear(this.draft);
      for (const item of this.credentialFormFields)
        delete this.params[item.name];
      this.replacingCredentials = false;
    },
    rememberSavedConnectionSettings() {
      this.saved_settings = normalized(this.connectionSettingsSnapshot);
    },
    /**
     * A reconnect can change what is saved (the provider may switch the
     * connection on, or restore its shipping default). Take the server's values
     * as the new baseline, and keep whatever the merchant changed meanwhile.
     */
    reconcileConnectionSettings(connection, submittedSettings) {
      const received = { ...submittedSettings };
      for (const key of [
        "enable",
        "auto_confirm",
        "shipping",
        "overwrite",
        "endpoint",
        "test",
      ]) {
        if (Object.prototype.hasOwnProperty.call(connection, key))
          received[key] = connection[key];
      }
      if (connection.settings) {
        for (const key of ["keep_image_urls", "import_out_of_stock_products"])
          received[key] =
            this.request_params[key] === undefined
              ? undefined
              : connection.settings[key] === true;
      }
      const current = this.connectionSettingsSnapshot;
      for (const key of Object.keys(received)) {
        if (current[key] !== submittedSettings[key]) continue;
        if (SYNC_KEYS.includes(key)) this.params[key] = received[key];
        else this[key] = received[key];
      }
      this.saved_settings = normalized(received);
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━ 🔑 Reconnect ━━━━━━━━━━━━━━━━━━━━━━━
    setupDirect() {
      if (!this.can_write || this.loading || this.setupActionBlocked) return;
      if (this.setupKind !== "direct" || this.missingEndpoint) return;
      this.loading = true;
      const addon = this.settingsAddon;
      const submittedSettings = this.connectionSettingsSnapshot;
      const shopId = this.shop.id;
      const connectionId = this.shopConnect.id;
      // An add-on's own message wins: a provider's answer can repeat a secret.
      const fail = (message?: string) =>
        NotificationService.showErrorAlert(
          null,
          addon?.failure
            ? this.$t(addon.failure.key, addon.failure.values)
            : message || this.$t("shop_connect.workspace.request_error"),
        );

      axios
        .post(
          window.API.POST_SHOP_CONNECT_SETUP_DIRECT(shopId, this.connect.code),
          addon ? addon.params(this.draft, this.context) : this.request_params,
        )
        .then(({ data }) => {
          // An answer for another shop, connection or session is dropped.
          if (
            !this.can_write ||
            this.shop.id !== shopId ||
            this.shopConnect.id !== connectionId
          )
            return;
          if (data.error) return fail(data.error_msg);
          const connection = data.shop_connect;
          if (
            !connection ||
            typeof connection !== "object" ||
            Array.isArray(connection) ||
            connection.id !== connectionId
          )
            return fail();

          this.reconcileConnectionSettings(connection, submittedSettings);
          this.$emit("edit", connection);
          this.cancelCredentialReplacement();
          NotificationService.showSuccessAlert(
            null,
            addon?.success
              ? this.$t(addon.success.key, addon.success.values)
              : this.$t("shop_connect.settings_flow.reconnected", {
                  name: this.connect.name,
                }),
          );
        })
        .catch((error) => {
          if (addon?.failure) fail();
          else NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.loading = false;
        });
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━ 💾 Save ━━━━━━━━━━━━━━━━━━━━━━━
    updateConnect() {
      if (!this.can_write || this.busy_set || this.busy_delete || this.loading)
        return;
      this.busy_set = true;
      const submittedSettings = this.connectionSettingsSnapshot;

      axios
        .put(
          window.API.PUT_UPDATE_SHOP_CONNECT(this.shop.id, this.shopConnect.id),
          { code: this.connect.code, ...submittedSettings },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.$emit("edit", data.shop_connect);
          // Only what was sent is acknowledged; later edits stay unsaved.
          this.saved_settings = normalized(submittedSettings);
          NotificationService.showSuccessAlert(
            null,
            this.$t("shop_connect.settings_flow.settings_saved"),
          );
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_set = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-shop-connect-settings {
  width: 100%;
  max-width: none;

  &__save-copy {
    flex: 1 1 240px;
    text-align: start;
    strong {
      font-size: 12px;
      font-weight: 500;
      line-height: 20px;
    }
    p {
      margin: 3px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 20px;
    }
  }
  :deep(.sd-modern-form-actions.widget-buttons) {
    justify-content: flex-end;
    width: 100%;
    max-width: none;
    margin-inline: 0;
    margin-block: 0 24px;
    padding: 0;
    > .sd-modern-button {
      flex-grow: 0;
      margin: 0;
    }
  }

  // One type scale for every section of the page.
  :deep(.sd-modern-button) {
    min-height: 40px;
    padding: 9px 15px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }
  :deep(.s--smart-select h3) {
    font-size: 13px;
    font-weight: 500;
    line-height: 22px;
  }
  :deep(.s--smart-select .mnh b) {
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }
  :deep(.s--smart-select .small) {
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 20px;
    opacity: 1 !important;
  }
  :deep(.sd-modern-underlined-field .v-field__input),
  :deep(.sd-modern-underlined-field .v-label) {
    font-size: 13px;
  }
  @media (max-width: 600px) {
    // Below 16px an iPhone zooms the page when a field takes focus.
    :deep(.sd-modern-underlined-field .v-field__input) {
      font-size: 16px;
    }
    :deep(.widget-buttons > .sd-modern-button) {
      max-width: 100%;
      height: auto;
      min-height: 44px;
      white-space: normal;
    }
  }
}
</style>
