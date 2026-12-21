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

<!-- The Service configuration aside: a live customer preview of the draft, and what is managed in Availability. -->
<template>
  <aside class="b-svc-aside">
    <section class="sd-modern-widget b-svc-card b-svc-card--aside">
      <div class="b-svc-aside__head">
        <span class="b-svc-aside__title"><v-icon icon="visibility" size="16" aria-hidden="true" />{{ tr('preview') }}</span>
        <span class="b-svc-status">
          <span class="b-svc-dot" :class="draft ? 'b-svc-dot--warning' : 'b-svc-dot--success'" aria-hidden="true"></span>
          {{ c(draft ? 'unsaved_draft' : 'saved_settings') }}
        </span>
      </div>
      <s-service-cart-row v-if="product.outputs?.type" :key="previewKey" :product="product" class="b-svc-aside__row">
        <template #tile="{ thumbnail, serviceCode }">
          <img v-if="thumbnail" :src="thumbnail" alt="" class="b-svc-aside__thumb">
          <b-product-service-model-icon v-else :code="serviceCode" :size="21" />
        </template>
        <span v-if="product.pricing === 'AGREEMENT' && !Number(product.price)">{{ $t('global.service.cart.price_on_request') }}</span>
        <template v-else-if="product.price != null && product.currency">
          <u-price :amount="product.price" :currency="product.currency" />
          <small v-if="priceUnit" class="b-svc-aside__unit">{{ c('price_unit_' + priceUnit) }}</small>
        </template>
      </s-service-cart-row>
      <p v-else class="b-svc-aside__empty">{{ w('choose_model_preview') }}</p>
      <button type="button" class="b-svc-text b-svc-text--pull b-svc-aside__open" @click="$emit('preview')">
        {{ c('open_preview') }}<v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
      </button>
    </section>
    <section v-if="links.length" class="sd-modern-widget b-svc-card b-svc-card--aside">
      <h2 class="b-svc-aside__links-title">{{ c('managed_in_availability') }}</h2>
      <button v-for="link in links" :key="link.key" type="button" class="b-svc-aside__link" @click="$emit('navigate', link.target)">
        <v-icon :icon="link.icon" size="17" aria-hidden="true" />
        <span><b>{{ link.title }}</b><small>{{ link.value }}</small></span>
        <v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
      </button>
    </section>
  </aside>
</template>

<script lang="ts">
import SServiceCartRow from "@selldone/components-vue/storefront/product/service/SServiceCartRow.vue";
import BProductServiceModelIcon from "../../../service/manage/BProductServiceModelIcon.vue";
import { priceUnit } from "./service-workspace-summary";

