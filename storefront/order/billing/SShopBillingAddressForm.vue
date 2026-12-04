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
  <div class="s--shop-billing-address-form">
    <v-btn-toggle
      v-if="!forceShowForm"
      v-model="same_billing"
      @update:model-value="onBillingEdited"
      class="rounded-toggles h-auto mx-auto border"
      selected-class="bg-primary elevation-3"
      rounded="lg"
    >
      <div class="align-center pe-2 ps-1 d-none d-sm-flex">
        <img
          :src="
            dark
              ? require('./assets/receipt-w.svg')
              : require('./assets/receipt.svg')
          "
          width="24"
          height="24"
        />
      </div>
      <v-btn
        :value="true"
        min-height="44"
        rounded="lg"
        :size="$vuetify.display.xs ? 'small' : undefined"
      >
        {{
          no_receiver_address
            ? $t("basket_page.no_billing_title")
            : $t("basket_page.same_billing_address")
        }}
      </v-btn>

      <v-btn
        :value="false"
        min-height="44"
        rounded="lg"
        class="ms-2"
        :size="$vuetify.display.xs ? 'small' : undefined"
      >
        {{
          $t(
            businessVatAvailable
              ? "basket_page.business_vat.enter_details"
              : "basket_page.custom_billing_info",
          )
        }}
      </v-btn>
    </v-btn-toggle>

    <div v-if="same_billing" class="small">
      {{
        no_receiver_address
          ? $t("basket_page.no_billing_desc")
          : receiverInfo?.address
            ? MapHelper.GenerateFullAddressFromMapInfo(receiverInfo)
            : $t("basket_page.same_billing_address_desc")
      }}
    </div>
    <div v-else class="small">
      {{ $t("basket_page.custom_billing_info_desc") }}
    </div>

    <v-expand-transition>
      <v-container v-if="!same_billing" fluid>
        <u-smart-switch
          v-model="billing_business"
          :dark="dark"
          :false-description="$t('basket_page.billing_personal_desc')"
          :false-title="$t('global.commons.personal')"
          :true-description="$t('basket_page.billing_business_desc')"
          :true-title="$t('global.commons.business')"
          class="mb-6"
          false-icon="person"
          true-icon="business"
          @change="onBillingEdited"
          border
        >
        </u-smart-switch>

        <v-expand-transition>
          <div v-if="billing_business" class="text-start">
            <v-text-field
              v-model="billing_tax_id"
              :label="$t('global.commons.tax_id')"
              :hint="
                businessVatAvailable
                  ? $t('basket_page.business_vat.number_hint')
                  : undefined
              "
              :persistent-hint="businessVatAvailable"
              :maxlength="businessVatAvailable ? 64 : undefined"
              autocapitalize="characters"
              :spellcheck="false"
              @change="onBillingEdited"
              variant="outlined"
              class="mt-3"
            ></v-text-field>
          </div>
        </v-expand-transition>

        <v-text-field
          v-model="billing_name"
          :label="
            $t(
              showBusinessVatFields
                ? 'global.commons.business_name'
                : 'global.address_info.name',
            )
          "
          :placeholder="showBusinessVatFields ? undefined : $t('global.placeholders.name')"
          :autocomplete="showBusinessVatFields ? 'organization' : undefined"
          :maxlength="showBusinessVatFields ? 200 : undefined"
          persistent-placeholder
          variant="outlined"
          @change="onBillingEdited"
          class="mt-3"
        ></v-text-field>

        <s-country-select
          v-model="billing_country"
          :errorMessages="
            !billing_country
              ? $t('basket_page.errors.select_billing_country')
              : ''
          "
          :label="$t('global.address_info.country')"
          :placeholder="$t('global.placeholders.select_a_country')"
          persistent-placeholder
          :loading="busy_regions"
          variant="outlined"
          item-value="alpha2"
          required
          @change="onBillingEdited"
          class="mt-3"
        ></s-country-select>

        <v-select
          v-if="tax_regions && tax_regions.length"
          v-model="billing_state"
          :errorMessages="
            !billing_state ? $t('basket_page.errors.select_billing_state') : ''
          "
          :items="tax_regions"
          :label="$t('global.address_info.state')"
          variant="outlined"
          required
          @update:model-value="onBillingEdited"
          class="mt-3"
        >
        </v-select>

        <v-text-field
          v-model="billing_address"
          :label="
            $t(
              showBusinessVatFields
                ? 'basket_page.business_vat.street_address'
                : 'global.address_info.address',
            )
          "
          :placeholder="$t('global.placeholders.address')"
          :autocomplete="showBusinessVatFields ? 'street-address' : undefined"
          :maxlength="showBusinessVatFields ? 250 : undefined"
          persistent-placeholder
          variant="outlined"
          @change="onBillingEdited"
          class="mt-3"
        ></v-text-field>

        <div v-if="showBusinessVatFields" class="text-start">
          <v-row dense>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="billing_city"
                :label="$t('global.address_info.city')"
                autocomplete="address-level2"
                maxlength="128"
                variant="outlined"
                @change="onBillingEdited"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="billing_postal"
                :label="$t('global.address_info.postcode')"
                autocomplete="postal-code"
                maxlength="24"
                variant="outlined"
                @change="onBillingEdited"
              />
            </v-col>
          </v-row>

          <div v-if="billing_tax_id?.trim()" class="small">
            {{ $t('basket_page.business_vat.verification_details') }}
          </div>
          <v-btn
            v-if="billing_tax_id?.trim()"
            class="my-2"
            variant="outlined"
            type="button"
            min-height="44"
            :disabled="!canVerifyBusinessVat"
            :loading="businessVatChecking && verify_eu_vat"
            @click="verifyBusinessVat"
          >{{ $t('basket_page.business_vat.verify') }}</v-btn>

          <div role="status">
            <div v-if="businessVatMessage" class="d-flex align-start ga-2 small">
              <v-icon
                aria-hidden="true"
                size="18"
                :color="businessVatMessage === 'reverse_charge' ? 'success' : undefined"
              >{{ businessVatMessage === 'reverse_charge' ? 'check_circle' : 'info_outline' }}</v-icon>
              {{ $t(`basket_page.business_vat.${businessVatMessage}`) }}
            </div>
          </div>
        </div>
      </v-container>
    </v-expand-transition>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import SCountrySelect from "../../../ui/country/select/SCountrySelect.vue";
