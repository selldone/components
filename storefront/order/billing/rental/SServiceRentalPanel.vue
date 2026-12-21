<template>
  <section class="s-service-rental text-start" :aria-labelledby="id + '-title'">
    <header class="s-service-rental__header">
      <h3 :id="id + '-title'"><v-icon size="18" aria-hidden="true">key</v-icon>{{ $t('global.service.availability.rental_title') }}</h3>
      <span class="s-service-rental__state" :class="'s-service-rental__state--' + state">
        <v-icon size="14" aria-hidden="true">{{ stateIcon }}</v-icon>{{ g(state) }}
      </span>
    </header>

    <dl class="s-service-rental__facts">
      <div>
        <dt>{{ $t('global.service.cart.pickup') }}</dt>
        <dd>
          <bdi>{{ formatTime(startAt) }}</bdi>
          <small v-if="rental.picked_up_at">{{ g('picked_up') }} · <bdi>{{ formatTime(parseServerTime(rental.picked_up_at)) }}</bdi></small>
        </dd>
      </div>
      <div>
        <dt>{{ $t('global.service.cart.return') }}</dt>
        <dd>
          <bdi>{{ formatTime(endAt) }}</bdi>
          <small v-if="rental.returned_at">{{ g('returned') }} · <bdi>{{ formatTime(parseServerTime(rental.returned_at)) }}</bdi></small>
          <small v-if="extensions.length">{{ g('extended') }}</small>
        </dd>
      </div>
      <div v-if="location">
        <dt>{{ g('location') }}</dt>
        <dd>{{ location.title }}<small v-if="location.address">{{ location.address }}</small></dd>
      </div>
      <div v-if="deposit">
        <dt>{{ g('deposit') }}</dt>
        <dd>
          <span><u-price :amount="deposit.amount" :currency="deposit.currency" /> · {{ g(depositState) }}</span>
          <small v-if="deposit.kept > 0">{{ g('deposit_kept', { amount: money(deposit.kept, deposit.currency) }) }}<template v-if="deposit.note"> — {{ deposit.note }}</template></small>
        </dd>
      </div>
    </dl>
    <p v-if="zone" class="s-service-rental__zone">{{ $t('global.service.availability.request_timezone', { timezone: zone }) }}</p>

    <template v-if="canEdit">
      <div class="s-service-rental__actions">
        <v-btn
          v-if="!rental.picked_up_at"
          class="sd-modern-button sd-modern-button--primary"
          color="primary" variant="flat" prepend-icon="login"
          :loading="busy === 'picked_up'" :disabled="!!busy"
          @click="send('picked_up', {})"
        >{{ m('mark_picked_up') }}</v-btn>
        <v-btn
          v-else-if="!rental.returned_at"
          class="sd-modern-button sd-modern-button--primary"
          color="primary" variant="flat" prepend-icon="logout"
          :loading="busy === 'returned'" :disabled="!!busy"
          @click="send('returned', {})"
        >{{ m('mark_returned') }}</v-btn>
        <v-btn
          v-if="!rental.returned_at"
          class="sd-modern-button" variant="outlined" prepend-icon="more_time"
          :disabled="!!busy" :aria-expanded="form === 'extend'"
          @click="openForm('extend')"
        >{{ m('extend') }}</v-btn>
        <v-btn
          v-if="depositAction"
          class="sd-modern-button" variant="outlined" prepend-icon="savings"
          :disabled="!!busy" :aria-expanded="form === 'deposit'"
          @click="openForm('deposit')"
        >{{ m(depositAction) }}</v-btn>
        <v-btn
          v-if="rental.picked_up_at"
          class="sd-modern-button sd-modern-button--inline" variant="text"
          :loading="busy === 'undo'" :disabled="!!busy"
          @click="undo"
        >{{ m(rental.returned_at ? 'undo_return' : 'undo_pickup') }}</v-btn>
      </div>

      <v-expand-transition>
        <form v-if="form === 'extend'" class="s-service-rental__form" @submit.prevent="extend">
          <h4>{{ m('extend_title') }}</h4>
          <p>{{ m('extend_help') }}</p>
          <div class="s-service-rental__fields">
            <label>
              <span>{{ m('new_return') }}</span>
              <input v-model="extendDate" type="date" :min="currentEnd?.end" required>
            </label>
            <label v-if="hourly">
              <span>{{ m('new_return_hour') }}</span>
              <select v-model.number="extendHour" required>
                <option v-for="hour in returnHours" :key="hour" :value="hour">{{ clock(hour) }}</option>
              </select>
            </label>
            <label>
              <span>{{ m('extension_price') }}<template v-if="basket.currency"> ({{ basket.currency }})</template></span>
              <input v-model.number="extendPrice" type="number" min="0" step="any" inputmode="decimal" placeholder="0">
            </label>
          </div>
          <p class="s-service-rental__hint">
            {{ m('extension_price_help') }}
            <template v-if="suggestedPrice > 0">
              {{ m('suggested', { amount: money(suggestedPrice, basket.currency) }) }}
              <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" color="primary" @click="extendPrice = suggestedPrice">{{ m('use_suggested') }}</v-btn>
            </template>
          </p>
          <div class="s-service-rental__form-actions">
            <v-btn class="sd-modern-button" variant="text" :disabled="!!busy" @click="form = null">{{ $t('global.actions.cancel') }}</v-btn>
            <v-btn class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" type="submit" :loading="busy === 'extend'" :disabled="!!busy || !extendValid">{{ m('confirm_extend') }}</v-btn>
          </div>
        </form>

        <form v-else-if="form === 'deposit'" class="s-service-rental__form" @submit.prevent="saveDeposit">
          <h4>{{ m(depositAction) }}</h4>
          <div class="s-service-rental__fields">
            <label v-if="depositAction !== 'deposit_return'">
              <span>{{ m('deposit_amount') }}<template v-if="basket.currency"> ({{ basket.currency }})</template></span>
              <input v-model.number="depositAmount" type="number" min="0" step="any" inputmode="decimal" :placeholder="m('deposit_default')">
            </label>
            <template v-else>
              <label>
                <span>{{ m('returned_amount') }}<template v-if="deposit?.currency"> ({{ deposit.currency }})</template></span>
                <input v-model.number="returnedAmount" type="number" min="0" :max="deposit?.amount" step="any" inputmode="decimal" required>
              </label>
              <label class="s-service-rental__wide">
                <span>{{ m('kept_note') }}</span>
                <input v-model="keptNote" type="text" maxlength="300">
                <small>{{ m('kept_note_help') }}</small>
              </label>
            </template>
          </div>
          <label v-if="depositAction === 'deposit_request'" class="s-service-rental__check">
            <input v-model="depositBill" type="checkbox">
            <span>{{ m('deposit_bill') }}</span>
          </label>
          <div class="s-service-rental__form-actions">
            <v-btn class="sd-modern-button" variant="text" :disabled="!!busy" @click="form = null">{{ $t('global.actions.cancel') }}</v-btn>
            <v-btn
              v-if="depositAction === 'deposit_request'"
              class="sd-modern-button" variant="outlined"
              :loading="busy === 'collected'" :disabled="!!busy"
              @click="saveDeposit('collected')"
            >{{ m('deposit_collect') }}</v-btn>
            <v-btn
              class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" type="submit"
              :loading="busy === 'deposit'" :disabled="!!busy || depositAction === 'deposit_return' && !returnValid"
            >{{ m(depositAction) }}</v-btn>
          </div>
        </form>
      </v-expand-transition>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useI18n } from "vue-i18n";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { isHourlyRental, localRentalEnd, parseServerTime, rentalClock, rentalHours, rentalUnits, unitsBetween, type LocalEnd } from "../../../product/service/service-rental";

