<template>
  <!-- Heading above one vendor's services; without a vendor it names the shop's own services in a marketplace order. -->
  <div class="b-order-service-vendor">
    <span class="b-order-service-vendor__logo" aria-hidden="true">
      <img v-if="icon" :src="getShopImagePath(icon, 64)" alt="" class="no-inv" />
      <template v-else>{{ name.trim().charAt(0).toUpperCase() }}</template>
    </span>
    <span class="b-order-service-vendor__name">
      <strong>{{ name }}</strong>
      <span class="service-muted">{{ note }}</span>
    </span>
    <slot></slot>
    <v-menu v-if="vendorOrder" location="bottom end" content-class="sd-modern-menu text-start">
      <template #activator="{ props }">
        <v-btn v-bind="props" icon variant="text" class="b-order-service-vendor__menu" :aria-label="$t('marketplace_vendors_list.actions.more', { name })">
          <v-icon size="18" aria-hidden="true">more_vert</v-icon>
        </v-btn>
      </template>
      <v-list class="sd-modern-menu__list b-order-service-vendor-menu" density="compact" prepend-gap="12">
        <template v-for="link in links" :key="link.title">
          <v-divider v-if="link.divided" />
          <v-list-item :title="$t(link.title)" :to="link.to" target="_blank" rel="noopener noreferrer">
            <template #prepend><b-order-processing-icon :name="link.icon" :size="17" /></template>
            <template #append><b-order-processing-icon name="external" :size="14" /></template>
          </v-list-item>
        </template>
      </v-list>
    </v-menu>
  </div>
</template>

<script lang="ts">
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

export default {
  name: "BOrderServiceVendor",
  components: { BOrderProcessingIcon },
  props: {
    shop: { type: Object, required: true },
    vendorOrder: { type: Object, default: null },
    note: { type: String, default: "" },
  },
  computed: {
    icon() {
      return this.vendorOrder ? this.vendorOrder.vendor?.icon : this.shop.icon;
    },
    name() {
      return (this.vendorOrder ? this.vendorOrder.vendor?.name || `VND-${this.vendorOrder.vendor_id}` : this.shop.title) ?? "";
    },
    /** The vendor's own pages; the marketplace owner may open and edit all of them. */
    links() {
      const { id: vendor_order_id, vendor_id } = this.vendorOrder;
      const marketplace = { params: { shop_id: this.shop.id }, query: { vendor_id } };
      return [
        { icon: "basket", title: "order_vendor.modern.open_order", to: { name: "VendorProcessCenterServiceOrderPage_Dashboard", params: { vendor_id, vendor_order_id } } },
        { icon: "vendor", title: "marketplace_vendors_list.actions.open_panel", to: { name: "VPageVendorDashboard", params: { vendor_id } } },
        { icon: "edit", title: "marketplace_vendors_list.actions.edit", to: { name: "VPageVendorProfile", params: { vendor_id } } },
        { icon: "box", title: "marketplace_vendors_list.actions.products", to: { name: "BPageMarketplaceProducts", ...marketplace }, divided: true },
        { icon: "wallet", title: "marketplace_vendors_list.actions.wallets", to: { name: "BPageMarketplaceWallets", ...marketplace } },
      ];
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-service-vendor {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  padding-block: 3px;
  padding-inline: 10px 8px;
  border-radius: 9px;
  background: var(--sd-modern-inset);

  // The branch of its services starts under the logo.
  &::after { content: ""; position: absolute; inset-inline-start: 22px; inset-block: 50% 0; border-inline-start: 1.5px solid var(--service-tree); }

  &__logo {
    position: relative;
    z-index: 1;
    display: grid;
    flex: none;
    place-items: center;
    width: 26px;
    height: 26px;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    font-size: 12px;
    font-weight: 600;
    img { width: 100%; height: 100%; object-fit: contain; }
  }
  &__name {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 10px;
    min-width: 0;
    strong { font-size: 13.5px; font-weight: 500; line-height: 19px; overflow-wrap: anywhere; }
  }

  &__menu.v-btn { --v-btn-height: 26px; flex: none; width: 32px; height: 32px; border-radius: 8px; }

  @container service-card (max-width: 640px) {
    padding: 6px 0 4px;
    background: none;
    &::after { inset-inline-start: 12px; }
    &__menu.v-btn { width: 44px; height: 44px; margin-inline: -6px -10px; }
  }
}
</style>

<style lang="scss">
// The menu is teleported, so it is styled by its own root class.
.b-order-service-vendor-menu {
  min-width: 240px;
  svg { color: var(--sd-modern-muted); }
  // The app gives every divider a wide margin.
  .v-divider { margin-block: 4px !important; }
}
</style>
