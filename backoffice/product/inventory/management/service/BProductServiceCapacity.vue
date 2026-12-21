<template>
  <section ref="panel" class="sd-modern-widget b-service-capacity" tabindex="-1">
    <header class="sd-modern-header b-service-capacity__heading">
      <div>
        <h2 class="sd-modern-title-text"><v-icon size="18" aria-hidden="true">event_available</v-icon>{{ t('title') }}</h2>
        <p class="sd-modern-subtitle">{{ t(byHour ? 'hour_help' : rental ? rentalHourly ? 'rental_hour_help' : 'rental_help' : 'night_help') }}</p>
      </div>
      <v-switch
        :model-value="enabled"
        :label="t('track')"
        :disabled="locked || !enabled && !canTrack"
        color="primary"
        density="compact"
        hide-details
        @update:model-value="setEnabled"
      />
    </header>

    <v-btn-toggle
      v-if="booking && appointment && enabled"
      v-model="capacityMode"
      class="sd-modern-segmented mb-4"
      mandatory
      variant="text"
      :disabled="locked"
      :aria-label="t('mode')"
    >
      <v-btn value="room">{{ t('room_types') }}</v-btn>
      <v-btn value="hour">{{ t('appointments') }}</v-btn>
    </v-btn-toggle>

    <div v-if="byHour && !timezone" class="sd-modern-notice" role="status">
      <v-icon class="sd-modern-notice__icon" aria-hidden="true">schedule</v-icon>
      <div class="sd-modern-notice__content">{{ t('timezone_help') }}</div>
      <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" color="primary" @click="emit('configure')">
        {{ t(readOnly ? 'view_settings' : 'set_timezone') }}
      </v-btn>
    </div>

    <template v-if="enabled">
      <section v-if="byRoom" class="b-service-capacity__group">
        <header class="sd-modern-header">
          <div>
            <h3>{{ t(rental ? 'rental_types' : 'room_types') }}</h3>
            <p class="sd-modern-subtitle">{{ t(rental ? 'rental_types_help' : 'room_types_help') }}</p>
          </div>
          <v-btn
            v-if="!readOnly"
            class="sd-modern-button sd-modern-button--compact"
            variant="outlined"
            prepend-icon="add"
            :disabled="locked || rooms.length >= maxRooms"
            @click="addRoom"
          >{{ t(rental ? 'add_rental' : 'add_room') }}</v-btn>
        </header>
        <template v-if="room">
          <label class="b-service-capacity__room-picker">
            <span>{{ t(rental ? 'rental_type' : 'room_type') }}</span>
            <select v-model="roomId" :disabled="disabled || busy">
              <option v-for="(row, index) in rooms" :key="row.id" :value="row.id">{{ row.title.trim() || t('untitled', { number: formatNumber(index + 1) }) }}</option>
            </select>
          </label>
          <div class="b-service-capacity__fields">
            <label>
              <span>{{ t('name') }}</span>
              <input ref="roomTitle" v-model="room.title" :maxlength="120" type="text" :disabled="locked" required>
            </label>
            <label>
              <span>{{ t(rental ? rentalHourly ? 'default_at_once' : 'default_day' : 'default_night') }}</span>
              <input v-model.number="room.capacity" type="number" min="0" :max="maxCapacity" step="1" inputmode="numeric" :disabled="locked" required>
            </label>
            <label>
              <span>{{ t(rental ? rentalHourly ? 'extra_hour' : 'extra_day' : 'extra_night') }}<template v-if="currency"> ({{ currency }})</template></span>
              <input v-model.number="room.price" type="number" min="0" step="any" inputmode="decimal" placeholder="0" :disabled="locked">
            </label>
            <v-btn
              v-if="!readOnly"
              class="sd-modern-button sd-modern-button--inline"
              variant="text"
              :disabled="locked"
              @click="removeRoom(room.id)"
            >{{ t('remove_type') }}</v-btn>
          </div>
        </template>
        <p v-else class="sd-modern-subtitle">{{ t(rental ? 'no_rentals' : 'no_rooms') }}</p>
      </section>

      <section v-if="byHour && timezone" class="b-service-capacity__group">
        <h3>{{ t('appointments') }}</h3>
        <div class="b-service-capacity__fields">
          <label>
            <span>{{ t('default_hour') }}</span>
            <input v-model.number="hourly" type="number" min="0" :max="maxCapacity" step="1" inputmode="numeric" :disabled="locked" required>
          </label>
        </div>
      </section>

      <section v-if="byRoom && room || byHour && timezone" class="b-service-capacity__group">
        <header class="sd-modern-header">
          <div>
            <h3>{{ t('exceptions') }}</h3>
            <p class="sd-modern-subtitle">{{ t('zero_closes') }}</p>
          </div>
        </header>
        <form v-if="!readOnly" class="b-service-capacity__fields" @submit.prevent="addOverride">
          <label>
            <span>{{ t(byHour ? 'date' : rental ? 'first_day' : 'first_night') }}</span>
            <input v-model="start" type="date" :min="minimumDate" :disabled="locked" required>
          </label>
          <label v-if="byHour">
            <span>{{ t('hour') }}</span>
            <select v-model.number="hour" :disabled="locked">
              <option v-for="choice in hours" :key="choice" :value="choice">{{ formatHour(choice) }}</option>
            </select>
          </label>
          <label v-else>
            <span>{{ t(rental ? 'last_day' : 'last_night') }}</span>
            <input v-model="end" type="date" :min="start || minimumDate" :disabled="locked" required>
          </label>
          <label>
            <span>{{ t('capacity') }}</span>
            <input v-model.number="overrideCount" type="number" min="0" :max="maxCapacity" step="1" inputmode="numeric" :disabled="locked" required>
          </label>
          <v-btn class="sd-modern-button" variant="outlined" type="submit" prepend-icon="add" :disabled="locked || !validOverride">
            {{ t('apply_exception') }}
          </v-btn>
        </form>
        <p v-if="overrideError" class="sd-modern-subtitle mt-2" role="alert">{{ t(overrideError, { max: formatNumber(maxOverrides) }) }}</p>
        <div v-if="exceptionRows.length" class="b-service-capacity__table">
          <table class="sd-modern-table">
            <thead><tr><th>{{ t(byHour ? 'date_hour' : 'dates') }}</th><th>{{ t('capacity') }}</th><th v-if="!readOnly">{{ t('actions') }}</th></tr></thead>
            <tbody>
              <tr v-for="row in exceptionRows" :key="row.keys[0]">
                <td><bdi>{{ labelFor(row.keys[0], row.keys.at(-1), byHour) }}</bdi></td>
                <td>{{ row.count === 0 ? t('closed') : formatNumber(row.count) }}</td>
                <td v-if="!readOnly">
                  <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" :disabled="locked" @click="removeOverride(row.keys)">
                    {{ t('remove') }}
                  </v-btn>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="sd-modern-subtitle">{{ t('no_exceptions') }}</p>
      </section>
    </template>

    <details v-if="canLookup" class="b-service-capacity__group">
      <summary>{{ t('check_remaining') }}</summary>
      <p class="sd-modern-subtitle">{{ t('saved_capacity_help') }}</p>
      <form class="b-service-capacity__fields" @submit.prevent="lookup">
        <label v-if="savedRooms.length">
          <span>{{ t(rental ? 'rental_type' : 'room_type') }}</span>
          <select v-model="checkRoom" :disabled="checkBusy || disabled">
            <option v-if="savedHourly" value="">{{ t('appointments') }}</option>
            <option v-for="row in savedRooms" :key="row.id" :value="row.id">{{ row.title }}</option>
          </select>
        </label>
        <label>
          <span>{{ t(checkRoom ? rental ? 'first_day' : 'first_night' : 'date') }}</span>
          <input v-model="checkStart" type="date" :min="minimumDate" :disabled="checkBusy || disabled" required>
        </label>
        <label v-if="checkRoom && !rentalHourly">
          <span>{{ t(rental ? 'last_day' : 'last_night') }}</span>
          <input v-model="checkEnd" type="date" :min="checkStart || minimumDate" :disabled="checkBusy || disabled" required>
        </label>
        <v-btn class="sd-modern-button" variant="outlined" type="submit" prepend-icon="search" :loading="checkBusy" :disabled="checkBusy || disabled || !validCheck">
          {{ t('check') }}
        </v-btn>
      </form>
      <p v-if="checkError" class="sd-modern-subtitle mt-2" role="alert">{{ t(checkError, { max: formatNumber(maxLookupDates) }) }}</p>
      <div v-if="remainingRows" class="b-service-capacity__table" role="status">
        <table v-if="remainingRows.length" class="sd-modern-table">
          <thead><tr><th>{{ t(checkRoom && !rentalHourly ? 'date' : 'date_hour') }}</th><th>{{ t('remaining') }}</th></tr></thead>
          <tbody><tr v-for="[key, count] in remainingRows" :key="key"><td><bdi>{{ labelFor(key, key, !checkRoom || rentalHourly) }}</bdi></td><td>{{ formatNumber(count) }}</td></tr></tbody>
        </table>
        <p v-else class="sd-modern-subtitle">{{ t('no_remaining_results') }}</p>
      </div>
    </details>

    <div v-if="!readOnly && (enabled || dirty)" class="sd-modern-actions b-service-capacity__actions">
      <span v-if="dirty && !valid" class="sd-modern-subtitle" role="status">{{ t(byRoom && !rooms.length ? 'needs_room' : 'invalid_fields') }}</span>
      <v-btn v-if="dirty" class="sd-modern-button" variant="text" :disabled="locked" @click="restore">{{ t('discard') }}</v-btn>
      <v-btn
        class="sd-modern-button sd-modern-button--primary"
        color="primary"
        prepend-icon="save"
        :variant="dirty && valid ? 'flat' : 'text'"
        :loading="busy && saving"
        :disabled="locked || !dirty || !valid"
        @click="save"
      >{{ t('save') }}</v-btn>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { addServiceDays, serviceDateKey, serviceDateRange } from "../../../../../ui/date/service-availability/service-calendar";

