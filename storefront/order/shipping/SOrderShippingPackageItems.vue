<template>
  <details v-if="items.length" class="s-shipping-contents">
    <summary>
      <Package :size="16" :stroke-width="1.75" aria-hidden="true" />
      <span>{{ $t("global.commons.shipping") }}</span>
      <products-dense-images-circles
        :ids="images" :size="30" :max-count="4" inline border raw-images-path
        class="s-shipping-contents__images" aria-hidden="true"
      />
      <span class="s-shipping-contents__price"><slot /></span>
      <ChevronDown class="s-shipping-contents__chevron" :size="14" :stroke-width="1.75" aria-hidden="true" />
    </summary>
    <ul>
      <li v-for="item in items" :key="item.id">
        <div>
          <strong>{{ item.product?.title }}</strong>
          <variant-item-view-micro v-if="item.variant" :product-variant="item.variant" />
        </div>
        <div class="s-shipping-contents__quantity">
          <span>{{ item.count }} {{ item.product?.unit || $t("basket_items.items_unit") }}</span>
          <small v-if="showItemStatus" class="s-shipping-contents__status">
            <Check v-if="item.check" :size="12" aria-hidden="true" />
            <Clock v-else :size="12" aria-hidden="true" />
            {{ $t(item.check ? "global.commons.approved" : "global.commons.pending") }}
          </small>
        </div>
      </li>
    </ul>
  </details>
</template>

<script lang="ts">
import { Check, ChevronDown, Clock, Package } from "@lucide/vue";
import ProductsDenseImagesCircles from "../../product/products-dense-images-circles/ProductsDenseImagesCircles.vue";
import VariantItemViewMicro from "../../product/variant/VariantItemViewMicro.vue";

export default {
  name: "SOrderShippingPackageItems",
  components: { Check, ChevronDown, Clock, Package, ProductsDenseImagesCircles, VariantItemViewMicro },
  props: { items: { type: Array, required: true }, showItemStatus: Boolean },
  computed: {
    images() {
      return this.items.map((item) => {
        const image = item.variant?.image || item.product?.icon;
        return image ? this.getShopImagePath(image, 128) : this.getProductImage(item.product_id);
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-shipping-contents {
  summary {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    color: var(--receipt-muted, inherit);
    font-size: 12px;
    cursor: pointer;
    list-style: none;
    &::-webkit-details-marker { display: none; }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    > svg { flex: none; }
  }
  &[open] .s-shipping-contents__chevron { transform: rotate(180deg); }
  &__images { pointer-events: none; flex-shrink: 0; }
  &__price { margin-inline-start: auto; text-align: end; color: var(--receipt-ink, inherit); font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
  &__quantity { text-align: end; }
  &__status { display: flex; align-items: center; justify-content: flex-end; gap: 3px; }
  ul { list-style: none; padding: 0; margin: 0 0 8px; }
  li {
    display: flex; justify-content: space-between; align-items: center; gap: 8px;
    padding-block: 6px; border-block-end: 1px solid var(--receipt-line, rgba(var(--v-theme-on-surface), .18)); font-size: 12px;
    overflow-wrap: anywhere;
    span { flex-shrink: 0; }
  }
}
</style>
