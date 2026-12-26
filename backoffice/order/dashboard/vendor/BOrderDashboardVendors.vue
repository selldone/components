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
  <!-- Modern order-processing card: every vendor order of this order in one card, one row per vendor. -->
  <section
    class="sd-modern-widget b-order-vendors text-start"
    :aria-label="$t('order_vendor.modern.title')"
  >
    <u-widget-header class="sd-modern-form-header b-order-vendors__header">
      <template #icon>
        <b-order-processing-icon name="vendor" class="--icon" />
      </template>
      <template #title>
        {{ $t("order_vendor.modern.title") }}
        <span class="b-order-vendors__count">{{ vendorOrders.length }}</span>
      </template>
      <template #append-actions>
        <span
          class="sd-modern-status sd-modern-status--plain b-order-vendors__status"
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

    <p class="sd-modern-subtitle b-order-vendors__subtitle">
      <span>{{
        $t(
          isService
            ? "order_vendor.modern.services"
            : many
              ? "order_vendor.modern.subtitle_many"
              : "order_vendor.modern.subtitle_one",
        )
      }}</span>
      <v-tooltip
        location="top"
        content-class="sd-modern-tooltip text-start"
        :open-on-focus="true"
        :open-on-click="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            icon="info_outline"
            variant="text"
            class="sd-modern-icon-button sd-modern-info-button b-order-vendors__help"
            :aria-label="$t('order_vendor.modern.help_label')"
          ></v-btn>
        </template>
        {{ $t(isService ? "order_vendor.modern.service_help" : "order_vendor.modern.help") }}
      </v-tooltip>
    </p>

    <!-- ━━━━━━━━━━━━━━━━ Where every vendor is (two or more vendors) ━━━━━━━━━━━━━━━━ -->
    <div
      v-if="many"
      class="b-order-vendors__stages"
      role="group"
      :aria-label="$t('order_vendor.modern.stages_label')"
    >
      <div
        v-for="column in columns"
        :key="column.key"
        class="b-order-vendors__stage"
        :class="{ 'b-order-vendors__stage--stopped': column.stopped }"
      >
        <p class="sd-modern-eyebrow b-order-vendors__stage-title">
          <span
            v-if="column.stopped"
            class="sd-modern-status__dot sd-modern-status__dot--error"
            aria-hidden="true"
          ></span>
          {{ column.title }}
        </p>
        <div class="b-order-vendors__stage-body">
          <span
            class="b-order-vendors__stage-count"
            :class="{
              'b-order-vendors__stage-count--zero': !column.list.length,
            }"
            >{{ column.list.length }}</span
          >
          <span class="b-order-vendors__stage-logos">
            <span
              v-for="vendor_order in column.list.slice(0, 3)"
              :key="vendor_order.id"
              class="b-order-vendors__stage-logo"
            >
              <img
                v-if="vendor_order.vendor?.icon"
                :src="getShopImagePath(vendor_order.vendor.icon, 64)"
                :alt="vendor_order.vendor?.name"
                class="no-inv"
              />
              <span v-else>{{ initial(vendor_order) }}</span>
              <v-tooltip
                activator="parent"
                location="top"
                content-class="sd-modern-tooltip text-start"
              >
                {{ vendor_order.vendor?.name }}
              </v-tooltip>
            </span>
            <span
              v-if="column.list.length > 3"
              class="b-order-vendors__stage-more"
              >+{{ column.list.length - 3 }}</span
            >
          </span>
        </div>
      </div>
    </div>

    <!-- ━━━━━━━━━━━━━━━━ Vendor rows ━━━━━━━━━━━━━━━━ -->
    <ul
      class="b-order-vendors__list"
      :aria-label="$t('order_vendor.modern.list_label')"
    >
      <li
        v-for="vendor_order in vendorOrders"
        :id="'order-vendor-' + vendor_order.id"
        :key="vendor_order.id"
        class="b-order-vendors__item"
      >
        <b-order-dashboard-vendor
          :basket="basket"
          :shop="shop"
          :vendor-order="vendor_order"
          :initially-open="
            !many || (!!vendor_order.reject && !isCanceled(vendor_order))
          "
          modern
          @update-vendor-order-status="
            (payload) => $emit('update-vendor-order-status', payload)
          "
          @fetch-order="$emit('fetch-order')"
        ></b-order-dashboard-vendor>
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
import { Basket } from "@selldone/core-js";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import BOrderDashboardVendor from "./BOrderDashboardVendor.vue";

