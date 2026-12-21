<template>
  <div class="b-rental-terms">
    <div class="b-rental-terms__units" role="radiogroup" :aria-label="r('unit')">
      <label
        v-for="choice in units"
        :key="choice"
        class="b-rental-terms__choice"
        :class="{ 'b-rental-terms__choice--selected': unit === choice }"
      >
        <input
          type="radio"
          :name="id + '-unit'"
          :value="choice"
          :checked="unit === choice"
          :disabled="disabled"
          @change="update({ unit: choice })"
        >
        <v-icon size="20" aria-hidden="true">{{ choice === 'day' ? 'calendar_month' : 'schedule' }}</v-icon>
        <span><strong>{{ r('unit_' + choice) }}</strong><small>{{ r('unit_' + choice + '_help') }}</small></span>
      </label>
    </div>

    <section v-if="unit === 'hour'" class="b-rental-terms__group" :aria-labelledby="id + '-hours'">
      <h4 :id="id + '-hours'">{{ r('opening_hours') }}</h4>
      <p>{{ r('opening_hours_help') }}</p>
      <div class="b-rental-terms__fields">
        <label>
          <span>{{ r('opens') }}</span>
          <span class="b-rental-terms__select">
            <select :value="hours[0]" :disabled="disabled" @change="setHour(0, $event)">
              <option v-for="hour in openChoices" :key="hour" :value="hour">{{ clock(hour) }}</option>
            </select>
            <v-icon size="18" aria-hidden="true">expand_more</v-icon>
          </span>
        </label>
        <label>
          <span>{{ r('closes') }}</span>
          <span class="b-rental-terms__select">
            <select :value="hours[1]" :disabled="disabled" @change="setHour(1, $event)">
              <option v-for="hour in closeChoices" :key="hour" :value="hour">{{ clock(hour) }}</option>
            </select>
            <v-icon size="18" aria-hidden="true">expand_more</v-icon>
          </span>
        </label>
      </div>
    </section>

    <section class="b-rental-terms__group" :aria-labelledby="id + '-length'">
      <h4 :id="id + '-length'">{{ r('length') }}</h4>
      <p>{{ r(unit === 'hour' ? 'length_help_hour' : 'length_help') }}</p>
      <div class="b-rental-terms__fields">
        <label v-for="field in ['min', 'max']" :key="field">
          <span>{{ r(field) }}</span>
          <span class="b-rental-terms__input">
            <input
              type="number"
              inputmode="numeric"
              min="1"
              :max="longest"
              step="1"
              :value="terms[field] ?? ''"
              :placeholder="r('no_limit')"
              :disabled="disabled"
              @input="setWhole(field, $event)"
            >
            <small>{{ r(unit === 'hour' ? 'hours' : 'days') }}</small>
          </span>
        </label>
      </div>
    </section>

    <section class="b-rental-terms__group" :aria-labelledby="id + '-deposit'">
      <h4 :id="id + '-deposit'">{{ r('deposit') }}</h4>
      <p>{{ r('deposit_help') }}</p>
      <div class="b-rental-terms__fields">
        <label>
          <span>{{ r('deposit_amount') }}</span>
          <span class="b-rental-terms__input">
            <input
              type="number"
              inputmode="decimal"
              min="0"
              step="any"
              :value="terms.deposit ?? ''"
              placeholder="0"
              :disabled="disabled"
              @input="setDeposit($event)"
            >
            <small v-if="currency">{{ currency }}</small>
          </span>
        </label>
      </div>
    </section>

    <section class="b-rental-terms__group" :aria-labelledby="id + '-locations'">
      <div class="b-rental-terms__group-heading">
        <div>
          <h4 :id="id + '-locations'">{{ r('locations') }}</h4>
          <p>{{ r('locations_help') }}</p>
        </div>
        <v-btn
          v-if="!disabled"
          class="sd-modern-button sd-modern-button--compact"
          variant="outlined"
          prepend-icon="add"
          :disabled="locations.length >= maxLocations"
          @click="addLocation"
        >{{ r('add_location') }}</v-btn>
      </div>
      <ul v-if="locations.length" ref="list" class="b-rental-terms__locations">
        <li v-for="(location, index) in locations" :key="location.id">
          <label>
            <span>{{ r('location_name') }}</span>
            <input
              :value="location.title"
              type="text"
              maxlength="120"
              :disabled="disabled"
              required
              @input="setLocation(index, 'title', $event)"
            >
          </label>
          <label>
            <span>{{ r('location_address') }}</span>
            <input :value="location.address ?? ''" type="text" maxlength="300" :disabled="disabled" @input="setLocation(index, 'address', $event)">
          </label>
          <v-btn
            v-if="!disabled"
            class="sd-modern-button sd-modern-button--compact"
            variant="text"
            icon
            :aria-label="r('remove_location')"
            :title="r('remove_location')"
            @click="removeLocation(index)"
          >
            <v-icon size="18" aria-hidden="true">delete_outline</v-icon>
          </v-btn>
        </li>
      </ul>
      <p v-else class="b-rental-terms__empty">{{ r('no_locations') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId } from "vue";
import { useI18n } from "vue-i18n";
import { RENTAL_MAX_DAYS, RENTAL_MAX_HOURS, RENTAL_MAX_LOCATIONS, type RentalLocation, type RentalTerms } from "./rental-terms";

const props = defineProps<{ modelValue?: RentalTerms | null; currency?: string | null; disabled?: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: RentalTerms] }>();
const { locale, t } = useI18n({ useScope: "global" });
const r = (key: string) => t("service_design.refined.rental." + key);
const id = "rental-terms-" + useId();
const units = ["day", "hour"] as const;
const maxLocations = RENTAL_MAX_LOCATIONS;
const list = ref<HTMLElement>();

