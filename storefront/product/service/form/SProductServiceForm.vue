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
  <div v-if="show" class="s-product-service-form--modern text-start position-relative" :class="{ 'service-cart-form': cartView }">
    <u-loading-progress v-if="busy" />

    <!-- ----------------------- Included work ----------------------- -->
    <details v-if="has_tasks" class="service-tasks" :open="!has_reserve && !has_booking">
      <summary>
        <v-icon size="19" aria-hidden="true">playlist_add_check</v-icon>
        {{ $t('global.service.cart.included_work') }}
        <small>{{ $t('global.service.cart.steps', { count: taskList.length }, taskList.length) }}</small>
        <v-icon size="18" aria-hidden="true">expand_more</v-icon>
      </summary>
      <ol>
        <li v-for="(task, i) in taskList" :key="i">
          <span>{{ formatCount(i + 1) }}</span>
          <bdi>{{ task.title }}</bdi>
        </li>
      </ol>
    </details>

    <!-- ----------------------- Appointment ----------------------- -->
    <section v-if="has_reserve && appointmentTimezone" class="service-visit">
      <div class="service-visit__heading">
        <strong>{{ $t(cartView ? "global.service.cart.appointment_time" : "global.service.availability.request_date") }}</strong>
        <span class="service-duration">
          <v-icon size="15" aria-hidden="true">schedule</v-icon>
          {{ slotDuration }}
        </span>
        <button v-if="cartView && appointmentRequestLabel" type="button" class="service-link"
          :aria-expanded="appointmentEditing" :disabled="busy" @click="toggleAppointmentEditor">
          {{ $t(appointmentEditing ? 'global.actions.cancel' : 'global.service.cart.change_date') }}
        </button>
      </div>
      <div v-if="!cartView || !appointmentRequestLabel || appointmentEditing" class="service-visit__picker">
        <div v-if="customerTimezone" class="service-visit__zones">
          <v-autocomplete
            :model-value="customerTimezone"
            :items="timezones"
            :custom-filter="serviceTimezoneFilter"
            :label="$t('order_page.service.your_timezone')"
            :disabled="busy"
            prepend-inner-icon="language"
            density="comfortable"
            variant="outlined"
            rounded="lg"
            hide-details
            @update:model-value="changeCustomerTimezone"
          />
          <span class="service-zone">
            <v-icon size="15" aria-hidden="true">storefront</v-icon>
            {{ $t('order_page.service.provider_time') }} · <bdi dir="ltr">{{ appointmentTimezone }}</bdi>
          </span>
        </div>
        <div class="service-visit__month">
          <v-menu v-model="appointmentCalendar" :close-on-content-click="false">
            <template #activator="{ props }">
              <button v-bind="props" type="button" class="service-calendar-trigger" :disabled="busy"
                :aria-label="$t('global.service.availability.request_date') + ' · ' + appointmentDateLabel">
                <v-icon size="18" aria-hidden="true">calendar_today</v-icon>
                {{ appointmentMonth }}
                <v-icon size="17" aria-hidden="true">expand_more</v-icon>
              </button>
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
          <button type="button" class="service-shift" :disabled="busy || dayStart <= appointmentToday"
            :aria-label="$t('global.actions.previous')" @click="shiftDays(-1)">
            <v-icon size="20" aria-hidden="true">chevron_left</v-icon>
          </button>
          <button type="button" class="service-shift" :disabled="busy || !canShiftForward"
            :aria-label="$t('global.actions.next')" @click="shiftDays(1)">
            <v-icon size="20" aria-hidden="true">chevron_right</v-icon>
          </button>
        </div>
        <div class="service-days" role="group" :aria-label="$t('global.service.availability.request_date')">
          <button v-for="day in appointmentDays" :key="day.date" type="button" class="service-choice"
            :aria-pressed="day.date === appointmentDate" :aria-label="day.label"
            :disabled="busy || !day.enabled" @click="selectAppointmentDate(day.date)">
            <span>{{ day.weekday }}</span>
            <b>{{ day.number }}</b>
          </button>
        </div>

        <div class="service-visit__heading">
          <strong>{{ $t('global.service.availability.request_time') }}</strong>
          <span class="service-zone" :class="{ 'service-zone--local': dualTime }">
            <v-icon size="15" aria-hidden="true">language</v-icon>
            <bdi>{{ $t('global.service.availability.request_timezone', { timezone: dualTime ? customerTimezone : appointmentTimezone }) }}</bdi>
          </span>
        </div>
        <p v-if="!appointmentHours.length" class="s-product-service-form__help" role="status">{{ $t('global.service.availability.request_no_times') }}</p>
        <div v-for="group in appointmentGroups" :key="group.slots[0].hour" role="group" :aria-label="group.period" class="service-times">
          <small><v-icon size="16" aria-hidden="true">{{ group.icon }}</v-icon><span>{{ group.period }}</span></small>
          <div class="service-times__slots">
            <button v-for="slot in group.slots" :key="slot.hour" type="button" class="service-choice"
              :class="{ 'service-choice--full': slot.full }"
              :aria-pressed="isAppointmentHourSelected(slot.hour)"
              :disabled="busy || slot.full || (hourlyCapacity && slot.remaining == null)"
              @click="selectAppointmentHour(slot.hour)">
              <span>
                <v-icon v-if="isAppointmentHourSelected(slot.hour)" size="14" aria-hidden="true">check</v-icon>
                <bdi dir="ltr">{{ slot.customerTime || slot.time }}</bdi>
              </span>
              <small v-if="slot.customerOffset" dir="ltr">{{ slot.customerOffset }}</small>
              <small v-if="slot.customerDay" class="service-local-day">{{ slot.customerDay }}</small>
              <small v-if="slot.customerTime" class="service-provider-clock">
                <v-icon size="13" aria-hidden="true">storefront</v-icon>
                <span class="d-sr-only">{{ $t('order_page.service.provider_time') }}</span>
                <bdi dir="ltr">{{ slot.time }}</bdi>
              </small>
              <small v-if="slot.remaining != null">{{ $t('global.service.capacity.left', { count: slot.remaining }) }}</small>
            </button>
          </div>
        </div>
        <p v-if="!hourlyCapacity" class="s-product-service-form__help">{{ $t('global.service.availability.request_help') }}</p>
      </div>
      <div v-if="appointmentRequestLabel" class="service-selection" role="status">
        <span>
          <small>{{ $t('global.service.availability.request_summary') }}</small>
          <bdi v-if="customerRequestLabel">{{ customerRequestLabel }} · {{ customerTimezone }}</bdi>
          <small v-if="customerRequestLabel">{{ $t("order_page.service.provider_time") }}</small>
          <bdi>{{ appointmentRequestLabel }}{{ appointmentEnd ? ' – ' + appointmentEnd : '' }} · {{ appointmentRequestTimezone }}</bdi>
          <strong v-if="appointmentPast" class="text-error">{{ $t('global.commons.not_available') }}</strong>
        </span>
        <button type="button" class="service-link" :disabled="busy" @click="clearAppointmentRequest">{{ $t('global.service.availability.request_clear') }}</button>
      </div>
      <label v-if="canRequestReminder" class="service-visit__reminder">
        <input type="checkbox" :checked="preferences.appointment.email_reminder === true" :disabled="busy"
          @change="changeReminder($event.target.checked)" />
        {{ $t("order_page.service.appointment_reminder") }}
      </label>
    </section>
    <!-- Weekly requests allow more than one preferred hour. -->
    <section v-else-if="has_reserve" class="service-week">
      <strong>{{ $t('global.service.cart.weekly_times') }}</strong>
      <p class="s-product-service-form__help">{{ $t('global.service.appointment.message') }}</p>
      <u-time-week-picker
        v-model="preferences.days"
        :inert="busy || undefined"
        :restrictions="outputs.days"
        :modern="modern || cartView"
        class="my-2 max-width-field-large mx-auto"
        editable
        @change="onChange"
      />
    </section>

    <!-- ----------------------- Booking ----------------------- -->
    <div v-if="has_booking" class="service-booking" @keydown.esc="cartView && bookingEditing && closeBookingEditor()">
      <div>
        <div class="service-booking__heading">
          <strong>{{ (cartView && savedRoom?.title) || $t(isRentalType ? 'global.service.availability.rental_title' : 'global.service.booking.title') }}</strong>
          <v-btn v-if="cartView" ref="rangeTrigger" variant="text" size="small" :disabled="busy" :aria-expanded="bookingEditing" @click="toggleBookingEditor">
            <v-icon start size="16" aria-hidden="true">tune</v-icon>
            {{ $t('global.service.cart.' + (!hasBookingDates ? 'choose_dates' : isRentalType ? 'edit_rental' : 'edit_stay')) }}
          </v-btn>
        </div>
        <p v-if="!cartView" class="service-booking__intro">
          {{ $t(!isRentalType ? 'global.service.booking.message' : rentalHourly ? 'global.service.availability.rental_intro_hourly' : 'global.service.availability.rental_intro') }}
        </p>
      </div>

      <v-select
        v-if="rooms.length && (!cartView || bookingEditing)"
        :model-value="room?.id ?? null"
        :items="rooms"
        :item-title="roomLabel" item-value="id"
        :label="$t(isRentalType ? 'global.service.capacity.rental_type' : 'global.service.capacity.room_type')"
        :hint="room ? undefined : $t('global.service.capacity.choose_type_first')"
        persistent-hint
        hide-details="auto"
        :disabled="busy"
        :variant="modern || cartView ? 'outlined' : 'underlined'"
        density="comfortable"
        rounded="lg"
        @update:model-value="selectRoom"
      />
      <div v-if="!cartView && !modern" class="d-flex border-between text-center align-items-center my-2">
        <div class="p-2">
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

      <!-- Both endpoints open one range calendar, keeping capacity and blocked-day checks together. -->
      <component
        :is="modern && !cartView ? 'details' : 'div'"
        v-if="modern || cartView || rooms.length"
      >
        <component
          :is="cartView ? 'div' : 'summary'"
          v-if="modern || cartView"
          class="service-booking__dates"
          :inert="busy || undefined"
        >
          <span v-for="(date, index) in bookingEndpoints" :key="index" class="service-booking__endpoint">
            <b>{{ $t('global.service.cart.' + (isRentalType ? (index ? 'return' : 'pickup') : (index ? 'checkout' : 'checkin'))) }}</b>
            <span class="service-booking__value">
              <span>
                <time v-if="date" :datetime="date">{{ displayDate(date) }}</time>
                <span v-else>{{ cartView ? '—' : $t('global.placeholders.select_date') }}</span>
                <span class="service-booking__when">
                  {{ displayWeekday(date) }}
                  <template v-if="(!rentalHourly || (cartView && !bookingEditing)) && endpointTime(index)">
                    <span v-if="date"> · </span><bdi>{{ endpointTime(index) }}</bdi>
                  </template>
                </span>
              </span>
              <v-icon v-if="!cartView" size="18" aria-hidden="true">expand_more</v-icon>
            </span>
          </span>
        </component>
        <u-service-date-availability
          v-if="!cartView || bookingEditing"
          class="service-booking__calendar"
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
      </component>
      <div class="service-booking__duration" role="status">
        <template v-if="!bookingEditing && bookingEndpoints[1] && (cartView || (!bookingDraft && !checkingStay && !rentalProblem))">
          <strong v-if="rentalHourly && savedRentalHours > 0 && rentalDraft.times[1] != null">{{ $t('global.service.rental.hours', savedRentalHours) }}</strong>
          <strong v-else-if="!rentalHourly && bookingDays > 0">{{ $t(isRentalType ? 'global.service.cart.days' : 'global.service.cart.nights', bookingDays) }}</strong>
        </template>
        <span class="service-booking__zone">
          <v-icon size="16" aria-hidden="true">language</v-icon>
          <bdi>{{ $t('global.service.availability.request_timezone', { timezone: bookingTimezone }) }}</bdi>
        </span>
      </div>

      <!-- The open editor shows the deposit and the missing choices itself. -->
      <ul v-if="cartView && isRentalType && !bookingEditing && (savedLocation || rentalDeposit || savedRentalMissing)" class="service-booking__saved">
        <li v-if="savedLocation"><v-icon size="16" aria-hidden="true">place</v-icon><span>{{ savedLocation.title }}<small v-if="savedLocation.address">{{ savedLocation.address }}</small></span></li>
        <li v-if="rentalDeposit"><v-icon size="16" aria-hidden="true">savings</v-icon><span>{{ $t('global.service.rental.deposit') }}: <u-price :amount="rentalDeposit.amount" :currency="rentalDeposit.currency" /></span></li>
        <li v-if="savedRentalMissing" role="status"><v-icon size="16" aria-hidden="true">error_outline</v-icon><span>{{ $t('global.service.rental.' + savedRentalMissing) }}</span></li>
      </ul>
      <template v-if="!cartView || bookingEditing">
        <s-product-service-rental-options
          :modern="modern || cartView"
          v-if="isRentalType"
          :outputs="outputs"
          :shop="serviceShop"
          :product-currency="product.currency"
          :currency="shopperCurrency"
          :dates="(modern || cartView) && !bookingSelection.length ? [] : rentalDraftDates"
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
        <div v-if="cartView" class="s-product-service-form__request service-booking__actions">
          <span v-if="bookingSelection.length === 1 && !rentalHourly" role="status">{{ $t('global.service.availability.choose_range_end') }}</span>
          <span v-else-if="bookingSelection.length > 1" role="status">{{ displayDate(bookingSelection[0]) }} – {{ displayDate(bookingSelection.at(-1)) }}</span>
          <v-btn v-if="savedDates.length && bookingSelection.length" variant="text" :disabled="busy" @click="draftBookingDates([]); bookingClearPending = true">{{ $t('global.service.availability.clear_booking_dates') }}</v-btn>
          <v-btn variant="text" :disabled="busy" @click="closeBookingEditor">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn variant="flat" color="on-surface" :disabled="busy || checkingStay || (!bookingClearPending && (bookingRange(bookingSelection).length < 2 || (!!rooms.length && !room)))" @click="applyBookingEditor">{{ $t('global.actions.apply') }}</v-btn>
        </div>
        <div v-else-if="(modern || rooms.length) && (bookingSelection.length || hasBookingDates)" class="s-product-service-form__request service-booking__actions">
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
      </template>
      <div v-if="bookingError" class="s-product-service-form__request">
        <span role="alert">{{ $t('global.service.availability.' + bookingError) }}</span>
        <v-btn v-if="bookingError === 'stay_check_failed' && !bookingEditing && !bookingDraft && bookingSelection.length === 2"
               variant="text" :disabled="busy" @click="checkSavedStay">{{ $t('global.service.availability.retry_preferences') }}</v-btn>
      </div>
    </div>
    <div v-if="rooms.length || hourlyCapacity" class="s-product-service-form__help service-policy" aria-live="polite">
      <p><v-icon size="17" aria-hidden="true">{{ outputs.capacity.approval === 'automatic' ? 'check_circle_outline' : 'schedule' }}</v-icon> {{ $t('global.service.capacity.' + (outputs.capacity.approval === 'automatic' ? 'automatic' : 'manual')) }}</p>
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
    <div v-if="has_subscription || has_charge" class="service-selection service-term">
      <span>
        <small>{{ $t(has_subscription ? 'global.service.cart.access_period' : 'global.service.cart.starting_balance') }}</small>
        <strong v-if="has_subscription">{{ $t('global.service.cart.days', Number(outputs.subscription ?? outputs.days) || 0) }}</strong>
        <strong v-else>{{ formatCount(outputs.charge) }} {{ $t('global.service.availability.units') }}</strong>
      </span>
      <v-icon size="28" aria-hidden="true">{{ has_subscription ? 'event_repeat' : 'account_balance_wallet' }}</v-icon>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { isEqual } from "lodash-es";