type OverrideMap = Record<string, number>;
type RoomType = { id: string; title: string; capacity: number | string; price?: number | string; overrides?: OverrideMap };
type Capacity = {
  approval: "manual" | "automatic";
  rooms?: RoomType[];
  hourly?: number | string;
  overrides?: OverrideMap;
};

const props = defineProps<{
  capacity?: Capacity | null;
  shopId: string | number;
  productId: string | number;
  booking?: boolean;
  appointment?: boolean;
  rental?: boolean;
  /** An hourly rental: capacity is per clock hour and the extra price is per hour. */
  rentalHourly?: boolean;
  currency?: string | null;
  timezone?: string | null;
  minimumDate: string;
  readOnly?: boolean;
  disabled?: boolean;
  busy?: boolean;
}>();
const emit = defineEmits<{ save: [value: Capacity | null]; dirty: [value: boolean]; configure: [] }>();
const { locale, t: translate } = useI18n({ useScope: "global" });
const panel = ref<HTMLElement>();
defineExpose({ focus: () => panel.value?.focus() });
const t = (key: string, values: Record<string, unknown> = {}) => translate("service_design.refined.capacity." + key, values);
const maxRooms = 24;
const maxCapacity = 10000;
const maxOverrides = 500;
const maxLookupDates = 62;
const hours = [24, ...Array.from({ length: 23 }, (_, index) => index + 1)];
const locked = computed(() => props.readOnly || props.disabled || props.busy);
const capacityMode = ref<"room" | "hour">("room");
const byRoom = computed(() => !!(props.booking && (!props.appointment || capacityMode.value === "room")));
const byHour = computed(() => !!(props.appointment && (!props.booking || capacityMode.value === "hour")));
const canTrack = computed(() => byRoom.value || byHour.value && !!props.timezone);
const savedRooms = computed(() => props.booking && Array.isArray(props.capacity?.rooms)
  ? props.capacity.rooms.filter(row => row && typeof row.id === "string" && typeof row.title === "string") : []);
