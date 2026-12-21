<template>
  <div class="b-rental-terms">
    <div class="b-svc-choices" role="radiogroup" :aria-label="r('unit')">
      <label
        v-for="choice in units"
        :key="choice"
        class="b-svc-choice"
        :class="{ 'b-svc-choice--selected': unit === choice, 'b-svc-choice--disabled': disabled }"
      >
        <input
          type="radio"
          :name="id + '-unit'"
          :value="choice"
          :checked="unit === choice"
          :disabled="disabled"
          @change="update({ unit: choice })"
        >
        <span class="b-svc-choice__radio" aria-hidden="true"></span>
        <v-icon size="19" aria-hidden="true">{{ choice === 'day' ? 'calendar_today' : 'schedule' }}</v-icon>
        <span class="b-svc-choice__body">
          <span class="b-svc-choice__title">{{ r('unit_' + choice) }}</span>
          <span class="b-svc-choice__sub">{{ r('unit_' + choice + '_help') }}</span>
        </span>
      </label>
    </div>

    <template v-if="unit === 'hour'">
      <hr class="b-svc-rule">
      <section :aria-labelledby="id + '-hours'">
        <div class="b-svc-group"><div><h3 :id="id + '-hours'">{{ r('opening_hours') }}</h3><p>{{ r('opening_hours_help') }}</p></div></div>
        <div class="b-svc-fields">
          <label v-for="(edge, index) in ['opens', 'closes']" :key="edge" class="b-svc-field">
            <span>{{ r(edge) }}</span>
            <span class="b-svc-field__control">
              <v-icon :icon="index ? 'dark_mode' : 'light_mode'" size="17" aria-hidden="true" />
              <select :value="hours[index]" :disabled="disabled" @change="setHour(index, $event)">
                <option v-for="hour in index ? closeChoices : openChoices" :key="hour" :value="hour">{{ clock(hour) }}</option>
              </select>
              <v-icon icon="expand_more" size="17" aria-hidden="true" />
            </span>
          </label>
        </div>
        <div class="b-rental-terms__day" aria-hidden="true">
          <div class="b-rental-terms__day-track"><span :style="{ insetInlineStart: (hours[0] / 24) * 100 + '%', insetInlineEnd: (1 - hours[1] / 24) * 100 + '%' }"></span></div>
          <div class="b-rental-terms__day-ticks"><span v-for="hour in [0, 6, 12, 18, 24]" :key="hour">{{ clock(hour) }}</span></div>
        </div>
      </section>
    </template>

    <hr class="b-svc-rule">
    <section :aria-labelledby="id + '-length'">
      <div class="b-svc-group"><div><h3 :id="id + '-length'">{{ r('length') }}</h3><p>{{ r(unit === 'hour' ? 'length_help_hour' : 'length_help') }}</p></div></div>
      <div class="b-svc-fields">
        <label v-for="field in ['min', 'max']" :key="field" class="b-svc-field">
          <span>{{ r(field) }}</span>
          <span class="b-svc-field__control">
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
            <span class="b-svc-field__affix b-svc-field__affix--end">{{ r(unit === 'hour' ? 'hours' : 'days') }}</span>
          </span>
          <span v-if="field === 'max'" class="b-svc-field__hint">{{ r(unit === 'hour' ? 'max_hint_hour' : 'max_hint_day') }}</span>
        </label>
      </div>
      <div class="b-rental-terms__length" aria-hidden="true">
        <span><b>{{ number(terms.min ?? 1) }}</b>{{ ' ' + t('service_design.refined.rental.length_' + unit, {}, terms.min ?? 1) }}</span>
        <span class="b-rental-terms__length-track"><span :style="lengthBar"></span></span>
        <span><b>{{ terms.max ? number(terms.max) : r('no_limit') }}</b>{{ terms.max ? ' ' + t('service_design.refined.rental.length_' + unit, {}, terms.max) : '' }}</span>
      </div>
    </section>

    <hr class="b-svc-rule">
    <section :aria-labelledby="id + '-deposit'">
      <div class="b-svc-group"><div><h3 :id="id + '-deposit'">{{ r('deposit') }}</h3><p>{{ r('deposit_help') }}</p></div></div>
      <div class="b-svc-fields b-svc-fields--one">
        <label class="b-svc-field">
          <span>{{ r('deposit_amount') }}</span>
          <span class="b-svc-field__control">
            <span v-if="symbol" class="b-svc-field__affix" aria-hidden="true">{{ symbol }}</span>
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
            <span v-if="currency" class="b-svc-field__affix b-svc-field__affix--end">{{ currency }}</span>
          </span>
        </label>
      </div>
    </section>

    <hr class="b-svc-rule">
    <section :aria-labelledby="id + '-locations'">
      <div class="b-svc-group">
        <div><h3 :id="id + '-locations'">{{ r('locations') }}</h3><p>{{ r('locations_help') }}</p></div>
        <div class="b-svc-group__action">
          <span class="b-svc-count">{{ r('of_locations', { count: number(locations.length), max: number(maxLocations) }) }}</span>
          <button v-if="!disabled" type="button" class="b-svc-button b-svc-button--small" :disabled="locations.length >= maxLocations" @click="addLocation">
            <v-icon icon="add" size="17" aria-hidden="true" />{{ r('add_location') }}
          </button>
        </div>
      </div>
      <ul v-if="locations.length" ref="list" class="b-rental-terms__locations">
        <li v-for="(location, index) in locations" :key="location.id">
          <v-icon class="b-rental-terms__pin" icon="place" size="19" aria-hidden="true" />
          <label class="b-svc-field">
            <span>{{ r('location_name') }}</span>
            <span class="b-svc-field__control">
              <input :value="location.title" type="text" maxlength="120" :disabled="disabled" required @input="setLocation(index, 'title', $event)">
            </span>
          </label>
          <label class="b-svc-field">
            <span>{{ r('location_address') }}</span>
            <span class="b-svc-field__control">
              <input :value="location.address ?? ''" type="text" maxlength="300" :disabled="disabled" @input="setLocation(index, 'address', $event)">
            </span>
          </label>
          <button
            v-if="!disabled"
            type="button"
            class="sd-modern-icon-button b-rental-terms__remove"
            :aria-label="r('remove_location')"
            :title="r('remove_location')"
            @click="removeLocation(index)"
          ><v-icon icon="delete_outline" size="17" aria-hidden="true" /></button>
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
const r = (key: string, values: Record<string, unknown> = {}) => t("service_design.refined.rental." + key, values);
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
const number = (value: number) => new Intl.NumberFormat(locale.value).format(value);
const symbol = computed(() => {
  if (!props.currency) return "";
  try {
    return new Intl.NumberFormat(locale.value, { style: "currency", currency: props.currency }).formatToParts(0).find((part) => part.type === "currency")?.value ?? "";
  } catch {
    return "";
  }
});
// The bar marks the allowed length on a scale up to twice the longest limit (or a default span when open-ended).
const lengthBar = computed(() => {
  const min = terms.value.min ?? 1;
  const max = terms.value.max ?? null;
  const scale = Math.max(max ?? min * 4, 2) * 1.6;
  return { insetInlineStart: Math.min(90, (min / scale) * 100) + "%", insetInlineEnd: max ? Math.max(0, 100 - (max / scale) * 100) + "%" : "0%" };
});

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
  &__day { max-inline-size: 448px; margin-block-start: 12px; }
  &__day-track {
    position: relative;
    block-size: 10px;
    border-radius: 5px;
    background: rgba(var(--v-theme-on-surface), 0.08);
    > span { position: absolute; inset-block: 0; border-radius: 5px; background: rgb(var(--v-theme-primary)); }
  }
  &__day-ticks { display: flex; justify-content: space-between; margin-block-start: 4px; font-size: 11px; color: var(--sd-modern-muted); font-variant-numeric: tabular-nums; }
  &__length {
    display: flex;
    align-items: center;
    gap: 10px;
    max-inline-size: 448px;
    margin-block-start: 12px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
    > span:not(.b-rental-terms__length-track) { white-space: nowrap; }
    b { font-size: 14px; font-weight: 600; color: rgb(var(--v-theme-on-surface)); font-variant-numeric: tabular-nums; }
  }
  &__length-track {
    position: relative;
    flex: 1;
    block-size: 8px;
    border-radius: 4px;
    background: rgba(var(--v-theme-on-surface), 0.08);
    > span { position: absolute; inset-block: 0; border-radius: 4px; background: rgb(var(--v-theme-primary)); }
  }
  &__locations {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.4fr) auto;
      align-items: end;
      gap: 12px;
      padding: 10px 12px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 12px;
    }
  }
  &__pin { align-self: center; color: var(--sd-modern-muted); }
  &__remove { align-self: center; }
  &__empty {
    padding: 12px 14px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 12px;
    font-size: 13px;
    line-height: 20px;
    color: var(--sd-modern-muted);
  }
}
@container service-inventory (max-width: 600px) {
  .b-rental-terms__locations > li {
    grid-template-columns: minmax(0, 1fr) auto;
    > .b-rental-terms__pin { display: none; }
    > label:nth-of-type(2) { grid-row: 2; }
    > .b-rental-terms__remove { --sd-modern-icon-button-size: 44px; grid-column: 2; grid-row: 1; }
  }
}
</style>
