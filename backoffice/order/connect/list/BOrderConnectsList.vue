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
  <!-- ━━━━━━━━━━━━━━━━━━━━━━ Modern card: every provider order of this order, one row per provider ━━━━━━━━━━━━━━━━━━━━━━ -->
  <section
    v-if="modern"
    class="sd-modern-widget b-order-connect-modern text-start"
    :aria-label="$t('order_connect_list.modern.title')"
  >
    <u-widget-header
      class="sd-modern-form-header b-order-connect-modern__header"
    >
      <template #icon>
        <b-order-processing-icon name="connect" class="--icon" />
      </template>
      <template #title>
        {{ $t("order_connect_list.modern.title") }}
        <span class="b-order-connect-modern__count">{{
          connect_orders.length
        }}</span>
      </template>
      <template #append-actions>
        <span
          class="sd-modern-status sd-modern-status--plain b-order-connect-modern__status"
          role="status"
        >
          <span
            class="sd-modern-status__dot"
            :class="'sd-modern-status__dot--' + summary.tone"
            aria-hidden="true"
          ></span>
          {{ summary.label }}
        </span>
      </template>
    </u-widget-header>

    <p class="sd-modern-subtitle b-order-connect-modern__subtitle">
      <span>{{
        many
          ? $t("order_connect_list.modern.subtitle_many")
          : $t(
              "order_connect_list.modern.subtitle_one",
              { count: itemsCount },
              itemsCount,
            )
      }}</span>
      <v-tooltip
        location="top"
        content-class="sd-modern-tooltip text-start"
        :open-on-click="true"
        :open-on-focus="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            icon="info_outline"
            variant="text"
            class="sd-modern-icon-button sd-modern-info-button b-order-connect-modern__help"
            :aria-label="$t('order_connect_list.help_label')"
          ></v-btn>
        </template>
        <div class="sd-modern-tooltip__title">
          {{ $t("order_connect_list.modern.help_title") }}
        </div>
        <p class="b-order-connect-modern__help-line">
          <b>{{ $t("order_connect_list.modern.steps.sent") }}</b> ·
          {{ $t("order_connect_list.modern.help_sent") }}
        </p>
        <p class="b-order-connect-modern__help-line">
          <b>{{ $t("order_connect_list.modern.steps.confirmed") }}</b> ·
          {{ $t("order_connect_list.modern.help_confirmed") }}
        </p>
        <p class="b-order-connect-modern__help-line">
          <b>{{ $t("order_connect_list.modern.steps.shipped") }}</b> ·
          {{ $t("order_connect_list.modern.help_shipped") }}
        </p>
      </v-tooltip>
    </p>

    <!-- ━━━━━━━━━━━━━━━━ Where every provider order is (two or more providers) ━━━━━━━━━━━━━━━━ -->
    <div
      v-if="many"
      class="b-order-connect-modern__stages"
      role="group"
      :aria-label="$t('order_connect_list.modern.stages_label')"
    >
      <div
        v-for="column in columns"
        :key="column.key"
        class="b-order-connect-modern__stage"
      >
        <p class="sd-modern-eyebrow b-order-connect-modern__stage-title">
          {{ column.title }}
        </p>
        <div class="b-order-connect-modern__stage-body">
          <span
            class="b-order-connect-modern__stage-count"
            :class="{
              'b-order-connect-modern__stage-count--zero': !column.list.length,
            }"
            >{{ column.list.length }}</span
          >
          <span class="b-order-connect-modern__stage-logos">
            <span
              v-for="connect_order in column.list.slice(0, 3)"
              :key="connect_order.id"
              class="b-order-connect-modern__stage-logo"
            >
              <img
                v-if="connect_order.connect?.icon"
                :src="getShopImagePath(connect_order.connect.icon, 64)"
                :alt="connect_order.connect?.name"
                class="no-inv"
              />
              <span v-else>{{ initial(connect_order) }}</span>
              <span
                v-if="needsAttention(connect_order)"
                class="b-order-connect-modern__stage-alert"
                aria-hidden="true"
              ></span>
              <v-tooltip
                activator="parent"
                location="top"
                content-class="sd-modern-tooltip text-start"
              >
                {{ connect_order.connect?.name }}
              </v-tooltip>
            </span>
            <span
              v-if="column.list.length > 3"
              class="b-order-connect-modern__stage-more"
              >+{{ column.list.length - 3 }}</span
            >
          </span>
        </div>
      </div>
    </div>

    <!-- ━━━━━━━━━━━━━━━━ Provider rows ━━━━━━━━━━━━━━━━ -->
    <ul
      class="b-order-connect-modern__list"
      :aria-label="$t('order_connect_list.modern.list_label')"
    >
      <li
        v-for="connect_order in connect_orders"
        :key="connect_order.id"
        class="b-order-connect-modern__item"
      >
        <b-order-connect-item
          :basket="basket"
          :connect-order="connect_order"
          :shop="shop"
          :initially-open="!many || needsAttention(connect_order)"
          modern
          @show-edit-address="(cb) => $emit('show-edit-address', cb)"
        ></b-order-connect-item>
      </li>
    </ul>
  </section>

  <!-- ━━━━━━━━━━━━━━━━━━━━━━ Legacy card ━━━━━━━━━━━━━━━━━━━━━━ -->
  <div v-else class="widget shadow my-3 mx-1 mx-md-3">
    <u-widget-header>
      <template #icon>
        <b-order-processing-icon name="connect" class="--icon me-1" />
      </template>
      <template v-slot:title>
        Connect <span class="text-gradient bg-desert-hump">OS</span>
      </template>
    </u-widget-header>

    <v-list-subheader class="px-0">
      {{ $t("order_connect_list.subtitle") }}
    </v-list-subheader>

    <div
      class="text-start border-between-vertical -dashed"
      style="--border-color: #999"
    >
      <b-order-connect-item
        v-for="connect_order in connect_orders"
        :key="connect_order.id"
        :basket="basket"
        :connect-order="connect_order"
        :shop="shop"
        @show-edit-address="(cb) => $emit('show-edit-address', cb)"
      >
      </b-order-connect-item>
    </div>
  </div>