const savedHourly = computed(() => props.appointment && props.timezone && Number.isInteger(props.capacity?.hourly));
const enabled = ref(false);
const rooms = ref<RoomType[]>([]);
const hourly = ref<number | string>("");
const overrides = ref<OverrideMap>({});
const roomId = ref("");
const roomTitle = ref<HTMLInputElement>();
const room = computed(() => rooms.value.find(value => value.id === roomId.value));
const saving = ref(false);
const start = ref("");
const end = ref("");
const hour = ref(9);
const overrideCount = ref<number | string>("");
const overrideError = ref("");
const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
const formatNumber = (value: number) => numberFormat.value.format(value);
const formatClockNumber = computed(() => new Intl.NumberFormat(locale.value, { minimumIntegerDigits: 2 }));
const formatHour = (value: number) => formatClockNumber.value.format(value % 24) + ":" + formatClockNumber.value.format(0);
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeZone: "UTC" }));
const countValid = (value: number | string) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= maxCapacity;
const dateValid = (value: string) => serviceDateKey(value) === value && value >= props.minimumDate;
const priceValid = (value: unknown) => value === "" || value == null || (typeof value === "number" && Number.isFinite(value) && value >= 0);
const overrideTotal = computed(() => byRoom.value
  ? rooms.value.reduce((sum, row) => sum + Object.keys(row.overrides ?? {}).length, 0)
  : Object.keys(overrides.value).length);

