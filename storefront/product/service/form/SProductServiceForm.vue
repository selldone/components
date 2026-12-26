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
  <div v-if="show" class="text-start position-relative pt-2" :class="{ 's-product-service-form--modern': modern || cartView, 'service-cart-form': cartView }">
    <u-loading-progress v-if="busy"></u-loading-progress>
    <!-- ----------------------- Tasks ----------------------- -->

    <!-- Without dates or hours the checklist is the main content, shown open in its own panel. -->
    <details v-if="cartView && has_tasks" class="service-cart-tasks" :class="{ 'service-cart-panel service-cart-tasks--main': !has_reserve && !has_booking }" :open="!has_reserve && !has_booking">
      <summary>
        <v-icon icon="chevron_right" size="15" class="service-cart-tasks__chevron" aria-hidden="true" />
        {{ $t('global.service.cart.included_work') }} · {{ $t('global.service.cart.steps', { count: taskList.length }, taskList.length) }}
      </summary>
      <ul><li v-for="(task, i) in taskList" :key="i">{{ task.title }}</li></ul>
    </details>
    <div v-else-if="has_tasks" class="tasks mb-2">
      <p class="font-weight-bold mb-0">
        <v-icon :color="modern ? undefined : 'black'">playlist_add_check</v-icon>
        {{ $t("global.service.task.title") }}
      </p>
      <p class="text-subtitle-2 mb-1">
        {{ $t("global.service.task.message") }}
      </p>
      <p v-for="(task, i) in taskList" :key="i" class="-item">
        {{ task.title }}
      </p>
    </div>

    <!-- ----------------------- Appointment ----------------------- -->
    <div v-if="has_reserve" class="mb-2" :class="{ 'service-cart-panel': cartView }">
      <p v-if="!cartView" class="font-weight-bold mb-0">
        <v-icon :color="modern ? undefined : 'black'">date_range</v-icon>
        <!-- A weekly request picks preferred hours, not one dated appointment. -->
        {{ $t(appointmentTimezone ? "global.service.appointment.title" : "global.service.cart.weekly_times") }}
      </p>
      <p v-if="!cartView" class="text-subtitle-2 mb-1">
        {{ $t(appointmentTimezone ? "global.service.availability.dated_request_intro" : "global.service.appointment.message") }}
      </p>

      <p v-if="cartView && !appointmentTimezone" class="service-cart-title">{{ $t('global.service.cart.weekly_times') }}</p>
      <div v-if="appointmentTimezone" class="s-product-service-form__appointment">
        <div class="s-product-service-form__date-row">
          <div v-if="cartView" class="service-cart-headline">
            <strong>{{ $t('global.service.cart.appointment_time') }}</strong>
            <span class="service-cart-zone"><v-icon size="14" aria-hidden="true">language</v-icon><bdi>{{ appointmentTimezone }}</bdi></span>
          </div>
          <v-menu v-model="appointmentCalendar" :close-on-content-click="false">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                :variant="cartView ? 'text' : 'outlined'"
                :disabled="busy"
                :aria-label="cartView ? $t('global.service.cart.change_date') + ' · ' + appointmentDateLabel : $t('global.service.availability.request_date')"
              >
                <v-icon start size="18" aria-hidden="true">calendar_today</v-icon>
                {{ cartView ? $t('global.service.cart.change_date') : appointmentDateLabel }}
              </v-btn>
            </template>
            <v-card class="s-product-service-form__calendar text-start" :dir="getCurrentLanguage().dir">
              <u-service-date-availability
              :model-value="outputs.disabled || []"
              :selection="appointmentDate ? [appointmentDate] : []"
              :min="appointmentToday"
              :allowed-dates="isAppointmentDateAllowed"
              :editable="false"
              :disabled="busy"
              selection-mode="single"
              @update:selection="(dates) => selectAppointmentDate(dates[0])"
              />
            </v-card>
          </v-menu>
          <span v-if="!cartView" class="s-product-service-form__timezone">{{
            $t('global.service.availability.request_timezone', { timezone: appointmentTimezone })
          }}</span>
        </div>
        <div :class="{ 'service-cart-schedule': cartView }">
          <div v-if="cartView" class="service-cart-endpoint">
            <strong>{{ displayDate(appointmentDate) }}</strong>
            <span>{{ displayWeekday(appointmentDate) }}</span>
          </div>
          <div class="s-product-service-form__hours" role="group" :aria-label="$t('global.service.availability.request_time')">
            <v-btn
              v-for="hour in appointmentHours"
              :key="hour"
              variant="outlined"
              :color="!cartView && isAppointmentHourSelected(hour) ? 'primary' : undefined"
              :aria-pressed="isAppointmentHourSelected(hour)"
              :disabled="busy || (hourlyCapacity && !(hourRemaining(hour) >= requestedCount))"
              @click="selectAppointmentHour(hour)"
            ><bdi>{{ bookingTimeLabel({ HH: Math.floor(hour) % 24, mm: Math.round(hour * 60) % 60 }) }}</bdi>
              <v-icon v-if="cartView && isAppointmentHourSelected(hour)" size="15" aria-hidden="true">check</v-icon>
              <small v-if="hourlyCapacity && hourRemaining(hour) != null" class="ms-1">{{ $t('global.service.capacity.left', { count: hourRemaining(hour) }) }}</small>
            </v-btn>
          </div>
        </div>
        <p v-if="!appointmentHours.length" class="s-product-service-form__help" role="status">{{ $t('global.service.availability.request_no_times') }}</p>
        <p v-if="!hourlyCapacity" class="s-product-service-form__help">{{ $t('global.service.availability.request_help') }}</p>
        <div v-if="appointmentRequestLabel" class="s-product-service-form__request">
          <span :class="{ 'd-sr-only': cartView && appointmentHours.includes(selectedSlot) && isAppointmentHourSelected(selectedSlot) }">{{ $t('global.service.availability.request_summary') }}: <bdi>{{ appointmentRequestLabel }} · {{ appointmentRequestTimezone }}</bdi>
            <strong v-if="appointmentPast" class="text-error" role="status"> · {{ $t('global.commons.not_available') }}</strong></span>
          <v-btn variant="text" :disabled="busy" @click="clearAppointmentRequest">{{ $t('global.service.availability.request_clear') }}</v-btn>
        </div>
      </div>
      <u-time-week-picker
        v-else
        v-model="preferences.days"
        :inert="busy || undefined"
        :restrictions="outputs.days"
        :modern="modern || cartView"
        class="my-2 max-width-field-large mx-auto"
        editable
        @change="onChange"
      ></u-time-week-picker>
    </div>

    <!-- ----------------------- Booking ----------------------- -->
    <div v-if="has_booking" class="mb-2" :class="{ 'service-cart-panel': cartView }" @keydown.esc="cartView && bookingEditing && closeBookingEditor()">
      <template v-if="cartView">
        <div class="service-cart-bar">
          <div class="service-cart-headline">
            <strong>{{ savedRoom?.title || $t(outputs.type === 'RENTAL' ? 'global.service.availability.rental_title' : 'global.service.booking.title') }}</strong>
            <span v-if="rentalHourly && savedRentalHours > 0" class="service-cart-zone">· {{ $t('global.service.rental.hours', savedRentalHours) }}</span>
            <span v-else-if="!rentalHourly && bookingDays > 0" class="service-cart-zone">· {{ $t(outputs.type === 'RENTAL' ? 'global.service.cart.days' : 'global.service.cart.nights', bookingDays) }}</span>
            <span class="service-cart-zone"><v-icon size="14" aria-hidden="true">language</v-icon><bdi>{{ bookingTimezone }}</bdi></span>
          </div>
          <v-btn ref="rangeTrigger" variant="text" size="small" :disabled="busy" :aria-expanded="bookingEditing" @click="toggleBookingEditor">
            <v-icon start size="16" aria-hidden="true">tune</v-icon>
            {{ $t('global.service.cart.' + (!hasBookingDates ? 'choose_dates' : outputs.type === 'RENTAL' ? 'edit_rental' : 'edit_stay')) }}
          </v-btn>
        </div>
        <div class="service-cart-route">
          <div class="service-cart-endpoint">
            <span>{{ $t('global.service.cart.' + (outputs.type === 'RENTAL' ? 'pickup' : 'checkin')) }}</span>
            <strong>{{ displayDate(savedDates[0]) || '—' }}</strong>
            <span>{{ displayWeekday(savedDates[0]) }}<template v-if="endpointTime(0)"><span v-if="savedDates[0]"> · </span><bdi>{{ endpointTime(0) }}</bdi></template></span>
          </div>
          <div class="service-cart-route__line" aria-hidden="true"><v-icon size="17">{{ outputs.type === 'RENTAL' ? 'more_horiz' : 'bedtime' }}</v-icon></div>
          <div class="service-cart-endpoint">
            <span>{{ $t('global.service.cart.' + (outputs.type === 'RENTAL' ? 'return' : 'checkout')) }}</span>
            <strong>{{ displayDate(savedDates[1]) || '—' }}</strong>
            <span>{{ displayWeekday(savedDates[1]) }}<template v-if="endpointTime(1)"><span v-if="savedDates[1]"> · </span><bdi>{{ endpointTime(1) }}</bdi></template></span>
          </div>
        </div>
        <!-- The open editor shows the deposit and the missing choices itself. -->
        <ul v-if="isRentalType && !bookingEditing && (savedLocation || rentalDeposit || savedRentalMissing)" class="service-cart-rental">
          <li v-if="savedLocation"><v-icon size="15" aria-hidden="true">place</v-icon><span>{{ savedLocation.title }}<small v-if="savedLocation.address">{{ savedLocation.address }}</small></span></li>
          <li v-if="rentalDeposit"><v-icon size="15" aria-hidden="true">savings</v-icon><span>{{ $t('global.service.rental.deposit') }}: <u-price :amount="rentalDeposit.amount" :currency="rentalDeposit.currency" /></span></li>
          <li v-if="savedRentalMissing" class="service-cart-rental__missing" role="status"><v-icon size="15" aria-hidden="true">error_outline</v-icon><span>{{ $t('global.service.rental.' + savedRentalMissing) }}</span></li>
        </ul>
      </template>
      <p v-if="!cartView" class="font-weight-bold mb-0">
        <v-icon :color="modern ? undefined : 'black'">book_online</v-icon>

        {{ $t(outputs.type === 'RENTAL' ? 'global.service.availability.rental_title' : 'global.service.booking.title') }}
      </p>
      <p v-if="!cartView" class="text-subtitle-2 mb-1">
        {{ $t(outputs.type !== 'RENTAL' ? 'global.service.booking.message' : rentalHourly ? 'global.service.availability.rental_intro_hourly' : 'global.service.availability.rental_intro') }}
      </p>

      <div v-if="!cartView || bookingEditing" :class="{ 'service-cart-editor': cartView }">
        <v-select
          v-if="rooms.length"
          :model-value="room?.id ?? null"
          :items="rooms"
          :item-title="roomLabel" item-value="id"
          :label="$t(outputs.type === 'RENTAL' ? 'global.service.capacity.rental_type' : 'global.service.capacity.room_type')"
          :hint="room ? undefined : $t('global.service.capacity.choose_type_first')"
          persistent-hint
          class="mb-2"
          :disabled="busy"
          variant="underlined"
          @update:model-value="selectRoom"
        />
        <div v-if="!cartView" class="d-flex border-between text-center align-items-center my-2">
          <div v-if="!modern" class="p-2">
            <v-btn icon variant="text" @click="en_cal = !en_cal">
              <flag
                :iso="en_cal ? 'gb' : getCurrentLanguage().flag"
                :squared="false"
              />
            </v-btn>
          </div>
          <div v-if="!rentalHourly && hasTime(outputs.checkin)" class="flex-grow-1 p-2">
            <span class="text-muted text-uppercase text-subtitle-2">{{ bookingStartLabel }}</span
            ><br />
            <b dir="ltr"
              >{{ bookingTimeLabel(outputs.checkin) }}</b
            >
          </div>
          <div v-if="!rentalHourly && hasTime(outputs.checkout)" class="flex-grow-1 p-2">
            <span class="text-muted text-uppercase text-subtitle-2"
              >{{ bookingEndLabel }}</span
            ><br />
            <b dir="ltr"
              >{{ bookingTimeLabel(outputs.checkout) }}</b
            >
          </div>
        </div>
        <p v-if="!cartView" class="s-product-service-form__help">{{ $t('global.service.availability.request_timezone', { timezone: bookingTimezone }) }}</p>
        <u-service-date-availability
          v-if="modern || cartView || rooms.length"
          :model-value="outputs.disabled || []"
          :selection="bookingSelection"
          :min="appointmentToday"
          :editable="false"
          :disabled="busy"
          :checkout-exclusive="!!rooms.length && !rentalHourly"
          highlight-range
          :allowed-dates="rooms.length ? nightAvailable : null"
          selection-mode="range"
          @visible-month="bookingMonth = $event"
          @update:selection="cartView ? draftBookingDates($event) : selectBookingDates($event)"
        />
        <s-product-service-rental-options
          v-if="isRentalType"
          :outputs="outputs"
          :shop="serviceShop"
          :product-currency="product.currency"
          :currency="shopperCurrency"
          :dates="rentalDraftDates"
          :times="rentalDraft.times"
          :location="rentalDraft.location"
          :today="appointmentToday"
          :now-hour="bookingClockHour"
          :slot-available="rooms.length ? rentalSlotOpen : null"
          :disabled="busy"
          :problem="rentalProblem"
          @update:times="setRentalTimes"
          @update:location="setRentalLocation"
        />
        <div v-if="cartView" class="s-product-service-form__request service-cart-editor__actions">
          <span v-if="bookingSelection.length === 1 && !rentalHourly" role="status">{{ $t('global.service.availability.choose_range_end') }}</span>
          <span v-else-if="bookingSelection.length > 1" role="status">{{ displayDate(bookingSelection[0]) }} – {{ displayDate(bookingSelection.at(-1)) }}</span>
          <v-btn v-if="savedDates.length && bookingSelection.length" variant="text" :disabled="busy" @click="draftBookingDates([]); bookingClearPending = true">{{ $t('global.service.availability.clear_booking_dates') }}</v-btn>
          <v-btn variant="text" :disabled="busy" @click="closeBookingEditor">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn variant="flat" color="on-surface" :disabled="busy || checkingStay || (!bookingClearPending && (bookingRange(bookingSelection).length < 2 || (!!rooms.length && !room)))" @click="applyBookingEditor">{{ $t('global.actions.apply') }}</v-btn>
        </div>
        <div v-else-if="(modern || rooms.length) && (bookingSelection.length || hasBookingDates)" class="s-product-service-form__request">
          <span v-if="bookingSelection.length === 1 && !rentalHourly" role="status">{{ $t('global.service.availability.choose_range_end') }}</span>
          <v-btn v-if="bookingDraft" variant="text" :disabled="busy" @click="cancelBookingDates">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn v-else variant="text" :disabled="busy" @click="clearBookingDates">{{ $t('global.service.availability.clear_booking_dates') }}</v-btn>
        </div>
        <u-date-range-picker
          v-if="!cartView && !modern && !rooms.length && Array.isArray(preferences.dates)"
          :end="legacyBookingValue(1)"
          :start="legacyBookingValue(0)"
          :allowed-dates="isAllowed"
          :events="isDisabled"
          :inert="busy || undefined"
          :first-day-of-week="
            !en_cal ? getCurrentLanguage().calendar.first_day_of_week : undefined
          "
          :locale="!en_cal ? getCurrentLanguage().full_locale : undefined"
          :min="appointmentToday"
          end-icon="logout"
          :end-label="bookingEndLabel"
          start-icon="login"
          :start-label="bookingStartLabel"
          @update:start="selectLegacyBookingDate(0, $event)"
          @update:end="selectLegacyBookingDate(1, $event)"
        ></u-date-range-picker>
      </div>
      <div v-if="bookingError" class="s-product-service-form__request">
        <span role="alert">{{ $t('global.service.availability.' + bookingError) }}</span>
        <v-btn v-if="bookingError === 'stay_check_failed' && !bookingEditing && !bookingDraft && bookingSelection.length === 2"
               variant="text" :disabled="busy" @click="checkSavedStay">{{ $t('global.service.availability.retry_preferences') }}</v-btn>
      </div>
    </div>
    <div v-if="rooms.length || hourlyCapacity" class="s-product-service-form__help" :class="{ 'service-cart-foot': cartView }" aria-live="polite">
      <p><v-icon v-if="cartView" size="15" aria-hidden="true">{{ outputs.capacity.approval === 'automatic' ? 'check_circle_outline' : 'schedule' }}</v-icon> {{ $t('global.service.capacity.' + (outputs.capacity.approval === 'automatic' ? 'automatic' : 'manual')) }}</p>
      <span v-if="capacityLoading || checkingStay">{{ $t('global.service.capacity.loading') }}</span>
      <div v-else-if="capacityError">
        {{ $t('global.service.capacity.load_error') }}
        <v-btn variant="text" size="small" @click="loadCapacity">{{ $t('global.service.availability.retry_preferences') }}</v-btn>
      </div>
      <span v-else-if="stayAvailable !== null">{{ $t(outputs.type === 'RENTAL' ? 'global.service.capacity.rental_left' : 'global.service.capacity.stay_left', { count: stayAvailable }) }}</span>
      <p v-if="capacityLimit !== null && capacityLimit < requestedCount">
        {{ $t('global.service.availability.quantity_unavailable') }}
      </p>
    </div>
    <div v-if="saveError" class="s-product-service-form__request">
      <span role="alert">{{ $t('global.service.availability.preferences_unsaved') }}</span>
      <v-btn variant="text" :disabled="busy || checkingStay" @click="bookingEditing ? applyBookingEditor() : saveBasketItemPreferences()">{{ $t('global.service.availability.retry_preferences') }}</v-btn>
    </div>
    <p v-if="(modern || cartView) && has_subscription" class="s-product-service-form__help" :class="cartView ? 'service-cart-panel service-cart-value' : 's-product-service-form__term'">
      <span>{{ $t(cartView ? 'global.service.cart.access_period' : 'global.service.subscription.title') }}</span>
      <b>{{ $t('global.service.cart.days', Number(outputs.subscription ?? outputs.days) || 0) }}</b>
    </p>
    <p v-if="(modern || cartView) && has_charge" class="s-product-service-form__help" :class="cartView ? 'service-cart-panel service-cart-value' : 's-product-service-form__term'">
      <span>{{ $t(cartView ? 'global.service.cart.starting_balance' : 'global.service.charge.title') }}</span>
      <b>{{ formatCount(outputs.charge) }} {{ $t('global.service.availability.units') }}</b>
    </p>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { isEqual } from "lodash-es";

