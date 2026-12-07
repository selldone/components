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
  <v-list-item
    :prepend-avatar="
      !modern && $product.icon ? getShopImagePath($product.icon, 64) : undefined
    "
    :prepend-icon="modern ? 'inventory_2' : $product.icon ? undefined : 'add_photo_alternate'"
    :title="modern ? $t('b_product_dashboard.overview.availability') : `${$t('product_flow.health.title')} ● ${$product.title}`"
  >
    <template v-slot:subtitle>
      <div v-if="$product.quantity > 0 && !isFile">
        <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--success" aria-hidden="true" />
        <v-icon v-else class="me-1" color="green">check_circle</v-icon>

        {{ $t("product_flow.health.available_in_stock_msg") }}
      </div>
      <div v-else-if="!isFile">
        <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true" />
        <v-icon v-else class="me-1" color="red">cancel</v-icon>

        {{ $t("product_flow.health.out_of_stock_msg") }}
      </div>
      <div v-else-if="isFile">
        <template v-if="files_count">
          <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--success" aria-hidden="true" />
          <v-icon v-else class="me-1" color="green">check_circle</v-icon>
          {{
            $t("product_flow.health.file_count_msg", {
              files_count: files_count,
              files_size: files_size_bytes == null ? "—" : numeralFormat(files_size_bytes, "0.[0] ib"),
            })
          }}
        </template>
        <template v-else>
          <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true" />
          <v-icon v-else class="me-1" color="red">cancel</v-icon>

          {{ $t("product_flow.health.no_file_uploaded_msg") }}
        </template>
      </div>

      <div v-if="!$product.icon">
        <!-- A missing image is a warning in Ready to sell: listings still sell, but look weaker. -->
        <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--warning" aria-hidden="true" />
        <v-icon v-else class="me-1" color="red">cancel</v-icon>
        {{ $t("product_flow.health.no_image_uploaded_msg") }}
      </div>
    </template>
  </v-list-item>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";

export default {
  name: "BProductFlowRowHealth",
  components: {},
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

    isFile() {
      return this.$product.type === ProductType.FILE.code;
    },

    files_count() {
      return this.$product?.files?.length;
    },
    files_size_bytes() {
      const files = this.$product?.files;
      return files?.every((file) => file.size != null) ? files.sumByKey("size") : null;
    },
  },

  methods: {},
};
</script>

<style lang="scss" scoped></style>