export default {
  name: "BOrderDashboardVendors",
  components: { BOrderProcessingIcon, UWidgetHeader, BOrderDashboardVendor },
  emits: ["update-vendor-order-status", "fetch-order"],
  props: {
    shop: { required: true, type: Object },
    basket: { required: true, type: Object },
    vendorOrders: { required: true, type: Array },
  },

  computed: {
    isService() {
      return this.basket.type === ProductType.SERVICE.code;
    },
    many() {
      return this.vendorOrders.length > 1;
    },

    // Every vendor order shares the basket type, so one stage list fits all of them.
    states() {
      const states = {
        [ProductType.PHYSICAL.code]: Basket.PhysicalOrderStates,
        [ProductType.VIRTUAL.code]: Basket.VirtualOrderStates,
        [ProductType.FILE.code]: Basket.FileOrderStates,
        [ProductType.SERVICE.code]: Basket.ServiceOrderStates,
        [ProductType.SUBSCRIPTION.code]: Basket.SubscriptionOrderStates,
      }[this.basket.type];
      return states ? Object.values(states) : [];
    },

    columns() {
      const active = this.vendorOrders.filter(
        (vendor_order) => !this.isStopped(vendor_order),
      );
      const columns = this.states.map((state) => ({
        key: state.code,
        title: this.$t(state.name),
        list: active.filter(
          (vendor_order) => vendor_order.delivery_state === state.code,
        ),
      }));
      const stopped = this.vendorOrders.filter((vendor_order) =>
        this.isStopped(vendor_order),
      );
      if (stopped.length) {
        columns.push({
          key: "stopped",
          title: this.$t("order_vendor.modern.stopped"),
          list: stopped,
          stopped: true,
        });
      }
      return columns;
    },

    summary() {
      const rejected = this.vendorOrders.filter(
        (vendor_order) => vendor_order.reject && !this.isCanceled(vendor_order),
      ).length;
      if (rejected) {
        return {
          tone: "error",
          label: this.$t(
            "order_vendor.modern.status_attention",
            { count: rejected },
            rejected,
          ),
        };
      }
      const active = this.vendorOrders.filter(
        (vendor_order) => !this.isStopped(vendor_order),
      );
      if (!active.length) {
        return {
          tone: "error",
          label: this.$t("order_vendor.modern.canceled"),
        };
      }
      const last = this.states[this.states.length - 1]?.code;
      if (
        active.every((vendor_order) => vendor_order.delivery_state === last)
      ) {
        return {
          tone: "success",
          label: this.$t(this.isService ? "order_vendor.modern.services_completed" : "order_vendor.modern.status_all_delivered"),
        };
      }
      const sent = this.states.findIndex(
        (state) => state.code === Basket.PhysicalOrderStates.SentOrder.code,
      );
      if (sent < 0 || !this.many) {
        // One vendor (or a type without a sending step): show its own stage.
        const state = this.states.find(
          (s) => s.code === active[0].delivery_state,
        );
        const waiting =
          active[0].delivery_state === Basket.PhysicalOrderStates.CheckQueue.code &&
          (!this.isService || active[0].vendor?.access);
        return {
          tone: "warning",
          label: waiting
            ? this.$t("order_vendor.modern.waiting")
            : state
              ? this.$t(state.name)
              : "",
        };
      }
      const sentCount = active.filter(
        (vendor_order) =>
          this.states.findIndex(
            (state) => state.code === vendor_order.delivery_state,
          ) >= sent,
      ).length;
      return {
        tone: "warning",
        label: this.$t("order_vendor.modern.status_sent", {
          sent: sentCount,
          total: active.length,
        }),
      };
    },
  },

  methods: {
    isCanceled(vendor_order) {
      return vendor_order.status === Basket.Status.Canceled.code;
    },
    isStopped(vendor_order) {
      return !!vendor_order.reject || this.isCanceled(vendor_order);
    },
    initial(vendor_order) {
      return (vendor_order.vendor?.name || "?").trim().charAt(0).toUpperCase();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-vendors {
  container: order-vendors / inline-size;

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
    &--stopped {
      flex: 1.3 1 150px;
    }
  }
  &__stage-title {
    display: flex;
    align-items: center;
    gap: 6px;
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
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    overflow: hidden;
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
    }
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

  // Narrow: a two-column grid, so wrapped rows never start with a stray divider.
  @container order-vendors (max-width: 600px) {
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
