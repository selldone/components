<!--
  - Copyright (c) 2026. Selldone® Business OS™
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

<!--
  The Availability (or Stock) tab of a service. Capacity, exceptions, blocked dates and weekly hours share one
  draft and one Save availability; the quantity has its own save because it uses its own endpoint.
-->
<template>
  <section ref="root" class="b-service-availability" :aria-busy="!!busy">
    <!-- ━━━━━━━━━━━━━━━━ 📦 Quantity / per-order limit ━━━━━━━━━━━━━━━━ -->
    <section ref="limitCard" class="sd-modern-widget b-service-availability__limit" tabindex="-1">
      <form class="b-service-availability__limit-row" @submit.prevent="saveQuantity">
        <span class="b-service-availability__tile" aria-hidden="true">
          <v-icon icon="inventory_2" size="20" />
        </span>
        <div class="b-service-availability__limit-text">
          <h2>{{ capacityManaged ? p('limit_title') : tr('quantity') }}</h2>
          <p>{{ limitHelp }}</p>
        </div>
        <div class="b-service-availability__current">
          <span>{{ capacityManaged ? sr('capacity.current_limit') : p('in_stock') }}</span>
          <b><bdi>{{ product.quantity == null ? '—' : quantityFormat.format(product.quantity) }}</bdi></b>
          <small>{{ unitLabel }}</small>
        </div>
        <div v-if="!readOnly && !product.parent_id" class="b-service-availability__limit-controls">
          <b-product-service-stepper
            :model-value="quantityInput"
            :input-id="quantityInputId"
            :label="$t('b_product_inventory.stock_quantity.input')"
            :decimals="!!product.unit_float"
            :disabled="!canEdit"
            @update:model-value="quantityDraft = $event"
          />
          <v-btn
            class="sd-modern-button"
            :class="{ 'sd-modern-button--primary': quantityDirty && quantityValid }"
            :color="quantityDirty && quantityValid ? 'primary' : undefined"
            :variant="quantityDirty && quantityValid ? 'flat' : 'outlined'"
            prepend-icon="save"
            type="submit"
            :loading="busy === 'quantity'"
            :disabled="!canEdit || !quantityDirty || !quantityValid"
          >{{ tr('save_quantity') }}</v-btn>
        </div>
      </form>
      <p v-if="quantityDirty && !quantityValid" class="b-service-availability__limit-error" role="alert">{{ $t('add_product.inventory_modern.stock_invalid') }}</p>
    </section>

    <!-- ━━━━━━━━━━━━━━━━ 🧮 Reservation capacity ━━━━━━━━━━━━━━━━ -->
    <section v-if="scheduled" ref="capacityCard" class="sd-modern-widget b-service-availability__card" tabindex="-1">
      <header class="b-service-availability__head">
        <div class="b-service-availability__title">
          <v-icon icon="event_available" size="18" aria-hidden="true" />
          <div>
            <h2>{{ sr('capacity.title') }}</h2>
            <p>{{ capacityHelp }}</p>
          </div>
        </div>
        <v-switch
          :model-value="capacityOn"
          :label="sr('capacity.track')"
          :disabled="!canEdit || !canTrack"
          color="primary"
          density="compact"
          hide-details
          inset
          class="b-service-availability__switch"
          @update:model-value="setTracking"
        />
      </header>

      <div v-if="hasWeekly && !serviceTimezone" class="b-service-availability__notice">
        <v-icon icon="public" size="17" aria-hidden="true" />
        <span><b>{{ p('zone_first') }}</b> {{ p('zone_first_help') }}</span>
        <v-btn class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" size="small" prepend-icon="public" @click="$emit('configure')">
          {{ tr(readOnly ? 'view_rules' : 'set_timezone') }}
        </v-btn>
      </div>

      <div v-else-if="!capacityOn" class="b-service-availability__empty">
        <div>
          <h3>{{ p(`empty_${emptyKind}_title`) }}</h3>
          <ul>
            <li v-for="(icon, index) in emptyIcons" :key="icon">
              <span class="b-service-availability__point" aria-hidden="true"><v-icon :icon="icon" size="16" /></span>
              <span><b>{{ p(`empty_${emptyKind}_${index + 1}_title`) }}</b><br><span>{{ p(`empty_${emptyKind}_${index + 1}_text`) }}</span></span>
            </li>
          </ul>
          <div class="b-service-availability__empty-action">
            <v-btn v-if="!readOnly" class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" prepend-icon="add" :disabled="!canEdit" @click="setTracking(true)">
              {{ p('set_up') }}
            </v-btn>
            <span>{{ p(`empty_note_${unitWord}`, { count: product.quantity == null ? '—' : quantityFormat.format(product.quantity) }) }}</span>
          </div>
        </div>
        <div class="b-service-availability__ghost" aria-hidden="true">
          <div v-for="width in [74, 58, 66]" :key="width" class="b-service-availability__ghost-row" :style="{ '--label': width + 'px' }">
            <span></span>
            <span v-for="index in 14" :key="index" :style="{ opacity: ghostShade(index + width) }"></span>
          </div>
          <div class="b-service-availability__ghost-label"><v-icon icon="calendar_today" size="15" />{{ p('ghost') }}</div>
        </div>
      </div>

      <b-product-service-capacity-types
        v-else-if="capacityMode === 'rooms'"
        ref="types"
        :rooms="draftRooms"
        :unit="unit"
        :rental="isRental"
        :currency="product.currency"
        :today="todayLeft"
        :today-label="todayLabel"
        :approval="approval"
        :editable="canEdit"
        :narrow="narrow"
        @add="addRoom"
        @remove="removeRoom"
        @change="changeRoom"
        @confirmation="$emit('confirmation')"
      />

      <template v-else-if="capacityMode === 'appointment'">
        <div class="b-service-availability__places">
          <div>
            <h3>{{ p('places_title') }}</h3>
            <p>{{ p('places_help') }}</p>
          </div>
          <b-product-service-stepper
            :model-value="capacityDraft.hourly"
            :label="p('places_title')"
            :max="maxUnits"
            :disabled="!canEdit"
            @update:model-value="capacityDraft.hourly = $event"
          />
        </div>
        <div class="b-service-availability__confirm">
          <v-icon :icon="approval === 'automatic' ? 'bolt' : 'verified_user'" size="17" aria-hidden="true" />
          <span>
            <b>{{ p('confirmation') }}: {{ p(approval === 'automatic' ? 'automatic' : 'manual') }}</b>
            <span> — {{ p(approval === 'automatic' ? 'automatic_help' : 'manual_help_place') }}</span>
          </span>
          <button type="button" class="b-service-availability__link" @click="$emit('confirmation')">
            {{ p('change_confirmation') }}
            <v-icon :icon="rtl ? 'arrow_back' : 'arrow_forward'" size="15" aria-hidden="true" />
          </button>
        </div>
      </template>
    </section>

    <!-- ━━━━━━━━━━━━━━━━ 🕘 Weekly hours ━━━━━━━━━━━━━━━━ -->
    <section v-if="hasWeekly" ref="weeklyCard" class="sd-modern-widget b-service-availability__card" tabindex="-1">
      <header class="b-service-availability__head">
        <div class="b-service-availability__title">
          <v-icon icon="schedule" size="18" aria-hidden="true" />
          <div>
            <h2>{{ serviceTimezone ? tr('weekly_hours') : tr('request_title') }}</h2>
            <p>{{ p(serviceTimezone ? 'weekly_help' : 'weekly_help_no_zone') }}</p>
          </div>
        </div>
        <span class="b-service-availability__status">
          <span class="b-service-availability__dot" :class="{ 'b-service-availability__dot--success': serviceTimezone && weeklyHourCount }" aria-hidden="true"></span>
          {{ serviceTimezone ? p('weekly_count', { count: n(weeklyHourCount) }, weeklyHourCount) : tr('weekly_preferences') }}
        </span>
      </header>
      <u-time-week-picker
        modern
        workspace
        :editable="canEdit"
        :model-value="weeklyDraft || storedHours"
        @change="updateWeekly"
      />
      <template v-if="!serviceTimezone">
        <hr class="b-service-availability__rule">
        <div class="b-service-availability__later">
          <div class="b-service-availability__later-ghost" aria-hidden="true">
            <div><span v-for="index in 21" :key="index" :class="{ 'is-light': index % 7 === 1 }"></span></div>
            <p><v-icon icon="calendar_today" size="15" />{{ p('ghost_zone') }}</p>
          </div>
          <aside class="b-service-availability__rules">
            <h3>{{ tr('schedule_rules') }}</h3>
            <dl>
              <div><dt>{{ sr('timezone') }}</dt><dd class="b-service-availability__muted">{{ p('not_set') }}</dd></div>
              <div><dt>{{ p('requests') }}</dt><dd>{{ p('requests_weekly') }}</dd></div>
              <div v-if="model?.form.includes('tasks')"><dt>{{ p('checklist') }}</dt><dd>{{ p('tasks', { count: n(outputs.tasks?.length || 0) }, outputs.tasks?.length || 0) }}</dd></div>
            </dl>
            <button type="button" class="b-service-availability__link" @click="$emit('configure')">
              <v-icon icon="tune" size="16" aria-hidden="true" />{{ tr(readOnly ? 'view_rules' : 'edit_rules') }}
            </button>
          </aside>
        </div>
      </template>
    </section>

    <!-- ━━━━━━━━━━━━━━━━ 📅 Capacity calendar / blocked dates ━━━━━━━━━━━━━━━━ -->
    <b-product-service-capacity-calendar
      v-if="calendarMode"
      ref="calendar"
      :mode="calendarMode"
      :unit="unit"
      :kind="isRental ? 'rental' : hasBooking ? 'booking' : 'schedule'"
      :rental="isRental"
      :rooms="draftRooms"
      :saved-rooms="savedRooms"
      :capacity="capacityDraft"
      :saved-capacity="savedCapacity"
      :blocked="blockedDraft"
      :weekly="hasWeekly ? (weeklyDraft || storedHours) : null"
      :slot-minutes="outputs.slot_minutes ?? 60"
      :rental-hours="outputs.rental?.hours"
      :used="calendar.used"
      :state="calendarState"
      :updated-at="calendar.updatedAt"
      :today="minimumDate"
      :timezone="serviceTimezone"
      :title="product.title"
      :currency="product.currency"
      :editable="canEdit"
      :narrow="narrow"
      @apply="applyExceptions"
      @block="blockDates"
      @period="loadPeriod"
      @refresh="loadCalendar"
    >
      <template #aside>
        <hr class="b-service-availability__rule b-service-availability__rule--aside">
        <div class="b-service-availability__list">
          <h3>{{ tr('blocked_dates') }}</h3>
          <p>{{ blockedRuns.length ? p(`blocked_upcoming_${isRental ? 'rental' : hasBooking ? 'booking' : 'schedule'}`, { count: n(upcomingBlocked) }) : p('blocked_none') }}</p>
          <ul>
            <li v-for="run in blockedRuns" :key="run.dates[0]">
              <v-icon icon="lock" size="16" aria-hidden="true" />
              <span><b>{{ runLabel(run.dates) }}</b><small>{{ p('dates', { count: n(run.dates.length) }, run.dates.length) }}<template v-if="run.draft"> · {{ p('legend_unsaved') }}</template></small></span>
              <button v-if="canEdit" type="button" class="b-service-availability__link b-service-availability__link--ink" @click="blockDates({ dates: run.dates, blocked: false })">
                <v-icon icon="lock_open" size="16" aria-hidden="true" />{{ p('reopen') }}
              </button>
            </li>
          </ul>
        </div>
        <hr class="b-service-availability__rule b-service-availability__rule--aside">
        <div class="b-service-availability__rules b-service-availability__rules--flat">
          <h3>{{ tr(rulesTitle) }}</h3>
          <dl><div v-for="[label, value, tone] in ruleRows" :key="label"><dt>{{ label }}</dt><dd><span v-if="tone" class="b-service-availability__dot" :class="'b-service-availability__dot--' + tone" aria-hidden="true"></span><bdi>{{ value }}</bdi></dd></div></dl>
          <button type="button" class="b-service-availability__link" @click="$emit('configure')">
            <v-icon icon="tune" size="16" aria-hidden="true" />{{ tr(readOnly ? 'view_rules' : 'edit_rules') }}
          </button>
        </div>
      </template>

      <hr class="b-service-availability__rule">
      <div class="b-service-availability__footer">
        <div class="b-service-availability__list">
          <div class="b-service-availability__list-head">
            <h3>{{ sr('capacity.exceptions') }}</h3>
            <p>{{ p('exceptions_used', { count: n(exceptionTotal), max: n(maxExceptions) }) }}</p>
          </div>
          <ul v-if="exceptionItems.length" class="b-service-availability__scroll">
            <li v-for="item in exceptionItems" :key="item.key">
              <span class="b-service-availability__marker" :style="{ background: item.color }" aria-hidden="true"></span>
              <span><b>{{ item.range }}</b><small>{{ item.detail }}</small></span>
              <span class="b-service-availability__value">
                <span v-if="item.draft" class="b-service-availability__draft"><span class="b-service-availability__dot b-service-availability__dot--warning" aria-hidden="true"></span>{{ p('legend_unsaved') }}</span>
                {{ item.value }}
              </span>
              <button v-if="canEdit" type="button" class="sd-modern-icon-button b-service-availability__remove" :aria-label="p('remove_exception')" :title="p('remove_exception')" @click="removeException(item)">
                <v-icon icon="close" size="17" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <p v-else class="b-service-availability__none">{{ sr('capacity.no_exceptions') }}</p>
        </div>
        <div class="b-service-availability__list">
          <div class="b-service-availability__list-head">
            <h3>{{ tr('blocked_dates') }}</h3>
            <p>{{ p(`blocked_help_${isRental ? 'rental' : hasBooking ? 'booking' : 'schedule'}`) }}</p>
          </div>
          <ul v-if="blockedRuns.length" class="b-service-availability__scroll">
            <li v-for="run in blockedRuns" :key="run.dates[0]">
              <v-icon icon="lock" size="16" aria-hidden="true" />
              <span><b>{{ runLabel(run.dates) }}</b><small>{{ p('dates', { count: n(run.dates.length) }, run.dates.length) }}<template v-if="run.draft"> · {{ p('legend_unsaved') }}</template></small></span>
              <button v-if="canEdit" type="button" class="b-service-availability__link b-service-availability__link--ink" @click="blockDates({ dates: run.dates, blocked: false })">
                <v-icon icon="lock_open" size="16" aria-hidden="true" />{{ p('reopen') }}
              </button>
            </li>
          </ul>
          <p v-else class="b-service-availability__none">{{ p('blocked_none') }}</p>
        </div>
        <aside class="b-service-availability__rules">
          <h3>{{ tr(rulesTitle) }}</h3>
          <dl><div v-for="[label, value, tone] in ruleRows" :key="label"><dt>{{ label }}</dt><dd><span v-if="tone" class="b-service-availability__dot" :class="'b-service-availability__dot--' + tone" aria-hidden="true"></span><bdi>{{ value }}</bdi></dd></div></dl>
          <button type="button" class="b-service-availability__link" @click="$emit('configure')">
            <v-icon icon="tune" size="16" aria-hidden="true" />{{ tr(readOnly ? 'view_rules' : 'edit_rules') }}
          </button>
        </aside>
      </div>
    </b-product-service-capacity-calendar>

    <!-- ━━━━━━━━━━━━━━━━ 🧾 Models without a calendar ━━━━━━━━━━━━━━━━ -->
    <section v-if="!scheduled" class="sd-modern-widget b-service-availability__card">
      <header class="b-service-availability__head">
        <div class="b-service-availability__title">
          <v-icon icon="tune" size="18" aria-hidden="true" />
          <h2>{{ modelTitle }}</h2>
        </div>
        <button type="button" class="b-service-availability__link" @click="$emit('configure')">
          <v-icon icon="tune" size="16" aria-hidden="true" />{{ tr(readOnly ? 'view_configuration' : 'open_configuration') }}
        </button>
      </header>
      <dl v-if="modelSummary.length" class="b-service-availability__summary">
        <div v-for="[label, value] in modelSummary" :key="label"><dt>{{ label }}</dt><dd><bdi>{{ value }}</bdi></dd></div>
      </dl>
      <p v-else class="b-service-availability__none">{{ modelDescription }}</p>
    </section>

    <!-- ━━━━━━━━━━━━━━━━ ⚠️ Capacity below reservations ━━━━━━━━━━━━━━━━ -->
    <div v-if="shortageText" class="b-service-availability__notice b-service-availability__notice--error" role="alert">
      <v-icon icon="warning_amber" size="17" aria-hidden="true" />
      <span><b>{{ shortageText }}</b> {{ p('shortage_help') }}</span>
    </div>

    <!-- ━━━━━━━━━━━━━━━━ 💾 Save availability ━━━━━━━━━━━━━━━━ -->
    <s-widget-buttons v-if="scheduled && !readOnly && !product.parent_id" auto-fixed-position class="b-svc-save">
      <span class="b-svc-save__status" role="status">
        <template v-if="barError">
          <v-icon icon="warning_amber" size="17" class="b-svc-save__error" aria-hidden="true" />
          <b>{{ barError }}</b>
        </template>
        <template v-else-if="availabilityDirty">
          <span class="b-service-availability__dot b-service-availability__dot--warning" aria-hidden="true"></span>
          <span><b>{{ p('save_dirty') }}</b><span v-if="changeSummary" class="b-service-availability__muted"> · {{ changeSummary }}</span></span>
        </template>
        <template v-else>
          <span class="b-service-availability__dot b-service-availability__dot--success" aria-hidden="true"></span>
          <span class="b-service-availability__muted">{{ p('save_clean') }}</span>
        </template>
      </span>
      <v-btn class="sd-modern-button" variant="outlined" :disabled="!availabilityDirty || !!busy" @click="discard">
        {{ p('discard') }}
      </v-btn>
      <v-btn
        v-ctrl.s="save"
        class="sd-modern-button sd-modern-button--primary"
        color="primary"
        variant="flat"
        prepend-icon="save"
        aria-keyshortcuts="Control+s"
        :loading="busy === 'availability'"
        :disabled="!availabilityDirty || !!validation || !canEdit"
        @click="save"
      >{{ p('save') }}</v-btn>
    </s-widget-buttons>
  </section>
