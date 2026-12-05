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
  <div
    class="s--shop-customer-delivery-info-widget widget shadow my-3 mx-0 mx-md-3"
  >
    <h2 class="d-flex align-center">
      <v-icon class="me-1" color="#111"
        >{{
          is_pickup
            ? "person_pin"
            : has_goods_delivery
              ? "share_location"
              : "switch_access_shortcut_add"
        }}
      </v-icon>
      {{
        is_pickup
          ? $t("global.commons.pickup")
          : $t("global.commons.receiver")
      }}

      <v-spacer></v-spacer>
    </h2>

    <v-list-subheader></v-list-subheader>

    <div v-if="canConfirmReceived" class="mt-3 mb-5 p-2">
      <div class="widget-buttons">
        <v-btn
          :loading="busy_receive"
          color="primary"
          size="x-large"
          @click="confirmReceivedOrder"
        >
          <v-icon class="me-1 blink-me" size="small">lens</v-icon>
          {{
            is_pickup
              ? `${$t("global.commons.pickup")} · ${$t(
                  "global.actions.confirm",
                )}`
              : $t("order_page.delivery.confirm_received_action")
          }}
        </v-btn>
      </div>
      <p v-if="has_goods_delivery && !is_pickup" class="text-start">
        <i class="fas fa-info-circle text-primary" />
        {{ $t("order_page.delivery.confirm_received_info") }}
      </p>

      <!-- Auto complete count down - 2 days after last updated_at -->
      <s-order-delivery-auto-complete
        :basket="basket"
      ></s-order-delivery-auto-complete>
    </div>

    <v-row v-if="has_delivery_info">
      <!-- ========================================= BILLING ========================================= -->

      <v-col class="border-end-grater-md" cols="12" md="4" sm="6">
        <v-slide-y-transition hide-on-leave>
          <div v-if="!edit_billing">
            <s-order-bill-card
              :basket="basket"
              :billing="display_billing"
            ></s-order-bill-card>
            <div class="d-flex justify-end my-2">
              <v-btn
                v-if="can_edit_address"
                :loading="busy_edit_receiver"
                class="nbt"
                variant="flat"
                @click="showEditBilling()"
              >
                <v-icon start>edit</v-icon>
                {{ $t("global.actions.edit") }}
              </v-btn>
            </div>
          </div>
          <div v-else>
            <div
              class="mt-5 mb-2"
              style="
                border-bottom: 2px dotted rgba(255, 255, 255, 0.18);
                width: 60%;
                margin: 0 auto;
              "
            ></div>

            <u-smart-toggle
              v-model="same_billing"
              :false-title="$t('basket_page.custom_billing_info')"
              :true-title="$t('basket_page.same_billing_address')"
              class="my-3"
              color="success"
            ></u-smart-toggle>

            <v-expand-transition>
              <div v-if="!same_billing">
                <v-text-field
                  v-model="billing_name"
                  :label="$t('global.address_info.name')"
                  :placeholder="$t('global.placeholders.name')"
                  flat
                  variant="outlined"
                ></v-text-field>

                <v-text-field
                  v-model="billing_address"
                  :label="$t('global.address_info.address')"
                  :placeholder="$t('global.placeholders.address')"
                  flat
                  variant="outlined"
                ></v-text-field>
              </div>
            </v-expand-transition>

            <div class="widget-buttons">
              <v-btn
                prepend-icon="close"
                size="x-large"
                variant="text"
                @click="edit_billing = false"
                >{{ $t("global.actions.close") }}
              </v-btn>
              <v-btn
                :loading="busy_edit_billing"
                color="success"
                prepend-icon="save"
                size="x-large"
                variant="elevated"
                @click="onClickSetBilling"
                >{{ $t("global.actions.save") }}
              </v-btn>
            </div>
          </div>
        </v-slide-y-transition>
      </v-col>

      <!-- ========================================= ADDRESS ========================================= -->

      <v-col cols="12" md="4" sm="6">
        <s-order-parcel-summary
          v-if="store_parcel"
          :items="store_items"
          :cost="store_parcel.cost"
          :currency="basket.currency"
          :delivery-info="delivery_info"
          :eta="store_parcel.eta"
          class="mb-3"
        />
        <p v-if="show_store_destination" class="font-weight-bold">
          <template v-if="is_pickup">
            {{ $t("global.commons.pickup") }} ·
            {{ $t("global.commons.address") }}
          </template>
          <template v-else>
            {{ $t("global.commons.shipping_address") }}
          </template>
        </p>

        <p v-if="is_pickup && parcel_address.title" class="mb-1">{{ parcel_address.title }}</p>
        <p v-if="parcel_address.name" class="mb-1">
          <small>{{ $t("order_page.delivery.name") }} : </small
          >{{ parcel_address.name }}
        </p>

        <p v-if="parcel_address.phone" class="mb-1">
          <small>{{ $t("order_page.delivery.tel") }} : </small
          >{{ parcel_address.phone }}
        </p>
        <p v-if="parcel_address.email" class="mb-1">
          <small>{{ $t("order_page.delivery.email") }} : </small
          >{{ parcel_address.email }}
        </p>
        <p v-if="parcel_address.country" class="mb-1">
          <small>{{ $t("order_page.delivery.country") }} : </small>
          <flag :iso="parcel_address.country" :squared="false" />
          {{ getCountryName(parcel_address.country) }}
        </p>
        <p v-if="parcel_address.state || parcel_address.city" class="mb-1">
          <template v-if="parcel_address.state">
            <small>{{ $t("order_page.delivery.state") }} : </small>{{ parcel_address.state }}
          </template>
          <span v-if="parcel_address.city" class="mx-2"
            ><small>{{ $t("order_page.delivery.city") }} : </small
            >{{ parcel_address.city }}</span
          >
        </p>
        <p v-if="parcel_address.address" class="mb-1">
          <small>{{ $t("order_page.delivery.address") }} : </small
          >{{ parcel_address.address }}
        </p>
        <p v-else-if="is_pickup" class="mb-1">{{ $t("global.commons.not_available") }}</p>
        <p v-if="parcel_address.no" class="mb-1">
          <small>{{ $t("order_page.delivery.building_no") }} : </small
          >{{ parcel_address.no }}
          <span v-if="parcel_address.unit" class="mx-2"
            ><small>{{ $t("order_page.delivery.unit_no") }} : </small
            >{{ parcel_address.unit }}</span
          >
        </p>
        <p v-if="parcel_address.postal" class="mb-1">
          <small>{{ $t("order_page.delivery.postal_code") }} : </small
          >{{ parcel_address.postal }}
        </p>

        <p v-if="parcel_address.message" class="mb-1">
          <small>{{ $t("order_page.delivery.description") }} : </small
          >{{ parcel_address.message }}
        </p>

        <template v-if="!has_vendor_orders /*Separate fulfillment*/">
          <div
            v-if="can_edit_address && !is_pickup"
            class="d-flex justify-end my-2"
          >
            <v-btn
              :loading="busy_edit_receiver"
              class="nbt"
              variant="flat"
              @click="showEditAddress"
            >
              <v-icon start>edit</v-icon>
              {{ $t("global.actions.edit") }}
            </v-btn>
          </div>

          <p v-else-if="is_pickup && parcel_address.location" class="mb-1">
            <small>
              <v-icon class="me-1" size="small">pin_drop</v-icon>
              {{ $t("global.commons.pickup") }}:
            </small>
            <u-map-geo-button :location="parcel_address.location" class="ma-1">
            </u-map-geo-button>
          </p>
        </template>

        <!-- ========================================= RECEIVER ========================================= -->

        <p class="font-weight-bold">
          {{ $t("global.basket_order_info_summery.receiver") }}
        </p>

        <p class="mb-1">
          <small>{{ $t("global.commons.name") }} : </small>
          {{
            receiver_contact.full_name ||
            receiver_contact.name ||
            $t("global.commons.guest")
          }}
        </p>

        <p v-if="receiver_contact.phone" class="mb-1">
          <small>{{ $t("global.basket_order_info_summery.phone") }} : </small>
          {{ receiver_contact.phone }}
        </p>

        <p class="mb-1">
          <small
            >{{ $t("global.basket_order_info_summery.reserved_date") }} :
          </small>
          {{ getLocalTimeString(basket.reserved_at) }}
        </p>

        <!-- █████████████████████ Custom Checkout Input Form █████████████████████ -->
        <div v-if="checkout_form?.length"  class="mt-2">
          <u-text-value-box
            v-for="_item in checkout_form?.filter(
              (x) => x.type !== 'note' /*No need to show notes!*/,
            )"
            vb50
            :label="_item.title ? _item.title : _item.name"
            :value="order_form ? order_form[_item.name] : null"

          >
            <template v-if="!_item.type || _item.type === 'text'">
              <v-icon
                v-if="order_form && order_form[_item.name]"
                class="ms-1"
                size="small"
                color="green"
                >check_circle
              </v-icon>
              <template v-else>
                <v-icon class="me-1" size="small" color="red">cancel</v-icon>
                <small class="op-0-7">{{ $t("global.commons.empty") }}</small>
              </template>
            </template>
          </u-text-value-box>
        </div>
      </v-col>

      <!-- ========================================= MAP ========================================= -->

      <v-col class="" cols="12" md="4" sm="12">
        <u-map-image
          v-if="parcel_address.location"
          :location="parcel_address.location"
          aspect-ratio="1"
          class="overflow-hidden rounded-18px border"
          size="100%"
        >
        </u-map-image>

        <div
          v-if="
            !is_pickup &&
            delivery_info &&
            (delivery_info.tracking_code || delivery_info.tracking_url)
          "
        >
          <hr />
          <div v-if="delivery_info.tracking_code" class="mb-3">
            <small>{{ $t("order_page.delivery.tracking_code") }} : </small>
            <span v-copy class="font-weight-bold">{{
              delivery_info.tracking_code
            }}</span>

            <div>
              <v-btn
                v-if="delivery_info.tracking_url"
                :href="delivery_info.tracking_url"
                class="ms-2"
                target="_blank"
              >
                <v-icon class="me-1">gps_fixed</v-icon>
                {{ $t("order_page.delivery.tracking_url") }}
              </v-btn>
            </div>
          </div>
        </div>

        <div>
          <delivery-timeline-transportation-order
            v-if="transportation_order && !is_pickup"
            :delivery-info="delivery_info"
            :transportation-order="transportation_order"
          >
          </delivery-timeline-transportation-order>
        </div>
      </v-col>
    </v-row>

    <v-alert
      v-if="basket.delivery_state === PhysicalOrderStates.ToCustomer.code"
      class="mt-2"
      icon="check"
      type="success"
      rounded="xl"
      variant="flat"
    >
      <template v-if="is_pickup">
        {{ $t("global.commons.pickup") }} ·
        {{ $t("global.commons.completed") }}
      </template>
      <template v-else>
        {{ $t("order_page.delivery.order_delivered") }}
      </template>
      <p
        v-if="basket.delivery_at"
        :title="
          is_pickup
            ? $t('global.commons.complete_date')
            : $t('order_page.delivery.delivery_time')
        "
        class="small m-0"
      >
        <v-icon class="me-1" size="small">access_time</v-icon>

        <b> {{ getFromNowString(basket.delivery_at) }}</b>

        <span class="mx-2">●</span>
        {{ getLocalTimeString(basket.delivery_at) }}
      </p>
    </v-alert>

    <!-- ********************** Select Address **********************  -->
    <v-dialog
      v-if="has_address"
      v-model="map_dialog"
      :scrim="false"
      fullscreen
      transition="dialog-bottom-transition"
    >
      <v-sheet color="#fff" height="100%" width="100%">
        <u-map-view
          v-if="map_dialog"
          v-model="receiver_info_edit"
          v-model:center="center_edit"
          :address-type="$t('global.receiver_info.map.address_type')"
          :color="ThemeColorDark"
          :confirm-text="$t('global.receiver_info.map.confirm')"
          :delay-load="1000"
          :hide="!map_dialog"
          :receptor-type="$t('global.receiver_info.map.receptor_type')"
          :title="$t('global.receiver_info.map.title')"
          :zoom="17"
          can-select-address
          has-address-book
          has-bottom-bar
          has-top-bar
          startup-mode="default"
          style="width: 100%; height: 100%"
          @clickSetLocation="onClickSetLocation"
          @close="map_dialog = false"
        />
      </v-sheet>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import SOrderBillCard from "../../../storefront/order/billing/card/SOrderBillCard.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import SOrderDeliveryAutoComplete from "../../../storefront/order/auto-complete/SOrderDeliveryAutoComplete.vue";
