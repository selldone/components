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
  <component
    :is="modern ? 'div' : 'v-timeline'"
    class="s--delivery-timeline"
    :class="{ 's--delivery-timeline--modern': modern, 's--delivery-timeline--compact': modern && compact }"
    v-bind="modern ? {} : { density: 'compact', lineColor: '#000' }"
  >
    <!-- Compact: one shipment summary (who carries it, its actions) above the steps. -->
    <div
      v-if="modern && compact"
      class="s--delivery-timeline__layout"
      :class="{ 's--delivery-timeline__layout--with-side': $slots.side && shipmentEvents.length }"
    >
      <div v-if="shipmentEvents.length" class="s--delivery-timeline__summary">
        <div v-if="!pickup && fulfillmentMethodLabel" class="s--delivery-timeline__carrier">
          <v-avatar v-if="(service || deliveryService) && deliveryService?.icon" size="40" rounded="lg" class="s--delivery-timeline__tile">
            <v-img :src="getShopImagePath(deliveryService.icon)" alt="" />
          </v-avatar>
          <v-avatar v-else-if="!service && !deliveryService && person?.user_id" size="40">
            <img :src="getUserAvatar(person.user_id)" alt="" />
          </v-avatar>
          <span v-else class="s--delivery-timeline__tile">
            <v-icon size="18" aria-hidden="true">{{ service || deliveryService ? 'local_shipping' : person ? 'delivery_dining' : 'storefront' }}</v-icon>
          </span>
          <div class="s--delivery-timeline__carrier-body">
            <div class="s--delivery-timeline__carrier-heading">
              <strong>{{ carrierName }}</strong>
              <span v-if="shipmentState" class="sd-modern-status sd-modern-status--plain">
                <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + shipmentState.tone" aria-hidden="true"></span>
                {{ $t(shipmentState.label) }}
              </span>
              <v-chip v-if="(service && !service.livemode) || (rate && !rate.live)" color="amber" size="x-small" variant="tonal">{{ $t('global.commons.debug') }}</v-chip>
            </div>
            <p class="s--delivery-timeline__description s--delivery-timeline__carrier-meta">
              <span v-if="carrierName !== $t(fulfillmentMethodLabel)">{{ $t(fulfillmentMethodLabel) }}</span>
              <span v-if="rate?.provider && rate.provider !== carrierName">{{ rate.provider }}</span>
              <span v-if="rateDuration">{{ rateDuration }}</span>
              <u-price v-if="rate?.currency_local && rate.amount_local != null" :amount="rate.amount_local" :currency="rate.currency_local" />
            </p>
          </div>
        </div>
        <div v-if="!pickup && (service?.enable === false || person?.enable === false)" class="s--delivery-timeline__warning">
          <span v-if="service?.enable === false">
            <v-icon color="error" size="16" aria-hidden="true">error_outline</v-icon>
            {{ $t('process_center.modern.shipping_service_disabled') }}
          </span>
          <span v-if="person?.enable === false">
            <v-icon color="error" size="16" aria-hidden="true">error_outline</v-icon>
            {{ $t('process_center.modern.shipping_courier_disabled') }}
          </span>
        </div>
        <div v-if="!pickup && ((!readonly && (deliveryService || service)) || trackingLink || labelLink || person?.user?.phone || $slots.actions)" class="s--delivery-timeline__actions">
          <v-btn v-if="trackingLink" :href="trackingLink" target="_blank" rel="noopener noreferrer" color="primary" variant="outlined" class="sd-modern-button sd-modern-button--small">
            {{ $t('process_center.modern.shipping_track') }}
            <v-icon end aria-hidden="true">north_east</v-icon>
          </v-btn>
          <v-btn v-if="person?.user?.phone" :href="`tel:${person.user.phone}`" color="primary" variant="outlined" class="sd-modern-button sd-modern-button--small">
            <v-icon start aria-hidden="true">phone</v-icon>
            {{ $t('process_center.modern.shipping_call_courier') }}
          </v-btn>
          <v-btn v-if="labelLink" :href="labelLink" target="_blank" rel="noopener noreferrer" variant="outlined" class="sd-modern-button sd-modern-button--small">
            <v-icon start aria-hidden="true">download</v-icon>
            {{ $t('global.commons.label') }}
            <v-icon end aria-hidden="true">north_east</v-icon>
          </v-btn>
          <v-btn v-if="!readonly && (deliveryService || service)" :loading="busy" variant="outlined" class="s--delivery-timeline__provider-check sd-modern-button sd-modern-button--small" @click="refreshService">
            <v-icon start aria-hidden="true">refresh</v-icon>
            {{ $t('process_center.modern.shipping_check_updates') }}
          </v-btn>
          <slot name="actions" />
        </div>
        <ol class="s--delivery-timeline__events" :class="{ 's--delivery-timeline__events--across': !$slots.side }">
          <li
            v-for="(event, index) in shipmentEvents"
            :key="event.key"
            class="s--delivery-timeline__step"
            :class="{
              's--delivery-timeline__step--future': event.future,
              's--delivery-timeline__step--current': event.current,
            }"
            :aria-current="event.current ? 'step' : undefined"
          >
            <span class="s--delivery-timeline__step-track">
              <span class="s--delivery-timeline__mark" :class="event.tone && 's--delivery-timeline__mark--' + event.tone">
                <b-order-processing-icon :name="stepIcon(event.key)" :size="18" />
              </span>
              <span v-if="index < shipmentEvents.length - 1" class="s--delivery-timeline__connector" aria-hidden="true"></span>
            </span>
            <div class="s--delivery-timeline__step-body">
              <strong>{{ $t(event.label) }}</strong>
              <time v-if="event.isoDate" :datetime="event.isoDate" :title="getFromNowString(event.date)">{{ getLocalTimeString(event.date) }}</time>
              <span v-else-if="event.future" class="s--delivery-timeline__step-note">{{ $t('process_center.modern.shipping_upcoming') }}</span>
              <span v-if="event.key === 'delivered' && deliveryDuration" class="s--delivery-timeline__step-note">{{ $t('global.commons.duration') }} · {{ deliveryDuration }}</span>
              <span v-if="!pickup && event.current && scheduledDate" class="s--delivery-timeline__step-note">
                {{ $t('process_center.modern.shipping_scheduled_pickup') }} ·
                <time :datetime="scheduledDate">{{ getLocalTimeString(scheduledAt) }}</time>
              </span>
            </div>
          </li>
        </ol>
        <p v-if="paymentDate" class="s--delivery-timeline__description">
          {{ $t('global.commons.payment_date') }} ·
          <time :datetime="paymentDate">{{ getLocalTimeString(paymentAt) }}</time>
        </p>
        <details v-if="!pickup && carrierHistory.length" class="s--delivery-timeline__carrier-activity">
          <summary>
            <v-icon size="16" aria-hidden="true">list_alt</v-icon>
            {{ $t('process_center.modern.shipping_carrier_activity') }} · {{ carrierHistory.length }}
            <v-icon size="16" aria-hidden="true" class="s--delivery-timeline__chevron">expand_more</v-icon>
          </summary>
          <ol class="s--delivery-timeline__scans">
            <li v-for="record in carrierHistory" :key="record.key">
              <div class="s--delivery-timeline__event-heading">
                <strong>{{ record.detail || $t(record.label) }}</strong>
                <time v-if="record.isoDate" :datetime="record.isoDate">{{ getLocalTimeString(record.date) }}</time>
              </div>
              <p v-if="record.location" class="s--delivery-timeline__description">
                <flag v-if="record.location.country" :iso="record.location.country" class="me-1" />
                {{ [record.location.state, record.location.city, record.location.zip].filter(Boolean).join(', ') }}
              </p>
            </li>
          </ol>
        </details>
        <slot />
      </div>
      <slot v-else />
      <aside v-if="$slots.side" class="s--delivery-timeline__side">
        <slot name="side" />
      </aside>
    </div>
    <template v-else-if="modern">
      <header v-if="shipmentEvents.length" class="s--delivery-timeline__header">
        <h3>{{ $t(pickup ? 'process_center.modern.pickup_timeline' : 'process_center.modern.shipping_timeline') }}</h3>
        <span v-if="fulfillmentMethodLabel" class="s--delivery-timeline__description">{{ $t(fulfillmentMethodLabel) }}</span>
      </header>
      <div
        class="s--delivery-timeline__layout"
        :class="{ 's--delivery-timeline__layout--with-side': $slots.side && shipmentEvents.length }"
      >
        <ol v-if="shipmentEvents.length" class="s--delivery-timeline__events">
          <li
            v-for="event in shipmentEvents"
            :key="event.key"
            class="s--delivery-timeline__event"
            :class="{
              's--delivery-timeline__event--future': event.future,
              's--delivery-timeline__event--current': event.current,
            }"
            :aria-current="event.current ? 'step' : undefined"
          >
            <span
              class="s--delivery-timeline__mark"
              :class="event.tone && 's--delivery-timeline__mark--' + event.tone"
            >
              <v-icon size="16" aria-hidden="true">{{ event.icon }}</v-icon>
            </span>
            <div class="s--delivery-timeline__event-body">
              <div class="s--delivery-timeline__event-heading">
                <strong>{{ $t(event.label) }}</strong>
                <span v-if="event.future" class="s--delivery-timeline__upcoming">{{ $t('process_center.modern.shipping_upcoming') }}</span>
                <time v-if="event.isoDate" :datetime="event.isoDate" :title="getFromNowString(event.date)">
                  {{ getLocalTimeString(event.date) }}
                </time>
              </div>
              <p v-if="event.description" class="s--delivery-timeline__description">{{ $t(event.description) }}</p>
              <p v-if="event.key === 'delivered' && deliveryDuration" class="s--delivery-timeline__description">
                {{ $t('global.commons.duration') }} · {{ deliveryDuration }}
              </p>

              <div v-if="event.context" class="s--delivery-timeline__context">
                <div v-if="!pickup && (service || deliveryService)" class="s--delivery-timeline__identity">
                  <v-avatar v-if="deliveryService?.icon" size="24">
                    <v-img :src="getShopImagePath(deliveryService.icon)" alt="" />
                  </v-avatar>
                  <v-icon v-else size="18" aria-hidden="true">local_shipping</v-icon>
                  <strong>{{ deliveryService?.name || rate?.provider || $t(fulfillmentMethodLabel) }}</strong>
                  <span v-if="rate?.provider && deliveryService?.name && rate.provider !== deliveryService.name" class="s--delivery-timeline__description">{{ rate.provider }}</span>
                  <u-price v-if="rate?.currency_local && rate.amount_local != null" :amount="rate.amount_local" :currency="rate.currency_local" />
                  <span v-if="rateDuration" class="s--delivery-timeline__description">{{ rateDuration }}</span>
                  <v-chip v-if="(service && !service.livemode) || (rate && !rate.live)" color="amber" size="x-small" variant="tonal">{{ $t('global.commons.debug') }}</v-chip>
                </div>
                <div v-if="!pickup && person" class="s--delivery-timeline__identity">
                  <v-avatar v-if="person.user_id" size="24">
                    <img :src="getUserAvatar(person.user_id)" alt="" />
                  </v-avatar>
                  <strong>{{ person.user?.name || $t('process_center.modern.shipping_method_courier') }}</strong>
                </div>
                <div v-if="!pickup && (service?.enable === false || person?.enable === false)" class="s--delivery-timeline__warning">
                  <span v-if="service?.enable === false">
                    <v-icon color="error" size="16" aria-hidden="true">error_outline</v-icon>
                    {{ $t('process_center.modern.shipping_service_disabled') }}
                  </span>
                  <span v-if="person?.enable === false">
                    <v-icon color="error" size="16" aria-hidden="true">error_outline</v-icon>
                    {{ $t('process_center.modern.shipping_courier_disabled') }}
                  </span>
                </div>
                <div v-if="!pickup && ((!readonly && (deliveryService || service)) || trackingLink || labelLink || person?.user?.phone)" class="s--delivery-timeline__actions">
                  <v-btn v-if="trackingLink" :href="trackingLink" target="_blank" rel="noopener noreferrer" color="primary" variant="outlined" size="small" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline">
                    {{ $t('process_center.modern.shipping_track') }}
                    <v-icon end aria-hidden="true">north_east</v-icon>
                  </v-btn>
                  <v-btn v-if="!readonly && (deliveryService || service)" :loading="busy" color="primary" variant="text" size="small" class="s--delivery-timeline__provider-check sd-modern-button sd-modern-button--compact sd-modern-button--inline" @click="refreshService">
                    <v-icon start aria-hidden="true">refresh</v-icon>
                    {{ $t('process_center.modern.shipping_check_updates') }}
                  </v-btn>
                  <v-btn v-if="labelLink" :href="labelLink" target="_blank" rel="noopener noreferrer" color="primary" variant="text" size="small" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline">
                    <v-icon start aria-hidden="true">download</v-icon>
                    {{ $t('global.commons.label') }}
                    <v-icon end aria-hidden="true">north_east</v-icon>
                  </v-btn>
                  <v-btn v-if="person?.user?.phone" :href="`tel:${person.user.phone}`" color="primary" variant="text" size="small" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline">
                    <v-icon start aria-hidden="true">phone</v-icon>
                    {{ $t('process_center.modern.shipping_call_courier') }}
                  </v-btn>
                </div>
                <p v-if="!pickup && event.current && scheduledDate" class="s--delivery-timeline__description">
                  {{ $t('process_center.modern.shipping_scheduled_pickup') }} ·
                  <time :datetime="scheduledDate">{{ getLocalTimeString(scheduledAt) }}</time>
                </p>
                <p v-if="paymentDate" class="s--delivery-timeline__description">
                  {{ $t('global.commons.payment_date') }} ·
                  <time :datetime="paymentDate">{{ getLocalTimeString(paymentAt) }}</time>
                </p>
                <details v-if="!pickup && carrierHistory.length" class="s--delivery-timeline__carrier-activity">
                  <summary>
                    <v-icon size="16" aria-hidden="true">list_alt</v-icon>
                    {{ $t('process_center.modern.shipping_carrier_activity') }}
                    <v-icon size="16" aria-hidden="true" class="s--delivery-timeline__chevron">expand_more</v-icon>
                  </summary>
                  <ol class="s--delivery-timeline__scans">
                    <li v-for="record in carrierHistory" :key="record.key">
                      <div class="s--delivery-timeline__event-heading">
                        <strong>{{ record.detail || $t(record.label) }}</strong>
                        <time v-if="record.isoDate" :datetime="record.isoDate">{{ getLocalTimeString(record.date) }}</time>
                      </div>
                      <p v-if="record.location" class="s--delivery-timeline__description">
                        <flag v-if="record.location.country" :iso="record.location.country" class="me-1" />
                        {{ [record.location.state, record.location.city, record.location.zip].filter(Boolean).join(', ') }}
                      </p>
                    </li>
                  </ol>
                </details>
                <slot />
              </div>
            </div>
          </li>
        </ol>
        <slot v-else />
        <aside v-if="$slots.side" class="s--delivery-timeline__side">
          <slot name="side" />
        </aside>
      </div>
    </template>
    <template v-else>
    <!-- ------------- Send ------------- -->

    <v-timeline-item
      v-if="sendAt"
      dot-color="#000"
      icon="play_arrow"
      size="small"
    >
      <small>{{ $t("global.commons.send_date") }}:</small>
      {{ getFromNowString(sendAt) }}

      <br />
      <small>{{ getLocalTimeString(sendAt) }}</small>
    </v-timeline-item>

    <!-- ------------- Delivering ------------- -->

    <v-timeline-item
      v-if="sendAt && status === 'PENDING'"
      :fill-dot="!person && !service"
      dot-color="#000"
      icon="move_down"
      size="small"
    >
      <v-row align="center" no-gutters>
        <img
          v-if="transportationObj"
          :src="transportationObj.icon"
          class="me-1"
          height="24"
          width="24"
        />
        {{ $t("global.commons.deliver_in_process") }}
        <v-icon class="mx-1 blink-me" color="#1976D2" size="14">lens</v-icon>

        <v-spacer></v-spacer>
        <div v-if="service">
          <v-icon
            v-if="!service.enable"
            class="blink-me ms-1"
            color="red"
            title="Delivery service not enable"
            >error_outline
          </v-icon>
          <v-chip
            v-if="!service.livemode"
            class="ms-1"
            color="amber"
            size="x-small"
            variant="flat"
            >{{ $t("global.commons.debug") }}
          </v-chip>
        </div>

        <v-icon
          v-if="person && !person.enable"
          class="mx-1 blink-me"
          color="red"
          title="Courier not enable"
          >error_outline
        </v-icon>
      </v-row>
    </v-timeline-item>
    <!-- ------------- Person ------------- -->

    <v-timeline-item v-if="person" size="small">
      <template v-slot:icon>
        <v-avatar class="avatar-gradient -thin -role hover-scale" size="36">
          <img :src="getUserAvatar(person.user_id)" />
        </v-avatar>
      </template>

      <div v-if="person.user" class="flex-grow-1">
        {{ person.user.name }}
        <br />
        <a :href="`tel:${person.user.phone}`" class="link-dash">
          <v-icon class="me-1" size="small">phone</v-icon>
          {{ person.user.phone }}

          <v-tooltip activator="parent">Courier phone</v-tooltip>
        </a>
      </div>
    </v-timeline-item>

    <!-- ------------- Service ------------- -->

    <v-timeline-item v-if="deliveryService" size="small">
      <template v-slot:icon>
        <v-avatar class="avatar-gradient -thin -delivery-service" size="36">
          <v-img :src="getShopImagePath(deliveryService.icon)" />
        </v-avatar>
      </template>

      <div class="pa-2 rounded-lg bg-white" style="border: solid #aaa thin">
        <s-shipping-rate v-if="rate" :rate="rate"></s-shipping-rate>
      </div>

      <div class="flex-grow-1 d-flex align-center pa-2 text-subtitle-2 rounded-lg bg-white my-1" style="border: solid #aaa thin">
        {{ deliveryService.name }}
        <span class="dashed-flex-space"></span>

        <v-btn
          v-if="!readonly"
          :loading="busy"
          color="primary"
          size="small"
          variant="text"
          @click="refreshService"
        >
          <v-icon start>refresh</v-icon>
          {{ $t("global.actions.check") }}
        </v-btn>
      </div>
      <div
        v-if="transportationOrder && transportationOrder.track"
        class="flex-grow-1 d-flex align-center py-1 text-subtitle-2"
      >
        {{ $t("global.commons.track") }}
        <span class="dashed-flex-space"></span>

        <v-btn
          :href="transportationOrder.track"
          color="primary"
          icon
          size="small"
          variant="elevated"
          target="_blank"
        >
          <v-icon>gps_fixed</v-icon>
        </v-btn>
      </div>
      <div
        v-if="transportationOrder && transportationOrder.label"
        class="flex-grow-1 d-flex align-center py-1 text-subtitle-2"
      >
        {{ $t("global.commons.label") }}
        <span class="dashed-flex-space"></span>

        <v-btn
          :href="transportationOrder.label"
          color="primary"
          icon
          size="small"
          variant="elevated"
          target="_blank"
        >
          <v-icon>download</v-icon>
        </v-btn>
      </div>
    </v-timeline-item>

    <!-- ------------- Shipping History ------------- -->
    <v-timeline-item
      v-for="(record, i) in history"
      :key="i"
      :dot-color="
        record.status === 'RETURNED'
          ? 'amber'
          : record.status === 'CANCELED'
            ? 'red'
            : record.status === 'DELIVERED'
              ? 'success'
              : 'black'
      "
      :icon="
        record.status === 'RETURNED'
          ? 'rotate_right'
          : record.status === 'CANCELED'
            ? 'sync_problem'
            : record.status === 'DELIVERED'
              ? 'check'
              : 'arrow_drop_down'
      "
      class="fadeInUp"
      size="small"
    >
      <b class="me-2">{{ getFromNowString(record.date) }}</b>
      <small>{{ getLocalTimeString(record.date) }}</small>
      <div>
        {{ record.detail }}
      </div>
      <div v-if="record.location" class="small font-weight-bold">
        <flag
          v-if="record.location.country"
          :iso="record.location.country"
          class="me-1"
        ></flag>
        {{ record.location.state }} > {{ record.location.city }}
        <span v-if="record.location.zip">({{ record.location.zip }})</span>
      </div>
    </v-timeline-item>

    <!-- ------------- Payment ------------- -->

    <v-timeline-item
      v-if="paymentAt"
      dot-color="green"
      icon="check"
      size="small"
    >
      <img
        class="me-1"
        height="24"
        src="../../../assets/icons/cod-payment.svg"
        width="24"
      />

      <img
        v-if="person || service"
        class="ms-1 me-2"
        height="12"
        src="../../../assets/icons/wire.svg"
        width="12"
      />

      <small>{{ $t("global.commons.payment_date") }}:</small>
      {{ getFromNowString(paymentAt) }}

      <br />
      <small>{{ getLocalTimeString(paymentAt) }}</small>
    </v-timeline-item>

    <!-- ------------- Delivered ------------- -->

    <v-timeline-item
      v-if="deliverAt"
      dot-color="green"
      icon="check"
      size="small"
    >
      <img
        class="me-1"
        height="24"
        src="../../../assets/icons/delivered.svg"
        width="24"
      />

      <img
        v-if="person || service"
        class="me-1"
        height="12"
        src="../../../assets/icons/wire.svg"
        width="12"
      />

      <small>{{ $t("global.commons.deliver_date") }}:</small>
      {{ getFromNowString(deliverAt) }}

      <br />
      <small>{{ getLocalTimeString(deliverAt) }}</small>

      <span class="mx-2 small font-weight-bold"
        >( <v-icon size="small">timelapse</v-icon>
        {{ $t("global.commons.duration") }}
        <v-icon>{{ $t("icons.arrow_small_end") }}</v-icon>
        {{ getDurationOtherTimeString(sendAt, deliverAt) }} )</span
      >
    </v-timeline-item>

    <!-- ------------- Return ------------- -->

    <v-timeline-item
      v-if="returnAt"
      dot-color="red"
      icon="keyboard_return"
      size="small"
    >
      <small>{{ $t("global.commons.return_date") }}:</small>
      {{ getFromNowString(returnAt) }}

      <br />
      <small>{{ getLocalTimeString(returnAt) }}</small>
    </v-timeline-item>

    <!-- ------------- Canceled ------------- -->
    <v-timeline-item
      v-if="status === 'CANCELED'"
      dot-color="red"
      icon="close"
      size="small"
    >
      <small>{{ $t("global.commons.cancel_date") }}:</small>
      {{ getFromNowString(updatedAt) }}<br />
      <small>{{ getLocalTimeString(updatedAt) }}</small>
    </v-timeline-item>
    </template>
  </component>
