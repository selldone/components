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
  <div>
    <!-- ███████████████████ Physical ███████████████████ -->

    <v-tabs
      v-if="showAddOns"
      :model-value="activeSection"
      :aria-label="$t('b_product_inventory.title')"
      class="b-product-inventory-tabs mb-4"
      color="primary"
      height="44"
      @update:model-value="selectSection"
    >
      <v-tab
        :id="`inventory-variants-tab-${$.uid}`"
        :aria-controls="`inventory-variants-${$.uid}`"
        :disabled="workspaceBusy || saveBlocked"
        value="variants"
      >
        {{ $t('b_product_inventory.stock_tab') }}
      </v-tab>
      <v-tab
        :id="`inventory-add-ons-tab-${$.uid}`"
        :aria-controls="`inventory-add-ons-${$.uid}`"
        :disabled="workspaceBusy || saveBlocked"
        value="addons"
      >
        {{ $t('b_product_inventory.add_ons.tabs.addon') }}
      </v-tab>
    </v-tabs>

    <div
      v-if="isPhysical"
      v-show="!showAddOns || activeSection === 'variants'"
      :id="showAddOns ? `inventory-variants-${$.uid}` : undefined"
      :role="showAddOns ? 'tabpanel' : undefined"
      :aria-labelledby="showAddOns ? `inventory-variants-tab-${$.uid}` : undefined"
    >
      <b-product-inventory-management-physical
        :key="product.id"
        :mode-cards="showAddOns && modern"
        :stock-history="stockHistory"
        :ref="(editor) => (physicalEditor = editor)"
        :for-studio="forStudio"
        :product="product"
        :shop="shop"
        :vendor="vendor"
        :withTrashed="withTrashed"
        :modern="modern"
        :product-workspace="productWorkspace"
        @update:withTrashed="(val) => $emit('update:withTrashed', val)"
        @stock-saved="$emit('stock-saved')"
      ></b-product-inventory-management-physical>
    </div>

    <div
      v-if="showAddOns"
      v-show="activeSection === 'addons'"
      :id="`inventory-add-ons-${$.uid}`"
      :aria-labelledby="`inventory-add-ons-tab-${$.uid}`"
      role="tabpanel"
    >
      <b-product-add-ons
        v-if="addOnsOpened"
        :key="product.id"
        :ref="(editor) => (addOnsEditor = editor)"
        :shop="shop"
        :product="product"
        :modern="modern"
      />
    </div>

    <!--  ███████████████████ Virtual ███████████████████ -->
    <b-product-inventory-management-virtual
      v-if="isVirtual"
      :modern="modern && !forStudio && !productWorkspace"
      :page-header="pageHeader"
      :product="product"
      :shop="shop"
      :vendor="vendor"
      :withTrashed="withTrashed"
      show-add-item
      show-filters
      @update:withTrashed="(val) => $emit('update:withTrashed', val)"
    ></b-product-inventory-management-virtual>

    <!--  ███████████████████ File ███████████████████ -->

    <b-product-inventory-management-file
      v-if="isFile"
      :modern="modern && !forStudio"
      :page-header="pageHeader"
      :for-studio="forStudio"
      :product="product"
      :shop="shop"
      :vendor="vendor"
    ></b-product-inventory-management-file>

    <!--  ███████████████████ Service ███████████████████ -->

    <b-product-service-workspace
      v-if="isService && modern && !forStudio && !productWorkspace"
      :key="`${shop.id}:${product.id}`"
      :shop="shop"
      :product="product"
      :read-only="serviceReadOnly || !!product.parent_id || !!product.deleted_at"
    />
    <b-product-inventory-management-service
      v-else-if="isService"
      :for-studio="forStudio"
      :product="product"
      :shop="shop"
      :vendor="vendor"
    ></b-product-inventory-management-service>

    <!--  ███████████████████ Subscription ███████████████████ -->

    <b-product-inventory-management-subscription
      v-if="isSubscription"
      :for-studio="forStudio"
      :modern="modern"
      :page-header="pageHeader"
      :product="product"
      :shop="shop"
      :vendor="vendor"
      :withTrashed="withTrashed"
      @update:withTrashed="(val) => $emit('update:withTrashed', val)"
    ></b-product-inventory-management-subscription>
  </div>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BProductInventoryManagementVirtual from "../../../product/inventory/management/virtual/BProductInventoryManagementVirtual.vue";
import BProductInventoryManagementPhysical from "../../../product/inventory/management/physical/BProductInventoryManagementPhysical.vue";
import BProductInventoryManagementFile from "../../../product/inventory/management/file/BProductInventoryManagementFile.vue";
import BProductInventoryManagementService from "../../../product/inventory/management/service/BProductInventoryManagementService.vue";
import BProductServiceWorkspace from "@selldone/components-vue/backoffice/product/inventory/management/service/BProductServiceWorkspace.vue";
import BProductInventoryManagementSubscription from "../../../product/inventory/management/subscription/BProductInventoryManagementSubscription.vue";
import BProductAddOns from "@selldone/components-vue/backoffice/product/inventory/management/physical/BProductAddOns.vue";

export default {
  name: "BProductInventoryManagement",
  emits: ["update:withTrashed", "update:section", "stock-saved"],
  components: {
    BProductAddOns,
    BProductInventoryManagementSubscription,
    BProductInventoryManagementService,
    BProductServiceWorkspace,
    BProductInventoryManagementFile,
    BProductInventoryManagementPhysical,
    BProductInventoryManagementVirtual,
  },
  props: {
    addOnsEnabled: Boolean,
    section: String,
    serviceReadOnly: Boolean,
    pageHeader: Object,
    stockHistory: Object,
    productWorkspace: { type: Boolean, default: false },
    modern: {
      type: Boolean,
      default: false,
    },
    shop: {
      required: true,
      type: Object,
    },
    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },
    product: {
      required: true,
      type: Object,
    },
    forStudio: {
      default: false,
      type: Boolean,
    },

    withTrashed: {
      default: false,
      type: Boolean,
    },
  },
  data() {
    return { physicalEditor: null, addOnsEditor: null, localSection: "variants", addOnsOpened: false };
  },

  computed: {
    activeSection() {
      return this.section ?? this.localSection;
    },
    workspaceBusy() {
      return !!(this.physicalEditor?.workspaceBusy || this.addOnsEditor?.workspaceBusy);
    },
    saveBlocked() {
      return !!this.physicalEditor?.saveBlocked;
    },
    isPhysical() {
      return this.product && this.product.type === ProductType.PHYSICAL.code;
    },
    showAddOns() {
      return this.addOnsEnabled && !this.forStudio && this.isPhysical && !!this.product.id && !!this.shop?.id;
    },
    isVirtual() {
      return this.product && this.product.type === ProductType.VIRTUAL.code;
    },
    isFile() {
      return this.product && this.product.type === ProductType.FILE.code;
    },

    isService() {
      return this.product && this.product.type === ProductType.SERVICE.code;
    },

    isSubscription() {
      return (
        this.product && this.product.type === ProductType.SUBSCRIPTION.code
      );
    },
  },

  watch: {
    activeSection: {
      immediate: true,
      handler(section) {
        if (section === "addons") this.addOnsOpened = true;
      },
    },
    "product.id"() {
      this.localSection = "variants";
      this.addOnsOpened = this.activeSection === "addons";
    },
  },
  methods: {
    selectSection(section) {
      if (this.workspaceBusy || this.saveBlocked) return;
      if (this.section == null) this.localSection = section;
      this.$emit("update:section", section);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-inventory-tabs {
  border-block-end: 1px solid var(--sd-modern-border);
}
</style>
