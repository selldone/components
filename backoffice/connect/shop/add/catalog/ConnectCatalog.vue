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
  Step 1 of "Connect a service": every service the shop can connect, grouped
  by what it is for. Search and the kind filter work on the loaded catalog.
-->
<template>
  <div class="b-connect-catalog">
    <header class="b-connect-catalog__header">
      <connect-icon class="b-connect-catalog__glyph" name="plug" :size="22" />
      <div class="b-connect-catalog__heading">
        <h1>{{ $t("shop_connect.onboarding.title") }}</h1>
        <p>
          {{
            $t("shop_connect.onboarding.catalog.subtitle", {
              shop: shop.title || shop.name,
            })
          }}
        </p>
      </div>
      <p v-if="quota" class="b-connect-catalog__usage">
        <connect-icon name="plug" :size="16" />
        <span>{{
          $t("shop_connect.onboarding.catalog.usage", {
            used: $n(quota.used),
            max: $n(quota.max),
          })
        }}</span>
        <span
          >·
          {{
            $t("shop_connect.onboarding.catalog.plan", { plan: quota.plan })
          }}</span
        >
      </p>
    </header>

    <div v-if="full" class="sd-modern-notice b-connect-catalog__limit">
      <connect-icon class="sd-modern-notice__icon" name="lock" :size="16" />
      <p class="sd-modern-notice__content">
        <strong>{{
          $t("shop_connect.onboarding.catalog.limit_title", {
            max: $n(quota.max),
            plan: quota.plan,
          })
        }}</strong>
        {{ $t("shop_connect.onboarding.catalog.limit_body") }}
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :to="{ name: 'BPageShopSettingLicense' }"
      >
        {{ $t("shop_connect.onboarding.catalog.see_plans") }}
        <connect-icon name="forward" :size="15" />
      </v-btn>
    </div>

    <div class="b-connect-catalog__toolbar">
      <connect-catalog-search v-model="search" />
      <div
        v-if="chips.length > 2"
        class="b-connect-catalog__chips"
        role="group"
        :aria-label="$t('shop_connect.onboarding.catalog.filter')"
      >
        <button
          v-for="chip in chips"
          :key="chip.key"
          type="button"
          :aria-pressed="section === chip.section"
          @click="section = chip.section"
        >
          {{ chip.label }}
          <span>{{ $n(chip.count) }}</span>
        </button>
      </div>
    </div>

    <connect-catalog-skeleton
      v-if="loading && !services.length"
      :label="$t('shop_connect.onboarding.catalog.loading')"
    />

    <div
      v-else-if="failed"
      class="sd-modern-notice b-connect-catalog__error"
      role="alert"
    >
      <connect-icon class="sd-modern-notice__icon" name="info" :size="16" />
      <p class="sd-modern-notice__content">
        {{ $t("shop_connect.onboarding.catalog.error") }}
      </p>
      <v-btn
        class="sd-modern-button sd-modern-button--inline"
        variant="text"
        :loading="loading"
        @click="$emit('retry')"
      >
        {{ $t("shop_connect.workspace.retry") }}
      </v-btn>
    </div>

    <!-- ━━━━━━━━━━━━━━ Nothing to show ━━━━━━━━━━━━━━ -->
    <section v-else-if="!groups.length" class="b-connect-catalog__empty">
      <span><connect-icon name="search" :size="20" /></span>
      <h2>
        {{
          searching
            ? $t("shop_connect.onboarding.catalog.no_match", {
                query: search.trim(),
              })
            : $t("shop_connect.onboarding.catalog.empty")
        }}
      </h2>
      <p>
        {{
          $t(
            searching
              ? "shop_connect.onboarding.catalog.no_match_body"
              : "shop_connect.onboarding.catalog.empty_body",
          )
        }}
      </p>
      <div>
        <v-btn
          v-if="searching || section"
          class="sd-modern-button"
          variant="outlined"
          @click="reset"
        >
          <connect-icon name="close" :size="16" />
          {{ $t("shop_connect.onboarding.catalog.clear_search") }}
        </v-btn>
        <v-btn
          class="sd-modern-button"
          variant="outlined"
          :href="requestLink"
          target="_blank"
          rel="noopener"
        >
          <connect-icon name="send" :size="16" />
          {{ $t("shop_connect.onboarding.catalog.request_action") }}
        </v-btn>
      </div>
    </section>

    <!-- ━━━━━━━━━━━━━━ Services, by kind ━━━━━━━━━━━━━━ -->
    <template v-else>
      <section
        v-for="group in groups"
        :key="group.section"
        :aria-labelledby="`connect-catalog-${group.section}`"
      >
        <div class="b-connect-catalog__group">
          <div>
            <h2 :id="`connect-catalog-${group.section}`">
              {{
                $t(
                  `shop_connect.onboarding.catalog.groups.${group.section}.title`,
                )
              }}
            </h2>
            <span>{{
              $t(
                "shop_connect.onboarding.catalog.count",
                { count: $n(group.services.length) },
                group.services.length,
              )
            }}</span>
          </div>
          <p>
            {{
              $t(`shop_connect.onboarding.catalog.groups.${group.section}.body`)
            }}
          </p>
        </div>
        <div class="b-connect-catalog__grid">
          <connect-catalog-card
            v-for="card in group.cards"
            :key="card.connect.id"
            v-bind="card"
            :locked="!canAdd"
            @select="$emit('select', $event)"
          />
        </div>
      </section>

      <div class="sd-modern-notice b-connect-catalog__request">
        <connect-icon class="sd-modern-notice__icon" name="help" :size="16" />
        <p class="sd-modern-notice__content">
          <strong>{{
            $t("shop_connect.onboarding.catalog.request_title")
          }}</strong>
          {{ $t("shop_connect.onboarding.catalog.request_body") }}
        </p>
        <v-btn
          class="sd-modern-button sd-modern-button--inline"
          variant="text"
          :href="requestLink"
          target="_blank"
          rel="noopener"
        >
          {{ $t("shop_connect.onboarding.catalog.request_action") }}
          <connect-icon name="forward" :size="14" />
        </v-btn>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import ConnectCatalogCard from "./ConnectCatalogCard.vue";
