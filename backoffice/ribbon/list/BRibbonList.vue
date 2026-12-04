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
  <div :class="{ 'sd-modern-content b-ribbon-list': modern }" v-bind="$attrs">
    <header v-if="modern" class="sd-modern-header b-ribbon-list__header">
      <div class="sd-modern-title">
        <span class="b-ribbon-list__icon"
          ><img :src="subscriptionIcon" alt="" width="25" height="25"
        /></span>
        <div>
          <h1>{{ $t("admin_shop.ribbon.modern.title") }}</h1>
          <p class="sd-modern-subtitle">
            {{ $t("admin_shop.ribbon.modern.subtitle") }}
          </p>
        </div>
      </div>
    </header>

    <section
      :class="
        modern
          ? 'sd-modern-widget b-ribbon-list__panel s-table-loading'
          : 'widget-box -large s-table-loading'
      "
    >
      <template v-if="!modern">
        <u-widget-header :src="subscriptionIcon" title="Ribbon Subscriptions">
        </u-widget-header>

        <v-list-subheader
          >Here, you will find a collection of subscription products and their
          corresponding plans. Each subscription product can be associated with
          one or more subscription panels.
        </v-list-subheader>
      </template>

      <b-list-loading-state
        v-if="busy_fetch && ribbons?.length"
        kind="product"
        compact
        class="sd-modern-list-refresh"
      />

      <div
        :class="modern ? 'sd-modern-list-toolbar b-ribbon-list__toolbar' : 'd-flex justify-end'"
      >
        <div v-if="modern">
          <h2>{{ $t("admin_shop.ribbon.modern.products_title") }}</h2>
          <p v-if="emptyStateLoaded" class="b-ribbon-list__count">
            {{
              $t(
                "admin_shop.ribbon.modern.product_count",
                { count: $n(totalItems) },
                totalItems,
              )
            }}
          </p>
        </div>
        <v-text-field
          v-model="search"
          :aria-label="$t('admin_shop.ribbon.modern.search_label')"
          :placeholder="
            $t(
              modern
                ? 'admin_shop.ribbon.modern.search'
                : 'global.commons.search',
            )
          "
          :class="modern ? 'b-ribbon-list__search' : 'max-width-field'"
          clearable
          :glow="modern"
          hide-details
          prepend-inner-icon="search"
          single-line
          variant="plain"
        />
      </div>

      <div v-if="modern && fetch_error" class="b-ribbon-list__error">
        <span role="alert">{{
          $t("admin_shop.ribbon.modern.load_failed")
        }}</span>
        <v-btn
          class="sd-modern-button"
          size="small"
          variant="text"
          @click="fetchRibbons()"
        >
          {{ $t("admin_shop.ribbon.modern.retry") }}
        </v-btn>
      </div>

      <v-data-table-server
        :aria-busy="busy_fetch"
        :loading="busy_fetch"
        v-model:expanded="expanded"
        v-model:page="page"
        v-model:sort-by="sortBy"
        :header-props="{ sortByText: $t('global.commons.sort_by') }"
        :headers="headers"
        :items="ribbons"
        :items-length="totalItems"
        :items-per-page="itemsPerPage"
        :loading-text="$t('admin_shop.blogs.list.waiting_message')"
        :mobile="!modern && $vuetify.display.xs"
        :class="
          modern
            ? 'sd-modern-data-table b-ribbon-list__table'
            : 'bg-transparent min-height-60vh'
        "
        expand-on-click
        hide-default-footer
        hover
        item-value="id"
        show-expand
        @update:options="onOptions"
      >
        <template v-if="!ribbons?.length" #loading>
          <b-list-loading-state kind="product" />
        </template>

        <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ Empty View ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

        <template v-slot:no-data>
          <b-list-empty-state
            v-if="emptyStateLoaded && !busy_fetch"
            kind="product"
            :title="
              $t(
                totalItems > 0
                  ? 'dashboard_empty_state.empty_page.title'
                  : search
                    ? 'dashboard_empty_state.no_results.title'
                    : 'dashboard_empty_state.context.ribbon.title',
              )
            "
            :description="
              $t(
                totalItems > 0
                  ? 'dashboard_empty_state.empty_page.description'
                  : search
                    ? 'dashboard_empty_state.no_results.description'
                    : 'dashboard_empty_state.context.ribbon.description',
              )
            "
          />
        </template>
        <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

        <!-- ▁▁▁▁▁▁▁▁▁▁▁ expanded-item ▁▁▁▁▁▁▁▁▁▁▁ -->

        <template v-slot:expanded-row="{ item, columns }">
          <tr :class="{ 'b-ribbon-list__expanded': modern }">
            <td :colspan="columns.length">
              <div v-if="modern" class="b-ribbon-list__plans">
                <div class="b-ribbon-list__plans-heading">
                  <h3>{{ $t("admin_shop.ribbon.modern.plans_title") }}</h3>
                  <router-link
                    :aria-label="
                      $t('admin_shop.ribbon.modern.manage_plans_help', {
                        product: item.title,
                      })
                    "
                    :to="{
                      name: 'BPageProductInventory',
                      params: { product_id: item.id },
                    }"
                    class="b-ribbon-list__manage"
                    target="_blank"
                    rel="noopener"
                  >
                    {{ $t("admin_shop.ribbon.modern.manage_plans") }}
                    <v-icon size="14" aria-hidden="true">open_in_new</v-icon>
                  </router-link>
                </div>
                <ul
                  v-if="item.subscription_prices?.length"
                  class="b-ribbon-list__plan-list"
                >
                  <li
                    v-for="plan in item.subscription_prices"
                    :key="plan.id"
                    class="b-ribbon-list__plan"
                  >
                    <div class="b-ribbon-list__plan-name">
                      <strong>{{ plan.title }}</strong>
                      <p v-if="plan.description">{{ plan.description }}</p>
                    </div>
                    <div class="b-ribbon-list__price">
                      <u-price :amount="plan.price" :currency="plan.currency" />
                      <span v-if="BillingPeriod[plan.period]">
                        / {{ $t(BillingPeriod[plan.period].title) }}</span
                      >
                    </div>
                    <v-btn
                      :aria-label="
                        $t('admin_shop.ribbon.modern.subscribers_for', {
                          plan: plan.title,
                        })
                      "
                      class="sd-modern-button b-ribbon-list__subscribers"
                      prepend-icon="groups"
                      size="small"
                      variant="outlined"
                      @click="showSubscribers(item, plan, $event.currentTarget)"
                    >
                      {{ $t("admin_shop.ribbon.modern.subscribers") }}
                    </v-btn>
                  </li>
                </ul>
                <p v-else class="b-ribbon-list__no-plans">
                  {{ $t("admin_shop.ribbon.modern.no_plans") }}
                </p>
              </div>
              <template v-else>
                <div v-if="item.subscription_prices?.length">
                  <v-list
                    bg-color="#fff"
                    class="border-between-vertical my-3"
                    density="compact"
                    rounded="xl"
                  >
                    <v-list-item
                      v-for="sp in item.subscription_prices"
                      :key="sp.id"
                    >
                      <v-list-item-title
                        ><b>{{ sp.title }}</b></v-list-item-title
                      >
                      <v-list-item-subtitle class="mt-1"
                        >{{ sp.description }}
                      </v-list-item-subtitle>

                      <template v-slot:append>
                        <v-list-item-action class="min-width-100 px-1">
                          <u-price
                            :amount="sp.price"
                            :currency="sp.currency"
                          ></u-price>
                          <small class="ms-1"
                            >/ {{ $t(BillingPeriod[sp.period]?.title) }}</small
                          >
                        </v-list-item-action>
                        <v-list-item-action>
                          <v-btn
                            class="ms-2 tnt"
                            color="primary"
                            min-width="48"
                            title="View and sync subscribes list."
                            @click="showSubscribers(item, sp)"
                          >
                            <v-icon start>groups</v-icon>
                            Subscribers
                          </v-btn>
                        </v-list-item-action>
                      </template>
                    </v-list-item>
                  </v-list>
                </div>
                <div v-else class="pa-3 text-center text-muted">
                  No pricing plan defined for {{ item.title }}.
                </div>

                <div class="py-1">
                  Go to the
                  <router-link
                    :to="{
                      name: 'BPageProductInventory',
                      params: { product_id: item.id },
                    }"
                    class="font-weight-bold"
                    target="_blank"
                  >
                    {{ item.title }}
                  </router-link>
                  plans management.
                </div>
              </template>
            </td>
          </tr>
        </template>

        <!-- ▁▁▁▁▁▁▁▁▁▁▁ title ▁▁▁▁▁▁▁▁▁▁▁ -->
        <template v-slot:item.title="{ item }">
          <div
            :class="
              modern ? 'b-ribbon-list__product' : 'py-1 d-flex align-center'
            "
          >
            <u-avatar-folder
              :side-image="ProductType.SUBSCRIPTION.image"
              :size="modern ? 40 : 62"
              :src="getShopImagePath(item.icon, 128)"
              :class="modern ? 'b-ribbon-list__thumbnail' : 'me-2'"
              is-gray
              placeholder-icon="fastfood"
              :elevated="!modern"
            >
            </u-avatar-folder>
            <div :class="modern ? 'b-ribbon-list__identity' : 'flex-grow-1'">
              <b class="d-block"
                >{{ item.title }}
                <img
                  v-if="item.connect_id"
                  :src="getConnectIcon(item.connect_id)"
                  class="ms-1 rounded"
                  :height="modern ? 16 : 24"
                  :width="modern ? 16 : 24"
                  alt=""
                />
                <v-icon
                  v-if="item.vendor_id"
                  class="ms-1"
                  :size="modern ? 16 : 24"
                  title="Created by a vendor."
                  >storefront
                </v-icon>
              </b>
              <small
                v-if="item.title_en"
                :title="modern ? item.title_en : undefined"
                >{{ item.title_en }}</small
              >
              <span
                v-if="compact"
                class="b-ribbon-list__plan-count b-ribbon-list__plan-count--compact"
              >
                {{ planCountLabel(item) }}
              </span>
            </div>
          </div>
        </template>

        <!-- ▁▁▁▁▁▁▁▁▁▁▁ plans ▁▁▁▁▁▁▁▁▁▁▁ -->

        <template v-slot:item.plans="{ item }">
          <span
            v-if="modern"
            class="b-ribbon-list__plan-count"
            :class="{
              'b-ribbon-list__plan-count--empty':
                !item.subscription_prices?.length,
            }"
          >
            {{ planCountLabel(item) }}
          </span>
          <v-chip
            v-else
            :color="item.subscription_prices?.length ? '#000' : '#999'"
            class="h-auto py-1 min-width-75"
            density="comfortable"
            label
            variant="flat"
          >
            <div class="text-start">
              <b>
                {{
                  numeralFormat(item.subscription_prices?.length ?? 0, "0,0")
                }}🞬</b
              >
              <div class="x-small">Plans</div>
            </div>
          </v-chip>
        </template>

        <!-- ▁▁▁▁▁▁▁▁▁▁▁ edit ▁▁▁▁▁▁▁▁▁▁▁ -->

        <template v-slot:item.edit="{ item }">
          <div :class="modern ? 'b-ribbon-list__actions' : 'py-1'">
            <u-smart-menu
              :items="ribbonActions(item.id)"
              :modern="modern"
              :title="
                modern
                  ? $t('admin_shop.ribbon.modern.actions_for', {
                      product: item.title,
                    })
                  : undefined
              "
            ></u-smart-menu>
          </div>
        </template>

        <template
          v-if="modern"
          v-slot:item.data-table-expand="{
            item,
            internalItem,
            isExpanded,
            toggleExpand,
          }"
        >
          <v-btn
            class="sd-modern-icon-button"
            :aria-label="
              $t(
                isExpanded(internalItem)
                  ? 'admin_shop.ribbon.modern.collapse'
                  : 'admin_shop.ribbon.modern.expand',
                { product: item.title },
              )
            "
            :aria-expanded="isExpanded(internalItem)"
            icon
            variant="text"
            @click.stop="toggleExpand(internalItem)"
          >
            <v-icon size="20" aria-hidden="true">{{
              isExpanded(internalItem) ? "expand_less" : "expand_more"
            }}</v-icon>
            <v-tooltip
              activator="parent"
              content-class="sd-modern-tooltip text-start"
              location="top"
              max-width="320"
            >
              {{
                $t(
                  isExpanded(internalItem)
                    ? "admin_shop.ribbon.modern.collapse"
                    : "admin_shop.ribbon.modern.expand",
                  { product: item.title },
                )
              }}
            </v-tooltip>
          </v-btn>
        </template>

        <template v-slot:bottom>
          <div v-if="modern" class="b-ribbon-list__footer">
            <span v-if="emptyStateLoaded && ribbons.length">
              {{
                $t("admin_shop.ribbon.modern.page_range", {
                  from: $n((page - 1) * itemsPerPage + 1),
                  to: $n(
                    Math.min(
                      (page - 1) * itemsPerPage + ribbons.length,
                      totalItems,
                    ),
                  ),
                  total: $n(totalItems),
                })
              }}
            </span>
            <v-pagination
              v-if="pageCount > 1"
              v-model="page"
              :length="pageCount"
              :total-visible="3"
              density="comfortable"
            />
          </div>
          <v-pagination v-else v-model="page" :length="pageCount" rounded />
        </template>
      </v-data-table-server>
    </section>
  </div>

  <!-- ██████████████████████ Dialog > Subscribers ██████████████████████ -->

  <v-dialog
    v-model="dialog"
    fullscreen
    scrollable
    transition="dialog-bottom-transition"
    :aria-labelledby="modern ? 'ribbon-subscribers-title-' + $.uid : undefined"
    :aria-describedby="
      modern ? 'ribbon-subscribers-context-' + $.uid : undefined
    "
    @after-leave="restoreSubscriberFocus"
  >
    <v-card
      v-if="selected_ribbon && selected_price && dialog_pre"
      class="text-start"
      :class="{ 'b-ribbon-subscribers sd-modern-canvas': modern }"
    >
      <header v-if="modern" class="b-ribbon-subscribers__header">
        <div class="b-ribbon-subscribers__header-inner">
          <div class="b-ribbon-subscribers__heading">
            <h2 :id="'ribbon-subscribers-title-' + $.uid">
              {{ $t("admin_shop.ribbon.modern.subscribers") }}
            </h2>
            <p
              :id="'ribbon-subscribers-context-' + $.uid"
              class="sd-modern-subtitle"
            >
              <bdi>{{ selected_ribbon.title }}</bdi>
              <span aria-hidden="true"> · </span>
              <bdi>{{ selected_price.title }}</bdi>
            </p>
          </div>
          <v-btn
            class="sd-modern-icon-button"
            icon
            variant="text"
            :aria-label="$t('global.actions.close')"
            @click="dialog = false"
          >
            <v-icon size="20" aria-hidden="true">close</v-icon>
            <v-tooltip
              activator="parent"
              location="top"
              :open-on-focus="true"
              :persistent="false"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("global.actions.close") }}</v-tooltip
            >
          </v-btn>
        </div>
      </header>
      <v-card-title v-else>
        <v-avatar class="me-2" rounded
          ><img :src="getShopImagePath(selected_ribbon.icon, 128)"
        /></v-avatar>
        {{ selected_ribbon.title }} / {{ selected_price.title }}
      </v-card-title>
      <v-card-text :class="{ 'b-ribbon-subscribers__body': modern }">
        <b-process-center-list
          :class="{ 'b-ribbon-subscribers__orders sd-modern-orders': modern }"
          :filter-subscription-price-id="selected_price.id"
          :modern="modern"
          :shop="shop"
          :type="ProductType.SUBSCRIPTION"
        >
        </b-process-center-list>
      </v-card-text>

      <footer v-if="modern" class="b-ribbon-subscribers__footer">
        <div class="b-ribbon-subscribers__footer-inner">
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            @click="dialog = false"
          >
            {{ $t("global.actions.close") }}
          </v-btn>
        </div>
      </footer>
      <v-card-actions v-else>
        <div class="widget-buttons">
          <v-btn size="x-large" variant="text" @click="dialog = false">
            <v-icon start>close</v-icon>
            {{ $t("global.actions.close") }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import subscriptionIcon from "@selldone/core-js/assets/product-types/subscription.svg";
import USmartMenu from "../../../ui/smart/menu/USmartMenu.vue";
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import BProcessCenterList from "../../process-center/list/BProcessCenterList.vue";
import { throttle } from "lodash-es";
import UAvatarFolder from "../../../ui/avatar/folder/UAvatarFolder.vue";

export default {
  name: "BRibbonList",
  components: {
    BListLoadingState,
    BListEmptyState,
    UAvatarFolder,
    BProcessCenterList,
    USmartMenu,
  },
  props: {
    shop: {
      required: true,
      type: Object,
    },
    modern: Boolean,
  },
  data: () => ({
    subscriptionIcon,
    BillingPeriod: BillingPeriod,

    ProductType: ProductType,
    busy_fetch: false,
    fetch_error: false,
    emptyStateLoaded: false,
    emptyStateRequest: 0,

    ribbons: [],

    search: "",
    refreshSearch: null,

    // Pagination:
    page: 1,
    itemsPerPage: 10,
    totalItems: 0,
    sortBy: [{ key: null, order: "desc" }],

    expanded: [],
    //----------------------
    dialog: false,
    dialog_pre: false,

    selected_ribbon: null,
    selected_price: null,
    subscriberTrigger: null,
  }),

  computed: {
    compact() {
      return this.modern && this.$vuetify.display.xs;
    },

    pageCount() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },
    headers() {
      return [
        {
          title: this.modern ? this.$t("global.commons.product") : "Product",
          key: "title",
          align: "start",
          sortable: true,
          value: "title",
        },
        ...(!this.compact
          ? [
              {
                title: this.modern
                  ? this.$t("admin_shop.ribbon.modern.plans")
                  : "Plans",
                align: "center",
                sortable: false,
                value: "plans",
                width: this.modern ? 92 : undefined,
              },
            ]
          : []),

        {
          title: "",
          align: "center",
          sortable: false,
          value: "edit",
          width: this.modern ? 44 : undefined,
        },
        ...(this.modern
          ? [
              {
                key: "data-table-expand",
                width: 52,
                align: "center",
                sortable: false,
              },
            ]
          : []),
      ];
    },
  },

  watch: {
    search() {
      this.refreshSearch();
    },
    "shop.id"() {
      this.refreshSearch.cancel();
      this.ribbons = [];
      this.totalItems = 0;
      this.expanded = [];
      this.dialog = false;
      this.dialog_pre = false;
      this.selected_ribbon = null;
      this.selected_price = null;
      this.subscriberTrigger = null;

      this.reloadFirstPage();
    },
  },

  created() {
    this.refreshSearch = throttle(this.reloadFirstPage, window.SERACH_THROTTLE);
  },

  beforeUnmount() {
    this.refreshSearch.cancel();
    this.emptyStateRequest++;
  },

  methods: {
    getConnectIcon(connect_id: string | number) {
      return window.CDN.GET_CONNECT_ICON(connect_id);
    },

    ribbonActions(productId) {
      return [
        {
          title: this.modern
            ? this.$t("admin_shop.ribbon.modern.edit_product")
            : "Edit product",
          icon: "edit",
          to: { name: "BPageProductEdit", params: { product_id: productId } },
        },
        {
          title: this.modern
            ? this.$t("admin_shop.ribbon.modern.edit_plans")
            : "Edit subscription plans",
          icon: "subscriptions",
          to: {
            name: "BPageProductInventory",
            params: { product_id: productId },
          },
        },
      ];
    },

    planCountLabel(item) {
      const count = item.subscription_prices?.length ?? 0;
      return this.$t(
        "admin_shop.ribbon.modern.plan_count",
        { count: this.$n(count) },
        count,
      );
    },

    onOptions({ page, sortBy }) {
      this.fetchRibbons(page, sortBy[0]?.key, sortBy[0]?.order === "desc");
    },

    reloadFirstPage() {
      if (this.page !== 1) {
        this.page = 1;
        return;
      }

      this.fetchRibbons();
    },

    fetchRibbons(
      page = this.page,
      sortBy = this.sortBy[0]?.key,
      sortDesc = this.sortBy[0]?.order === "desc",
    ) {
      const emptyRequest = ++this.emptyStateRequest;
      const shopId = this.shop.id;
      this.busy_fetch = true;
      this.emptyStateLoaded = false;
      this.fetch_error = false;

      axios
        .get(window.API.GET_SHOP_RIBBONS(shopId), {
          params: {
            search: this.search,

            offset: (page - 1) * this.itemsPerPage,
            limit: this.itemsPerPage,
            sortBy: sortBy,
            sortDesc: sortDesc,
          },
        })
        .then(({ data }) => {
          if (
            emptyRequest !== this.emptyStateRequest ||
            shopId !== this.shop.id
          )
            return;
          if (data.error || !Array.isArray(data.ribbons)) {
            this.fetch_error = true;
            return;
          }
          this.totalItems = data.total;
          this.ribbons = data.ribbons;
          this.emptyStateLoaded = true;
        })
        .catch((error) => {
          if (
            emptyRequest !== this.emptyStateRequest ||
            shopId !== this.shop.id
          )
            return;
          this.fetch_error = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (emptyRequest !== this.emptyStateRequest) return;
          this.busy_fetch = false;
        });
    },

    showSubscribers(product, subscription_price, trigger = null) {
      this.subscriberTrigger = trigger;
      this.selected_ribbon = product;
      this.selected_price = subscription_price;

      this.dialog_pre = false;
      this.$nextTick(() => {
        if (this.selected_price?.id !== subscription_price.id) return;
        this.dialog_pre = true;
        this.dialog = true;
      });
    },

    restoreSubscriberFocus() {
      if (this.subscriberTrigger?.isConnected)
        this.subscriberTrigger.focus({ preventScroll: true });
      this.subscriberTrigger = null;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-ribbon-list__header {
  margin-block-end: 19px;
  text-align: start;

  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 650;
    line-height: 1.22;
    letter-spacing: -0.02em;
  }

  p {
    margin-block: 4px 0;
    font-size: 13px;
    font-weight: 400;
  }
}

.b-ribbon-list__icon {
  display: grid;
  flex: 0 0 38px;
  height: 38px;
  place-items: center;
}

.b-ribbon-list__panel {
  padding: 16px 18px 0;
  border-radius: 14px;
}

.b-ribbon-list__toolbar,
.b-ribbon-list__footer,
.b-ribbon-list__plans-heading,
.b-ribbon-list__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.b-ribbon-list__toolbar {
  margin-block-end: 8px;

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.35;
  }
}

.b-ribbon-list__count,
.b-ribbon-list__footer,
.b-ribbon-list__no-plans {
  color: var(--sd-modern-muted);
  font-size: 13px;
}

.b-ribbon-list__count {
  margin: 2px 0 0;
}

.b-ribbon-list__search {
  flex: 0 1 250px;
  min-width: 0;
}

.b-ribbon-list__error {
  margin-block: 8px;
  padding: 8px 12px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 8px;
  background: var(--sd-modern-inset);
}

.b-ribbon-list__table {
  --v-table-header-height: 38px;
  --v-table-row-height: 63px;

  :deep(> .v-table__wrapper > table) {
    table-layout: fixed;
  }

  :deep(
    > .v-table__wrapper > table > thead > tr:not(.v-data-table-progress) > th
  ) {
    padding-block: 8px !important;
  }

  :deep(
    > .v-table__wrapper
      > table
      > tbody
      > tr:not(.b-ribbon-list__expanded)
      > td:nth-last-child(-n + 2)
  ) {
    padding-inline: 4px !important;
  }

  :deep(
    > .v-table__wrapper
      > table
      > tbody
      > tr:has(+ .b-ribbon-list__expanded)
      > td
  ) {
    background: var(--sd-modern-inset);
    border-block-end-color: transparent;
  }
}

.b-ribbon-list__product {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.b-ribbon-list__thumbnail {
  flex: 0 0 auto;
}

.b-ribbon-list__identity,
.b-ribbon-list__plan-name {
  min-width: 0;
  overflow-wrap: anywhere;

  :is(b, strong) {
    display: block;
    font-weight: 650;
  }

  :is(small, p) {
    color: var(--sd-modern-muted);
    font-size: 12px;
  }
}

.b-ribbon-list__identity small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.b-ribbon-list__plan-count {
  font-size: 13px;
  font-weight: 550;
  font-variant-numeric: tabular-nums;
}

.b-ribbon-list__plan-count--empty,
.b-ribbon-list__plan-count--compact {
  color: var(--sd-modern-muted);
  font-weight: 400;
}

.b-ribbon-list__plan-count--compact {
  display: block;
  font-size: 12px;
}

.b-ribbon-list__actions {
  display: flex;
  justify-content: center;
}

.b-ribbon-list__expanded > td {
  background: var(--sd-modern-inset);
}

.b-ribbon-list__plans {
  --ribbon-plan-branch-width: 24px;
  --ribbon-plan-branch-color: rgba(var(--v-theme-on-surface), 0.26);
  margin: 0 0 4px;
  margin-inline-start: 51px;
  padding-block: 0 5px;
}

.b-ribbon-list__plans-heading {
  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }
}

.b-ribbon-list__manage {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  color: rgb(var(--v-theme-primary));
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.b-ribbon-list__subscribers.v-btn {
  border-color: var(--sd-modern-border);
}

.b-ribbon-list__plan-list {
  margin: 0;
  padding: 0;
  padding-inline-start: var(--ribbon-plan-branch-width);
  list-style: none;
}

.b-ribbon-list__plan {
  --ribbon-plan-branch-position: 50%;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(120px, auto) auto;
  align-items: center;
  gap: 12px;
  padding-block: 8px;
  padding-inline-start: 8px;

  &::before,
  &::after {
    position: absolute;
    inset-inline-start: calc(-1 * var(--ribbon-plan-branch-width));
    pointer-events: none;
    content: "";
  }

  &::before {
    inset-block: 0;
    border-inline-start: 1px solid var(--ribbon-plan-branch-color);
  }

  &::after {
    inset-block-start: var(--ribbon-plan-branch-position);
    inline-size: var(--ribbon-plan-branch-width);
    border-block-start: 1px solid var(--ribbon-plan-branch-color);
  }

  &:last-child::before {
    inset-block-end: calc(100% - var(--ribbon-plan-branch-position));
  }
}

.b-ribbon-list__price {
  justify-self: end;
  font-size: 13px;
  font-variant-numeric: tabular-nums;

  span {
    color: var(--sd-modern-muted);
  }
}

.b-ribbon-list__no-plans {
  padding-block: 8px 12px;
}

.b-ribbon-list__footer {
  min-height: 43px;
  padding: 7px 12px;
  border-block-start: 1px solid var(--sd-modern-border);

  &:empty {
    display: none;
  }
}

@media (max-width: 599px) {
  .b-ribbon-list {
    width: 100%;
  }

  .b-ribbon-list__header h1 {
    font-size: 22px;
  }

  .b-ribbon-list__panel {
    padding: 12px 8px 0;
  }

  .b-ribbon-list__toolbar {
    padding-inline: 8px;
  }

  .b-ribbon-list__search {
    flex-basis: 100%;
  }

  .b-ribbon-list__table
    :deep(
      > .v-table__wrapper
        > table
        > tbody
        > tr:not(.b-ribbon-list__expanded)
        > td:nth-last-child(-n + 2)
    ) {
    padding-inline: 0 !important;
  }

  .b-ribbon-list__plans {
    --ribbon-plan-branch-width: 16px;
    margin-inline-start: 0;
  }

  .b-ribbon-list__plan {
    --ribbon-plan-branch-position: calc(8px + 0.75em);
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 8px;
  }

  .b-ribbon-list__plan-name {
    grid-column: 1 / -1;
  }

  .b-ribbon-list__price {
    justify-self: start;
  }
}

@media (pointer: coarse), (max-width: 599px) {
  .b-ribbon-list__manage,
  .b-ribbon-list__subscribers {
    min-height: 44px;
  }
}

.b-ribbon-subscribers {
  .b-ribbon-subscribers__header,
  .b-ribbon-subscribers__footer {
    flex: none;
    background: rgb(var(--v-theme-surface));
  }

  .b-ribbon-subscribers__header {
    padding: 16px 18px;
    border-block-end: 1px solid var(--sd-modern-border);
  }

  .b-ribbon-subscribers__header-inner,
  .b-ribbon-subscribers__footer-inner,
  .b-ribbon-subscribers__orders {
    width: min(1040px, 100%);
    margin-inline: auto;
  }

  .b-ribbon-subscribers__header-inner,
  .b-ribbon-subscribers__footer-inner {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .b-ribbon-subscribers__header-inner {
    justify-content: space-between;
  }

  .b-ribbon-subscribers__heading {
    min-width: 0;
    overflow-wrap: anywhere;

    h2 {
      margin: 0;
      font: inherit;
      font-size: 18px;
      font-weight: 500;
      line-height: 1.35;
      letter-spacing: -0.12px;
    }

    p {
      margin-block: 4px 0;
      font-size: 13px;
    }
  }

  .b-ribbon-subscribers__body {
    padding: 14px 18px;
  }

  .b-ribbon-subscribers__orders {
    margin-block: 0;

    :deep(> .b-process-center-list__header:empty) {
      display: none;
    }
  }

  .b-ribbon-subscribers__footer {
    // Keep the action clear of the floating corner controls on smaller screens.
    padding: 10px min(80px, 25vw);
    border-block-start: 1px solid var(--sd-modern-border);
  }

  .b-ribbon-subscribers__footer-inner {
    justify-content: flex-end;
  }
}
</style>