const terms = computed<RentalTerms>(() => props.modelValue ?? {});
const unit = computed(() => (terms.value.unit === "hour" ? "hour" : "day"));
const longest = computed(() => (unit.value === "hour" ? RENTAL_MAX_HOURS : RENTAL_MAX_DAYS));
const hours = computed<[number, number]>(() => terms.value.hours ?? [0, 24]);
const locations = computed<RentalLocation[]>(() => terms.value.locations ?? []);
const openChoices = Array.from({ length: 24 }, (_, hour) => hour);
const closeChoices = Array.from({ length: 24 }, (_, hour) => hour + 1);
const clockNumber = computed(() => new Intl.NumberFormat(locale.value, { minimumIntegerDigits: 2 }));
const clock = (hour: number) => `${clockNumber.value.format(hour)}:${clockNumber.value.format(0)}`;

function update(patch: Partial<RentalTerms>) {
  if (props.disabled) return;
  const next: RentalTerms = { ...terms.value, ...patch };
  for (const key of Object.keys(next) as (keyof RentalTerms)[]) if (next[key] === undefined) delete next[key];
  emit("update:modelValue", next);
}
function inputValue(event: Event) {
  return (event.target as HTMLInputElement | HTMLSelectElement).value;
}
function setHour(index: 0 | 1, event: Event) {
  const next = [...hours.value] as [number, number];
  next[index] = Number(inputValue(event));
  // An all-day window is the default, so it is not stored.
  update({ hours: next[0] === 0 && next[1] === 24 ? undefined : next });
}
function setWhole(field: "min" | "max", event: Event) {
  const value = inputValue(event).trim();
  update({ [field]: value === "" ? undefined : Number(value) });
}
function setDeposit(event: Event) {
  const value = inputValue(event).trim();
  update({ deposit: value === "" ? undefined : Number(value) });
}
function setLocation(index: number, field: "title" | "address", event: Event) {
  const next = locations.value.map((row) => ({ ...row }));
  next[index][field] = inputValue(event);
  update({ locations: next });
}
function addLocation() {
  if (locations.value.length >= maxLocations) return;
  update({ locations: [...locations.value, { id: "loc-" + crypto.randomUUID().slice(0, 8), title: "" }] });
  nextTick(() => list.value?.querySelector<HTMLInputElement>("li:last-child input")?.focus());
}
function removeLocation(index: number) {
  const next = locations.value.filter((_, position) => position !== index);
  update({ locations: next.length ? next : undefined });
}
</script>

<style lang="scss" scoped>
.b-rental-terms {
  display: grid;
  gap: 18px;

  h4 { margin: 0; font-size: 14px; font-weight: 500; line-height: 21px; }
  p { margin: 2px 0 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 19px; }

  &__units { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 8px; }
  &__choice {
    display: flex; align-items: flex-start; gap: 10px; min-block-size: 44px; padding: 13px;
    border: 1px solid var(--sd-modern-border); border-radius: 12px; cursor: pointer;
    > input { flex-shrink: 0; margin-block-start: 4px; accent-color: rgb(var(--v-theme-primary)); }
    > .v-icon { flex-shrink: 0; margin-block-start: 1px; color: var(--sd-modern-muted); }
    strong { display: block; font-weight: 500; }
    small { display: block; margin-block-start: 3px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
    &:has(input:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
    &:has(input:disabled) { cursor: default; }
    &--selected {
      border-color: rgb(var(--v-theme-primary));
      background: color-mix(in srgb, rgb(var(--v-theme-primary)) 6%, rgb(var(--v-theme-surface)));
      > .v-icon { color: rgb(var(--v-theme-primary)); }
    }
  }

  &__group { display: grid; gap: 10px; min-inline-size: 0; }
  &__group-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; > div { min-inline-size: 0; } }
  &__fields { display: grid; grid-template-columns: repeat(2, minmax(0, 13rem)); gap: 18px; }

  // Field rules stay off the unit cards, whose radio keeps its native size.
  &__fields > label, &__locations label { display: grid; gap: 5px; font-size: 12px; min-inline-size: 0; }
  :is(input:not([type="radio"]), select) {
    inline-size: 100%; min-inline-size: 0; min-block-size: 40px; border: 0; border-block-end: 1px solid var(--sd-modern-border);
    font: inherit; font-size: 14px; color: inherit; background: rgb(var(--v-theme-surface)); padding-block: 7px;
    &:focus-visible { outline: none; border-block-end-color: rgb(var(--v-theme-primary)); }
    &:disabled { opacity: 0.7; }
  }
  // The app's reset hides the native arrow, so a chevron marks the select.
  &__select {
    position: relative; display: block;
    > select { padding-inline-end: 26px; cursor: pointer; }
    > .v-icon { position: absolute; inset-inline-end: 2px; inset-block-start: 50%; transform: translateY(-50%); pointer-events: none; color: var(--sd-modern-muted); }
  }
  &__input {
    display: flex; align-items: center; gap: 8px;
    > small { flex-shrink: 0; color: var(--sd-modern-muted); font-size: 12px; }
  }

  &__locations {
    display: grid; gap: 10px; margin: 0; padding: 0; list-style: none;
    > li {
      display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto; align-items: end; gap: 12px;
      padding: 12px; border: 1px solid var(--sd-modern-border); border-radius: 12px;
    }
  }
  &__empty { padding: 12px; border: 1px dashed var(--sd-modern-border); border-radius: 12px; }

  @media (max-width: 600px) {
    &__fields { grid-template-columns: minmax(0, 1fr); }
    &__locations > li { grid-template-columns: minmax(0, 1fr) auto; > label:nth-child(2) { grid-row: 2; } }
    :is(input:not([type="radio"]), select) { font-size: 16px; min-block-size: 44px; }
  }
}
</style>
