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
  <div class="text-start">
    <div class="d-flex align-items-center pp" @click="expand = !expand">
      <v-img
        :src="getProductImage(product.id, IMAGE_SIZE_SMALL)"
        class="rounded-18px flex-grow-0"
        height="64"
        width="64"
      >
      </v-img>
      <div class="flex-grow-1 ps-3">
        <div class="mb-1 d-flex align-center">
          <b>{{ product.title }}</b>
          <v-chip
            v-if="type"
            :title="$t(type.desc)"
            class="ms-2"
            label
            size="x-small"
            >{{ $t(type.title) }}
          </v-chip>
        </div>
        <div class="text-subtitle-2 m-0">
          {{ product.title_en }}
        </div>

        <v-row align="center" no-gutters>
          <u-price
            v-if="service_item?.price"
            :amount="service_item.price"
            :currency="service_item.currency"
            class="me-2"
            title="Pricing of this item by seller."
          ></u-price>
          <!-- A fixed price is known before the seller confirms the order. -->
          <u-price
            v-else-if="product.pricing === 'FIX' && item.price"
            :amount="item.price * item.count - (item.offer_amount || 0)"
            :currency="item.currency"
            class="me-2"
          ></u-price>
          <v-chip
            v-else
            class="me-2"
            color="#FFA000"
            variant="elevated"
            size="small"
            prepend-icon="hourglass_top"
            >{{ $t("global.commons.waiting_review") }}
          </v-chip>

          <div
            v-if="start_at"
            class="ma-1 text-subtitle-2"
            :title="$t(isRental ? 'global.service.cart.pickup' : 'global.service.cart.checkin')"
          >
            <v-icon class="mx-1" size="small">login</v-icon>
            {{ getLocalDateString(start_at) }}
          </div>
          <div
            v-if="end_at"
            class="ma-1 text-subtitle-2"
            :title="$t(isRental ? 'global.service.cart.return' : 'global.service.cart.checkout')"
          >
            <v-icon class="mx-1" size="small">logout</v-icon>
            {{ getLocalDateString(end_at) }}
          </div>

          <v-chip
            v-for="task in tasks"
            size="x-small"
            class="ma-1"
            variant="flat"
            color="#000"
            prepend-icon="add_task"
          >
            {{ task.title?.limitWords(3) }}
            <v-progress-circular
              :model-value="task.progress"
              class="me-n1 ms-2"
              size="16"
              color="#fff"
              bg-color="#aaa"
            ></v-progress-circular>
          </v-chip>
        </v-row>
      </div>

      <v-icon :class="{ 'rotate-180': expand }">expand_more</v-icon>
    </div>

    <div v-if="reservation" class="s-service-reservation text-start" role="group" :aria-label="$t('global.service.capacity.reservation')">
      <strong>{{ $t('global.service.capacity.status_' + reservation.status) }}</strong>
      <span v-if="reservation.room_title">{{ reservation.room_title }}</span>
      <bdi v-if="reservationPeriod">{{ reservationPeriod }}</bdi>
      <span>{{ $t('global.service.capacity.reserved_units', { count: reservation.quantity }) }}</span>
    </div>
    <!-- 🚚 Rental: pickup, return, extensions and deposit. -->
    <s-service-rental-panel
      v-if="isRental"
      :basket="basket"
      :item="item"
      :product="product"
      :service-item="service_item"
    />
    <v-expand-transition>
      <div v-if="expand">
        <v-list-subheader></v-list-subheader>
        <!-- ----------------------- Tasks ----------------------- -->
        <div v-if="has_tasks" class="widget-box -large mb-5">
          <u-widget-header :title="$t('service_bill.task.title')" icon="rule">
          </u-widget-header>

          <v-list-subheader>
            {{ $t("service_bill.task.message") }}
          </v-list-subheader>

          <u-tasks-editor v-model="tasks" view-only-progress />
        </div>
        <!-- ----------------------- Date ----------------------- -->
        <div v-if="has_reserve && !reservation" class="widget-box -large mb-5">
          <u-widget-header
            :title="$t('global.service.appointment.title')"
            icon="event_available"
          >
          </u-widget-header>

          <div v-if="requestedAppointmentLabel" class="s-service-appointment-request">
            <span>{{ $t('global.service.availability.request_summary') }}</span>
            <strong><bdi>{{ requestedAppointmentLabel }}</bdi></strong>
            <small>{{ $t('global.service.availability.request_timezone', { timezone: requestedAppointmentTimezone }) }}</small>
          </div>

          <u-date-input
            v-model="reserved_at"
            :jump-minute="15"
            :min="new Date().toISOString()"
            class="max-width-field mx-auto mb-3"
            color="#2196f3"
            label="Appointment"
            rounded
            return-utc
          >
          </u-date-input>

          <u-time-week-picker
            v-model="preferences.days"
            :pointed-time-utc="reserved_at"
            :restrictions="outputs.days"
            class="my-2 max-width-field-large mx-auto"
            dis-color="#ddd"
          ></u-time-week-picker>
        </div>

        <!-- ----------------------- Booking ----------------------- -->
        <div v-if="has_booking && !reservation" class="widget-box -large mb-5">
          <u-widget-header
            :title="$t('service_bill.booking.title')"
            icon="date_range"
          >
          </u-widget-header>
          <v-list-subheader>
            {{ $t("service_bill.booking.message") }}
          </v-list-subheader>

          <div
            class="text-subtitle-2 d-flex text-center border-between checks justify-center"
          >
            <!-- Checkin Date -->

            <div class="flex-grow-1">
              <v-icon class="me-1" color="#111" size="small">login</v-icon>
              {{ $t("service_bill.booking.selected_checkin") }}:
              <div
                v-if="preferences.dates && preferences.dates[0]"
                class="mt-1"
              >
                <div>
                  <div
                    v-if="
                      getLocalDateString(start_at) !==
                      getLocalDateString(preferences.dates[0])
                    "
                    style="text-decoration-line: line-through"
                    title="User selected this date but you change it!"
                  >
                    {{
                      getLocalTimeString(
                        preferences.dates[0],
                        false,
                        false,
                        true,
                      )
                    }}
                  </div>

                  <div class="font-weight-bold">
                    {{ getLocalTimeString(start_at, false, false, true) }}

                    <span class="ms-5">
                      {{ $t("global.commons.time") }}:
                      <b v-if="outputs.checkin" dir="ltr"
                        >{{ outputs.checkin["HH"] }} :
                        {{ outputs.checkin["mm"] }}</b
                      >
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="mt-1">
                <v-icon class="me-1" color="#111" size="small"
                  >help_center
                </v-icon>

                {{ $t("global.commons.not_selected") }}
              </div>
            </div>

            <!-- Checkout Date -->
            <div class="flex-grow-1">
              <v-icon class="me-1" color="#111" size="small">logout</v-icon>

              {{ $t("service_bill.booking.selected_checkout") }}:

              <div v-if="preferences.date && preferences.dates[1]" class="mt-1">
                <div>
                  <div
                    v-if="
                      getLocalDateString(end_at) !==
                      getLocalDateString(preferences.dates[1])
                    "
                    style="text-decoration-line: line-through"
                    title="User selected this date but you change it!"
                  >
                    {{
                      getLocalTimeString(
                        preferences.dates[1],
                        false,
                        false,
                        true,
                      )
                    }}
                  </div>

                  <div class="font-weight-bold">
                    {{ getLocalTimeString(end_at, false, false, true) }}

                    <span class="ms-5">
                      {{ $t("global.commons.time") }}:
                      <b v-if="outputs.checkout" dir="ltr"
                        >{{ outputs.checkout["HH"] }} :
                        {{ outputs.checkout["mm"] }}</b
                      >
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="mt-1">
                <v-icon class="me-1" color="#111" size="small"
                  >help_center
                </v-icon>
                {{ $t("global.commons.not_selected") }}
              </div>
            </div>
            <!-- Days -->

            <div class="flex-grow-0 p-3">
              <h2 class="text-h4">{{ Math.round(diff_days) }}</h2>
              <small>{{ $t("global.commons.days") }}</small>
            </div>
          </div>
        </div>
        <!-- ----------------------- Subscription duration ----------------------- -->
        <div v-if="has_subscription" class="widget-box -large mb-5">
          <u-widget-header :title="$t('service_bill.subscription.title')" icon="extension">
          </u-widget-header>
          <v-list-subheader>
            {{ $t("service_bill.subscription.message") }}
          </v-list-subheader>

          <u-number-input
            v-model="subscription"
            :decimal="0"
            :label="$t('service_bill.subscription.duration')"
            :min="0"
            :suffix="$t('global.commons.days')"
            class="max-width-field mx-auto"
            filled
            placeholder="Ex. 90 days"
            rounded
          >
          </u-number-input>
        </div>

        <!-- ----------------------- Charge ----------------------- -->
        <div v-if="has_charge" class="widget-box -large mb-5">
          <u-widget-header :title="$t('service_bill.charge.title')" icon="generating_tokens">
          </u-widget-header>
          <v-list-subheader>
            {{ $t("service_bill.charge.message") }}
          </v-list-subheader>

          <u-number-input
            v-model="charge"
            :decimal="0"
            :label="$t('service_bill.subscription.charge')"
            :min="0"
            :suffix="$t('global.commons.units')"
            class="max-width-field mx-auto"
            filled
            placeholder="Ex. 2000 units"
            rounded
          >
          </u-number-input>
        </div>
      </div>
    </v-expand-transition>
  </div>