</template>

<script lang="ts">
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import BOrderConnectItem from "../../../order/connect/item/BOrderConnectItem.vue";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import {
  connectOrderNeedsAttention,
  connectOrderStatus,
} from "../ConnectOrderStatus.ts";

// Stage columns of the modern card, in the order a provider order moves.
const COLUMNS = [
  "awaiting_sync",
  "awaiting_confirmation",
  "awaiting_fulfillment",
  "fulfilled",
];

export default {
  name: "BOrderConnectsList",
  components: { BOrderProcessingIcon, UWidgetHeader, BOrderConnectItem },
  emits: ["show-edit-address"],
  props: {
    shop: {
      require: true,
      type: Object,
    },
    basket: {
      require: true,
      type: Object,
    },
    modern: {
      type: Boolean,
      default: false,
    },
  },

  computed: {
    connect_orders() {
      return this.basket.connect_orders;
    },
    many() {
      return this.connect_orders.length > 1;
    },
    // Items supplied by the connected providers (one provider: its items).
    itemsCount() {
      const ids = this.connect_orders.map((order) => order.connect_id);
      return (this.basket.items || [])
        .filter((item) => ids.includes(item.product?.connect_id))
        .reduce((sum, item) => sum + (item.count || 0), 0);
    },

    columns() {
      const columns = COLUMNS.map((key) => ({
        key,
        title: this.$t(`order_connect_list.modern.columns.${key}`),
        list: this.connect_orders.filter(
          (order) => connectOrderStatus(order) === key,
        ),
      }));
      const canceled = this.connect_orders.filter(
        (order) => connectOrderStatus(order) === "canceled",
      );
      if (canceled.length)
        columns.push({
          key: "canceled",
          title: this.$t("order_connect_list.modern.columns.canceled"),
          list: canceled,
        });
      return columns;
    },

    // One line for the whole card: problems first, then what waits on the merchant, then progress.
    summary() {
      const attention = this.connect_orders.filter((order) =>
        this.needsAttention(order),
      ).length;
      if (attention)
        return {
          tone: "error",
          label: this.$t(
            "order_connect_list.modern.summary_attention",
            { count: attention },
            attention,
          ),
        };

      const active = this.connect_orders.filter(
        (order) => connectOrderStatus(order) !== "canceled",
      );
      if (!active.length)
        return {
          tone: "error",
          label: this.$t("order_connect_list.status.canceled"),
        };

      const shipped = active.filter(
        (order) => connectOrderStatus(order) === "fulfilled",
      ).length;
      if (shipped === active.length)
        return {
          tone: "success",
          label: this.$t("order_connect_list.modern.summary_all_shipped"),
        };

      const waiting = active.filter(
        (order) => connectOrderStatus(order) === "awaiting_confirmation",
      ).length;
      if (waiting && this.many)
        return {
          tone: "warning",
          label: this.$t(
            "order_connect_list.modern.summary_to_confirm",
            { count: waiting },
            waiting,
          ),
        };
      if (!this.many)
        return {
          tone: "warning",
          label: this.$t(
            `order_connect_list.status.${connectOrderStatus(active[0])}`,
          ),
        };
      return {
        tone: "warning",
        label: this.$t("order_connect_list.modern.summary_shipped", {
          shipped,
          total: active.length,
        }),
      };
    },
  },

  methods: {
    needsAttention(connect_order) {
      return connectOrderNeedsAttention(connect_order);
    },
    initial(connect_order) {
      return (connect_order.connect?.name || "?")
        .trim()
        .charAt(0)
        .toUpperCase();
    },
  },
};
</script>

