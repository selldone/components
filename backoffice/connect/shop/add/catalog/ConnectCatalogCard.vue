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
  One service in the catalog. A service the shop already uses opens its
  workspace; any other one starts its setup.
-->
<template>
  <component
    :is="connection ? 'router-link' : 'button'"
    v-bind="
      connection
        ? {
            to: {
              name: 'BPageConnectDashboard',
              params: { shop_connect_id: connection.id },
            },
          }
        : { type: 'button', disabled: locked }
    "
    class="b-connect-card"
    :class="{ 'b-connect-card--locked': locked && !connection }"
    @click="!connection && $emit('select', connect)"
  >
    <span class="b-connect-card__top">
      <connect-service-logo :connect="connect" />
      <span class="b-connect-card__title">
        <strong>{{ connect.name }}</strong>
        <span class="b-connect-card__method">
          <connect-icon :name="redirect ? 'ne' : 'key'" :size="13" />
          <span>{{ caption }}</span>
        </span>
      </span>
      <span v-if="connection" class="b-connect-card__connected">
        <span
          class="sd-modern-status__dot sd-modern-status__dot--success"
          aria-hidden="true"
        ></span>
        {{ $t("shop_connect.onboarding.catalog.connected") }}
      </span>
      <span v-else-if="isPrivate" class="sd-modern-tag">{{
        $t("shop_connect.onboarding.catalog.private")
      }}</span>
      <connect-icon
        v-else
        class="b-connect-card__go"
        :name="locked ? 'lock' : 'right'"
        :size="18"
      />
    </span>

    <!-- The provider wrote this, maybe in another script than the page. -->
    <span class="b-connect-card__body" dir="auto">{{
      connect.description
    }}</span>

    <span v-if="connection" class="b-connect-card__open">
      {{ $t("shop_connect.onboarding.catalog.open_workspace") }}
      <connect-icon name="forward" :size="14" />
    </span>
    <span v-else class="b-connect-card__data">
      <span v-for="chip in chips" :key="chip.key" :title="chip.title">
        <connect-icon
          :name="chip.incoming ? 'arrowin' : 'arrowout'"
          :size="13"
        />
        <span aria-hidden="true">{{ chip.label }}</span>
        <span class="sr-only">{{ chip.title }}</span>
      </span>
    </span>
  </component>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";
import ConnectServiceLogo from "../ConnectServiceLogo.vue";
import { dataMoves, isPrivate } from "../connectSetup.ts";

export default {
  name: "ConnectCatalogCard",
  components: { ConnectIcon, ConnectServiceLogo },
  emits: ["select"],
  props: {
    connect: { type: Object, required: true },
    /** The shop's saved connection to this service, when there is one. */
    connection: { type: Object, default: null },
    /** How the merchant gives access, in a few words. */
    caption: { type: String, required: true },
    /** The merchant finishes at the provider instead of typing details here. */
    redirect: { type: Boolean, default: false },
    /** The add-on's own list of what moves (`ConnectDataFlow[]`). */
    data: { type: Array, default: null },
    /** The plan has no free connection left. */
    locked: { type: Boolean, default: false },
  },
  computed: {
    isPrivate() {
      return isPrivate(this.connect);
    },
    chips() {
      return dataMoves(this.connect, this.data).map((move) => {
        const label = this.$t(move.label || `global.commons.${move.resource}`);
        return {
          key: move.key,
          incoming: move.incoming,
          label,
          title: this.$t(
            move.incoming
              ? "shop_connect.onboarding.catalog.data_in"
              : "shop_connect.onboarding.catalog.data_out",
            { data: label },
          ),
        };
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 18px;
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 1px 2px rgba(var(--v-theme-on-surface), 0.025);
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  text-align: start;
  text-decoration: none;
  cursor: pointer;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
  &:hover:not(:disabled) {
    border-color: rgba(var(--v-theme-on-surface), 0.2);
    box-shadow: var(--sd-modern-selected-shadow);
  }
  &:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }
  &--locked {
    cursor: default;
    opacity: 0.6;
  }
  &__top {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  &__title {
    flex: 1;
    min-width: 0;
    > strong {
      display: block;
      overflow: hidden;
      font-size: 14px;
      font-weight: 600;
      line-height: 21px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__method {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--sd-modern-muted);
    font-size: 11.5px;
    line-height: 17px;
    > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__connected {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 5px;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 17px;
  }
  &__go {
    flex: none;
    color: var(--sd-modern-muted);
  }
  // Two lines for every card, so the rows of the grid line up.
  &__body {
    display: -webkit-box;
    min-height: 38px;
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 12.5px;
    line-height: 19px;
    // Its own direction cuts the right end of a line; the card still aligns it.
    text-align: match-parent;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  &__open {
    display: flex;
    align-items: center;
    gap: 5px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
    line-height: 21px;
  }
  &__data {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    > span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      padding-inline-start: 6px;
      border-radius: 7px;
      background: var(--sd-modern-inset);
      font-size: 11px;
      line-height: 17px;
      white-space: nowrap;
      > svg {
        color: var(--sd-modern-muted);
      }
    }
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}
</style>