import USmartSwitch from "../../../ui/smart/switch/USmartSwitch.vue";
import { MapHelper } from "@selldone/core-js/helper/map/MapHelper";

export default {
  name: "SShopBillingAddressForm",
  components: { USmartSwitch, SCountrySelect },
  emits: ["update:modelValue", "change"],
  props: {
    modelValue: {},
    receiverInfo: {},
    businessVatAvailable: Boolean,
    businessVatResult: Object,
    businessVatChecking: Boolean,
    savedBilling: Object,
    dark: {
      default: false,
      type: Boolean,
    },
    forceShowForm: {
      // When receiverInfo not available!
      default: false,
      type: Boolean,
    },
  },
  data: () => ({
    MapHelper: MapHelper,

    same_billing: true,
    billing_business: false,
    billing_name: null,
    billing_country: null,
    billing_state: null,
    billing_state_code: null,
    billing_address: null,
    billing_tax_id: null,
    billing_city: null,
    billing_postal: null,
    verify_eu_vat: false,

    tax_regions: [],
    last_country_regions: null,
    busy_regions: false,
  }),

  watch: {
    billing_country() {
      this.getTaxRegionsOfCountry();
    },

    same_billing() {
      this.loadValue();
    },
  },

  computed: {
    showBusinessVatFields() {
      return this.businessVatAvailable && this.billing_business;
    },

    canVerifyBusinessVat() {
      return this.showBusinessVatFields && [
        this.billing_tax_id, this.billing_country, this.billing_name,
        this.billing_address, this.billing_city, this.billing_postal,
      ].every(value => value?.trim());
    },

    businessVatMessage() {
      if (!this.showBusinessVatFields || !this.billing_tax_id?.trim()) return null;
      if (!this.canVerifyBusinessVat) return "complete_details";
      if (!this.verify_eu_vat || this.businessVatChecking || !this.businessVatResult) return null;

      const current = ["custom", "business", "tax_id", "country", "name", "address", "city", "postal", "verify_eu_vat"].every(
        key => (this.billing[key] ?? null) === (this.savedBilling?.[key] ?? null),
      );
      if (!current) return null;

      if (this.businessVatResult.status === "verified" && this.businessVatResult.reverse_charge) {
        return "reverse_charge";
      }
      return ["verified", "invalid", "unavailable", "identity_unconfirmed", "not_eligible"].includes(
        this.businessVatResult.status,
      ) ? this.businessVatResult.status : null;
    },

    billing() {
      const values = {
        name: !this.same_billing ? this.billing_name : this.receiverInfo?.name,
        country: !this.same_billing
          ? this.billing_country
          : this.receiverInfo?.country,
        state: !this.same_billing
          ? this.billing_state
          : this.receiverInfo?.state,

        state_code: !this.same_billing
          ? this.billing_state_code
          : this.receiverInfo?.state_code,

        address: !this.same_billing
          ? this.billing_address
          : this.receiverInfo?.address,
        business: !this.same_billing ? this.billing_business : false,
        custom: !this.same_billing,

        tax_id: !this.same_billing && this.billing_business ? this.billing_tax_id : null,
      };
      if (!this.businessVatAvailable) return values;

      const trim = (value) => value?.trim() || null;
      return {
        ...values,
        name: trim(values.name),
        address: trim(values.address),
        tax_id: trim(values.tax_id),
        city: values.business ? trim(this.billing_city) : null,
        postal: values.business ? trim(this.billing_postal) : null,
        verify_eu_vat: !!values.business && this.verify_eu_vat,
      };
    },

    no_receiver_address() {
      // When we have no shipping info!
      return !this.receiverInfo || !this.receiverInfo.address;
    },
  },

  created() {
    this.same_billing = !this.modelValue?.custom;

    this.loadValue();
  },
  mounted() {
    if (this.forceShowForm) {
      this.same_billing = false;
    }
  },

  methods: {
    loadValue() {
      if (this.modelValue) {
        this.billing_name = this.modelValue.name;
        this.billing_country = this.modelValue.country;
        this.billing_state = this.modelValue.state;
        this.billing_state_code = this.modelValue.state_code;
        this.billing_address = this.modelValue.address;
        this.billing_business = this.modelValue.business;
        this.billing_tax_id = this.modelValue.tax_id;
        this.billing_city = this.modelValue.city;
        this.billing_postal = this.modelValue.postal;
        this.verify_eu_vat = !!this.modelValue.verify_eu_vat;
      } else {
        Object.assign(this.$data, this.$options.data()); // Reset values.
        if (this.receiverInfo) {
          this.billing_country = this.receiverInfo.country;
          this.billing_state = this.receiverInfo.state;
          this.billing_state_code = this.receiverInfo.state_code;
          this.billing_address = this.receiverInfo.address;
          this.billing_name = this.receiverInfo.name;
        }
      }
    },

    updateValue() {
      //console.log('-->',this.value,this.billing,this.receiverInfo)
      this.$emit("update:modelValue", this.billing);
      this.$nextTick(() => {
        this.$emit("change", this.billing);
      });
    },

    onBillingEdited() {
      this.verify_eu_vat = false;
      this.updateValue();
    },

    verifyBusinessVat() {
      if (!this.canVerifyBusinessVat || (this.businessVatChecking && this.verify_eu_vat)) return;
      this.verify_eu_vat = true;
      this.updateValue();
    },

    getTaxRegionsOfCountry() {
      if (!this.billing_country) {
        this.tax_regions = [];
        return;
      }

      if (this.last_country_regions === this.billing_country) return;

      this.busy_regions = true;

      const country = this.billing_country;
      axios
        .get(window.XAPI.GET_TAX_REGIONS(this.shop_name, country))
        .then(({ data }) => {
          if (!data.error) {
            this.last_country_regions = country;
            this.tax_regions = data.tax_regions; // User must select a region!
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_regions = false;
        });
    },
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
.s--shop-billing-address-form {
}
</style>
