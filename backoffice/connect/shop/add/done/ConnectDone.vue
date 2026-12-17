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
  Step 3 of "Connect a service": the connection is saved. Says what is
  happening now and where the merchant goes next.
-->
<template>
  <section
    class="sd-modern-widget b-connect-done"
    aria-labelledby="connect-done"
  >
    <div class="b-connect-done__top">
      <span class="b-connect-done__logo">
        <connect-service-logo :connect="connect" :size="56" />
        <span
          role="img"
          :aria-label="$t('shop_connect.onboarding.catalog.connected')"
        >
          <connect-icon name="tick" :size="13" />
        </span>
      </span>
      <div class="b-connect-done__heading">
        <h1 id="connect-done" ref="title" tabindex="-1">
          {{ $t("shop_connect.onboarding.done.title", { name: connect.name }) }}
        </h1>
        <p>{{ summary }}</p>
      </div>
      <div class="b-connect-done__actions">
        <v-btn
          class="sd-modern-button"
          variant="outlined"
          @click="$emit('again')"
        >
          <connect-icon name="plus" :size="16" />
          {{ $t("shop_connect.onboarding.done.another") }}
        </v-btn>
        <v-btn
          class="sd-modern-button sd-modern-button--primary"
          color="primary"
          variant="flat"
          :to="route('BPageConnectDashboard')"
        >
          {{
            $t("shop_connect.onboarding.done.open_workspace", {
              name: connect.name,
            })
          }}
          <connect-icon name="forward" :size="15" />
        </v-btn>
      </div>
    </div>

    <div v-if="webhookFailed" class="sd-modern-notice b-connect-done__notice">
      <connect-icon class="sd-modern-notice__icon" name="alert" :size="16" />
      <p class="sd-modern-notice__content">
        <strong>{{
          $t("shop_connect.onboarding.done.webhook_title", {
            name: connect.name,
          })
        }}</strong>
        {{
          $t("shop_connect.onboarding.done.webhook_body", {
            name: connect.name,
          })
        }}
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        href="https://selldone.com/contact"
        target="_blank"
        rel="noopener"
      >
        {{ $t("shop_connect.onboarding.done.get_help") }}
      </v-btn>
    </div>

    <div
      v-if="!running"
      class="sd-modern-notice b-connect-done__notice"
      role="status"
    >
      <connect-icon class="sd-modern-notice__icon" name="alert" :size="16" />
      <p class="sd-modern-notice__content">
        <strong>{{ $t("shop_connect.onboarding.done.sync_title") }}</strong>
        {{ $t("shop_connect.onboarding.done.sync_body") }}
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :loading="busy"
        @click="startSync"
      >
        <connect-icon name="sync" :size="16" />
        {{ $t("shop_connect.onboarding.done.start_sync") }}
      </v-btn>
    </div>

    <h2>{{ $t("shop_connect.onboarding.done.next_title") }}</h2>
    <ul class="b-connect-done__next">
      <li v-for="tile in tiles" :key="tile.key">
        <span><connect-icon :name="tile.icon" :size="17" /></span>
        <strong>{{ tile.title }}</strong>
        <p>{{ tile.text }}</p>
        <v-btn
          class="sd-modern-button sd-modern-button--inline"
          variant="text"
          :to="route(tile.to)"
        >
          {{ tile.link }}
          <connect-icon name="forward" :size="14" />
        </v-btn>
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
import NotificationService from "../../../../../plugins/notification/NotificationService.ts";
import ConnectIcon from "../ConnectIcon.vue";
import ConnectServiceLogo from "../ConnectServiceLogo.vue";

