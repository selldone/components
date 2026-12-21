<!--
  Inventory of a service product: the Availability (or Stock) tab and the Service configuration tab, each with its
  own draft and pinned save bar, and one Customer preview. Both tabs stay mounted so drafts survive switching.
-->
<template>
  <div class="service-workspace text-start" :class="{ 'service-workspace--narrow': !scheduled && !configuration }">
    <div class="service-workspace__tabs">
      <nav class="sd-modern-section-nav sd-modern-section-nav--row service-workspace__nav" :aria-label="w('navigation')">
        <a
          v-for="tab in tabs"
          :id="panelId + '-' + tab.value + '-tab'"
          :key="tab.value"
          :href="router.resolve(tabLocation(tab.value === 'configuration')).href"
          class="sd-modern-section-nav__item"
          :aria-current="(tab.value === 'configuration') === configuration ? 'location' : undefined"
          :aria-controls="panelId + '-' + tab.value"
          @click.prevent="selectTab(tab.value)"
        >{{ tab.label }}</a>
      </nav>
      <button
        type="button"
        class="b-svc-button b-svc-button--38 service-workspace__preview"
        :aria-label="t('service_design.refined.preview')"
        :title="t('service_design.refined.preview')"
        @click="openPreview"
      >
        <v-icon icon="visibility" size="17" aria-hidden="true" />
        <span>{{ t('service_design.refined.preview') }}</span>
      </button>
    </div>

    <div v-if="product.parent_id" class="b-svc-notice" role="status">
      <v-icon icon="lock" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text"><b>{{ w('inherited_title') }}</b> {{ w('inherited_text') }}</span>
      <button type="button" class="b-svc-button b-svc-button--small" @click="openParent">
        {{ w('open_parent') }}<v-icon :icon="getCurrentLanguage().dir === 'rtl' ? 'arrow_back' : 'arrow_forward'" size="17" aria-hidden="true" />
      </button>
    </div>
    <div v-else-if="readOnly" class="b-svc-notice" role="status">
      <v-icon icon="lock" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text">{{ w('view_only') }}</span>
    </div>
    <div v-if="conflict" class="b-svc-notice b-svc-notice--warning" role="alert">
      <v-icon icon="refresh" size="17" aria-hidden="true" />
      <span class="b-svc-notice__text"><b>{{ w('conflict_title') }}</b> {{ w('conflict') }}</span>
      <button type="button" class="b-svc-button b-svc-button--small" @click="reloadSettings">
        <v-icon icon="refresh" size="17" aria-hidden="true" />{{ w('load_saved') }}
      </button>
    </div>

    <div v-show="!configuration" :id="panelId + '-availability'" role="tabpanel" :aria-labelledby="panelId + '-availability-tab'">
      <b-product-service-availability
        :key="availabilityKey"
        ref="availability"
        :product="product"
        :read-only="readOnly"
        :busy="conflict ? 'conflict' : busy"
        :error="errors.availability"
        @configure="openRules"
        @confirmation="openConfirmation"
        @calendar="upcoming = $event.upcoming?.reservations ?? null"
        @dirty="availabilityDirty = $event"
        @save-quantity="saveQuantity"
        @save-availability="saveAvailability"
      />
      <p v-if="message" class="service-workspace__message" :role="failed ? 'alert' : 'status'">{{ message }}</p>
    </div>
    <div v-show="configuration" :id="panelId + '-configuration'" class="service-workspace__config" role="tabpanel" :aria-labelledby="panelId + '-configuration-tab'">
      <div class="service-workspace__config-main">
        <b-product-service-manage
          ref="editor"
          :product="draftProduct"
          modern workspace metadata-available
          :disabled="readOnly || !!busy || !!conflict"
          :upcoming="upcoming"
          @navigate="navigate"
        />
        <s-widget-buttons v-if="!readOnly" auto-fixed-position class="b-svc-save">
          <span class="b-svc-save__status" role="status">
            <template v-if="configError">
              <v-icon icon="warning_amber" size="17" class="b-svc-save__error" aria-hidden="true" />
              <b>{{ configError }}</b>
            </template>
            <template v-else-if="configDirty">
              <span class="b-svc-dot b-svc-dot--warning" aria-hidden="true"></span>
              <span><b>{{ c('save_dirty') }}</b><span v-if="configChanges" class="b-svc-muted"> · {{ configChanges }}</span></span>
            </template>
            <template v-else>
              <span class="b-svc-dot b-svc-dot--success" aria-hidden="true"></span>
              <span class="b-svc-muted">{{ c('save_clean') }}</span>
            </template>
          </span>
          <v-btn class="sd-modern-button" variant="outlined" :disabled="!configDirty || !!busy || !!conflict" @click="resetConfig">
            {{ c('discard') }}
          </v-btn>
          <v-btn
            v-ctrl.s="saveConfiguration"
            class="sd-modern-button sd-modern-button--primary"
            variant="flat" color="primary" prepend-icon="save"
            aria-keyshortcuts="Control+s"
            :loading="busy === 'configuration'"
            :disabled="!configDirty || !!busy || !!conflict"
            @click="saveConfiguration"
          >{{ w('save_configuration') }}</v-btn>
        </s-widget-buttons>
      </div>
      <b-product-service-config-aside
        :product="draftProduct"
        :draft="configDirty"
        :links="links"
        @preview="openPreview"
        @navigate="navigate"
      />
    </div>

    <v-dialog v-model="preview" max-width="760" scrollable :aria-labelledby="previewId">
      <v-card class="service-workspace__dialog text-start">
        <div class="service-workspace__dialog-heading">
          <div>
            <h2 :id="previewId">{{ t('service_design.refined.preview') }}</h2>
            <p>{{ c('preview_help') }}</p>
          </div>
          <button type="button" class="sd-modern-icon-button" :aria-label="t('global.actions.close')" :title="t('global.actions.close')" @click="preview = false">
            <v-icon icon="close" size="17" aria-hidden="true" />
          </button>
        </div>
        <v-card-text v-if="preview" class="service-workspace__dialog-body">
          <div v-if="configDirty" class="service-workspace__source">
            <div class="service-workspace__segmented" role="group" :aria-label="c('preview_source')">
              <button type="button" :aria-pressed="previewDraft" @click="previewDraft = true">{{ c('unsaved_draft') }}</button>
              <button type="button" :aria-pressed="!previewDraft" @click="previewDraft = false">{{ c('saved_settings') }}</button>
            </div>
            <span class="b-svc-status b-svc-muted">
              <span class="b-svc-dot" :class="previewDraft ? 'b-svc-dot--warning' : 'b-svc-dot--success'" aria-hidden="true"></span>
              {{ c(previewDraft ? 'showing_draft' : 'showing_saved') }}
            </span>
          </div>
          <s-service-cart-row v-if="previewProduct.outputs?.type" :key="previewKey" :product="previewProduct">
            <span v-if="previewProduct.pricing === 'AGREEMENT' && !Number(previewProduct.price)">{{ t('global.service.cart.price_on_request') }}</span>
            <template v-else-if="previewProduct.price != null && previewProduct.currency">
              <u-price :amount="previewProduct.price" :currency="previewProduct.currency" />
              <small v-if="previewUnit" class="service-workspace__price-unit">{{ c('price_unit_' + previewUnit) }}</small>
            </template>
          </s-service-cart-row>
          <p v-if="!hasPreview" class="my-3">{{ w(previewProduct.outputs?.type ? 'no_choices' : 'choose_model_preview') }}</p>
          <div v-if="scheduled" class="b-svc-notice">
            <v-icon icon="info_outline" size="17" aria-hidden="true" />
            <span class="b-svc-notice__text">{{ c('preview_saved_start') }}<b>{{ c('preview_saved_bold') }}</b>{{ c('preview_saved_end') }}</span>
          </div>
        </v-card-text>
        <div class="service-workspace__dialog-actions">
          <button type="button" class="b-svc-button" @click="preview = false">{{ t('global.actions.close') }}</button>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue';