<style lang="scss" scoped>
// Modern order-processing card: the same shell and stage columns as the Vendors card.
.b-order-connect-modern {
  container: order-connects / inline-size;

  &.sd-modern-widget {
    padding: 20px;
    margin-block-end: 18px;
    border-radius: 16px;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
  }
  &__header {
    margin-block-end: 0;
  }
  &__header :deep(h2) {
    font-family: inherit;
    font-size: 18px;
    font-weight: 500;
    line-height: 24px;
  }
  &__count {
    margin-inline-start: 8px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    font-weight: 400;
  }
  &__status {
    white-space: nowrap;
  }
  &__subtitle {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 19px;
  }
  &__help {
    pointer-events: auto;
  }
  &__help-line {
    margin: 0;

    b {
      font-weight: 600;
    }
  }

  // Stage columns: unboxed cells divided by straight rules.
  &__stages {
    display: flex;
    flex-wrap: wrap;
    row-gap: 12px;
    margin: 16px -14px 4px;
  }
  &__stage {
    flex: 1 1 110px;
    min-width: 0;
    padding: 4px 14px;

    & + & {
      border-inline-start: 1px solid var(--sd-modern-border);
    }
  }
  &__stage-title {
    margin: 0;
  }
  &__stage-body {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 28px;
    margin-block-start: 6px;
  }
  &__stage-count {
    font-size: 18px;
    font-weight: 500;
    line-height: 24px;

    &--zero {
      color: var(--sd-modern-muted);
      opacity: 0.6;
    }
  }
  &__stage-logos {
    display: flex;
    align-items: center;
  }
  &__stage-logo {
    position: relative;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 0 0 2px rgb(var(--v-theme-surface));
    font-size: 11px;
    font-weight: 600;

    & + & {
      margin-inline-start: -6px;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 7px;
    }
  }
  // Red dot on a provider logo: that provider reported a problem.
  // z-index keeps it above the next overlapping logo.
  &__stage-alert {
    position: absolute;
    z-index: 1;
    top: -3px;
    inset-inline-end: -3px;
    width: 8px;
    height: 8px;
    border: 2px solid rgb(var(--v-theme-surface));
    border-radius: 50%;
    background: rgb(var(--v-theme-error));
  }
  &__stage-more {
    margin-inline-start: 4px;
    color: var(--sd-modern-muted);
    font-size: 12px;
  }

  &__list {
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }
  &__item {
    padding-block: 6px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  // Keep the semantic red readable inside the Smart invert content window.
  .smart-invert &__stage-alert {
    filter: invert(1);
  }

  // Narrow: a two-column grid, so wrapped rows never start with a stray divider.
  @container order-connects (max-width: 600px) {
    &__stages {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px 16px;
      margin-inline: 0;
    }
    &__stage {
      padding: 0;

      & + & {
        border-inline-start: 0;
      }
    }
    &__stage-title {
      overflow-wrap: anywhere;
    }
  }
  @media (max-width: 600px) {
    &.sd-modern-widget {
      padding: 18px 16px;
    }
  }
}
</style>