function sorted(values: OverrideMap = {}) {
  return Object.fromEntries(Object.entries(values).sort(([first], [second]) => first.localeCompare(second)));
}
function roomValues(values: RoomType[]) {
  // A zero or empty surcharge is not stored, the same as on the server.
  return values.map(row => ({ id: row.id, title: row.title.trim(), capacity: row.capacity,
    ...(typeof row.price === "number" && row.price > 0 ? { price: row.price } : {}), overrides: sorted(row.overrides) }));
}
const savedSettings = computed(() => props.capacity ? {
  ...(props.booking && Array.isArray(props.capacity.rooms) ? { rooms: roomValues(savedRooms.value) } : {}),
  ...(props.appointment && !Array.isArray(props.capacity.rooms) && Object.hasOwn(props.capacity, "hourly") ? { hourly: props.capacity.hourly, overrides: sorted(props.capacity.overrides) } : {}),
} : null);
const draftSettings = computed(() => !enabled.value ? null : byRoom.value
  ? { rooms: roomValues(rooms.value) }
  : { hourly: hourly.value, overrides: sorted(overrides.value) });
const savedKey = computed(() => JSON.stringify(savedSettings.value));
const dirty = computed(() => JSON.stringify(draftSettings.value) !== savedKey.value);
const valid = computed(() => !enabled.value || (
  canTrack.value &&
  (byRoom.value ? rooms.value.length > 0 && rooms.value.every(row => row.title.trim() && countValid(row.capacity) && priceValid(row.price)) : countValid(hourly.value)) &&
  overrideTotal.value <= maxOverrides
));
const overrideMap = computed(() => byHour.value ? overrides.value : room.value?.overrides ?? {});
const validOverride = computed(() => countValid(overrideCount.value) && dateValid(start.value) &&
  (byHour.value ? hours.includes(hour.value) : !!room.value && dateValid(end.value) && start.value <= end.value));

function restore() {
  enabled.value = !!savedSettings.value;
  capacityMode.value = props.booking && !Object.hasOwn(savedSettings.value ?? {}, "hourly") ? "room" : "hour";
  rooms.value = savedRooms.value.map(row => ({ ...row, overrides: sorted(row.overrides) }));
  hourly.value = savedSettings.value?.hourly ?? "";
  overrides.value = sorted(savedSettings.value?.overrides);
  if (!rooms.value.some(row => row.id === roomId.value)) roomId.value = rooms.value[0]?.id ?? "";
  overrideError.value = "";
}
watch(savedKey, (next, previous) => {
  const draft = JSON.stringify(draftSettings.value);
  if (previous === undefined || draft === previous || draft === next) restore();
}, { immediate: true });
watch(dirty, value => emit("dirty", value));
watch(() => props.readOnly, value => { if (value) restore(); });
watch(() => props.busy, value => { if (!value) saving.value = false; });
watch([start, end, hour, overrideCount, byHour, roomId], () => { overrideError.value = ""; });

