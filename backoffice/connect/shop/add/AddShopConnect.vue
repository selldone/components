<!--
  - Copyright (c) 2023-2026. Selldone® Business OS™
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
  "Connect a service": choose a service → set it up → connected.

  This file owns the flow only: which step is open, which service is chosen
  and what was saved. It names no service. Service-specific screens and rules
  live in ../../addons (see its README.md).
-->
<template>
  <div class="b-connect-flow sd-modern-canvas text-start">
    <header class="b-connect-flow__bar">
      <div class="b-connect-flow__title">
        <v-btn
          class="sd-modern-icon-button"
          icon
          variant="text"
          :aria-label="$t('global.actions.close')"
          @click="$emit('close')"
        >
          <connect-icon name="close" :size="18" />
        </v-btn>
        <div>
          <strong>{{ $t("shop_connect.onboarding.title") }}</strong>
          <span>{{ shop.title || shop.name }} · Connect OS</span>
        </div>
      </div>
      <ol
        class="b-connect-flow__steps"
        :aria-label="$t('shop_connect.onboarding.progress')"
      >
        <li
          v-for="(item, index) in steps"
          :key="item.key"
          :class="{
            'b-connect-flow__step--done': index < stepIndex,
            'b-connect-flow__step--now': index === stepIndex,
          }"
          :aria-current="index === stepIndex ? 'step' : undefined"
        >
          <span aria-hidden="true">
            <connect-icon v-if="index < stepIndex" name="tick" :size="13" />
            <template v-else>{{ $n(index + 1) }}</template>
          </span>
          {{ item.label }}
        </li>
      </ol>
      <span class="b-connect-flow__count">{{
        $t("shop_connect.onboarding.step_of", {
          step: $n(stepIndex + 1),
          total: $n(steps.length),
        })
      }}</span>
    </header>

    <main ref="main" class="b-connect-flow__main" tabindex="-1">
      <div class="b-connect-flow__column">
        <connect-done
          v-if="step === 'done'"
          :shop="shop"
          :connect="selected"
          v-bind="result"
          @again="openCatalog"
        />
        <connect-setup
          v-else-if="step === 'setup'"
          :key="selected.id"
          :shop="shop"
          :connect="selected"
          :initial-endpoint="initialEndpoint"
          :can-write="canWrite"
          :interrupted="interrupted"
          @back="openCatalog"
          @connected="onConnected"
        />
        <connect-catalog
          v-else
          :shop="shop"
          :services="services"
          :connections="connections"
          :loading="loading"
          :failed="failed"
          :quota="quota"
          :can-add="canAdd"
          @select="select"
          @retry="fetch"
        />
      </div>
    </main>
  </div>
</template>

