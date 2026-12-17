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
  <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Connection · Products · Orders · Shipping ▂▂▂▂▂▂▂▂▂▂▂▂ -->
  <div class="b-connect-settings-policies">
    <section
      v-for="policy in policies"
      v-show="!section || section === policy.section"
      :key="policy.section"
      class="sd-modern-widget b-connect-settings-policies__policy"
      :class="{ 'b-connect-settings-policies__policy--flow': policy.flow }"
    >
      <header class="b-connect-settings-policies__heading">
        <div>
          <h2>
            <v-icon size="18" aria-hidden="true">{{ policy.icon }}</v-icon>{{
              policy.title
            }}
          </h2>
          <p>{{ policy.body }}</p>
        </div>
        <span
          v-if="policy.status"
          class="sd-modern-status sd-modern-status--plain"
        >
          <span
            class="sd-modern-status__dot"
            :class="
              enable ? 'text-success' : 'b-connect-settings-policies__muted'
            "
            aria-hidden="true"
          ></span>
          {{
            $t(
              enable
                ? "shop_connect.workspace.enabled"
                : "shop_connect.workspace.disabled",
            )
          }}
        </span>
      </header>
      <u-smart-switch
        accessible
        :model-value="$props[policy.model]"
        :aria-label="policy.title"
        :readonly="!canWrite"
        v-bind="policy.choice"
        false-gray
        border
        @update:model-value="$emit(`update:${policy.model}`, $event)"
      />
      <div
        v-if="policy.hint"
        class="sd-modern-notice b-connect-settings-policies__hint"
      >
        <v-icon size="16" aria-hidden="true">info_outline</v-icon>
        <p>{{ policy.hint }}</p>
      </div>
      <shop-connect-settings-flow
        v-if="policy.flow"
        side-panel
        :kind="policy.flow"
        :shop="shop"
        :connect="connect"
        v-bind="policy.flowState"
      />
    </section>
  </div>
</template>

<script lang="ts">
import USmartSwitch from "../../../../ui/smart/switch/USmartSwitch.vue";
import ShopConnectSettingsFlow from "./flow/ShopConnectSettingsFlow.vue";

/**
 * 🎛 How a saved connection behaves: one card per policy, each with the diagram
 * that shows what the choice changes. The values belong to the parent.
 */
export default {
  name: "ShopConnectSettingsPolicies",
  components: { USmartSwitch, ShopConnectSettingsFlow },
  emits: [
    "update:enable",
    "update:overwrite",
    "update:autoConfirm",
    "update:shipping",
  ],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** The one section on screen, or nothing to show them all. */
    section: { type: String, default: null },
    canWrite: { type: Boolean, default: false },
    enable: { type: Boolean, default: false },
    overwrite: { type: Boolean, default: false },
    autoConfirm: { type: Boolean, default: false },
    shipping: { type: Boolean, default: false },
  },
  computed: {
    policies() {
      const t = (key: string, values?: Record<string, unknown>) =>
        this.$t(`shop_connect.settings_flow.${key}`, values || {});
      return [
        {
          section: "behavior",
          model: "enable",
          icon: "cable",
          title: t("connection_title"),
          body: t("connection_body"),
          status: true,
          choice: {
            falseTitle: this.$t("global.commons.disable"),
            falseDescription: t("connection_paused"),
            falseIcon: "pause",
            trueTitle: this.$t("global.commons.enable"),
            trueDescription: this.$t("shop_connect.edit.enable.true_desc"),
            trueIcon: "cloud_sync",
          },
        },
        {
          section: "products",
          model: "overwrite",
          icon: "inventory_2",
          title: t("catalog_title"),
          body: t("catalog_body"),
          choice: {
            falseTitle: t("catalog_keep"),
            falseDescription: t("catalog_keep_body"),
            falseIcon: "edit_off",
            trueTitle: t("catalog_replace"),
            trueDescription: t("catalog_replace_body"),
            trueIcon: "mode_edit",
          },
          flow: "catalog",
          flowState: { enabled: this.enable, overwrite: this.overwrite },
        },
        this.connect.confirm && {
          section: "orders",
          model: "autoConfirm",
          icon: "shopping_bag",
          title: t("orders_title"),
          body: t("orders_body"),
          choice: {
            falseTitle: t("orders_manual_title"),
            falseDescription: t("orders_manual_body"),
            falseIcon: "person_outline",
            trueTitle: t("orders_auto_title"),
            trueDescription: t("orders_auto_body"),
            trueIcon: "flash_auto",
          },
          flow: "orders",
          flowState: { enabled: this.enable, autoConfirm: this.autoConfirm },
        },
        this.connect.shipping && {
          section: "shipping",
          model: "shipping",
          icon: "local_shipping",
          title: t("shipping_title"),
          body: t("shipping_body"),
          choice: {
            falseTitle: t("shipping_shop_title"),
            falseDescription: t("shipping_shop_body"),
            trueTitle: t("shipping_provider_title", {
              provider: this.connect.name,
            }),
            trueDescription: t("shipping_provider_body"),
            trueIcon: "local_shipping",
          },
          hint: t("shipping_latency"),
          flow: "shipping",
          flowState: { shipping: this.shipping },
        },
      ].filter(Boolean);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-settings-policies {
  display: grid;
  gap: 20px;
  margin-block-end: 16px;

  &__policy {
    min-width: 0;
    padding: 24px;
  }
  &__heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-block-end: 18px;
    > div {
      min-width: 0;
    }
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
      font-size: 12px;
      line-height: 20px;
    }
    .sd-modern-status {
      flex-shrink: 0;
      margin-block-start: 2px;
      font-size: 12px;
      font-weight: 400;
      line-height: 20px;
    }
  }
  &__muted {
    color: var(--sd-modern-muted);
  }
  &__hint {
    margin-block-start: 12px;
    font-size: 12px;
    line-height: 20px;
    p {
      margin: 0;
    }
  }

  // The diagram sits beside the choice once there is room for both.
  @media (min-width: 1100px) {
    &__policy--flow {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      grid-template-rows: auto auto minmax(0, 1fr);
      column-gap: 32px;
      align-items: start;
      > :not(.b-shop-connect-flow) {
        grid-column: 1;
      }
      > .b-shop-connect-flow {
        grid-column: 2;
        grid-row: 1 / span 3;
        padding-block-start: 0;
      }
    }
  }
  @media (max-width: 600px) {
    &__policy {
      padding: 18px;
    }
    &__heading {
      flex-wrap: wrap;
      gap: 8px;
    }
  }
}
</style>