type Deposit = { status: "requested" | "collected" | "returned"; amount: number; currency?: string; bill_id?: number; returned?: number; kept?: number; note?: string };
type Rental = { picked_up_at?: string; returned_at?: string; booked_end?: LocalEnd; extensions?: unknown[]; deposit?: Deposit };

const props = defineProps<{
  basket: Record<string, any>;
  item: Record<string, any>;
  product: Record<string, any>;
  serviceItem?: Record<string, any> | null;
  shopId?: number | string | null;
  /** Merchant dashboard: show the pickup, return, extension and deposit actions. */
  editable?: boolean;
}>();
const emit = defineEmits<{ updated: [value: { service_item: Record<string, any>; service_reservation: Record<string, any> | null; bill: Record<string, any> | null }] }>();
const { t, locale } = useI18n({ useScope: "global" });
const g = (key: string, values: Record<string, unknown> = {}) => t("global.service.rental." + key, values);
const m = (key: string, values: Record<string, unknown> = {}) => t("process_center.modern.rental." + key, values);
const id = "service-rental-" + useId();

const outputs = computed(() => props.product?.outputs ?? {});
const preferences = computed(() => props.item?.preferences ?? {});
const reservation = computed(() => props.item?.service_reservation ?? null);
const rental = computed<Rental>(() => props.serviceItem?.rental ?? {});
const hourly = computed(() => isHourlyRental(outputs.value));
const zone = computed<string | null>(() => reservation.value?.timezone || outputs.value.timezone || null);
const location = computed(() => (typeof preferences.value.location === "object" ? preferences.value.location : null));
const extensions = computed(() => rental.value.extensions ?? []);
const deposit = computed(() => rental.value.deposit ?? null);