</template>

<script lang="ts">
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";
import { Order } from "@selldone/core-js/models/shop/order/order";
import SShippingRate from "../../../storefront/order/delivery/SShippingRate.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import BOrderProcessingIcon from "../../../backoffice/order/icon/BOrderProcessingIcon.vue";

type TimelineEvent = {
  key: string;
  label: string;
  icon: string;
  date?: unknown;
  description?: string;
  tone?: string;
  current?: boolean;
  future?: boolean;
  context?: boolean;
};

function isoDate(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number" && !(value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function webLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

export default {
  name: "DeliveryTimeline",
  mixins: [DateMixin],
  components: { SShippingRate, BOrderProcessingIcon },
  emits: ["click:refresh-service"],
  props: {
    modern: Boolean,
    compact: Boolean,
    readonly: Boolean,
    pickup: Boolean,
    fulfillmentState: String,
    scheduledAt: {},
    sendAt: {},
    returnAt: {},
    paymentAt: {},
    deliverAt: {},
    updatedAt: {},

    status: {}, // Delivery Order Status
    transportationType: {},

    person: {},
    service: {},

    deliveryService: {},
    rate: {},
    transportationOrder: {},

    history: {}, // History of shipping (Shippo) Structure: array of {date: Date, detail:string, location:{city,state,zip,country}, status:TransportationOrderStatus}
  },

  data: function () {
    return {
      busy_info_order: false,
      busy: false,
    };
  },

  computed: {
    fulfillmentMethodLabel() {
      if (this.pickup) return null;
      if (this.service || this.deliveryService) return "process_center.modern.shipping_method_service";
      if (this.person) return "process_center.modern.shipping_method_courier";
      return this.sendAt || this.deliverAt ||
        [Order.DeliveryStateCode.SentOrder, Order.DeliveryStateCode.ToCustomer].includes(this.fulfillmentState)
        ? "process_center.modern.shipping_method_store"
        : null;
    },

    carrierName() {
      if (this.service || this.deliveryService)
        return this.deliveryService?.name || this.rate?.provider || this.$t(this.fulfillmentMethodLabel);
      return this.person?.user?.name || this.$t(this.fulfillmentMethodLabel);
    },

    // The compact summary's status: the outcome when there is one, otherwise the step in progress.
    shipmentState() {
      const event = this.shipmentEvents.find((item) => item.tone || item.current);
      return event ? { label: event.label, tone: event.tone ?? "warning" } : null;
    },

    trackingLink() {
      return webLink(this.transportationOrder?.track);
    },

    labelLink() {
      return webLink(this.transportationOrder?.label);
    },

    scheduledDate() {
      return isoDate(this.scheduledAt);
    },

    paymentDate() {
      return isoDate(this.paymentAt);
    },

    rateDuration() {
      return this.rate?.duration_terms ||
        (this.rate?.estimated_minutes ? DateConverter.SecondsToString(this.rate.estimated_minutes * 60) : null);
    },

    deliveryDuration() {
      if (!this.sendAt || !this.deliverAt) return null;
      const start = new Date(this.sendAt);
      const end = new Date(this.deliverAt);
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return null;
      return this.getDurationOtherTimeString(start.toISOString(), end.toISOString());
    },

    carrierHistory() {
      const statusLabels = {
        DELIVERED: "global.commons.delivered",
        RETURNED: "global.commons.returned",
        CANCELED: "global.commons.canceled",
      };
      const history = Array.isArray(this.history) ? this.history : [];
      return history.filter(Boolean).map((record, index) => ({
        key: index,
        date: record.date,
        isoDate: isoDate(record.date),
        status: record.status,
        detail: record.detail,
        location: record.location,
        label: Object.hasOwn(statusLabels, record.status) ? statusLabels[record.status] : "global.commons.track",
      })).sort((a, b) => {
        if (!a.isoDate) return b.isoDate ? 1 : 0;
        if (!b.isoDate) return -1;
        return a.isoDate.localeCompare(b.isoDate);
      });
    },

    shipmentEvents() {
      if (!this.modern) return [];
      const { SentOrder, ToCustomer } = Order.DeliveryStateCode;
      const canceled = this.status === "CANCELED";
      const returned = !canceled && (this.status === "RETURNED" || !!this.returnAt);
      const delivered = !canceled && !returned &&
        (this.status === "DELIVERED" || !!this.deliverAt || this.fulfillmentState === ToCustomer);
      const finished = canceled || returned || delivered;
      const handedOff = !!this.sendAt || this.fulfillmentState === SentOrder || returned || delivered;
      if (!handedOff && !finished && !this.transportationOrder && !this.scheduledDate) return [];

      const byService = this.service || this.deliveryService;
      const prefix = "process_center.modern.";
      const events: TimelineEvent[] = [];

      if (handedOff) {
        const label = this.pickup ? "shipping_pickup_ready"
          : byService ? "shipping_booked" : this.person ? "shipping_courier_handoff" : "shipping_store_dispatched";
        const readyForPickup = this.pickup && handedOff && !finished;
        events.push({
          key: "sent", label: prefix + label, icon: this.pickup ? "storefront" : "local_shipping",
          date: this.sendAt,
          description: readyForPickup ? prefix + "shipping_pickup_ready_help"
            : byService && !this.pickup ? prefix + "shipping_booked_help" : undefined,
          current: readyForPickup, context: readyForPickup,
        });
      } else if (!finished) {
        events.push({
          key: "awaiting", label: prefix + (this.pickup ? "shipping_waiting_pickup_ready" : "shipping_waiting_dispatch"),
          icon: "schedule", current: true, context: true,
        });
      }

      if (handedOff && !finished && !this.pickup) {
        events.push({
          key: "in-progress", label: prefix + "shipping_in_progress", icon: "schedule",
          current: true, context: true,
          description: prefix + (byService ? "shipping_in_progress_service_help"
            : this.person ? "shipping_in_progress_courier_help" : "shipping_in_progress_store_help"),
        });
      }

      if (canceled) {
        // The record update time also changes for edits that do not cancel the shipment.
        const cancellation = this.carrierHistory.find(record => record.status === "CANCELED" && record.isoDate);
        events.push({ key: "canceled", label: "global.commons.canceled", icon: "close", tone: "error", date: cancellation?.date, context: true });
      } else if (returned) {
        events.push({ key: "returned", label: "global.commons.returned", icon: "keyboard_return", tone: "warning", date: this.returnAt, context: true });
      } else if (delivered) {
        events.push({
          key: "delivered", label: this.pickup ? prefix + "shipping_pickup_collected" : "global.commons.delivered",
          icon: "check", tone: "success", date: this.deliverAt, context: true,
        });
      } else {
        events.push({
          key: "next", label: prefix + (this.pickup ? "shipping_waiting_pickup" : "shipping_waiting_delivery"),
          icon: "flag", future: true,
        });
      }
      return events.map(event => ({ ...event, isoDate: event.future ? null : isoDate(event.date) }));
    },

    transportationObj() {
      return ShopTransportations[this.transportationType];
    },
  },

  methods: {
    refreshService() {
      if (this.busy || this.readonly) return;
      this.busy = true;
      this.$emit("click:refresh-service", () => { this.busy = false; });
    },

    // Order-family icon drawn inside a compact step mark.
    stepIcon(key: string) {
      return {
        sent: this.pickup ? "pickup" : "package",
        awaiting: "clock",
        "in-progress": "delivery",
        canceled: "cancel",
        returned: "return",
        delivered: "check",
        next: this.pickup ? "courier" : "pin",
      }[key];
    },
  },
};
</script>

<style scoped lang="scss">
.s--delivery-timeline {
  text-align: start;

  &:not(&--modern) :deep(.v-icon--size-small) {
    font-size: 14px !important;
  }

  &--modern {
    --timeline-border: var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.14));
    --timeline-muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.68));
    --timeline-inset: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), 0.035));
    --timeline-surface: rgb(var(--v-theme-surface));
    --timeline-connector: rgba(var(--v-theme-on-surface), 0.22);
    --timeline-completed-connector: rgba(var(--v-theme-primary), 0.7);
    --timeline-future-connector: rgba(var(--v-theme-on-surface), 0.40);
    container-type: inline-size;
  }

  &__header {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 3px 12px;
    margin-block-end: 14px;
  }

  &__header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
  }

  &__description, &__upcoming, &__event-heading time {
    margin: 0;
    color: var(--timeline-muted);
    font-size: var(--sd-modern-font-small, 13px);
    line-height: 19px;
    overflow-wrap: anywhere;
  }

  &__layout {
    display: grid;
    align-items: start;
    grid-template-columns: minmax(0, 1fr);
  }

  &__layout--with-side {
    grid-template-columns: minmax(0, 1fr) minmax(0, 200px);
    gap: 28px;
  }

  &__side {
    min-inline-size: 0;
  }

  &__events {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  &__event {
    position: relative;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    align-items: start;
    gap: 12px;
    padding-block-end: 16px;
  }

  &__event:last-child { padding-block-end: 0; }

  &__event:not(:last-child)::before {
    content: "";
    position: absolute;
    inset-block: 29px -2px;
    inset-inline-start: 13.5px;
    border-inline-start: 3px solid var(--timeline-completed-connector);
  }

  &__event:has(+ &__event--future)::before {
    inset-inline-start: 14.5px;
    border-inline-start: 1px dashed var(--timeline-future-connector);
  }

  &__mark {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    border: 1px solid var(--timeline-border);
    background: var(--timeline-inset);
    color: var(--timeline-muted);
  }

  &__mark { inline-size: 30px; block-size: 30px; border-radius: 50%; }
  &__event--current &__mark {
    color: rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), 0.1);
    border-color: transparent;
  }
  &__event--future &__mark {
    border-style: dashed;
    border-color: var(--timeline-future-connector);
    background: var(--timeline-surface);
  }
  &__mark--success { color: rgb(var(--v-theme-success)); }
  &__mark--warning { color: rgb(var(--v-theme-warning)); }
  &__mark--error { color: rgb(var(--v-theme-error)); }
  &__event-body { padding-block-start: 3px; min-inline-size: 0; overflow-wrap: anywhere; }
  &__event-heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 2px 10px; }
  &__event-heading strong { font-size: var(--sd-modern-font-body, 14px); font-weight: 650; line-height: 20px; }
  &__event-body > &__description { margin-block-start: 2px; }
  &__event-heading time { font-variant-numeric: tabular-nums; }
  &__upcoming { font-weight: 500; }

  &__context {
    display: grid;
    gap: 8px;
    border-inline-start: 1px solid var(--timeline-connector);
    padding-inline-start: 12px;
    margin-block-start: 12px;
  }
  &__context:empty { display: none; }
  &__identity, &__actions, &__warning, &__warning span {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    font-size: var(--sd-modern-font-small, 13px);
    line-height: 19px;
  }
  &__identity strong { font-weight: 650; }
  &__actions { gap: 6px; }
  &__actions :deep(.sd-modern-button) { min-block-size: 38px; border-radius: 8px; }
  &__warning { color: var(--timeline-muted); }
  &__carrier-activity summary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 38px;
    padding-inline: 8px;
    border-radius: 8px;
    list-style: none;
    cursor: pointer;
    color: var(--timeline-muted);
    font-size: var(--sd-modern-font-small, 13px);
    font-weight: 600;
  }
  &__carrier-activity summary:hover { background: var(--timeline-inset); }
  &__carrier-activity summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  &__carrier-activity summary::-webkit-details-marker { display: none; }
  &__carrier-activity[open] &__chevron { transform: rotate(180deg); }
  &__scans {
    margin: 0 0 4px;
    margin-inline-start: 8px;
    padding: 0;
    padding-inline-start: 12px;
    border-inline-start: 1px solid var(--timeline-connector);
    list-style: none;
  }
  &__scans li { position: relative; padding-block: 5px; }
  &__scans li::before {
    content: "";
    position: absolute;
    inset-inline-start: -15px;
    inset-block-start: 13px;
    inline-size: 5px;
    block-size: 5px;
    border-radius: 50%;
    background: var(--timeline-muted);
  }
  &__scans strong { font-size: var(--sd-modern-font-small, 13px); font-weight: 500; }

  &--compact &__layout--with-side { grid-template-columns: minmax(0, 1fr) minmax(0, 252px); gap: 16px 24px; }
  &__summary { display: grid; gap: 12px; min-inline-size: 0; }
  &__carrier { display: flex; align-items: center; gap: 12px; }
  &__tile {
    // Flex, not grid: a grid track shrinks to the logo, which has no width of its own before it loads.
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 40px;
    block-size: 40px;
    border: 1px solid var(--timeline-border);
    border-radius: 10px;
    background: var(--timeline-inset);
  }
  &__carrier-body { min-inline-size: 0; }
  &__carrier-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 2px 12px; }
  &__carrier-heading strong { font-size: 15px; font-weight: 500; line-height: 22px; overflow-wrap: anywhere; }
  &__carrier-meta { display: flex; align-items: center; flex-wrap: wrap; font-size: 12px; line-height: 18px; }
  &__carrier-meta > * + *::before { content: "·"; margin-inline: 6px; }
  &--compact &__actions { gap: 8px; }
  // Steps run down the card: beside the side panel and on a narrow card. Alone on a wide card they run across it (below).
  &__step { display: flex; gap: 12px; min-inline-size: 0; overflow-wrap: anywhere; }
  &__step-track { display: flex; flex: none; flex-direction: column; align-items: center; gap: 6px; }
  &__step &__mark {
    box-sizing: border-box;
    inline-size: 32px;
    block-size: 32px;
    border: 0;
    background: rgb(var(--v-theme-on-surface));
    color: rgb(var(--v-theme-surface));
  }
  &__step &__mark--error { background: rgb(var(--v-theme-error)); }
  &__step &__mark--warning { background: rgb(var(--v-theme-warning)); }
  &__step--current &__mark {
    background: rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-on-primary));
    box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.14);
  }
  &__step--future &__mark { border: 1.5px solid var(--timeline-future-connector); background: var(--timeline-surface); color: var(--timeline-muted); }
  &__connector { flex: 1 1 auto; inline-size: 2px; min-block-size: 12px; border-radius: 2px; background: rgb(var(--v-theme-on-surface)); }
  &__step:has(+ &__step--future) &__connector { background: var(--timeline-connector); }
  // One line of text centres on its mark; a second line grows downwards.
  &__step-body { display: flex; flex-direction: column; justify-content: center; min-inline-size: 0; min-block-size: 32px; padding-block-end: 14px; }
  &__step:last-child &__step-body { padding-block-end: 0; }
  &__step-body > strong { font-size: 13px; font-weight: 500; line-height: 19px; }
  &__step--future &__step-body > strong { color: var(--timeline-muted); }
  &__step-body > time, &__step-note { color: var(--timeline-muted); font-size: 12px; line-height: 17px; }

  @container (min-width: 601px) {
    &__events--across { display: flex; }
    &__events--across &__step { flex: 1 1 96px; flex-direction: column; gap: 6px; }
    &__events--across &__step-track { flex-direction: row; gap: 8px; padding-inline-end: 8px; }
    &__events--across &__connector { inline-size: auto; block-size: 2px; min-block-size: 0; }
    &__events--across &__step-body { min-block-size: 0; padding-block-end: 0; padding-inline-end: 8px; }
  }
  @container (max-width: 600px) {
    // The compact selector is listed too: alone, the plain one loses to it on specificity and the side never stacks.
    &__layout--with-side, &--compact &__layout--with-side { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  }
  @container (max-width: 420px) {
    &__event-heading { display: grid; justify-content: start; }
    &__context { padding-inline-start: 9px; }
    &__actions :deep(.sd-modern-button), &__carrier-activity summary { min-block-size: 44px; }
  }
  @media (pointer: coarse) {
    &__actions :deep(.sd-modern-button), &__carrier-activity summary { min-block-size: 44px; }
  }
}
</style>
