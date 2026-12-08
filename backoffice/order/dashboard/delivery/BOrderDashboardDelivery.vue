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
    v-if="modern"
    class="sd-modern-widget b-order-delivery-modern text-start"
    :class="{ 'b-order-delivery-modern--embedded': isRolePanel }"
  >
    <!-- Modern shop, fulfillment, role and vendor panels: the sections follow the delivery state. Legacy keeps the layout below. -->
    <u-widget-header
      class="sd-modern-form-header b-order-delivery-modern__header"
    >
      <template #icon>
        <b-order-processing-icon :name="is_pickup ? 'pickup' : 'delivery'" class="--icon" />
      </template>
      <template #title>
        {{ $t(is_pickup ? 'global.commons.pickup' : 'order_delivery.title') }}
        <b-order-step-status :status="deliveryStepStatus" />
      </template>
      <template #append-actions>
        <span class="sd-modern-status sd-modern-status--plain b-order-delivery-modern__status">
          <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + deliveryStatus.tone" aria-hidden="true"></span>
          {{ $t(deliveryStatus.label) }}
        </span>
      </template>
    </u-widget-header>

    <p class="sd-modern-subtitle b-order-delivery-modern__subtitle">
      <span>{{ $t(deliveryStatus.subtitle) }}</span>
      <v-tooltip v-if="!is_pickup" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true" :open-on-click="true">
        <template #activator="{ props }">
          <v-btn v-bind="props" icon="info_outline" variant="text" class="sd-modern-icon-button sd-modern-info-button b-order-delivery-modern__help" :aria-label="$t('process_center.modern.delivery_help')"></v-btn>
        </template>
        {{ modernVendorPanel ? $t('vendor_fulfillment.delivery.help') : $tm('order_delivery.checklist').join(' ') }}
      </v-tooltip>
    </p>

    <div class="b-order-delivery-modern__body">
      <div v-if="isDelivered" class="b-order-delivery-modern__banner">
        <v-icon size="18" color="success" aria-hidden="true">check_circle</v-icon>
        <div>
          <strong v-if="is_pickup">{{ $t('global.commons.pickup') }} · {{ $t('global.commons.completed') }}</strong>
          <strong v-else v-html="$t('order_delivery.received.title')"></strong>
          <p :title="$t(is_pickup ? 'global.commons.complete_date' : 'order_delivery.received.delivered_date')">
            {{ getLocalTimeString(basket.delivery_at) }} · {{ getFromNowString(basket.delivery_at) }}
          </p>
        </div>
      </div>

      <!-- ========================================= Destination ========================================= -->
      <!-- A delivered order folds the destination into one line. -->
      <component
        :is="isDelivered ? 'details' : 'section'"
        class="b-order-delivery-modern__section b-order-delivery-modern__ship"
        @toggle="ship_open = $event.target.open"
      >
        <summary v-if="isDelivered">
          <v-icon size="16" aria-hidden="true">{{ is_pickup ? 'storefront' : 'place' }}</v-icon>
          <strong>{{ $t(is_pickup ? 'process_center.modern.pickup_address' : 'process_center.modern.destination_title') }}</strong>
          <bdi>{{ shipToLine }}</bdi>
          <span>{{ $t('global.commons.details') }}<v-icon size="16" aria-hidden="true">expand_more</v-icon></span>
        </summary>

        <!-- Mounted once visible: a map created inside closed details has no size. -->
        <div v-if="!isDelivered || ship_open" class="b-order-delivery-modern__ship-grid" :class="{ 'b-order-delivery-modern__ship-grid--pickup': is_pickup }">
          <div class="b-order-delivery-modern__ship-main">
            <div class="b-order-delivery-modern__ship-head">
              <h3 class="b-order-delivery-modern__eyebrow">{{ $t(is_pickup ? 'global.commons.customer' : 'process_center.modern.destination_title') }}</h3>
              <v-btn
                v-if="!isRolePanel && !is_pickup && !isModernFulfillment && !isDelivered && !(modernVendorPanel && (checked || vendorCollective))"
                :loading="busy_edit"
                :disabled="vendorProcessingBlocked"
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
                color="primary"
                variant="text"
                @click="editAddress()"
              >
                <v-icon start size="16" aria-hidden="true">edit</v-icon>
                {{ $t('global.actions.edit_address') }}
              </v-btn>
            </div>

            <div class="b-order-delivery-modern__person">
              <v-avatar v-if="(buyer?.id || basket.user_id) && !vendorCollective" size="40">
                <img :src="getUserAvatar(buyer?.id || basket.user_id)" alt="" />
              </v-avatar>
              <span v-else class="b-order-delivery-modern__avatar" :class="{ 'b-order-delivery-modern__avatar--place': vendorCollective }" aria-hidden="true"><v-icon size="20">{{ vendorCollective ? 'warehouse' : 'person' }}</v-icon></span>

              <div class="b-order-delivery-modern__person-body">
                <p class="b-order-delivery-modern__name">{{ shipToName || $t('global.commons.guest') }}</p>
                <template v-if="!is_pickup">
                  <p v-if="receiver_info.address" class="b-order-delivery-modern__address"><bdi>{{ receiver_info.address }}</bdi></p>
                  <p v-if="receiver_info.no || receiver_info.unit" class="b-order-delivery-modern__muted">
                    <span v-if="receiver_info.no">{{ $t('global.address_info.building_number') }} <bdi>{{ receiver_info.no }}</bdi></span>
                    <span v-if="receiver_info.unit">{{ $t('global.address_info.building_unit') }} <bdi>{{ receiver_info.unit }}</bdi></span>
                  </p>
                  <p v-if="shipToRegion" class="b-order-delivery-modern__muted">{{ shipToRegion }}</p>
                  <p v-if="contactName && contactName !== shipToName" class="b-order-delivery-modern__muted">{{ $t('global.commons.customer') }}: {{ contactName }}</p>
                  <p v-if="receiver_info.email" class="b-order-delivery-modern__muted"><a :href="`mailto:${receiver_info.email}`"><bdi dir="ltr">{{ receiver_info.email }}</bdi></a></p>
                  <p v-if="receiver_info.message" class="b-order-delivery-modern__muted">{{ $t('global.address_info.note') }}: {{ receiver_info.message }}</p>
                </template>

                <div v-if="receiver_contact.phone" class="b-order-delivery-modern__phone" role="group" :aria-label="$t('order_delivery.receiver')">
                  <span v-if="isModernFulfillment" v-copy dir="ltr">{{ receiver_contact.phone }}</span>
                  <bdi v-else dir="ltr">{{ receiver_contact.phone }}</bdi>
                  <v-tooltip location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
                    <template #activator="{ props }">
                      <v-btn v-bind="props" :href="`tel:${receiver_contact.phone}`" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('process_center.modern.receiver_call')"><v-icon size="18" aria-hidden="true">phone</v-icon></v-btn>
                    </template>
                    {{ $t('process_center.modern.receiver_call') }}
                  </v-tooltip>
                  <v-tooltip v-if="!isModernFulfillment" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
                    <template #activator="{ props }">
                      <v-btn v-bind="props" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('process_center.modern.receiver_phone_copy')" @click.stop="copyToClipboard(receiver_contact.phone)"><v-icon size="18" aria-hidden="true">content_copy</v-icon></v-btn>
                    </template>
                    {{ $t('process_center.modern.receiver_phone_copy') }}
                  </v-tooltip>
                  <u-button-whatsapp :shop="shop" :user="receiver_contact" modern></u-button-whatsapp>
                </div>
              </div>
            </div>

            <p v-if="isModernFulfillment" class="sd-modern-notice sd-modern-notice--compact b-order-delivery-modern__note">
              <v-icon size="16" aria-hidden="true">info_outline</v-icon>
              <span class="sd-modern-notice__content">{{ $t('process_center.modern.fulfillment_receiver_managed_by_reseller') }}</span>
            </p>
            <p v-else-if="vendorCollective && !is_pickup" class="sd-modern-notice sd-modern-notice--compact b-order-delivery-modern__note">
              <v-icon size="16" aria-hidden="true">info_outline</v-icon>
              <span class="sd-modern-notice__content">{{ $t('vendor_fulfillment.delivery.collective_notice', { shop: shop.title }) }}</span>
            </p>
          </div>

          <div v-if="is_pickup && (pickupAddress || receiver_info.name || receiver_info.phone)" class="b-order-delivery-modern__ship-main b-order-delivery-modern__pickup-place">
            <div class="b-order-delivery-modern__ship-head">
              <h3 class="b-order-delivery-modern__eyebrow">{{ $t('process_center.modern.pickup_address') }}</h3>
            </div>
            <div class="b-order-delivery-modern__person">
              <span class="b-order-delivery-modern__avatar b-order-delivery-modern__avatar--place" aria-hidden="true"><v-icon size="18">storefront</v-icon></span>
              <div class="b-order-delivery-modern__person-body">
                <p v-if="receiver_info.name" class="b-order-delivery-modern__name">{{ receiver_info.name }}</p>
                <p v-if="pickupAddress" class="b-order-delivery-modern__address"><bdi>{{ pickupAddress }}</bdi></p>
                <p v-if="receiver_info.phone" class="b-order-delivery-modern__muted"><bdi dir="ltr">{{ receiver_info.phone }}</bdi></p>
              </div>
            </div>
          </div>

          <div v-if="receiver_info.location || !is_pickup" class="b-order-delivery-modern__ship-map">
            <div v-if="receiver_info.location" class="b-order-delivery-modern__map-tile">
              <u-map-view
                v-if="$vuetify.display.smAndUp"
                v-model="receiver_info"
                :center="receiver_info.location"
                :marker-position="receiver_info.location"
                :zoom="15"
                class="b-order-delivery-modern__map-view"
                show-user-location
              />
              <u-map-image
                v-else
                :location="receiver_info.location"
                class="b-order-delivery-modern__map-view b-order-delivery-modern__map-view--image"
                size="100%"
              />
              <u-map-geo-button
                :location="receiver_info.location"
                :transportation-type="receiver_info.type"
                class="sd-modern-button sd-modern-button--compact b-order-delivery-modern__navigate"
                rel="noopener noreferrer"
                only-one
                text
              />
              <span v-if="!is_pickup && delivery_info?.distance !== undefined && delivery_info?.distance !== null" class="b-order-delivery-modern__distance-pill">
                <v-icon size="14" aria-hidden="true">warehouse</v-icon>
                <bdi>{{ delivery_info.distance }} {{ delivery_info.distance_unit || distance_unit }}</bdi>
              </span>
            </div>
            <p v-else class="b-order-delivery-modern__map-tile b-order-delivery-modern__map-tile--empty">
              <v-icon size="18" aria-hidden="true">location_off</v-icon>
              {{ $t('process_center.modern.delivery_location_missing') }}
            </p>
          </div>
        </div>

        <dl class="b-order-delivery-modern__facts">
          <div v-if="!is_pickup">
            <dt class="b-order-delivery-modern__eyebrow">{{ $t('process_center.preparing.delivery_type') }}</dt>
            <dd>
              <img v-if="transportation_icon" :src="transportation_icon" width="20" height="20" alt="" />
              {{ deliveryTypeLabel || '—' }}
            </dd>
          </div>
          <div>
            <dt class="b-order-delivery-modern__eyebrow">
              {{ is_pickup ? `${$t('global.commons.pickup')} · ${$t('global.commons.time')}` : $t('process_center.modern.requested_time') }}
              <v-tooltip v-if="!is_pickup" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true" :open-on-click="true">
                <template #activator="{ props }">
                  <v-btn v-bind="props" icon="info_outline" variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('process_center.modern.requested_time_help')"></v-btn>
                </template>
                {{ $t('process_center.modern.requested_time_help') }}
              </v-tooltip>
            </dt>
            <dd>
              <span v-if="has_eta_date && delivery_info?.date">
                {{ has_eta_time ? getLocalTimeString(delivery_info.date) : getLocalDateString(delivery_info.date) }}
                <small>· {{ getFromNowString(delivery_info.date) }}</small>
              </span>
              <template v-if="delivery_info?.custom">
                <span v-if="has_eta_weekday && days?.length" class="b-order-delivery-modern__choices">
                  <span v-for="item in days" :key="item.value">
                    <v-icon v-if="item.today" color="success" size="8" aria-hidden="true">circle</v-icon>
                    {{ $t(item.name) }}
                  </span>
                </span>
                <span v-if="has_eta_timeframe && time_spans?.length" class="b-order-delivery-modern__choices">
                  <span v-for="item in time_spans" :key="item.value">
                    <img :src="item.icon" width="14" height="14" alt="" />
                    {{ $t(item.name) }}
                  </span>
                </span>
              </template>
              <span v-if="!has_requested_time" class="b-order-delivery-modern__fact-empty">{{ $t(is_pickup ? 'process_center.modern.requested_pickup_time_empty' : 'process_center.modern.requested_time_empty') }}</span>
            </dd>
          </div>
          <div v-if="packageSummary">
            <dt class="b-order-delivery-modern__eyebrow">{{ $t('global.commons.package') }}</dt>
            <dd><bdi dir="ltr">{{ packageSummary }}</bdi></dd>
          </div>
          <div>
            <dt class="b-order-delivery-modern__eyebrow">{{ $t('global.basket_order_info_summery.reserved_date') }}</dt>
            <dd :title="getLocalTimeString(basket.reserved_at)">{{ getFromNowString(basket.reserved_at) }}</dd>
          </div>
        </dl>
      </component>

      <!-- ========================================= Handoff ========================================= -->
      <!-- Before the handoff the merchant picks one option; afterwards the options stay as a locked row above what carried the order. -->
      <section v-if="!checked || !is_pickup || hasDeliveryTimeline" class="b-order-delivery-modern__section">
        <div class="b-order-delivery-modern__method-head">
          <h3 class="b-order-delivery-modern__eyebrow">
            {{ $t(is_pickup ? 'process_center.modern.pickup_handover_title' : checked ? 'process_center.modern.method_shipped_title' : isModernFulfillment ? 'process_center.modern.fulfillment_manual_handoff' : 'process_center.modern.method_title') }}
          </h3>
          <v-tooltip v-if="hasShippingOptions" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true" :open-on-click="true">
            <template #activator="{ props }">
              <v-btn v-bind="props" icon="info_outline" variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('process_center.modern.shipping_method_help_title')"></v-btn>
            </template>
            {{ $t('process_center.modern.method_help') }}
          </v-tooltip>
          <span v-if="hasShippingOptions && checked" class="b-order-delivery-modern__lock-hint">
            <v-icon size="13" aria-hidden="true">lock</v-icon>
            {{ $t('process_center.modern.method_locked') }}
          </span>
        </div>

        <div
          v-if="hasShippingOptions"
          role="radiogroup"
          :aria-label="$t('process_center.modern.method_title')"
          class="b-order-delivery-modern__tiles"
          :class="{ 'b-order-delivery-modern__tiles--locked': checked }"
        >
          <button
            v-for="[code, icon, title, caption] in [
              ['service', 'bolt', 'process_center.modern.shipping_method_service', 'process_center.modern.method_service_caption'],
              ['courier', 'courier', 'process_center.modern.courier_title', 'process_center.modern.method_courier_caption'],
            ]"
            :key="code"
            type="button"
            role="radio"
            :aria-checked="shippingMethod === code"
            :disabled="!in_this_step"
            class="b-order-delivery-modern__tile"
            :class="{ 'b-order-delivery-modern__tile--selected': shippingMethod === code }"
            @click="method_choice = code"
          >
            <b-order-processing-icon :name="icon" :size="checked ? 16 : 18" />
            <span>
              <strong>{{ $t(title) }}</strong>
              <small v-if="!checked">{{ $t(caption) }}</small>
            </span>
            <v-icon v-if="shippingMethod === code && checked" size="16" color="primary" aria-hidden="true">check</v-icon>
            <b-order-processing-icon v-else-if="shippingMethod === code" name="selected" :size="18" class="b-order-delivery-modern__tile-mark" />
          </button>
        </div>

        <p v-if="!in_this_step && !checked" class="sd-modern-notice sd-modern-notice--compact b-order-delivery-modern__note">
          <v-icon size="16" aria-hidden="true">lock</v-icon>
          <span class="sd-modern-notice__content">{{ $t('process_center.modern.method_waiting_notice') }}</span>
        </p>
        <p v-else-if="in_this_step && splitCodUsesCourier && transportation?.transportation_services?.length" class="sd-modern-notice sd-modern-notice--compact b-order-delivery-modern__note">
          <v-icon size="16" aria-hidden="true">info_outline</v-icon>
          <span class="sd-modern-notice__content">{{ $t('process_center.modern.cod_balance_courier') }}</span>
        </p>

        <template v-if="in_this_step">
          <!-- Shipping service: pick the service, compare its rates and buy the label. -->
          <div v-if="shippingMethod === 'service'" class="b-order-delivery-modern__panel">
            <b-transportation-service-labels
              v-if="transportation"
              :key="activeTransportationService.id"
              modern
              :prominent-action="!isDeliveryActionDisabled"
              auto-calculate-rates
              :baskets="baskets"
              :transportation-service="activeTransportationService"
              :delivery-service="activeTransportationService.delivery_service"
              :shop="shop"
              :vendor="vendor"
              :transportation="transportation"
              :warehouse="warehouse"
              order-page-mode
              @add:orders="
                basket.delivery_state =
                  'SentOrder' /*Make sure change state to prevent auto get rates!*/;
                $emit('fetch-order');
              "
            >
              <template #service>
                <v-select
                  v-if="transportation_services.length > 1"
                  :model-value="activeTransportationService"
                  :items="transportation_services"
                  :aria-label="$t('process_center.modern.shipping_method_service')"
                  :menu-props="{ contentClass: 'sd-modern-select-menu' }"
                  class="b-order-delivery-modern__service-select"
                  density="compact"
                  hide-details
                  item-value="id"
                  item-title="delivery_service.name"
                  menu-icon="expand_more"
                  return-object
                  variant="outlined"
                  @update:model-value="selected_transportation_service = $event"
                >
                  <template v-slot:selection="{ internalItem: item }">
                    <v-img :src="getShopImagePath(item.raw.delivery_service.icon)" class="b-order-delivery-modern__service-icon" height="20" width="20"></v-img>
                    {{ item.raw.delivery_service.name }}
                  </template>
                  <template v-slot:item="{ internalItem: item, props }">
                    <v-list-item v-bind="props" :title="item.raw.delivery_service.name" class="text-start">
                      <template v-slot:prepend>
                        <v-img :src="getShopImagePath(item.raw.delivery_service.icon)" class="me-2" height="32" width="32"></v-img>
                      </template>
                    </v-list-item>
                  </template>
                </v-select>
                <p v-else-if="activeTransportationService.delivery_service" class="b-order-delivery-modern__service-name">
                  <v-img :src="getShopImagePath(activeTransportationService.delivery_service.icon)" class="b-order-delivery-modern__service-icon" height="20" width="20"></v-img>
                  {{ activeTransportationService.delivery_service.name }}
                </p>
              </template>
            </b-transportation-service-labels>
          </div>

          <!-- Own courier, or the only handoff when no shipping service applies. -->
          <div v-else class="b-order-delivery-modern__panel">
            <div v-if="!is_pickup && Array.isArray(transportation?.info?.user_ids) && transportation.info.user_ids.length" class="b-order-delivery-modern__people">
              <span class="b-order-delivery-modern__eyebrow">{{ $t('process_center.modern.courier_list_title') }}</span>
              <u-dense-circles-users :ids="transportation.info.user_ids" :limit="20" color="#FFA000"></u-dense-circles-users>
              <v-btn
                v-if="!isRolePanel && !modernVendorPanel"
                :to="{ name: 'BPageTransportationCouriers', params: { transportation_id: transportation.id } }"
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
                color="primary"
                variant="text"
              >
                {{ $t('order_delivery.manage_couriers') }}
              </v-btn>
            </div>
            <p class="b-order-delivery-modern__panel-text">
              {{ $t(is_pickup ? 'order_delivery.pickup_ready_action_subtitle' : hasShippingOptions ? 'process_center.modern.courier_handoff_note' : 'process_center.modern.courier_subtitle') }}
            </p>
            <div>
              <v-btn v-bind="actionProminence(!isDeliveryActionDisabled)" :disabled="isDeliveryActionDisabled" :loading="busy_sentOrder" @click="sentOrder">
                <v-icon start aria-hidden="true">{{ is_pickup ? 'storefront' : 'local_shipping' }}</v-icon>
                {{ is_pickup ? $t('order_delivery.pickup_ready_action') : $t('process_center.modern.courier_action') }}
              </v-btn>
            </div>
          </div>
        </template>

        <!-- What carried the order: identity, status, actions and progress. -->
        <delivery-timeline-transportation-order
          v-if="hasDeliveryTimeline"
          class="b-order-delivery-modern__shipment"
          modern
          compact
          :delivery-info="delivery_info"
          :shop="shop"
          :transportation-order="transportation_order"
          :fulfillment-state="basket.delivery_state"
          :deliver-at="basket.delivery_at"
          :pickup="!!is_pickup"
          :readonly="isRolePanel"
          @refresh-service="refreshDeliveryServiceOrder"
        >
          <template v-if="!isRolePanel && (modernVendorPanel ? transportation_order?.service : transportation_order?.person || transportation_order?.service || canAssignCourier)" #actions>
            <template v-if="!transportation_order.service">
              <v-btn
                v-if="transportation_order.person"
                :to="courierPageTo || { name: 'BPageTransportationCouriers', params: { transportation_id: transportation_order.transportation_id } }"
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
                color="primary"
                variant="text"
              >
                {{ courierPageTo ? $t('courier_page.order.open_courier') : $t('order_delivery.manage_couriers') }}
              </v-btn>
              <!-- Give the open job to a courier now, or move it to another one. -->
              <v-btn
                v-if="canAssignCourier"
                :prepend-icon="transportation_order.person ? 'swap_horiz' : 'person_add'"
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
                color="primary"
                variant="text"
                @click="courier_picker = true"
              >
                {{ $t(transportation_order.person ? 'courier_page.order.reassign' : 'courier_page.order.assign') }}
              </v-btn>
            </template>
            <v-btn
              v-else
              :to="{ name: modernVendorPanel ? 'VPageTransportationServiceOrders' : 'BPageTransportationServiceOrders', params: { transportation_id: transportation_order.transportation_id, service_id: transportation_order.service.id } }"
              target="_blank"
              rel="noopener noreferrer"
              class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
              color="primary"
              variant="text"
            >
              {{ $t('order_delivery.manage_service') }}
              <v-icon end aria-hidden="true">north_east</v-icon>
            </v-btn>
          </template>
          <template v-if="qrcode_value && !is_pickup && !isDelivered" #side>
            <div class="b-order-delivery-modern__qr">
              <a
                :href="qrcode_value"
                class="b-order-delivery-modern__qr-code"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="$t('process_center.modern.courier_qr_title')"
              >
                <u-qrcode :key="transportation_order.id" :options="{ width: 112, margin: 1 }" :value="qrcode_value" />
              </a>
              <div>
                <strong>{{ $t('process_center.modern.courier_qr_title') }}</strong>
                <p>{{ $t(transportation_order.service && transportation_order.track ? 'process_center.modern.courier_qr_tracking_help' : 'process_center.modern.courier_qr_help') }}</p>
                <v-btn
                  class="sd-modern-button sd-modern-button--compact sd-modern-button--inline"
                  color="primary"
                  variant="text"
                  @click="copyToClipboard(qrcode_value)"
                >
                  <v-icon start size="14" aria-hidden="true">content_copy</v-icon>
                  {{ $t('process_center.modern.courier_qr_copy') }}
                </v-btn>
              </div>
            </div>
          </template>
        </delivery-timeline-transportation-order>

        <b-transportation-courier-picker
          v-if="canAssignCourier"
          v-model="courier_picker"
          :order-code="String(getBasketOrderCode(basket))"
          :shop="shop"
          :transportation-id="transportation_order.transportation_id"
          :transportation-order="transportation_order"
          @assigned="onCourierAssigned"
        />
      </section>

      <!-- ========================================= Tracking Code & URL ========================================= -->
      <section v-if="delivery_info && !is_pickup" class="b-order-delivery-modern__section b-order-delivery-modern__section--row">
        <b-order-dashboard-tracking-details
          :key="basket.id"
          row
          :delivery-info="delivery_info"
          :editable="trackingEditable"
          @set-tracking="setTracking"
        />
      </section>

      <!-- ========================================= BILLING ========================================= -->
      <section v-if="billing" class="b-order-delivery-modern__billing b-order-delivery-modern__bill">
        <details v-if="isModernFulfillment">
          <summary>
            <span>{{ $t('process_center.payment_widget.billing_details') }}</span>
            <v-icon size="18" aria-hidden="true">expand_more</v-icon>
          </summary>
          <p v-if="!display_billing || !Object.keys(display_billing).length">—</p>
          <template v-else>
            <u-text-value-dashed v-if="typeof display_billing.business === 'boolean'">
              <template #label>{{ $t('global.commons.kind') }}</template>
              {{ $t(display_billing.business ? 'global.commons.business' : 'global.commons.personal') }}
            </u-text-value-dashed>
            <template v-for="[field, label] in [['name', 'global.commons.name'], ['country', 'global.commons.country'], ['state', 'global.commons.state'], ['address', 'global.commons.address'], ['tax_id', 'process_center.modern.fulfillment_tax_id']]" :key="field">
              <u-text-value-dashed v-if="display_billing[field]">
                <template #label>{{ $t(label) }}</template>
                <bdi>{{ field === 'country' ? getCountryName(display_billing[field]) : display_billing[field] }}</bdi>
              </u-text-value-dashed>
            </template>
          </template>
        </details>
        <s-order-bill-card v-else class="b-order-delivery-modern__bill-card" :basket="basket" :billing="display_billing">
          <template #summary="{ finalPrice }">
            <summary>
              <span>{{ $t('process_center.modern.bill_summary') }}</span>
              <u-price :amount="finalPrice" :currency="basket.currency" />
              <v-icon size="18" aria-hidden="true">expand_more</v-icon>
            </summary>
          </template>
          <template #billing-header>
            <h3 class="sd-modern-list-header b-order-delivery-modern__billing-heading">{{ $t('process_center.payment_widget.billing_details') }}</h3>
          </template>
          <!-- The receipt PDF is a shop order export: vendor and role panels have no such link. -->
          <template v-if="!isRolePanel && !modernVendorPanel" #append>
            <v-btn
              :href="window.API.GET_ORDERS_PDF(shop.id, basket.id, OrderExportPdfType.RECEIPT, 'pdf')"
              class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-delivery-modern__receipt"
              color="primary"
              variant="text"
              target="_blank"
              rel="noopener noreferrer"
            >
              <v-icon start>download</v-icon>
              {{ $t('process_center.modern.download_receipt') }}
              <v-icon end>north_east</v-icon>
            </v-btn>
          </template>
        </s-order-bill-card>
      </section>

      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ To Buyer ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
      <!-- Step 5 : Delivery to the customer > Confirmed by the customer or the transportation system -->
      <footer v-if="basket.delivery_state === PhysicalOrderStates.SentOrder.code" class="b-order-delivery-modern__footer">
        <template v-if="!dialog_received_by_customer && !dialog_returned_by_customer">
          <div class="b-order-delivery-modern__ask">
            <strong>{{ $t(is_pickup ? 'process_center.modern.pickup_question' : 'process_center.delivered_dialog.title') }}</strong>
            <p v-if="basket.auto_complete_at || (!is_pickup && !isModernFulfillment)">
              <v-icon size="14" aria-hidden="true">schedule</v-icon>
              <span :title="basket.auto_complete_at ? getLocalTimeString(basket.auto_complete_at) : undefined">
                {{ $t('global.commons.auto_complete') }}<template v-if="basket.auto_complete_at"> · {{ getFromNowString(basket.auto_complete_at) }}</template>
              </span>
              <v-tooltip v-if="!is_pickup" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true" :open-on-click="true">
                <template #activator="{ props }">
                  <v-btn v-bind="props" icon="info_outline" variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('process_center.modern.virtual_auto_complete')"></v-btn>
                </template>
                {{ $t('order_delivery.auto_complete_note') }}
              </v-tooltip>
            </p>
          </div>
          <v-btn
            v-if="!isRolePanel"
            class="sd-modern-button b-order-delivery-modern__return"
            variant="outlined"
            :disabled="(modernVendorPanel || isModernFulfillment) && (!is_current_receipt_step || busy_return)"
            @click.stop="
              accept_action = false;
              dialog_returned_by_customer = true;
            "
          >
            <v-icon start aria-hidden="true">undo</v-icon>
            {{ $t(is_pickup ? 'process_center.modern.pickup_return' : 'process_center.modern.delivery_return') }}
          </v-btn>
          <v-btn
            v-bind="actionProminence(is_current_receipt_step && !busy_toCustomer)"
            :disabled="(isRolePanel || modernVendorPanel || isModernFulfillment) && (!is_current_receipt_step || busy_toCustomer)"
            @click.stop="
              accept_action = false;
              dialog_received_by_customer = true;
            "
          >
            <v-icon start aria-hidden="true">check</v-icon>
            {{ $t(is_pickup ? 'process_center.modern.pickup_confirm' : 'process_center.modern.confirm_delivered') }}
          </v-btn>
        </template>

        <!-- The merchant ticks the statement before the receipt or the return is recorded. -->
        <template v-else>
          <label class="b-order-delivery-modern__verify">
            <input v-model="accept_action" type="checkbox" />
            <span v-if="dialog_received_by_customer">
              <strong>{{ $t(is_pickup ? 'process_center.modern.pickup_confirm_help' : 'order_delivery.verify_delivery_input.true_description') }}</strong>
              <small v-if="!is_pickup">{{ $t('process_center.delivered_dialog.message') }}</small>
            </span>
            <span v-else>
              <strong>{{ $t(is_pickup ? 'process_center.modern.pickup_return' : 'process_center.return_delivery_dialog.title') }}</strong>
              <small>{{ $t(is_pickup ? 'process_center.modern.pickup_return_help' : 'process_center.return_delivery_dialog.message') }}</small>
            </span>
          </label>
          <v-btn
            class="sd-modern-button"
            variant="text"
            @click="
              dialog_received_by_customer = false;
              dialog_returned_by_customer = false;
            "
          >
            {{ $t('global.actions.cancel') }}
          </v-btn>
          <v-btn
            v-if="dialog_received_by_customer"
            v-bind="actionProminence(is_current_receipt_step && accept_action && !busy_toCustomer)"
            :disabled="!accept_action || ((isRolePanel || modernVendorPanel || isModernFulfillment) && (!is_current_receipt_step || busy_toCustomer))"
            :loading="busy_toCustomer"
            @click="toCustomer()"
          >
            <v-icon start aria-hidden="true">check</v-icon>
            {{ $t(is_pickup ? 'process_center.modern.pickup_confirm' : 'process_center.delivered_dialog.confirm_action') }}
          </v-btn>
          <v-btn
            v-else
            v-bind="actionProminence(is_current_receipt_step && accept_action && !busy_return, 'error')"
            :class="{ 'sd-modern-button--danger': is_current_receipt_step && accept_action && !busy_return }"
            :disabled="!accept_action || ((modernVendorPanel || isModernFulfillment) && (!is_current_receipt_step || busy_return))"
            :loading="busy_return"
            @click="returnDelivery()"
          >
            <v-icon start aria-hidden="true">undo</v-icon>
            {{ $t(is_pickup ? 'process_center.modern.pickup_return' : 'process_center.return_delivery_dialog.confirm_action') }}
          </v-btn>
        </template>
      </footer>
    </div>
  </div>
  <div
    v-else
    :class="{ '-activated': in_this_step, 'widget shadow my-3 mx-1 mx-md-3': true }"
    class="text-start"
    v-bind="$attrs"
  >
    <u-widget-header
      :title="
        is_pickup
          ? $t('global.commons.pickup')
          : $t('order_delivery.title')
      "
    >
      <template #icon>
        <b-order-processing-icon
          :name="is_pickup ? 'pickup' : 'delivery'"
          class="--icon me-1"
        />
      </template>
      <template v-slot:actions>
        <img
          v-if="transportation_icon"
          :src="transportation_icon"
          height="24"
          width="24"
        />
      </template>
    </u-widget-header>

    <v-list-subheader></v-list-subheader>

    <div class="text-start">
      <div v-if="has_eta_date && delivery_info.date">
        <div>
          {{
            is_pickup
              ? `${$t("global.commons.pickup")} · ${$t(
                  "global.commons.time",
                )}`
              : "The customer chooses a time to receive their order."
          }}
        </div>
        <div class="inline-block">
          <span class="text-h4 font-weight-light">
            {{
              has_eta_time
                ? getLocalTimeString(delivery_info.date)
                : getLocalDateString(delivery_info.date)
            }}
          </span>
          <div class="text-end text-muted">
            ● {{ getFromNowString(delivery_info.date) }}
          </div>
        </div>

        <div class="dashed-hr my-3 mx-n5"></div>
      </div>

      <!-- Step 4 : Delivery to the courier -->

      <!-- Send by delivery person or nothing! -->

      <div>

      <div>
      <template v-if="!is_pickup">
        <h3>
          <v-icon class="me-1" color="black">looks_one</v-icon>
          {{ $t('order_delivery.option_deliver_by_courier') }}
        </h3>
        <p v-if="splitCodUsesCourier" class="my-2 text-muted">{{ $t('process_center.modern.cod_balance_courier') }}</p>
        <p v-else class="my-2 text-muted" v-html="$t('order_delivery.message')"></p>
      </template>
      <p
        v-else
        class="my-2 text-muted"
        v-html="$t('order_delivery.pickup_ready_action_subtitle')"
      ></p>

      <u-dense-circles-users
        v-if="
          !is_pickup &&
          transportation?.info?.user_ids &&
          Array.isArray(transportation.info.user_ids)
        "
        :ids="transportation.info.user_ids"
        :limit="20"
        color="#FFA000"
      ></u-dense-circles-users>

      <v-btn
        :class="{ disabled: !isActive }"
        :color="in_this_step ? 'primary' : '#000'"
        :loading="busy_sentOrder"
        :size="in_this_step && !in_send_que ? 'x-large' : undefined"
        :variant="
          in_this_step && !in_send_que
            ? 'elevated'
            : in_send_que
              ? 'flat'
              : 'outlined'
        "
        class="tnt text-start"
        rounded
        @click="sentOrder"
      >
        <v-icon v-if="checked" start>check</v-icon>
        <v-icon v-else-if="in_this_step && !in_send_que" class="blink-me" start
          >fiber_manual_record
        </v-icon>

        <div>
          {{
            is_pickup
              ? $t("order_delivery.pickup_ready_action")
              : $t('order_delivery.courier_action')
          }}
          <div class="small mt-1">
            {{
              is_pickup
                ? $t("order_delivery.pickup_ready_action_subtitle")
                : $t('order_delivery.courier_action_subtitle')
            }}
          </div>
        </div>
      </v-btn>
      </div>

      <div class="dashed-hr my-3 mx-n5"></div>

      <!-- Send by delivery service -->

      <div v-if="!isRolePanel && !noService && transportation_services?.length && !is_pickup">
        <div v-if="!IS_VENDOR_PANEL">
          <h3 class="mt-5">
            <v-icon class="me-1" color="black">looks_two</v-icon>
            {{ $t('order_delivery.option_add_to_que') }}
          </h3>
          <p
            class="my-2 text-muted"
            v-html="$t('order_delivery.message_add_to_service')"
          ></p>

          <s-dense-images-circles
            v-if="
              transportation?.info?.service_ids &&
              Array.isArray(transportation.info.service_ids)
            "
            :images="
              transportation.info.service_ids.map((k) =>
                DeliveryServiceHelper.GetDeliveryServiceIconById(k),
              )
            "
            :limit="20"
            color="#673AB7"
          ></s-dense-images-circles>

          <v-row align="center" no-gutters>
            <v-btn
              :class="{ disabled: !canAddToDeliveryQue || !isActive }"
              :size="in_this_step ? 'x-large' : undefined"
              :variant="
                in_this_step && !in_send_que
                  ? 'elevated'
                  : in_send_que
                    ? 'flat'
                    : 'outlined'
              "
              class="tnt text-start"
              color="primary"
              min-width="230"
              rounded
              @click="
                in_send_que
                  ? onDeleteLogisticSendingOrderQue(basket)
                  : onAddLogisticSendingOrderQue(basket)
              "
            >
              <v-icon start>{{ in_send_que ? "check" : "add" }}</v-icon>
              <div>
                {{
                  in_send_que
                    ? $t("order_delivery.in_que")
                    : $t("order_delivery.add_to_delivery_que_action")
                }}

                <div class="small mt-1">
                  {{
                    in_send_que
                      ? "Order is in the delivery queue."
                      : "Add the order to the delivery queue for batch shipping."
                  }}
                </div>
              </div>
            </v-btn>
            <v-spacer></v-spacer>
          </v-row>

          <div class="dashed-hr my-3 mx-n5"></div>
        </div>

        <!-- ========================================= Delivery Service ========================================= -->

        <div v-if="in_this_step && transportation_services?.length">
          <h3 class="mt-5">
            <v-icon class="me-1" color="black">looks_3</v-icon>
            {{ $t('order_delivery.option_instant_shipping') }}
          </h3>
          <div class="d-flex">
            <v-spacer></v-spacer>
            <v-select
              v-model="selected_transportation_service"
              v-intersect.quiet="autoSelectService(false)"
              :items="transportation_services"
              class="my-1"
              hide-details
              item-value="id"
              item-title="delivery_service.name"
              return-object
              rounded
              style="max-width: 230px"
              variant="solo"
            >
              <template v-slot:selection="{ internalItem: item }">
                <v-img
                  :src="getShopImagePath(item.raw.delivery_service.icon)"
                  class="me-1 flex-grow-0"
                  height="32"
                  width="32"
                ></v-img>
                {{ item.raw.delivery_service.name }}
              </template>

              <template v-slot:item="{ internalItem: item, props }">
                <v-list-item
                  v-bind="props"
                  :title="item.raw.delivery_service.name"
                  class="text-start"
                >
                  <template v-slot:prepend>
                    <v-img
                      :src="getShopImagePath(item.raw.delivery_service.icon)"
                      class="me-2"
                      height="32"
                      width="32"
                    ></v-img>
                  </template>
                </v-list-item>
              </template>
            </v-select>
          </div>
          <v-expand-transition>
            <div v-if="transportation && selected_transportation_service">
              <b-transportation-service-labels
                :key="selected_transportation_service?.id"
                :prominent-action="in_this_step && !isDeliveryActionDisabled"
                :auto-calculate-rates="in_this_step"
                :baskets="baskets"
                :transportation-service="selected_transportation_service"
                :delivery-service="
                  selected_transportation_service.delivery_service
                "
                :shop="shop"
                :vendor="vendor"
                :transportation="transportation"
                :warehouse="warehouse"
                order-page-mode
                @add:orders="
                  basket.delivery_state =
                    'SentOrder' /*Make sure change state to prevent auto get rates!*/;
                  $emit('fetch-order');
                "
              >
              </b-transportation-service-labels>
            </div>
          </v-expand-transition>
        </div>
      </div>
      </div>

      <ul v-if="!is_pickup" class="tips mt-4">
        <li v-for="item in $tm('order_delivery.checklist')" :key="item">
          {{ item }}
        </li>
      </ul>

      <v-row no-gutters>

        <v-col :md="billing ? 4 : 6" class="p-2" cols="12" sm="6">
          <!-- ========================================= ADDRESS ========================================= -->


          <s-order-receiver-info-card
            :receiver-info="receiver_info"
            :hide-avatar="is_pickup"
            :title="is_pickup ? $t('process_center.modern.pickup_address') : null"
            :user-id="is_pickup ? null : buyer ? buyer.id : basket.user_id"
          >
            <template v-slot:append-buttons>
              <v-btn
                v-if="!isRolePanel && !is_pickup"
                :loading="busy_edit"
                class="ms-1 rounded-lg"
                color="primary"
                variant="text"
                @click="
                  editAddress()
                "
              >
                <v-icon class="me-1" size="small">edit</v-icon>
                {{ $t("global.actions.edit_address") }}
              </v-btn>
            </template>
          </s-order-receiver-info-card>

          <!-- ========================================= RECEIVER ========================================= -->

          <div>
          <p class="font-weight-bold mb-2 mt-5">
            {{ $t("order_delivery.receiver") }}
          </p>

          <p class="mb-1">
            <small
              >{{ $t("global.basket_order_info_summery.receiver") }} :
            </small>
            {{
              receiver_contact.full_name ||
              receiver_contact.name ||
              $t("global.commons.guest")
            }}
          </p>

          <p v-if="receiver_contact.phone" class="mb-1">
            <small>{{ $t("global.basket_order_info_summery.phone") }} : </small>
            <span v-copy>{{ receiver_contact.phone }}</span>
            <u-button-whatsapp
              :shop="shop"
              :user="receiver_contact"
              class="ms-2"
            ></u-button-whatsapp>
          </p>

          <p class="mb-1">
            <small
              >{{ $t("global.basket_order_info_summery.reserved_date") }} :
            </small>
            <span :title="getLocalTimeString(basket.reserved_at)">{{
              getFromNowString(basket.reserved_at)
            }}</span>
          </p>
          </div>
        </v-col>
        <!-- ========================================= MAP ========================================= -->

        <v-col
          :md="billing ? 4 : 6"
          :sm="billing ? 12 : 6"
          class="p-2"
          cols="12"
        >
          <template v-if="receiver_info.location">
            <u-map-view
              v-if="$vuetify.display.smAndUp"
              v-model="receiver_info"
              :center="center"
              :marker-position="receiver_info.location"
              :zoom="15"
              class="overflow-hidden rounded-18px border"
              show-user-location
              style="width: 100%; aspect-ratio: 1; max-height: 420px"
            />
            <u-map-image
              v-else
              :location="receiver_info.location"
              class="overflow-hidden rounded-18px border"
              size="100%"
            >
            </u-map-image>
          </template>

          <div v-if="!is_pickup" class="d-flex align-center py-1 small">
            <v-icon>warehouse</v-icon>
            <div
              style="height: 2px; background-color: #111"
              class="flex-grow-1 mx-1"
            ></div>
            <b
              >{{ delivery_info?.distance }}
              {{
                delivery_info?.distance_unit
                  ? delivery_info.distance_unit
                  : distance_unit
              }}</b
            >
            <div
              style="height: 2px; background-color: #111"
              class="flex-grow-1 mx-1"
            ></div>

            <v-icon>face</v-icon>
          </div>

          <!-- =================== Preferences >  Preferred Delivery Time =================== -->
          <div v-if="delivery_info && delivery_info.custom">
            <p class="font-weight-bold mb-2 mt-5">
              {{
                is_pickup
                  ? `${$t("global.commons.pickup")} · ${$t(
                      "global.commons.time",
                    )}`
                  : $t('order_delivery.preferred_delivery_time')
              }}
            </p>

            <div v-if="has_eta_weekday && days" class="py-2">
              <small>{{ $t("global.commons.days") }}: </small>

              <v-chip
                v-for="item in days"
                :key="item.value"
                color="#fff"
                size="x-small"
                variant="flat"
                style="margin: 2px"
              >
                <v-icon v-if="item.today" color="green" size="12" start
                  >circle
                </v-icon>
                {{ $t(item.name) }}
              </v-chip>
            </div>
            <div v-if="has_eta_timeframe && time_spans" class="py-2">
              <small>{{ $t("global.commons.time") }}: </small>

              <v-chip
                v-for="item in time_spans"
                :key="item.value"
                color="#fff"
                size="x-small"
                variant="flat"
                style="margin: 2px"
              >
                <img :src="item.icon" class="me-1" width="14px" />

                {{ $t(item.name) }}
              </v-chip>
            </div>

            <div v-if="has_eta_date && delivery_info.date">
              <div>
                {{
                  has_eta_time
                    ? getLocalTimeString(delivery_info.date)
                    : getLocalDateString(delivery_info.date)
                }}
              </div>
              <small>● {{ getFromNowString(delivery_info.date) }}</small>
            </div>
          </div>
        </v-col>

        <!-- ========================================= BILLING ========================================= -->

        <v-col
          v-if="billing"
          order="first"
          class="p-2 border-end-grater-md"
          cols="12"
          md="4"
          sm="6"
        >
          <s-order-bill-card :basket="basket" :billing="display_billing"></s-order-bill-card>
        </v-col>
      </v-row>

      <!-- ========================================= Tracking Code & URL ========================================= -->
      <v-expansion-panels
        v-if="delivery_info && !is_pickup"
        v-model="track_expanded"
        class="my-3 max-width-field-large mx-auto"
      >
        <v-expansion-panel elevation="0">
          <v-expansion-panel-title>
            <span>
              <v-icon
                v-if="delivery_info.tracking_code || delivery_info.tracking_url"
                class="me-1"
                color="green"
                >check</v-icon
              >
              <v-icon v-else class="me-1">add_box</v-icon>
              {{ $t('order_delivery.tracking.title') }}
            </span>

            <v-spacer></v-spacer>

            <b v-if="delivery_info.tracking_code" class="flex-grow-0 border-start ps-2">
              {{ delivery_info.tracking_code }}
            </b>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <p class="mb-3">
              {{ $t("order_delivery.tracking.message") }}
            </p>

            <v-text-field
              v-model="tracking_code"
              :readonly="trackingReadonly || isRolePanel || !active_track"
              :label="$t('order_delivery.tracking.code')"
              append-inner-icon="location_searching"
              flat
              variant="solo-filled"
              :placeholder="active_track ? 'Enter code. e.g. ABC 100...' : 'Empty... Can not edit after delivery!'"
              :persistent-placeholder="!active_track"
            />

            <v-text-field
              v-model="tracking_url"
              :readonly="trackingReadonly || isRolePanel || !active_track"
              :label="$t('order_delivery.tracking.url')"
              append-inner-icon="link"
              flat
              variant="solo-filled"
              :rules="[GlobalRules.url()]"
              :placeholder="active_track ? 'Enter full address here. e.g. https://track...' : 'Empty... Can not edit after delivery!'"
              :persistent-placeholder="!active_track"
            />

            <div v-if="!trackingReadonly && !isRolePanel && active_track" class="widget-buttons">
              <v-btn
                :loading="busy_set_tracking"
                color="primary"
                size="x-large"
                @click="setTracking()"
              >
                <v-icon start>save</v-icon>
                {{ $t("global.actions.save") }}
              </v-btn>
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <!-- ========================================= Delivery Timeline ========================================= -->

      <section v-if="hasDeliveryTimeline">
        <v-row class="my-0" align="center">
          <v-col class="d-flex justify-center" cols="12" order-sm="2" sm="6">
            <div class="d-flex flex-column align-center border rounded-18px overflow-hidden">
              <template v-if="qrcode_value">
                <a
                  :href="qrcode_value"
                  class="d-inline-block position-relative widget-hover ma-1 mt-3 rounded-lg overflow-hidden"
                  style="line-height: 0"
                  target="_blank"
                >
                  <u-qrcode
                    :options="{ width: $vuetify.display.md ? 150 : 200 }"
                    :value="qrcode_value"
                    class="qrcode"
                  />
                  <v-avatar
                    v-if="
                      (transportation_order.service &&
                        transportation_order.track) ||
                      transportation_order.person
                    "
                    class="center-absolute avatar-gradient -thin -role"
                    color="#fff"
                    size="24"
                  >
                    <img
                      v-if="transportation_order.service"
                      :src="
                        DeliveryServiceHelper.GetDeliveryServiceIconById(
                          transportation_order.service.service_id,
                        )
                      "
                    />
                    <img
                      v-else
                      :src="getUserAvatar(transportation_order.person.user_id)"
                    />
                  </v-avatar>
                  <v-tooltip
                    activator="parent"
                    content-class="text-start"
                    :max-width="320"
                  >
                    Your courier can scan this QR code to get order information
                    and take action. Also you can track the order by scanning this
                    QR. <b>[Do not share it with customer]</b>
                  </v-tooltip>
                </a>

                <v-list-subheader>
                  <v-icon class="me-1">qr_code_scanner</v-icon>
                  Scan this QR code
                </v-list-subheader>
              </template>

              <v-btn
                v-if="!isRolePanel && transportation_order.person"
                :to="
                  IS_VENDOR_PANEL
                    ? {}
                    : courierPageTo || {
                        name: 'BPageTransportationCouriers',
                        params: {
                          transportation_id:
                            transportation_order.transportation_id,
                        },
                      }
                "
                block
                class="tnt"
                color="primary"
                variant="text"
              >
                <v-icon class="me-1" size="small">delivery_dining</v-icon>
                {{ courierPageTo ? $t("courier_page.order.open_courier") : $t("order_delivery.manage_couriers") }}
              </v-btn>
              <v-btn
                v-else-if="!isRolePanel && transportation_order.service"
                :to="
                  IS_VENDOR_PANEL
                    ? {
                        name: 'VPageTransportationServiceOrders',
                        params: {
                          transportation_id:
                            transportation_order.transportation_id,
                          service_id: transportation_order.service.id,
                        },
                      }
                    : {
                        name: 'BPageTransportationServiceOrders',
                        params: {
                          transportation_id:
                            transportation_order.transportation_id,
                          service_id: transportation_order.service.id,
                        },
                      }
                "
                block
                class="tnt"
                color="primary"
                variant="text"
              >
                <v-icon start>local_shipping</v-icon>
                {{ $t("order_delivery.manage_service") }}
              </v-btn>

              <v-btn
                v-if="qrcode_value"
                class="tnt"
                @click="copyToClipboard(qrcode_value)"
              >
                <v-icon start>content_copy</v-icon>
                Send the QR link to the courier.
              </v-btn>
            </div>
          </v-col>
          <v-col cols="12" order-sm="1" sm="6">
            <delivery-timeline-transportation-order
              v-if="transportation_order"
              :delivery-info="delivery_info"
              :shop="shop"
              :transportation-order="transportation_order"
              :readonly="isRolePanel"
              @refresh-service="refreshDeliveryServiceOrder"
            >
            </delivery-timeline-transportation-order>
          </v-col>
        </v-row>
      </section>

      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ To Buyer ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
      <!-- Step 5 : Delivery to the customer > Confirmed by the customer or the transportation system -->
      <div
        v-if="basket.delivery_state === PhysicalOrderStates.SentOrder.code"
        class="pb-3"
      >
        <p
          v-if="!is_pickup"
          class="my-2 text-muted"
          v-html="$t('order_delivery.manual.message')"
        ></p>

        <div>
          <div class="rounded-btns m-2">
            <v-btn
              :disabled="isRolePanel && (!is_current_receipt_step || busy_toCustomer)"
              class="m-1"
              color="primary"
              rounded
              variant="flat"
              @click.stop="
                accept_action = false;
                dialog_received_by_customer = true;
              "
            >
              <v-icon class="mae-1">check</v-icon>
              {{
                is_pickup
                  ? $t('process_center.modern.pickup_confirm')
                  : $t('order_delivery.manual.action_received')
              }}
            </v-btn>

            <v-btn
              v-if="!isRolePanel"
              class="ma-1"
              color="#E64A19"
              rounded
              variant="flat"
              @click.stop="
                accept_action = false;
                dialog_returned_by_customer = true;
              "
            >
              <v-icon start>close</v-icon>
              {{
                is_pickup
                  ? $t('process_center.modern.pickup_return')
                  : $t('order_delivery.manual.action_returned')
              }}
            </v-btn>
          </div>

          <!-- Auto complete count down - 14 days after last updated_at -->
          <s-order-delivery-auto-complete :basket="basket"></s-order-delivery-auto-complete>
        </div>

        <p v-if="!is_pickup" class="mt-2">
          <i class="fas fa-info-circle text-primary" />
          {{ $t("order_delivery.auto_complete_note") }}
        </p>
      </div>

      <v-alert
        v-if="basket.delivery_state === PhysicalOrderStates.ToCustomer.code"
        class="mt-2"
        density="compact"
        icon="check"
        rounded="xl"
        type="success"
        variant="tonal"
      >
        <b>
          <span v-if="is_pickup">
            {{ $t("global.commons.pickup") }} ·
            {{ $t("global.commons.completed") }}
          </span>
          <span v-else v-html="$t('order_delivery.received.title')"></span>
        </b>
        <p
          :title="
            is_pickup
              ? $t('global.commons.complete_date')
              : $t('order_delivery.received.delivered_date')
          "
          class="small m-0"
        >
          <v-icon class="me-1" size="small">access_time</v-icon>

          <b> {{ getFromNowString(basket.delivery_at) }}</b>

          <span class="mx-2">●</span>
          {{ getLocalTimeString(basket.delivery_at) }}
        </p>
      </v-alert>
    </div>

    <!-- █████████████████████████ Dialog Delivery > Success █████████████████████████ -->

    <v-bottom-sheet
      v-model="dialog_received_by_customer"
      content-class="rounded-t-xl"
      max-width="98vw"
      width="640"
    >
      <v-card class="text-start" rounded="t-xl">
        <v-card-title class="text-wrap">
          <v-icon class="me-2">assignment_turned_in</v-icon>

          {{
            is_pickup
              ? $t('process_center.modern.pickup_confirm')
              : $t("process_center.delivered_dialog.title")
          }}
        </v-card-title>

        <v-card-text>
          {{
            is_pickup
              ? $t('process_center.modern.pickup_confirm_help')
              : $t("process_center.delivered_dialog.message")
          }}

          <u-smart-verify
            v-model="accept_action"
            class="my-3"
            :true-title="
              is_pickup
                ? $t('global.commons.completed')
                : $t('order_delivery.verify_delivery_input.true_title')
            "
            :true-description="
              is_pickup
                ? $t('global.commons.pickup')
                : $t('order_delivery.verify_delivery_input.true_description')
            "
          ></u-smart-verify>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons">
            <v-btn
              size="x-large"
              variant="text"
              @click="dialog_received_by_customer = false"
            >
              <v-icon start>close</v-icon>
              {{ $t("global.actions.cancel") }}
            </v-btn>

            <v-btn
              :class="{ disabled: !accept_action }"
              :disabled="isRolePanel && (!is_current_receipt_step || !accept_action || busy_toCustomer)"
              :loading="busy_toCustomer"
              color="primary"
              size="x-large"
              variant="elevated"
              @click="toCustomer()"
              prepend-icon="where_to_vote"
            >
              {{
                is_pickup
                ? $t('process_center.modern.pickup_confirm')
                  : $t("process_center.delivered_dialog.confirm_action")
              }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>

    <!-- █████████████████████████ Dialog Delivery > Failed █████████████████████████ -->

    <v-bottom-sheet
      v-if="!isRolePanel"
      v-model="dialog_returned_by_customer"
      content-class="rounded-t-xl"
      max-width="98vw"
      width="640"
    >
      <v-card class="text-start" rounded="t-xl">
        <v-card-title class="text-wrap">
          <v-icon class="me-2">assignment_return</v-icon>
          {{
            is_pickup
              ? $t('process_center.modern.pickup_return')
              : $t("process_center.return_delivery_dialog.title")
          }}
        </v-card-title>

        <v-card-text>
          {{
            is_pickup
              ? $t('process_center.modern.pickup_return_help')
              : $t("process_center.return_delivery_dialog.message")
          }}

          <u-smart-verify v-model="accept_action" class="my-3"></u-smart-verify>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons">
            <v-btn
              size="x-large"
              variant="text"
              @click="dialog_returned_by_customer = false"
            >
              <v-icon start>close</v-icon>
              {{ $t("global.actions.cancel") }}
            </v-btn>

            <v-btn
              :class="{ disabled: !accept_action }"
              :loading="busy_return"
              color="red-darken-1"
              size="x-large"
              variant="flat"
              @click="returnDelivery()"
            >
              <v-icon class="me-1">airline_stops</v-icon>

              {{
                is_pickup
                  ? $t('process_center.modern.pickup_return')
                  : $t("process_center.return_delivery_dialog.confirm_action")
              }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>
  </div>
</template>

<script lang="ts">
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import BOrderStepStatus from "../../icon/BOrderStepStatus.vue";
import BOrderDashboardTrackingDetails from "../tracking/BOrderDashboardTrackingDetails.vue";
import SOrderReceiverInfoCard from "../../../../storefront/order/receiver-info/card/SOrderReceiverInfoCard.vue";
import SOrderBillCard from "../../../../storefront/order/billing/card/SOrderBillCard.vue";
import UTextValueDashed from "../../../../ui/text/value-dashed/UTextValueDashed.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { MapHelper } from "@selldone/core-js/helper/map/MapHelper";
import SOrderDeliveryAutoComplete from "../../../../storefront/order/auto-complete/SOrderDeliveryAutoComplete.vue";
import UButtonWhatsapp from "../../../../ui/button/whatsapp/UButtonWhatsapp.vue";
import { TimeSpans } from "@selldone/core-js/enums/logistic/TimeSpans";
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import DeliveryTimelineTransportationOrder from "../../../../storefront/order/delivery/DeliveryTimelineTransportationOrder.vue";
import USmartVerify from "../../../../ui/smart/verify/USmartVerify.vue";
import { ETA } from "@selldone/core-js/enums/logistic/ETA";
import UDenseCirclesUsers from "../../../../ui/dense-circles/users/UDenseCirclesUsers.vue";
import SDenseImagesCircles from "../../../../ui/image/SDenseImagesCircles.vue";
import UMapView from "@selldone/components-vue/ui/map/view/UMapView.vue";
import UMapImage from "@selldone/components-vue/ui/map/image/UMapImage.vue";
import UMapGeoButton from "@selldone/components-vue/ui/map/geo-button/UMapGeoButton.vue";
import {
  Basket,
  DeliveryServiceHelper,
  ShopOptionsHelper,
} from "@selldone/core-js";
import BTransportationServiceLabels from "@selldone/components-vue/backoffice/transportation/service/labels/BTransportationServiceLabels.vue";
import BTransportationCourierPicker from "@selldone/components-vue/backoffice/transportation/courier/picker/BTransportationCourierPicker.vue";
import { BEventBusMixin } from "../../../../utils/events/BEventBusMixin.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import { OrderExportPdfType } from "@selldone/core-js/enums/order/OrderExportPdfType.ts";
import { VendorMemberTypes } from "@selldone/core-js/models/shop/vendor/vendor_member.model";

export default {
  name: "BOrderDashboardDelivery",
  mixins: [BEventBusMixin, DateMixin],
  components: {
    BOrderDashboardTrackingDetails,
    BOrderProcessingIcon,
    BOrderStepStatus,
    UWidgetHeader,
    UMapImage,
    UMapView,
    UMapGeoButton,
    SDenseImagesCircles,
    UDenseCirclesUsers,
    USmartVerify,
    DeliveryTimelineTransportationOrder,
    BTransportationServiceLabels,
    BTransportationCourierPicker,
    UButtonWhatsapp,
    SOrderDeliveryAutoComplete,
    SOrderBillCard,
    UTextValueDashed,
    SOrderReceiverInfoCard,
  },
  emits: [
    "confirm-send",
    "confirm-received",
    "returned-delivery",
    "refresh-delivery-order",
    "set-tracking",
    "fetch-order",
    "show-edit-address",
  ],
  props: {
    modern: { type: Boolean, default: false },
    trackingReadonly: Boolean,
    isFulfillment: { type: Boolean, default: false },
    shop: {
      require: true,
      type: Object,
    },
    vendor: {},
    basket: {
      require: true,
      type: Object,
    },

    noService: {
      default: false,
      type: Boolean,
    },
    isRolePanel: Boolean,
  },

  data: function () {
    return {
      PhysicalOrderStates: Basket.PhysicalOrderStates,
      OrderExportPdfType,

      dialog_received_by_customer: false,
      courier_picker: false,

      center: { lat: 0, lng: 0 },

      busy_sentOrder: false,
      busy_toCustomer: false,

      dialog_returned_by_customer: false,
      busy_return: false,

      //-------------------
      tracking_code: null,
      tracking_url: null,
      busy_set_tracking: false,

      track_expanded: false,

      selected_transportation_service: null,
      // Option picked in the modern card before the handoff; null opens on the shipping service.
      method_choice: null,
      ship_open: false,

      //-------------------
      busy_edit: false,

      accept_action: false,
    };
  },

  computed: {
    isModernFulfillment() {
      return this.modern && this.isFulfillment;
    },
    fulfillmentProcessingBlocked() {
      return this.isModernFulfillment && (this.basket.status !== Basket.Status.Payed.code || !!this.basket.reject);
    },
    modernVendorPanel() {
      return this.modern && !!this.IS_VENDOR_PANEL;
    },
    vendorReadOnly() {
      if (!this.modernVendorPanel) return false;
      return !this.vendor || typeof this.writeVendorAccess !== "function" ||
        !this.writeVendorAccess(this.vendor, VendorMemberTypes.VendorMemberRegionCode.ORDERS);
    },
    vendorProcessingBlocked() {
      return this.modernVendorPanel && (this.vendorReadOnly || !!this.basket.reject ||
        ![Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status));
    },
    /** 🏭 Collective marketplaces (the default mode) receive vendor packages at their own warehouse. */
    vendorCollective() {
      return this.modernVendorPanel && this.shop.marketplace?.mode !== "Direct";
    },
    DeliveryServiceHelper() {
      return DeliveryServiceHelper;
    },

    // ━━━━━━━━━━━━━━━━━━━━━━ Modern card (shop, fulfillment, role) ━━━━━━━━━━━━━━━━━━━━━━
    isDelivered() {
      return this.basket.delivery_state === Basket.PhysicalOrderStates.ToCustomer.code;
    },
    deliveryStepStatus() {
      if (this.basket.reject || ![Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status)) return null;
      if (this.isDelivered) return "complete";
      if (this.modernVendorPanel ? this.vendorReadOnly : !this.isRolePanel && !this.writeShopAccess?.("ORDERS")) return null;
      const canSend = this.in_this_step && !this.isDeliveryActionDisabled;
      const canConfirmReceipt = this.is_current_receipt_step && !this.busy_toCustomer && !this.busy_return;
      return canSend || canConfirmReceipt ? "active" : null;
    },
    deliveryStatus() {
      const [tone, label, pickupLabel, subtitle] = this.isDelivered
        ? ["success", "global.commons.delivered", "process_center.modern.shipping_pickup_collected", "process_center.modern.delivery_subtitle_delivered"]
        : this.checked
          ? ["warning", "process_center.modern.shipping_in_progress", "process_center.modern.shipping_pickup_ready", "process_center.modern.delivery_subtitle_sent"]
          : this.in_this_step
            ? ["warning", "process_center.modern.delivery_status_ready", "process_center.modern.shipping_waiting_pickup_ready", "process_center.modern.delivery_subtitle"]
            : ["warning", "process_center.modern.delivery_pending", "process_center.modern.delivery_pending", "process_center.modern.delivery_subtitle_waiting"];
      return {
        tone,
        label: this.is_pickup ? pickupLabel : label,
        subtitle: this.is_pickup
          ? "process_center.modern.pickup_subtitle"
          : this.isModernFulfillment ? "process_center.modern.fulfillment_delivery_subtitle" : subtitle,
      };
    },
    // Shipping services and the queue belong to the shop; role and fulfillment panels only hand over.
    hasShippingOptions() {
      return !this.isRolePanel && !this.noService && !this.is_pickup && !!this.transportation_services?.length;
    },
    // After the handoff the transportation order records the method; before it, the merchant's pick.
    shippingMethod() {
      if (this.checked) return this.transportation_order?.service ? "service" : "courier";
      if (!this.in_this_step) return null;
      // A vendor who cannot act gets no service panel: it looks up carrier rates on its own.
      if (!this.hasShippingOptions || this.vendorProcessingBlocked) return "courier";
      return this.method_choice ?? "service";
    },
    activeTransportationService() {
      return this.selected_transportation_service ?? this.transportation_services?.[0] ?? null;
    },
    contactName() {
      return this.receiver_contact.full_name || this.receiver_contact.name || null;
    },
    shipToName() {
      return (!this.is_pickup && this.receiver_info.name) || this.contactName;
    },
    shipToRegion() {
      const info = this.receiver_info;
      return [
        [info.city, info.state, info.postal].filter(Boolean).join(", "),
        info.country && this.getCountryName(info.country),
      ].filter(Boolean).join(" · ");
    },
    shipToLine() {
      return [
        this.shipToName,
        this.is_pickup ? this.pickupAddress : this.receiver_info.address || this.shipToRegion,
      ].filter(Boolean).join(" · ");
    },
    deliveryTypeLabel() {
      const type = ShopTransportations[this.transportation_type];
      return this.transportation?.title || (type ? this.$t(type.name) : null);
    },
    packageSummary() {
      const info = this.delivery_info;
      const size = ["width", "length", "height"].map((side) => info?.volume?.[side]);
      return [
        info?.weight ? `${info.weight} ${ShopOptionsHelper.GetMassUnit(this.shop)}` : null,
        size.every(Boolean) ? `${size.join(" × ")} ${ShopOptionsHelper.GetSizeUnit(this.shop)}` : null,
      ].filter(Boolean).join(" · ");
    },

    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    has_shipping_services() {
      return (
        !this.IS_VENDOR_PANEL /*🟢 Not Vendor Panel 🟢*/ ||
        !!this.shop.marketplace?.shipping
      ); /*Marketplace enable shipping for vendors*/
    },

    warehouse() {
      return this.IS_VENDOR_PANEL ? this.vendor.warehouse : this.shop.warehouse;
    },

    baskets() {
      return [this.basket];
    },
    buyer() {
      return this.basket.buyer;
    },
    in_send_que() {
      if (this.isModernFulfillment) return false;
      const list = this.$store.getters.getOrderSendingQue;
      return list && list.some((item) => item.id === this.basket.id);
    },
    checked() {
      return [
        Basket.PhysicalOrderStates.SentOrder.code,
        Basket.PhysicalOrderStates.ToCustomer.code,
      ].includes(this.basket.delivery_state);
    },
    in_this_step() {
      return (
        this.basket.delivery_state ===
        Basket.PhysicalOrderStates.PreparingOrder.code
      );
    },
    active_track() {
      return (
        this.basket.delivery_state ===
          Basket.PhysicalOrderStates.PreparingOrder.code ||
        this.basket.delivery_state === Basket.PhysicalOrderStates.SentOrder.code
      );
    },
    trackingEditable() {
      return this.active_track && !this.trackingReadonly && !this.isRolePanel && !this.is_pickup &&
        !this.vendorProcessingBlocked && !this.fulfillmentProcessingBlocked &&
        [Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status);
    },

    isActive() {
      return (
        this.basket.delivery_state ===
        Basket.PhysicalOrderStates.PreparingOrder.code
      );
    },
    isDeliveryActionDisabled() {
      return this.fulfillmentProcessingBlocked || this.vendorProcessingBlocked || this.busy_sentOrder || !this.isActive || !!this.basket.reject ||
        ![Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status);
    },
    is_current_receipt_step() {
      return !this.fulfillmentProcessingBlocked && !this.vendorProcessingBlocked && this.basket.delivery_state === Basket.PhysicalOrderStates.SentOrder.code &&
        !this.basket.reject && [Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status);
    },
    canAddToDeliveryQue() {
      return (
        this.basket.delivery_state !==
        Basket.PhysicalOrderStates.ToCustomer.code
      );
    },

    receiver_info() {
      return this.basket.receiver_info
        ? this.basket.receiver_info
        : {} /*Fix bug when seller disable ask for shipping address*/;
    },

    receiver_contact() {
      if (this.is_pickup) {
        const customer = this.basket.customer || {};
        const buyer = this.buyer || {};
        const user = this.basket.user || {};
        return {
          full_name:
            customer.full_name || buyer.full_name || user.full_name || null,
          name: customer.name || buyer.name || user.name || null,
          phone: customer.phone || buyer.phone || user.phone || null,
        };
      }
      return {
        ...this.receiver_info,
        name:
          this.receiver_info.full_name ||
          this.buyer?.name ||
          this.receiver_info.name,
      };
    },

    delivery_info() {
      return this.basket.delivery_info;
    },
    time_spans() {
      if (!this.delivery_info || !this.delivery_info.time_spans) return null;
      let out = [];

      this.delivery_info.time_spans.forEach((time_span) => {
        out.push(TimeSpans[time_span]);
      });
      return out;
    },
    days() {
      if (!this.delivery_info || !this.delivery_info.days) return null;

      let out = [];
      const d = new Date();
      this.delivery_info.days.forEach((day) => {
        const it = WeekDays[day];
        if (it.day === d.getDay()) it.today = true;
        out.push(it);
      });
      return out;
    },

    is_pickup() {
      return (
        this.delivery_info &&
        this.delivery_info.type === ShopTransportations.Pickup.code
      );
    },

    pickupAddress() {
      const receiver = this.receiver_info;
      if (!this.is_pickup || typeof receiver.address !== "string" || !receiver.address.trim()) return null;
      return [MapHelper.GenerateFullAddressFromMapInfo(receiver), receiver.postal].filter(Boolean).join(", ");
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

    transportation_order() {
      return this.basket.transportation_order;
    },

    /** The courier's own page and the courier picker live in the shop dashboard only. */
    courierPageAvailable() {
      return !this.isRolePanel && !this.vendor && "$router" in this && !!this.$router?.hasRoute?.("BPageTransportationCourierDashboard");
    },
    courierPageTo() {
      const order = this.transportation_order;
      if (!this.courierPageAvailable || !order?.person?.id) return null;
      return { name: "BPageTransportationCourierDashboard", params: { transportation_id: order.transportation_id, person_id: order.person.id } };
    },
    /** An open job of your own couriers (not a shipping service) can be given or moved to a courier. */
    canAssignCourier() {
      const order = this.transportation_order;
      return this.courierPageAvailable && !this.is_pickup && !!order?.id && !order.service && !order.service_id && order.status === "PENDING";
    },

    hasDeliveryTimeline() {
      if (this.transportation_order && !this.is_pickup) return true;
      return this.modern && !!this.delivery_info && !this.basket.reject && [
        Basket.PhysicalOrderStates.SentOrder.code,
        Basket.PhysicalOrderStates.ToCustomer.code,
      ].includes(this.basket.delivery_state);
    },

    qrcode_value() {
      if (!this.transportation_order) return null;

      if (this.transportation_order.service && this.transportation_order.track)
        return this.transportation_order.track;

      return this.transportation_order.secure_url;
    },

    transportations() {
      if (this.vendor) return this.vendor.transportations;
      return this.shop.transportations;
    },

    transportation_type() {
      if (!this.basket.delivery_info) return null;
      return this.basket.delivery_info.type;
    },

    transportation() {
      return (
        this.transportations &&
        this.transportations.find(
          (transportation) => transportation.type === this.transportation_type,
        )
      );
    },

    /*   delivery_services_id() {
         return this.transportation && this.transportation.info
           ? this.transportation.info.service_ids
           : [];
       },*/

    transportation_icon() {
      if (
        !this.transportation_type ||
        !ShopTransportations[this.transportation_type]
      )
        return null;
      return ShopTransportations[this.transportation_type].icon;
    },

    splitCodUsesCourier() {
      return !this.is_pickup && !!this.basket.cod_deposit && !this.checked && this.basket.status !== Basket.Status.Payed.code;
    },

    transportation_services() {
      return this.splitCodUsesCourier ? [] : this.transportation?.transportation_services;

      /*   if (!this.shop.delivery_services) return [];
         return this.shop.delivery_services.filter((i) =>
           this.delivery_services_id.includes(i.id),
         );*/
    },

    has_eta_weekday() {
      return [ETA.weekday_timeframe.code, ETA.weekday.code].includes(
        this.transportation?.eta,
      );
    },
    has_eta_timeframe() {
      return [ETA.weekday_timeframe.code, ETA.timeframe.code].includes(
        this.transportation?.eta,
      );
    },

    has_eta_date() {
      return [ETA.date_time.code, ETA.date.code].includes(
        this.transportation?.eta,
      );
    },
    has_eta_time() {
      return [ETA.date_time.code].includes(this.transportation?.eta);
    },
    has_requested_time() {
      return !!((this.has_eta_date && this.delivery_info?.date) ||
        (this.delivery_info?.custom && ((this.has_eta_weekday && this.days?.length) ||
          (this.has_eta_timeframe && this.time_spans?.length))));
    },

    distance_unit() {
      return ShopOptionsHelper.GetDistanceUnit(this.shop);
    },
  },

  watch: {
    "basket.id"() {
      this.accept_action = false;
      this.method_choice = null;
    },
    "basket.delivery_state"() {
      this.accept_action = false;
    },
    vendorReadOnly(readonly) {
      if (!readonly) return;
      this.accept_action = false;
      this.dialog_received_by_customer = false;
      this.dialog_returned_by_customer = false;
    },
    transportation_services() {
      this.autoSelectService(true);
    },
  },

  methods: {
    // The server answers with the job and its new courier; the order reloads for the timeline.
    onCourierAssigned(person, order) {
      Object.assign(this.transportation_order, order || {}, { person_id: person?.id ?? null, person });
      this.$emit("fetch-order");
    },
    // One X-large primary for the action that can run now; any other state is the standard outlined button.
    actionProminence(active, color = "primary") {
      return active
        ? { class: "sd-modern-button sd-modern-button--x-large", color, size: "x-large", variant: "flat" }
        : { class: "sd-modern-button", variant: "outlined" };
    },

    sentOrder() {
      if ((this.modern || this.isRolePanel) && this.isDeliveryActionDisabled) return;
      this.busy_sentOrder = true;

      this.$emit("confirm-send", {
        callback: () => {
          this.busy_sentOrder = false;
          // Remove from delivery service que:
          if (!this.isRolePanel && !this.modernVendorPanel && !this.isModernFulfillment) this.onDeleteLogisticSendingOrderQue(this.basket);
        },
      });
    },

    toCustomer() {
      if (this.isModernFulfillment && (!this.is_current_receipt_step || !this.accept_action || this.busy_toCustomer)) return;
      if (this.modernVendorPanel && (this.vendorProcessingBlocked || !this.is_current_receipt_step || !this.accept_action || this.busy_toCustomer)) return;
      if (this.isRolePanel && (!this.is_current_receipt_step || !this.accept_action || this.busy_toCustomer)) return;
      this.busy_toCustomer = true;

      this.$emit("confirm-received", {
        callback: () => {
          this.busy_toCustomer = false;
          this.dialog_received_by_customer = false;
        },
      });
    },
    returnDelivery() {
      // Role delivery supports handoff and verified receipt, not shop operations.
      if (this.isRolePanel) return;
      if (this.isModernFulfillment && (!this.is_current_receipt_step || !this.accept_action || this.busy_return)) return;
      if (this.modernVendorPanel && (this.vendorProcessingBlocked || !this.is_current_receipt_step || !this.accept_action || this.busy_return)) return;
      this.busy_return = true;

      this.$emit("returned-delivery", {
        callback: () => {
          this.busy_return = false;
          this.dialog_returned_by_customer = false;
        },
      });
    },

    refreshDeliveryServiceOrder(callback) {
      if (this.isRolePanel || this.vendorProcessingBlocked) return;
      this.$emit("refresh-delivery-order", { callback });
    },

    setTracking(details?) {
      if (this.trackingReadonly || this.isRolePanel || !this.active_track || (this.modern && !this.trackingEditable)) {
        details?.callback(false);
        return;
      }
      if (details) {
        this.$emit("set-tracking", details);
        return;
      }
      if (this.busy_set_tracking) return;
      this.busy_set_tracking = true;
      this.$emit("set-tracking", {
        tracking_code: this.tracking_code,
        tracking_url: this.tracking_url,
        callback: (success: boolean) => {
          this.busy_set_tracking = false;
          if (success) {
            this.track_expanded = false;
          }
        },
      });
    },

    editAddress() {
      // Fulfillments have no receiver-update endpoint; their ID must not reach the retail-order API.
      if (this.isModernFulfillment) return;
      if (this.isRolePanel || this.vendorProcessingBlocked) return;
      this.$emit('show-edit-address', (busy) => (this.busy_edit = busy));
    },

    autoSelectService(force) {
      if (
        this.isModernFulfillment ||
        this.isRolePanel ||
        this.vendorProcessingBlocked ||
        (this.selected_transportation_service && !force) ||
        !this.in_this_step ||
        !this.transportation_services?.length
      )
        return;

      this.selected_transportation_service = this.transportation_services[0];
    },
  },
  created() {
    Object.assign(this.center, this.receiver_info.location);

    if (this.delivery_info) {
      this.tracking_code = this.delivery_info.tracking_code;
      this.tracking_url = this.delivery_info.tracking_url;
    }
  },
};
</script>

<style lang="scss" scoped>
.b-order-delivery-modern {
  --order-delivery-inset: 20px;
  &.sd-modern-widget { padding: 20px var(--order-delivery-inset); margin-block-end: 18px; border-radius: 16px; font-family: inherit; font-size: 13px; line-height: 1.5; }

  &.disabled { opacity: 1 !important; }
  &__header { margin-block-end: 0; }
  &__header :deep(h2) { font-family: inherit; font-size: 18px; font-weight: 500; line-height: 24px; }
  &__subtitle { display: flex; align-items: center; gap: 4px; margin: 4px 0 0; font-size: 13px; line-height: 19px; }
  &__help { pointer-events: auto; }
  &__body { display: flex; flex-direction: column; container: order-delivery / inline-size; }
  &__bill-card :deep(.s--value-dashed > small) { font-size: 12px; font-weight: 400; }
  &__billing :deep(b) { font-weight: 500 !important; }
  &__billing :deep(.text-success) { color: inherit !important; font-size: 13px !important; font-weight: 500 !important; }
  &__billing { grid-column: 1 / -1; border-block-start: 1px solid var(--sd-modern-border); }
  &__billing :deep(summary) {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    list-style: none;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    line-height: 19px;
  }
  &__billing :deep(summary::-webkit-details-marker) { display: none; }
  &__billing :deep(summary > span:first-child) { margin-inline-end: auto; }
  &__billing :deep(summary > .v-icon) { color: var(--sd-modern-muted); }
  &__billing :deep(details[open]) { padding-block-end: 16px; }
  &__billing :deep(details[open] > summary > .v-icon) { rotate: 180deg; }
  &__billing :deep(summary:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; border-radius: 6px; }
  &__bill-card :deep(> b) { display: none !important; }
  &__bill-card :deep(.s--value-dashed) { padding-block: 4px; gap: 12px; }
  &__billing-heading { border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 14px; margin: 14px 0 8px; }
  &__receipt { margin-block-start: 12px; }
  &__service-select :deep(.v-field__input) { font-family: inherit; font-size: 13px; line-height: 20px; }
  @media (max-width: 600px) {
    --order-delivery-inset: 13px;
    &.sd-modern-widget { padding-block: 17px; }
    &__service-select :deep(.v-field__input) { font-size: 16px; }
  }
}

// Modern card of the shop, fulfillment, role and vendor panels.
.b-order-delivery-modern {
  &__status { margin-inline-start: auto; white-space: nowrap; }
  &__eyebrow { display: flex; align-items: center; gap: 4px; margin: 0; color: var(--sd-modern-muted); font-family: inherit; font-size: 10px; font-weight: 400; line-height: 15px; letter-spacing: 0.65px; text-transform: uppercase; }
  &__section { margin-block-start: 16px; padding-block-start: 16px; border-block-start: 1px solid var(--sd-modern-border); }
  &__section--row { padding-block-start: 10px; }
  &__banner { display: flex; align-items: flex-start; gap: 10px; margin-block-start: 14px; padding: 12px 14px; border-radius: 12px; background: var(--sd-modern-inset); }
  &__banner > .v-icon { margin-block-start: 1px; }
  &__banner strong { display: block; font-size: 14px; font-weight: 500; line-height: 20px; }
  &__banner p { margin: 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }

  // Destination
  &__ship:is(details) { padding-block-start: 6px; }
  // Keep the summary centered between the existing dividers without increasing their distance.
  &__ship:is(details:not([open])):has(+ &__section) { padding-block: 11px; }
  &__ship:is(details:not([open])) + &__section { margin-block-start: 0; }
  &__ship > summary { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-height: 44px; list-style: none; cursor: pointer; font-size: 13px; line-height: 20px; }
  &__ship > summary::-webkit-details-marker { display: none; }
  &__ship > summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; border-radius: 6px; }
  &__ship > summary > strong { font-weight: 500; }
  &__ship > summary > bdi { flex: 1 1 260px; min-width: 0; overflow-wrap: anywhere; }
  &__ship > summary > span { display: inline-flex; align-items: center; gap: 4px; color: rgb(var(--v-theme-primary)); font-size: 12px; font-weight: 500; line-height: 17px; }
  &__ship[open] > summary { margin-block-end: 8px; }
  &__ship[open] > summary > span > .v-icon { rotate: 180deg; }
  &__ship-grid { display: flex; flex-wrap: wrap; gap: 16px 24px; }
  &__ship-main { flex: 1 1 380px; min-width: 0; }
  &__ship-map { flex: 1 1 300px; max-width: 420px; min-width: 0; }
  &__ship-grid--pickup > * { flex-basis: 260px; }
  &__ship-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 32px; }
  &__person { display: flex; align-items: flex-start; gap: 12px; margin-block-start: 4px; }
  &__person > .v-avatar { flex: none; }
  &__avatar { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid var(--sd-modern-border); border-radius: 50%; background: var(--sd-modern-inset); color: var(--sd-modern-muted); }
  &__avatar--place { border-radius: 10px; color: inherit; }
  &__person-body { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
  &__person-body p { margin: 0; }
  &__name { font-size: 15px; font-weight: 500; line-height: 22px; }
  &__address { font-size: 14px; line-height: 21px; }
  &__muted { color: var(--sd-modern-muted); font-size: 13px; line-height: 20px; }
  &__muted > span + span::before { content: "·"; margin-inline: 6px; }
  &__muted a { color: inherit; text-underline-offset: 3px; }
  &__phone { --sd-modern-icon-button-size: 32px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block-start: 8px; font-size: 13px; line-height: 20px; }
  &__phone > :first-child { margin-inline-end: 4px; }
  &__note { margin: 12px 0 0; padding: 10px 12px; font-size: 13px; line-height: 19px; }
  &__map-tile { position: relative; height: 148px; margin: 0; overflow: hidden; border: 1px solid var(--sd-modern-border); border-radius: 12px; background: var(--sd-modern-inset); }
  &__map-tile--empty { display: flex; align-items: center; gap: 8px; height: auto; padding: 12px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__map-view { width: 100%; height: 100%; }
  &__map-view--image :deep(img) { object-fit: cover; }
  // The map keeps its own controls in physical corners in every direction (zoom top right, logo bottom left),
  // so both overlays take the free top-left corner. The navigation button renders from a multi-root component
  // and is reached through the tile.
  &__map-tile :deep(.b-order-delivery-modern__navigate) { position: absolute; top: 8px; left: 8px; z-index: 2; border: 1px solid var(--sd-modern-border); background: rgb(var(--v-theme-surface)); }
  &__distance-pill { position: absolute; top: 48px; left: 8px; z-index: 2; display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border: 1px solid var(--sd-modern-border); border-radius: 8px; background: rgb(var(--v-theme-surface)); font-size: 12px; line-height: 18px; }
  &__facts { display: flex; flex-wrap: wrap; gap: 12px 24px; margin: 16px 0 0; padding-block-start: 14px; border-block-start: 1px solid var(--sd-modern-border); }
  &__facts > div { flex: 1 1 150px; min-width: 0; }
  &__facts dt { min-height: 28px; }
  &__facts dd { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; overflow-wrap: anywhere; }
  &__facts dd small { color: var(--sd-modern-muted); font-size: 12px; font-weight: 400; }
  &__fact-empty { color: var(--sd-modern-muted); font-weight: 400; }
  &__choices { display: inline-flex; flex-wrap: wrap; gap: 2px 10px; }
  &__choices > span { display: inline-flex; align-items: center; gap: 4px; }

  // Handoff
  &__method-head { display: flex; align-items: center; gap: 6px; min-height: 28px; }
  &__lock-hint { display: inline-flex; align-items: center; gap: 6px; margin-inline-start: auto; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__tiles { display: flex; flex-wrap: wrap; gap: 4px; margin-block-start: 8px; padding: 4px; border-radius: 14px; background: rgba(var(--v-theme-on-surface), 0.055); }
  &__tile { flex: 1 1 220px; display: flex; align-items: center; gap: 10px; box-sizing: border-box; min-height: 60px; padding: 10px 12px; border: 0; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  &__tile > span { flex: 1 1 auto; min-width: 0; }
  &__tile strong { display: block; font-size: 14px; font-weight: 500; line-height: 20px; }
  &__tile small { display: block; color: var(--sd-modern-muted); font-size: 12px; line-height: 17px; }
  &__tile:hover:not(:disabled, &--selected) { background: rgba(var(--v-theme-on-surface), 0.04); }
  &__tile:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }
  &__tile:disabled { color: var(--sd-modern-muted); cursor: default; }
  &__tile--selected { background: rgb(var(--v-theme-surface)); box-shadow: 0 1px 2px rgba(var(--v-theme-on-surface), 0.1), 0 0 0 1px rgba(var(--v-theme-on-surface), 0.05); }
  &__tiles--locked &__tile { flex-basis: 140px; gap: 8px; min-height: 40px; padding-block: 6px; border-radius: 9px; }
  &__tiles--locked &__tile strong { font-size: 13px; font-weight: 400; line-height: 19px; }
  &__tiles--locked &__tile--selected { color: inherit; }
  &__tiles--locked &__tile--selected strong { font-weight: 500; }
  &__panel { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; margin-block-start: 14px; }
  &__panel > :deep(.b-transportation-labels-modern) { align-self: stretch; }
  &__panel-text { margin: 0; max-width: 640px; color: var(--sd-modern-muted); font-size: 13px; line-height: 20px; }
  &__people { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
  &__people > &__eyebrow { flex-basis: 100%; }
  &__tile-mark { color: rgb(var(--v-theme-primary)); }
  // Service picker: a 42px bordered control beside the pickup origin (rendered inside the rates list header).
  &__service-select { margin-block-start: 4px; }
  &__service-select :deep(.v-field) { --v-input-control-height: 42px; --v-field-padding-start: 12px; --v-field-padding-end: 10px; --v-field-input-padding-top: 9px; --v-field-input-padding-bottom: 9px; border-radius: 9px; }
  &__service-select :deep(.v-field__outline) { --v-field-border-opacity: 0.2; }
  &__service-select :deep(.v-field__input) { align-items: center; min-height: 42px; font-size: 14px; font-weight: 500; line-height: 20px; }
  &__service-name { display: flex; align-items: center; min-height: 42px; margin: 4px 0 0; font-size: 14px; font-weight: 500; line-height: 20px; }
  &__service-icon { flex: none; margin-inline-end: 8px; border-radius: 6px; }
  &__shipment { margin-block-start: 14px; }
  // The code sits above its text: the rail is narrow, so the text gets the full width and the code stays easy to scan.
  &__qr { display: flex; flex-direction: column; align-items: center; gap: 10px; box-sizing: border-box; padding: 14px 12px 8px; border: 1px solid var(--sd-modern-border); border-radius: 12px; text-align: center; }
  &__qr-code { flex: none; line-height: 0; }
  &__qr-code:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  &__qr > div { min-width: 0; }
  &__qr strong { display: block; font-size: 13px; font-weight: 500; line-height: 19px; }
  &__qr p { margin: 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  // The copy label wraps instead of clipping in the narrow rail.
  &__qr .v-btn { height: auto; min-height: 32px; }
  &__qr .v-btn :deep(.v-btn__content) { white-space: normal; }

  // Bill and the receipt question
  &__bill { margin-block-start: 10px; }
  &__footer { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; margin: 0 calc(-1 * var(--order-delivery-inset)) -20px; padding: 16px var(--order-delivery-inset); border-block-start: 1px solid var(--sd-modern-border); border-radius: 0 0 15px 15px; background: var(--sd-modern-inset); }
  &--embedded &__footer { margin: 16px 0 0; padding: 14px; border: 1px solid var(--sd-modern-border); border-radius: 12px; }
  &__ask, &__verify { flex: 1 1 300px; min-width: 0; }
  &__ask strong, &__verify strong { display: block; font-size: 14px; font-weight: 500; line-height: 20px; }
  &__ask p { display: flex; align-items: center; gap: 6px; margin: 2px 0 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__verify { display: flex; align-items: center; gap: 12px; margin: 0; cursor: pointer; }
  &__verify input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: rgb(var(--v-theme-primary)); }
  &__verify small { display: block; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  // Same darkened error ink as the shared danger button, on the standard outlined surface.
  &__return.v-btn:not(.v-btn--disabled) { color: color-mix(in srgb, rgb(var(--v-theme-error)) 80%, #000); }

  @media (max-width: 600px) {
    &__footer { margin-block-end: -17px; }
    &--embedded &__footer { margin-block-end: 0; }
    &__footer > .v-btn { flex: 1 1 auto; }
  }
}
// Persian and Arabic script joins letters, so the caption spacing is dropped there.
.v-locale--is-rtl .b-order-delivery-modern__eyebrow { font-size: 11px; letter-spacing: 0; }
</style>
