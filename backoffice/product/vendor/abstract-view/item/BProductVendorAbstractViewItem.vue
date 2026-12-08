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
  <!-- ⬬⬬⬬⬬ Modern row · summary button with a disclosure for contact and payout details ⬬⬬⬬⬬ -->
  <div v-if="modern" class="b-product-vendor-row" :class="{ 'is-open': open }">
    <button type="button" class="b-product-vendor-row__summary" :aria-expanded="open" :aria-controls="detailsId" @click="open = !open">
      <v-avatar size="36" class="b-product-vendor-row__avatar" :class="{ 'is-disabled': vendor.enable === false }">
        <img v-if="vendor.icon" :src="getShopImagePath(vendor.icon, 128)" alt="" />
        <span v-else aria-hidden="true">{{ initial }}</span>
      </v-avatar>
      <span class="b-product-vendor-row__identity">
        <span class="b-product-vendor-row__name">
          <b>{{ vendor.name }}</b>
          <span v-if="isOwner" class="sd-modern-tag b-product-vendor-row__owner">{{ $t('global.commons.owner') }}</span>
          <span v-if="vendor.country" class="b-product-vendor-row__place">
            <flag :iso="vendor.country" :squared="false" />{{ getCountryName(vendor.country) }}<template v-if="vendor.state"> · {{ vendor.state }}</template>
          </span>
        </span>
        <span v-if="vendor.description" class="b-product-vendor-row__sub">{{ vendor.description }}</span>
      </span>
      <span v-if="statusInfo" class="sd-modern-status sd-modern-status--plain b-product-vendor-row__status">
        <i class="sd-modern-status__dot" :class="statusInfo.dot" aria-hidden="true"></i>{{ $t(statusInfo.label) }}
      </span>
      <v-icon class="b-product-vendor-row__chevron" size="18" aria-hidden="true">expand_more</v-icon>
    </button>
    <v-expand-transition>
      <div v-show="open" :id="detailsId" class="b-product-vendor-row__details">
        <p v-if="vendor.description">{{ vendor.description }}</p>
        <dl v-if="facts.length" class="b-product-vendor-row__facts">
          <div v-for="fact in facts" :key="fact.key">
            <dt>{{ fact.label }}</dt>
            <dd><bdi>{{ fact.value }}</bdi></dd>
          </div>
        </dl>
        <v-btn
          v-if="!IS_VENDOR_PANEL"
          :to="{ name: 'BPageMarketplaceVendors', query: { search: vendor.name } }"
          target="_blank"
          rel="noopener noreferrer"
          variant="text"
          color="primary"
          class="sd-modern-button sd-modern-button--small"
          append-icon="north_east"
        >{{ $t('b_product_dashboard.identity.vendor_open') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.vendor_open.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.vendor_open.body') }}</p></v-tooltip></v-btn>
      </div>
    </v-expand-transition>
  </div>
  <v-expansion-panels
    v-else
    v-model="expanded"
    class="b--product-vendor-abstract-view"
  >
    <v-expansion-panel
      :bg-color="expanded === 0 ? '#fff' : 'transparent'"
      elevation="0"
      rounded="xl"
    >
      <v-expansion-panel-title>
        <div class="d-flex align-center py-1">
          <v-avatar
            :class="{ disabled: vendor.enable === false }"
            class="me-2 avatar-gradient -thin -vendor"
            size="36"
          >
            <img v-if="vendor.icon" :src="getShopImagePath(vendor.icon, 128)" />
            <v-icon v-else color="#fff">storefront</v-icon>
          </v-avatar>
          <div class="flex-grow-1">
            <v-row align="center" justify="start" no-gutters>
              <b class="body-title">{{ vendor.name }}</b>
              <span v-if="vendor.country" class="mx-1">
                ●
                <flag :iso="vendor.country" :squared="false" class="mx-1" />
                {{ getCountryName(vendor.country) }}

                <span v-if="vendor.state" class="ms-1">
                  / {{ vendor.state }}</span
                >
              </span>
              <v-chip
                v-if="vendor.status === 'PENDING'"
                class="mx-2 pa-1"
                color="#F57C00"
                label
                size="x-small"
                title="Pending request to accept by user."
              >
                Pending
              </v-chip>
              <v-chip
                v-if="vendor.status === 'REJECTED'"
                class="mx-2 pa-1"
                color="red"
                label
                size="x-small"
                title="Rejected request by user."
              >
                Rejected
              </v-chip>
              <v-chip
                v-if="vendor.status === 'ACCEPTED'"
                class="mx-2 pa-1"
                color="green"
                label
                size="x-small"
                title="Accepted request by user."
              >
                Accepted
              </v-chip>

              <v-chip
                v-if="isOwner"
                class="mx-2 pa-1"
                color="#673AB7"
                label
                size="x-small"
              >
                Owner
              </v-chip>
            </v-row>

            <div class="lhn mt-1 small">
              {{ vendor.description?.limitWords(10) }}
            </div>
          </div>
        </div>
      </v-expansion-panel-title>
      <v-expansion-panel-text>
        <p v-if="vendor.description?.wordsCount() > 10" class="my-2">
          {{ vendor.description }}
        </p>

        <v-row>
          <v-col cols="12" sm="6">
            <div v-if="vendor.address" class="py-1">
              <v-icon class="me-1" size="small">place</v-icon>
              {{ vendor.address }}
            </div>

            <div v-if="vendor.email" class="py-1">
              <v-icon class="me-1" size="small">email</v-icon>
              {{ vendor.email }}
            </div>

            <div v-if="vendor.tel" class="py-1">
              <v-icon class="me-1" size="small">phone</v-icon>
              {{ vendor.tel }}
            </div>

            <div v-if="vendor.payment_at" class="py-1">
              <v-icon class="me-1" size="small">paid</v-icon>
              <b class="me-1">{{ getFromNowString(vendor.payment_at) }}</b>
              <Small>{{ getLocalTimeString(vendor.payment_at) }}</Small>
            </div>
          </v-col>
          <v-col cols="12" sm="6">
            <v-btn
              v-if="!IS_VENDOR_PANEL"
              :to="{
                name: 'BPageMarketplaceVendors',
                query: { search: vendor.name },
              }"
              class="nbt mt-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              <v-avatar
                :class="{ disabled: vendor.enable === false }"
                class="me-2 avatar-gradient -thin -vendor"
                size="24"
              >
                <img
                  v-if="vendor.icon"
                  :src="getShopImagePath(vendor.icon, 128)"
                />
                <v-icon v-else color="#fff">storefront</v-icon>
              </v-avatar>

              Go to vendor management
              <v-icon class="ms-1" size="small">north_east</v-icon>
            </v-btn>
          </v-col>
        </v-row>
      </v-expansion-panel-text>
    </v-expansion-panel>
  </v-expansion-panels>
</template>

<script lang="ts">
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

export default {
  name: "BProductVendorAbstractViewItem",
  mixins: [DateMixin],
  components: {},
  props: {
    shop: {
      required: true,
    },

    vendor: {
      required: true,
    },
    isOwner: Boolean,
    modern: Boolean,
  },
  data: () => ({
    expanded: null,
    open: false,
  }),
  computed: {
    detailsId() {
      return `product-vendor-${this.vendor.id}-details`;
    },
    initial() {
      return (this.vendor.name || "?").trim().charAt(0).toUpperCase();
    },
    // A disabled vendor cannot sell, whatever its review status says.
    statusInfo() {
      if (this.vendor.enable === false) return { dot: "", label: "b_product_dashboard.identity.status_disabled" };
      const dots = { PENDING: "sd-modern-status__dot--warning", REJECTED: "sd-modern-status__dot--error", ACCEPTED: "sd-modern-status__dot--success" };
      return dots[this.vendor.status] ? { dot: dots[this.vendor.status], label: `b_product_dashboard.identity.vendor_${this.vendor.status.toLowerCase()}` } : null;
    },
    facts() {
      const vendor = this.vendor;
      return [
        vendor.address && { key: "address", label: this.$t("global.commons.address"), value: vendor.address },
        vendor.email && { key: "email", label: this.$t("global.commons.email"), value: vendor.email },
        vendor.tel && { key: "tel", label: this.$t("global.commons.phone"), value: vendor.tel },
        vendor.payment_at && { key: "payout", label: this.$t("b_product_dashboard.identity.vendor_last_payout"), value: this.getLocalDateString(vendor.payment_at) },
      ].filter(Boolean);
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },
  },

  watch: {},

  created() {},

  methods: {},
};
</script>

<style lang="scss" scoped>
.b--product-vendor-abstract-view {
  .v-expansion-panel-title {
    padding-top: 8px;
    padding-bottom: 8px;

    ::v-deep(.v-expansion-panel-title__overlay) {
      background: transparent !important;
    }
  }
}
.b-product-vendor-row {
  border-block-start: 1px solid var(--sd-modern-border);
  font-size: 13px;
  line-height: 20px;

  &__summary {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 12px 0;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    border-radius: 10px;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  &__avatar {
    flex: none;
    color: rgb(var(--v-theme-primary));
    background: color-mix(in srgb, rgb(var(--v-theme-primary)) 12%, transparent);
    font-size: 14px;
    font-weight: 600;
    img { width: 100%; height: 100%; object-fit: cover; }
    &.is-disabled { filter: grayscale(1); opacity: 0.6; }
  }
  &__identity { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
  &__name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    b { font-size: 13.5px; font-weight: 600; overflow-wrap: anywhere; }
  }
  &__owner { color: rgb(var(--v-theme-primary)); background: color-mix(in srgb, rgb(var(--v-theme-primary)) 10%, transparent); font-size: 11px; line-height: 16px; }
  &__place { display: inline-flex; align-items: center; gap: 5px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__sub {
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__status { flex: none; font-size: 12px; line-height: 18px; }
  &__chevron { flex: none; color: var(--sd-modern-muted); transition: transform 0.2s ease; }
  &.is-open &__chevron { transform: rotate(180deg); }
  &.is-open &__sub { display: none; }
  &__details {
    display: grid;
    gap: 12px;
    padding: 0 0 14px 48px;
    p { margin: 0; color: var(--sd-modern-muted); overflow-wrap: anywhere; }
    .v-btn { justify-self: start; }
  }
  &__facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    margin: 0;
    dt { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
    dd { margin: 0; overflow-wrap: anywhere; }
  }
}
.v-locale--is-rtl .b-product-vendor-row__details { padding: 0 48px 14px 0; }
@media (max-width: 560px) {
  .b-product-vendor-row__summary { flex-wrap: wrap; }
  .b-product-vendor-row__identity { flex-basis: calc(100% - 48px); }
  .b-product-vendor-row__status { margin-inline-start: 48px; }
  .b-product-vendor-row__chevron { margin-inline-start: auto; }
  .b-product-vendor-row__details, .v-locale--is-rtl .b-product-vendor-row__details { padding-inline: 0; }
}
</style>