import DeliveryTimelineTransportationOrder from "../../../storefront/order/delivery/DeliveryTimelineTransportationOrder.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import UMapGeoButton from "../../../ui/map/geo-button/UMapGeoButton.vue";
import USmartToggle from "../../../ui/smart/toggle/USmartToggle.vue";
import { Basket, ShopOptionsHelper } from "@selldone/core-js";
import UMapView from "@selldone/components-vue/ui/map/view/UMapView.vue";
import TemplateMixin from "@selldone/components-vue/mixin/template/TemplateMixin.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import UMapImage from "@selldone/components-vue/ui/map/image/UMapImage.vue";
import UTextValueBox from "@selldone/components-vue/ui/text/value-box/UTextValueBox.vue";
import SOrderParcelSummary from "../shipping/SOrderParcelSummary.vue";

export default {
  name: "SShopCustomerDeliveryInfoWidget",
  mixins: [TemplateMixin, DateMixin],

  components: {
    SOrderParcelSummary,
    UTextValueBox,
    UMapImage,
    UMapView,
    USmartToggle,
    UMapGeoButton,
    DeliveryTimelineTransportationOrder,
    SOrderDeliveryAutoComplete,
    SOrderBillCard,
  },
  inject: ["$shop"],
  props: {
    basket: {
      require: true,
      type: Object,
    },
  },

  data: function () {
    return {
      PhysicalOrderStates: Basket.PhysicalOrderStates,

      center: { lat: 0, lng: 0 },

      //--------------------------
      map_dialog: false,
      receiver_info_edit: null,
      center_edit: null,
      busy_edit_receiver: false,

      //-------------------------
      edit_billing: false,
      busy_edit_billing: false,

      same_billing: true,
      billing_name: null,
      billing_address: null,

      tax_regions: [],
      last_country_regions: null,
      busy_regions: false,

      busy_receive: false,
    };
  },

  computed: {
    isPhysical() {
      return this.basket.type === ProductType.PHYSICAL.code;
    },

    isService() {
      return this.basket.type === ProductType.SERVICE.code;
    },

    isVirtual() {
      return this.basket.type === ProductType.VIRTUAL.code;
    },

    isAvocado() {
      return this.basket.type === "AVO";
    },

    isSubscription() {
      return this.basket.type === ProductType.SUBSCRIPTION.code;
    },

    has_goods_delivery() {
      return this.isPhysical || this.isSubscription;
    },
    has_address() {
      return this.isPhysical || this.isService || this.isSubscription;
    },
    has_delivery_info() {
      return (
        this.isPhysical ||
        this.isService ||
        (this.isAvocado && this.receiver_info) ||
        this.isSubscription
      );
    },

    canConfirmReceived() {
      if (this.has_goods_delivery) {
        return (
          this.basket.delivery_state ===
          Basket.PhysicalOrderStates.SentOrder.code
        );
      } else if (this.isVirtual) {
        return (
          this.basket.delivery_state ===
          Basket.PhysicalOrderStates.PreparingOrder.code
        );
      }

      return false;
    },

    receiver_info() {
      return this.basket.receiver_info
        ? this.basket.receiver_info
        : {} /*Fix bug when seller disable ask for shipping address*/;
    },

    saved_parcels() {
      const parcels = this.delivery_info?.parcels;
      return this.isPhysical && Array.isArray(parcels) ? parcels : null;
    },

    has_external_parcel() {
      const delivery = this.delivery_info;
      return (
        this.saved_parcels?.some((parcel) => parcel && parcel.source !== "store") ||
        this.has_vendor_orders ||
        delivery?.vendor_shippings?.length > 0 ||
        delivery?.connect_shippings?.length > 0 ||
        delivery?.vendor_delivery > 0 ||
        delivery?.connect_delivery > 0 ||
        delivery?.outbound_delivery > 0
      );
    },

    store_parcel() {
      if (!this.isPhysical || !this.delivery_info) return null;
      if (this.saved_parcels) {
        return this.saved_parcels.find((parcel) => parcel?.source === "store");
      }

      const delivery = this.delivery_info;
      const items = Array.isArray(this.basket.items) ? this.basket.items : [];
      if (!(delivery.inbound_delivery > 0)) return null;
      if (!this.has_external_parcel && delivery.inbound_delivery === items.length) {
        return { item_ids: items.map((item) => item.id), cost: this.basket.delivery_price };
      }

      // Older mixed bills have vendor orders and line counts, but no separate merchant quote.
      if (
        !this.has_vendor_orders || delivery.connect_shippings?.length ||
        delivery.connect_delivery > 0 || delivery.outbound_delivery > 0 ||
        delivery.inbound_delivery + delivery.vendor_delivery !== items.length
      ) return null;
      const vendorIds = new Set(this.vendor_orders.map((order) => order.vendor_id));
      const storeItems = items.filter((item) => item.vendor_id == null);
      return storeItems.length === delivery.inbound_delivery &&
        items.every((item) => item.vendor_id == null || vendorIds.has(item.vendor_id))
        ? { item_ids: storeItems.map((item) => item.id), cost: null }
        : null;
    },

    store_items() {
      const ids = this.store_parcel?.item_ids;
      if (!Array.isArray(ids) || !Array.isArray(this.basket.items)) return [];
      return this.basket.items.filter((item) => ids.includes(item.id));
    },

    show_store_destination() {
      if (this.saved_parcels) return Boolean(this.store_parcel);
      return !this.isPhysical || this.delivery_info?.inbound_delivery !== 0 || !this.has_external_parcel;
    },

    parcel_address() {
      if (!this.show_store_destination) return {};
      if (!this.is_pickup) return this.receiver_info;
      if (this.store_parcel?.pickup) return this.store_parcel.pickup;
      const address = this.delivery_info.pickup_address;
      // Pickup-only legacy orders saved their pickup point as the receiver.
      if (!this.has_external_parcel && (!address || address === this.receiver_info.address)) {
        return this.receiver_info;
      }
      return address ? { address } : {};
    },

    receiver_contact() {
      if (this.delivery_info?.type !== ShopTransportations.Pickup.code) return this.receiver_info;
      const customer = this.basket.customer || {};
      const user = this.basket.user || {};
      const buyer = this.basket.buyer || {};
      return {
        full_name:
          customer.full_name || user.full_name || buyer.full_name || null,
        name: customer.name || user.name || buyer.name || null,
        phone: customer.phone || user.phone || buyer.phone || null,
      };
    },

    is_pickup() {
      return (
        this.show_store_destination &&
        this.delivery_info?.type === ShopTransportations.Pickup.code
      );
    },

    vendor_orders() {
      return this.basket.vendor_orders;
    },

    has_vendor_orders() {
      return Array.isArray(this.vendor_orders) && this.vendor_orders.length > 0;
    },

    delivery_info() {
      return this.basket.delivery_info;
    },

    billing() {
      return this.basket.billing
        ? this.basket.billing
        : {} /*Fix bug when seller disable ask for shipping address*/;
    },

    display_billing() {
      if (this.is_pickup && !this.billing.custom) return null;
      return this.billing;
    },

    can_edit_address() {
      if (this.isAvocado) return false; // Not implemented yet!

      return (
        this.basket.delivery_state !==
          Basket.PhysicalOrderStates.SentOrder.code &&
        this.basket.delivery_state !==
          Basket.PhysicalOrderStates.ToCustomer.code
      );
    },

    transportation_order() {
      return this.basket.transportation_order;
    },

    //------------------------------------------------------------------------
    checkout() {
      return ShopOptionsHelper.GetCheckout(this.$shop);
    },
    /**
     * Select the custom checkout form
     */
    checkout_form() {
      const country = this.basket.receiver_info?.country
        ? this.basket.receiver_info.country
        : this.basket.billing?.country;
      if (country && this.checkout[`form_${country}`]) {
        return this.checkout[`form_${country}`];
      }
      return this.checkout?.form;
    },
    order_form() {
      return this.basket?.form;
    },
    //------------------------------------------------------------------------

  },
  methods: {
    showEditAddress() {
      this.map_dialog = true;
      this.receiver_info_edit = Object.assign({}, this.receiver_info);
      this.center_edit = Object.assign({}, this.center);
    },
    onClickSetLocation(info) {
      this.busy_edit_receiver = true;

      axios
        .put(
          window.XAPI.PUT_ORDER_EDIT_RECEIVER_INFO(
            this.$shop.name,
            this.$route.params.basket_id,
          ),
          {
            receiver_info: info,

            code: this.basket.code /*🥶 Guest*/,

            /**
                 This property holds the signature from the URL query parameters.
                 The signature is a cryptographic hash that ensures the integrity and authenticity
                 of the URL, preventing tampering. It's typically generated by shop staff when creating
                 secure, time-limited URLs to display order details.
                 */

            signature: this.$route.query.signature,
            /**
                 This property holds the timestamp from the URL query parameters.
                 The timestamp indicates when the URL was created and is used to ensure the URL's validity
                 within a specific time frame. Like the signature, this is also generated by shop staff
                 when creating secure URLs to display order details.
                 */
            timestamp: this.$route.query.timestamp,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.basket.receiver_info = data.receiver_info;
            this.center = Object.assign({}, this.center_edit);
            NotificationService.showSuccessAlert(
              null,
              "Address has been updated successfully.",
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_edit_receiver = false;
        });

      this.map_dialog = false;
    },

    showEditBilling() {
      this.same_billing = !this.billing.custom;
      this.billing_name = this.billing.name;
      this.billing_address = this.billing.address;

      this.edit_billing = true;
    },

    onClickSetBilling() {
      this.busy_edit_billing = true;

      axios
        .put(
          window.XAPI.PUT_ORDER_EDIT_BILLING(
            this.$shop.name,
            this.$route.params.basket_id,
          ),
          {
            custom: !this.same_billing,
            name: this.billing_name,
            address: this.billing_address,

            /**
                 This property holds the signature from the URL query parameters.
                 The signature is a cryptographic hash that ensures the integrity and authenticity
                 of the URL, preventing tampering. It's typically generated by shop staff when creating
                 secure, time-limited URLs to display order details.
                 */

            signature: this.$route.query.signature,
            /**
                 This property holds the timestamp from the URL query parameters.
                 The timestamp indicates when the URL was created and is used to ensure the URL's validity
                 within a specific time frame. Like the signature, this is also generated by shop staff
                 when creating secure URLs to display order details.
                 */
            timestamp: this.$route.query.timestamp,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.basket.billing = data.billing;
            this.edit_billing = false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_edit_billing = false;
        });
    },

    confirmReceivedOrder() {
      const shop_name = this.$shop.name;
      const basket_id = this.$route.params.basket_id;

      this.busy_receive = true;

      axios
        .post(
          window.XAPI.POST_ORDER_BASKET_CONFIRM_RECEIVED(shop_name, basket_id),
          {
            /**
                 This property holds the signature from the URL query parameters.
                 The signature is a cryptographic hash that ensures the integrity and authenticity
                 of the URL, preventing tampering. It's typically generated by shop staff when creating
                 secure, time-limited URLs to display order details.
                 */

            signature: this.$route.query.signature,
            /**
                 This property holds the timestamp from the URL query parameters.
                 The timestamp indicates when the URL was created and is used to ensure the URL's validity
                 within a specific time frame. Like the signature, this is also generated by shop staff
                 when creating secure URLs to display order details.
                 */
            timestamp: this.$route.query.timestamp,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("order_page.delivery.notifications.confirm_delivery"),
            );
            this.basket.delivery_state = data.delivery_state;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_receive = false;
        });
    },
  },
  created() {
    if (this.receiver_info)
      Object.assign(this.center, this.receiver_info.location);
  },
};
</script>

<style scoped>
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */
.s--shop-customer-delivery-info-widget {
  text-align: start;
}
</style>
