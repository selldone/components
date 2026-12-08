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

<template>
  <v-row align="center" no-gutters>
    <v-list-item
      :prepend-icon="locations_count ? 'mode_of_travel' : 'public'"
      :title="
        modern ? $t('b_product_inventory.locations.title') : $t('product_flow.location.title', {
          status: locations_count
            ? $t('product_flow.location.status.has_restriction', {
                count: locations_count,
              })
            : $t('product_flow.location.status.no_restriction'),
        })
      "
      class="flex-grow-1"
    >
      <v-list-item-subtitle v-if="modern">
        <b-product-locations-summary :locations="locations" :rules="$product.location_rules || []" :countries="shop_countries" />
        <div v-if="invalid_countries.length" class="b-product-flow__caption">
          <span class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true" />
          {{ invalid_countries.map((i) => getCountryName(i)).join(", ") }}:
          {{ $t("b_product_dashboard.overview.outside_store_countries") }}
        </div>
        <div v-if="shop_countries?.length" class="b-product-flow__caption">
          {{ $t("b_product_dashboard.overview.store_sells_to", { count: shop_countries.length }) }}
        </div>
        <div v-else-if="shop_countries" class="b-product-flow__caption">
          <span class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true" />
          {{ $t("product_flow.location.disable_for_all_countries_msg") }}
        </div>
      </v-list-item-subtitle>
      <v-list-item-subtitle v-else-if="shop_countries?.length">
        <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--success" aria-hidden="true" />
        <v-icon v-else class="me-1" color="green">check_circle</v-icon>

        {{
          $t(modern ? 'b_product_dashboard.flow.store_countries' : "product_flow.location.available_countries_msg", {
            count: shop_countries.length,
            countries: shop_countries
              .map((i) => getCountryName(i))
              .join(", ")
              .limitWords(20),
          })
        }}
      </v-list-item-subtitle>
      <v-list-item-subtitle v-else-if="shop_countries">
        <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true" />
        <v-icon v-else class="me-1" color="red">cancel</v-icon>
        {{ $t("product_flow.location.disable_for_all_countries_msg") }}
      </v-list-item-subtitle>

      <v-chip
        v-for="country in modern ? [] : countries"
        :key="country"
        class="ma-1"
        :color="modern ? undefined : '#fafafa'"
        :class="{ 'b-product-flow__location': modern }"
        size="small"
        variant="flat"
      >
        <v-avatar class="pen" start>
          <flag :iso="country" :squared="true" style="font-size: 24px" />
        </v-avatar>
        {{ getCountryName(country) }}

        <v-icon v-if="!isValidLocation(country)" color="red" end
          >warning
        </v-icon>

        <v-tooltip
          activator="parent"
          :content-class="modern ? 'sd-modern-tooltip text-start' : 'text-start'"
          :max-width="modern ? undefined : 360"
          :location="modern ? 'top' : 'bottom'"
        >
          <div v-if="locations?.[country]">
            {{ $t('b_product_dashboard.flow.available_in', { locations: locations[country].join(', ') }) }}
          </div>
          <div v-if="ruleCounts[country]">
            {{ $t("product_location_restrictions.rules.count", { count: ruleCounts[country] }) }}
          </div>

          <div v-if="!isValidLocation(country)" class="mt-2">
            <v-icon
              v-if="!isValidLocation(country)"
              class="float-start me-1"
              color="red"
              >warning
            </v-icon>
            {{
              $t(
                "product_flow.location.location_is_not_in_permitted_shop_locations_msg",
                {
                  country: getCountryName(country),
                },
              )
            }}
          </div>
        </v-tooltip>
      </v-chip>
    </v-list-item>

    <div class="text-end flex-grow-1">
      <v-btn
        v-if="!IS_VENDOR_PANEL"
        :to="{ name: 'BPageShopSettingLocations' }"
        class="tnt ma-1"
        :class="{ 'sd-modern-button sd-modern-button--small': modern }"
        color="primary"
        variant="text"
      >
        <v-avatar v-if="!modern" class="avatar-gradient -thin -shop me-1" size="24">
          <v-img :src="getShopImagePath($shop.icon, 64)"></v-img>
        </v-avatar>
        {{ $t("product_flow.location.shop_locations") }}
        <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.shop_locations.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.shop_locations.body') }}</p></v-tooltip>
      </v-btn>
      <v-btn
        :to="{
          name: IS_VENDOR_PANEL ? 'Vendor_AddProduct' : 'BPageProductEdit',
          hash: '#locations',
        }"
        class="tnt ma-1"
        :class="{ 'sd-modern-button sd-modern-button--small': modern }"
        color="primary"
        variant="text"
      >
        <v-avatar v-if="!modern" class="avatar-gradient -thin -product me-1" size="24">
          <v-img :src="getShopImagePath($product.icon, 64)"></v-img>
        </v-avatar>
        {{ modern ? $t("global.actions.edit") : $t("product_flow.location.product_locations") }}
        <v-icon v-if="modern" end size="15" class="flip-image-rtl">arrow_forward</v-icon>
        <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.product_locations.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.product_locations.body') }}</p></v-tooltip>
      </v-btn>
    </div>
  </v-row>
</template>

<script lang="ts">
import BProductLocationsSummary from "../../../location/summary/BProductLocationsSummary.vue";

export default {
  name: "BProductFlowRowLocation",
  components: { BProductLocationsSummary },
  inject: ["$shop", "$product"],

  props: { modern: { type: Boolean, default: false } },

  data: function () {
    return {};
  },

  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    shop_countries() {
      return this.$shop.countries;
    },
    locations() {
      return this.$product.locations;
    },
    locations_count() {
      return this.countries.length;
    },
    countries() {
      return [...new Set([...Object.keys(this.locations || {}), ...Object.keys(this.ruleCounts)])];
    },
    invalid_countries() {
      return this.countries.filter((country) => !this.isValidLocation(country));
    },
    ruleCounts() {
      const counts = {};
      for (const { country } of this.$product.location_rules || []) counts[country] = (counts[country] || 0) + 1;
      return counts;
    },
  },

  methods: {
    isValidLocation(country) {
      if (!this.shop_countries) return true;
      return this.shop_countries.includes(country);
    },
  },
};
</script>

<style lang="scss" scoped></style>
