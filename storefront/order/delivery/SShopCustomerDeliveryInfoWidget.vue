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
  <s-order-card
    v-if="has_delivery_info || canConfirmReceived || is_delivered"
    id="order-delivery"
    :icon="
      is_pickup
        ? 'person_pin'
        : has_goods_delivery
          ? 'local_shipping'
          : isVirtual
            ? 'task_alt'
            : 'switch_access_shortcut_add'
    "
    :title="
      is_pickup
        ? $t('global.commons.pickup')
        : has_goods_delivery || isVirtual
          ? $t('order_page.delivery.title')
          : $t('global.commons.receiver')
    "
    class="s--shop-customer-delivery-info-widget"
  >
    <template v-if="state" #status>
      <span :class="`s-order-status s-order-status--${state.tone}`">
        {{ $t(state.name) }}
      </span>
    </template>

    <div v-if="has_delivery_info" class="s-order-delivery">
      <!-- ========================================= SHIPMENT ========================================= -->

      <div class="s-order-delivery__col">
        <s-order-parcel-summary
          v-if="store_parcel"
          :items="parcel_items"
          :cost="store_parcel.cost"
          :currency="basket.currency"
          :delivery-info="delivery_info"
          :eta="store_parcel.eta"
        />

        <div v-if="!is_pickup && (tracking_code || tracking_link)">
          <span v-if="tracking_code" class="s-order-cap">
            {{ $t("order_page.delivery.tracking_code") }}
          </span>
          <div class="s-order-delivery__track">
            <strong v-if="tracking_code" class="s-order-delivery__code">{{
              tracking_code
            }}</strong>
            <v-btn
              v-if="tracking_code"
              class="s-order-btn"
              color="primary"
              prepend-icon="content_copy"
              variant="text"
              @click="copyTrackingCode"
            >
              {{
                $t(
                  tracking_copied
                    ? "order_page.delivery.copied"
                    : "order_page.delivery.copy",
                )
              }}
            </v-btn>
            <v-btn
              v-if="tracking_link"
              :href="tracking_link"
              append-icon="open_in_new"
              class="s-order-btn"
              color="primary"
              rel="noopener noreferrer"
              target="_blank"
              variant="text"
            >
              {{ $t("order_page.delivery.track_carrier") }}
            </v-btn>
          </div>
        </div>

        <!-- Carrier and every known step of the store's own parcel -->
        <template v-if="show_store_destination && has_shipment">
          <s-order-shipment-updates
            v-if="!cancelled_before_ship"
            :delivered-at="basket.delivery_at"
            :method="delivery_info?.type"
            :pickup="is_pickup"
            :placed-at="basket.reserved_at"
            :shipment="transportation_order"
            :state="basket.delivery_state"
          />
          <p v-else class="s-order-muted">
            {{ $t("order_page.delivery.cancelled_before_ship") }}
          </p>
        </template>

        <!-- ========================================= RECEIVER ========================================= -->
        <!-- Shown when the person is not already named with the address (pickup, parcels of other sellers). -->

        <div v-if="receiver_contact !== parcel_address">
          <span class="s-order-cap">
            {{ $t("global.basket_order_info_summery.receiver") }}
          </span>
          <p>
            <strong>{{
              receiver_contact.full_name ||
              receiver_contact.name ||
              $t("global.commons.guest")
            }}</strong>
          </p>
          <p v-if="receiver_contact.phone" class="s-order-muted">
            {{ $t("global.basket_order_info_summery.phone") }}:
            {{ receiver_contact.phone }}
          </p>
        </div>

        <!-- █████████████████████ Custom Checkout Input Form █████████████████████ -->
        <div v-if="checkout_form?.length">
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
      </div>

      <!-- ========================================= ADDRESS ========================================= -->

      <div class="s-order-delivery__col">
        <u-map-image
          v-if="parcel_address.location"
          :location="parcel_address.location"
          aspect-ratio="2.1"
          class="s-order-delivery__map"
          size="100%"
        />

        <div>
          <span v-if="show_store_destination" class="s-order-cap">
            <template v-if="is_pickup">
              {{ $t("global.commons.pickup") }} ·
              {{ $t("global.commons.address") }}
            </template>
            <template v-else>
              {{ $t("global.commons.shipping_address") }}
            </template>
          </span>

          <p v-if="is_pickup && parcel_address.title">
            {{ parcel_address.title }}
          </p>
          <p v-if="parcel_address.name">
            <strong>{{ parcel_address.name }}</strong>
          </p>
          <p v-if="parcel_address.address">{{ parcel_address.address }}</p>
          <p v-else-if="is_pickup || !parcel_address.name">
            {{ $t("global.commons.not_available") }}
          </p>
          <p v-if="parcel_address.no || parcel_address.unit">
            <template v-if="parcel_address.no">
              <small>{{ $t("order_page.delivery.building_no") }}: </small
              >{{ parcel_address.no }}
            </template>
            <template v-if="parcel_address.no && parcel_address.unit">
              ·
            </template>
            <template v-if="parcel_address.unit">
              <small>{{ $t("order_page.delivery.unit_no") }}: </small
              >{{ parcel_address.unit }}
            </template>
          </p>
          <p v-if="parcel_address.state || parcel_address.city">
            {{
              [parcel_address.city, parcel_address.state]
                .filter(Boolean)
                .join(" · ")
            }}
          </p>
          <p v-if="parcel_address.postal">
            <small>{{ $t("order_page.delivery.postal_code") }}: </small
            >{{ parcel_address.postal }}
          </p>
          <p v-if="parcel_address.country">
            <flag :iso="parcel_address.country" :squared="false" />
            {{ getCountryName(parcel_address.country) }}
          </p>
          <p v-if="parcel_address.phone" class="s-order-muted">
            {{ $t("order_page.delivery.tel") }}: {{ parcel_address.phone }}
          </p>
          <p v-if="parcel_address.email" class="s-order-muted">
            {{ $t("order_page.delivery.email") }}: {{ parcel_address.email }}
          </p>
          <p v-if="parcel_address.message" class="s-order-muted">
            {{ $t("order_page.delivery.description") }}:
            {{ parcel_address.message }}
          </p>
        </div>

        <template v-if="!has_vendor_orders /*Separate fulfillment*/">
          <div v-if="can_edit_address && !is_pickup">
            <v-btn
              :loading="busy_edit_receiver"
              class="s-order-btn ms-n2"
              color="primary"
              prepend-icon="edit"
              variant="text"
              @click="showEditAddress"
            >
              {{ $t("global.actions.edit") }}
            </v-btn>
          </div>

          <div v-else-if="is_pickup && parcel_address.location">
            <u-map-geo-button
              :location="parcel_address.location"
              class="s-order-btn ms-n2"
              text
            />
          </div>
        </template>
      </div>
    </div>

    <!-- ========================================= CONFIRM ========================================= -->

    <div
      v-if="canConfirmReceived"
      class="s-order-part s-order-delivery__confirm"
    >
      <div>
        <strong>{{
          $t(
            is_pickup
              ? "order_page.delivery.confirm_pickup_title"
              : "order_page.delivery.confirm_title",
          )
        }}</strong>
        <p class="s-order-muted">
          <template v-if="has_goods_delivery && !is_pickup">
            {{ $t("order_page.delivery.confirm_received_info") }}
          </template>
          <!-- The order completes by itself some days after it was sent. -->
          <template v-if="basket.auto_complete_at">
            {{
              $t("order_page.delivery.confirm_auto", {
                when: getFromNowString(basket.auto_complete_at),
              })
            }}
          </template>
        </p>
      </div>
      <v-btn
        :loading="busy_receive"
        class="s-order-btn"
        prepend-icon="check"
        variant="outlined"
        @click="confirmReceivedOrder"
      >
        {{ $t("order_page.delivery.confirm_received_action") }}
      </v-btn>
    </div>

    <p v-if="is_delivered" class="s-order-part s-order-delivery__done">
      <v-icon aria-hidden="true" color="#157f3c" size="20">
        check_circle_outline
      </v-icon>
      <span v-if="basket.delivery_at">
        <strong>{{
          $t(
            is_pickup
              ? "order_page.delivery.picked_up_on"
              : "order_page.delivery.delivered_on",
            { date: getLocalTimeStringSmall(basket.delivery_at) },
          )
        }}</strong>
        <span class="s-order-muted">
          {{ getFromNowString(basket.delivery_at) }}
        </span>
      </span>
      <strong v-else>{{ $t("order_page.delivery.order_delivered") }}</strong>
    </p>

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
  </s-order-card>

  <!-- ========================================= BILLING ========================================= -->
  <!-- Its own card: after the delivery card, or in the place the page provides for it. -->

  <Teleport :disabled="!billingSlot" :to="billingSlot" defer>
    <details
      v-if="has_delivery_info && (billing_rows.length || can_edit_address)"
      class="s-order-card s-order-billing"
    >
      <summary class="s-order-card__head">
        <v-icon aria-hidden="true" size="20">receipt_long</v-icon>
        <span class="s-order-card__title">
          {{ $t("order_page.billing.title") }}
        </span>
        <span class="s-order-card__trail">
          <template v-if="display_billing">
            {{
              $t(
                display_billing.business
                  ? "global.commons.business"
                  : "global.commons.personal",
              )
            }}
          </template>
          <v-icon class="s-order-card__chevron" size="18">expand_more</v-icon>
        </span>
      </summary>

      <div v-if="!edit_billing">
        <dl
          v-if="billing_rows.length"
          class="s-order-rows s-order-billing__rows"
        >
          <template v-for="row in billing_rows" :key="row[0]">
            <dt>{{ row[0] }}</dt>
            <dd>{{ row[1] }}</dd>
          </template>
        </dl>
        <v-btn
          v-if="can_edit_address"
          :loading="busy_edit_receiver"
          class="s-order-btn s-order-billing__edit"
          color="primary"
          prepend-icon="edit"
          variant="text"
          @click="showEditBilling()"
        >
          {{ $t("global.actions.edit") }}
        </v-btn>
      </div>
      <div v-else>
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

        <div class="s-order-delivery__actions">
          <v-btn
            class="s-order-btn"
            prepend-icon="close"
            variant="text"
            @click="edit_billing = false"
            >{{ $t("global.actions.close") }}
          </v-btn>
          <v-btn
            :loading="busy_edit_billing"
            class="s-order-btn"
            color="primary"
            prepend-icon="save"
            variant="flat"
            @click="onClickSetBilling"
            >{{ $t("global.actions.save") }}
          </v-btn>
        </div>
      </div>
    </details>
  </Teleport>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { ProductType } from "@selldone/core-js/enums/product/ProductType";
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
import SOrderShipmentUpdates from "../shipping/SOrderShipmentUpdates.vue";
import SOrderCard from "../card/SOrderCard.vue";

