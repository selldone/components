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
  <div class="b-return-requests-list s-table-loading" :class="{ 'b-return-requests-list--modern text-start': modern }" :aria-busy="busy_fetch">
    <b-list-loading-state v-if="busy_fetch && return_requests?.length" kind="order" compact class="sd-modern-list-refresh" />
    <v-data-table-server
      :aria-busy="busy_fetch"
      :loading="busy_fetch"
      v-model:options="options"
      v-model:page="page"
      v-model:sort-by="sortBy"
      :header-props="{ sortByText: $t('global.commons.sort_by') }"
      :headers="headers"
      :items="return_requests"
      :items-length="totalItems"
      :items-per-page="itemsPerPage"
      :loading-text="$t('global.commons.waiting_load_data')"
      :mobile="mobileTable"
      :hide-default-header="modern && mobileTable"
      :row-props="{ class: modern ? 'sd-modern-clickable-item' : 'row-hover' }"
      class="bg-transparent"
      :class="modern ? 'sd-modern-data-table sd-modern-data-table--compact' : 'min-height-60vh'"
      density="compact"
      hide-default-footer
      item-key="id"
      @click:row="(_, r) => $emit('select', r.item)"
    >
      <template v-if="!return_requests?.length" #loading>
        <b-list-loading-state kind="order" />
      </template>

      <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ Empty View ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->
      <template v-slot:no-data>
        <b-list-empty-state v-if="modern && emptyStateLoaded && !busy_fetch" kind="order"
          :title="totalItems > 0 ? $t('dashboard_empty_state.empty_page.title') : $t('shop_logistic_returns.no_requests')"
          :description="(totalItems) > 0 ? $t('dashboard_empty_state.empty_page.description') : ($t('dashboard_empty_state.context.returns.description'))" />
        <div v-else-if="!modern && !busy_fetch" class="py-5 usn text-center fadeIn">
          <img
            v-if="!modern"
            :src="require('../../../assets/guides/returned-orders-empty.png')"
            class="m-3 op-0-3"
            style="max-height: 400px; object-fit: contain"
            width="85%"
          />
          <h2 class="text-h4 font-weight-thin">List of returned orders...</h2>
        </div>
        <div v-else class="text-center px-3 py-5 text-muted" role="status">
          {{ $t("global.commons.unavailable") }}
        </div>
      </template>
      <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

      <template v-slot:item.product_id="{ item }">
        <u-avatar-folder
          :src="getProductImage(item.basket_item?.product_id)"
          class="ma-2"
          is-gray
          :side-image="getProductTypeImage(item.basket_item?.product?.type)"
          elevated
        />
      </template>

      <template v-slot:item.basket_id="{ item }">
        <router-link
          v-if="modern && ProductType[item.basket_item?.basket?.type]?.order_page"
          :to="getBasketOrderProcessTo(item.basket_item.basket)"
          :aria-label="$t('global.commons.order') + ' ' + getBasketOrderCode(item.basket_item.basket)"
          class="b-return-requests-list__order"
          @click.stop
        >
          <img :src="getBasketOrderImage(item.basket_item.basket)" alt="" class="no-inv" width="14" height="14" />
          <bdi>{{ getBasketOrderCode(item.basket_item.basket) }}</bdi>
        </router-link>
        <b-order-button v-else :order="item.basket_item?.basket" />
      </template>

      <template v-slot:item.product_name="{ item }">
        <div :class="modern ? 'b-return-requests-list__product' : 'min-width-200'">
          <u-avatar-folder
            v-if="modern"
            :src="getProductImage(item.basket_item?.product_id)"
            :side-image="getProductTypeImage(item.basket_item?.product?.type)"
            :size="38"
            class="b-return-requests-list__thumbnail"
            is-gray
          />
          <div class="b-return-requests-list__product-copy">
            <p class="m-0" :class="modern ? 'b-return-requests-list__product-title' : 'font-weight-bold'">
              {{ item.basket_item?.product?.title }}
              <i
                v-if="item.basket_item?.product?.original"
                class="fas fa-certificate text-primary"
                :aria-label="$t('global.commons.original')"
                role="img"
              />
            </p>
            <small
              v-if="item.basket_item?.product?.title_en"
              :tabindex="modern ? 0 : undefined"
              class="b-return-requests-list__description"
            >
              {{ item.basket_item.product.title_en }}
              <v-tooltip
                v-if="modern"
                :text="item.basket_item.product.title_en"
                activator="parent"
                content-class="sd-modern-tooltip"
                location="top"
                open-on-click
                open-on-focus
              />
            </small>
            <variant-item-view-micro
              v-if="item.basket_item?.variant"
              :product-variant="item.basket_item.variant"
            />
          </div>
        </div>
      </template>

      <template v-slot:item.delivery_at="{ item }">
        <div v-if="modern">
          <template v-if="item.basket_item?.basket?.delivery_at">
            <time :datetime="item.basket_item.basket.delivery_at">
              {{ getLocalTimeStringSmall(item.basket_item.basket.delivery_at) }}
            </time>
            <small class="b-return-requests-list__secondary">
              {{ getFromNowString(item.basket_item.basket.delivery_at) }}
            </small>
          </template>
          <span v-else>—</span>
        </div>
        <div v-else class="min-width-200">
          {{ getFromNowString(item.basket_item?.basket?.delivery_at) }}<br />
          <small>
            {{ getLocalTimeString(item.basket_item?.basket?.delivery_at) }}
          </small>
        </div>
      </template>

      <template v-slot:item.state="{ item }">
        <span v-if="modern" class="sd-modern-status sd-modern-status--plain">
          <span
            v-if="statusDots[item.state]"
            :class="statusDots[item.state]"
            aria-hidden="true"
            class="sd-modern-status__dot"
          />
          {{ getReturnRequestStateObject(item.state) ? $t(getReturnRequestStateObject(item.state).name) : item.state || "—" }}
        </span>
        <p v-else class="m-1">
          <v-icon
            :color="getReturnRequestStateObject(item.state)?.color"
            size="small"
          >
            {{ getReturnRequestStateObject(item.state)?.icon }}
          </v-icon>
          {{ $t(getReturnRequestStateObject(item.state)?.name) }}
        </p>
      </template>

      <template v-slot:item.reason="{ item }">
        <div :class="{ 'min-width-200': !modern }">
          <p class="m-0">
            {{ getReturnBasketItemReasonObject(item.reason) ? $t(getReturnBasketItemReasonObject(item.reason).title) : "—" }}
          </p>
          <small v-if="modern && item.count != null" class="b-return-requests-list__secondary">
            {{ $t("global.basket_return_request_view.review.quantity_value", { count: $n(Number(item.count)) }, Number(item.count)) }}
          </small>
          <small v-else-if="!modern"
            >{{ $t("global.return_request_list.count") }}:
            {{ numeralFormat(item.count, "0,0") }}
          </small>
        </div>
      </template>

      <template v-slot:item.return_warranty="{ item }">
        <div v-if="modern">
          <span v-if="item.basket_item?.product?.return_warranty != null">
            {{ $t("shop_logistic_returns.guarantee_days", { days: $n(Number(item.basket_item.product.return_warranty)) }, Number(item.basket_item.product.return_warranty)) }}
          </span>
          <span v-else>—</span>
          <small v-if="item.basket_item?.product?.warranty" class="b-return-requests-list__secondary">
            {{ item.basket_item.product.warranty }}
          </small>
        </div>
        <div v-else class="text-center min-width-150">
          <p class="m-0">
            <small>
              {{ $t("global.return_request_list.return_warranty") }}
              :
            </small>
            {{ item.basket_item?.product?.return_warranty }}
            {{ $t("global.return_request_list.return_warranty_unit") }}
          </p>

          <small>{{ item.basket_item?.product?.warranty }}</small>
        </div>
      </template>

      <template v-slot:item.review="{ item }">
        <v-tooltip location="top" content-class="sd-modern-tooltip" open-on-focus>
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :aria-label="$t('shop_logistic_returns.review_request', { id: $n(item.id) })"
              :class="mobileTable ? 'sd-modern-button sd-modern-button--inline' : 'sd-modern-icon-button'"
              :icon="!mobileTable"
              class="b-return-requests-list__review"
              variant="text"
              @click.stop="$emit('select', item)"
            >
              <span v-if="mobileTable">{{ $t("shop_logistic_returns.review") }}</span>
              <v-icon size="18" class="flip-rtl" aria-hidden="true">chevron_right</v-icon>
            </v-btn>
          </template>
          {{ $t("shop_logistic_returns.review_request", { id: $n(item.id) }) }}
        </v-tooltip>
      </template>

      <template v-slot:bottom>
        <div v-if="!modern || totalItems > 0" :class="{ 'sd-modern-table-footer': modern }">
          <span v-if="modern" class="sd-modern-page-summary" aria-live="polite">{{ pageSummary }}</span>
          <v-pagination v-model="page" :length="pageCount" :class="{ 'sd-modern-pagination': modern }" rounded />
        </div>
      </template>
    </v-data-table-server>
  </div>