import type { AxiosError } from 'axios';
import { useI18n } from 'vue-i18n';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import { ServiceTypes } from '@selldone/core-js/enums/product/ServiceTypes';
import BProductServiceManage from '../../../service/manage/BProductServiceManage.vue';
import SServiceCartRow from '@selldone/components-vue/storefront/product/service/SServiceCartRow.vue';
import SWidgetButtons from '../../../../../ui/widget/buttons/SWidgetButtons.vue';
import { getServiceClock, getServiceTimezone } from '../../../../../storefront/product/service/service-appointment';
import BProductServiceAvailability from './BProductServiceAvailability.vue';
import BProductServiceConfigAside from './BProductServiceConfigAside.vue';
import { configurationChanges, managedLinks, priceUnit } from './service-workspace-summary';

const props = defineProps<{ shop: Record<string, any>, product: Record<string, any>, readOnly: boolean }>();
const { t, n } = useI18n({ useScope: 'global' });
const w = (key: string) => t('service_design.refined.workspace.' + key);
const c = (key: string, values: Record<string, unknown> = {}) => t('service_design.refined.config.' + key, values);
const route = useRoute();
const router = useRouter();
const configuration = computed(() => route.query.view === 'configuration');
const serviceModel = (code: string) => Object.hasOwn(ServiceTypes, code) ? ServiceTypes[code as keyof typeof ServiceTypes] : null;
const formFor = (code: string) => serviceModel(code)?.form ?? [];
const savedForm = computed(() => formFor(props.product.outputs?.type));
const scheduled = computed(() => savedForm.value.includes('reserve') || savedForm.value.includes('booking'));
const panelId = 'service-inventory-' + useId();
const tabs = computed(() => [
  { value: 'availability', label: scheduled.value ? w('availability') : t('b_product_inventory.stock_tab') },
  { value: 'configuration', label: t('service_design.refined.title') },
]);

