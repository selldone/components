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
  <div class="s--shop-billing-address-form" :class="{ 'billing--dark': dark }">
    <label v-if="!forceShowForm" class="billing-source">
      <MapPin :size="17" :stroke-width="1.75" aria-hidden="true" />
      <span>{{ $t(no_receiver_address ? "basket_page.no_billing_title" : "basket_page.same_billing_address") }}</span>
      <input v-model="same_billing" type="checkbox" role="switch" :aria-controls="formId" @change="changeBillingSource" />
      <span class="billing-switch" aria-hidden="true"></span>
    </label>

    <div :id="formId">
      <div v-if="same_billing && !no_receiver_address" class="billing-summary">
        <strong v-if="receiverInfo.name">{{ receiverInfo.name }}</strong>
        <span>{{ MapHelper.GenerateFullAddressFromMapInfo(receiverInfo) }}</span>
      </div>
      <p v-else-if="same_billing" class="billing-status">{{ $t("basket_page.no_billing_desc") }}</p>

      <div v-else class="billing-fields">
        <fieldset class="billing-account">
          <legend>{{ $t("basket_page.invoice_recipient") }}</legend>
          <div class="billing-type-options s-checkout-choice-group">
            <label class="s-checkout-choice">
              <input :name="formId + '-recipient'" type="radio" value="personal" :checked="!billing_business" @change="setRecipient(false)" />
              <UserRound :size="17" :stroke-width="1.75" aria-hidden="true" />
              <span>{{ $t("global.commons.personal") }}</span>
            </label>
            <label class="s-checkout-choice">
              <input :name="formId + '-recipient'" type="radio" value="business" :checked="billing_business" @change="setRecipient(true)" />
              <Building2 :size="17" :stroke-width="1.75" aria-hidden="true" />
              <span>{{ $t("global.commons.business") }}</span>
            </label>
          </div>
        </fieldset>

        <div class="billing-controls">
          <div class="billing-field">
            <label class="billing-label" :for="formId + '-name'">
              {{ $t(billing_business ? "global.commons.business_name" : "global.commons.full_name") }}
            </label>
            <v-text-field
              :id="formId + '-name'" v-model="recipientName"
              :autocomplete="billing_business ? 'organization' : 'name'" :maxlength="showBusinessVatFields ? 200 : undefined"
              density="compact" variant="outlined" hide-details="auto" @change="onBillingEdited"
            />
          </div>

          <div v-if="billing_business" class="billing-field">
            <label class="billing-label" :for="formId + '-tax'">{{ $t("global.commons.tax_id") }}</label>
            <v-text-field
              :id="formId + '-tax'" v-model="billing_tax_id" dir="ltr"
              :hint="businessVatAvailable ? $t('basket_page.business_vat.number_hint') : undefined"
              :persistent-hint="businessVatAvailable" :maxlength="businessVatAvailable ? 64 : undefined"
              autocapitalize="characters" :spellcheck="false"
              density="compact" variant="outlined" hide-details="auto" @change="onBillingEdited"
            />
          </div>

          <div class="billing-pair">
            <div class="billing-field">
              <label class="billing-label" :for="formId + '-country'">{{ $t("global.address_info.country") }}</label>
              <s-country-select
                :id="formId + '-country'" v-model="billing_country" :aria-label="$t('global.address_info.country')"
                :placeholder="$t('global.placeholders.select_a_country')" :loading="busy_regions"
                :error-messages="!billing_country ? $t('basket_page.errors.select_billing_country') : ''"
                item-value="alpha2" dense variant="outlined" :hide-details="!!billing_country" required @change="changeCountry"
              />
            </div>
            <div v-if="regions.length" class="billing-field">
              <label class="billing-label" :for="formId + '-state'">{{ $t("global.address_info.state") }}</label>
              <v-select
                :id="formId + '-state'" :model-value="billing_state" :items="regions"
                :error-messages="!billing_state && tax_regions.length ? $t('basket_page.errors.select_billing_state') : ''"
                density="compact" variant="outlined" hide-details="auto" required @update:model-value="changeRegion"
              />
            </div>
          </div>

          <div class="billing-field">
            <label class="billing-label" :for="formId + '-street'">{{ $t("basket_page.business_vat.street_address") }}</label>
            <v-text-field
              :id="formId + '-street'" v-model="billing_address" autocomplete="street-address"
              :maxlength="showBusinessVatFields ? 250 : undefined" :rules="requireAddress ? [GlobalRules.required()] : []"
              density="compact" variant="outlined" hide-details="auto" @change="onBillingEdited"
            />
          </div>

          <div v-if="showBusinessVatFields || requireAddress" class="billing-pair">
            <div class="billing-field">
              <label class="billing-label" :for="formId + '-city'">{{ $t("global.address_info.city") }}</label>
              <v-text-field
                :id="formId + '-city'" v-model="billing_city" autocomplete="address-level2" maxlength="128"
                density="compact" variant="outlined" hide-details="auto" @change="onBillingEdited"
              />
            </div>
            <div class="billing-field">
              <label class="billing-label" :for="formId + '-postal'">{{ $t("global.address_info.postcode") }}</label>
              <v-text-field
                :id="formId + '-postal'" v-model="billing_postal" autocomplete="postal-code" maxlength="24"
                density="compact" variant="outlined" hide-details="auto" @change="onBillingEdited"
              />
            </div>
          </div>

          <div v-if="showBusinessVatFields && billing_tax_id?.trim()" class="billing-verification">
            <p class="billing-status" :id="formId + '-vat-help'">{{ $t("basket_page.business_vat.verification_details") }}</p>
            <v-btn class="billing-verify" variant="outlined" type="button" min-height="44"
              :aria-describedby="formId + '-vat-help'" :disabled="!canVerifyBusinessVat"
              :loading="businessVatChecking && verify_eu_vat" @click="verifyBusinessVat">
              <template #prepend><ShieldCheck :size="16" :stroke-width="1.75" aria-hidden="true" /></template>
              {{ $t("basket_page.business_vat.verify") }}
            </v-btn>
            <div role="status">
              <p v-if="businessVatMessage" class="billing-status">
                <CircleCheck v-if="businessVatMessage === 'reverse_charge'" class="text-success"
                  :size="16" :stroke-width="1.75" aria-hidden="true" />
                <Info v-else :size="16" :stroke-width="1.75" aria-hidden="true" />
                {{ $t(`basket_page.business_vat.${businessVatMessage}`) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import "../checkout-choice.scss";
import { Building2, CircleCheck, Info, MapPin, ShieldCheck, UserRound } from "@lucide/vue";
import { useId } from "vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import SCountrySelect from "../../../ui/country/select/SCountrySelect.vue";
import { MapHelper } from "@selldone/core-js/helper/map/MapHelper";

export default {
  name: "SShopBillingAddressForm",
  components: { Building2, CircleCheck, Info, MapPin, ShieldCheck, UserRound, SCountrySelect },
  setup: () => ({ formId: `billing-${useId()}` }),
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
    // Products sold only in certain locations: collect the state, city and postal code from every buyer.
    requireAddress: Boolean,
  },
  data: () => ({
    MapHelper: MapHelper,

    same_billing: true,
    customDraftReady: false,
    billing_business: false,
    billing_name: null,
    business_name: null,
    billing_country: null,
    billing_state: null,
    billing_state_code: null,
    billing_address: null,
    billing_tax_id: null,
    billing_city: null,
    billing_postal: null,
    verify_eu_vat: false,

    tax_regions: [],
    busy_regions: false,
  }),

  watch: {
    billing_country() {
      this.getTaxRegionsOfCountry();
    },

    forceShowForm(force) {
      if (force && this.same_billing) {
        this.same_billing = false;
        this.changeBillingSource();
      }
    },
  },

  computed: {
    recipientName: {
      get() {
        return this.billing_business ? this.business_name : this.billing_name;
      },
      set(name) {
        if (this.billing_business) this.business_name = name;
        else this.billing_name = name;
      },
    },
    showBusinessVatFields() {
      return this.businessVatAvailable && this.billing_business;
    },

    regions() {
      if (!this.requireAddress) return this.tax_regions;
      // The server resolves the state code from these names.
      const country = this.$store.getters.getCountries?.find((it) => it.alpha2 === this.billing_country);
      const states = Array.isArray(country?.states) ? country.states.map((it) => it.name) : [];
      return [...new Set([...states, ...this.tax_regions])].sort((a, b) => a.localeCompare(b));
    },

    canVerifyBusinessVat() {
      return !this.same_billing && this.showBusinessVatFields && [
        this.billing_tax_id, this.billing_country, this.business_name,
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
        name: !this.same_billing ? this.recipientName : this.receiverInfo?.name,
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
      const trim = (value) => value?.trim() || null;
      const locality = values.business || this.requireAddress
        ? { city: trim(this.billing_city), postal: trim(this.billing_postal) }
        : { city: null, postal: null };
      if (!this.businessVatAvailable) return this.requireAddress ? { ...values, ...locality } : values;

      return {
        ...values,
        name: trim(values.name),
        address: trim(values.address),
        tax_id: trim(values.tax_id),
        ...locality,
        verify_eu_vat: !!values.business && this.verify_eu_vat,
      };
    },

    no_receiver_address() {
      // When we have no shipping info!
      return !this.receiverInfo || !this.receiverInfo.address;
    },
  },

  created() {
    this.same_billing = !this.forceShowForm && !this.modelValue?.custom;
    if (!this.same_billing) this.initCustomDraft();
  },

  methods: {
    initCustomDraft() {
      // Start from the latest delivery address, then keep the separate draft across source switches.
      const source = this.modelValue?.custom ? this.modelValue : { ...this.modelValue, ...this.receiverInfo };
      this.billing_business = !!source.business;
      this.billing_name = source.business ? this.receiverInfo?.name : source.name;
      this.business_name = source.business ? source.name : null;
      this.billing_country = source.country;
      this.billing_state = source.state;
      this.billing_state_code = source.state_code;
      this.billing_address = source.address;
      this.billing_tax_id = source.tax_id;
      this.billing_city = source.city;
      this.billing_postal = source.postal;
      this.verify_eu_vat = !!source.verify_eu_vat;
      this.customDraftReady = true;
    },
    changeBillingSource() {
      if (!this.same_billing && !this.customDraftReady) this.initCustomDraft();
      this.onBillingEdited();
    },
    setRecipient(business) {
      this.billing_business = business;
      this.onBillingEdited();
    },
    changeCountry() {
      this.billing_state = null;
      this.billing_state_code = null;
      this.onBillingEdited();
    },
    changeRegion(state) {
      this.billing_state = state;
      this.billing_state_code = null;
      this.onBillingEdited();
    },

    updateValue() {
      const billing = this.billing;
      this.$emit("update:modelValue", billing);
      this.$nextTick(() => {
        this.$emit("change", billing);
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

    async getTaxRegionsOfCountry() {
      const country = this.billing_country;
      this.tax_regions = [];
      this.busy_regions = !!country;
      if (!country) return;
      try {
        const { data } = await axios.get(window.XAPI.GET_TAX_REGIONS(this.shop_name, country));
        if (this.billing_country === country && !data.error) this.tax_regions = data.tax_regions || [];
      } catch (error) {
        if (this.billing_country === country) NotificationService.showLaravelError(error);
      } finally {
        if (this.billing_country === country) this.busy_regions = false;
      }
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
  --billing-ink: var(--receipt-ink, light-dark(#222525, #fffafd));
  --billing-muted: var(--receipt-muted, light-dark(#53615c, #d1c6d1));
  --billing-line: var(--receipt-line, light-dark(#d5dcd8, #554f59));
  --billing-edge: var(--receipt-border, light-dark(#b6c8bf, #857e89));
  --billing-tint: var(--receipt-inset, light-dark(#edf5f0, #323d39));
  --billing-accent: var(--receipt-mint, light-dark(#146c54, #99d8bd));
  --billing-field: light-dark(#fff, color-mix(in srgb, var(--receipt-paper, #252029), white 5%));
  --billing-shadow: light-dark(rgb(27 55 42 / 20%), rgb(0 0 0 / 42%));
  container: billing-form / inline-size;
  min-inline-size: 0;
  color: var(--billing-ink);
  text-align: start;
  overflow-wrap: anywhere;

  &.receipt-billing { color-scheme: light; }
  &.billing--dark { color-scheme: dark; }
}

.billing-source {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  min-inline-size: 0;
  min-block-size: 44px;
  cursor: pointer;

  svg { flex: none; }
}
.billing-source input, .billing-type-options input {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.billing-source {
  font-size: 14px;
  font-weight: 570;
  svg { color: var(--billing-muted); }
}

.billing-switch {
  display: flex;
  align-items: center;
  flex: none;
  inline-size: 35px;
  block-size: 21px;
  margin-inline-start: auto;
  padding-inline: 3px;
  border: 1px solid var(--billing-edge);
  border-radius: 20px;
  background: var(--billing-field);

  &::before {
    content: "";
    inline-size: 13px;
    block-size: 13px;
    border-radius: 50%;
    background: var(--billing-muted);
    box-shadow: 0 1px 2px var(--billing-shadow);
  }
}
.billing-source input:checked + .billing-switch {
  justify-content: flex-end;
  background: var(--billing-accent);
  border-color: var(--billing-accent);
  box-shadow: 0 2px 4px -1px var(--billing-shadow);
  &::before { background: var(--billing-field); }
}
.billing-source input:focus-visible + .billing-switch,
.billing-verify:focus-visible {
  outline: 2px solid var(--billing-accent);
  outline-offset: 3px;
}

.billing-summary {
  display: grid;
  gap: 2px;
  margin-block-start: 5px;
  padding: 11px 13px;
  border-radius: 9px;
  background: var(--billing-tint);
  color: var(--billing-muted);
  font-size: 13px;
  strong { color: var(--billing-ink); font-weight: 600; }
}

.billing-account {
  min-inline-size: 0;
  margin: 14px 0 16px;
  border: 0;
  padding: 0;
}
.billing-label, .billing-account legend {
  display: block;
  margin: 0 0 6px;
  padding: 0;
  color: var(--billing-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.45;
}
.billing-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.billing-controls { display: grid; gap: 12px; }
.billing-pair > :only-child { grid-column: 1 / -1; }
.billing-field {
  min-inline-size: 0;

  :deep(.v-field) {
    --v-input-control-height: 41px;
    --v-field-padding-start: 10px;
    --v-field-padding-end: 10px;
    border-radius: 7px;
    background: var(--billing-field);
    color: var(--billing-ink);
    font-size: 13px;
    letter-spacing: normal;
  }
  :deep(.v-field:not(.v-field--error) .v-field__outline) {
    --v-field-border-opacity: 1;
    color: var(--billing-line);
  }
  :deep(.v-field--focused:not(.v-field--error) .v-field__outline) {
    color: var(--billing-accent);
  }
}
.billing-verification {
  display: grid;
  justify-items: start;
  gap: 6px;
}
.billing-verify {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-block-size: 38px;
  padding: 6px 10px;
  border: 1px solid var(--billing-line);
  border-radius: 7px;
  background: var(--billing-tint);
  color: var(--billing-accent);
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
  letter-spacing: normal;
}
.billing-status, .billing-verification p {
  margin: 0;
  color: var(--billing-muted);
  font-size: 12px;
  line-height: 1.5;
}
@container billing-form (max-width: 320px) {
  .billing-pair { grid-template-columns: minmax(0, 1fr); }
}
@media (pointer: coarse) {
  .billing-field :deep(.v-field) { --v-input-control-height: 44px; font-size: 16px; }
  .billing-verify { min-block-size: 44px; }
}
</style>
