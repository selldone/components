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
  Step 2 of "Connect a service": account access, first sync and the Connect
  action for one service. It never names a service: a service with its own
  needs is handled by its add-on (../../../addons/README.md).
-->
<template>
  <div class="b-connect-setup">
    <header class="b-connect-setup__header">
      <v-btn
        class="sd-modern-icon-button"
        icon
        variant="text"
        :aria-label="$t('shop_connect.onboarding.setup.back')"
        :disabled="busy"
        @click="$emit('back')"
      >
        <connect-icon name="back" :size="18" />
      </v-btn>
      <connect-service-logo :connect="connect" :size="48" />
      <div class="b-connect-setup__heading">
        <h1>
          {{
            $t("shop_connect.onboarding.setup.title", { name: connect.name })
          }}
        </h1>
        <p>
          <span class="sd-modern-tag">{{ modeTag }}</span>
          <!-- The provider wrote this, maybe in another script than the page. -->
          <bdi>{{ connect.description }}</bdi>
        </p>
      </div>
    </header>

    <div class="b-connect-setup__grid">
      <section
        class="sd-modern-widget b-connect-setup__step"
        aria-labelledby="connect-setup-access"
      >
        <header>
          <span aria-hidden="true">{{ $n(1) }}</span>
          <div>
            <h2 id="connect-setup-access">
              {{ $t("shop_connect.onboarding.setup.access_title") }}
            </h2>
            <p>{{ accessIntro }}</p>
          </div>
        </header>
        <component
          :is="accessComponent"
          v-if="addon"
          :shop="shop"
          :connect="connect"
          :draft="draft"
          :params="params"
          :disabled="locked"
          @edit="failure = null"
        />
        <connect-setup-access
          v-else
          :shop="shop"
          :connect="connect"
          :params="params"
          :disabled="locked"
          :rejected="!!failure"
          @edit="failure = null"
        />
      </section>

      <section
        class="sd-modern-widget b-connect-setup__step"
        aria-labelledby="connect-setup-sync"
      >
        <header>
          <span aria-hidden="true">{{ $n(2) }}</span>
          <div>
            <h2 id="connect-setup-sync">
              {{ $t("shop_connect.onboarding.sync.title") }}
            </h2>
            <p>{{ $t("shop_connect.onboarding.sync.subtitle") }}</p>
          </div>
        </header>
        <connect-setup-sync
          :connect="connect"
          :params="params"
          :disabled="locked"
        />
      </section>

      <connect-setup-summary
        class="b-connect-setup__side"
        :connect="connect"
        :data="addon?.data"
        :removal="removalText"
      />

      <div
        class="b-connect-setup__bar"
        :class="`b-connect-setup__bar--${state}`"
        role="region"
        :aria-label="$t('shop_connect.onboarding.setup.bar_label')"
      >
        <div class="b-connect-setup__status" aria-live="polite">
          <v-progress-circular
            v-if="state === 'busy'"
            indeterminate
            size="18"
            width="2"
            aria-hidden="true"
          />
          <span
            v-else-if="state === 'error'"
            class="sd-modern-status__dot sd-modern-status__dot--error"
            aria-hidden="true"
          ></span>
          <connect-icon
            v-else
            :name="state === 'ready' ? 'check' : 'info'"
            :size="18"
          />
          <div>
            <strong>{{ status.lead }}</strong>
            <p>{{ status.sub }}</p>
          </div>
        </div>
        <div class="b-connect-setup__actions">
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            :disabled="busy"
            @click="$emit('back')"
          >
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            class="sd-modern-button sd-modern-button--primary"
            color="primary"
            variant="flat"
            :href="redirectLink || undefined"
            :disabled="!canWrite || !ready || busy"
            :loading="busy"
            @click="submit"
          >
            {{ primaryLabel }}
            <connect-icon v-if="redirect" name="ne" :size="15" />
          </v-btn>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineAsyncComponent } from "vue";
import NotificationService from "../../../../../plugins/notification/NotificationService.ts";
import ConnectIcon from "../ConnectIcon.vue";
import ConnectServiceLogo from "../ConnectServiceLogo.vue";
import ConnectSetupAccess from "./ConnectSetupAccess.vue";
import ConnectSetupSummary from "./ConnectSetupSummary.vue";
import ConnectSetupSync from "./ConnectSetupSync.vue";
import { findConnectAddon } from "../../../addons/index.ts";
import {
  credentialFields,
  isPrivate,
  isReady,
  loginLink,
  rememberPendingConnect,
  setupKind,
  syncDefaults,
  syncParams,
  tabStore,
  takePendingConnect,
} from "../connectSetup.ts";

