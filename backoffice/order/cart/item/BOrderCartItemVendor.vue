<template>
  <!-- Small heading above one vendor's items; without a vendor it names the shop itself. -->
  <tr class="b-order-cart-item-vendor">
    <td :colspan="colspan">
      <div class="b-order-cart-item-vendor__box">
        <span class="b-order-cart-item-vendor__logo" aria-hidden="true">
          <img v-if="seller.icon" :src="getShopImagePath(seller.icon, 64)" alt="" class="no-inv" />
          <template v-else>{{ seller.name.trim().charAt(0).toUpperCase() }}</template>
        </span>
        <span v-if="vendorId" class="d-sr-only">{{ $t("global.commons.vendor") }}: </span>
        <strong>{{ seller.name }}</strong>
      </div>
    </td>
  </tr>
</template>

<script lang="ts">
/** Who is responsible for the items under it, in a marketplace order. */
export default {
  name: "BOrderCartItemVendor",
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    vendorId: [Number, String],
    colspan: { type: Number, required: true },
  },
  computed: {
    seller(): { name: string; icon?: string } {
      if (!this.vendorId) return { name: this.shop.title ?? "", icon: this.shop.icon };
      const vendor = this.basket.vendor_orders?.find((order) => order.vendor_id === this.vendorId)?.vendor;
      return { name: vendor?.name || "VND-" + this.vendorId, icon: vendor?.icon };
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-vendor {
  // The branch of the items starts under the middle of the logo.
  > td {
    position: relative;
  }
  > td::after {
    content: "";
    position: absolute;
    inset-block: 50% 0;
    inset-inline-start: var(--branch-x);
    border-inline-start: 1.5px solid var(--branch-color);
  }
  &__box {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    padding-block: 5px;
    padding-inline: 6px 12px;
    border-radius: 9px;
    background: var(--sd-modern-inset);
    vertical-align: top;
  }
  &__logo {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    overflow: hidden;
    border-radius: 7px;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 0 0 1px var(--sd-modern-border);
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
  }
  &__logo > img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  strong {
    min-width: 0;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 18px;
    overflow-wrap: anywhere;
  }
}
</style>