</template>

<script lang="ts">
import UDateInput from "../../../ui/date/input/UDateInput.vue";
import UTasksEditor from "../../../ui/task/editor/UTasksEditor.vue";
import UNumberInput from "../../../ui/number/input/UNumberInput.vue";
import UTimeWeekPicker from "../../../ui/time/week-picker/UTimeWeekPicker.vue";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { formatAppointmentRequest, getServiceTimezone } from "../../product/service/service-appointment";
import SServiceRentalPanel from "./rental/SServiceRentalPanel.vue";

export default {
  name: "ServiceBillingItem",
  mixins: [DateMixin],

  components: {
    UTimeWeekPicker,
    UNumberInput,
    UTasksEditor,
    UDateInput,
    SServiceRentalPanel,
  },
  props: {
    basket: {
      require: true,
      type: Object,
    },
    item: {
      require: true,
      type: Object,
    },
    product: {
      require: true,
      type: Object,
    },
    initialExpand: {
      default: false,
      type: Boolean,
    },
  },

  data: function () {
    return {
      expand: false,

      // Set by buyer (inputs of basket item)

      // Set by seller:
      tasks: {},
      reserved_at: null,
      subscription: null,
      charge: null,
      start_at: null,
      end_at: null,

      service_item: null,
    };
  },

  watch: {
    initialExpand(val) {
      this.expand = val;
    },
  },

  computed: {
    reservation() { return this.item?.service_reservation; },
    isRental() { return this.outputs?.type === "RENTAL"; },
    reservationPeriod() {
      if (!this.reservation) return null;
      if (this.preferences?.appointment) return [this.requestedAppointmentLabel, this.requestedAppointmentTimezone].filter(Boolean).join(' · ');
      const [start, end] = this.preferences?.dates ?? [];
      if (!start || !end) return null;
      const format = new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, { dateStyle: 'medium', timeZone: 'UTC' });
      return format.formatRange(new Date(start.slice(0, 10) + 'T12:00:00Z'), new Date(end.slice(0, 10) + 'T12:00:00Z'));
    },
    requestedAppointmentTimezone() {
      return getServiceTimezone(this.preferences?.appointment) || getServiceTimezone(this.outputs);
    },
    requestedAppointmentLabel() {
      return (this.reservation || this.has_reserve) && this.requestedAppointmentTimezone
        ? formatAppointmentRequest(this.preferences?.appointment, this.getCurrentLanguage().full_locale)
        : null;
    },
    outputs() {
      return this.product.outputs ?? {};
    },
    preferences() {
      return this.item.preferences ?? {};
    },
    type() {
      return (
        this.outputs && this.outputs.type && ServiceTypes[this.outputs.type]
      );
    },

    has_tasks() {
      return this.type && this.type.form.includes("tasks");
    },
    has_reserve() {
      return this.type && this.type.form.includes("reserve");
    },
    has_booking() {
      return this.type && this.type.form.includes("booking");
    },
    has_subscription() {
      return this.type && this.type.form.includes("subscription");
    },
    has_charge() {
      return this.type && this.type.form.includes("charge");
    },

    diff_days() {
      if (this.start_at && this.end_at) {
        const diff_days =
          (new Date(this.end_at).getTime() -
            new Date(this.start_at).getTime()) /
          (1000 * 3600 * 24);
        return Math.abs(diff_days);
      }
      return 0;
    },
  },
  created() {
    this.expand = this.initialExpand;

    this.service_item = this.item.service_item;
    if (this.service_item) {
      // Previously added service item:

      this.tasks = Object.assign([], this.service_item.tasks);
      this.subscription = this.service_item.subscription;
      this.charge = this.service_item.charge;

      this.reserved_at = this.service_item.reserved_at;
      this.start_at = this.service_item.start_at;
      this.end_at = this.service_item.end_at;
    } else {
      // Load initial state:

      this.tasks = Object.assign([], this.outputs.tasks);
      this.subscription = this.outputs.subscription;
      this.charge = this.outputs.charge;
    }

    if (this.preferences.dates?.length >= 2) {
      this.start_at = this.start_at ? this.start_at : this.preferences.dates[0];
      this.end_at = this.end_at ? this.end_at : this.preferences.dates[1];
    }
  },
};
</script>

<style lang="scss" scoped>
.s-service-reservation {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 16px;
  padding: 12px 0;
  border-block-start: 1px solid rgba(var(--v-theme-on-surface), .12);
  font-size: 13px;
}
.s-service-appointment-request {
  display: grid;
  gap: 3px;
  margin-block-end: 14px;
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;

  > span, > small { color: rgba(var(--v-theme-on-surface), 0.7); font-size: inherit; }
  > strong { font-weight: 500; }
}

@media only screen and (max-width: 600px) {
  .checks {
    font-size: 10px !important;

    p,
    button {
      font-size: 9px !important;

      span,
      i {
        font-size: 9px !important;
      }
    }
  }
}
</style>