export default {
  name: "ConnectSetup",
  components: {
    ConnectIcon,
    ConnectServiceLogo,
    ConnectSetupAccess,
    ConnectSetupSummary,
    ConnectSetupSync,
  },
  emits: ["back", "connected"],
  props: {
    shop: { type: Object, required: true },
    /** The catalog entry the merchant chose. */
    connect: { type: Object, required: true },
    /** A store address handed over by a link from the provider's side. */
    initialEndpoint: { type: String, default: null },
    canWrite: { type: Boolean, default: false },
    /** The merchant left for the provider and came back without a connection. */
    interrupted: { type: Boolean, default: false },
  },
  data: () => ({
    // Sync choices and the values of the catalog fields, by field name.
    params: syncDefaults(),
    // The add-on's own values. Secrets stay here until they are sent once.
    draft: null,
    busy: false,
    /** Why the last attempt failed, in the merchant's words. */
    failure: null,
  }),
  computed: {
    addon() {
      return findConnectAddon(this.connect);
    },
    accessComponent() {
      return this.addon && defineAsyncComponent(this.addon.access);
    },
    context() {
      return {
        shop: this.shop,
        connect: this.connect,
        shopConnect: null,
        params: this.params,
      };
    },
    ready() {
      return this.addon
        ? this.addon.ready(this.draft, this.context)
        : isReady(this.connect, this.params);
    },
    kind() {
      return this.addon
        ? this.addon.kind(this.draft, this.context)
        : setupKind(this.connect);
    },
    redirect() {
      return this.kind === "redirect";
    },
    requestParams() {
      return this.addon
        ? this.addon.params(this.draft, this.context)
        : syncParams(this.connect, this.params);
    },
    /** The provider's sign-in address, once the form is complete. */
    redirectLink() {
      return this.redirect && this.ready && this.canWrite
        ? loginLink(this.shop.id, this.connect.code, this.requestParams)
        : null;
    },
    locked() {
      return this.busy || !this.canWrite;
    },
    /** Where the merchant signs in: the service, or its own sign-in page. */
    place() {
      return this.addon?.place ? this.$t(this.addon.place) : this.connect.name;
    },
    modeTag() {
      const mode = this.$te(`connect_mode.${this.connect.mode}.title`)
        ? this.$t(`connect_mode.${this.connect.mode}.title`)
        : this.connect.mode;
      return isPrivate(this.connect)
        ? `${this.$t("shop_connect.onboarding.catalog.private")} · ${mode}`
        : mode;
    },
    accessIntro() {
      const name = this.connect.name;
      if (this.addon?.intro) return this.$t(this.addon.intro, { name });
      return this.$t(
        this.redirect && !credentialFields(this.connect).length
          ? "shop_connect.onboarding.setup.access_sign_in"
          : "shop_connect.onboarding.setup.access_keys",
        { name },
      );
    },
    removalText() {
      const message = this.addon?.removal?.(this.draft, this.context);
      return message ? this.$t(message.key, message.values || {}) : null;
    },
    state() {
      if (this.busy) return "busy";
      if (this.failure) return "error";
      return this.ready && this.canWrite ? "ready" : "blocked";
    },
    status() {
      const values = { name: this.connect.name, place: this.place };
      const t = (key: string) =>
        this.$t(`shop_connect.onboarding.bar.${key}`, values);
      if (this.state === "busy")
        return this.redirect
          ? { lead: t("leaving"), sub: t("leaving_body") }
          : { lead: t("connecting"), sub: t("connecting_body") };
      if (this.state === "error")
        return {
          lead: t("failed"),
          sub: `${this.failure} ${t("nothing_saved")}`,
        };
      if (!this.canWrite)
        return { lead: t("no_access"), sub: t("no_access_body") };
      if (!this.ready) return { lead: t("missing"), sub: t("missing_body") };
      return this.redirect
        ? { lead: t("ready_redirect"), sub: t("ready_redirect_body") }
        : { lead: t("ready"), sub: t("ready_body") };
    },
    primaryLabel() {
      if (this.failure) return this.$t("shop_connect.workspace.retry");
      return this.redirect
        ? this.$t("shop_connect.onboarding.bar.continue_to", {
            place: this.place,
          })
        : this.$t("shop_connect.onboarding.bar.connect", {
            name: this.connect.name,
          });
    },
  },
  created() {
    if (this.initialEndpoint) this.params.endpoint = this.initialEndpoint;
    this.draft = this.addon ? this.addon.draft(this.context) : null;
    if (this.interrupted)
      this.failure = this.$t("shop_connect.onboarding.bar.interrupted", {
        name: this.connect.name,
      });
  },
  mounted() {
    window.addEventListener("pageshow", this.onPageShow);
  },
  beforeUnmount() {
    window.removeEventListener("pageshow", this.onPageShow);
    // Leaving the step drops every typed secret.
    if (this.addon && this.draft) this.addon.clear(this.draft);
  },
  methods: {
    submit() {
      if (!this.canWrite || !this.ready || this.busy) return;
      this.failure = null;
      this.busy = true;
      if (this.redirect) {
        // The button's own link leaves the app; remember what to show on return.
        rememberPendingConnect(tabStore(), this.shop.id, this.connect.id);
        return;
      }

      axios
        .post(
          window.API.POST_SHOP_CONNECT_SETUP_DIRECT(
            this.shop.id,
            this.connect.code,
          ),
          this.requestParams,
        )
        .then(({ data }) => {
          if (!data || data.error || !data.shop_connect?.id) {
            this.fail(data?.error_msg);
            return;
          }
          this.$emit("connected", {
            connection: data.shop_connect,
            retrySync: data.retry_sync === true,
            webhookFailed: data.webhook_failed === true,
          });
        })
        .catch((error) => {
          this.fail(null);
          if (!this.addon?.failure) NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
    /** The merchant came back from the provider with the browser's Back button. */
    onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      this.busy = false;
      // Nothing to pick up later: they are already back on the form.
      takePendingConnect(tabStore(), this.shop.id);
    },
    /** An add-on's own message wins: a provider's answer can repeat a secret. */
    fail(serverMessage?: string | null) {
      const own = this.addon?.failure;
      this.failure = own
        ? this.$t(own.key, own.values || {})
        : serverMessage || this.$t("shop_connect.onboarding.bar.failed_body");
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-setup {
  &__header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 14px;
    margin-block-end: 20px;
  }
  &__heading {
    flex: 1 1 260px;
    min-width: 0;
    h1 {
      margin: 0;
      font-size: 23px;
      font-weight: 600;
      line-height: 31px;
      letter-spacing: -0.4px;
    }
    p {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
      margin: 3px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12.5px;
      line-height: 19px;
      > bdi {
        text-align: match-parent;
      }
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }
  &__step {
    padding: 22px 24px 24px;
    > header {
      display: flex;
      gap: 12px;
      margin-block-end: 16px;
      > span {
        display: grid;
        place-items: center;
        flex: none;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: var(--sd-modern-inset);
        font-size: 12px;
        font-weight: 600;
      }
      h2 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 26px;
      }
      p {
        margin: 1px 0 0;
        color: var(--sd-modern-muted);
        font-size: 13px;
        line-height: 20px;
      }
    }
  }
  // Stays in reach while the form is taller than the window, without moving anything.
  &__bar {
    position: sticky;
    inset-block-end: 16px;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px 18px;
    padding: 12px 14px;
    padding-inline-start: 18px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
    background: rgb(var(--v-theme-surface));
    box-shadow:
      0 -2px 14px rgba(var(--v-theme-on-surface), 0.06),
      0 6px 18px rgba(var(--v-theme-on-surface), 0.08);
    &--blocked {
      box-shadow: 0 1px 2px rgba(var(--v-theme-on-surface), 0.025);
    }
    &--error {
      border-color: rgba(var(--v-theme-error), 0.35);
    }
  }
  &__status {
    display: flex;
    align-items: center;
    flex: 1 1 280px;
    gap: 11px;
    min-width: 0;
    > svg,
    > .v-progress-circular {
      flex: none;
      color: var(--sd-modern-muted);
    }
    > .sd-modern-status__dot {
      flex: 0 0 8px;
      width: 8px;
      height: 8px;
    }
    strong {
      display: block;
      font-size: 13px;
      font-weight: 600;
      line-height: 20px;
    }
    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
  }
  &__actions {
    display: flex;
    gap: 10px;
    margin-inline-start: auto;
    // The arrow beside "Continue to …".
    .v-btn :deep(.v-btn__content) {
      gap: 7px;
    }
  }
  @media (min-width: 1000px) {
    &__grid {
      grid-template-columns: minmax(0, 1fr) 340px;
    }
    &__step,
    &__bar {
      grid-column: 1;
    }
    // Beside the steps, for as long as they run.
    &__side {
      grid-column: 2;
      grid-row: 1 / span 3;
    }
  }
  @media (max-width: 600px) {
    &__heading h1 {
      font-size: 21px;
      line-height: 29px;
    }
    &__step {
      padding: 18px 16px 20px;
    }
    &__bar {
      inset-block-end: 10px;
      padding: 14px;
    }
    &__actions {
      width: 100%;
      margin: 0;
      > .v-btn:last-child {
        flex: 1;
      }
    }
  }
  @media (pointer: coarse) {
    &__header > .sd-modern-icon-button {
      --sd-modern-icon-button-size: 44px;
    }
    &__actions > .v-btn {
      min-height: 44px;
    }
  }
}
</style>
