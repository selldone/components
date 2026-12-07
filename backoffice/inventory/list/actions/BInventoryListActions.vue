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

<template>
  <div class="b-inventory-list-actions">
    <v-btn
      :to="{ name: 'BPageProductEdit', params: { product_id: product.id } }"
      class="sd-modern-icon-button"
      icon
      variant="text"
      :aria-label="$t('inventory_list.stock.edit_label', { title: product.title })"
    >
      <v-icon size="18" aria-hidden="true">edit</v-icon>
      <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t("inventory_list.stock.edit") }}</v-tooltip>
    </v-btn>

    <v-menu location="bottom end" content-class="sd-modern-menu">
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          class="sd-modern-icon-button"
          icon
          variant="text"
          :aria-label="$t('inventory_list.stock.more', { title: product.title })"
        >
          <v-icon size="18" aria-hidden="true">more_vert</v-icon>
        </v-btn>
      </template>
      <v-list class="sd-modern-menu__list" density="compact">
        <v-list-item
          :to="{ name: 'BPageProductInventory', params: { product_id: product.id } }"
          prepend-icon="layers"
          :title="$t('inventory_list.stock.variants_and_stock')"
        />
        <v-list-item
          :to="{ name: 'BPageProductDashboard', params: { product_id: product.id } }"
          prepend-icon="insights"
          :title="$t('inventory_list.stock.dashboard')"
        />
        <v-list-item
          :href="storeLink"
          target="_blank"
          rel="noopener noreferrer"
          prepend-icon="storefront"
          :title="$t('inventory_list.stock.view_on_store')"
          :aria-label="`${$t('inventory_list.stock.view_on_store')} · ${$t('inventory_list.stock.new_tab')}`"
        >
          <template #append><v-icon size="16" aria-hidden="true">north_east</v-icon></template>
        </v-list-item>
      </v-list>
    </v-menu>
  </div>
</template>

<script lang="ts">
import { ShopURLs } from "@selldone/core-js/helper";

/** Edit and More actions for one product row of the Inventory list. */
export default {
  name: "BInventoryListActions",
  props: {
    shop: { required: true, type: Object },
    product: { required: true, type: Object },
  },
  computed: {
    storeLink() {
      return ShopURLs.GetProductLink(this.shop, this.product.id, this.product.slug);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-inventory-list-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
}
</style>
