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
  <div>
    <!-- ███████████████████████ Dialog ███████████████████████ -->
    <v-dialog
      v-model="show"
      :fullscreen="!manual_share || $vuetify.display.xs"
      :max-width="manual_share ? 600 : undefined"
      :aria-label="dialog_title"
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card class="text-start" :class="{ 's-shared-cart': manual_share }">
        <v-card-title tag="h2">
          <v-avatar class="me-2" size="36">
            <v-img :src="getShopImagePath($shop.icon, 64)" />
          </v-avatar>

          {{ dialog_title }}
        </v-card-title>
        <v-card-text>
          <v-container>
            <p v-if="manual_share && !preview_error" class="mb-4">
              {{ $t("share_order.shared_cart_help") }}
            </p>

            <v-progress-linear
              v-if="manual_share && busy"
              :aria-label="$t('global.commons.loading')"
              indeterminate
            />

            <div
              v-if="manual_share && (preview_error || import_error)"
              class="d-flex align-start ga-3"
              role="alert"
            >
              <v-icon aria-hidden="true">info_outline</v-icon>
              <span>{{ preview_error ? $t("share_order.shared_cart_unavailable") : import_error }}</span>
            </div>

            <div v-if="!manual_share && user" class="d-flex align-center mb-2">
              <v-avatar class="me-2 avatar-gradient -thin -user">
                <img :src="getUserAvatar(user.id, 64)" />
              </v-avatar>
              <div class="flex-grow-1">
                <b class="d-block">{{ user.name }}</b>
                {{ user.email }}
              </div>
            </div>

            <v-list v-if="items?.length" class="border-between-vertical">
              <v-list-item v-for="item in items" :key="item.id">
                <template v-slot:prepend>
                  <v-avatar tile>
                    <v-img
                      v-if="itemImage(item)"
                      :src="getShopImagePath(itemImage(item), 64)"
                    ></v-img>
                    <v-icon v-else color="#ddd">inventory</v-icon>
                  </v-avatar>
                </template>

                <v-list-item-title>
                  <router-link
                    :to="productRoute(item)"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <b>{{ item.product.title }}</b>
                  </router-link>
                </v-list-item-title>
                <v-list-item-subtitle>
                  {{ item.product.title_en }}
                </v-list-item-subtitle>
                <v-list-item-subtitle>
                  <variant-item-view-micro
                    v-if="item.variant"
                    :product-variant="item.variant"
                  ></variant-item-view-micro>
                </v-list-item-subtitle>

                <v-list-item-subtitle v-if="item.vendor?.name">
                  {{ item.vendor.name }}
                </v-list-item-subtitle>
                <v-list-item-subtitle v-if="manual_share">
                  {{ $t("share_order.shared_cart_quantity", { count: item.count }) }}
                </v-list-item-subtitle>

                <v-list-item-title v-else>
                  <v-row>
                    <v-col cols="4">
                      <b>x{{ item.count }}</b>
                    </v-col>
                    <v-col cols="8">
                      <u-price
                        :amount="item.price"
                        :currency="item.currency"
                      ></u-price>
                    </v-col>
                  </v-row>
                </v-list-item-title>
              </v-list-item>
            </v-list>

            <s-shop-customer-receiver-info-widget
              v-if="!manual_share && receiver_info"
              :receiver-info="receiver_info"
              class="mt-5"
            ></s-shop-customer-receiver-info-widget>

            <div v-if="!manual_share" class="widget-buttons my-5">
              <v-btn
                :loading="busy_import"
                color="primary"
                size="x-large"
                @click="importOrder"
              >
                <v-icon class="me-1">shopping_cart_checkout</v-icon>
                {{ $t("share_order.import_order_action") }}
              </v-btn>
            </div>
          </v-container>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons">
            <v-btn size="x-large" variant="text" @click="show = false">
              <v-icon start>close</v-icon>
              {{ $t("global.actions.close") }}
            </v-btn>
            <v-btn
              v-if="manual_share && items?.length && !busy"
              :loading="busy_import"
              :disabled="import_blocked"
              color="primary"
              size="x-large"
              variant="flat"
              prepend-icon="add_shopping_cart"
              @click="importOrder"
            >
              {{ $t("share_order.shared_cart_action") }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import SShopCustomerReceiverInfoWidget from "../../../storefront/order/delivery/SShopCustomerReceiverInfoWidget.vue";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";


export default {
  name: "SStorefrontRetrieveShareOrder",
  mixins: [CurrencyMixin, AuthMixin ],
  components: { SShopCustomerReceiverInfoWidget, VariantItemViewMicro },
  inject: ["$shop"],
  props: {},
  data: () => ({
    busy: false,
    show: false,

    type: null,
    items: null,
    receiver_info: null,
    user: null,

    busy_import: false,
    preview_error: false,
    import_error: null,
    request_id: 0,
  }),

  computed: {
    manual_share() {
      return this.$route.query.cart_share !== undefined;
    },
    dialog_title() {
      return this.$t(this.manual_share
        ? "share_order.shared_cart_title"
        : "share_order.retrieve_dialog_title");
    },
    import_blocked() {
      return this.busy || this.busy_import || (this.manual_share &&
        (this.$store.getters.getBusyShop || this.$store.getters.getBusyUser ||
          this.$store.getters.getForceHideNavigation));
    },
    retrieve_link() {
      if (this.manual_share) {
        const share = this.$route.query.cart_share;
        const source = this.$route.query.cart_share_source;
        const parts = typeof share === "string"
          ? /^([a-f0-9]{32})\.([0-9]{1,12})\.([a-f0-9]{64})$/.exec(share)
          : null;
        if (!parts || (source !== undefined && source !== "email")) return null;

        const [, token, expires, signature] = parts;
        const base = window.XAPI.selldone_xapi_url;
        const shop = encodeURIComponent(this.$shop.name);
        const signedSource = source === "email" ? "&source=email" : "";
        return `${base}/shops/@${shop}/cart-shares/${token}?expires=${expires}${signedSource}&signature=${signature}`;
      }

      const retrieve = this.$route.query.retrieve;
      return typeof retrieve === "string" ? retrieve
        .replace(/[_]/g, "/")
        .replace(/[~]/g, "?")
        .replace(/[|]/g, "&") : undefined;
    },
  },
  watch: {
    retrieve_link: {
      immediate: true,
      handler() {
        this.fetch();
      },
    },
  },

  methods: {
    productRoute(item) {
      return {
        name: window.$storefront.routes.PRODUCT_PAGE,
        params: { product_id: item.product_id },
        query: { variant_id: item.variant_id },
      };
    },
    itemImage(item) {
      return (this.manual_share ? item.variant?.image : null) || item.product.icon;
    },
    async fetch() {
      const link = this.retrieve_link;
      const manual = this.manual_share;
      const requestId = ++this.request_id;
      this.show = manual;
      this.preview_error = manual && !link;
      this.import_error = null;
      this.items = null;
      this.type = null;
      this.receiver_info = null;
      this.user = null;
      this.busy = !!link;
      if (!link) return;

      try {
        const { data } = await axios.get(link);
        if (requestId !== this.request_id) return;

        if (data.error) {
          if (manual) this.show = false;
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        if (manual && (data.shared_cart !== true || !data.items?.length)) {
          this.preview_error = true;
          return;
        }

        this.type = data.type;
        this.items = data.items;
        this.receiver_info = data.receiver_info;
        this.user = data.user;
        if (!manual) this.show = true;
      } catch (error) {
        if (requestId !== this.request_id) return;
        const status = axios.isAxiosError(error) ? error.response?.status : null;
        if (manual && [403, 404, 410, 422].includes(status ?? 0)) {
          this.preview_error = true;
        } else {
          if (manual) this.show = false;
          NotificationService.showLaravelError(error);
        }
      } finally {
        if (requestId === this.request_id) this.busy = false;
      }
    },
    async postSharedCart(link, requestId, guest) {
      const post = () => axios.post(link, { currency: window.$storefront.currency.code });
      const shopId = this.$shop.id;
      const headers = axios.defaults.headers.common;
      const guestCode = guest ? headers["S-Guest"] : undefined;
      const sameGuest = () => requestId === this.request_id && this.show &&
        this.$shop?.id === shopId && this.retrieve_link === link &&
        !this.USER() && !this.$store.getters.getBusyUser;

      try {
        return await post();
      } catch (error) {
        const response = axios.isAxiosError(error) ? error.response : null;
        if (!guest || response?.status !== 422 || !response.data?.errors?.["S-Guest"]?.[0]) {
          throw error;
        }

        // Guest validation precedes any cart write, so a refreshed session can retry once.
        if (!sameGuest() || headers["S-Guest"] !== guestCode) return null;
        await this.fetchBasketAndShop();
        if (!sameGuest()) return null;
        if (!headers["S-Guest"] || headers["S-Guest"] === guestCode) throw error;
        return post();
      }
    },
    async importOrder() {
      if (this.import_blocked || !this.items?.length) return;

      const user = this.USER();
      if (
        !user &&
        !ShopOptionsHelper.HasGuestCheckout(this.$shop) /*🥶 Guest*/
      ) {
        this.NeedLogin();
        return;
      }

      this.busy_import = true;
      this.import_error = null;

      const manual = this.manual_share;
      const requestId = this.request_id;
      let data;
      try {
        const response = manual
          ? await this.postSharedCart(this.retrieve_link, requestId, !user)
          : await axios.post(window.XAPI.POST_BASKET_IMPORT(this.$shop.name, this.type), {
              currency: this.GetUserSelectedCurrency().code,
              items: this.items,
              receiver_info: this.receiver_info,
            });

        if (!response || requestId !== this.request_id) return;
        data = response.data;
        if (manual) {
          if (data?.success !== true || !data.basket?.type || data.basket.type !== this.type) {
            this.import_error = typeof data?.error_msg === "string" && data.error_msg
              ? data.error_msg
              : this.$t("share_order.shared_cart_add_failed");
            return;
          }
        } else if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
      } catch (error) {
        if (requestId !== this.request_id) return;
        if (!manual) {
          NotificationService.showLaravelError(error);
          return;
        }

        const response = axios.isAxiosError(error) ? error.response : null;
        if ([403, 404, 410].includes(response?.status ?? 0)) {
          this.items = null;
          this.preview_error = true;
          return;
        }
        const errors = response?.status === 422 ? response.data?.errors : null;
        const message = errors?.items?.[0] ?? errors?.currency?.[0] ?? errors?.["S-Guest"]?.[0];
        this.import_error = typeof message === "string" && message
          ? message
          : this.$t("share_order.shared_cart_add_failed");
        return;
      } finally {
        this.busy_import = false;
      }

      if (manual) {
        NotificationService.showSuccessAlert(this.$t("share_order.shared_cart_added"), null);
      } else {
        NotificationService.showSuccessAlert(
          "Import completed",
          "Items in your cart has been replaced by new items.",
        );
      }
      this.show = false;
      try {
        await Promise.all([
          this.$router.push({
            name: window.$storefront.routes.BASKET_PAGE,
            params: { type: data.basket.type },
          }),
          this.fetchBasketAndShop(),
        ]);
      } catch (error) {
        NotificationService.showLaravelError(error);
      }
    },
  },
};
</script>

<style scoped>
.s-shared-cart :deep(.v-card-title),
.s-shared-cart :deep(.v-list-item-title),
.s-shared-cart :deep(.v-list-item-subtitle) {
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