<script lang="ts">
import { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions";
import ConnectCatalog from "./catalog/ConnectCatalog.vue";
import ConnectIcon from "./ConnectIcon.vue";
import ConnectDone from "./done/ConnectDone.vue";
import ConnectSetup from "./setup/ConnectSetup.vue";

/** Both lists fit in one request; the server allows at most this many rows. */
const PAGE = 200;

export default {
  name: "AddShopConnect",
  components: { ConnectCatalog, ConnectDone, ConnectIcon, ConnectSetup },
  emits: ["add", "close"],
  props: {
    shop: { type: Object, required: true },
    /** How many services the shop's plan can connect. */
    limit: { type: Number, default: null },
    /** The plan's name, for the usage line. */
    plan: { type: String, default: "" },
    /** Opens the setup of this catalog service at once (a link from outside). */
    initialSelectedConnectId: { type: Number, default: null },
    /** A store address to pre-fill, handed over with that link. */
    initialEndpoint: { type: String, default: null },
    /**
     * The catalog service the merchant was connecting when they left for the
     * provider. Back here, a saved connection means "Connected"; none means
     * the sign-in was not finished.
     */
    returningConnectId: { type: Number, default: null },
  },
  data: () => ({
    services: [],
    connections: [],
    /** Saved connections of the shop, including any past the first page. */
    used: null,
    loading: false,
    failed: false,

    step: "catalog",
    /** The catalog service being set up or just connected. */
    selected: null,
    /** `{ connection, retrySync, webhookFailed }` of the finished connect. */
    result: null,
    interrupted: false,
  }),
  computed: {
    steps() {
      return ["catalog", "setup", "done"].map((key) => ({
        key,
        label: this.$t(`shop_connect.onboarding.steps.${key}`),
      }));
    },
    stepIndex() {
      return this.steps.findIndex((item) => item.key === this.step);
    },
    canWrite() {
      return !!this.writeShopAccess(ShopPermissionRegions.CHANNELS.code);
    },
    quota() {
      return this.limit !== null && this.used !== null
        ? { used: this.used, max: this.limit, plan: this.plan }
        : null;
    },
    canAdd() {
      return this.canWrite && (!this.quota || this.used < this.limit);
    },
  },
  created() {
    this.fetch();
  },
  methods: {
    fetch() {
      this.loading = true;
      this.failed = false;
      const get = (url: string, params = {}) =>
        axios
          .get(url, { params: { offset: 0, limit: PAGE, ...params } })
          .then(({ data }) => {
            if (data.error) throw new Error(data.error_msg);
            return data;
          });
      Promise.all([
        get(window.API.GET_CONNECT_SERVICES(this.shop.id), {
          // The linked service is listed even when it is past the first page.
          contain:
            this.returningConnectId ||
            this.initialSelectedConnectId ||
            undefined,
        }),
        get(window.API.GET_SHOP_CONNECTS(this.shop.id)),
      ])
        .then(([catalog, saved]) => {
          this.services = catalog.connects || [];
          this.connections = saved.shop_connects || [];
          this.used = saved.total ?? this.connections.length;
          this.openLinked();
        })
        .catch(() => {
          this.failed = true;
        })
        .finally(() => {
          this.loading = false;
        });
    },

    /** Honors the link that opened the flow, once, when the lists are known. */
    openLinked() {
      if (this.step !== "catalog" || this.selected) return;
      const service = (id) => this.services.find((item) => item.id === id);

      const returning = service(this.returningConnectId);
      if (returning) {
        const connection = this.connectionOf(returning);
        if (connection) {
          this.selected = returning;
          this.result = { connection, retrySync: false, webhookFailed: false };
          this.show("done");
          return;
        }
        this.interrupted = true;
      }

      const linked = returning || service(this.initialSelectedConnectId);
      if (linked && this.canAdd && !this.connectionOf(linked)) {
        this.selected = linked;
        this.show("setup");
      }
    },

    connectionOf(connect) {
      return this.connections.find((item) => item.connect_id === connect.id);
    },

    select(connect) {
      if (!this.canAdd) return;
      this.interrupted = false;
      this.selected = connect;
      this.show("setup");
    },

    openCatalog() {
      this.interrupted = false;
      this.selected = this.result = null;
      this.show("catalog");
    },

    onConnected(result) {
      this.connections.push(result.connection);
      this.used++;
      this.result = result;
      this.show("done");
      this.$emit("add", result.connection);
    },

    show(step) {
      this.step = step;
      // A new step starts at its top, for the eyes and for the keyboard.
      this.$nextTick(() => {
        const main = this.$refs.main;
        if (!main) return;
        main.scrollTop = 0;
        main.focus({ preventScroll: true });
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-flow {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  // Only the step below the bar scrolls; the dialog around it never does.
  overflow: hidden;
  &__bar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    flex: none;
    gap: 16px;
    height: 64px;
    padding: 0 24px;
    border-block-end: 1px solid var(--sd-modern-border);
    background: rgb(var(--v-theme-surface));
  }
  &__title {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    > div {
      min-width: 0;
    }
    strong,
    span {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    strong {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }
    span {
      color: var(--sd-modern-muted);
      font-size: 11.5px;
      line-height: 16px;
    }
  }
  &__steps {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--sd-modern-muted);
      font-size: 12.5px;
      font-weight: 500;
      line-height: 18px;
      white-space: nowrap;
      // The line that leads to this step.
      &:not(:first-child)::before {
        content: "";
        width: 28px;
        height: 1.5px;
        margin-inline-end: 2px;
        background: rgba(var(--v-theme-on-surface), 0.14);
      }
      > span {
        display: grid;
        place-items: center;
        flex: none;
        width: 22px;
        height: 22px;
        border: 1.5px solid rgba(var(--v-theme-on-surface), 0.28);
        border-radius: 50%;
        font-size: 11px;
        font-weight: 600;
      }
    }
  }
  &__step--done,
  &__step--now {
    color: rgb(var(--v-theme-on-surface)) !important;
    &::before {
      background: rgba(var(--v-theme-on-surface), 0.4) !important;
    }
  }
  &__step--done > span {
    border-color: rgb(var(--v-theme-on-surface)) !important;
    background: rgb(var(--v-theme-on-surface));
    color: rgb(var(--v-theme-surface));
  }
  &__step--now {
    font-weight: 600 !important;
    > span {
      border-color: rgb(var(--v-theme-primary)) !important;
      background: rgb(var(--v-theme-primary));
      color: rgb(var(--v-theme-on-primary));
    }
  }
  &__count {
    display: none;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
  }
  &__main {
    // Positioned, so text kept for screen readers scrolls with its step.
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    outline: none;
  }
  &__column {
    width: min(1096px, calc(100% - 52px));
    margin: 0 auto;
    padding: 30px 0 40px;
  }
  // The three labels need about 760px beside the title; below that a count says the same.
  @media (max-width: 900px) {
    &__bar {
      display: flex;
      height: 60px;
      padding: 0 12px;
      gap: 10px;
    }
    &__title {
      flex: 1;
      > div > span {
        display: none;
      }
    }
    &__steps {
      display: none;
    }
    &__count {
      display: block;
    }
  }
  @media (max-width: 600px) {
    &__column {
      width: calc(100% - 24px);
      padding: 20px 0 28px;
    }
  }
  @media (pointer: coarse) {
    &__title > .sd-modern-icon-button {
      --sd-modern-icon-button-size: 44px;
    }
  }
}
</style>
