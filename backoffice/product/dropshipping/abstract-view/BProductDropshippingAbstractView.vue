<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <section v-if="modern" class="sd-modern-widget b-product-dropshipping-refined text-start">
    <header class="sd-modern-header">
      <b-product-overview-title icon="truck">
        <h2 class="sd-modern-title-text">{{ $t('global.commons.drop_shipping') }}</h2>
        <p class="sd-modern-subtitle">{{ $t('b_product_dashboard.identity.dropshipping_subtitle') }}</p>
      </b-product-overview-title>
    </header>

    <!-- ⬬⬬⬬⬬ Main seller · the wholesaler store and the state of its parent product ⬬⬬⬬⬬ -->
    <div class="b-product-dropshipping-refined__seller">
      <v-avatar size="36" class="b-product-dropshipping-refined__seller-avatar">
        <img v-if="parent.shop.icon" :src="getShopImagePath(parent.shop.icon, 128)" alt="" />
        <v-icon v-else size="18" aria-hidden="true">storefront</v-icon>
      </v-avatar>
      <div class="b-product-dropshipping-refined__seller-text">
        <span class="b-product-dropshipping-refined__muted">{{ $t('global.commons.main_seller') }}</span>
        <a :href="ShopURLs.MainShopUrl(parent.shop)" target="_blank" rel="noopener noreferrer">{{ parent.shop.title }}<v-icon size="15" aria-hidden="true">north_east</v-icon></a>
        <p v-if="parent.shop.description" :title="parent.shop.description">{{ parent.shop.description }}</p>
      </div>
      <span class="sd-modern-status sd-modern-status--plain b-product-dropshipping-refined__parent-status">
        <i class="sd-modern-status__dot" :class="parentState.dot" aria-hidden="true"></i>{{ $t(parentState.label) }}
      </span>
    </div>

    <!-- ⬬⬬⬬⬬ Notices · one tinted row per state, with its action at the end ⬬⬬⬬⬬ -->
    <div v-if="need_re_enable || changed_value || parent_deleted || parent_closed" class="b-product-dropshipping-refined__notices">
      <div v-if="need_re_enable" class="b-product-dropshipping-refined__notice is-error" role="status">
        <v-icon size="18" aria-hidden="true">pause_circle_outline</v-icon>
        <p>{{ $t('product_dropshipping.need_re_enable') }}</p>
        <v-btn :loading="busy_enable" color="primary" variant="flat" class="sd-modern-button sd-modern-button--small sd-modern-button--primary" prepend-icon="done_all" @click="reEnable()">{{ $t('product_dropshipping.need_re_enable_action') }}</v-btn>
      </div>
      <div v-if="changed_value" class="b-product-dropshipping-refined__notice is-warning" role="status">
        <v-icon size="18" aria-hidden="true">sync_problem</v-icon>
        <p>{{ $t('product_dropshipping.changed_value') }}</p>
        <v-btn :loading="busy_enable" variant="outlined" class="sd-modern-button sd-modern-button--small" prepend-icon="done_all" @click="applyChanges()">{{ $t('product_dropshipping.changed_value_action') }}</v-btn>
      </div>
      <div v-if="parent_deleted" class="b-product-dropshipping-refined__notice is-error" role="alert">
        <v-icon size="18" aria-hidden="true">error_outline</v-icon>
        <p>{{ $t('product_dropshipping.parent_deleted') }}</p>
      </div>
      <div v-if="parent_closed" class="b-product-dropshipping-refined__notice" role="status">
        <v-icon size="18" aria-hidden="true">info_outline</v-icon>
        <p>{{ $t('product_dropshipping.parent_closed') }}</p>
      </div>
    </div>

    <!-- ⬬⬬⬬⬬ Parent variants · wholesale cost, this store's price, profit and the parent's stock ⬬⬬⬬⬬ -->
    <section class="b-product-dropshipping-refined__variants">
      <div class="b-product-dropshipping-refined__variants-head">
        <h3>{{ $t(has_variants ? 'b_product_dashboard.identity.parent_variants' : 'b_product_dashboard.identity.parent_product') }}</h3>
        <div v-if="shipping_countries.length" class="b-product-dropshipping-refined__shipping">
          <span class="b-product-dropshipping-refined__muted">{{ $t('b_product_dashboard.identity.shipping_to') }}</span>
          <s-country-select v-model="selected_shipping_country" :filter="shipping_countries" class="b-product-dropshipping-refined__country" dense hide-details item-value="alpha2" variant="outlined" />
          <span v-if="shippingCost" class="b-product-dropshipping-refined__muted">+ <u-price :amount="shippingCost" :currency="parent.currency" /></span>
        </div>
      </div>
      <div class="b-product-dropshipping-refined__table" role="table" :aria-label="$t(has_variants ? 'b_product_dashboard.identity.parent_variants' : 'b_product_dashboard.identity.parent_product')">
        <div class="b-product-dropshipping-refined__row is-head" role="row">
          <span role="columnheader">{{ $t(has_variants ? 'global.commons.variant' : 'global.commons.product') }}</span>
          <span role="columnheader">{{ $t('b_product_dashboard.identity.wholesale') }}</span>
          <span role="columnheader">{{ $t('b_product_dashboard.identity.your_price') }}</span>
          <span role="columnheader">{{ $t('b_product_dashboard.identity.profit') }}</span>
          <span role="columnheader">{{ $t('b_product_dashboard.identity.parent_stock') }}</span>
        </div>
        <div v-for="row in parentRows" :key="row.key" class="b-product-dropshipping-refined__row" role="row">
          <span role="cell" class="b-product-dropshipping-refined__name">
            <u-color-circle v-if="row.color" :color="row.color" :size="14" />
            <bdi>{{ row.label }}</bdi>
          </span>
          <span role="cell" :data-label="$t('b_product_dashboard.identity.wholesale')"><u-price :amount="row.wholesale" :currency="parent.currency" /></span>
          <span role="cell" :data-label="$t('b_product_dashboard.identity.your_price')">
            <u-price v-if="row.price !== null" :amount="row.price" :currency="product.currency" />
            <span v-else class="b-product-dropshipping-refined__muted">{{ $t('b_product_dashboard.identity.not_in_your_store') }}</span>
          </span>
          <span role="cell" :data-label="$t('b_product_dashboard.identity.profit')">
            <u-price v-if="row.profit !== null" :amount="row.profit" :currency="product.currency" :class="row.profit > 0 ? 'text-success' : 'text-error'" />
            <span v-else aria-hidden="true">—</span>
          </span>
          <span role="cell" :data-label="$t('b_product_dashboard.identity.parent_stock')" :class="{ 'text-error': !(row.stock > 0) }">
            {{ row.stock > 0 ? numeralFormat(row.stock, '0,0') : $t('b_product_dashboard.identity.out_of_stock') }}
          </span>
        </div>
      </div>
    </section>
  </section>
  <s-widget-box
    v-else
    :active="true"
    :extended="has_variants"
    :src="require('../../../../assets/icons/dropshipping.svg')"
    :title="`<h5 class='align-items-center pb-1'>    <span class='circle ${
      parent.status === 'Open' ? 'bg-success' : 'bg-danger'
    } mr-sm' style='font-size: 6px;'></span>  ${$t(
      'global.commons.drop_shipping',
    )} </h5>`"
    style="border-top: solid #689f38 medium"
  >
    <template v-slot:top-left></template>

    <template v-slot:actions>
      <v-alert
        v-if="need_re_enable"
        border="start"
        color="success"
        icon="info"
        variant="elevated"
        density="compact"
        class="mb-3"
      >
        <p>
          {{ $t("product_dropshipping.need_re_enable") }}
        </p>
        <v-btn
          :loading="busy_enable"
          color="#fff"
          variant="elevated"
          @click="reEnable()"
          class="mt-2"
          prepend-icon="done_all"
        >
          {{ $t("product_dropshipping.need_re_enable_action") }}
        </v-btn>
      </v-alert>

      <v-alert
        v-if="changed_value"
        border="start"
        color="blue"
        icon="info"
        variant="elevated"
        density="compact"
        class="mb-3"
      >
        <p>
          {{ $t("product_dropshipping.changed_value") }}
        </p>
        <v-btn
          :loading="busy_enable"
          color="#fff"
          variant="elevated"
          @click="applyChanges()"
          class="mt-2"
          prepend-icon="done_all"
        >
          {{ $t("product_dropshipping.changed_value_action") }}
        </v-btn>
      </v-alert>

      <v-alert
        v-if="parent_deleted"
        border="start"
        color="red"
        icon="error"
        variant="elevated"
        density="compact"
        class="mb-3"
      >
        <p>
          {{ $t("product_dropshipping.parent_deleted") }}
        </p>
      </v-alert>

      <v-alert
        v-if="parent_closed"
        border="start"
        color="amber"
        icon="warning"
        variant="elevated"
        density="compact"
        class="mb-3"
      >
        <p>
          {{ $t("product_dropshipping.parent_closed") }}
        </p>
      </v-alert>

      <div>
        <small>{{ $t("global.commons.main_seller") }}:</small>
        <p>
          <v-avatar size="36">
            <img :src="getShopImagePath(parent.shop.icon)" />
          </v-avatar>
          <a
            :href="ShopURLs.MainShopUrl(parent.shop)"
            class="link-dash ms-1"
            target="_blank"
          >
            {{ parent.shop.title }}
          </a>
        </p>
        <p class="small">
          {{ parent.shop.description }}
        </p>
      </div>
    </template>

    <template v-if="has_variants" v-slot:footer>
      <v-list-subheader
        ><i class="fas fa-angle-down me-2"></i>
        {{ $t("global.commons.Variants") }}
      </v-list-subheader>

      <s-country-select
        v-model="selected_shipping_country"
        :filter="shipping_countries"
        class="max-width-field m-2"
        dense
        hide-details
        item-value="alpha2"
        solo
      ></s-country-select>

      <b-product-variants-table
        :product="parent"
        :shipping-cost="
          parent.shipping ? parent.shipping[selected_shipping_country] : 0
        "
        :shop="parent.shop"
        view-only
      >
      </b-product-variants-table>
    </template>
  </s-widget-box>
</template>

<script lang="ts">
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";
import BProductVariantsTable from "../../variants/table/BProductVariantsTable.vue";
import SCountrySelect from "../../../../ui/country/select/SCountrySelect.vue";
import { ShopURLs } from "@selldone/core-js/helper";
import { GetNameOfColor } from "@selldone/core-js/helper/color/ColorHelper";
import UColorCircle from "../../../../ui/color/circle/UColorCircle.vue";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BProductDropshippingAbstractView",
  mixins: [ProductMixin],
  components: {
    BProductOverviewTitle,
    UColorCircle,
    SCountrySelect,
    BProductVariantsTable,

    SWidgetBox,
  },
  props: {
    modern: Boolean,
    shop: {
      required: true,
      type: Object,
    },
    product: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    busy_enable: false,
    selected_shipping_country: null,
  }),
  computed: {
    ShopURLs() {
      return ShopURLs;
    },
    add_by_dropShipping() {
      return !!this.product.parent_id;
    },
    parent() {
      return this.product.parent;
    },

    has_variants() {
      return (
        this.parent.product_variants && this.parent.product_variants.length > 0
      );
    },

    parent_deleted() {
      return !!this.parent.deleted_at;
    },

    parent_closed() {
      return this.parent.status === "Close";
    },

    need_re_enable() {
      return (
        this.product.status === "Close" &&
        !this.parent_closed &&
        !this.parent_deleted
      );
    },

    changed_value() {
      if (this.parent_closed || this.parent_deleted || this.need_re_enable)
        return false;

      const checks = [
        "brand",
        "warranty",
        "spec",
        "spec_order",
        "pros",
        "cons",
        "message",
        "inputs",
        "outputs",
        "lead",
        "extra",
        "return_warranty",
        "original",
        "quantity",
      ];

      let changed = false;
      checks.forEach((key) => {
        if (
          JSON.stringify(this.parent[key]) !== JSON.stringify(this.product[key])
        ) {
          console.log(
            "changed_value",
            key,
            this.parent[key],
            this.product[key],
          );
          changed = true;
        }
      });

      return changed;
    },

    shipping_countries() {
      if (!this.parent.shipping) return [];
      return Object.keys(this.parent.shipping);
    },

    parentState() {
      if (this.parent_deleted) return { dot: "sd-modern-status__dot--error", label: "b_product_dashboard.identity.parent_deleted" };
      if (this.parent_closed) return { dot: "sd-modern-status__dot--warning", label: "b_product_dashboard.identity.parent_closed" };
      return this.parent.status === "Open"
        ? { dot: "sd-modern-status__dot--success", label: "b_product_dashboard.identity.parent_open" }
        : { dot: "", label: "b_product_dashboard.identity.parent_pending" };
    },
    shippingCost() {
      return this.parent.shipping?.[this.selected_shipping_country] || 0;
    },
    // Same arithmetic as the Inventory card's profit column: own price minus the parent's price without its commission.
    parentRows() {
      const parent = this.parent;
      const wholesaleOf = (variant) =>
        this.priceProductByCurrency(parent.shop, parent, variant, parent.currency, null, parent.valuation) - (parent.commission || 0);
      const priceOf = (variant) =>
        this.priceProductByCurrency(this.shop, this.product, variant, this.product.currency, null, this.product.valuation);
      if (!this.has_variants) {
        const wholesale = wholesaleOf(null);
        const price = priceOf(null);
        return [{ key: "product", label: parent.title, wholesale, price, profit: price - wholesale, stock: parent.quantity }];
      }
      return parent.product_variants.map((variant) => {
        const own = this.product.product_variants?.find((item) => item.parent_id === variant.id);
        const wholesale = wholesaleOf(variant);
        const price = own ? priceOf(own) : null;
        return { key: variant.id, color: variant.color, label: this.variantLabel(variant), wholesale, price, profit: price === null ? null : price - wholesale, stock: variant.quantity };
      });
    },
  },
  created() {
    this.selected_shipping_country = this.shipping_countries.length
      ? this.shipping_countries[0]
      : null;
  },
  methods: {
    variantLabel(variant) {
      const parts = ["style", "volume", "weight", "pack", "type"]
        .map((key) => variant[key] && String(variant[key]).removeVariantAsset().trim())
        .filter(Boolean); // An asset-only value (image swatch) has no text to show.
      return parts.join(" · ") || (variant.color && GetNameOfColor(variant.color)) || variant.sku || `#${variant.id}`;
    },
    reEnable() {
      this.busy_enable = true;
      axios
        .post(
          window.API.POST_DROP_SHIPPING_PRODUCT_RE_ENABLE(
            this.product.shop_id,
            this.product.id,
          ),
          {},
        )
        .then(({ data }) => {
          if (!data.error) {
            Object.assign(this.product, data.product);

            NotificationService.showSuccessAlert(
              null,
              this.$t("product_dropshipping.notifications.re_enable_success"),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_enable = false;
        });
    },

    applyChanges() {
      this.busy_enable = true;
      axios
        .post(
          window.API.POST_DROP_SHIPPING_PRODUCT_APPLY_CHANGES(
            this.product.shop_id,
            this.product.id,
          ),
          {},
        )
        .then(({ data }) => {
          if (!data.error) {
            Object.assign(this.product, data.product);

            NotificationService.showSuccessAlert(
              null,
              this.$t("product_dropshipping.notifications.update_success"),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_enable = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-dropshipping-refined.sd-modern-widget {
  padding: 22px;
  border-radius: 15px;
  font-size: 13px;
  line-height: 20px;
  .sd-modern-header { align-items: flex-start; margin-block-end: 14px; }
  h3 { margin: 0; font-size: 14px; font-weight: 600; line-height: 22px; }
}
.b-product-dropshipping-refined__muted { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
.b-product-dropshipping-refined__seller {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-block-end: 14px;
}
.b-product-dropshipping-refined__seller-avatar { flex: none; background: var(--sd-modern-inset); img { width: 100%; height: 100%; object-fit: cover; } }
.b-product-dropshipping-refined__seller-text {
  display: flex;
  flex: 1 1 260px;
  flex-direction: column;
  min-width: 0;
  a { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; color: inherit; font-size: 13.5px; font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
  a:hover { color: rgb(var(--v-theme-primary)); }
  p { overflow: hidden; margin: 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; white-space: nowrap; text-overflow: ellipsis; }
}
.b-product-dropshipping-refined__parent-status { flex: none; font-size: 12px; line-height: 18px; }
.b-product-dropshipping-refined__notices { display: grid; gap: 8px; margin-block-end: 16px; }
.b-product-dropshipping-refined__notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--sd-modern-inset);
  > .v-icon { flex: none; align-self: flex-start; margin-block-start: 1px; color: var(--sd-modern-muted); }
  > p { flex: 1 1 260px; min-width: 0; margin: 0; }
  > .v-btn { flex: none; margin-inline-start: auto; }
  &.is-warning { background: color-mix(in srgb, rgb(var(--v-theme-warning)) 12%, transparent); > .v-icon { color: rgb(var(--v-theme-warning)); } }
  &.is-error { background: color-mix(in srgb, rgb(var(--v-theme-error)) 9%, transparent); > .v-icon { color: rgb(var(--v-theme-error)); } }
}
.b-product-dropshipping-refined__variants-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin-block-end: 6px;
  h3 { flex: 1 1 auto; }
}
.b-product-dropshipping-refined__shipping { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.b-product-dropshipping-refined__country { width: 220px; max-width: 100%; flex: none; }
.b-product-dropshipping-refined__row {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) repeat(4, minmax(0, 1fr));
  gap: 10px;
  align-items: center;
  padding: 9px 0;
  border-block-start: 1px solid var(--sd-modern-border);
  font-variant-numeric: tabular-nums;
  &.is-head {
    padding-block: 0 6px;
    border-block-start: 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 500;
    line-height: 16px;
    letter-spacing: 0.4px;
    text-transform: uppercase;
  }
}
.b-product-dropshipping-refined__name { display: flex; align-items: center; gap: 8px; min-width: 0; overflow-wrap: anywhere; }
@container (max-width: 620px) {
  .b-product-dropshipping-refined__row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 12px; }
  .b-product-dropshipping-refined__row.is-head { display: none; }
  .b-product-dropshipping-refined__name { grid-column: 1 / -1; font-weight: 500; }
  .b-product-dropshipping-refined__row > [data-label]::before { content: attr(data-label) " · "; color: var(--sd-modern-muted); font-size: 12px; }
}
.b-product-dropshipping-refined.sd-modern-widget { container-type: inline-size; }
@media (max-width: 560px) { .b-product-dropshipping-refined.sd-modern-widget { padding: 16px 12px; border-radius: 12px; } }
</style>
