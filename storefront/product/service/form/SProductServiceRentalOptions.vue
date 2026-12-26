<template>
  <div
    v-if="hourly || locations.length || hints.length || message"
    class="s-product-service-rental"
    :class="{ 's-product-service-rental--modern': modern }"
  >
    <div v-if="hourly" class="s-product-service-rental__times">
      <v-select
        :model-value="times[0] ?? null"
        :items="pickupItems"
        :item-props="itemProps"
        :label="$t('global.service.availability.pickup')"
        :disabled="disabled || !dates.length"
        :variant="modern ? 'outlined' : 'underlined'"
        density="comfortable"
        rounded="lg"
        hide-details="auto"
        @update:model-value="setTime(0, $event)"
      />
      <v-select
        :model-value="times[1] ?? null"
        :items="returnItems"
        :item-props="itemProps"
        :label="$t('global.service.availability.return')"
        :disabled="disabled || !dates.length || times[0] == null"
        :variant="modern ? 'outlined' : 'underlined'"
        density="comfortable"
        rounded="lg"
        hide-details="auto"
        @update:model-value="setTime(1, $event)"
      />
    </div>

    <v-select
      v-if="locations.length"
      :model-value="location"
      :items="locations"
      item-title="title"
      item-value="id"
      :label="r('location')"
      :disabled="disabled"
      :variant="modern ? 'outlined' : 'underlined'"
      density="comfortable"
      rounded="lg"
      hide-details="auto"
      prepend-inner-icon="place"
      @update:model-value="$emit('update:location', $event)"
    >
      <template #item="{ props: rowProps, internalItem: item }">
        <v-list-item v-bind="rowProps" :subtitle="item.raw.address || undefined" />
      </template>
    </v-select>

    <ul v-if="hints.length" class="s-product-service-rental__terms">
      <li
        v-for="hint in hints"
        :key="hint.key"
        :class="{ 's-product-service-rental__terms--alert': hint.alert }"
        :role="hint.alert ? 'alert' : undefined"
      >
        <v-icon size="16" aria-hidden="true">{{ hint.icon }}</v-icon>
        <span>{{ hint.text }}<template v-if="hint.price">: <u-price :amount="hint.price.amount" :currency="hint.price.currency" /></template><small v-if="hint.note">{{ hint.note }}</small></span>
      </li>
    </ul>
    <p v-if="message" class="s-product-service-rental__alert" role="alert">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { isHourlyRental, rentalClock, rentalHours, rentalLengthProblem, serviceAmount, type RentalOutputs } from "../service-rental";

const props = defineProps<{
  modern?: boolean;
  outputs: RentalOutputs;
  shop?: unknown;
  productCurrency?: string | null;
  /** The currency to show amounts in; null keeps the product currency. */
  currency?: string | null;
  /** The chosen range as [start, end]; an hourly rental may start and end on the same day. */
  dates: string[];
  times: (number | null)[];
  location?: string | null;
  /** Today and the current hour in the service timezone. */
  today?: string | null;
  nowHour?: number | null;
  /** Free units for a clock slot (slot h = hour h-1 to h); unknown slots stay selectable. */
  slotAvailable?: ((date: string, slot: number) => boolean) | null;
  disabled?: boolean;
  problem?: string;
}>();
const emit = defineEmits<{ "update:times": [value: (number | null)[]]; "update:location": [value: string | null] }>();
const { t, locale } = useI18n({ useScope: "global" });
const r = (key: string, values: Record<string, unknown> = {}) => t("global.service.rental." + key, values);

const terms = computed(() => props.outputs?.rental ?? {});
const hourly = computed(() => isHourlyRental(props.outputs));
const hours = computed(() => rentalHours(props.outputs));
const locations = computed(() => terms.value.locations ?? []);
const sameDay = computed(() => props.dates.length > 0 && props.dates[0] === (props.dates[1] ?? props.dates[0]));
const clock = (hour: number) => rentalClock(hour, locale.value);
const itemProps = (item: { disabled?: boolean }) => ({ disabled: !!item.disabled });

