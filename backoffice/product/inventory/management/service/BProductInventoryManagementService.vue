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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div>
    <!-- ----------------------- Physical------------------------ -->

    <div class="widget-box -large mb-5">
      <u-widget-header :title="$t('global.commons.quantity')" icon="numbers">
      </u-widget-header>
      <v-list-subheader>
        What is the current number of available services? If there isn't a
        specific number for your service at a given moment, feel free to input a
        larger number.
      </v-list-subheader>

      <u-number-input
        v-model="quantity"
        :disabled="!canWrite || busy"
        :decimal="product.unit_float ? 3 : 0"
        :label="$t('product_admin.inventory.variants.count_input')"
        :min="0"
        class="max-width-field mx-auto"
        color="#0288D1"
      >
      </u-number-input>

      <div class="widget-buttons">
        <v-btn
          :loading="busy"
          :disabled="!canSaveQuantity"
          color="primary"
          size="x-large"
          @click.stop="setDefaultQuantity"
        >
          <v-icon start>save</v-icon>
          {{ $t("product_admin.inventory.variants.count_input_action") }}
        </v-btn>
      </div>
    </div>

    <div v-if="has_booking" class="widget-box -large mb-5">
      <u-widget-header icon="calendar_month" :title="$t('service_design.refined.dates_title')">
      </u-widget-header>

      <v-list-subheader v-if="canWrite">
        {{ $t('service_design.refined.dates_help') }}
      </v-list-subheader>
      <u-loading-progress v-if="busy_output"></u-loading-progress>

      <u-service-date-availability
        :key="`${scope}:${type.code}`"
        :model-value="blockedDates"
        :min="minimumDate"
        :editable="canWrite"
        :disabled="busy_output || !canWrite"
        @update:model-value="updateProductOutput"
      />
    </div>
  </div>
</template>

<script lang="ts">
import UNumberInput from "../../../../../ui/number/input/UNumberInput.vue";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import UServiceDateAvailability from "../../../../../ui/date/service-availability/UServiceDateAvailability.vue";
import { serviceDateKey } from "../../../../../ui/date/service-availability/service-calendar";
import { getServiceClock, getServiceTimezone } from "../../../../../storefront/product/service/service-appointment";

export default {
  name: "BProductInventoryManagementService",
  components: {
    UNumberInput,
    UServiceDateAvailability,
  },
  props: {
    shop: {
      required: true,
      type: Object,
    },
    product: {
      required: true,
      type: Object,
    },
    forStudio: {
      default: false,
      type: Boolean,
    },
  },
  data() {
    return {
      busy: false,
      busy_output: false,
      disposed: false,
      quantity: this.product.quantity,
    };
  },

  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return this.$route.matched.some((record) => record.meta.vendor);
    },

    scope() {
      const vendor = this.IS_VENDOR_PANEL ? this.$route.params.vendor_id : '';
      return `${this.shop.id}:${this.product.id}:${vendor ?? ''}`;
    },

    canWrite() {
      return !!this.shop.id && !!this.product.id && !this.product.parent_id && !this.product.deleted_at &&
        (!this.product.shop_id || String(this.product.shop_id) === String(this.shop.id)) &&
        (!this.IS_VENDOR_PANEL || !!this.$route.params.vendor_id);
    },

    canSaveQuantity() {
      return this.canWrite && !this.busy && Number.isFinite(this.quantity) && this.quantity >= 0;
    },

    type() {
      return ServiceTypes[this.product.outputs?.type];
    },
    has_booking() {
      return this.type?.form?.includes("booking");
    },
    blockedDates() {
      const disabled = this.product.outputs?.disabled;
      return Array.isArray(disabled) ? [...new Set(disabled.map(serviceDateKey).filter(Boolean))].sort() : [];
    },
    minimumDate() {
      return getServiceClock(getServiceTimezone(this.product.outputs) || 'UTC', new Date()).date;
    },
  },

  watch: {
    scope() { this.quantity = this.product.quantity; },
    'product.quantity'(quantity, previous) {
      if (this.quantity === previous) this.quantity = quantity;
    },
  },
  beforeUnmount() { this.disposed = true; },
  methods: {
    canApply(product, scope) {
      return !this.disposed && this.canWrite && this.product === product && this.scope === scope;
    },

    //――――――――――――――――――――――― Simple Quantity ―――――――――――――――――――――――

    async setDefaultQuantity() {
      if (!this.canSaveQuantity) return;
      const { product, scope, quantity } = this;
      const url = this.IS_VENDOR_PANEL
        ? window.VAPI.POST_MY_VENDOR_PRODUCT_QUANTITY(this.$route.params.vendor_id, product.id)
        : window.API.POST_PRODUCT_QUANTITY(this.shop.id, product.id);
      this.busy = true;
      try {
        const { data } = await axios.post(url, { quantity });
        if (!this.canApply(product, scope)) return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        this.quantity = product.quantity = data.quantity;
        NotificationService.showSuccessAlert(null, this.$t('product_admin.inventory.variants.notifications.save_product_inventory_success'));
      } catch (error) {
        if (this.canApply(product, scope)) NotificationService.showLaravelError(error);
      } finally {
        this.busy = false;
      }
    },

    async updateProductOutput(disabled) {
      if (!this.canWrite || !this.has_booking || this.busy_output || !Array.isArray(disabled) ||
        JSON.stringify(disabled) === JSON.stringify(this.blockedDates)) return;
      const { product, scope } = this;
      const expected_outputs = JSON.stringify(product.outputs);
      const outputs = { ...JSON.parse(expected_outputs), disabled };
      const url = this.IS_VENDOR_PANEL
        ? window.VAPI.POST_MY_VENDOR_PRODUCT_SET_OUTPUTS(this.$route.params.vendor_id, product.id)
        : window.API.POST_PRODUCT_SET_OUTPUTS(this.shop.id, product.id);
      this.busy_output = true;
      try {
        const { data } = await axios.post(url, { outputs, expected_outputs });
        if (!this.canApply(product, scope)) return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        if (JSON.stringify(product.outputs) === expected_outputs) product.outputs = data.outputs;
        NotificationService.showSuccessAlert(null, this.$t('service_design.refined.workspace.availability_saved'));
      } catch (error) {
        if (this.canApply(product, scope)) NotificationService.showLaravelError(error);
      } finally {
        this.busy_output = false;
      }
    },
  },
};
</script>

<style lang="scss" scoped></style>