</template>

<script lang="ts">
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import { getServiceClock, getServiceTimezone } from "../../../../../storefront/product/service/service-appointment";
import { serviceDateKey } from "../../../../../ui/date/service-availability/service-calendar";
import UTimeWeekPicker from "../../../../../ui/time/week-picker/UTimeWeekPicker.vue";
import SWidgetButtons from "../../../../../ui/widget/buttons/SWidgetButtons.vue";
import BProductServiceCapacityCalendar from "./BProductServiceCapacityCalendar.vue";
import BProductServiceCapacityTypes from "./BProductServiceCapacityTypes.vue";
import BProductServiceStepper from "./BProductServiceStepper.vue";
import {
  dateRuns, exceptionRuns, MAX_CALENDAR_DAYS, MAX_EXCEPTIONS, MAX_TYPES, MAX_UNITS, rentalSlots, roomLimit, shortages,
  slotDate, slotHour, slotKey, typeColor, type Capacity, type OverrideMap, type RoomType, type UsedMap,
} from "./service-capacity-planner";

type WeeklyHours = Record<string, number[]>;

function normalizedHours(value: object | null): WeeklyHours {
  const days = {};
  for (const day of Object.keys(WeekDays)) {
    const hours = value?.[day];
    if (Array.isArray(hours)) {
      const available = [...new Set(hours.filter((hour) => Number.isInteger(hour) && hour >= 1 && hour <= 24))].sort((a, b) => a - b);
      if (available.length) days[day] = available;
    }
  }
  return days;
}

