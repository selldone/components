<template>
  <article class="s-cart-row">
    <header class="s-cart-row__head">
      <component :is="to ? 'router-link' : 'div'" :to="to || undefined"
        class="s-cart-row__tile" :class="{ 's-cart-row__tile--service': serviceType }"
        :aria-label="to ? product.title : undefined" :tabindex="to ? -1 : undefined">
        <slot name="tile" :thumbnail="thumbnail" :service-code="serviceType?.code">
          <v-img v-if="thumbnail" :src="thumbnail" alt="" />
          <v-icon v-else size="26" aria-hidden="true">{{ serviceIcons[serviceType?.code] || 'design_services' }}</v-icon>
        </slot>
      </component>
      <div class="s-cart-row__identity">
        <small v-if="kind" class="s-cart-row__kind">{{ $t(kind) }}</small>
        <h3>
          <router-link v-if="to" :to="to">{{ product.title }}</router-link>
          <template v-else>{{ product.title }}</template>
          <v-icon v-if="product.original === false || product.original === 0" size="16" color="error"
            :aria-label="$t('global.commons.fake')">new_releases</v-icon>
        </h3>
        <small v-if="product.title_en && product.title_en !== product.title" class="s-cart-row__note">{{ product.title_en }}</small>
        <slot name="meta" />
      </div>
      <div class="s-cart-row__price"><slot name="price" /></div>
    </header>
    <slot />
    <footer v-if="$slots.actions" class="s-cart-row__actions">
      <slot name="actions" />
    </footer>
  </article>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";

const serviceIcons = {
  BOOKING: "bed", RENTAL: "key", APPOINTMENT: "event_available", DEMAND: "handyman",
  CUSTOM: "checklist", SUBSCRIPTION: "event_repeat", CHARGE: "account_balance_wallet",
};

export default {
  name: "SShopBasketRow",
  props: {
    product: { type: Object, required: true },
    image: String,
    to: [Object, String],
  },
  setup: () => ({ serviceIcons }),
  computed: {
    serviceType() {
      const code = this.product.outputs?.type;
      return this.product.type === ProductType.SERVICE.code && Object.hasOwn(ServiceTypes, code)
        ? ServiceTypes[code] : null;
    },
    kind() {
      return this.serviceType?.title || ProductType[this.product.type]?.name;
    },
    thumbnail() {
      const image = this.image || this.product.icon;
      if (image) return this.getShopImagePath(image, 128);
      if (this.product.type !== ProductType.SERVICE.code && this.product.id) return this.getProductImage(this.product.id);
      return null;
    },
  },
};
</script>

<style lang="scss" scoped>
.s-cart-row {
  --cart-row-muted: rgba(var(--v-theme-on-surface), .67);
  --cart-row-line: rgba(var(--v-theme-on-surface), .14);
  container-type: inline-size;
  min-width: 0;
  padding: clamp(12px, 1.5vw, 16px);
  border: 1px solid var(--cart-row-line);
  border-radius: 15px;
  background-color: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  text-align: start;

  &__head {
    display: grid;
    grid-template-columns: 58px minmax(0, 1fr) fit-content(40%);
    align-items: center;
    gap: 8px 12px;
  }
  &__tile {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 1;
    border-radius: 11px;
    overflow: hidden;
    background: rgba(var(--v-theme-on-surface), .06);
    color: inherit;
    &--service { background: rgba(var(--v-theme-success), .12); }
    .v-img { width: 100%; height: 100%; }
  }
  &__identity, &__price { min-width: 0; overflow-wrap: anywhere; }
  &__identity small, &__identity :slotted(small) {
    display: block;
    font-size: 12px;
    line-height: 1.55;
    color: var(--cart-row-muted);
  }
  &__identity &__kind {
    font-size: 11.5px;
    line-height: 1.35;
    font-weight: 520;
    margin-block-end: 3px;
  }
  &__note { margin-block-start: 3px; }
  h3 {
    margin: 0;
    font-size: clamp(16px, 2.7cqi, 19px);
    font-weight: 650;
    line-height: 1.24;
    &:lang(en) { letter-spacing: -.025em; }
  }
  h3 a { color: inherit; font: inherit; letter-spacing: inherit; text-decoration: none; }
  h3 .v-icon { margin-inline-start: 3px; }
  h3 a:hover, h3 a:focus-visible { text-decoration: underline; }
  &__price {
    align-self: start;
    font-size: 15px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    line-height: 1.5;
    text-align: end;
  }
  &__actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    border-block-start: 1px solid var(--cart-row-line);
    margin-block-start: 11px;
    padding-block-start: 10px;
  }
  @container (max-width: 360px) {
    &__head { grid-template-columns: 44px minmax(0, 1fr); gap: 6px 10px; }
    &__price { grid-column: 2; text-align: start; }
  }
}
</style>
