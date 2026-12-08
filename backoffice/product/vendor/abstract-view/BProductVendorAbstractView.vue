<!--
  - Copyright (c) 2023. Selldone® Business OS™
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
  <section v-if="modern && (vendor || vendors?.length)" class="sd-modern-widget b-product-vendor-refined text-start">
    <header class="sd-modern-header">
      <b-product-overview-title icon="store">
        <h2 class="sd-modern-title-text">{{ $t(vendor ? 'global.commons.vendor' : 'global.commons.vendors') }}</h2>
        <p class="sd-modern-subtitle">{{ $t(vendor ? 'b_product_dashboard.identity.vendor_subtitle' : 'b_product_dashboard.identity.vendors_subtitle') }}</p>
      </b-product-overview-title>
      <v-btn v-if="!IS_VENDOR_PANEL" :to="{ name: 'BPageMarketplaceVendors' }" variant="text" color="primary" class="sd-modern-button sd-modern-button--small" append-icon="arrow_forward">{{ $t('b_product_dashboard.identity.vendor_management') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.vendor_management.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.vendor_management.body') }}</p></v-tooltip></v-btn>
    </header>
    <b-product-vendor-abstract-view-item v-if="vendor" :shop="shop" :vendor="vendor" modern is-owner />
    <template v-else><b-product-vendor-abstract-view-item v-for="item in vendors" :key="item.id" :shop="shop" :vendor="item" modern /></template>
  </section>
  <s-widget-box
    v-else-if="vendor"
    :title="$t('global.commons.vendor')"
    icon="storefront"
    :sub-title="$t('product_vendor_profile.vendor.subtitle')"
  >
    <b-product-vendor-abstract-view-item
      :shop="shop"
      :vendor="vendor"
      is-owner
    ></b-product-vendor-abstract-view-item>
  </s-widget-box>

  <s-widget-box
    v-else-if="vendors?.length"
    :title="$t('global.commons.vendors')"
    icon="storefront"
    :sub-title="$t('product_vendor_profile.vendors.subtitle') "
  >
    <div class="border-between-vertical">
      <b-product-vendor-abstract-view-item
        v-for="_vendor in vendors"
        :key="_vendor.id"
        :shop="shop"
        :vendor="_vendor"
        class="mb-1"
      ></b-product-vendor-abstract-view-item>
    </div>
  </s-widget-box>
</template>

<script lang="ts">
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import BProductVendorAbstractViewItem from "../../../product/vendor/abstract-view/item/BProductVendorAbstractViewItem.vue";
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";

export default {
  name: "BProductVendorAbstractView",
  components: { SWidgetBox, BProductVendorAbstractViewItem, BProductOverviewTitle },
  props: {
    modern: Boolean,
    shop: {
      required: true,
    },

    product: {
      required: true,
    },
  },
  data: () => ({}),
  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return this.$route.params.vendor_id && this.$route.matched.some((record) => record.meta.vendor);
    },
    vendor() {
      // Single vendor product mode. Vendors access only to their product in the vendor pane, so vendor is equal to product vendor!
      return this.product.vendor;
    },
    vendors() {
      // Multi vendors product mode.
      return this.product.vendors;
    },
  },

  watch: {},

  created() {},

  methods: {},
};
</script>

<style lang="scss" scoped>
.b-product-vendor-refined.sd-modern-widget {
  padding: 22px;
  border-radius: 15px;
  .sd-modern-header { margin-block-end: 6px; align-items: flex-start; }
  :deep(.sd-modern-header > .b-product-overview-title) { flex: 1 1 220px; }
}
@media (max-width: 560px) { .b-product-vendor-refined.sd-modern-widget { padding: 16px 12px; border-radius: 12px; } }
</style>