function setEnabled(value: boolean) {
  if (!locked.value && (!value || canTrack.value)) enabled.value = value;
}
function addRoom() {
  if (locked.value || !enabled.value || !byRoom.value || rooms.value.length >= maxRooms) return;
  const id = "room-" + crypto.randomUUID();
  rooms.value.push({ id, title: "", capacity: "", overrides: {} });
  roomId.value = id;
  nextTick(() => roomTitle.value?.focus());
}
function removeRoom(id: string) {
  if (locked.value || !enabled.value) return;
  rooms.value = rooms.value.filter(row => row.id !== id);
  roomId.value = rooms.value[0]?.id ?? "";
}
function setOverrides(values: OverrideMap) {
  if (byHour.value) overrides.value = values;
  else if (room.value) room.value.overrides = values;
}
function rangeSize(first: string, last: string) {
  return 1 + (Date.parse(last) - Date.parse(first)) / 86400000;
}
function addOverride() {
  if (locked.value || !enabled.value || !validOverride.value) return;
  if (!byHour.value && rangeSize(start.value, end.value) > maxOverrides) {
    overrideError.value = "exception_limit";
    return;
  }
  const keys = byHour.value
    ? [start.value + ":" + String(hour.value).padStart(2, "0")]
    : serviceDateRange(start.value, end.value);
  const values = { ...overrideMap.value };
  for (const key of keys) values[key] = Number(overrideCount.value);
  if (overrideTotal.value - Object.keys(overrideMap.value).length + Object.keys(values).length > maxOverrides) {
    overrideError.value = "exception_limit";
    return;
  }
  setOverrides(values);
}
function removeOverride(keys: string[]) {
  if (locked.value || !enabled.value) return;
  const values = { ...overrideMap.value };
  for (const key of keys) delete values[key];
  setOverrides(values);
}
const exceptionRows = computed(() => {
  const rows: { keys: string[]; count: number }[] = [];
  for (const [key, count] of Object.entries(sorted(overrideMap.value))) {
    const previous = rows.at(-1);
    if (!byHour.value && previous?.count === count && addServiceDays(previous.keys.at(-1)!, 1) === key) previous.keys.push(key);
    else rows.push({ keys: [key], count });
  }
  return rows;
});
function labelFor(first: string, last = first, slot = false) {
  const date = new Date(first.slice(0, 10) + "T12:00:00Z");
  // Rental slot h covers the clock hour h-1 to h; an appointment slot is named by its start hour.
  if (slot && props.rentalHourly) return dateFormat.value.format(date) + " · " + formatHour(Number(first.slice(11)) - 1) + "–" + formatHour(Number(first.slice(11)));
  if (slot) return dateFormat.value.format(date) + " · " + formatHour(Number(first.slice(11)));
  if (first === last) return dateFormat.value.format(date);
  return dateFormat.value.formatRange(date, new Date(last + "T12:00:00Z"));
}
function save() {
  if (locked.value || !dirty.value || !valid.value) return;
  saving.value = true;
  emit("save", draftSettings.value ? { ...draftSettings.value, approval: props.capacity?.approval === "automatic" ? "automatic" : "manual" } : null);
}

const checkRoom = ref("");
const checkStart = ref("");
const checkEnd = ref("");
const checkBusy = ref(false);
const checkError = ref("");
const remainingRows = ref<[string, number][] | null>(null);
let lookupRequest = 0;
const canLookup = computed(() => (savedRooms.value.length || savedHourly.value) && typeof window !== "undefined" && typeof window.API?.GET_PRODUCT_SERVICE_CAPACITY === "function");
const validCheck = computed(() => dateValid(checkStart.value) &&
  (checkRoom.value ? savedRooms.value.some(row => row.id === checkRoom.value) && (props.rentalHourly || dateValid(checkEnd.value) && checkStart.value <= checkEnd.value) : savedHourly.value));
