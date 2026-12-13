<template>
  <details class="b-product-feed-options">
    <summary>
      {{ $t("product_feed.options") }}
      <v-icon size="15" aria-hidden="true">expand_more</v-icon>
    </summary>
    <p>{{ $t("product_feed.intro") }}</p>
    <s-country-select
      v-model="country"
      :filter="shop.countries?.length ? shop.countries : undefined"
      :label="$t('product_feed.country')"
      item-value="alpha2"
      clearable
      outlined
      dense
      hide-details
    />
    <v-checkbox
      v-model="vat"
      :disabled="!country"
      :label="$t('product_feed.vat')"
      color="primary"
      density="compact"
      hide-details
    />
    <p>
      {{ $t("product_feed.vat_hint") }}
      <router-link :to="{ name: 'BPageShopFinanceTax', params: { shop_id: shop.id } }">
        {{ $t("product_feed.tax_settings") }}
      </router-link>
    </p>
    <v-checkbox
      v-model="shipping"
      :disabled="!country"
      :label="$t('product_feed.shipping')"
      color="primary"
      density="compact"
      hide-details
    />
    <p>
      {{ $t("product_feed.shipping_hint") }}
      <router-link :to="{ name: 'BPageShopLogisticShipping', params: { shop_id: shop.id } }">
        {{ $t("product_feed.shipping_settings") }}
      </router-link>
    </p>
  </details>
</template>

<script lang="ts">
import SCountrySelect from "../../../ui/country/select/SCountrySelect.vue";

export default {
  name: "BProductFeedOptions",
  components: { SCountrySelect },
  props: { shop: { type: Object, required: true } },
  emits: ["change"],
  data: () => ({ country: null, vat: false, shipping: false }),
  computed: {
    query() {
      if (!this.country || (!this.vat && !this.shipping)) return "";
      const params = new URLSearchParams({ country: this.country });
      if (this.vat) params.set("vat", "1");
      if (this.shipping) params.set("shipping", "1");
      return params.toString();
    },
  },
  watch: {
    query: {
      immediate: true,
      handler(query) {
        this.$emit("change", query);
      },
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-feed-options {
  margin-block: 4px 12px;
  font-size: 12px;
  line-height: 20px;

  summary {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 36px;
    width: fit-content;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  &[open] summary > .v-icon {
    transform: rotate(180deg);
  }
  p {
    margin-block: 0 12px;
    color: var(--sd-modern-muted);
  }
  @media (pointer: coarse) {
    summary {
      min-height: 44px;
    }
  }
}
</style>
