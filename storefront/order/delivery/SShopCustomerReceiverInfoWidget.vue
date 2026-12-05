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
  <div :class="{ dark: dark }" class="s--shop-buyer-receiver-info-widget">
    <p class="my-1">
      <span class="receiver-address-label">
        <MapPin :size="15" :stroke-width="1.75" aria-hidden="true" />
        {{ $t("global.receiver_info.address") }} :
      </span>

      <flag
        v-if="receiverInfo.country"
        :iso="receiverInfo.country"
        :squared="false"
        class="mx-1"
      />
      <s-country-select
        v-else
        v-model="receiverInfo.country"
        class="max-width-field-mini"
        filled
        item-value="alpha2"
        :label="$t('global.commons.country')"
        required
        rounded
        @change="(val) => $emit('update:country', val)"
      ></s-country-select>

      <button type="button" class="field-value" @click.stop="$emit('show:map')">
        {{
          receiverInfo.address
            ? MapHelper.GenerateFullAddressFromMapInfo(receiverInfo)
            : $t("global.receiver_info.enter_value")
        }}
      </button>
    </p>

    <p v-if="has_postcode" class="my-1">
      {{ $t("global.receiver_info.postcode") }}
      :
      <button type="button" class="field-value" @click.stop="$emit('show:detail')">
        {{
          receiverInfo.postal ? receiverInfo.postal : $t("global.commons.empty")
        }}
      </button>
      <span
        v-if="!receiverInfo.postal"
        class="ms-4 text-red text-lowercase d-inline-flex align-center"
      >
        <CircleAlert class="me-1" :size="14" :stroke-width="1.75" aria-hidden="true" />
        {{ $t("global.commons.mandatory") }}!
      </span>
    </p>

    <p class="my-1">
      {{ $t("global.receiver_info.tel") }}
      :
      <button type="button" class="field-value" @click.stop="$emit('show:detail')">
        {{
          receiverInfo.phone
            ? `${receiverInfo.phone}`
            : $t("global.receiver_info.enter_value")
        }}
        {{ receiverInfo.full_name }}
      </button>

      <span
        v-if="!receiverInfo.phone"
        class="ms-4 text-red text-lowercase d-inline-flex align-center"
      >
        <CircleAlert class="me-1" :size="14" :stroke-width="1.75" aria-hidden="true" />
        {{ $t("global.commons.mandatory") }}!
      </span>
    </p>

    <p class="my-1">
      {{ $t("global.receiver_info.address_note") }}
      :
      <button type="button" class="field-value" @click.stop="$emit('show:detail')">
        {{
          receiverInfo.message
            ? receiverInfo.message
            : $t("global.commons.empty")
        }}
      </button>
    </p>

    <button
      v-if="!noMap"
      type="button"
      class="receiver-map"
      :aria-label="$t('global.actions.change') + ' · ' + $t('global.receiver_info.address')"
      @click="$emit('show:map')"
    >
      <v-img
        :src="receiverInfo.location
          ? MapHelper.GetMapImage(receiverInfo.location.lng, receiverInfo.location.lat, 17, '800x400')
          : mapShop"
        :height="receiverInfo.location ? 'var(--receiver-map-height, 250px)' : 64"
        :cover="!!receiverInfo.location"
        class="map-view-box"
        alt=""
      >
        <u-map-view-pin v-if="receiverInfo.location" class="map-pointer" />
      </v-img>
      <span class="receiver-map__action">
        <Pencil :size="14" :stroke-width="1.75" aria-hidden="true" />
        {{ $t("global.actions.change") }}
      </span>
    </button>
  </div>
</template>

<script lang="ts">
import { CircleAlert, MapPin, Pencil } from "@lucide/vue";
import SCountrySelect from "../../../ui/country/select/SCountrySelect.vue";
import UMapViewPin from "../../../ui/map/view/market/UMapViewPin.vue";
import { CountriesResourceHelper } from "@selldone/components-vue/utils/country/CountriesResourceHelper.ts";
import mapShop from "../../../assets/icons/map-shop.svg";
import {MapHelper} from "@selldone/core-js/helper";

export default {
  name: "SShopCustomerReceiverInfoWidget",
  components: { CircleAlert, MapPin, Pencil, UMapViewPin, SCountrySelect },
  emits: ["show:map", "show:detail", "update:country"],
  setup: () => ({ mapShop }),
  props: {
    receiverInfo: {
      required: true,
      type: Object,
    },
    dark: {
      default: false,
      type: Boolean,
    },
    // No map mode (By seller in shop configuration):
    noMap: {
      type: Boolean,
      default: false,
    },
  },

  computed: {
    MapHelper() {
      return MapHelper
    },
    countries() {
      return this.$store.getters.getCountries;
    },

    selected_country_detail() {
      return (
        this.receiverInfo.country &&
        this.countries &&
        this.countries.find((v) => v.alpha2 === this.receiverInfo.country)
      );
    },

    has_postcode() {
      return (
        !this.selected_country_detail?.nozip ||
        this.receiverInfo?.postal /*Show if postal code exists!*/
      );
    },
  },

  created() {
    CountriesResourceHelper.FetchCountries(this);
  },
};
</script>

<style lang="scss" scoped>
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */
.s--shop-buyer-receiver-info-widget {
  .receiver-address-label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    svg { align-self: center; flex: none; }
  }

  &.receipt-inset {
    p { font-size: 12px; line-height: 1.5; color: var(--receipt-muted); }
    .receiver-address-label { font-weight: 600; }
    .field-value { color: var(--receipt-ink); }
    .receiver-map { margin-block: 8px 0; border-radius: 8px; }
    .receiver-map__action { background: var(--receipt-paper); color: var(--receipt-ink); }
  }

  .field-value {
    text-align: start;
    overflow-wrap: anywhere;
    color: inherit;
    border-bottom: 1px dotted currentColor;
    font: inherit;
    font-weight: 500;
  }

  .receiver-map {
    position: relative;
    display: block;
    inline-size: 100%;
    margin-block: 10px;
    overflow: hidden;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), .06);
  }

  .receiver-map__action {
    position: absolute;
    inset-inline-end: 8px;
    inset-block-end: 8px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    border-radius: 6px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    box-shadow: 0 1px 5px #0002;
    font-size: .8125rem;
    font-weight: 600;
  }

  button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
}
</style>
