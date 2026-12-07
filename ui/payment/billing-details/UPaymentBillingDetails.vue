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
  <div>
    <p v-if="billingDetail.name" class="mb-1">
      <small>{{ $t("global.address_info.name") }}: </small
      >{{ billingDetail.name }}
    </p>
    <p v-if="billingDetail.phone" class="mb-1">
      <small>{{ $t("global.address_info.tel") }}: </small
      >{{ billingDetail.phone }}
    </p>
    <p v-if="billingDetail.email" class="mb-1">
      <small>{{ $t("global.address_info.email") }}: </small
      >{{ billingDetail.email }}
    </p>
    <p v-if="billingDetail.country" class="mb-1" :class="{ 'u-payment-billing-details__country': compactCountry }">
      <small>{{ $t("global.address_info.country") }}: </small>
      <flag :iso="billingDetail.country" :squared="false" />
      <span class="u-payment-billing-details__country-name" :tabindex="compactCountry ? 0 : undefined">
        {{ getCountryName(billingDetail.country) }}
        <v-tooltip
          v-if="compactCountry"
          activator="parent"
          location="top"
          content-class="sd-modern-tooltip text-start"
          :text="getCountryName(billingDetail.country)"
          open-on-focus
          open-on-click
        />
      </span>
    </p>
    <p v-if="billingDetail.state" class="mb-1">
      <small>{{ $t("global.address_info.state") }}: </small
      >{{ billingDetail.state }}
      <span class="mx-2"
        ><small>{{ $t("global.address_info.city") }}: </small
        >{{ billingDetail.city }}</span
      >
    </p>
    <p v-if="billingDetail.address" class="mb-1">
      <small>{{ $t("global.address_info.address") }}: </small
      >{{ billingDetail.address }}
    </p>
    <p v-if="billingDetail.no" class="mb-1">
      <small>{{ $t("global.address_info.building_number") }}: </small
      >{{ billingDetail.no }}
      <span class="mx-2"
        ><small>{{ $t("global.address_info.building_unit") }}: </small
        >{{ billingDetail.unit }}</span
      >
    </p>
    <p v-if="billingDetail.postal" class="mb-1">
      <small>{{ $t("global.address_info.postcode") }}: </small
      >{{ billingDetail.postal }}
    </p>

    <p v-if="billingDetail.ip" class="mb-1">
      <small>IP: </small>{{ billingDetail.ip }}
    </p>

    <!-- Payment receipt in direct payment mode -->
    <div v-if="payment_receipt" class="text-center">
      <div class="d-inline-block my-2 pa-1 border rounded-lg hover-scale-small">
        <v-img
          :src="getShopImagePath(payment_receipt)"
          class="pointer-zoom-in mx-auto border"
          rounded="lg"
          width="120"
          @click="showFullscreen"
        ></v-img>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import ImageMixin from "@selldone/components-vue/mixin/image/ImageMixin.ts";

export default {
  name: "UPaymentBillingDetails",
  mixins: [ImageMixin],
  props: {
    compactCountry: Boolean,
    billingDetail: {
      require: true,
      type: Object,
    },
  },
  computed: {
    payment_receipt() {
      return this.billingDetail.receipt;
    },
  },
};
</script>

<style scoped>
.u-payment-billing-details__country {
  display: flex;
  align-items: center;
  gap: 4px;
  min-inline-size: 0;
}

.u-payment-billing-details__country > :not(.u-payment-billing-details__country-name) {
  flex: none;
}

.u-payment-billing-details__country > .u-payment-billing-details__country-name {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
