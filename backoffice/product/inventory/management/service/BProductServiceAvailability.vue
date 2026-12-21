<template>
  <section class="b-service-availability" :aria-busy="!!busy">
    <section class="sd-modern-widget b-service-availability__stock">
      <header class="b-service-availability__stock-heading">
        <b-product-edit-info-icon name="Archive" :size="22" :stroke-width="1.8" />
        <div>
          <h2>{{ capacityManaged ? sr('capacity.order_limit') : tr('quantity') }}</h2>
          <p>{{ product.parent_id ? tr('inherited_quantity') : capacityManaged ? sr('capacity.order_limit_help') : tr('quantity_help') }}</p>
        </div>
      </header>
      <form class="b-service-availability__stock-controls" @submit.prevent="saveQuantity">
        <div class="b-service-availability__stock-current">
          <span>{{ capacityManaged ? sr('capacity.current_limit') : $t('b_product_inventory.stock_quantity.current') }}</span>
          <strong><bdi class="b-service-availability__quantity-value">{{ product.quantity == null ? '—' : quantityFormat.format(product.quantity) }}</bdi></strong>
          <small>{{ product.unit || $t('b_product_inventory.stock_quantity.units') }}</small>
        </div>
        <div v-if="!readOnly && !product.parent_id" class="b-service-availability__stock-field">
          <label :for="quantityInputId">{{ $t('b_product_inventory.stock_quantity.input') }}</label>
          <div class="b-service-availability__stock-stepper">
            <button type="button"
              :aria-label="$t('add_product.inventory_modern.stock_decrease')"
              :disabled="!canEdit || !quantityValid || Number(quantityInput) <= 0"
              @click="stepQuantity(-1)"
            >
              <v-icon icon="remove" size="16" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" open-on-focus content-class="sd-modern-tooltip" :text="$t('add_product.inventory_modern.stock_decrease')" />
            </button>
            <input
              :id="quantityInputId"
              :value="quantityInput"
              type="number"
              min="0"
              :step="product.unit_float ? 0.001 : 1"
              :inputmode="product.unit_float ? 'decimal' : 'numeric'"
              :disabled="!canEdit"
              :aria-invalid="!quantityValid"
              dir="ltr"
              required
              @input="quantityDraft = $event.target.value === '' ? '' : $event.target.valueAsNumber"
              @keydown.up.prevent="stepQuantity(1)"
              @keydown.down.prevent="stepQuantity(-1)"
            >
            <button type="button"
              :aria-label="$t('add_product.inventory_modern.stock_increase')"
              :disabled="!canEdit || !quantityValid"
              @click="stepQuantity(1)"
            >
              <v-icon icon="add" size="16" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" open-on-focus content-class="sd-modern-tooltip" :text="$t('add_product.inventory_modern.stock_increase')" />
            </button>
          </div>
        </div>
        <v-btn
          v-if="!readOnly && !product.parent_id"
          class="sd-modern-button sd-modern-button--primary b-service-availability__stock-save"
          color="primary"
          :variant="quantityValid && quantityDirty ? 'flat' : 'text'"
          prepend-icon="save"
          type="submit"
          :loading="busy === 'quantity'"
          :disabled="!canEdit || !quantityDirty || !quantityValid"
        >{{ tr('save_quantity') }}</v-btn>
        <div v-if="quantityDirty" class="b-service-availability__stock-draft">
          <span v-if="quantityValid" role="status">{{ $t('add_product.inventory_modern.stock_unsaved') }}</span>
          <span v-else role="alert">{{ $t('add_product.inventory_modern.stock_invalid') }}</span>
          <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" :disabled="!!busy" @click="quantityDraft = null">
            {{ tr('discard') }}
          </v-btn>
        </div>
      </form>
    </section>

    <b-product-service-capacity
      v-if="hasBooking || hasWeekly"
      ref="capacityEditor"
      :capacity="outputs.capacity"
      :shop-id="product.shop_id"
      :product-id="product.id"
      :booking="hasBooking"
      :appointment="hasWeekly"
      :rental="isRental"
      :rental-hourly="isRental && outputs.rental?.unit === 'hour'"
      :currency="product.currency"
      :timezone="serviceTimezone"
      :minimum-date="minimumDate"
      :read-only="readOnly || !!product.parent_id"
      :disabled="!!busy"
      :busy="busy === 'availability'"
      @configure="$emit('configure')"
      @dirty="capacityDirty = $event"
      @save="saveCapacity"
    />

    <section v-if="views.length" class="sd-modern-widget b-service-availability__schedule">
      <header class="sd-modern-header b-service-availability__section-heading">
        <div>
          <h2 class="sd-modern-title-text"><v-icon size="18" aria-hidden="true">date_range</v-icon>{{ tr(titleKey) }}</h2>
          <p class="sd-modern-subtitle">{{ tr(helpKey) }}</p>
        </div>
        <v-btn-toggle
          v-model="view"
          class="sd-modern-segmented"
          mandatory
          variant="text"
          :aria-label="tr('views')"
        >
          <v-btn
            v-for="[value, label] in views"
            :key="value"
            :value="value"
            :aria-pressed="view === value"
          >{{ tr(label) }}</v-btn>
        </v-btn-toggle>
      </header>
      <u-time-week-picker
        v-if="view === 'weekly'"
        modern
        workspace
        :editable="canEdit"
        :model-value="weeklyDraft || storedHours"
        @change="updateWeekly"
      >
        <template #inspector>
          <div v-if="!readOnly" class="sd-modern-actions mt-3">
            <v-btn
              class="sd-modern-button sd-modern-button--primary"
              color="primary"
              prepend-icon="save"
              :loading="busy === 'availability' && dateAction === null"
              :disabled="!canEdit || !weeklyDirty"
              @click="saveWeekly"
            >{{ tr('save_hours') }}</v-btn>
            <v-btn
              v-if="weeklyDirty"
              class="sd-modern-button sd-modern-button--inline"
              variant="text"
              :disabled="!!busy"
              @click="weeklyDraft = null"
            >{{ tr('discard') }}</v-btn>
          </div>

          <div class="b-service-availability__rules">
            <h3>{{ tr('schedule_rules') }}</h3>
            <dl>
              <div><dt>{{ sr('timezone') }}</dt><dd><bdi>{{ zoneLabel }}</bdi></dd></div>
            </dl>
            <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" prepend-icon="tune" @click="$emit('configure')">
              {{ tr(readOnly ? 'view_rules' : 'edit_rules') }}
            </v-btn>
          </div>
        </template>
      </u-time-week-picker>

      <div v-else-if="hasCalendar" class="b-service-availability__calendar">
        <div>
          <u-service-date-availability
            workspace
            :blocked-list="view === 'blocked'"
            :model-value="blockedDates"
            :min="minimumDate"
            :disabled="!!busy"
            :allowed-dates="hasWeekly && serviceTimezone ? isWeeklyOpen : null"
            :selection="selection"
            @update:selection="setDateSelection"
          />
        </div>
        <aside class="b-service-availability__inspector">
          <div role="status">
            <h3>{{ tr(selection.length ? 'selected_title' : 'select_title') }}</h3>
            <template v-if="selection.length">
              <strong class="b-service-availability__range">{{ selectedRange }}</strong>
              <p>{{ tr('date_summary', { count: numberFormat.format(selection.length), blocked: numberFormat.format(selectedBlocked) }) }}</p>
            </template>
            <p v-else>{{ tr('date_selection_help') }}</p>
          </div>
          <div class="sd-modern-actions mt-3">
            <v-btn
              v-if="!readOnly"
              class="sd-modern-button"
              :class="{ 'sd-modern-button--primary': selectedBlocked !== selection.length }"
              :color="selectedBlocked !== selection.length ? 'primary' : undefined"
              :variant="selectedBlocked !== selection.length ? 'elevated' : 'outlined'"
              prepend-icon="lock"
              :loading="busy === 'availability' && dateAction === 'block'"
              :disabled="!canEdit || selectedBlocked === selection.length"
              @click="applyDates(true)"
            >{{ sr('block_dates') }}</v-btn>
            <v-btn
              v-if="!readOnly"
              class="sd-modern-button"
              :class="{ 'sd-modern-button--primary': selection.length && selectedBlocked === selection.length }"
              :color="selection.length && selectedBlocked === selection.length ? 'primary' : undefined"
              :variant="selection.length && selectedBlocked === selection.length ? 'elevated' : 'outlined'"
              prepend-icon="lock_open"
              :loading="busy === 'availability' && dateAction === 'reopen'"
              :disabled="!canEdit || !selectedBlocked"
              @click="applyDates(false)"
            >{{ tr('reopen_dates') }}</v-btn>
            <v-btn
              v-if="selection.length"
              class="sd-modern-button sd-modern-button--inline"
              variant="text"
              :disabled="!!busy"
              @click="setDateSelection([])"
            >{{ sr('clear_selection') }}</v-btn>
          </div>
          <p v-if="dateError" role="alert" class="mt-2">{{ tr('date_limit') }}</p>
          <p v-if="hasWeekly && serviceTimezone" class="mt-2">{{ tr('weekly_restrictions') }}</p>

          <div class="b-service-availability__rules">
            <h3>{{ tr(hasWeekly ? 'schedule_rules' : isRental ? 'rental_rules' : 'booking_rules') }}</h3>
            <dl>
              <div><dt>{{ sr('timezone') }}</dt><dd><bdi>{{ zoneLabel }}</bdi></dd></div>
              <div v-if="isRental && outputs.rental?.unit === 'hour'"><dt>{{ sr('rental.opening_hours') }}</dt><dd><bdi>{{ formatTime({ HH: outputs.rental.hours?.[0] ?? 0, mm: 0 }) }}–{{ formatTime({ HH: outputs.rental.hours?.[1] ?? 24, mm: 0 }) }}</bdi></dd></div>
              <template v-else-if="hasBooking">
                <div><dt>{{ sr(isRental ? 'pickup' : 'checkin') }}</dt><dd><bdi>{{ formatTime(outputs.checkin) }}</bdi></dd></div>
                <div><dt>{{ sr(isRental ? 'return' : 'checkout') }}</dt><dd><bdi>{{ formatTime(outputs.checkout) }}</bdi></dd></div>
              </template>
            </dl>
            <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" prepend-icon="tune" @click="$emit('configure')">
              {{ tr(readOnly ? 'view_rules' : 'edit_rules') }}
            </v-btn>
          </div>
        </aside>
      </div>

      <div v-else class="sd-modern-notice b-service-availability__legacy">
        <v-icon class="sd-modern-notice__icon" aria-hidden="true">schedule</v-icon>
        <div class="sd-modern-notice__content">
          <h3>{{ tr('weekly_preferences') }}</h3>
          <p>{{ sr('legacy_weekly_help') }}</p>
        </div>
        <v-btn
          class="sd-modern-button sd-modern-button--inline"
          color="primary"
          variant="text"
          prepend-icon="public"
          @click="$emit('configure')"
        >{{ tr(readOnly ? 'view_rules' : 'set_timezone') }}</v-btn>
      </div>
    </section>

    <section v-if="!views.length" class="sd-modern-widget b-service-availability__model">
      <header class="sd-modern-header b-service-availability__section-heading">
        <h2 class="sd-modern-title-text"><v-icon size="18" aria-hidden="true">tune</v-icon>{{ modelTitle }}</h2>
        <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" prepend-icon="tune" @click="$emit('configure')">
          {{ tr(readOnly ? 'view_configuration' : 'open_configuration') }}
        </v-btn>
      </header>
      <dl v-if="modelSummary.length">
        <div v-for="[label, value] in modelSummary" :key="label"><dt>{{ label }}</dt><dd><bdi>{{ value }}</bdi></dd></div>
      </dl>
      <p v-else>{{ modelDescription }}</p>
    </section>
  </section>
