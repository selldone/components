<template>
  <s-shop-basket-row class="s-service-cart-row" :product="product" :image="image" :to="to">
    <template #meta><slot name="meta" /></template>
    <template v-if="$slots.tile" #tile="scope"><slot name="tile" v-bind="scope" /></template>
    <template #price>
      <slot>
        <span v-if="product.pricing === 'AGREEMENT' && !Number(product.price)">{{ $t('global.service.cart.price_on_request') }}</span>
        <u-price v-else-if="product.price != null && product.currency" :amount="product.price" :currency="product.currency" />
      </slot>
    </template>
    <slot name="form">
      <s-product-service-form :product="product" :basket="null" cart-view modern />
    </slot>
  </s-shop-basket-row>
</template>

<script lang="ts">
import SShopBasketRow from "../../order/basket/SShopBasketRow.vue";
import SProductServiceForm from "./form/SProductServiceForm.vue";

export default {
  name: "SServiceCartRow",
  components: { SShopBasketRow, SProductServiceForm },
  props: {
    product: { type: Object, required: true },
    to: [Object, String],
    image: String,
  },
};
</script>