export default {
  name: "SShopCustomerDeliveryInfoWidget",
  mixins: [TemplateMixin, DateMixin],

  components: {
    SOrderCard,
    SOrderParcelSummary,
    SOrderShipmentUpdates,
    UTextValueBox,
    UMapImage,
    UMapView,
    USmartToggle,
    UMapGeoButton,
  },
  inject: {
    $shop: "$shop",
    // CSS selector of the place where the page shows the billing card.
    billingSlot: { from: "orderBillingSlot", default: null },
  },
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
      tracking_copied: false,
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

    /** Delivery status shown beside the card title. */
    state() {
      const state = Basket.PhysicalOrderStates[this.basket.delivery_state];
      if (!state) return null;
      if (this.basket.reject)
        return { name: "global.basket_delivery_state.rejected", tone: "red" };
      if (this.basket.status === Basket.Status.Canceled.code)
        return { name: "global.basket_status.canceled", tone: "red" };
      // Service progress is shown per provider, independent of the shop's delivery step.
      if (this.isService && this.basket.items?.some(item => item.vendor_service_state)) return null;
      const tones = {
        PreparingOrder: "amber",
        SentOrder: "theme",
        ToCustomer: "green",
      };
      // A sent pickup order is not travelling: it waits at the pickup point.
      const waiting =
        this.is_pickup &&
        state.code === Basket.PhysicalOrderStates.SentOrder.code;
      return {
        name: waiting ? "order_page.delivery.updates.ready" : state.name,
        tone: tones[state.code] || "gray",
      };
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

    /** Contents are listed only for a split order; a single package repeats the items card. */
    parcel_items() {
      return this.store_items.length < this.basket.items?.length
        ? this.store_items
        : [];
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

    /** Filled billing fields as label and value pairs. */
    billing_rows() {
      const billing = this.display_billing;
      if (!billing) return [];
      return [
        [this.$t("global.commons.name"), billing.name],
        [this.$t("order_page.billing.tax_id"), billing.tax_id],
        [
          this.$t("global.commons.country"),
          billing.country && this.getCountryName(billing.country),
        ],
        [this.$t("global.commons.state"), billing.state],
        [this.$t("global.commons.address"), billing.address],
      ].filter((row) => row[1]);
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

    is_delivered() {
      return (
        this.basket.delivery_state === Basket.PhysicalOrderStates.ToCustomer.code
      );
    },

    /** Rejected or cancelled with nothing sent: there is no shipment to follow. */
    cancelled_before_ship() {
      const states = Basket.PhysicalOrderStates;
      return (
        (this.basket.reject ||
          this.basket.status === Basket.Status.Canceled.code) &&
        !this.transportation_order &&
        ![states.SentOrder.code, states.ToCustomer.code].includes(
          this.basket.delivery_state,
        )
      );
    },

    /** Orders that are shipped or handed over, and any order with a shipment record. */
    has_shipment() {
      return this.has_goods_delivery || Boolean(this.transportation_order);
    },

    tracking_code() {
      return this.delivery_info?.tracking_code;
    },

    /** Carrier tracking page: only a real web address is offered as a link. */
    tracking_link() {
      const links = [
        this.delivery_info?.tracking_url,
        this.transportation_order?.track,
      ];
      return links.find((link) => /^https?:\/\//i.test(link || "")) || null;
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
    copyTrackingCode() {
      navigator.clipboard
        ?.writeText(this.tracking_code)
        .then(() => (this.tracking_copied = true));
    },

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

<style lang="scss" scoped>
.s-order-delivery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 20px 28px;

  &__col {
    display: grid;
    align-content: start;
    gap: 16px;
    min-width: 0;

    // A column with nothing to show gives its room to the other one.
    &:not(:has(> *)) {
      display: none;
    }
  }
  &__track {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 10px;
  }
  &__code {
    font-size: 16px;
    line-height: 24px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;

    &:lang(en) {
      letter-spacing: 0.02em;
    }
  }
  &__map {
    overflow: hidden;
    border: 1px solid var(--order-line);
    border-radius: 14px;
  }
  &__confirm,
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 16px;
  }
  &__confirm > div {
    flex: 1 1 240px;
    min-width: 0;
  }
  &__actions {
    justify-content: flex-end;
  }
  small {
    font-size: 13px;
    color: var(--order-muted);
  }

  // Shared shipment parts follow the type scale of this card.
  :deep(.s-shipping-contents summary) {
    font-size: 13px;
    line-height: 20px;
  }
  :deep(.s-shipping-contents li) {
    font-size: 14px;
    line-height: 22px;
  }
  :deep(.order-parcel-summary dl) {
    gap: 8px 16px;
    font-size: 14px;
    line-height: 22px;
  }
  :deep(.order-parcel-summary dt) {
    color: var(--order-muted);
  }
}
// Parts under the two columns: the receipt question and the delivered line.
.s-order-part.s-order-delivery__confirm,
.s-order-part.s-order-delivery__done {
  margin-block-start: 20px;
  padding-block-start: 18px;
}
.s-order-delivery__done {
  display: flex;
  align-items: center;
  gap: 8px;

  .s-order-muted {
    margin-inline-start: 4px;
  }
}
.s-order-billing {
  &__rows {
    grid-template-columns: auto minmax(0, 1fr);
  }
  &__edit {
    margin-block: 8px -8px;
    margin-inline-start: -10px;
  }
}
</style>