const pickupItems = computed(() => {
  const [open, close] = hours.value;
  const start = props.dates[0];
  return Array.from({ length: close - open }, (_, index) => {
    const hour = open + index;
    const passed = !!start && start === props.today && props.nowHour != null && hour <= props.nowHour;
    const full = !!start && !!props.slotAvailable && !props.slotAvailable(start, hour + 1);
    return { title: clock(hour), value: hour, disabled: passed || full };
  });
});
// A return is offered only if the length fits the merchant's limits and, on the same day,
// every hour from pickup to return has a free unit. The server checks the full range again.
function returnFits(from: number, to: number) {
  const range = [props.dates[0], props.dates[1] ?? props.dates[0]];
  if (rentalLengthProblem(props.outputs, { dates: range, times: [from, to] })) return false;
  if (!sameDay.value || !props.slotAvailable) return true;
  for (let slot = from + 1; slot <= to; slot++) if (!props.slotAvailable(props.dates[0], slot)) return false;
  return true;
}
const returnItems = computed(() => {
  const [open, close] = hours.value;
  const from = props.times[0];
  return Array.from({ length: close - open }, (_, index) => open + 1 + index)
    .filter((hour) => !sameDay.value || from == null || hour > from)
    .map((hour) => ({ title: clock(hour), value: hour, disabled: from != null && !returnFits(from, hour) }));
});

function setTime(index: 0 | 1, value: number | null) {
  const next = [props.times[0] ?? null, props.times[1] ?? null];
  next[index] = value;
  if (index === 0 && value != null && next[1] != null && ((sameDay.value && next[1] <= value) || !returnFits(value, next[1]))) next[1] = null;
  emit("update:times", next);
}

function lengthLabel(count: number) {
  return t(hourly.value ? "global.service.rental.hours" : "global.service.cart.days", count);
}
const hints = computed(() => {
  const rows: { key: string; icon: string; text: string; price?: { amount: number; currency: string }; note?: string; alert?: boolean }[] = [];
  const [open, close] = hours.value;
  if (hourly.value) rows.push({ key: "open", icon: "schedule", text: r("open_hours", { from: clock(open), to: clock(close) }) });
  if ((terms.value.min ?? 1) > 1) rows.push({ key: "min", icon: "south", text: r("length_min", { length: lengthLabel(terms.value.min!) }), alert: props.problem === "short" });
  if (terms.value.max) rows.push({ key: "max", icon: "north", text: r("length_max", { length: lengthLabel(terms.value.max) }), alert: props.problem === "long" });
  const deposit = Number(terms.value.deposit);
  if (deposit > 0 && props.productCurrency) {
    rows.push({
      key: "deposit", icon: "savings", note: r("deposit_note"), text: r("deposit"),
      price: serviceAmount(props.shop, deposit, props.productCurrency, props.currency),
    });
  }
  return rows;
});
const message = computed(() => {
  if (props.problem === "times") return r("times_required");
  if (props.problem === "location") return r("location_required");
  // A rental shorter than one unit has no matching limit hint.
  if (props.problem === "time" || (props.problem === "short" && !((terms.value.min ?? 1) > 1))) return r("time_invalid");
  return "";
});
</script>

<style lang="scss" scoped>
.s-product-service-rental {
  display: grid;
  gap: 10px;
  margin-block: 10px 4px;
  min-inline-size: 0;

  &__times { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  &__terms {
    display: grid; gap: 6px; margin: 0; padding: 0; list-style: none;
    color: rgba(var(--v-theme-on-surface), 0.72); font-size: 13px; line-height: 20px;
    > li { display: flex; align-items: flex-start; gap: 8px; min-inline-size: 0; overflow-wrap: anywhere; }
    > li > .v-icon { flex-shrink: 0; margin-block-start: 2px; }
    small { display: block; font-size: 12px; line-height: 18px; }
    &--alert { color: rgb(var(--v-theme-error)); font-weight: 500; }
  }
  &__alert { margin: 0; color: rgb(var(--v-theme-error)); font-size: 13px; line-height: 20px; }

  &--modern {
    gap: 14px;
    margin: 0;
    .s-product-service-rental__times { gap: 11px; }
    .s-product-service-rental__terms {
      padding: 11px 13px;
      border-radius: 13px;
      background: var(--soft);
      color: var(--ink);
      gap: 8px;
      line-height: 1.65;
      .v-icon { color: var(--brand); margin-block-start: 3px; }
      small { color: var(--sub); margin-block-start: 2px; }
      [role=alert] .v-icon { color: inherit; }
    }
  }
  @container (max-width: 350px) {
    &__times { grid-template-columns: minmax(0, 1fr); }
  }
}
</style>