const startAt = computed(() => parseServerTime(props.serviceItem?.start_at) ?? parseServerTime(reservation.value?.requested_start_at));
// The scheduled return; an early return frees capacity but keeps this date.
const endAt = computed(() => parseServerTime(props.serviceItem?.end_at) ?? parseServerTime(reservation.value?.requested_end_at));
const now = ref(Date.now());
const state = computed(() => {
  if (rental.value.returned_at) return "returned";
  if (rental.value.picked_up_at) return endAt.value && endAt.value.getTime() < now.value ? "overdue" : "picked_up";
  return "not_picked_up";
});
const stateIcon = computed(() => ({ returned: "task_alt", overdue: "schedule", picked_up: "key", not_picked_up: "hourglass_top" })[state.value]);

const billPaid = computed(() => !!deposit.value?.bill_id && (props.basket?.bills ?? []).some((bill: any) => bill.id === deposit.value?.bill_id && bill.status === "PAYED"));
const depositState = computed(() => {
  const status = deposit.value?.status;
  return status === "requested" && billPaid.value ? "deposit_collected" : "deposit_" + status;
});
const canEdit = computed(() => props.editable && !!props.serviceItem?.id && !props.basket?.reject && !["Open", "Canceled"].includes(props.basket?.status));
const depositAction = computed(() => {
  const status = deposit.value?.status;
  if (!status) return "deposit_request";
  if (status === "requested" && !billPaid.value) return "deposit_collect";
  return status === "returned" ? null : "deposit_return";
});