function tabLocation(settings: boolean) {
  const query = { ...route.query };
  if (settings) query.view = 'configuration';
  else delete query.view;
  return { name: 'BPageProductInventory', params: route.params, query };
}
function selectTab(value: unknown) {
  if (value === 'configuration' || value === 'availability') router.push(tabLocation(value === 'configuration'));
}
async function openRules() {
  await router.push(tabLocation(true));
  await nextTick();
  editor.value?.focusRules();
}
async function openConfirmation() {
  await router.push(tabLocation(true));
  await nextTick();
  editor.value?.focusConfirmation();
}
function openParent() {
  router.push({ name: 'BPageProductInventory', params: { ...route.params, product_id: props.product.parent_id } });
}
/** Links of the configuration tab: metadata opens the product editor, anything else a card of Availability. */
async function navigate(target: string) {
  if (target === 'metadata') {
    router.push({ name: 'BPageProductEdit', params: route.params, hash: '#metadata' });
    return;
  }
  await router.push(tabLocation(false));
  if (target === 'availability') return;
  await nextTick();
  availability.value?.focusSection(target);
}

const serialize = (value: any) => JSON.stringify(value ?? null);
function editableOutputs(value: any) {
  return value && typeof value === 'object' && !Array.isArray(value) ? JSON.parse(serialize(value)) : { type: null };
}
const baseline = ref(serialize(props.product.outputs));
const draftProduct = reactive({ ...props.product, outputs: editableOutputs(props.product.outputs) });
const savedConfig = computed(() => editableOutputs(JSON.parse(baseline.value)));
const configDirty = computed(() => serialize(draftProduct.outputs) !== serialize(savedConfig.value));
const editor = ref<InstanceType<typeof BProductServiceManage>>();
const availability = ref<InstanceType<typeof BProductServiceAvailability>>();
const busy = ref<'configuration' | 'availability' | 'quantity' | null>(null);
const conflict = ref<{ outputs: any } | null>(null);
const availabilityDirty = ref(false);
const revision = ref(0);
const availabilityKey = computed(() => [props.product.id, props.product.outputs?.type, revision.value].join(':'));
const upcoming = ref<number | null>(null);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 👁 Customer preview ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const preview = ref(false);
const previewDraft = ref(true);
const previewId = 'service-preview-' + useId();
const previewProduct = computed(() => configDirty.value && previewDraft.value ? draftProduct : props.product);
const previewUnit = computed(() => priceUnit(previewProduct.value.outputs));
const previewKey = computed(() => `${previewProduct.value === draftProduct ? 'draft' : 'saved'}:${previewProduct.value.outputs?.type}:${previewProduct.value.outputs?.rental?.unit ?? ''}`);
const hasPreview = computed(() => formFor(previewProduct.value.outputs?.type).some(
  (part: string) => part !== 'tasks' || previewProduct.value.outputs?.tasks?.length,
));
function openPreview() {
  previewDraft.value = true;
  preview.value = true;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🧾 Summaries ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const configChanges = computed(() => configDirty.value ? configurationChanges(savedConfig.value, draftProduct.outputs, t) : '');
const links = computed(() => managedLinks(props.product, {
  t, n,
  today: getServiceClock(getServiceTimezone(props.product.outputs ?? {}) || 'UTC').date,
}));

const message = ref('');
const failed = ref(false);
const errors = reactive({ availability: '', configuration: '' });
const configError = computed(() => errors.configuration || editor.value?.validationMessage || '');
function feedback(value: string, error = false) { message.value = value; failed.value = error; }
function resetConfig() {
  draftProduct.outputs = editableOutputs(JSON.parse(baseline.value));
  editor.value?.markSaved();
  errors.configuration = '';
}
watch(() => serialize(draftProduct.outputs), () => { errors.configuration = ''; });
function capacityForModel(value: any, form: string[], approval = value?.approval, hourlyRental = false) {
  if (!value) return null;
  const capacity: Record<string, unknown> = {};
  if (form.includes('booking') && Array.isArray(value.rooms)) {
    // Hour exceptions (`Y-m-d:HH`) belong to hourly rentals only.
    capacity.rooms = hourlyRental ? value.rooms : value.rooms.map((room: any) => room?.overrides ? {
      ...room, overrides: Object.fromEntries(Object.entries(room.overrides).filter(([key]) => key.length === 10)),
    } : room);
  } else if (form.includes('reserve') && Number.isInteger(value.hourly)) {
    capacity.hourly = value.hourly;
    if (Object.hasOwn(value, 'overrides')) capacity.overrides = value.overrides;
  }
  return Object.keys(capacity).length ? { approval: approval === 'automatic' ? 'automatic' : 'manual', ...capacity } : null;
}
const hourlyRental = (outputs: any) => outputs?.type === 'RENTAL' && outputs?.rental?.unit === 'hour';
// Rebase only the fields edited in Configuration after an availability save.
function acceptOutputs(outputs: any, retainDraft: boolean) {
  const previous = savedConfig.value;
  const next = editableOutputs(outputs);
  if (retainDraft && configDirty.value) {
    const draft = draftProduct.outputs;
    for (const key of new Set([...Object.keys(previous), ...Object.keys(draft)])) {
      if (key === 'capacity') continue;
      if (JSON.stringify(previous[key]) === JSON.stringify(draft[key])) continue;
      if (Object.hasOwn(draft, key)) next[key] = draft[key];
      else delete next[key];
    }
    if (next.capacity) {
      const approval = previous.capacity?.approval !== draft.capacity?.approval ? draft.capacity?.approval : next.capacity.approval;
      const capacity = capacityForModel(next.capacity, formFor(next.type), approval, hourlyRental(next));
      if (capacity) next.capacity = capacity;
      else delete next.capacity;
    }
  }
  baseline.value = serialize(outputs);
  draftProduct.outputs = next;
  props.product.outputs = outputs;
  if (!configDirty.value) editor.value?.markSaved();
}
function reloadSettings() {
  if (!conflict.value || !confirmLeave()) return;
  acceptOutputs(conflict.value.outputs, false);
  conflict.value = null;
  availabilityDirty.value = false;
  revision.value++;
  errors.availability = '';
  errors.configuration = '';
  feedback('');
}
watch(() => serialize(props.product.outputs), snapshot => {
  if (snapshot === baseline.value) return;
  if (configDirty.value || availabilityDirty.value || busy.value) conflict.value = { outputs: JSON.parse(snapshot) };
  else acceptOutputs(JSON.parse(snapshot), false);
});
watch(() => props.readOnly, locked => {
  if (locked) { resetConfig(); revision.value++; availabilityDirty.value = false; preview.value = false; }
});
watch(configuration, () => { feedback(''); preview.value = false; });

let mounted = true;
function writable() {
  return mounted && !props.readOnly && !props.product.parent_id && !props.product.deleted_at &&
    String(props.product.shop_id) === String(props.shop.id);
}
async function save(kind: NonNullable<typeof busy.value>, payload: Record<string, any>) {
  if (!writable() || busy.value || conflict.value) return;
  const productId = props.product.id;
  busy.value = kind;
  feedback('');
  if (kind !== 'quantity') errors[kind] = '';
  // Quantity has no save bar, so its result shows on the message line; the other saves report in their bar.
  const report = (text: string) => kind === 'quantity' ? feedback(text, true) : (errors[kind] = text);
  try {
    const url = kind === 'quantity' ? window.API.POST_PRODUCT_QUANTITY(props.shop.id, productId)
      : window.API.POST_PRODUCT_SET_OUTPUTS(props.shop.id, productId);
    const { data } = await axios.post(url, payload);
    if (!writable() || props.product.id !== productId) return;
    if (data.error || !data.success) { report(data.error_msg || w('save_error')); return; }
    if (kind === 'quantity') {
      props.product.quantity = data.quantity;
      feedback(w('quantity_saved'));
    } else acceptOutputs(data.outputs, kind === 'availability');
  } catch (error) {
    if (!writable() || props.product.id !== productId) return;
    const response = (error as AxiosError<{ errors?: Record<string, string[]>, error_msg?: string, conflict?: boolean, outputs?: object }>).response;
    const data = response?.data;
    if (response?.status === 409 && data?.conflict) conflict.value = { outputs: data.outputs };
    else report(Object.values<string[]>(data?.errors ?? {}).flat()[0] || data?.error_msg || w('save_error'));
  } finally { busy.value = null; }
}
function saveQuantity(quantity: number) {
  if (Number.isFinite(quantity) && quantity >= 0 && quantity === Number(quantity.toFixed(props.product.unit_float ? 3 : 0))) {
    return save('quantity', { quantity });
  }
}
function saveAvailability(changes: { days?: object, disabled?: string[], capacity?: object | null }) {
  const outputs = { ...props.product.outputs };
  if (savedForm.value.includes('reserve') && changes.days) outputs.days = changes.days;
  if (scheduled.value && Array.isArray(changes.disabled)) outputs.disabled = changes.disabled;
  if (scheduled.value && Object.hasOwn(changes, 'capacity')) {
    if (changes.capacity) outputs.capacity = changes.capacity;
    else delete outputs.capacity;
  }
  if (serialize(outputs) !== baseline.value) return save('availability', { outputs, expected_outputs: baseline.value });
}
function saveConfiguration() {
  if (!writable() || busy.value || !configDirty.value || !editor.value?.prepareSave()) return;
  if (availabilityDirty.value && draftProduct.outputs.type !== props.product.outputs?.type) {
    errors.configuration = w('pending_availability');
    return;
  }
  const outputs = { ...draftProduct.outputs };
  const nextForm = formFor(outputs.type);
  // Switching models can restore an older draft. Availability owns these fields in both views.
  if (savedForm.value.includes('reserve') && nextForm.includes('reserve')) {
    if (Object.hasOwn(savedConfig.value, 'days')) outputs.days = savedConfig.value.days;
    else delete outputs.days;
  }
  if (scheduled.value && (nextForm.includes('reserve') || nextForm.includes('booking'))) {
    if (Object.hasOwn(savedConfig.value, 'disabled')) outputs.disabled = savedConfig.value.disabled;
    else delete outputs.disabled;
  } else if (!nextForm.includes('reserve') && !nextForm.includes('booking')) {
    delete outputs.disabled;
  }
  const capacity = capacityForModel(savedConfig.value.capacity, nextForm, outputs.capacity?.approval, hourlyRental(outputs));
  if (capacity) outputs.capacity = capacity;
  else if (outputs.capacity) delete outputs.capacity;
  return save('configuration', { outputs, expected_outputs: baseline.value });
}
function confirmLeave() {
  if (busy.value) return false;
  return (!configDirty.value && !availabilityDirty.value) || window.confirm(w('discard_prompt'));
}
onBeforeRouteLeave(confirmLeave);
onBeforeRouteUpdate((to, from) => {
  if (to.params.shop_id !== from.params.shop_id || to.params.product_id !== from.params.product_id) return confirmLeave();
});
function beforeUnload(event: BeforeUnloadEvent) {
  if (busy.value || configDirty.value || availabilityDirty.value) { event.preventDefault(); event.returnValue = ''; }
}
onMounted(() => window.addEventListener('beforeunload', beforeUnload));
onBeforeUnmount(() => { mounted = false; window.removeEventListener('beforeunload', beforeUnload); });
</script>

<style scoped lang="scss">
.service-workspace {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  container: service-inventory / inline-size;

  &__tabs { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
  &__nav { min-width: 0; }
  &__nav > .sd-modern-section-nav__item { min-height: 38px; padding-inline: 14px; font-size: 13px; text-decoration: none; }
  &__preview { flex-shrink: 0; }
  &__message { margin: 12px 0 0; font-size: 13px; }
  &__message[role="alert"] { color: rgb(var(--v-theme-error)); }

  &__config { display: grid; grid-template-columns: minmax(0, 1fr) 348px; gap: 20px; align-items: start; }
  &__config-main { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

  &__dialog { border-radius: 20px !important; color: rgb(var(--v-theme-on-surface)); }
  &__dialog-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 24px 26px 0;
    h2 { margin: 0; font-size: 19px; font-weight: 600; line-height: 27px; letter-spacing: -0.2px; }
    p { margin: 4px 0 0; font-size: 13px; line-height: 20px; color: var(--sd-modern-muted); }
  }
  &__dialog-body { display: grid; gap: 14px; padding: 16px 26px 0 !important; }
  &__dialog-actions { display: flex; justify-content: flex-end; gap: 10px; padding: 20px 26px 22px; }
  &__source { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
  &__price-unit { display: block; font-size: 11px; font-weight: 400; line-height: 15px; color: var(--sd-modern-muted); }
  &__segmented {
    display: inline-flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    > button {
      block-size: 32px;
      padding-inline: 12px;
      border-radius: 9px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      &[aria-pressed="true"] { color: rgb(var(--v-theme-on-surface)); background: rgb(var(--v-theme-surface)); box-shadow: 0 1px 3px rgba(var(--v-theme-on-surface), 0.14); }
      &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
    }
  }
}
@container service-inventory (max-width: 900px) {
  .service-workspace__config { grid-template-columns: minmax(0, 1fr); gap: 14px; }
}
// Approved phone board: the labelled preview button wraps under the tabs at a 44px touch height.
@container service-inventory (max-width: 510px) {
  .service-workspace .service-workspace__preview { block-size: 44px; }
}
</style>
