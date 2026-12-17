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
  <!-- ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ Import preferences ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂ -->
  <section class="sd-modern-widget b-connect-settings-imports text-start">
    <header class="b-connect-settings-imports__heading">
      <h2>
        <v-icon size="18" aria-hidden="true">download</v-icon
        >{{ $t("shop_connect.settings_flow.import_title") }}
      </h2>
      <p>{{ $t("shop_connect.settings_flow.import_body") }}</p>
    </header>
    <div class="b-connect-settings-imports__body">
      <v-text-field
        v-if="endpointField"
        v-model="params.endpoint"
        class="sd-modern-underlined-field"
        :readonly="!canWrite"
        :label="endpointField.title"
        :messages="endpointField.hint"
        variant="underlined"
      />
      <u-smart-switch
        v-model="params.test"
        accessible
        :readonly="!canWrite"
        :disabled="!connect.enable"
        :label="$t('shop_connect.workspace.sync_mode')"
        :false-title="$t('shop_connect.edit.test.false_title')"
        :false-description="$t('shop_connect.settings_flow.import_all')"
        false-icon="all_inclusive"
        :true-title="$t('global.commons.limited')"
        :true-description="$t('shop_connect.settings_flow.import_limited')"
        true-icon="science"
        class="my-3"
        border
      />

      <template v-if="connect.mode === 'Migration'">
        <!-- The tip is the platform's own catalog copy, bold tags included. -->
        <div class="py-2" v-html="$t('shop_connect.edit.migration_tips')"></div>
        <u-smart-switch
          v-model="params.keep_image_urls"
          accessible
          :readonly="!canWrite"
          :label="$t('shop_connect.workspace.image_handling')"
          :hint="$t('shop_connect.workspace.image_handling_body')"
          :false-title="$t('shop_connect.workspace.import_images')"
          :false-description="$t('shop_connect.workspace.import_images_body')"
          false-icon="cloud_upload"
          :true-title="$t('shop_connect.workspace.keep_images')"
          :true-description="$t('shop_connect.workspace.keep_images_body')"
          true-icon="link"
          class="my-5"
          color="primary"
          border
        />
      </template>

      <u-smart-switch
        v-if="connect.read_products"
        v-model="params.import_out_of_stock_products"
        accessible
        :readonly="!canWrite"
        :label="$t('shop_connect.workspace.stock')"
        :hint="$t('shop_connect.workspace.stock_body')"
        :false-title="$t('shop_connect.workspace.skip_stock')"
        :false-description="$t('shop_connect.settings_flow.skip_stock_short')"
        false-icon="inventory_2"
        :true-title="$t('shop_connect.workspace.import_stock')"
        :true-description="$t('shop_connect.workspace.import_stock_body')"
        true-icon="production_quantity_limits"
        class="my-5"
        color="primary"
        border
      />

      <shop-connect-settings-flow
        side-panel
        kind="import"
        :shop="shop"
        :connect="connect"
        :overwrite="overwrite"
        :limited="params.test"
        :import-zero="params.import_out_of_stock_products"
      />

      <!-- A full sync counts against the plan: show the room that is left. -->
      <v-expand-transition>
        <div v-if="!params.test">
          <u-fade-scroll>
            <div class="my-1 d-flex">
              <v-col v-for="quota in quotas" :key="quota" cols="12" sm="6">
                <b-shop-quota-card :quota-key="quota" elevation="0" />
              </v-col>
            </div>
          </u-fade-scroll>
        </div>
      </v-expand-transition>
    </div>
  </section>
</template>

<script lang="ts">
import USmartSwitch from "../../../../ui/smart/switch/USmartSwitch.vue";
import UFadeScroll from "../../../../ui/fade-scroll/UFadeScroll.vue";
import BShopQuotaCard from "../../../shop/quota/card/BShopQuotaCard.vue";
import ShopQuota from "@selldone/core-js/enums/shop/quota/ShopQuota.ts";
import ShopConnectSettingsFlow from "./flow/ShopConnectSettingsFlow.vue";

/**
 * 📥 What the next sync brings in. The choices live in `params`, which the
 * parent saves together with the policies.
 */
export default {
  name: "ShopConnectSettingsImports",
  components: {
    USmartSwitch,
    UFadeScroll,
    BShopQuotaCard,
    ShopConnectSettingsFlow,
  },
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** Shared with the parent: `endpoint`, `test` and the import choices. */
    params: { type: Object, required: true },
    overwrite: { type: Boolean, default: false },
    canWrite: { type: Boolean, default: false },
    /** The catalog's store-address field, when the service has one. */
    endpointField: { type: Object, default: null },
  },
  computed: {
    quotas() {
      return [
        this.connect.read_categories && ShopQuota.Category,
        this.connect.read_products && ShopQuota.Product,
        this.connect.read_customers && ShopQuota.Customer,
      ].filter(Boolean);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-settings-imports {
  min-width: 0;
  margin-block-end: 20px;
  padding: 24px;
  font-size: 13px;
  line-height: 22px;

  &__heading {
    margin-block-end: 18px;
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
  }
  &__body {
    min-width: 0;
  }
  @media (min-width: 1100px) {
    &__body {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      column-gap: 32px;
      align-items: start;
      > :not(.b-shop-connect-flow) {
        grid-column: 1;
      }
      > .b-shop-connect-flow {
        grid-column: 2;
        grid-row: 1 / span 6;
      }
    }
  }
  @media (max-width: 600px) {
    padding: 20px;
  }
}
</style>