import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import UTimeWeekPicker from "../../../../ui/time/week-picker/UTimeWeekPicker.vue";
import UDateRangePicker from "../../../../ui/date/range-picker/UDateRangePicker.vue";
import UServiceDateAvailability from "../../../../ui/date/service-availability/UServiceDateAvailability.vue";
import { serviceDateKey } from "../../../../ui/date/service-availability/service-calendar";
import {
  formatAppointmentRequest, getAppointmentDate, getAppointmentHours, isAppointmentPast,
  getServiceClock, getServiceTimezone,
} from "../service-appointment";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import SProductServiceRentalOptions from "./SProductServiceRentalOptions.vue";
import { isHourlyRental, rentalClock, rentalHours, rentalLengthProblem, rentalUnits, serviceAmount, serviceMoney } from "../service-rental";

export default {
  name: "SProductServiceForm",
  components: { UServiceDateAvailability, UDateRangePicker, UTimeWeekPicker, SProductServiceRentalOptions },
  mixins: [CurrencyMixin],
  emits: ["update:preferences", "capacity-limit", "saving"],
  props: {
    modern: { type: Boolean, default: false },
    cartView: Boolean,
    liveCapacity: Boolean,
    product: {
      require: true,
      type: Object,
    },
    basket: {
      //require: true,
    },
    basketItemId: [Number, String],
  },
  data: function () {
    return {
      en_cal: false,

      // ---------------------
      preferences: {},

      busy: false,
      saveError: false,
      preferenceRequest: 0,
      appointmentDate: null,
      appointmentCalendar: false,
      savedHourLimit: null,
      appointmentNow: Date.now(),
      appointmentTimer: null,
      bookingRoomId: null,
      bookingEditing: false,
      bookingClearPending: false,
      bookingSelection: [],
      bookingError: "",
      bookingMonth: null,
      remaining: {},
      capacityLoading: false,
      capacityError: false,
      capacityRequest: 0,
      stayRequest: 0,
      checkingStay: false,
      stayAvailable: null,
      // Rental choices not yet saved: [pickup hour, return hour] of an hourly rental and the location id.
      rentalDraft: { times: [], location: null },
      rentalProblem: "",
    };
  },

  computed: {
    rooms() { return this.has_booking ? this.outputs?.capacity?.rooms ?? [] : []; },
    room() { return this.rooms.find(room => room.id === this.bookingRoomId); },
    savedBooking() { return this.basket_item ? this.basket_item.preferences ?? {} : this.preferences; },
    savedDates() { return Array.isArray(this.savedBooking.dates) ? this.savedBooking.dates.map(serviceDateKey) : []; },
    savedRoom() { return this.rooms.find(room => room.id === this.savedBooking.room_type); },
    bookingDays() {
      const [start, end] = this.savedDates;
      return start && end ? (Date.parse(end) - Date.parse(start)) / 86400000 : 0;
    },
    hourlyCapacity() { return this.has_reserve && this.outputs?.capacity?.hourly != null; },
    isRentalType() { return this.outputs?.type === "RENTAL"; },
    rentalHourly() { return isHourlyRental(this.outputs); },
    rentalDraftDates() {
      const dates = this.bookingSelection.length ? this.bookingSelection : this.savedDates;
      return this.bookingRange(dates).length ? this.bookingRange(dates) : dates.slice(0, 1);
    },
    savedRentalHours() { return this.rentalHourly ? rentalUnits(this.outputs, this.savedBooking) ?? 0 : 0; },
    savedLocation() {
      const value = this.savedBooking.location;
      if (value && typeof value === "object") return value;
      return this.outputs.rental?.locations?.find((row) => row.id === value) ?? null;
    },
    // Checkout needs these; the cart says so before the shopper gets there.
    savedRentalMissing() {
      if (!this.isRentalType || !this.savedDates.length) return "";
      if (this.rentalHourly && !(Array.isArray(this.savedBooking.times) && this.savedBooking.times.length === 2)) return "times_required";
      return this.outputs.rental?.locations?.length && !this.savedLocation ? "location_required" : "";
    },
    // Amounts follow the line's prices: the order currency in the cart, the shopper's on the product page,
    // and the product's own in the dashboard preview, a cart row without a basket.
    shopperCurrency() {
      if (this.basket?.currency) return this.basket.currency;
      return this.cartView ? null : this.GetUserSelectedCurrency()?.code ?? null;
    },
    // Dashboard previews have no storefront shop; `in` checks without a dev warning.
    serviceShop() { return "getShop" in this ? this.getShop() ?? null : null; },
    rentalDeposit() {
      const deposit = Number(this.outputs.rental?.deposit);
      if (!this.isRentalType || !(deposit > 0) || !this.product.currency) return null;
      const count = Number(this.basket_item?.count) || 1;
      return serviceAmount(this.serviceShop, deposit * count, this.product.currency, this.shopperCurrency);
    },
    bookingClockHour() { return this.bookingTimezone ? getServiceClock(this.bookingTimezone, this.appointmentNow).hour : null; },
    requestedCount() { return Math.max(1, Number(this.basket_item?.count ?? this.product.limit_min) || 1); },
    capacityWindow() {
      if (this.room && this.bookingMonth && (!this.cartView || this.bookingEditing)) return { ...this.bookingMonth, room_type: this.room.id };
      if (this.hourlyCapacity && this.appointmentDate) return { start: this.appointmentDate, end: this.appointmentDate };
      return null;
    },
    bookingStartLabel() {
      return this.$t('global.service.availability.' + (this.outputs.type === 'RENTAL' ? 'pickup' : 'checkin'));
    },
    bookingEndLabel() {
      return this.$t('global.service.availability.' + (this.outputs.type === 'RENTAL' ? 'return' : 'checkout'));
    },
    bookingTimezone() {
      return this.has_booking ? getServiceTimezone(this.outputs) || "UTC" : null;
    },
    hasBookingDates() {
      return Array.isArray(this.preferences.dates) && this.preferences.dates.some(Boolean);
    },
    bookingDraft() {
      return this.rooms.length > 0 && this.hasBookingDates &&
        (this.room?.id !== this.preferences.room_type ||
          this.bookingSelection[0] !== serviceDateKey(this.preferences.dates[0]) ||
          this.bookingSelection.at(-1) !== serviceDateKey(this.preferences.dates[1]));
    },
    capacityLimit() {
      if (this.rooms.length) return this.stayAvailable;
      if (!this.hourlyCapacity) return null;
      const hour = this.selectedSlot;
      if (this.cartView && this.preferences.appointment?.date !== this.appointmentDate) return this.savedHourLimit;
      if (!this.appointmentHours.includes(hour) || !this.isAppointmentHourSelected(hour)) return null;
      const remaining = this.hourRemaining(hour);
      return Number.isInteger(remaining) ? remaining : null;
    },
    appointmentTimezone() {
      return this.has_reserve ? getServiceTimezone(this.outputs) : null;
    },
    appointmentToday() {
      const timezone = this.appointmentTimezone || this.bookingTimezone;
      return timezone
        ? getServiceClock(timezone, this.appointmentNow).date
        : null;
    },
    selectedSlot() {
      const appointment = this.preferences.appointment;
      return appointment?.hour + (appointment?.minute ?? 0) / 60;
    },
    appointmentHours() {
      return getAppointmentHours(this.outputs, this.appointmentDate, this.appointmentNow);
    },
    appointmentDateLabel() {
      return this.appointmentDate
        ? new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, {
            timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
          }).format(new Date(`${this.appointmentDate}T12:00:00Z`))
        : this.$t("global.service.availability.request_date");
    },
    appointmentRequestLabel() {
      return formatAppointmentRequest(this.preferences.appointment, this.getCurrentLanguage().full_locale);
    },
    appointmentRequestTimezone() {
      return getServiceTimezone(this.preferences.appointment) || this.appointmentTimezone;
    },
    appointmentPast() {
      return isAppointmentPast(this.preferences.appointment, this.appointmentRequestTimezone, this.appointmentNow);
    },
    show() {
      return (
        this.preferences &&
        (this.has_tasks || this.has_reserve || this.has_booking ||
          ((this.modern || this.cartView) && (this.has_subscription || this.has_charge)))
      );
    },

    outputs() {
      return this.product.outputs;
    },

    type() {
      const code = this.outputs?.type;
      return typeof code === "string" && Object.hasOwn(ServiceTypes, code) ? ServiceTypes[code] : null;
    },

    has_tasks() {
      return this.type?.form.includes("tasks") && this.taskList.length > 0;
    },
    taskList() {
      const tasks = this.outputs?.tasks;
      return Array.isArray(tasks) ? tasks.filter((task) => typeof task?.title === "string" && task.title.trim()) : [];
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
    blockedDateKeys() {
      return Array.isArray(this.outputs?.disabled) ? this.outputs.disabled.map(serviceDateKey).filter(Boolean) : [];
    },

    basket_item() {
      return this.basket?.items?.find((item) =>
        item.product_id === this.product.id && (this.basketItemId == null || String(item.id) === String(this.basketItemId)));
    },
    preferenceScope() {
      return this.basket_item ? `${this.product.id}:${this.basket.id}:${this.basket_item.id}` : String(this.product.id);
    },
  },

  watch: {
    busy(value) { this.$emit("saving", value); },
    capacityWindow() { this.loadCapacity(); },
    capacityLimit: {
      immediate: true,
      handler(limit) { this.$emit("capacity-limit", limit); },
    },
    appointmentTimezone() {
      this.appointmentNow = Date.now();
      this.appointmentDate = this.appointmentToday;
      this.appointmentCalendar = false;
      this.savedHourLimit = null;
      // Preview choices belong to the selected timezone; saved cart requests retain their snapshot.
      if (!this.basket_item && this.preferences.appointment) {
        this.preferences.appointment = null;
        this.$emit("update:preferences", this.copyPreferences(this.preferences));
      }
      this.refreshAppointmentTimer();
    },
    bookingTimezone() {
      this.appointmentNow = Date.now();
      this.refreshAppointmentTimer();
    },
    preferenceScope() {
      this.preferenceRequest++;
      this.busy = false;
      this.saveError = false;
      this.bookingEditing = false;
      this.refreshPreferences();
      this.checkSavedStay();
    },
    "basket_item.preferences": {
      // The cart drawer and the checkout can both display the same line.
      flush: "sync",
      handler(value, previous) {
        if (!this.cartView || this.busy || !this.basket_item || isEqual(value, previous)) return;
        this.bookingEditing = false;
        this.saveError = false;
        this.refreshPreferences();
        this.checkSavedStay();
      },
    },
  },

  created() {
    this.refreshPreferences();
  },
  mounted() {
    this.refreshAppointmentTimer();
    this.checkSavedStay();
  },
  beforeUnmount() {
    clearInterval(this.appointmentTimer);
    if (this.busy) this.$emit("saving", false);
    this.preferenceRequest++;
    this.capacityRequest++;
    this.stayRequest++;
  },

  methods: {
    async loadCapacity() {
      const request = ++this.capacityRequest;
      this.remaining = {};
      this.capacityError = false;
      this.capacityLoading = false;
      if (!this.liveCapacity || !this.capacityWindow) return;
      this.capacityLoading = true;
      try {
        const { data } = await axios.get(window.XAPI.GET_PRODUCT_SERVICE_CAPACITY(this.getShop().name, this.product.id), { params: this.capacityWindow });
        if (request !== this.capacityRequest) return;
        if (!data?.remaining || typeof data.remaining !== 'object') throw new Error('Invalid capacity response');
        this.remaining = data.remaining;
      } catch {
        if (request === this.capacityRequest) this.capacityError = true;
      } finally {
        if (request === this.capacityRequest) this.capacityLoading = false;
      }
    },
    selectRoom(id) {
      if (this.busy || this.bookingRoomId === id || !this.rooms.some(room => room.id === id)) return;
      if (!this.cartView && id === this.preferences.room_type) {
        this.cancelBookingDates();
        return;
      }
      this.stayRequest++;
      this.checkingStay = false;
      this.bookingRoomId = id;
      this.bookingClearPending = false;
      this.bookingSelection = [];
      this.bookingError = "";
      if (!this.cartView) this.stayAvailable = null;
    },
    nightAvailable(key) {
      if (!this.room) return false;
      if (this.rentalHourly) {
        const [open, close] = rentalHours(this.outputs);
        for (let slot = open + 1; slot <= close; slot++) if (this.rentalSlotOpen(key, slot, true)) return true;
        return false;
      }
      const count = this.liveCapacity ? this.remaining[key] : this.room.overrides?.[key] ?? this.room.capacity;
      return count >= this.requestedCount;
    },
    /** Slot h of an hourly rental covers the clock hour h-1 to h. An unloaded slot counts as open unless strict. */
    rentalSlotOpen(date, slot, strict = false) {
      if (!this.room) return false;
      if (date === this.appointmentToday && slot - 1 <= this.bookingClockHour) return false;
      const key = `${date}:${String(slot).padStart(2, "0")}`;
      // An hour exception wins over a whole-day exception, which wins over the type's capacity.
      const count = this.liveCapacity ? this.remaining[key] : this.room.overrides?.[key] ?? this.room.overrides?.[date] ?? this.room.capacity;
      return count === undefined ? !strict : count >= this.requestedCount;
    },
    roomLabel(room) {
      const price = Number(room?.price);
      if (!room || !(price > 0) || !this.product.currency) return room?.title;
      const unit = this.rentalHourly ? "hour" : this.isRentalType ? "day" : "night";
      const amount = serviceMoney(this.serviceShop, price, this.product.currency, this.shopperCurrency, this.getCurrentLanguage().full_locale);
      return `${room.title} · ${this.$t("global.service.capacity.extra_" + unit, { amount })}`;
    },
    endpointTime(index) {
      if (this.rentalHourly) {
        const hour = this.savedBooking.times?.[index];
        return Number.isInteger(hour) ? rentalClock(hour, this.getCurrentLanguage().full_locale) : "";
      }
      const time = this.outputs[index ? "checkout" : "checkin"];
      return this.hasTime(time) ? this.bookingTimeLabel(time) : "";
    },
    /** A complete [start, end] selection; an hourly rental may begin and end on one day. */
    bookingRange(dates) {
      if (dates.length >= 2) return [dates[0], dates.at(-1)];
      return dates.length === 1 && this.rentalHourly ? [dates[0], dates[0]] : [];
    },
    resetRentalDraft() {
      const location = this.preferences.location;
      this.rentalDraft = {
        times: Array.isArray(this.preferences.times) ? [...this.preferences.times] : [],
        location: location && typeof location === "object" ? location.id : location ?? null,
      };
      this.rentalProblem = "";
    },
    // '' when the rental choices are complete; 'pending' while the product page waits for both hours.
    rentalCheck(range) {
      if (!this.isRentalType) return "";
      const times = this.rentalDraft.times;
      if (this.rentalHourly) {
        const [from, to] = times;
        if (from == null || to == null) return this.cartView ? "times" : "pending";
        const [open, close] = rentalHours(this.outputs);
        if (from < open || to > close || (range[0] === range[1] && to <= from)) return "time";
        if (range[0] === this.appointmentToday && from <= this.bookingClockHour) return "time";
      }
      return rentalLengthProblem(this.outputs, { dates: range, times }) ?? "";
    },
    applyRentalDraft() {
      if (!this.isRentalType) return;
      if (this.rentalHourly) this.preferences.times = [...this.rentalDraft.times];
      else delete this.preferences.times;
      if (this.rentalDraft.location) this.preferences.location = this.rentalDraft.location;
      else delete this.preferences.location;
    },
    setRentalTimes(times) {
      if (this.busy) return;
      this.rentalDraft.times = times;
      this.rentalProblem = "";
      if (this.cartView) return;
      if (this.bookingSelection.length) this.selectBookingDates(this.bookingSelection);
      else if (this.hasBookingDates) this.selectLegacyBookingDate(0, null, true);
    },
    setRentalLocation(id) {
      if (this.busy) return;
      this.rentalDraft.location = id;
      this.rentalProblem = "";
      if (this.cartView) return;
      this.applyRentalDraft();
      this.onChange();
    },
    hourRemaining(hour) {
      const key = this.appointmentDate + ':' + String(Math.floor(hour)).padStart(2, '0');
      const exact = key + ':' + String(Math.round(hour * 60) % 60).padStart(2, '0');
      return this.liveCapacity ? this.remaining[Number.isInteger(hour) ? key : exact]
        : this.outputs.capacity?.overrides?.[exact] ?? this.outputs.capacity?.overrides?.[key] ?? this.outputs.capacity?.hourly;
    },
    refreshAppointmentTimer() {
      clearInterval(this.appointmentTimer);
      this.appointmentTimer = this.appointmentTimezone || this.has_booking
        ? setInterval(() => { this.appointmentNow = Date.now(); }, 60000)
        : null;
    },
    isAppointmentHourSelected(hour) {
      return this.appointmentRequestTimezone === this.appointmentTimezone &&
        this.preferences.appointment?.date === this.appointmentDate &&
        this.selectedSlot === hour;
    },
    bookingTimeLabel(value) {
      return `${String(value.HH).padStart(2, '0')}:${String(value.mm).padStart(2, '0')}`;
    },
    formatCivilDate(value, options) {
      const key = serviceDateKey(value);
      if (!key) return "";
      const language = this.getCurrentLanguage();
      return new Intl.DateTimeFormat(language.full_locale, {
        calendar: language.calendar.calendar === "persian" ? "persian" : "gregory",
        timeZone: "UTC", ...options,
      }).format(new Date(`${key}T12:00:00Z`));
    },
    displayDate(value) {
      return this.formatCivilDate(value, { month: "short", day: "numeric" });
    },
    displayWeekday(value) {
      return this.formatCivilDate(value, { weekday: "long" });
    },
    formatCount(value) {
      return new Intl.NumberFormat(this.getCurrentLanguage().full_locale).format(Number(value) || 0);
    },
    /** The saved type, or the only type there is, so a customer never has to pick from a list of one. */
    startRoomId() {
      return this.preferences.room_type ?? (this.rooms.length === 1 ? this.rooms[0].id : null);
    },
    toggleBookingEditor() {
      if (this.bookingEditing) return this.closeBookingEditor();
      this.bookingEditing = true;
      this.bookingClearPending = false;
      this.resetRentalDraft();
      this.bookingRoomId = this.startRoomId();
      this.bookingSelection = this.preferences.dates.map(serviceDateKey).filter(Boolean);
    },
    closeBookingEditor() {
      if (this.busy) return;
      this.bookingEditing = false;
      if (this.saveError && this.basket_item) {
        this.saveError = false;
        this.refreshPreferences();
        this.checkSavedStay();
      } else this.cancelBookingDates();
      this.$nextTick(() => this.$refs.rangeTrigger?.$el?.focus());
    },
    draftBookingDates(dates) {
      this.stayRequest++;
      this.checkingStay = false;
      this.bookingClearPending = false;
      this.bookingError = "";
      this.rentalProblem = "";
      this.bookingSelection = dates;
    },
    async applyBookingEditor() {
      if (!this.bookingEditing || this.checkingStay || this.busy) return;
      if (this.bookingClearPending) {
        await this.clearBookingDates();
        if (this.saveError) return;
      } else if (this.bookingRange(this.bookingSelection).length < 2 || !await this.selectBookingDates(this.bookingSelection)) return;
      if (this.bookingEditing) {
        this.bookingEditing = false;
        this.$nextTick(() => this.$refs.rangeTrigger?.$el?.focus());
      }
    },
    async selectBookingDates(dates, checkingSaved = false) {
      if (this.busy || !this.has_booking) return;
      const request = ++this.stayRequest;
      this.checkingStay = false;
      if (!this.cartView) this.stayAvailable = null;
      this.bookingError = "";
      this.rentalProblem = "";
      this.bookingSelection = dates;
      const range = this.bookingRange(dates);
      if (range.length < 2) return;
      const rentalProblem = this.rentalCheck(range);
      if (rentalProblem) {
        if (!checkingSaved && rentalProblem !== "pending") this.rentalProblem = rentalProblem;
        return;
      }
      const hours = this.rentalHourly ? { from_hour: this.rentalDraft.times[0], to_hour: this.rentalDraft.times[1] } : {};
      if (this.rooms.length) {
        if (!this.room) return;
        let available;
        // Check the whole stay, including occupied nights between two different calendar pages.
        if (this.liveCapacity) {
          this.checkingStay = true;
          try {
            const { data } = await axios.get(window.XAPI.GET_PRODUCT_SERVICE_CAPACITY(this.getShop().name, this.product.id), {
              params: { room_type: this.room.id, start: range[0], end: range[1], stay: 1, ...hours },
            });
            if (request !== this.stayRequest) return;
            if (!Number.isInteger(data.available)) throw new Error('Invalid capacity response');
            available = data.available;
          } catch {
            if (request !== this.stayRequest) return;
            this.bookingError = 'stay_check_failed';
            if (!checkingSaved && !this.cartView) this.bookingSelection = [range[0]];
            return;
          } finally {
            if (request === this.stayRequest) this.checkingStay = false;
          }
        } else {
          // A saved range may contain only its endpoints. Overrides apply to occupied nights,
          // and to every day an hourly rental touches.
          const last = this.rentalHourly ? 1 : 0;
          // Hour exceptions (`Y-m-d:HH`) are checked by the server when the range is saved.
          const overrides = Object.entries(this.room.overrides ?? {}).filter(([day]) => day.length === 10 && day >= range[0] && (last ? day <= range[1] : day < range[1]));
          const nights = (Date.parse(range[1]) - Date.parse(range[0])) / 86400000 + last;
          available = Math.min(overrides.length < nights ? this.room.capacity : Infinity, ...overrides.map(([, count]) => Number(count)));
        }
        if (checkingSaved) {
          this.stayAvailable = available;
          return;
        }
        if (available < this.requestedCount) {
          this.bookingError = 'stay_full';
          this.bookingSelection = [range[0]];
          return;
        }
        this.stayAvailable = available;
        this.preferences.room_type = this.room.id;
      }
      if (checkingSaved) return;
      this.preferences.dates = [range[0], range[1]];
      this.applyRentalDraft();
      const saved = this.onChange();
      if (this.cartView) await saved;
      return request === this.stayRequest && !this.saveError;
    },
    checkSavedStay() {
      if ((this.liveCapacity || this.cartView) && this.room && !this.bookingDraft && this.bookingSelection.length === 2) {
        return this.selectBookingDates(this.bookingSelection, true);
      }
    },
    cancelBookingDates() {
      this.stayRequest++;
      this.bookingRoomId = this.startRoomId();
      this.bookingSelection = this.preferences.dates.map(serviceDateKey).filter(Boolean);
      this.bookingError = "";
      this.resetRentalDraft();
      this.checkingStay = false;
      this.stayAvailable = null;
      this.checkSavedStay();
    },
    clearBookingDates() {
      if (this.busy || !this.has_booking) return;
      this.stayRequest++;
      this.checkingStay = false;
      this.bookingError = "";
      this.stayAvailable = null;
      this.bookingSelection = [];
      this.rentalProblem = "";
      if (!this.hasBookingDates && !this.saveError) return;
      this.preferences.dates = [];
      delete this.preferences.times;
      this.rentalDraft.times = [];
      return this.onChange();
    },
    legacyBookingValue(index) {
      const date = serviceDateKey(this.preferences.dates[index]);
      return date ? new Date(`${date}T12:00:00`) : null;
    },
    selectLegacyBookingDate(index, value, keep = false) {
      if (this.busy || !this.has_booking) return;
      // The legacy picker emits an ISO instant for the shopper's local calendar day.
      const date = value ? serviceDateKey(new Date(value)) : null;
      const dates = this.preferences.dates.map(serviceDateKey);
      if (!keep) dates[index] = date;
      const [start, end] = dates;
      if ((value && (!date || date < this.appointmentToday)) || (start && end && (this.rentalHourly ? end < start : end <= start))) {
        this.bookingError = "invalid_booking_dates";
        return;
      }
      if (this.isDisabled(date) || (start && end && this.blockedDateKeys.some((key) => key >= start && key <= end))) {
        this.bookingError = "blocked_range";
        return;
      }
      this.bookingError = "";
      const problem = start && end ? this.rentalCheck([start, end]) : "";
      this.rentalProblem = problem === "pending" ? "" : problem;
      if (this.rentalProblem) return;
      this.preferences.dates = dates;
      this.applyRentalDraft();
      this.onChange();
    },
    isAppointmentDateAllowed(value) {
      return getAppointmentHours(this.outputs, getAppointmentDate(value), Date.now()).length > 0;
    },
    selectAppointmentDate(value) {
      const date = getAppointmentDate(value);
      if (this.busy || !date || !this.isAppointmentDateAllowed(value)) return;
      this.appointmentCalendar = false;
      if (date === this.appointmentDate) return;
      if (this.cartView) this.savedHourLimit = this.capacityLimit;
      this.appointmentDate = date;
      this.appointmentNow = Date.now();
      // Browsing another date in the cart keeps the existing request until a replacement hour is chosen.
      if (!this.cartView) this.clearAppointmentRequest();
    },
    selectAppointmentHour(hour) {
      if (this.busy || !this.appointmentTimezone ||
          (this.hourlyCapacity && !(this.hourRemaining(hour) >= this.requestedCount)) ||
          !getAppointmentHours(this.outputs, this.appointmentDate, Date.now()).includes(hour)) return;
      this.preferences.appointment = { date: this.appointmentDate, hour: Math.floor(hour),
        ...((this.outputs.slot_minutes ?? 60) < 60 ? { minute: Math.round(hour * 60) % 60 } : {}) };
      this.onChange();
    },
    clearAppointmentRequest() {
      if (this.busy || !this.preferences.appointment) return;
      this.preferences.appointment = null;
      this.savedHourLimit = null;
      this.onChange();
    },
    copyPreferences(value) {
      return value && typeof value === "object" && !Array.isArray(value) ? JSON.parse(JSON.stringify(value)) : {};
    },
    refreshPreferences() {
      this.stayRequest++;
      this.stayAvailable = null;
      this.checkingStay = false;
      this.savedHourLimit = null;
      this.preferences = this.copyPreferences(this.basket_item?.preferences);
      if (this.has_booking) {
        if (!Array.isArray(this.preferences.dates)) this.preferences.dates = [];
      }
      this.bookingRoomId = this.startRoomId();
      this.bookingSelection = this.has_booking ? this.preferences.dates.map(serviceDateKey).filter(Boolean) : [];
      this.appointmentDate = getAppointmentDate(this.preferences.appointment?.date) || this.appointmentToday;
      this.appointmentCalendar = false;
      this.bookingError = "";
      this.resetRentalDraft();
      this.$emit("update:preferences", this.copyPreferences(this.preferences));
    },
    /**
     * Use by external components.
     */
    getPreferences() {
      return this.preferences;
    },

    onChange() {
      if (this.basket_item) return this.saveBasketItemPreferences();
      else this.$emit("update:preferences", this.copyPreferences(this.preferences));
    },

    async saveBasketItemPreferences() {
      const item = this.basket_item;
      if (!item || this.busy) return;
      const basket = this.basket;
      const scope = this.preferenceScope;
      const request = ++this.preferenceRequest;
      const current = () => this.preferenceRequest === request && this.preferenceScope === scope;
      const preferences = this.copyPreferences(this.preferences);
      this.busy = true;
      this.saveError = false;
      try {
        const { data } = await axios.put(
          window.XAPI.PUT_BASKET_ITEM_PREFERENCES(
            this.getShop().name,
            this.product.id,
          ),
          {
            basket_id: basket.id,
            basket_item_id: item.id,
            variant_id: null,
            preferences,
          },
        );
        if (!current()) return;
        if (data.error || data.item?.id !== item.id) {
          this.saveError = true;
          if (data.error_msg) NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        Object.assign(this.basket_item, data.item);
        this.preferences = this.copyPreferences(data.item.preferences ?? preferences);
        this.resetRentalDraft();
        this.$emit("update:preferences", this.copyPreferences(this.preferences));
        if (data.price_multiplier) this.setBasketBill(this.basket, data.bill);
        NotificationService.showSuccessAlert(null, this.$t("global.basket_item_message.notifications.success"));
      } catch (error) {
        if (!current()) return;
        this.saveError = true;
        NotificationService.showLaravelError(error);
      } finally {
        if (current()) this.busy = false;
      }
    },

    //------------------------------- Booking ------------------------------------
    isDisabled(date) {
      return this.blockedDateKeys.includes(serviceDateKey(date));
    },

    isAllowed(date) {
      const key = serviceDateKey(date);
      return !!key && key >= this.appointmentToday && !this.blockedDateKeys.includes(key);
    },
    hasTime(check_time) {
      if (!check_time) return false;
      const { HH, mm } = check_time;
      return HH != null && mm != null;
    },
    //-------------------------------  ------------------------------------
  },
};
</script>

<style lang="scss" scoped>
.service-cart-form {
  --service-ink: rgb(var(--v-theme-on-surface));
  --service-caption: rgba(var(--v-theme-on-surface), .72);
  --service-rule: rgba(var(--v-theme-on-surface), .15);
  color: var(--service-ink);
  font-variant-numeric: tabular-nums;
  min-width: 0;
  container-type: inline-size;
  .service-cart-panel {
    background: rgba(var(--v-theme-on-surface), .038);
    border-radius: 12px;
    padding: 14px 18px;
    margin-bottom: 0 !important;
  }
  .service-cart-tasks {
    margin-block: 4px 10px;
    summary { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; cursor: pointer; list-style: none; }
    summary::-webkit-details-marker { display: none; }
    &__chevron { color: var(--service-caption); transition: transform .15s ease; }
    &[open] .service-cart-tasks__chevron { transform: rotate(90deg); }
    [dir="rtl"] & .service-cart-tasks__chevron { transform: scaleX(-1); }
    [dir="rtl"] &[open] .service-cart-tasks__chevron { transform: rotate(90deg); }
    ul { display: grid; gap: 5px; margin-block: 8px 2px; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 8px; font-size: 12px; line-height: 17px; }
    li::before { content: ""; flex: none; inline-size: 16px; block-size: 16px; border: 1.33px solid rgba(var(--v-theme-on-surface), .3); border-radius: 50%; }
    &--main summary { font-size: 13px; font-weight: 600; pointer-events: none; }
    &--main .service-cart-tasks__chevron { display: none; }
  }
  .service-cart-title, .service-cart-headline > strong { font-size: 15px; font-weight: 650; }
  .service-cart-headline, .service-cart-zone, .service-cart-bar, .s-product-service-form__date-row {
    display: flex; align-items: center; flex-wrap: wrap; gap: 5px 9px;
  }
  .service-cart-bar, .s-product-service-form__date-row { justify-content: space-between; gap: 5px 14px; }
  .service-cart-zone, .service-cart-endpoint > span, .service-cart-value > span { color: var(--service-caption); font-size: 12px; }
  .service-cart-zone { gap: 4px; }
  .service-cart-bar > .v-btn, .s-product-service-form__date-row > .v-btn {
    min-height: 34px; padding-inline: 8px; font-size: 13px; font-weight: 600; text-transform: none; letter-spacing: normal;
  }
  .service-cart-route { display: grid; grid-template-columns: minmax(0, 1fr) minmax(28px, .7fr) minmax(0, 1fr); align-items: center; gap: 10px; margin-block: 8px 2px; }
  .service-cart-route__line {
    display: flex; align-items: center; gap: 8px; color: var(--service-caption);
    &::before, &::after { content: ''; height: 1px; background: var(--service-rule); flex: 1; }
  }
  .service-cart-endpoint { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
  .service-cart-route .service-cart-endpoint:last-child { text-align: end; }
  .service-cart-endpoint strong, .service-cart-value > b {
    font-size: clamp(20px, 4.1cqw, 29px); line-height: 1.24; font-weight: 650; color: var(--service-ink);
  }
  .service-cart-editor { margin-block-start: 14px; border-block-start: 1px solid var(--service-rule); padding-block-start: 12px; }
  .service-cart-editor > .u-service-date-availability { max-width: 380px; margin-inline: auto; }
  .service-cart-editor__actions {
    justify-content: flex-end; gap: 4px 8px;
    > span { flex: 1 1 110px; color: var(--service-caption); }
  }
  .s-product-service-form__appointment { padding: 0; }
  .service-cart-schedule {
    display: grid; grid-template-columns: minmax(115px, .75fr) minmax(0, 1.3fr); gap: 12px; align-items: center;
    margin-block-start: 9px;
  }
  .s-product-service-form__hours { margin: 0; }
  .s-product-service-form__hours > .v-btn {
    min-width: 80px; min-height: 53px; padding-inline: 12px; border: 1px solid var(--service-rule); border-radius: 8px;
    background: rgb(var(--v-theme-surface)); color: var(--service-ink); text-transform: none;
    &[aria-pressed=true] { border-color: var(--service-ink); background: var(--service-ink); color: rgb(var(--v-theme-surface)); }
    :deep(.v-btn__content) { display: grid; grid-template-columns: auto auto; justify-content: start; gap: 2px 6px; text-align: start; }
    bdi { font-size: 15px; font-weight: 650; }
    small { grid-column: 1/-1; margin-inline-start: 0 !important; font-size: 12px; line-height: 16px; }
  }
  .s-product-service-form__appointment .s-product-service-form__request { justify-content: flex-end; margin-top: 2px; }
  .s-product-service-form__appointment .s-product-service-form__request > .v-btn { min-height: 30px; font-size: 12px; }
  .service-cart-rental {
    display: grid; gap: 4px; margin: 10px 0 0; padding: 0; list-style: none; color: var(--service-caption); font-size: 12px; line-height: 18px;
    > li { display: flex; align-items: flex-start; gap: 6px; min-width: 0; overflow-wrap: anywhere; }
    > li > .v-icon { flex-shrink: 0; margin-block-start: 1px; }
    small { display: block; }
  }
  .service-cart-rental__missing { color: rgb(var(--v-theme-error)); font-weight: 500; }
  .service-cart-foot { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 5px 16px; margin-block-start: 9px; font-size: 12px; }
  .service-cart-foot > p { margin: 0; }
  .service-cart-value { display: grid; gap: 3px; }
}
@container (max-width: 380px) {
  .service-cart-form .service-cart-panel { padding: 12px; }
  .service-cart-form .service-cart-schedule { grid-template-columns: minmax(0, 1fr); }
}
@media (pointer: coarse) {
  .service-cart-form .service-cart-bar > .v-btn, .service-cart-form .s-product-service-form__date-row > .v-btn,
  .service-cart-form .s-product-service-form__appointment .s-product-service-form__request > .v-btn,
  .service-cart-form .service-cart-tasks summary { min-height: 44px; }
}
.s-product-service-form {
  &--modern { font-family: inherit; font-size: 13px; line-height: 20px; }
  &--modern > div > .font-weight-bold { font-size: 14px; line-height: 22px; font-weight: 500 !important; }
  &--modern .text-subtitle-2 { font-family: inherit !important; font-size: 13px !important; line-height: 20px; font-weight: 400; color: rgba(var(--v-theme-on-surface), 0.7); }
  &--modern .tasks .-item:before { color: rgb(var(--v-theme-primary)); }
  &__appointment { padding-block: 8px; }
  &__calendar { width: min(360px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto; padding: 16px; }
  &__date-row, &__request { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
  &__date-row > .v-btn { min-height: 44px; font-family: inherit; text-transform: none; letter-spacing: normal; }
  &__timezone, &__help { color: rgba(var(--v-theme-on-surface), 0.7); font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }
  &__hours { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 12px; }
  &__hours > .v-btn { min-height: 44px; min-width: 68px; font-family: inherit; font-size: 13px; letter-spacing: normal; }
  &__hours > .v-btn[aria-pressed="true"] { border-width: 2px; }
  &__help { margin: 6px 0 0; }
  // Product page: "Subscription  30 days" on one line.
  &__term { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
  &__term > b { color: rgb(var(--v-theme-on-surface)); }
  &__request { margin-block-start: 10px; font-size: 13px; line-height: 20px; }
  &__request > .v-btn { min-height: 44px; padding-inline: 10px; text-transform: none; letter-spacing: normal; }
}
.tasks {
  p {
    margin: 2px 0;
  }

  .-item {
    &:before {
      content: "⬤ ";
      color: #0288d1;
      font-family: initial;
      font-size: 12px;
      vertical-align: baseline;
      margin-right: 5px;
    }
  }
}

.v-locale--is-rtl {
  .tasks {
    .-item {
      &:before {
        margin-right: unset;
        margin-left: 5px;
      }
    }
  }
}
</style>