import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { canonicalServiceTimezone, SERVICE_TIMEZONES, serviceTimezoneFilter } from "@selldone/core-js/utils/date/service-timezones";
import UTimeWeekPicker from "../../../../ui/time/week-picker/UTimeWeekPicker.vue";
import UDateRangePicker from "../../../../ui/date/range-picker/UDateRangePicker.vue";
import UServiceDateAvailability from "../../../../ui/date/service-availability/UServiceDateAvailability.vue";
import { serviceDateKey } from "../../../../ui/date/service-availability/service-calendar";
import {
  appointmentClock, appointmentInstant, appointmentOffsetFormatter, appointmentRange, formatAppointmentRequest, getAppointmentDate, getAppointmentHours, isAppointmentPast,
  getServiceClock, getServiceTimezone,
} from "../service-appointment";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import SProductServiceRentalOptions from "./SProductServiceRentalOptions.vue";
import { isHourlyRental, rentalClock, rentalHours, rentalLengthProblem, rentalUnits, serviceAmount, serviceMoney } from "../service-rental";

// Offsets are civil days in the provider's calendar, independent of the browser's DST.
function dayOffset(date, offset) {
  return new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
}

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
    variantId: [Number, String],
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
      selectedTimezone: null,
      appointmentCalendar: false,
      appointmentEditing: false,
      dayStart: null,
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
    bookingEndpoints() {
      const dates = this.cartView && !this.bookingEditing ? this.savedDates : this.bookingSelection;
      return [dates[0], this.bookingRange(dates)[1]];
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
      if (this.preferences.appointment?.date !== this.appointmentDate) return this.savedHourLimit;
      if (!this.appointmentHours.includes(hour) || !this.isAppointmentHourSelected(hour)) return null;
      const remaining = this.hourRemaining(hour);
      return Number.isInteger(remaining) ? remaining : null;
    },
    appointmentTimezone() {
      return this.has_reserve ? getServiceTimezone(this.outputs) : null;
    },
    timezones() { return SERVICE_TIMEZONES; },
    customerTimezone() {
      const shop = this.serviceShop;
      if (!this.appointmentTimezone || this.outputs.type !== "APPOINTMENT" || !shop ||
          (shop.service_customer_timezone ?? shop.marketplace?.service_customer_timezone) === false) return null;
      const timezone = this.selectedTimezone || canonicalServiceTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      return getServiceTimezone({ timezone }) || "UTC";
    },
    dualTime() {
      return this.customerTimezone && this.customerTimezone !== canonicalServiceTimezone(this.appointmentTimezone);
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
    slotDuration() {
      return new Intl.NumberFormat(this.getCurrentLanguage().full_locale, {
        style: "unit", unit: "minute", unitDisplay: "short",
      }).format(this.outputs.slot_minutes ?? 60);
    },
    appointmentDays() {
      if (!this.dayStart) return [];
      return Array.from({ length: 6 }, (_, index) => {
        const date = dayOffset(this.dayStart, index);
        return {
          date,
          enabled: getAppointmentHours(this.outputs, date, this.appointmentNow).length > 0,
          weekday: this.formatCivilDate(date, { weekday: "short" }),
          number: this.formatCivilDate(date, { day: "numeric" }),
          label: this.formatCivilDate(date, { dateStyle: "full" }),
        };
      });
    },
    canShiftForward() {
      const max = this.outputs.max_days_ahead;
      return max == null || dayOffset(this.dayStart, 6) <= dayOffset(this.appointmentToday, max);
    },
    appointmentMonth() {
      if (!this.dayStart) return "";
      const language = this.getCurrentLanguage();
      const formatter = new Intl.DateTimeFormat(language.full_locale, {
        timeZone: "UTC", calendar: language.calendar.calendar === "persian" ? "persian" : "gregory",
        month: "long", year: "numeric",
      });
      return formatter.formatRange(new Date(this.dayStart), new Date(dayOffset(this.dayStart, 5)));
    },
    appointmentGroups() {
      if (!this.appointmentDate || !this.appointmentHours.length) return [];
      const locale = this.getCurrentLanguage().full_locale;
      const timeZone = this.customerTimezone;
      const instant = this.dualTime && appointmentClock(this.appointmentDate, this.appointmentTimezone);
      const periods = new Intl.DateTimeFormat(locale, { dayPeriod: "long", timeZone: instant ? timeZone : "UTC" });
      const localHour = instant && new Intl.DateTimeFormat("en", { timeZone, hour: "2-digit", hourCycle: "h23" });
      const localTime = instant && new Intl.DateTimeFormat(locale, {
        timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      });
      const localDay = instant && new Intl.DateTimeFormat(locale, { timeZone, month: "short", day: "numeric" });
      // When the customer's clock changes, two distinct provider slots can read identically.
      const offset = instant && appointmentOffsetFormatter(timeZone, locale);
      const showOffset = instant && offset(instant(this.appointmentHours[0])) !== offset(instant(this.appointmentHours.at(-1)));
      const providerDay = instant && new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", day: "numeric" })
        .format(Date.parse(this.appointmentDate));
      const groups = [];
      for (const hour of this.appointmentHours) {
        const HH = Math.floor(hour) % 24;
        const time = this.bookingTimeLabel({ HH, mm: Math.round(hour * 60) % 60 });
        const start = instant && instant(hour);
        const period = periods.format(start || Date.UTC(2000, 0, 1, HH, 30));
        if (groups.at(-1)?.period !== period) {
          const h = start ? Number(localHour.format(start)) : HH;
          const icon = h < 6 || h >= 18 ? "dark_mode" : h < 12 ? "light_mode" : "wb_twilight";
          groups.push({ period, icon, slots: [] });
        }
        const remaining = this.hourlyCapacity ? this.hourRemaining(hour) : null;
        const day = start && localDay.format(start);
        groups.at(-1).slots.push({
          hour, time, remaining, full: remaining != null && remaining < this.requestedCount,
          customerTime: start && localTime.format(start),
          customerOffset: showOffset ? offset(start) : null,
          customerDay: day !== providerDay ? day : null,
        });
      }
      return groups;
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
    requestedInstant() {
      return appointmentInstant(this.preferences.appointment, this.appointmentRequestTimezone);
    },
    canRequestReminder() {
      return this.hourlyCapacity && !!this.customerTimezone && this.requestedInstant != null &&
        (this.requestedInstant > this.appointmentNow + 3600000 || this.preferences.appointment.email_reminder === true);
    },
    customerRequestLabel() {
      if (!this.customerTimezone || this.customerTimezone === canonicalServiceTimezone(this.appointmentRequestTimezone)) return null;
      const request = this.preferences.appointment;
      const start = this.requestedInstant;
      if (start == null) return null;
      const minutes = request.slot_minutes ?? this.outputs.slot_minutes ?? 60;
      return appointmentRange(start, start + minutes * 60000, this.customerTimezone, this.getCurrentLanguage().full_locale);
    },
    appointmentEnd() {
      const request = this.preferences.appointment;
      const duration = request?.slot_minutes ?? this.outputs.slot_minutes;
      if (!duration || !this.appointmentRequestLabel) return "";
      const start = this.requestedInstant;
      if (start == null) return "";
      const end = start + duration * 60000;
      const nextDay = getServiceClock(this.appointmentRequestTimezone, end).date !== request.date;
      return new Intl.DateTimeFormat(this.getCurrentLanguage().full_locale, {
        timeZone: this.appointmentRequestTimezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
        ...(nextDay ? { month: "short", day: "numeric" } : {}),
      }).format(end);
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
      return this.basket?.items?.find((item) => item.product_id === this.product.id &&
        (this.basketItemId != null
          ? String(item.id) === String(this.basketItemId)
          : (item.variant_id ?? null) === (this.variantId ?? null)));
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
      this.dayStart = this.appointmentToday;
      this.appointmentEditing = false;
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
      // Product, drawer and checkout may all be displaying this line.
      flush: "sync",
      handler(value, previous) {
        if (this.busy || !this.basket_item || isEqual(value, previous)) return;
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
    serviceTimezoneFilter,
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
    initialAppointmentDate() {
      const saved = getAppointmentDate(this.preferences.appointment?.date);
      if (saved || !this.appointmentTimezone) return saved || this.appointmentToday;
      // Look ahead through a weekly schedule, allowing for holidays and advance notice.
      const limit = Math.min(30, this.outputs.max_days_ahead ?? 30);
      for (let offset = 0; offset <= limit; offset++) {
        const date = dayOffset(this.appointmentToday, offset);
        if (this.isAppointmentDateAllowed(date)) return date;
      }
      return this.appointmentToday;
    },
    shiftDays(direction) {
      const next = dayOffset(this.dayStart, direction * 6);
      this.dayStart = next < this.appointmentToday ? this.appointmentToday : next;
      // Reload the visible week's capacity. Browsing alone never writes a new request.
      this.savedHourLimit = this.capacityLimit;
      const selected = this.preferences.appointment?.date;
      const days = this.appointmentDays;
      this.appointmentDate = days.find(day => day.date === selected && day.enabled)?.date
        ?? days.find(day => day.enabled)?.date ?? this.dayStart;
    },
    toggleAppointmentEditor() {
      this.appointmentEditing = !this.appointmentEditing;
      this.appointmentCalendar = false;
      this.appointmentDate = this.initialAppointmentDate();
      this.dayStart = this.appointmentDate < this.appointmentToday ? this.appointmentToday : this.appointmentDate;
    },
    selectAppointmentDate(value) {
      const date = getAppointmentDate(value);
      if (this.busy || !date || !this.isAppointmentDateAllowed(value)) return;
      this.appointmentCalendar = false;
      if (date < this.dayStart || date > dayOffset(this.dayStart, 5)) this.dayStart = date;
      if (date === this.appointmentDate) return;
      if (this.basket_item) this.savedHourLimit = this.capacityLimit;
      this.appointmentDate = date;
      this.appointmentNow = Date.now();
      // Browsing another date in the cart keeps the existing request until a replacement hour is chosen.
      if (!this.cartView && !this.basket_item) this.clearAppointmentRequest();
    },
    changeCustomerTimezone(value) {
      const zone = canonicalServiceTimezone(value);
      if (this.busy || !this.customerTimezone || !zone || !getServiceTimezone({ timezone: zone })) return;
      this.selectedTimezone = zone;
      const request = this.preferences.appointment;
      if (!request || request.customer_timezone === zone) return;
      this.preferences.appointment = { ...request, customer_timezone: zone };
      return this.onChange();
    },
    changeReminder(checked) {
      if (this.busy || !this.canRequestReminder) return;
      this.preferences.appointment = {
        ...this.preferences.appointment, customer_timezone: this.customerTimezone, email_reminder: checked,
      };
      return this.onChange();
    },
    selectAppointmentHour(hour) {
      if (this.busy || !this.appointmentTimezone ||
          (this.hourlyCapacity && !(this.hourRemaining(hour) >= this.requestedCount)) ||
          !getAppointmentHours(this.outputs, this.appointmentDate, Date.now()).includes(hour)) return;
      const keepReminder = this.canRequestReminder && this.isAppointmentHourSelected(hour) &&
        this.preferences.appointment.email_reminder === true;
      this.preferences.appointment = { date: this.appointmentDate, hour: Math.floor(hour),
        ...(this.customerTimezone ? { customer_timezone: this.customerTimezone } : {}),
        ...(keepReminder ? { email_reminder: true } : {}),
        ...((this.outputs.slot_minutes ?? 60) < 60 ? { minute: Math.round(hour * 60) % 60 } : {}) };
      this.appointmentEditing = false;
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
      this.selectedTimezone = this.preferences.appointment?.customer_timezone
        ? canonicalServiceTimezone(this.preferences.appointment.customer_timezone) : null;
      if (this.has_booking) {
        if (!Array.isArray(this.preferences.dates)) this.preferences.dates = [];
      }
      this.bookingRoomId = this.startRoomId();
      this.bookingSelection = this.has_booking ? this.preferences.dates.map(serviceDateKey).filter(Boolean) : [];
      this.appointmentDate = this.initialAppointmentDate();
      this.dayStart = this.appointmentToday;
      if (this.appointmentTimezone && this.appointmentDate > dayOffset(this.appointmentToday, 5)) {
        this.dayStart = this.appointmentDate;
      }
      this.appointmentEditing = false;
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
            variant_id: item.variant_id ?? null,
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
@use './service-booking';

.s-product-service-form--modern {
  --paper: rgb(var(--v-theme-surface));
  --ink: light-dark(#192631, #f2f5f8);
  --sub: light-dark(#566570, #b4c0c9);
  --hair: light-dark(#e2e7eb, #393f46);
  --soft: light-dark(#f4f6f7, #292e34);
  --line: light-dark(#ced6db, #535e67);
  --action: light-dark(#172b32, #edf4f6);
  --reverse: light-dark(#fff, #16232a);
  --brand: light-dark(#00705e, #6addbd);
  --on-brand: light-dark(#fff, #102622);
  --tone: color-mix(in srgb, var(--brand) 8%, var(--paper));
  --gap: 21px;
  --pad: 15px;
  container: service-form / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--gap);
  min-width: 0;
  color: var(--ink);
  font: inherit;
  font-size: 14px;
  line-height: 1.65;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  &.service-cart-form { margin-block: 14px; }
  small { font-size: 12.5px; font-weight: 400; color: var(--sub); }
  button:focus-visible, summary:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
  button { font: inherit; color: inherit; cursor: pointer; min-height: 44px; }
  button:disabled { cursor: not-allowed; }
  .service-link { color: var(--brand); font-weight: 600; font-size: 13px; }
  .service-link:disabled { opacity: .6; }
  .service-tasks {
    summary, li { display: flex; align-items: center; gap: 9px; min-height: 44px; }
    summary { font-size: 15px; font-weight: 680; cursor: pointer; list-style: none; }
    summary::-webkit-details-marker { display: none; }
    summary > small { margin-inline-start: auto; }
    &[open] summary > .v-icon:last-child { transform: rotate(180deg); }
    ol { list-style: none; padding: 0; margin: 0; }
    li { padding-block: 6px; border-block-start: 1px solid var(--hair); }
    li span { display: grid; place-items: center; flex: none; width: 25px; aspect-ratio: 1; background: var(--tone); color: var(--brand); border-radius: 50%; font-size: 12px; font-weight: 650; }
  }
  .service-week > strong, .service-visit__heading > strong { font-size: 15px; font-weight: 680; }
  .service-week :deep(.u-time-week-modern) {
    .u-time-week-modern__days button, .u-time-week-modern__hours button {
      min-height: 44px; border-radius: 12px; border: 1px solid var(--hair);
      &:enabled:hover { border-color: var(--brand); }
      &[aria-pressed=true] { background: var(--brand); border-color: var(--brand); color: var(--on-brand); }
      &:disabled { background: var(--soft); border-color: transparent; opacity: 1; color: var(--sub); text-decoration: line-through; }
    }
    .u-time-week-modern__tools button { color: var(--brand); font-size: 13px; min-height: 44px; }
  }
  .service-visit, .service-visit__picker { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
  .service-visit__heading, .service-visit__month, .service-selection {
    display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px;
  }
  .service-visit__heading strong { margin-inline-end: auto; }
  .service-visit__zones { display: grid; gap: 8px; padding-block-start: 4px; }
  .service-visit__zones .service-zone { flex-wrap: wrap; }
  .service-visit__reminder {
    display: flex; align-items: center; gap: 10px; min-height: 44px; cursor: pointer; font-size: 14px;
    input { flex: none; width: 18px; height: 18px; accent-color: var(--brand); }
  }
  .service-duration, .service-zone, .service-calendar-trigger, .service-times > small {
    display: inline-flex; align-items: center; gap: 5px;
  }
  .service-duration, .service-zone { color: var(--sub); font-size: 12.5px; }
  .service-zone--local { color: var(--brand); font-weight: 600; }
  .service-duration { border-radius: 20px; background: var(--tone); padding: 4px 11px; color: var(--brand); font-weight: 600; }
  .service-visit__month { gap: 5px; }
  .service-calendar-trigger { margin-inline-end: auto; font-size: 14px; font-weight: 600; text-align: start; }
  .service-shift { min-width: 38px; min-height: 38px; border: 1px solid var(--hair); border-radius: 50%; }
  .service-shift:dir(rtl) .v-icon { transform: scaleX(-1); }
  .service-shift:disabled { color: var(--sub); opacity: .45; }
  .service-days, .service-times__slots {
    display: grid; gap: 7px; grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  .service-choice {
    display: grid;
    justify-items: center;
    align-content: center;
    line-height: 1.5;
    padding: 7px 1px;
    background: var(--paper);
    border: 1px solid var(--hair);
    border-radius: 13px;
    min-width: 0;
    font-weight: 550;
    font-size: 15px;
    transition: background-color .15s, border-color .15s;
    &[aria-pressed=true]:not(.service-choice--full) {
      border-color: var(--brand); background: var(--brand); color: var(--on-brand);
      small { color: inherit; }
    }
    &:disabled { background: var(--soft); border-color: transparent; color: var(--sub); }
    &--full bdi { text-decoration: line-through; }
  }
  .service-choice:enabled:hover, .service-shift:enabled:hover { border-color: var(--brand); }
  .service-days {
    margin-bottom: 10px;
    .service-choice { font-size: 12px; font-weight: 400; }
    b { font-size: 18px; font-weight: 650; }
  }
  .service-times {
    display: grid; gap: 7px; align-items: start;
    > small { line-height: 1.5; }
    > small span::first-letter { text-transform: uppercase; }
    &__slots { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .service-choice span { display: flex; align-items: center; gap: 3px; }
    .service-choice small { line-height: 1.35; font-size: 11.5px; }
    .service-choice .service-local-day { color: inherit; font-weight: 600; }
    .service-provider-clock { padding-top: 3px; }
  }
  .service-selection {
    justify-content: space-between;
    padding: 12px 15px; background: var(--soft); border-radius: 13px;
    > span { display: grid; font-weight: 600; }
  }
  .service-term { color: var(--brand); background: var(--tone); }
  .service-term strong { font-size: 22px; font-weight: 650; }
  .service-policy { display: grid; gap: 6px; margin: 0; }
  .service-policy p { display: flex; align-items: baseline; gap: 6px; margin: 0; }
  .service-policy .v-icon { align-self: flex-start; margin-block-start: 2px; color: var(--brand); }
  .s-product-service-form__help { color: var(--sub); font-size: 12.5px; line-height: 1.65; }
  .s-product-service-form__request { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 13px; }
  .s-product-service-form__request > .v-btn { min-height: 44px; padding-inline: 10px; text-transform: none; letter-spacing: normal; }
}
.s-product-service-form__calendar { width: min(360px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto; padding: 16px; }
@container service-form (min-width: 428px) {
  .s-product-service-form--modern .service-times {
    grid-template-columns: 90px minmax(0, 1fr);
    > small { margin-top: 10px; }
  }
}
@container service-form (max-width: 335px) {
  .s-product-service-form--modern {
    .service-days, .service-times__slots { gap: 4px; }
    .service-days .service-choice { font-size: 11px; border-radius: 10px; }
    .service-times .service-choice { font-size: 14px; }
    .service-week :deep(.u-time-week-modern__hours) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
}
@container service-form (max-width: 290px) {
  .s-product-service-form--modern {
    .service-times__slots { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .service-days { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
}
@media (pointer: coarse) {
  .s-product-service-form--modern .service-shift { min-width: 44px; min-height: 44px; }
}
</style>