import ConnectCatalogSearch from "./ConnectCatalogSearch.vue";
import ConnectCatalogSkeleton from "./ConnectCatalogSkeleton.vue";
import ConnectIcon from "../ConnectIcon.vue";
import { findConnectAddon } from "../../../addons/index.ts";
import { filterServices, groupServices, textFields } from "../connectSetup.ts";

export default {
  name: "ConnectCatalog",
  components: {
    ConnectCatalogCard,
    ConnectCatalogSearch,
    ConnectCatalogSkeleton,
    ConnectIcon,
  },
  emits: ["select", "retry"],
  props: {
    shop: { type: Object, required: true },
    /** Catalog entries the shop may connect. */
    services: { type: Array, default: () => [] },
    /** The shop's saved connections. */
    connections: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    failed: { type: Boolean, default: false },
    /** `{ used, max, plan }` of the shop's plan, once the connections are known. */
    quota: { type: Object, default: null },
    /** The merchant may start a new connection (permission and plan). */
    canAdd: { type: Boolean, default: true },
  },
  data: () => ({
    search: "",
    /** The catalog section shown; `null` shows every section. */
    section: null,
    requestLink: "https://selldone.com/contact",
  }),
  computed: {
    searching() {
      return !!(this.search || "").trim();
    },
    full() {
      return !!this.quota && this.quota.used >= this.quota.max;
    },
    /** Sections that match the search, whatever the kind filter says. */
    found() {
      return groupServices(
        filterServices(this.services, { search: this.search }),
      );
    },
    groups() {
      return this.found
        .filter((group) => !this.section || group.section === this.section)
        .map((group) => ({
          ...group,
          cards: group.services.map((connect) => ({
            connect,
            connection: this.connectionOf(connect),
            data: findConnectAddon(connect)?.data || null,
            ...this.method(connect),
          })),
        }));
    },
    chips() {
      const label = (key: string) =>
        this.$t(`shop_connect.onboarding.catalog.${key}`);
      return [
        {
          key: "all",
          section: null,
          label: label("all"),
          count: this.found.reduce(
            (sum, group) => sum + group.services.length,
            0,
          ),
        },
        ...this.found.map((group) => ({
          key: group.section,
          section: group.section,
          label: label(`groups.${group.section}.chip`),
          count: group.services.length,
        })),
      ];
    },
  },
  watch: {
    // A search can empty the chosen kind; its chip is then gone, so show all.
    found(found) {
      if (
        this.section &&
        !found.some((group) => group.section === this.section)
      )
        this.section = null;
    },
  },
  methods: {
    reset() {
      this.search = "";
      this.section = null;
    },
    connectionOf(connect) {
      return (
        this.connections.find((item) => item.connect_id === connect.id) || null
      );
    },
    /** How the merchant gives access, in a few words. */
    method(connect) {
      const addon = findConnectAddon(connect);
      if (addon?.caption)
        return { caption: this.$t(addon.caption), redirect: false };
      const titles = textFields(connect).map((item) => item.title);
      const t = (key: string, values = {}) =>
        this.$t(`shop_connect.onboarding.catalog.method.${key}`, values);
      if (!titles.length)
        return {
          caption: t("sign_in", { name: connect.name }),
          redirect: !connect.direct_setup,
        };
      const [first, second] = titles;
      return {
        caption:
          titles.length === 1
            ? first
            : titles.length === 2
              ? t("two", { first, second })
              : t("more", { first, count: this.$n(titles.length - 1) }),
        redirect: false,
      };
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-catalog {
  &__header {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 12px 13px;
  }
  &__glyph {
    margin-block-start: 5px;
    color: var(--sd-modern-muted);
  }
  &__heading {
    flex: 1 1 360px;
    min-width: 0;
    h1 {
      margin: 0;
      font-size: 23px;
      font-weight: 600;
      line-height: 31px;
      letter-spacing: -0.4px;
    }
    p {
      max-width: 620px;
      margin: 4px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 21px;
    }
  }
  &__usage {
    display: flex;
    align-items: center;
    flex: none;
    gap: 9px;
    margin: 0;
    padding: 8px 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    font-size: 12px;
    line-height: 18px;
    > svg,
    > span:last-child {
      color: var(--sd-modern-muted);
    }
  }
  &__limit {
    align-items: center;
    margin-block-start: 18px;
    border: 1px solid var(--sd-modern-border);
    background: rgb(var(--v-theme-surface));
  }
  .sd-modern-notice {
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
  &__toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 14px;
    margin-block-start: 22px;
  }
  // An icon beside a button's label.
  .v-btn :deep(.v-btn__content) {
    gap: 7px;
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
    margin-inline-start: auto;
    > button {
      display: inline-flex;
      align-items: center;
      flex: none;
      gap: 6px;
      height: 40px;
      padding: 0 13px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 12px;
      background: rgb(var(--v-theme-surface));
      color: rgb(var(--v-theme-on-surface));
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      white-space: nowrap;
      cursor: pointer;
      > span {
        color: var(--sd-modern-muted);
        font-weight: 400;
        font-variant-numeric: tabular-nums;
      }
      &[aria-pressed="true"] {
        // The inner ring keeps the chip's size when it is chosen.
        border-color: rgb(var(--v-theme-on-surface));
        box-shadow: inset 0 0 0 0.5px rgb(var(--v-theme-on-surface));
        font-weight: 600;
      }
      &:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: 2px;
      }
    }
  }
  &__group {
    margin: 28px 0 12px;
    > div {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 2px 10px;
    }
    h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
    span,
    p {
      color: var(--sd-modern-muted);
    }
    span {
      font-size: 12px;
      line-height: 18px;
    }
    p {
      max-width: 700px;
      margin: 2px 0 0;
      font-size: 12.5px;
      line-height: 19px;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  &__request {
    align-items: center;
    margin-block-start: 28px;
  }
  &__error {
    align-items: center;
    margin-block-start: 22px;
  }
  &__empty {
    display: flex;
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
    margin-block-start: 22px;
    padding: 44px 32px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 18px;
    background: rgb(var(--v-theme-surface));
    > span {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      margin-block-end: 8px;
      border-radius: 12px;
      background: var(--sd-modern-inset);
      color: var(--sd-modern-muted);
    }
    h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 24px;
      overflow-wrap: anywhere;
    }
    p {
      max-width: 520px;
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
    > div {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-block-start: 14px;
    }
  }

  @media (max-width: 600px) {
    &__heading {
      h1 {
        font-size: 22px;
        line-height: 30px;
      }
      p {
        font-size: 12px;
        line-height: 20px;
      }
    }
    &__usage {
      flex: 1 1 100%;
    }
    // One row to swipe through, so the services start higher on the screen.
    &__chips {
      flex-wrap: nowrap;
      width: 100%;
      margin: 0;
      padding-block-end: 2px;
      overflow-x: auto;
      // The cut-off chip already shows there is more; a scrollbar only adds a bar.
      scrollbar-width: none;
    }
    &__empty {
      padding: 32px 20px;
    }
  }
  @media (pointer: coarse) {
    &__chips > button {
      height: 44px;
    }
  }
}
</style>