export default {
  name: "BProductServiceConfigAside",
  components: { SServiceCartRow, BProductServiceModelIcon },
  emits: ["preview", "navigate"],
  props: {
    product: { type: Object, required: true },
    draft: Boolean,
    /** [{ key, icon, title, value, target }] rows that open Availability. */
    links: { type: Array, default: () => [] },
  },
  computed: {
    rtl() { return this.getCurrentLanguage().dir === "rtl"; },
    // A changed model remounts the customer form so its choices start fresh.
    previewKey() { return `${this.product.id}:${this.product.outputs?.type}:${this.product.outputs?.rental?.unit ?? ""}`; },
    priceUnit() { return priceUnit(this.product.outputs); },
  },
  methods: {
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string) { return this.$t("service_design.refined.config." + key); },
    w(key: string) { return this.$t("service_design.refined.workspace." + key); },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-aside {
  position: sticky;
  inset-block-start: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;

  &__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-block-end: 10px; }
  &__title { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; > .v-icon { color: var(--sd-modern-muted); } }
  &__empty { color: var(--sd-modern-muted); }
  // Approved canvas: a compact cart row that keeps the price beside the title in the narrow aside.
  &__row {
    padding: 12px;
    border-radius: 14px;
    :deep(.s-cart-row__head) { grid-template-columns: 40px minmax(0, 1fr) auto; align-items: start; gap: 0 10px; }
    // Model line icon (SVG) in a tinted tile, or the product picture filling it.
    :deep(.s-cart-row__tile) { border-radius: 10px; background: rgba(var(--v-theme-primary), .08); color: rgb(var(--v-theme-primary)); }
    .b-svc-aside__thumb { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
    :deep(.s-cart-row__kind) { margin: 0; font-size: 11px; font-weight: 400; line-height: 15px; }
    :deep(.s-cart-row__note) { display: none; }
    :deep(h3) { font-size: 14px; font-weight: 600; line-height: 20px; letter-spacing: 0; }
    :deep(.s-cart-row__price) { grid-column: auto; padding-block-start: 3px; font-size: 14px; font-weight: 600; line-height: 17px; text-align: end; }
    // The customer form keeps its own markup; the aside only tightens it to the canvas scale.
    :deep(.service-cart-panel) { margin-block: 10px 0 !important; }
    :deep(.service-cart-bar) { flex-wrap: nowrap; gap: 8px; }
    :deep(.service-cart-headline) { gap: 4px 8px; min-width: 0; }
    :deep(.service-cart-headline > strong) { font-size: 13px; font-weight: 600; line-height: 21px; }
    :deep(.service-cart-zone) { font-size: 11px; }
    // Text buttons keep a little padding (pulled back into the edge) so their start icon is never clipped.
    :deep(.service-cart-bar > .v-btn), :deep(.s-product-service-form__date-row > .v-btn) {
      flex: none; min-width: 0; height: auto; min-height: 28px; padding: 0 6px; margin-inline-end: -6px; border-radius: 8px;
      font-size: 12px; font-weight: 600; letter-spacing: 0;
    }
    :deep(.service-cart-bar > .v-btn .v-icon--start), :deep(.s-product-service-form__date-row > .v-btn .v-icon--start) {
      margin-inline: 0 5px; font-size: 16px; inline-size: 16px; block-size: 16px;
    }
    :deep(.service-cart-endpoint > span) { font-size: 11px; line-height: 16px; }
    :deep(.service-cart-endpoint > strong) { font-size: 15px; line-height: 20px; }
    // One soft panel: the customer panel keeps its tint, the appointment block inside it stays flat.
    :deep(.service-cart-panel) { padding: 12px; }
    :deep(.s-product-service-form__appointment) { padding: 0; }
    :deep(.s-product-service-form__date-row) { flex-wrap: nowrap; align-items: flex-start; gap: 8px; }
    :deep(.service-cart-schedule) { grid-template-columns: minmax(0, 1fr); gap: 8px; }
    // The chosen date reads on one line ("Dec 21 · Monday") above the hours.
    :deep(.service-cart-schedule > .service-cart-endpoint) { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 6px; }
    :deep(.s-product-service-form__hours) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    :deep(.s-product-service-form__hours > .v-btn) { min-width: 0; height: auto; min-height: 37px; padding: 4px 6px; border-radius: 10px; }
    :deep(.s-product-service-form__hours > .v-btn .v-btn__content) { justify-content: center; text-align: center; }
    :deep(.s-product-service-form__hours > .v-btn bdi) { font-size: 13px; font-weight: 500; }
    :deep(.s-product-service-form__hours > .v-btn small) { font-size: 11px; line-height: 14px; }
  }
  &__unit { display: block; margin-block-start: 3px; font-size: 11px; font-weight: 400; line-height: 15px; color: var(--sd-modern-muted); }
  &__open { margin-block-start: 8px; }
  &__links-title { margin-block-end: 4px !important; font-size: 13px; font-weight: 600; line-height: 20px; }
  &__link {
    display: flex;
    align-items: center;
    gap: 10px;
    inline-size: 100%;
    min-block-size: 44px;
    text-align: start;
    & + & { border-block-start: 1px solid var(--sd-modern-border); }
    > .v-icon { flex: none; color: var(--sd-modern-muted); }
    > span { flex: 1; min-width: 0; }
    b, small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    b { font-size: 13px; font-weight: 500; line-height: 18px; }
    small { font-size: 12px; line-height: 16px; color: var(--sd-modern-muted); }
    &:hover b { color: rgb(var(--v-theme-primary)); }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; border-radius: 8px; }
  }
}
@container service-inventory (max-width: 900px) {
  .b-svc-aside { position: static; }
}
</style>