function storedInteger(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

const sortedMap = (values: OverrideMap = {}) => Object.fromEntries(Object.entries(values).sort(([first], [second]) => first.localeCompare(second)));
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value ?? null));
const countValid = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_UNITS;
const dayCount = (start: string, end: string) => Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86400000);
const priceValid = (value: unknown) => value === "" || value == null || typeof value === "number" && Number.isFinite(value) && value >= 0;

export default {
  name: "BProductServiceAvailability",
  components: { UTimeWeekPicker, SWidgetButtons, BProductServiceCapacityCalendar, BProductServiceCapacityTypes, BProductServiceStepper },
  emits: ["configure", "confirmation", "save-quantity", "save-availability", "dirty", "calendar"],
  props: {
    product: { type: Object, required: true },
    readOnly: Boolean,
    busy: { type: String, default: null },
    /** The last refusal of an availability save, shown in the save bar until the next edit. */
    error: { type: String, default: "" },
  },
  data() {
    return {
      quantityDraft: null as number | string | null,
      capacityDraft: null as Capacity | null,
      blockedDraft: [] as string[],
      weeklyDraft: null as WeeklyHours | null,
      calendar: { used: {} as UsedMap, start: "", end: "", updatedAt: null as number | null },
      calendarState: "idle",
      calendarRequest: 0,
      period: null as { start: string; end: string } | null,
      todayUsed: null as UsedMap | null,
      upcoming: null as { reservations: number; units: number } | null,
      editedSinceError: false,
      narrow: false,
      resizeObserver: null as ResizeObserver | null,
      now: Date.now(),
      clockTimer: null as ReturnType<typeof setInterval> | null,
      maxUnits: MAX_UNITS,
      maxExceptions: MAX_EXCEPTIONS,
    };
  },
  computed: {
    outputs() { return this.product.outputs || {}; },
    model() { return Object.hasOwn(ServiceTypes, this.outputs.type) ? ServiceTypes[this.outputs.type] : null; },
    modelTitle() {
      const key = `service_design.refined.models.${this.model?.code}.title`;
      if (this.model && this.$te(key)) return this.$t(key);
      return this.model && this.$te(this.model.title) ? this.$t(this.model.title) : this.sr("choose_model");
    },
    modelDescription() {
      const key = `service_design.refined.models.${this.model?.code}.description`;
      if (this.model && this.$te(key)) return this.$t(key);
      return this.model && this.$te(this.model.desc) ? this.$t(this.model.desc) : this.sr("model_help");
    },
    language() { return this.getCurrentLanguage(); },
    rtl() { return this.language.dir === "rtl"; },
    calendarType() { return this.language.calendar?.calendar === "persian" ? "persian" : "gregory"; },
    numberFormat() { return new Intl.NumberFormat(this.language.full_locale); },
    twoDigits() { return new Intl.NumberFormat(this.language.full_locale, { minimumIntegerDigits: 2, useGrouping: false }); },
    quantityFormat() { return new Intl.NumberFormat(this.language.full_locale, { maximumFractionDigits: this.product.unit_float ? 3 : 0 }); },
    isRental() { return this.outputs.type === "RENTAL"; },
    hasBooking() { return !!this.model?.form.includes("booking"); },
    hasWeekly() { return !!this.model?.form.includes("reserve"); },
    scheduled() { return this.hasBooking || this.hasWeekly; },
    serviceTimezone() { return getServiceTimezone(this.outputs); },
    unit() { return this.isRental ? (this.outputs.rental?.unit === "hour" ? "hour" : "day") : "night"; },
    unitWord() { return this.hasBooking ? (this.isRental ? "items" : "rooms") : this.outputs.type === "DEMAND" ? "visits" : "places"; },
    canEdit() { return !this.readOnly && !this.product.parent_id && !this.busy; },
    canTrack() { return this.hasBooking || this.hasWeekly && !!this.serviceTimezone; },
    capacityMode() { return this.hasBooking ? "rooms" : this.hasWeekly && this.serviceTimezone ? "appointment" : null; },
    capacityOn() { return !!this.capacityDraft; },
    capacityManaged() { return !!this.savedCapacity; },
    calendarMode() {
      if (!this.scheduled || this.hasWeekly && !this.serviceTimezone) return null;
      return this.capacityOn ? this.capacityMode : "dates";
    },
    clock() { return getServiceClock(this.serviceTimezone || "UTC", this.now); },
    minimumDate() { return this.clock.date; },
    approval() { return this.savedCapacity?.approval === "automatic" ? "automatic" : "manual"; },
    quantityInputId() { return `service-quantity-${this.$.uid}`; },
    savedQuantity() { return this.product.quantity == null ? "" : Number(this.product.quantity); },
    quantityInput() { return this.quantityDraft ?? this.savedQuantity; },
    quantityValid() {
      const value = Number(this.quantityInput);
      return this.quantityInput !== "" && Number.isFinite(value) && value >= 0 && value === Number(value.toFixed(this.product.unit_float ? 3 : 0));
    },
    quantityDirty() { return this.quantityDraft !== null && this.quantityDraft !== this.savedQuantity; },
    unitLabel() { return this.product.unit || (this.scheduled ? this.p(`unit_${this.unitWord}`) : this.$t("b_product_inventory.stock_quantity.units")); },
    limitHelp() {
      if (this.product.parent_id) return this.tr("inherited_quantity");
      if (this.capacityManaged) return this.p(`limit_help_${this.unitWord}`);
      if (!this.scheduled) return this.p("stock_help");
      return this.hasWeekly ? this.p(`stock_help_${this.unitWord}`) : this.tr("quantity_help");
    },
    capacityHelp() {
      if (this.hasWeekly) {
        // On-demand visits and appointments word the same rule differently on the canvas.
        const what = this.unitWord === "visits" ? "visit" : "place";
        if (!this.serviceTimezone) return this.p(`capacity_help_no_zone_${what}`);
        return this.capacityOn ? this.p(`capacity_help_${what}`, { zone: this.serviceTimezone }) : this.p("capacity_off_schedule");
      }
      if (!this.capacityOn) return this.p(this.isRental ? "capacity_off_rental" : "capacity_off_booking");
      return this.p(`capacity_help_${this.unit}`);
    },
    emptyKind() { return this.hasWeekly ? "place" : this.unit; },
    emptyIcons() {
      const first = { night: "king_bed", day: "pedal_bike", hour: "kayaking", place: "groups" }[this.emptyKind];
      return [first, this.emptyKind === "hour" || this.emptyKind === "place" ? "schedule" : "calendar_today", "verified_user"];
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 💾 Saved vs draft ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    savedCapacity(): Capacity | null {
      const value = this.outputs.capacity;
      if (!value || typeof value !== "object") return null;
      const approval = value.approval === "automatic" ? "automatic" : "manual";
      if (this.hasBooking && Array.isArray(value.rooms)) {
        return { approval, rooms: value.rooms.filter((room) => room && typeof room.id === "string" && typeof room.title === "string").map((room) => this.roomValue(room)) };
      }
      if (this.hasWeekly && Object.hasOwn(value, "hourly")) return { approval, hourly: value.hourly, overrides: sortedMap(value.overrides) };
      return null;
    },
    savedRooms() { return this.savedCapacity?.rooms ?? []; },
    draftRooms() { return this.capacityDraft?.rooms ?? []; },
    savedBlocked() {
      return Array.isArray(this.outputs.disabled) ? [...new Set(this.outputs.disabled.map(serviceDateKey).filter(Boolean))].sort() : [];
    },
    storedHours() { return normalizedHours(this.outputs.days); },
    savedKey() { return JSON.stringify([this.savedCapacity, this.savedBlocked, this.storedHours]); },
    draftCapacity() { return this.capacityDraft ? this.capacityValue(this.capacityDraft) : null; },
    capacityDirty() { return JSON.stringify(this.draftCapacity) !== JSON.stringify(this.savedCapacity); },
    blockedDirty() { return JSON.stringify(this.blockedDraft) !== JSON.stringify(this.savedBlocked); },
    weeklyDirty() { return this.weeklyDraft !== null && JSON.stringify(this.weeklyDraft) !== JSON.stringify(this.storedHours); },
    availabilityDirty() { return this.capacityDirty || this.blockedDirty || this.weeklyDirty; },
    dirty() { return this.availabilityDirty || this.quantityDirty; },
    exceptionTotal() {
      const capacity = this.capacityDraft;
      if (!capacity) return 0;
      return Array.isArray(capacity.rooms) ? capacity.rooms.reduce((sum, room) => sum + Object.keys(room.overrides ?? {}).length, 0)
        : Object.keys(capacity.overrides ?? {}).length;
    },
    shortageList() {
      return shortages(this.draftCapacity, this.calendar.used, this.minimumDate, this.capacityMode === "appointment");
    },
    shortageText() {
      if (this.savedCapacity && !this.capacityDraft && this.upcoming?.reservations) {
        return this.p("tracking_locked", { count: this.n(this.upcoming.reservations) }, this.upcoming.reservations);
      }
      const shortage = this.shortageList[0];
      if (!shortage) return "";
      const type = shortage.room === "" ? this.p("each_hour")
        : this.typeName(this.draftRooms.find((room) => room.id === shortage.room) ?? this.savedRooms.find((room) => room.id === shortage.room), 0);
      const first = shortage.keys[0];
      const last = shortage.keys.at(-1);
      const when = slotHour(first) ? `${this.shortDate(slotDate(first))} · ${this.hourLabel(slotHour(first))}` : this.runLabel([first, last]);
      return this.p("shortage", { type, count: this.unitCount(shortage.need), when });
    },
    validation() {
      const capacity = this.capacityDraft;
      if (capacity) {
        if (Array.isArray(capacity.rooms)) {
          if (!capacity.rooms.length) return this.p(this.isRental ? "error_no_rental" : "error_no_room");
          if (capacity.rooms.some((room) => !room.title.trim() || !countValid(room.capacity) || !priceValid(room.price))) return this.p("error_types");
        } else if (!countValid(capacity.hourly)) {
          return this.p("error_places");
        }
        if (this.exceptionTotal > MAX_EXCEPTIONS) return this.sr("capacity.exception_limit", { max: this.n(MAX_EXCEPTIONS) });
      }
      if (this.blockedDraft.length > 3660) return this.tr("date_limit");
      if (this.shortageText) return this.p("error_shortage");
      return "";
    },
    barError() {
      if (this.availabilityDirty && this.validation) return this.validation;
      return this.error && !this.editedSinceError ? this.error : "";
    },
    changeSummary() {
      const parts: string[] = [];
      const saved = this.savedCapacity;
      const draft = this.draftCapacity;
      if (!saved && draft) parts.push(this.p("change_tracking_on"));
      else if (saved && !draft) parts.push(this.p("change_tracking_off"));
      else if (saved && draft) {
        if (Array.isArray(draft.rooms)) {
          const before = Object.fromEntries(saved.rooms.map((room) => [room.id, room]));
          const after = Object.fromEntries(draft.rooms.map((room) => [room.id, room]));
          const types = new Set([...Object.keys(before), ...Object.keys(after)].filter((id) => {
            const { overrides: first, ...a } = before[id] ?? {};
            const { overrides: second, ...b } = after[id] ?? {};
            return JSON.stringify(a) !== JSON.stringify(b);
          })).size;
          if (types) parts.push(this.p("change_types", { count: this.n(types) }, types));
          this.exceptionChange(parts, draft.rooms.map((room) => [room.overrides, before[room.id]?.overrides]));
        } else {
          if (draft.hourly !== saved.hourly) parts.push(this.p("places_title"));
          this.exceptionChange(parts, [[draft.overrides, saved.overrides]], true);
        }
      }
      if (this.blockedDirty) {
        const added = this.blockedDraft.filter((date) => !this.savedBlocked.includes(date)).length;
        const removed = this.savedBlocked.filter((date) => !this.blockedDraft.includes(date)).length;
        if (added) parts.push(this.p("change_block", { count: this.n(added) }, added));
        if (removed) parts.push(this.p("change_reopen", { count: this.n(removed) }, removed));
      }
      if (this.weeklyDirty) {
        const days = Object.keys(WeekDays).filter((day) => JSON.stringify(this.weeklyDraft[day] ?? []) !== JSON.stringify(this.storedHours[day] ?? []));
        parts.push(days.length && days.length <= 2
          ? this.p("change_weekly_days", { days: days.map((day) => this.$t(WeekDays[day].name)).join(this.p("and")) })
          : this.tr("weekly_hours"));
      }
      return parts.join(this.p("comma"));
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 📋 Lists ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    exceptionItems() {
      const capacity = this.capacityDraft;
      if (!capacity) return [];
      const items = [];
      const appointment = !Array.isArray(capacity.rooms);
      const sources = appointment
        ? [{ id: "", color: "rgb(var(--v-theme-primary))", name: "", overrides: capacity.overrides ?? {}, saved: this.savedCapacity?.overrides ?? {} }]
        : capacity.rooms.map((room, index) => ({ id: room.id, color: typeColor(index), name: this.typeName(room, index), overrides: room.overrides ?? {},
          saved: this.savedRooms.find((value) => value.id === room.id)?.overrides ?? {} }));
      for (const source of sources) {
        for (const run of exceptionRuns(source.overrides, appointment)) {
          if (slotDate(run.keys.at(-1)) < this.minimumDate) continue;
          const hours = run.keys[0].length > 10;
          const count = run.keys.length;
          const span = hours ? this.p("hours", { count: this.n(count) }, count)
            : this.p(this.unit === "night" ? "nights" : "days", { count: this.n(count) }, count);
          items.push({
            key: `${source.id}:${run.keys[0]}`,
            room: source.id,
            keys: run.keys,
            color: source.color,
            first: run.keys[0],
            range: hours ? this.hoursRange(run.keys, appointment) : this.runLabel([run.keys[0], run.keys.at(-1)]),
            detail: source.name ? `${source.name} · ${span}` : span,
            value: run.value === 0 ? this.p("closed") : this.unitCount(run.value),
            draft: run.keys.some((key) => source.overrides[key] !== source.saved[key]),
          });
        }
      }
      return items.sort((first, second) => first.first.localeCompare(second.first));
    },
    blockedRuns() {
      return dateRuns(this.blockedDraft.filter((date) => date >= this.minimumDate)).map((dates) => ({
        dates, draft: dates.some((date) => !this.savedBlocked.includes(date)),
      }));
    },
    upcomingBlocked() { return this.blockedDraft.filter((date) => date >= this.minimumDate).length; },
    rulesTitle() { return this.hasWeekly ? "schedule_rules" : this.isRental ? "rental_rules" : "booking_rules"; },
    ruleRows() {
      const rows: [string, string, string?][] = [[this.sr("timezone"), this.serviceTimezone || "UTC"]];
      const rental = this.outputs.rental ?? {};
      if (this.hasWeekly) {
        // Hours and minutes in the service time zone, as the approved boards show it ("14:32").
        const time = new Intl.DateTimeFormat(this.language.full_locale, { timeZone: this.serviceTimezone || "UTC", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(this.now);
        rows.push([this.p("local_now"), time]);
      } else if (this.isRental && this.unit === "hour") {
        const slots = rentalSlots(rental.hours);
        rows.push([this.sr("rental.opening_hours"), `${this.hourLabel(slots[0] - 1)}–${this.hourLabel(slots.at(-1))}`]);
      } else {
        rows.push([this.sr(this.isRental ? "pickup" : "checkin"), this.formatTime(this.outputs.checkin)]);
        rows.push([this.sr(this.isRental ? "return" : "checkout"), this.formatTime(this.outputs.checkout)]);
      }
      if (this.isRental) {
        rows.push([this.sr("rental.length"), this.lengthLabel(rental)]);
        if (Number(rental.deposit) > 0) rows.push([this.p("deposit"), this.p("deposit_per_item", { amount: this.money(Number(rental.deposit)) })]);
        if (this.unit === "hour" && Array.isArray(rental.locations) && rental.locations.length) rows.push([this.sr("rental.locations"), this.n(rental.locations.length)]);
      }
      if (this.savedCapacity) {
        rows.push([this.p("confirmation"), this.p(this.approval === "automatic" ? "automatic" : "manual"), this.approval === "automatic" ? "success" : "warning"]);
      }
      return rows;
    },
    weeklyHourCount() { return Object.values(this.weeklyDraft || this.storedHours).reduce((sum, hours) => sum + hours.length, 0); },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 📈 Today ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    nowSlot() {
      if (this.unit !== "hour") return 0;
      const slot = this.clock.hour + 1;
      return rentalSlots(this.outputs.rental?.hours).includes(slot) ? slot : null;
    },
    todayLabel() {
      if (this.unit === "hour") return this.p("th_now", { time: this.hourLabel(this.clock.hour) });
      return this.p(this.unit === "night" ? "th_tonight" : "th_today");
    },
    todayLeft() {
      if (!this.todayUsed || this.nowSlot === null) return null;
      const date = this.minimumDate;
      return Object.fromEntries(this.draftRooms.map((room) => {
        const key = slotKey(date, this.nowSlot || 0);
        const limit = roomLimit(room, date, this.nowSlot || 0);
        return [room.id, { limit, left: Math.max(0, limit - (this.todayUsed[room.id]?.[key] ?? 0)) }];
      }));
    },
    modelSummary() {
      if (this.model?.form.includes("subscription")) {
        const days = storedInteger(this.outputs.subscription) ?? storedInteger(this.outputs.days);
        return [[this.sr("duration_title"), days !== null ? `${this.n(days)} ${this.sr("days")}` : "—"], [this.p("billing"), this.p("billing_once")]];
      }
      if (this.model?.form.includes("charge")) {
        const credit = storedInteger(this.outputs.charge);
        return [[this.sr("initial_credit"), credit !== null ? `${this.n(credit)} ${this.sr("units")}` : "—"], [this.p("used_by"), this.p("used_by_api")]];
      }
      if (this.model?.form.includes("tasks")) {
        const count = this.outputs.tasks?.length || 0;
        return [[this.p("checklist"), this.p("tasks_per_order", { count: this.n(count) }, count)]];
      }
      return [];
    },
  },
  watch: {
    savedKey: {
      immediate: true,
      handler(next: string, previous?: string) {
        if (previous === undefined) return this.restore();
        // Keep a draft the merchant is editing; follow saved changes otherwise. Clean means equal to the
        // old saved state; approval is left out because Service configuration owns and stamps it.
        const [capacity, blocked, hours] = JSON.parse(previous);
        const same = (first: unknown, second: unknown) => JSON.stringify(first) === JSON.stringify(second);
        const shape = (value: Capacity | null) => value && { ...value, approval: undefined };
        const clean = same(shape(this.draftCapacity), shape(capacity)) && same(this.blockedDraft, blocked)
          && (this.weeklyDraft === null || same(this.weeklyDraft, hours));
        if (clean || this.draftKey() === next) this.restore();
      },
    },
    dirty(value: boolean) { this.$emit("dirty", value); },
    "product.quantity"(value) {
      if (value != null && Number(value) === this.quantityDraft) this.quantityDraft = null;
    },
    readOnly(value: boolean) {
      if (!value) return;
      this.quantityDraft = null;
      this.restore();
    },
    error() { this.editedSinceError = false; },
    minimumDate() { this.loadCalendar(); },
  },
  mounted() {
    this.clockTimer = setInterval(() => { this.now = Date.now(); }, 60000);
    if (typeof ResizeObserver !== "undefined") {
      // A hidden tab measures 0; keep the last layout until it shows again.
      this.resizeObserver = new ResizeObserver(([entry]) => { if (entry.contentRect.width > 0) this.narrow = entry.contentRect.width < 720; });
      this.resizeObserver.observe(this.$refs.root);
    }
  },
  beforeUnmount() {
    if (this.clockTimer !== null) clearInterval(this.clockTimer);
    this.resizeObserver?.disconnect();
    this.calendarRequest++;
  },
  methods: {
    p(key: string, values: Record<string, unknown> = {}, plural?: number) {
      const path = `service_design.refined.planner.${key}`;
      return plural === undefined ? this.$t(path, values) : this.$t(path, values, plural);
    },
    sr(key: string, params = {}) { return this.$t(`service_design.refined.${key}`, params); },
    tr(key: string, params = {}) { return this.sr(`availability.${key}`, params); },
    n(value: number) { return this.numberFormat.format(value); },
    focusCapacity() { this.focusSection("capacity"); },
    /** Brings one card into view for the links of Service configuration. */
    focusSection(target: string) {
      const element = { capacity: this.$refs.capacityCard, weekly: this.$refs.weeklyCard, calendar: this.$refs.calendar?.$el, quantity: this.$refs.limitCard }[target]
        ?? this.$refs.capacityCard ?? this.$refs.limitCard;
      if (!element) return;
      element.scrollIntoView?.({ block: "start", behavior: "smooth" });
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.focus({ preventScroll: true });
    },
    ghostShade(index: number) { return [0.05, 0.05, 0.08, 0.11, 0.11, 0.05, 0.05, 0.08, 0.05, 0.11, 0.14, 0.14, 0.08, 0.05][index % 14] / 0.14; },
    format(options: Intl.DateTimeFormatOptions, date: string) {
      return new Intl.DateTimeFormat(this.language.full_locale, { ...options, calendar: this.calendarType, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
    },
    shortDate(date: string) { return this.format({ weekday: "short", month: "short", day: "numeric" }, date); },
    /** "Jan 15 – Jan 18" from a sorted run (or a [first, last] pair) of dates. */
    runLabel(dates: string[]) {
      const first = dates[0];
      const end = dates.at(-1) ?? first;
      return first === end ? this.shortDate(first) : `${this.shortDate(first)} – ${this.shortDate(end)}`;
    },
    hourLabel(hour: number) { return `${this.twoDigits.format(Math.floor(hour) % 24)}:${this.twoDigits.format(Math.round(hour * 60) % 60)}`; },
    /**
     * One appointment hour reads as its start; longer runs read from the first start to the last hour's end,
     * as the selection bar shows them ("14:00–17:00 · 3 hours"). Rental slot `h` covers the hour ending at `h`.
     */
    hoursRange(keys: string[], appointment: boolean) {
      const date = slotDate(keys[0]);
      const first = slotHour(keys[0]);
      const last = slotHour(keys.at(-1));
      const from = appointment ? first : first - 1;
      if (appointment && keys.length === 1) return `${this.shortDate(date)} · ${this.hourLabel(from)}`;
      return `${this.shortDate(date)} · ${this.hourLabel(from)}–${this.hourLabel(appointment ? last + (this.outputs.slot_minutes ?? 60) / 60 : last)}`;
    },
    unitCount(value: number) {
      if (this.capacityMode === "appointment") return this.p("places_count", { count: this.n(value) }, value);
      if (this.unit === "hour") return this.p("at_once", { count: this.n(value) });
      return this.p(this.isRental ? "items_count" : "rooms_count", { count: this.n(value) }, value);
    },
    typeName(room: RoomType | undefined, index: number) { return room?.title?.trim() || this.p("untitled", { number: this.n(index + 1) }); },
    formatTime(value) {
      if (value?.HH == null || value.mm == null) return "—";
      return `${this.twoDigits.format(value.HH)}:${this.twoDigits.format(value.mm)}`;
    },
    money(value: number) {
      try {
        // Whole amounts drop the cents, as in "$50 per item".
        const cents = Number.isInteger(value) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
        return this.product.currency ? new Intl.NumberFormat(this.language.full_locale, { style: "currency", currency: this.product.currency, ...cents }).format(value) : this.n(value);
      } catch {
        return this.n(value);
      }
    },
    lengthLabel(rental: { unit?: string; min?: number; max?: number }) {
      const unit = rental.unit === "hour" ? "hours" : "days";
      const min = Number.isInteger(rental.min) ? rental.min : null;
      const max = Number.isInteger(rental.max) ? rental.max : null;
      if (min !== null && max !== null) return this.p(`length_range_${unit}`, { min: this.n(min), max: this.n(max) });
      if (min !== null) return this.p(`length_from_${unit}`, { count: this.n(min) }, min);
      if (max !== null) return this.p(`length_up_to_${unit}`, { count: this.n(max) }, max);
      return this.sr("rental.no_limit");
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ✏️ Draft ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    roomValue(room: RoomType): RoomType {
      // A zero or empty surcharge is not stored, the same as on the server.
      const price = typeof room.price === "number" && room.price > 0 ? { price: room.price } : {};
      return { id: room.id, title: typeof room.title === "string" ? room.title.trim() : "", capacity: room.capacity, ...price, overrides: sortedMap(room.overrides) };
    },
    capacityValue(capacity: Capacity): Capacity {
      const approval = this.approval;
      if (Array.isArray(capacity.rooms)) return { approval, rooms: capacity.rooms.map((room) => this.roomValue(room)) };
      return { approval, hourly: capacity.hourly, overrides: sortedMap(capacity.overrides) };
    },
    draftKey() { return JSON.stringify([this.draftCapacity, this.blockedDraft, this.weeklyDraft ?? this.storedHours]); },
    restore() {
      this.capacityDraft = copy(this.savedCapacity);
      this.blockedDraft = [...this.savedBlocked];
      this.weeklyDraft = null;
    },
    touch() { this.editedSinceError = true; },
    setTracking(value: boolean) {
      if (!this.canEdit) return;
      this.touch();
      if (!value) {
        this.capacityDraft = null;
        return;
      }
      if (this.capacityDraft || !this.canTrack) return;
      // Turning tracking back on restores the saved setup when there is one.
      if (this.savedCapacity) this.capacityDraft = copy(this.savedCapacity);
      else if (this.hasBooking) this.capacityDraft = { approval: "manual", rooms: [] };
      else this.capacityDraft = { approval: "manual", hourly: 1, overrides: {} };
      if (this.hasBooking && !this.capacityDraft.rooms.length) this.addRoom();
    },
    addRoom() {
      if (!this.canEdit || !Array.isArray(this.capacityDraft?.rooms) || this.capacityDraft.rooms.length >= MAX_TYPES) return;
      this.touch();
      const id = "room-" + crypto.randomUUID();
      this.capacityDraft.rooms.push({ id, title: "", capacity: 1, overrides: {} });
      this.$nextTick(() => this.$refs.types?.focusType(id));
    },
    removeRoom(id: string) {
      if (!this.canEdit || !Array.isArray(this.capacityDraft?.rooms)) return;
      this.touch();
      this.capacityDraft.rooms = this.capacityDraft.rooms.filter((room) => room.id !== id);
    },
    changeRoom(id: string, field: "title" | "capacity" | "price", value: string | number) {
      const room = this.capacityDraft?.rooms?.find((value) => value.id === id);
      if (!this.canEdit || !room) return;
      this.touch();
      room[field] = value;
    },
    /** Set, close (0) or reset (null) the exceptions of the selected slots. */
    applyExceptions({ room, keys, value }: { room: string | null; keys: string[]; value: number | null }) {
      const capacity = this.capacityDraft;
      if (!this.canEdit || !capacity) return;
      const target = room === null ? capacity : capacity.rooms?.find((type) => type.id === room);
      if (!target) return;
      this.touch();
      const overrides = { ...(target.overrides ?? {}) };
      for (const key of keys) {
        if (value === null) delete overrides[key];
        else overrides[key] = value;
      }
      target.overrides = overrides;
    },
    removeException(item: { room: string; keys: string[] }) {
      this.applyExceptions({ room: Array.isArray(this.capacityDraft?.rooms) ? item.room : null, keys: item.keys, value: null });
    },
    blockDates({ dates, blocked }: { dates: string[]; blocked: boolean }) {
      if (!this.canEdit) return;
      this.touch();
      const next = blocked ? [...new Set([...this.blockedDraft, ...dates])] : this.blockedDraft.filter((date) => !dates.includes(date));
      this.blockedDraft = next.sort();
    },
    updateWeekly(value: WeeklyHours) {
      if (!this.canEdit || !this.hasWeekly) return;
      this.touch();
      this.weeklyDraft = normalizedHours(value);
    },
    exceptionChange(parts: string[], pairs: [OverrideMap | undefined, OverrideMap | undefined][], appointment = false) {
      let runs = 0;
      let slots = 0;
      for (const [draft = {}, saved = {}] of pairs) {
        const changed = Object.fromEntries([...new Set([...Object.keys(draft), ...Object.keys(saved)])]
          .filter((key) => draft[key] !== saved[key]).map((key) => [key, draft[key] ?? -1]));
        runs += exceptionRuns(changed, appointment).length;
        slots += Object.keys(changed).length;
      }
      if (!runs) return;
      const span = appointment ? this.p("hours", { count: this.n(slots) }, slots)
        : this.p(this.unit === "night" ? "nights" : "days", { count: this.n(slots) }, slots);
      parts.push(`${this.p("change_exceptions", { count: this.n(runs) }, runs)}${this.p("comma")}${span}`);
    },
    discard() {
      if (this.busy) return;
      this.restore();
      this.editedSinceError = true;
    },
    save() {
      if (!this.canEdit || !this.availabilityDirty || this.validation) return;
      const changes: Record<string, unknown> = {};
      if (this.capacityDirty) changes.capacity = this.draftCapacity;
      if (this.blockedDirty) changes.disabled = [...this.blockedDraft];
      if (this.weeklyDirty) changes.days = this.weeklyDraft;
      this.$emit("save-availability", changes);
    },
    saveQuantity() {
      if (this.canEdit && this.quantityDirty && this.quantityValid) this.$emit("save-quantity", Number(this.quantityDraft));
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🔄 Reserved units ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    loadPeriod(period: { start: string; end: string }) {
      this.period = period;
      if (this.calendarState === "ready" && this.calendar.start <= period.start && this.calendar.end >= period.end) return;
      this.loadCalendar();
    },
    /** Reserved units of the visible period (and today), plus upcoming reservations for the configuration lock. */
    async loadCalendar() {
      const API = typeof window !== "undefined" ? window.API : null;
      if (!this.period || !this.scheduled || typeof API?.GET_PRODUCT_SERVICE_CAPACITY_CALENDAR !== "function" || this.product.parent_id) return;
      const today = this.minimumDate;
      let { start, end } = this.period;
      // Today feeds the "Tonight" column; add it while the request stays inside the endpoint's range.
      if (start > today && dayCount(today, end) < MAX_CALENDAR_DAYS) start = today;
      const request = ++this.calendarRequest;
      this.calendarState = "loading";
      try {
        // Called on window.API itself: the URL builder reads the API base from `this`.
        const { data } = await axios.get(API.GET_PRODUCT_SERVICE_CAPACITY_CALENDAR(this.product.shop_id, this.product.id), { params: { start, end } });
        if (request !== this.calendarRequest) return;
        if (!data || data.error || !data.used || typeof data.used !== "object") throw new Error("calendar");
        this.calendar = { used: data.used, start, end, updatedAt: Date.now() };
        if (start <= today && end >= today) {
          this.todayUsed = Object.fromEntries(Object.entries(data.used as UsedMap).map(([room, slots]) => [room,
            Object.fromEntries(Object.entries(slots).filter(([key]) => slotDate(key) === today))]));
        }
        this.upcoming = data.upcoming ?? null;
        this.calendarState = "ready";
        this.$emit("calendar", { upcoming: this.upcoming });
      } catch {
        if (request === this.calendarRequest) this.calendarState = "failed";
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-availability {
  display: grid;
  gap: 14px;
  min-width: 0;
  text-align: start;

  h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; }
  h3 { margin: 0; font-size: 14px; font-weight: 600; line-height: 21px; }
  p { margin: 2px 0 0; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }
  dl { margin: 0; }
  dl > div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-block: 8px; font-size: 13px; line-height: 19px; }
  dl > div + div { border-block-start: 1px solid var(--sd-modern-border); }
  dt { color: var(--sd-modern-muted); }
  dd { margin: 0; display: inline-flex; align-items: center; gap: 6px; font-weight: 500; text-align: end; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }

  &__card { padding: 22px; border-radius: 18px; }
  &__card:focus-visible, &__limit:focus-visible, :deep(.b-service-planner:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-end: 16px;
  }
  &__title {
    display: flex;
    gap: 10px;
    flex: 1 1 260px;
    min-width: 0;
    > .v-icon { color: var(--sd-modern-muted); margin-block-start: 3px; }
    p { max-inline-size: 640px; font-size: 13px; line-height: 20px; }
  }
  // Approved canvas switch: a 40×22 pill with an 18px thumb inside it.
  &__switch {
    --switch-offset: -9px;
    flex: none;
    &.v-locale--is-rtl { --switch-offset: 9px; }
    :deep(.v-selection-control) { min-height: 32px; --v-selection-control-size: 32px; }
    :deep(.v-selection-control__wrapper) { width: 40px; height: 32px; }
    :deep(.v-switch__track) { min-width: 40px; width: 40px; height: 22px; padding: 0; border-radius: 11px; opacity: 1; }
    :deep(.v-selection-control:not(.v-selection-control--dirty) .v-switch__track) { background-color: rgba(var(--v-theme-on-surface), 0.16); }
    :deep(.v-switch__thumb) { width: 18px; height: 18px; transform: none; background-color: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2); }
    :deep(.v-selection-control__wrapper > .v-selection-control__input) { transform: translateX(var(--switch-offset)); }
    :deep(.v-selection-control--dirty .v-selection-control__wrapper > .v-selection-control__input) { transform: translateX(calc(-1 * var(--switch-offset))); }
    :deep(.v-selection-control--focus-visible .v-switch__track) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
    :deep(.v-label) { padding-inline-start: 10px; font-size: 13px; font-weight: 500; opacity: 1; }
  }
  &__muted { color: var(--sd-modern-muted); font-weight: 400; }

  // ━━━━━━━━━━━━━━━━ Limit card ━━━━━━━━━━━━━━━━
  &__limit { padding: 18px; border-radius: 18px; }
  &__limit-row { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 20px; }
  &__tile {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 40px;
    block-size: 40px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
  }
  &__limit-text {
    flex: 1 1 280px;
    min-width: 0;
    h2 { font-size: 15px; line-height: 22px; }
    p { margin-block-start: 1px; font-size: 12.5px; line-height: 19px; }
  }
  &__current {
    display: flex;
    align-items: baseline;
    gap: 6px;
    white-space: nowrap;
    > span { margin-inline-end: 4px; font-size: 10px; letter-spacing: 0.65px; text-transform: uppercase; color: var(--sd-modern-muted); }
    > b { font-size: 24px; font-weight: 600; line-height: 30px; letter-spacing: -0.4px; font-variant-numeric: tabular-nums; }
    > small { font-size: 12px; color: var(--sd-modern-muted); }
  }
  &__limit-controls { display: flex; align-items: center; gap: 10px; }
  &__limit-error { margin-block-start: 8px; color: rgb(var(--v-theme-error)); }

  // ━━━━━━━━━━━━━━━━ Capacity card ━━━━━━━━━━━━━━━━
  &__notice {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 8px 10px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    font-size: 13px;
    line-height: 20px;
    > .v-icon { color: var(--sd-modern-muted); margin-block-start: 1px; }
    > span { flex: 1 1 220px; min-width: 0; }
    b { font-weight: 600; }
    &--error > .v-icon { color: rgb(var(--v-theme-error)); }
  }
  &__empty {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: 32px;
    align-items: center;
    h3 { font-size: 18px; line-height: 26px; letter-spacing: -0.2px; }
    ul { display: grid; gap: 10px; margin: 12px 0 0; padding: 0; list-style: none; }
    li { display: flex; gap: 11px; align-items: flex-start; font-size: 13px; line-height: 19px; }
    li b { font-weight: 600; }
    li span span { color: var(--sd-modern-muted); }
  }
  &__point {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 30px;
    block-size: 30px;
    border-radius: 9px;
    background: var(--sd-modern-inset);
  }
  &__empty-action {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 14px;
    margin-block-start: 16px;
    > span { flex: 1 1 200px; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }
  }
  &__ghost {
    display: grid;
    gap: 7px;
    padding: 18px;
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }
  &__ghost-row {
    display: grid;
    grid-template-columns: var(--label) repeat(14, minmax(0, 1fr));
    gap: 3px;
    align-items: center;
    > span { block-size: 26px; border-radius: 6px; background: rgba(var(--v-theme-on-surface), 0.14); }
    > span:first-child { block-size: 10px; border-radius: 5px; background: rgba(var(--v-theme-on-surface), 0.09); opacity: 1 !important; }
  }
  &__ghost-label {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    margin-block-start: 6px;
    font-size: 12px;
    line-height: 18px;
    color: var(--sd-modern-muted);
  }
  &__places {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 24px;
    > div { flex: 1 1 320px; min-width: 0; }
  }
  &__confirm {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    margin-block-start: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    font-size: 13px;
    line-height: 20px;
    > .v-icon { color: var(--sd-modern-muted); }
    > span { flex: 1 1 320px; min-width: 0; }
    b { font-weight: 600; }
    > span > span { color: var(--sd-modern-muted); }
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 32px;
    padding-inline: 10px;
    border-radius: 9px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    &:hover { background: rgba(var(--v-theme-primary), 0.06); }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
    &--ink { color: rgb(var(--v-theme-on-surface)); &:hover { background: rgba(var(--v-theme-on-surface), 0.05); } }
  }
  &__status { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; line-height: 18px; white-space: nowrap; }
  &__dot {
    flex: none;
    display: inline-block;
    inline-size: 6px;
    block-size: 6px;
    border-radius: 50%;
    background: #9e9e9e;
    &--success { background: #4caf50; }
    &--warning { background: #ffb300; }
  }

  // ━━━━━━━━━━━━━━━━ Weekly card (no time zone) ━━━━━━━━━━━━━━━━
  &__rule { margin-block: 18px; border: 0; border-block-start: 1px solid var(--sd-modern-border); }
  &__rule--aside { margin-block: 16px; }
  &__later { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 24px; align-items: start; }
  &__later-ghost {
    padding: 16px;
    border-radius: 14px;
    background: var(--sd-modern-inset);
    > div { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
    > div > span { block-size: 24px; border-radius: 6px; background: rgba(var(--v-theme-on-surface), 0.07); }
    > div > span.is-light { background: rgba(var(--v-theme-on-surface), 0.03); }
    > p { display: flex; align-items: center; justify-content: center; gap: 7px; margin-block-start: 10px; }
  }

  // ━━━━━━━━━━━━━━━━ Planner footer ━━━━━━━━━━━━━━━━
  &__footer {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 0.9fr);
    gap: 24px;
    align-items: start;
  }
  &__list {
    min-width: 0;
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 10px; padding-block: 8px; }
    li + li { border-block-start: 1px solid var(--sd-modern-border); }
    li > .v-icon { color: var(--sd-modern-muted); }
    li > span:nth-child(2) { flex: 1; min-width: 0; }
    li b, li small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    li b { font-size: 13px; font-weight: 500; line-height: 19px; }
    li small { font-size: 12px; line-height: 17px; color: var(--sd-modern-muted); }
  }
  &__list-head { margin-block-end: 12px; }
  &__scroll { max-block-size: 320px; overflow-y: auto; }
  &__marker { flex: none; inline-size: 4px; block-size: 30px; border-radius: 2px; }
  &__value { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; }
  &__draft { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 500; color: var(--sd-modern-muted); }
  &__remove { --sd-modern-icon-button-size: 32px; }
  &__none { font-size: 13px; }
  &__rules {
    min-width: 0;
    padding-inline-start: 20px;
    border-inline-start: 1px solid var(--sd-modern-border);
    h3 { margin-block-end: 4px; }
    > .b-service-availability__link { margin-block-start: 8px; margin-inline-start: -10px; }
    &--flat { padding-inline-start: 0; border-inline-start: 0; }
  }
  &__summary { margin: 0; }

}

@container service-inventory (max-width: 900px) {
  .b-service-availability__footer { grid-template-columns: minmax(0, 1fr); }
  .b-service-availability__footer .b-service-availability__rules { padding-inline-start: 0; border-inline-start: 0; padding-block-start: 16px; border-block-start: 1px solid var(--sd-modern-border); }
}
@container service-inventory (max-width: 720px) {
  .b-service-availability__empty, .b-service-availability__later { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .b-service-availability__later .b-service-availability__rules { padding-inline-start: 0; border-inline-start: 0; }
  .b-service-availability__card { padding: 16px; }
  .b-service-availability__limit { padding: 16px; }
}
</style>