function clearLookup() {
  lookupRequest++;
  checkBusy.value = false;
  checkError.value = "";
  remainingRows.value = null;
}
watch([checkRoom, checkStart, checkEnd, savedKey, () => props.disabled, () => props.shopId, () => props.productId, () => props.minimumDate], clearLookup, { flush: "sync" });
watch(savedKey, () => {
  if (!savedRooms.value.some(row => row.id === checkRoom.value)) checkRoom.value = savedRooms.value[0]?.id ?? "";
}, { immediate: true });
onBeforeUnmount(clearLookup);
async function lookup() {
  if (!canLookup.value || !validCheck.value || checkBusy.value || props.disabled) return;
  clearLookup();
  if (checkRoom.value && !props.rentalHourly && rangeSize(checkStart.value, checkEnd.value) > maxLookupDates) {
    checkError.value = "lookup_limit";
    return;
  }
  const request = ++lookupRequest;
  checkBusy.value = true;
  // An hourly rental lists the 24 hours of one day.
  const query = { start: checkStart.value, end: checkRoom.value && !props.rentalHourly ? checkEnd.value : checkStart.value,
    ...(checkRoom.value ? { room_type: checkRoom.value } : {}) };
  try {
    const url = window.API.GET_PRODUCT_SERVICE_CAPACITY(props.shopId, props.productId);
    const { data } = await axios.get(url, { params: query });
    if (request !== lookupRequest) return;
    if (data.error || !data.remaining || typeof data.remaining !== "object") throw new Error();
    remainingRows.value = Object.entries(data.remaining as OverrideMap).sort(([first], [second]) =>
      checkRoom.value ? first.localeCompare(second) : Number(first.slice(11)) % 24 - Number(second.slice(11)) % 24);
  } catch {
    if (request === lookupRequest) checkError.value = "lookup_failed";
  } finally {
    if (request === lookupRequest) checkBusy.value = false;
  }
}
</script>

<style lang="scss" scoped>
.b-service-capacity {
  padding: 22px;
  border-radius: 14px;
  container: service-capacity / inline-size;
  &__heading { align-items: flex-start; }
  &__heading h2 { display: flex; align-items: center; gap: 9px; font-size: 16px; font-weight: 500; }
  &__heading h2 > .v-icon { color: var(--sd-modern-muted); }
  h3, summary { font-size: 14px; font-weight: 550; }
  summary { cursor: pointer; min-block-size: 44px; align-content: center; }
  &__group + &__group, &__actions { border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 14px; margin-block-start: 16px; }
  &__group .sd-modern-header { margin-block-end: 10px; }
  &__group .sd-modern-subtitle { margin-block-start: 3px; }
  &__fields { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; margin-block: 10px; }
  &__fields > label, &__room-picker { display: grid; gap: 4px; min-inline-size: 0; max-inline-size: 100%; font-size: 13px; }
  &__room-picker { inline-size: min(230px, 100%); }
  :is(input, select) { inline-size: 100%; min-inline-size: 0; min-block-size: 44px; padding-inline: 9px; border: 1px solid var(--sd-modern-border); border-radius: 8px; background: rgb(var(--v-theme-surface)); color: inherit; }
  :is(input, select):focus-visible, summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  input[type="number"] { max-inline-size: 150px; }
  &__table { margin-block-start: 10px; overflow-x: auto; }
  &__table table { width: 100%; text-align: start; border-collapse: collapse; }
  &__table :is(th, td) { text-align: start; padding: 6px 12px; }
  &__actions { justify-content: flex-end; }
  &__actions > span { flex: 1 1 220px; }
  @container service-availability (max-width: 440px) { padding: 16px; }
  @container service-capacity (max-width: 440px) {
    &__fields > label { flex: 1 1 140px; }
    &__table :is(th, td) { padding-inline: 7px; }
  }
}
</style>
