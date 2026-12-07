<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <!-- Return requests of the customer for this order: state, reason and attached evidence of each -->
  <s-order-card
    v-if="requests.length"
    :title="$t('order_page.returns.title')"
    class="s-order-returns"
    icon="undo"
  >
    <article
      v-for="item in requests"
      :key="item.id"
      :class="{
        's-order-returns__request--selected':
          Number($route.query.return_id) === item.return_request.id,
      }"
      class="s-order-returns__request"
    >
      <header>
        <v-avatar rounded="lg" size="44">
          <v-img :src="getProductImage(item.product_id)" alt="" cover />
        </v-avatar>
        <div>
          <strong>{{ item.product.title }}</strong>
          <variant-item-view-micro
            v-if="item.variant"
            :product-variant="item.variant"
          />
          <span class="s-order-muted">RR-{{ item.return_request.id }}</span>
        </div>
        <span
          :style="{ '--order-status': state(item).color }"
          class="s-order-status"
        >
          {{ state(item).name ? $t(state(item).name) : "" }}
        </span>
      </header>

      <dl class="s-order-rows s-order-inset">
        <dt>{{ $t("global.basket_return_request_view.return_date") }}</dt>
        <dd>{{ getLocalTimeStringSmall(item.return_request.created_at) }}</dd>
        <dt>{{ $t("global.basket_return_request_view.items_count") }}</dt>
        <dd>{{ item.return_request.count }}</dd>
        <template v-if="reason(item)">
          <dt>{{ $t("global.basket_return_request_view.reason") }}</dt>
          <dd>{{ $t(reason(item)) }}</dd>
        </template>
        <template v-if="item.return_request.note">
          <dt>{{ $t("global.basket_return_request_view.description") }}</dt>
          <dd>{{ item.return_request.note }}</dd>
        </template>
      </dl>

      <p v-if="files(item).length" class="s-order-returns__files">
        <v-btn
          v-for="file in files(item)"
          :key="file.kind"
          :href="file.url"
          :prepend-icon="file.icon"
          class="s-order-btn"
          color="primary"
          rel="noopener noreferrer"
          target="_blank"
          variant="text"
        >
          {{ $t(`global.basket_return_request_view.download_${file.kind}`) }}
        </v-btn>
      </p>
    </article>
  </s-order-card>
</template>

<script lang="ts">
import { BasketItemReturn } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import VariantItemViewMicro from "../../product/variant/VariantItemViewMicro.vue";
import SOrderCard from "../card/SOrderCard.vue";

const FILES = [
  { kind: "image", field: "image", icon: "image" },
  { kind: "film", field: "video", icon: "movie" },
  { kind: "voice", field: "voice", icon: "mic" },
];

export default {
  name: "SOrderReturnRequests",
  mixins: [DateMixin],
  components: { SOrderCard, VariantItemViewMicro },
  props: {
    basket: { required: true, type: Object },
  },
  computed: {
    requests() {
      return (this.basket.items || []).filter((item) => item.return_request);
    },
  },
  methods: {
    state(item) {
      return BasketItemReturn.States[item.return_request.state] || {};
    },
    reason(item) {
      return BasketItemReturn.Reason.physical.find(
        (reason) => reason.value === item.return_request.reason,
      )?.title;
    },
    /** Photo, video and voice the customer attached to the request. */
    files(item) {
      return FILES.filter((file) => item.return_request[file.field]).map(
        (file) => ({
          ...file,
          url: window.CDN.GET_SHOP_TEMP_FILE_PATH(
            item.return_request[file.field],
          ),
        }),
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.s-order-returns {
  &__request {
    display: grid;
    gap: 12px;

    & + & {
      margin-block-start: 16px;
      padding-block-start: 16px;
      border-block-start: 1px solid var(--order-line);
    }
    // The request a notification link points at.
    &--selected {
      padding-inline-start: 12px;
      border-inline-start: 3px solid rgb(var(--v-theme-primary));
    }
    > header {
      display: flex;
      align-items: center;
      gap: 12px;

      > div {
        display: grid;
        flex: 1 1 0;
        min-width: 0;
      }
    }
  }
  &__files {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-inline-start: -10px;
  }
}
</style>
