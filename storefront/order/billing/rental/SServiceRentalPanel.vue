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
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import { useI18n } from "vue-i18n";
import { parseServerTime } from "../../../product/service/service-rental";

type Deposit = { status: "requested" | "collected" | "returned"; amount: number; currency?: string; bill_id?: number; returned?: number; kept?: number; note?: string };
type Rental = { picked_up_at?: string; returned_at?: string; extensions?: unknown[]; deposit?: Deposit };

const props = defineProps<{
  basket: Record<string, any>;
  item: Record<string, any>;
  product: Record<string, any>;
  serviceItem?: Record<string, any> | null;
}>();
const { t, locale } = useI18n({ useScope: "global" });
const g = (key: string, values: Record<string, unknown> = {}) => t("global.service.rental." + key, values);
const id = "service-rental-" + useId();

const outputs = computed(() => props.product?.outputs ?? {});
const preferences = computed(() => props.item?.preferences ?? {});
const reservation = computed(() => props.item?.service_reservation ?? null);
const rental = computed<Rental>(() => props.serviceItem?.rental ?? {});
const zone = computed<string | null>(() => reservation.value?.timezone || outputs.value.timezone || null);
const location = computed(() => (typeof preferences.value.location === "object" ? preferences.value.location : null));
const extensions = computed(() => rental.value.extensions ?? []);
const deposit = computed(() => rental.value.deposit ?? null);

const startAt = computed(() => parseServerTime(props.serviceItem?.start_at) ?? parseServerTime(reservation.value?.requested_start_at));
// The scheduled return; an early return frees capacity but keeps this date.
const endAt = computed(() => parseServerTime(props.serviceItem?.end_at) ?? parseServerTime(reservation.value?.requested_end_at));
const state = computed(() => {
  if (rental.value.returned_at) return "returned";
  if (rental.value.picked_up_at) return endAt.value && endAt.value.getTime() < Date.now() ? "overdue" : "picked_up";
  return "not_picked_up";
});
const stateIcon = computed(() => ({ returned: "task_alt", overdue: "schedule", picked_up: "key", not_picked_up: "hourglass_top" })[state.value]);

const billPaid = computed(() => !!deposit.value?.bill_id && (props.basket?.bills ?? []).some((bill: any) => bill.id === deposit.value?.bill_id && bill.status === "PAYED"));
const depositState = computed(() => {
  const status = deposit.value?.status;
  return status === "requested" && billPaid.value ? "deposit_collected" : "deposit_" + status;
});

const dateTime = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short", timeZone: zone.value || undefined }));
const formatTime = (date: Date | null) => (date ? dateTime.value.format(date) : t("global.commons.not_selected"));
function money(amount: number, currency?: string) {
  try {
    return currency ? new Intl.NumberFormat(locale.value, { style: "currency", currency }).format(amount) : new Intl.NumberFormat(locale.value).format(amount);
  } catch {
    return `${amount} ${currency ?? ""}`.trim();
  }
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
}
</style>