</template>

<script lang="ts">
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import { getServiceClock, getServiceTimezone } from "../../../../../storefront/product/service/service-appointment";
import UServiceDateAvailability from "../../../../../ui/date/service-availability/UServiceDateAvailability.vue";
import { serviceDateKey } from "../../../../../ui/date/service-availability/service-calendar";
import UTimeWeekPicker from "../../../../../ui/time/week-picker/UTimeWeekPicker.vue";
import BProductEditInfoIcon from "../../../edit/info/BProductEditInfoIcon.vue";
import BProductServiceCapacity from "./BProductServiceCapacity.vue";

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

export default {
  name: "BProductServiceAvailability",
  components: { UServiceDateAvailability, UTimeWeekPicker, BProductEditInfoIcon, BProductServiceCapacity },
  emits: ["configure", "save-quantity", "save-availability", "dirty"],
  props: {
    product: { type: Object, required: true },
    readOnly: Boolean,
    busy: { type: String, default: null },
  },
  data() {
    return {
      view: Object.hasOwn(ServiceTypes, this.product.outputs?.type) && ServiceTypes[this.product.outputs.type].form.includes("reserve") ? "weekly" : "calendar",
      quantityDraft: null as number | string | null,
      weeklyDraft: null as WeeklyHours | null,
      capacityDirty: false,
      selection: [] as string[],
      dateError: false,
      dateAction: null as "block" | "reopen" | null,
      now: Date.now(),
      clockTimer: null as ReturnType<typeof setInterval> | null,
    };
  },
  mounted() {
    this.clockTimer = setInterval(() => { this.now = Date.now(); }, 60000);
  },
  beforeUnmount() {
    if (this.clockTimer !== null) clearInterval(this.clockTimer);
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
    isRental() { return this.outputs.type === "RENTAL"; },
    capacityManaged() { return this.outputs.capacity && (this.hasBooking || this.hasWeekly); },
    hasBooking() { return this.model?.form.includes("booking"); },
    hasWeekly() { return this.model?.form.includes("reserve"); },
    serviceTimezone() { return getServiceTimezone(this.outputs); },
    hasCalendar() { return this.hasBooking || this.hasWeekly && !!this.serviceTimezone; },
    canEdit() { return !this.readOnly && !this.busy; },
    views() {
      const views = [];
      if (this.hasWeekly) views.push(["weekly", "weekly_hours"], ["calendar", "date_exceptions"]);
      if (this.hasBooking) {
        if (!this.hasWeekly) views.push(["calendar", "calendar"]);
        views.push(["blocked", "blocked_dates"]);
      }
      return views;
    },
    titleKey() {
      if (this.hasBooking) return this.isRental ? "rental_title" : "booking_title";
      return this.outputs.type === "APPOINTMENT" ? "appointment_title" : "request_title";
    },
    helpKey() {
      if (this.hasWeekly) return "schedule_help";
      return this.isRental ? "rental_help" : "booking_help";
    },
    language() { return this.getCurrentLanguage(); },
    numberFormat() { return new Intl.NumberFormat(this.language.full_locale); },
    quantityFormat() { return new Intl.NumberFormat(this.language.full_locale, { maximumFractionDigits: this.product.unit_float ? 3 : 0 }); },
    quantityInputId() { return `service-quantity-${this.$.uid}`; },
    savedQuantity() { return this.product.quantity == null ? "" : Number(this.product.quantity); },
    quantityInput() { return this.quantityDraft ?? this.savedQuantity; },
    zoneLabel() { return this.serviceTimezone || (this.hasBooking && this.view !== "weekly" ? "UTC" : this.tr("weekly_preferences")); },
    minimumDate() { return getServiceClock(this.serviceTimezone || "UTC", this.now).date; },
    storedHours() { return normalizedHours(this.outputs.days); },
    storedHoursKey() { return JSON.stringify(this.storedHours); },
    weeklyDirty() { return this.weeklyDraft !== null && JSON.stringify(this.weeklyDraft) !== this.storedHoursKey; },
    quantityValid() {
      const value = Number(this.quantityInput);
      return this.quantityInput !== "" && Number.isFinite(value) && value >= 0 && value === Number(value.toFixed(this.product.unit_float ? 3 : 0));
    },
    quantityDirty() { return this.quantityDraft !== null && this.quantityDraft !== this.savedQuantity; },
    dirty() { return this.weeklyDirty || this.quantityDirty || this.capacityDirty; },
    blockedDates() {
      return Array.isArray(this.outputs.disabled) ? [...new Set(this.outputs.disabled.map(serviceDateKey).filter(Boolean))].sort() : [];
    },
    selectedBlocked() { return this.selection.filter((date) => this.blockedDates.includes(date)).length; },
    selectedRange() {
      if (!this.selection.length) return "";
      const display = new Intl.DateTimeFormat(this.language.full_locale, {
        calendar: this.language.calendar.calendar === "persian" ? "persian" : "gregory",
        timeZone: "UTC", month: "short", day: "numeric",
      });
      return display.formatRange(new Date(`${this.selection[0]}T12:00:00Z`), new Date(`${this.selection.at(-1)}T12:00:00Z`));
    },
    modelSummary() {
      if (this.model?.form.includes("subscription")) {
        const days = storedInteger(this.outputs.subscription) ?? storedInteger(this.outputs.days);
        return [[this.sr("duration_title"), days !== null ? `${this.numberFormat.format(days)} ${this.sr("days")}` : "—"]];
      }
      if (this.model?.form.includes("charge")) {
        const credit = storedInteger(this.outputs.charge);
        return [[this.sr("initial_credit"), credit !== null ? `${this.numberFormat.format(credit)} ${this.sr("units")}` : "—"]];
      }
      if (this.model?.form.includes("tasks")) {
        return [[this.sr("tasks_title"), this.numberFormat.format(this.outputs.tasks?.length || 0)]];
      }
      return [];
    },
  },
  watch: {
    dirty(value) { this.$emit("dirty", value); },
    minimumDate(value) {
      if (this.selection.some((date) => date < value)) this.setDateSelection(this.selection.filter((date) => date >= value));
    },
    "product.quantity"(value) {
      if (value != null && Number(value) === this.quantityDraft) this.quantityDraft = null;
    },
    storedHoursKey(value) {
      if (this.weeklyDraft && JSON.stringify(this.weeklyDraft) === value) this.weeklyDraft = null;
    },
    busy(value) { if (!value) this.dateAction = null; },
    readOnly(value) {
      if (!value) return;
      this.quantityDraft = null;
      this.weeklyDraft = null;
      this.capacityDirty = false;
    },
  },
  methods: {
    sr(key, params = {}) { return this.$t(`service_design.refined.${key}`, params); },
    focusCapacity() { this.$refs.capacityEditor?.focus(); },
    tr(key, params = {}) { return this.sr(`availability.${key}`, params); },
    formatTime(value) {
      if (value?.HH == null || value.mm == null) return "—";
      return `${String(value.HH).padStart(2, "0")}:${String(value.mm).padStart(2, "0")}`;
    },
    isWeeklyOpen(key) {
      const day = Object.values(WeekDays)[new Date(`${key}T12:00:00Z`).getUTCDay()].value;
      return !!this.storedHours[day]?.length;
    },
    setDateSelection(value) {
      this.selection = value;
      this.dateError = false;
    },
    applyDates(blocked) {
      if (!this.canEdit || !this.hasCalendar) return;
      this.now = Date.now();
      const selected = this.selection.filter((key) => key >= this.minimumDate);
      const dates = blocked
        ? [...new Set([...this.blockedDates, ...selected])].sort()
        : this.blockedDates.filter((key) => !selected.includes(key));
      if (dates.length > 3660) {
        this.dateError = true;
        return;
      }
      if (JSON.stringify(dates) === JSON.stringify(this.blockedDates)) return;
      this.dateAction = blocked ? "block" : "reopen";
      this.$emit("save-availability", { disabled: dates });
    },
    updateWeekly(value) {
      if (this.canEdit && this.hasWeekly) this.weeklyDraft = normalizedHours(value);
    },
    saveWeekly() {
      if (this.canEdit && this.hasWeekly && this.weeklyDirty) this.$emit("save-availability", { days: this.weeklyDraft });
    },
    saveCapacity(capacity) {
      if (this.canEdit && (this.hasBooking || this.hasWeekly)) this.$emit("save-availability", { capacity });
    },
    stepQuantity(step) {
      if (!this.canEdit || this.product.parent_id || !this.quantityValid) return;
      this.quantityDraft = Number(Math.max(0, Number(this.quantityInput) + step).toFixed(this.product.unit_float ? 3 : 0));
    },
    saveQuantity() {
      if (this.canEdit && !this.product.parent_id && this.quantityDirty && this.quantityValid) this.$emit("save-quantity", Number(this.quantityDraft));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-availability {
  container: service-availability / inline-size;
  display: grid;
  gap: 14px;
  min-width: 0;
  text-align: start;

  h3 { margin: 0; font-size: 14px; line-height: 21px; font-weight: 500; }
  p, dt { color: var(--sd-modern-muted); }
  p { margin: 4px 0 0; font-size: 12px; line-height: 20px; }
  dl { margin: 6px 0; }
  dl > div { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; padding-block: 7px; font-size: 13px; }
  dl > div + div { border-block-start: 1px solid var(--sd-modern-border); }
  dd { margin: 0; overflow-wrap: anywhere; }
  &__section-heading { align-items: flex-start; gap: 15px; margin-block-end: 20px; }
  &__section-heading h2 {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
    > .v-icon { color: var(--sd-modern-muted); }
  }
  &__schedule, &__model { padding: 22px; border-radius: 14px; }
  &__calendar {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
    gap: 22px;
    align-items: start;
  }
  &__calendar > div, &__inspector { min-width: 0; }
  &__inspector { border-inline-start: 1px solid var(--sd-modern-border); padding-inline-start: 20px; }
  &__range { display: block; margin-block-start: 3px; font-size: 16px; font-weight: 550; }
  &__rules { border-block-start: 1px solid var(--sd-modern-border); margin-block-start: 16px; padding-block-start: 16px; }
  &__legacy { align-items: center; }
  &__model &__section-heading { margin-block-end: 8px; }
  &__stock { padding: 22px; border-radius: 14px; }
  &__stock-heading {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    align-items: center;
    gap: 16px;
    margin-block-end: 22px;
    > svg { justify-self: center; color: var(--sd-modern-muted); }
    h2 { margin: 0; font-size: 20px; font-weight: 550; line-height: 1.22; letter-spacing: -.015em; }
    p { margin-block-start: 7px; font-size: 15px; line-height: 1.45; }
  }
  &__stock-controls {
    display: grid;
    grid-template-columns: minmax(140px, 1fr) minmax(160px, .75fr) max-content;
    align-items: end;
    gap: 6px 16px;
  }
  &__stock-current {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    > span { flex-basis: 100%; color: var(--sd-modern-muted); font-size: 13px; }
    > strong { font-size: 36px; line-height: 1.15; font-weight: 550; font-variant-numeric: tabular-nums; }
    > small { color: var(--sd-modern-muted); font-size: 13px; }
  }
  &__stock-field label { display: block; margin-block-end: 6px; font-size: 13px; font-weight: 550; }
  &__stock-stepper {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    align-items: stretch;
    min-block-size: 46px;
    border: 1px solid rgba(var(--v-theme-on-surface), .24);
    border-radius: 9px;
    &:focus-within { border-color: rgb(var(--v-theme-primary)); }
    > button {
      display: grid;
      place-items: center;
      min-block-size: 44px;
      border-radius: 8px;
      &:hover:enabled { background: rgba(var(--v-theme-on-surface), .06); }
      &:disabled { opacity: .43; }
    }
    > input {
      min-inline-size: 0;
      width: 100%;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: inherit;
      text-align: center;
      font: inherit;
      font-size: 19px;
      font-weight: 550;
      font-variant-numeric: tabular-nums;
      appearance: textfield;
      &::-webkit-inner-spin-button, &::-webkit-outer-spin-button { appearance: none; margin: 0; }
    }
    :is(button,input):focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }
  }
  &__stock-save { min-block-size: 46px; min-inline-size: 132px; border-radius: 9px; }
  &__stock-draft {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 12px;
    border-block-start: 1px solid var(--sd-modern-border);
    margin-block-start: 8px;
    padding-block-start: 8px;
    color: var(--sd-modern-muted);
    font-size: 12px;
  }
  @container service-availability (max-width: 620px) {
    &__calendar { grid-template-columns: minmax(0, 1fr); }
    &__inspector { border-inline-start: 0; padding-inline-start: 0; border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 16px; }
    &__stock-controls { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  }
  @container service-availability (max-width: 440px) {
    &__schedule, &__stock, &__model { padding: 16px; }
    &__stock-heading { gap: 12px; }
  }
}
</style>