</template>

<script lang="ts">
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BOrderButton from "../../order/button/BOrderButton.vue";
import { BasketItemReturn } from "@selldone/core-js";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import OrderMixin from "@selldone/components-vue/mixin/order/OrderMixin.ts";

export default {
  name: "SBackofficeReturnRequestsList",
  mixins: [DateMixin, ProductMixin,OrderMixin],
  components: {
    BListLoadingState,
    BListEmptyState, UAvatarFolder, BOrderButton, VariantItemViewMicro },
  props: {
    modern: { type: Boolean, default: false },
    url: {
      require: true,
      type: String,
    },
  },

  data: function () {
    return {
      ProductType,
      statusDots: {
        Pending: "sd-modern-status__dot--warning",
        Accepted: "sd-modern-status__dot--success",
        Rejected: "sd-modern-status__dot--error",
      },

      busy_fetch: false,
      emptyStateLoaded: false,
      emptyStateRequest: 0,

      return_requests: [],

      // Pagination:
      page: 1,
      loadedPage: 1,
      itemsPerPage: 10,
      totalItems: 0,
      options: {},
      sortBy: [{ key: null, order: "desc" }],
    };
  },
  computed: {
    mobileTable() {
      return this.modern ? this.$vuetify.display.width <= 860 : this.$vuetify.display.xs;
    },
    pageCount() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },
    pageSummary() {
      const count = this.return_requests.length;
      const offset = (this.loadedPage - 1) * this.itemsPerPage;
      return this.$t("shop_logistic_returns.showing", {
        start: this.$n(count ? offset + 1 : 0),
        end: this.$n(count ? offset + count : 0),
        total: this.$n(this.totalItems),
      });
    },
    headers() {
      const order = {
        title: this.$t(this.modern ? "global.commons.order" : "global.return_request_list.table.code"),
        align: this.modern ? "start" : "center",
        sortable: false,
        value: "basket_id",
        width: this.modern ? "13%" : undefined,
      };
      const product = {
        title: this.$t("global.return_request_list.table.product"),
        align: "start",
        sortable: false,
        value: "product_name",
        width: this.modern ? "27%" : undefined,
      };
      const details = [
        {
          title: this.$t(this.modern ? "global.commons.delivered" : "global.return_request_list.table.delivery_at"),
          align: "start",
          sortable: false,
          value: "delivery_at",
          width: this.modern ? "16%" : undefined,
        },
        {
          title: this.$t("global.return_request_list.table.state"),
          align: this.modern ? "start" : "center",
          value: "state",
          sortable: false,
          width: this.modern ? "11%" : undefined,
        },
        {
          title: this.$t(this.modern ? "shop_logistic_returns.reason_quantity" : "global.return_request_list.table.reason"),
          align: "start",
          value: "reason",
          sortable: false,
          width: this.modern ? "17%" : undefined,
        },
        {
          title: this.$t(this.modern ? "shop_logistic_returns.guarantee" : "global.return_request_list.table.return_warranty_period"),
          align: this.modern ? "start" : "center",
          value: "return_warranty",
          sortable: false,
        },
      ];
      return this.modern
        ? [product, order, ...details, { title: "", value: "review", align: "end", sortable: false, width: 60 }]
        : [{ title: "", value: "product_id", align: "center", sortable: false }, order, product, ...details];
    },
  },
  watch: {
    // Pagination:
    options: {
      handler() {
        const { sortBy, page } = this.options;
        this.fetchData(page, sortBy[0]?.key, sortBy[0]?.order === "desc");
      },
      deep: true,
    },
  },
  methods: {
    fetchData(page = 1, sortBy = null, sortDesc = true) {
      const emptyRequest = ++this.emptyStateRequest;
      this.busy_fetch = true;
      this.emptyStateLoaded = false;

      axios
        .get(this.url, {
          params: {
            offset: (page - 1) * this.itemsPerPage,
            limit: this.itemsPerPage,
            sortBy: sortBy,
            sortDesc: sortDesc,
          },
        })
        .then(({ data }) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }
          this.emptyStateLoaded = Array.isArray(data.return_requests);
          if (!this.emptyStateLoaded) return;
          this.return_requests = data.return_requests;
          this.totalItems = data.total;
          this.loadedPage = page;
        })
        .catch((error) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (emptyRequest !== this.emptyStateRequest) return;
          this.busy_fetch = false;
        });
    },

    getReturnRequestStateObject(state) {
      return BasketItemReturn.States[state];
    },

    getReturnBasketItemReasonObject(code) {
      return BasketItemReturn.Reason.physical.find(
        (item) => item.value === code,
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.b-return-requests-list--modern {
  min-width: 0;
  --sd-modern-table-compact-line-height: 1.5;

  :deep(.sd-modern-data-table .v-table__wrapper) {
    overflow: visible;

    > table {
      table-layout: fixed;
    }

    > table > thead > tr:not(.v-data-table-progress) > th,
    > table > tbody > tr.sd-modern-clickable-item > td {
      padding-inline: 7px !important;
      overflow-wrap: anywhere;

      &:first-child {
        padding-inline-start: 12px !important;
      }

      &:last-child {
        padding-inline-end: 12px !important;
      }
    }

    > table > tbody > tr.sd-modern-clickable-item > td {
      padding-block: 12px !important;
    }
  }

  .b-return-requests-list__product {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .b-return-requests-list__thumbnail {
    flex: none;
  }

  .b-return-requests-list__product-copy {
    min-width: 0;

    > :deep(.product-variant-card-micro) {
      flex-wrap: wrap;
      padding: 0;
    }
  }

  .b-return-requests-list__product-title {
    font-size: 13px;
    font-weight: 600;
  }

  .b-return-requests-list__secondary,
  .b-return-requests-list__description {
    display: block;
    margin-block-start: 2px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 1.4;
  }

  .b-return-requests-list__description {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .b-return-requests-list__order {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 30px;
    color: rgb(var(--v-theme-primary));
    font-weight: 500;
    text-decoration: none;

    img {
      flex: none;
      object-fit: contain;
    }

    &:hover,
    &:focus-visible {
      text-decoration: underline;
    }
  }

  .sd-modern-table-footer {
    gap: 8px 16px;
    padding: 9px 12px 11px;
  }

  @media (max-width: 860px) {
    :deep(.v-table__wrapper > table),
    :deep(.v-table__wrapper > table > tbody) {
      display: block;
      width: 100%;
    }

    :deep(.sd-modern-data-table .v-table__wrapper > table > tbody > tr.v-data-table__tr--mobile.sd-modern-clickable-item) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 16px;
      padding: 12px;
      border-block-end: 1px solid var(--sd-modern-border);

      > td {
        display: block;
        width: auto !important;
        min-width: 0;
        min-height: 0;
        height: auto;
        padding: 0 !important;
        border: 0 !important;
        text-align: start !important;
      }

      .v-data-table__td-value {
        text-align: start;
      }

      > td:first-child {
        grid-column: 1 / -1;
      }

      > td:last-child {
        align-self: end;
        justify-self: end;
      }

      > td:is(:first-child, :last-child) .v-data-table__td-title {
        display: none;
      }
    }

    .b-return-requests-list__review > :deep(.v-btn__content) {
      gap: 4px;
    }
  }

  @media (max-width: 599px), (pointer: coarse) {
    .b-return-requests-list__order,
    .b-return-requests-list__review {
      min-height: 44px;
    }
  }
}
</style>