const dateTime = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short", timeZone: zone.value || undefined }));
const formatTime = (date: Date | null) => (date ? dateTime.value.format(date) : t("global.commons.not_selected"));
const clock = (hour: number) => rentalClock(hour, locale.value);
function money(amount: number, currency?: string) {
  try {
    return currency ? new Intl.NumberFormat(locale.value, { style: "currency", currency }).format(amount) : new Intl.NumberFormat(locale.value).format(amount);
  } catch {
    return `${amount} ${currency ?? ""}`.trim();
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🚚 Extend ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const form = ref<"extend" | "deposit" | null>(null);
const busy = ref<string | null>(null);
const currentEnd = computed(() => (endAt.value ? localRentalEnd(endAt.value, zone.value, hourly.value) : null));
const extendDate = ref("");
const extendHour = ref<number>(24);
const extendPrice = ref<number | "">("");
const returnHours = computed(() => {
  const [open, close] = rentalHours(outputs.value);
  return Array.from({ length: close - open }, (_, index) => open + 1 + index);
});
const extendEnd = computed<LocalEnd | null>(() => (extendDate.value ? { end: extendDate.value, to_hour: hourly.value ? extendHour.value : null } : null));
const addedUnits = computed(() => (currentEnd.value && extendEnd.value ? unitsBetween(currentEnd.value, extendEnd.value, hourly.value) : 0));
const extendValid = computed(() => addedUnits.value > 0 && (extendPrice.value === "" || Number(extendPrice.value) >= 0));
// The line price spread over its original rental length, for each added day or hour.
const suggestedPrice = computed(() => {
  const units = rentalUnits(outputs.value, preferences.value);
  const price = Number(props.item?.price);
  if (!units || !Number.isFinite(price) || addedUnits.value <= 0) return 0;
  return Math.round((price / units) * addedUnits.value * Number(props.item?.count || 1) * 100) / 100;
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 💰 Deposit ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const depositAmount = ref<number | "">("");
const depositBill = ref(true);
const returnedAmount = ref<number | "">("");
const keptNote = ref("");
const returnValid = computed(() => returnedAmount.value !== "" && Number(returnedAmount.value) >= 0 && Number(returnedAmount.value) <= Number(deposit.value?.amount ?? 0));

function openForm(name: "extend" | "deposit") {
  if (form.value === name) {
    form.value = null;
    return;
  }
  now.value = Date.now();
  if (name === "extend") {
    extendDate.value = currentEnd.value?.end ?? "";
    extendHour.value = Math.min(currentEnd.value?.to_hour ?? 24, 24);
    extendPrice.value = "";
  } else {
    const sameCurrency = props.product?.currency === props.basket?.currency;
    const perItem = Number(outputs.value.rental?.deposit ?? 0);
    depositAmount.value = deposit.value?.amount ?? (sameCurrency && perItem > 0 ? perItem * Number(props.item?.count || 1) : "");
    depositBill.value = true;
    returnedAmount.value = deposit.value?.amount ?? "";
    keptNote.value = deposit.value?.note ?? "";
  }
  form.value = name;
}

async function send(action: string, body: Record<string, unknown>, busyKey = action) {
  if (busy.value || !canEdit.value) return;
  busy.value = busyKey;
  try {
    const { data } = await axios.put(window.API.PUT_SERVICE_RENTAL(props.shopId ?? props.basket.shop_id, props.basket.id, props.item.id), { action, ...body });
    if (data.error) {
      NotificationService.showErrorAlert(null, data.error_msg);
      return;
    }
    emit("updated", data);
    form.value = null;
    now.value = Date.now();
    NotificationService.showSuccessAlert(null, m("saved"));
  } catch (error) {
    NotificationService.showLaravelError(error);
  } finally {
    busy.value = null;
  }
}
function undo() {
  send(rental.value.returned_at ? "returned" : "picked_up", { at: null }, "undo");
}
function extend() {
  if (!extendValid.value || !extendEnd.value) return;
  send("extend", { end: extendEnd.value.end, ...(hourly.value ? { to_hour: extendEnd.value.to_hour } : {}), price: extendPrice.value === "" ? 0 : Number(extendPrice.value) });
}
function saveDeposit(status?: string) {
  const amount = depositAmount.value === "" ? undefined : Number(depositAmount.value);
  if (typeof status === "string") return send("deposit", { deposit_status: status, amount }, "collected");
  if (depositAction.value === "deposit_return") {
    if (!returnValid.value) return;
    return send("deposit", { deposit_status: "returned", returned_amount: Number(returnedAmount.value), note: keptNote.value.trim() || null }, "deposit");
  }
  return send("deposit", { deposit_status: depositAction.value === "deposit_request" ? "requested" : "collected", amount, bill: depositAction.value === "deposit_request" && depositBill.value }, "deposit");
}
</script>

<style lang="scss" scoped>
.s-service-rental {
  display: grid;
  gap: 12px;
  padding-block: 14px;
  border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  font-size: 13px;
  line-height: 20px;

  h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 14px; font-weight: 500; > .v-icon { color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.6)); } }
  h4 { margin: 0; font-size: 14px; font-weight: 500; }
  p { margin: 0; color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.6)); font-size: 12px; line-height: 19px; }

  &__header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  &__state {
    display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px; border-radius: 999px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16); font-size: 12px; font-weight: 500;
    &--overdue { border-color: rgb(var(--v-theme-error)); color: rgb(var(--v-theme-error)); }
    &--returned { color: rgb(var(--v-theme-success)); border-color: currentColor; }
  }

  &__facts {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 12px 18px; margin: 0;
    dt { color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.6)); font-size: 12px; }
    dd { display: grid; gap: 2px; margin: 2px 0 0; font-weight: 500; overflow-wrap: anywhere; }
    small { color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.6)); font-size: 12px; font-weight: 400; }
  }
  &__zone { font-size: 11px !important; }

  &__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  &__form {
    display: grid; gap: 10px; padding: 14px; border: 1px solid rgba(var(--v-theme-on-surface), 0.12); border-radius: 12px;
  }
  &__fields { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
  &__fields > label { display: grid; gap: 4px; flex: 0 1 190px; min-inline-size: 0; font-size: 12px; }
  &__wide { flex-basis: 320px !important; small { color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.6)); } }
  :is(input:not([type="checkbox"]), select) {
    inline-size: 100%; min-inline-size: 0; min-block-size: 44px; padding-inline: 9px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16); border-radius: 8px; background: rgb(var(--v-theme-surface)); color: inherit; font: inherit;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  &__check { display: flex; align-items: center; gap: 8px; min-block-size: 44px; cursor: pointer; > input { accent-color: rgb(var(--v-theme-primary)); inline-size: 16px; block-size: 16px; } }
  &__hint { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  &__form-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }

  @media (max-width: 600px) {
    &__fields > label { flex-basis: 100%; }
    :is(input:not([type="checkbox"]), select) { font-size: 16px; }
  }
}
</style>
