<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <!-- ⬬⬬⬬⬬ Modern · one row: provider, mode and status, what syncing means, and Re-sync ⬬⬬⬬⬬ -->
  <section v-if="modern" class="sd-modern-widget b-product-connect-refined text-start">
    <component
      :is="IS_VENDOR_PANEL ? 'span' : 'router-link'"
      :to="IS_VENDOR_PANEL ? undefined : { name: 'BPageShopChannelConnect' }"
      class="b-product-connect-refined__icon"
      :aria-label="IS_VENDOR_PANEL ? undefined : 'Connect OS'"
    >
      <img v-if="connect.icon" :src="getShopImagePath(connect.icon, 128)" alt="" />
      <v-icon v-else size="20" aria-hidden="true">cable</v-icon>
      <v-tooltip v-if="connect.description" activator="parent" location="top" max-width="360" content-class="sd-modern-tooltip text-start">{{ connect.description }}</v-tooltip>
    </component>
    <div class="b-product-connect-refined__body">
      <span class="b-product-connect-refined__eyebrow">Connect OS</span>
      <div class="b-product-connect-refined__name">
        <b>{{ connect.name }}</b>
        <span v-if="mode_obj" class="sd-modern-tag" tabindex="0">{{ $t(mode_obj.title) }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t(mode_obj.desc) }}</v-tooltip></span>
        <span v-if="typeof connect.enable === 'boolean'" class="sd-modern-status sd-modern-status--plain">
          <i class="sd-modern-status__dot" :class="connect.enable ? 'sd-modern-status__dot--success' : 'sd-modern-status__dot--error'" aria-hidden="true"></i>{{ $t(connect.enable ? 'b_product_dashboard.identity.status_enabled' : 'b_product_dashboard.identity.status_disabled') }}
        </span>
      </div>
      <p>{{ $t(connect.read_products ? 'b_product_dashboard.identity.connect_note' : 'b_product_dashboard.identity.connect_note_static', { name: connect.name }) }}</p>
    </div>
    <v-btn v-if="connect.read_products" :loading="busy_sync" variant="outlined" class="sd-modern-button sd-modern-button--small" prepend-icon="sync" @click="resync">{{ $t('b_product_dashboard.identity.resync') }}</v-btn>
  </section>

  <s-widget-box v-else :title="`Connect <span class='text-gradient bg-sunny-morning'>OS</span>`" icon="hub">
    <div class="d-flex align-center py-1">
      <router-link :to="IS_VENDOR_PANEL ? undefined : { name: 'BPageShopChannelConnect' }" title="Go to the channels.">
        <u-avatar-folder v-if="connect.icon" class="me-2" :src="getShopImagePath(connect.icon, 128)" side-icon="hub" is-green :size="64" elevated />
      </router-link>
      <div class="flex-grow-1">
        <v-row align="center" justify="start" no-gutters>
          <b class="body-title me-1">{{ connect.name }}</b>
          <v-chip v-if="mode_obj" class="ms-1 pa-1" :color="mode_obj.title.toColor()" label size="x-small" :title="$t(mode_obj.desc)">{{ $t(mode_obj.title) }}</v-chip>
          <v-chip v-if="connect.enable === true" class="ms-1 pa-1" color="green" label size="x-small">{{ $t("global.commons.enable") }}</v-chip>
          <v-chip v-if="connect.enable === false" class="ms-1 pa-1" color="red" label size="x-small">{{ $t("global.commons.disable") }}</v-chip>
          <v-btn v-if="connect.read_products" size="x-small" class="ms-1 tnt" prepend-icon="sync" :loading="busy_sync" variant="elevated" color="#fff" @click="resync">Re-sync Product</v-btn>
        </v-row>
        <div class="small">{{ connect.description }}</div>
      </div>
    </div>
  </s-widget-box>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import { Connect } from "@selldone/core-js/models";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default defineComponent({
  name: "BProductConnectAbstractView",
  mixins: [],
  components: { UAvatarFolder, SWidgetBox },
  inject: ["$shop"],
  props: {
    modern: Boolean,
    product: {
      required: true,
      type: Object,
    },
  },
  data() {
    return {
      busy_sync: false,
    };
  },

  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    connect() {
      return this.product.connect;
    },

    mode_obj() {
      return this.connect && Connect.Modes[this.connect.mode];
    },
  },
  methods: {
    resync() {
      this.busy_sync = true;

      axios
        .post(
          window.API.POST_SHOP_CONNECT_SYNC_PRODUCT(
            this.product.shop_id,
            this.product.id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }
          Object.assign(this.product, data.product);
          NotificationService.showSuccessAlert(
            null,
            "Product has been re-synced and updated.",
          );
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_sync = false;
        });
    },
  },
});
</script>

<style lang="scss" scoped>
.b-product-connect-refined.sd-modern-widget {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 14px;
  padding: 18px 22px;
  border-radius: 15px;
  font-size: 13px;
  line-height: 20px;
  > .v-btn { flex: none; margin-inline-start: auto; }
}
.b-product-connect-refined__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  overflow: hidden;
  border-radius: 12px;
  background: var(--sd-modern-inset);
  color: var(--sd-modern-muted);
  img { width: 100%; height: 100%; object-fit: contain; }
}
.b-product-connect-refined__body {
  display: flex;
  flex: 1 1 320px;
  flex-direction: column;
  min-width: 0;
  p { margin: 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
}
.b-product-connect-refined__eyebrow { color: var(--sd-modern-muted); font-size: 11px; font-weight: 500; line-height: 16px; letter-spacing: 0.4px; text-transform: uppercase; }
.b-product-connect-refined__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  b { font-size: 14px; font-weight: 600; line-height: 21px; overflow-wrap: anywhere; }
  .sd-modern-status { font-size: 12px; line-height: 18px; }
}
@media (max-width: 560px) { .b-product-connect-refined.sd-modern-widget { padding: 16px 12px; border-radius: 12px; } }
</style>