export default {
  name: "ConnectDone",
  components: { ConnectIcon, ConnectServiceLogo },
  emits: ["again"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** The saved connection. */
    connection: { type: Object, required: true },
    /** The connection is saved, but its first sync could not be started. */
    retrySync: { type: Boolean, default: false },
    /** The provider did not accept the address for order updates. */
    webhookFailed: { type: Boolean, default: false },
  },
  data: () => ({
    busy: false,
    /** The merchant started the sync from here. */
    started: false,
  }),
  computed: {
    running() {
      return !this.retrySync || this.started;
    },
    mode() {
      return ["Dropshipping", "Migration", "Marketplace"].includes(
        this.connect.mode,
      )
        ? this.connect.mode
        : "Other";
    },
    summary() {
      const mode = this.$te(`connect_mode.${this.connect.mode}.title`)
        ? this.$t(`connect_mode.${this.connect.mode}.title`)
        : this.connect.mode;
      return [
        this.$t("shop_connect.onboarding.done.connected_to", {
          shop: this.shop.title || this.shop.name,
        }),
        this.$t(
          this.connection.test
            ? "shop_connect.onboarding.sync.limited"
            : "shop_connect.onboarding.done.full_sync",
        ),
        mode,
      ].join(" · ");
    },
    tiles() {
      const t = (key: string, values = {}) =>
        this.$t(`shop_connect.onboarding.done.${key}`, values);
      const kind =
        this.mode === "Migration"
          ? "catalog"
          : this.mode === "Marketplace"
            ? "listings"
            : "products";
      const what = this.$t(`shop_connect.onboarding.sync.what.${kind}`);
      const own = this.mode === "Dropshipping" ? "_dropshipping" : "";
      return [
        this.running
          ? {
              key: "sync",
              icon: "sync",
              title: t("running_title"),
              text: t(
                this.connection.test ? "running_limited" : "running_all",
                {
                  what,
                },
              ),
              link: t("running_action"),
              to: "BPageConnectDashboard",
            }
          : {
              key: "sync",
              icon: "sync",
              title: t("waiting_title"),
              text: t("waiting_body"),
              link: t("waiting_action"),
              to: "BPageConnectDashboard",
            },
        this.connect.read_products && {
          key: "products",
          icon: "box",
          title: t("products_title"),
          text: t(`products_body${own}`),
          link: t("products_action"),
          to: "BPageConnectProducts",
        },
        {
          key: "rules",
          icon: "tune",
          title: t("rules_title"),
          text: t(`rules_body${own}`),
          link: t("rules_action"),
          to: "BPageConnectSetting",
        },
      ].filter(Boolean);
    },
  },
  mounted() {
    // The step changed without a page load: move reading and keyboard focus to the result.
    this.$refs.title?.focus({ preventScroll: true });
  },
  methods: {
    route(name: string) {
      return { name, params: { shop_connect_id: this.connection.id } };
    },
    startSync() {
      if (this.busy) return;
      this.busy = true;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_REQUEST_SYNC(
            this.shop.id,
            this.connection.id,
          ),
          { reset: false },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          Object.assign(this.connection, data.shop_connect);
          this.started = true;
        })
        .catch((error) => NotificationService.showLaravelError(error))
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-done {
  padding: 30px 32px 32px;
  &__top {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px 16px;
  }
  &__logo {
    position: relative;
    display: inline-flex;
    flex: none;
    > span:last-child {
      position: absolute;
      inset-block-end: -6px;
      inset-inline-end: -6px;
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border: 2px solid rgb(var(--v-theme-surface));
      border-radius: 50%;
      background: rgb(var(--v-theme-success));
      color: #fff;
    }
  }
  &__heading {
    flex: 1 1 320px;
    min-width: 0;
    h1 {
      margin: 0;
      font-size: 23px;
      font-weight: 600;
      line-height: 31px;
      letter-spacing: -0.4px;
      outline: none;
    }
    p {
      margin: 3px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }
  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  &__notice {
    align-items: center;
    margin-block-start: 18px;
    font-size: 13px;
    line-height: 20px;
    strong {
      font-weight: 600;
    }
    // Beside a button the text is centered, so its icon is too. The shared
    // notice pins the icon to the first line; this has to outweigh it.
    &.sd-modern-notice > .sd-modern-notice__icon:first-child {
      align-self: center;
      margin-block-start: 0;
    }
  }
  // An icon beside a button's label.
  .v-btn :deep(.v-btn__content) {
    gap: 7px;
  }
  // The modern caption: small, light and widely spaced.
  > h2 {
    margin: 26px 0 10px;
    color: var(--sd-modern-muted);
    font-size: 10px;
    font-weight: 400;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }
  &__next {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      padding: 16px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 16px;
      > span {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin-block-end: 4px;
        border-radius: 9px;
        background: var(--sd-modern-inset);
        color: var(--sd-modern-muted);
      }
      > strong {
        font-size: 13px;
        font-weight: 600;
        line-height: 20px;
      }
      > p {
        flex: 1;
        margin: 0;
        color: var(--sd-modern-muted);
        font-size: 12px;
        line-height: 19px;
      }
      > .v-btn {
        align-self: flex-start;
        margin-block-start: 2px;
      }
    }
  }
  @media (max-width: 600px) {
    padding: 22px 18px;
    &__heading h1 {
      font-size: 21px;
    }
    &__actions {
      width: 100%;
      > .v-btn {
        flex: 1 1 auto;
      }
    }
  }
  @media (pointer: coarse) {
    &__actions > .v-btn {
      min-height: 44px;
    }
  }
}
</style>
