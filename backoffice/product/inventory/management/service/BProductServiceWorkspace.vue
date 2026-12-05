<template>
  <div class="service-workspace text-start">
    <div class="service-workspace__tabs mb-4">
      <v-tabs
        :model-value="configuration ? 'configuration' : 'availability'"
        :aria-label="w('navigation')"
        color="primary"
        height="44"
        @update:model-value="selectTab"
      >
        <v-tab :id="panelId + '-stock-tab'" :aria-controls="panelId + '-stock'" value="availability">
          {{ scheduled ? w('availability') : t('b_product_inventory.stock_tab') }}
        </v-tab>
        <v-tab :id="panelId + '-config-tab'" :aria-controls="panelId + '-config'" value="configuration">
          {{ t('service_design.refined.title') }}
        </v-tab>
      </v-tabs>
      <v-btn
        class="sd-modern-button sd-modern-button--compact service-workspace__preview"
        variant="text"
        :aria-label="t('service_design.refined.preview')"
        :title="t('service_design.refined.preview')"
        @click="preview = true"
      >
        <v-icon size="18" aria-hidden="true">visibility</v-icon>
        <span>{{ t('service_design.refined.preview') }}</span>
      </v-btn>
    </div>

    <p v-if="readOnly" class="sd-modern-notice mb-4" role="status">
      <v-icon size="18" aria-hidden="true">lock_outline</v-icon>
      {{ product.parent_id ? t('service_design.refined.inherited') : w('view_only') }}
    </p>
    <div v-if="conflict" class="sd-modern-notice service-workspace__conflict mb-4" role="alert">
      <span>{{ w('conflict') }}</span>
      <v-btn class="sd-modern-button" variant="outlined" @click="reloadSettings">{{ w('load_saved') }}</v-btn>
    </div>

    <div v-show="!configuration" :id="panelId + '-stock'" role="tabpanel" :aria-labelledby="panelId + '-stock-tab'">
      <b-product-service-availability
        :key="availabilityKey"
        ref="availability"
        :product="product"
        :read-only="readOnly"
        :busy="conflict ? 'conflict' : busy"
        @configure="openRules"
        @dirty="availabilityDirty = $event"
        @save-quantity="saveQuantity"
        @save-availability="saveAvailability"
      />
    </div>
    <div v-show="configuration" :id="panelId + '-config'" role="tabpanel" :aria-labelledby="panelId + '-config-tab'">
      <b-product-service-manage
        ref="editor"
        :product="draftProduct"
        modern workspace metadata-available
        :disabled="readOnly || !!busy || !!conflict"
        @navigate="navigate"
      />
      <div v-if="!readOnly" class="sd-modern-actions service-workspace__save">
        <span v-if="configDirty" role="status">{{ w('unsaved') }}</span>
        <v-btn class="sd-modern-button" variant="text" :disabled="!configDirty || !!busy || !!conflict" @click="resetConfig">
          {{ t('add_product.edit_info.modern.discard') }}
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
      </div>
    </div>
    <p v-if="message" class="service-workspace__message" :role="failed ? 'alert' : 'status'">{{ message }}</p>
    <v-dialog v-model="preview" max-width="730" scrollable :aria-labelledby="previewId">
      <v-card class="sd-modern-widget service-workspace__dialog text-start">
        <div class="service-workspace__dialog-heading">
          <div><h2 :id="previewId">{{ t('service_design.refined.preview') }}</h2><p>{{ w(configuration && configDirty ? 'draft_preview' : 'saved_preview') }}</p></div>
          <v-btn class="sd-modern-button" variant="outlined" @click="preview = false">{{ t('global.actions.close') }}</v-btn>
        </div>
        <v-card-text v-if="preview">
          <s-service-cart-row v-if="previewProduct.outputs?.type" :product="previewProduct" />
          <p v-if="!hasPreview" class="my-3">{{ w(previewProduct.outputs?.type ? 'no_choices' : 'choose_model_preview') }}</p>
        </v-card-text>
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
import BProductServiceAvailability from './BProductServiceAvailability.vue';

const props = defineProps<{ shop: Record<string, any>, product: Record<string, any>, readOnly: boolean }>();
const { t } = useI18n({ useScope: 'global' });
const w = (key: string) => t('service_design.refined.workspace.' + key);
const route = useRoute();
const router = useRouter();
const configuration = computed(() => route.query.view === 'configuration');
const serviceModel = (code: string) => Object.hasOwn(ServiceTypes, code) ? ServiceTypes[code as keyof typeof ServiceTypes] : null;
const formFor = (code: string) => serviceModel(code)?.form ?? [];
const savedForm = computed(() => formFor(props.product.outputs?.type));
const scheduled = computed(() => savedForm.value.includes('reserve') || savedForm.value.includes('booking'));
const panelId = 'service-inventory-' + useId();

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
async function navigate(target: string) {
  if (target === 'metadata') router.push({ name: 'BPageProductEdit', params: route.params, hash: '#metadata' });
  else {
    await router.push(tabLocation(false));
    if (target === 'capacity') {
      await nextTick();
      availability.value?.focusCapacity();
    }
  }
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
const preview = ref(false);
const previewId = 'service-preview-' + useId();
const previewProduct = computed(() => configuration.value ? draftProduct : props.product);
const hasPreview = computed(() => formFor(previewProduct.value.outputs?.type).some(
  (part: string) => part !== 'tasks' || previewProduct.value.outputs?.tasks?.length,
));

const message = ref('');
const failed = ref(false);
function feedback(value: string, error = false) { message.value = value; failed.value = error; }
function resetConfig() {
  draftProduct.outputs = editableOutputs(JSON.parse(baseline.value));
  editor.value?.markSaved();
  feedback('');
}
function capacityForModel(value: any, form: string[], approval = value?.approval) {
  if (!value) return null;
  const capacity: Record<string, unknown> = {};
  if (form.includes('booking') && Array.isArray(value.rooms)) capacity.rooms = value.rooms;
  else if (form.includes('reserve') && Number.isInteger(value.hourly)) {
    capacity.hourly = value.hourly;
    if (Object.hasOwn(value, 'overrides')) capacity.overrides = value.overrides;
  }
  return Object.keys(capacity).length ? { approval: approval === 'automatic' ? 'automatic' : 'manual', ...capacity } : null;
}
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
      const capacity = capacityForModel(next.capacity, formFor(next.type), approval);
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
  try {
    const url = kind === 'quantity' ? window.API.POST_PRODUCT_QUANTITY(props.shop.id, productId)
      : window.API.POST_PRODUCT_SET_OUTPUTS(props.shop.id, productId);
    const { data } = await axios.post(url, payload);
    if (!writable() || props.product.id !== productId) return;
    if (data.error || !data.success) { feedback(data.error_msg || w('save_error'), true); return; }
    if (kind === 'quantity') props.product.quantity = data.quantity;
    else acceptOutputs(data.outputs, kind === 'availability');
    feedback(w(kind + '_saved'));
  } catch (error) {
    if (!writable() || props.product.id !== productId) return;
    const response = (error as AxiosError<{ errors?: Record<string, string[]>, error_msg?: string, conflict?: boolean, outputs?: object }>).response;
    const data = response?.data;
    if (response?.status === 409 && data?.conflict) conflict.value = { outputs: data.outputs };
    else feedback(Object.values<string[]>(data?.errors ?? {}).flat()[0] || data?.error_msg || w('save_error'), true);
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
  if (scheduled.value && Object.hasOwn(changes, 'capacity')) outputs.capacity = changes.capacity;
  if (serialize(outputs) !== baseline.value) return save('availability', { outputs, expected_outputs: baseline.value });
}
function saveConfiguration() {
  if (!writable() || busy.value || !configDirty.value || !editor.value?.prepareSave()) return;
  if (availabilityDirty.value && draftProduct.outputs.type !== props.product.outputs?.type) {
    feedback(w('pending_availability'), true);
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
  const capacity = capacityForModel(savedConfig.value.capacity, nextForm, outputs.capacity?.approval);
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
  min-width: 0;
  container: service-inventory / inline-size;

  &__tabs, &__conflict, &__dialog-heading {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__tabs {
    justify-content: space-between;
    border-block-end: 1px solid var(--sd-modern-border);
    .v-tabs { min-width: 0; }
  }
  &__preview { flex-shrink: 0; }
  &__preview span { margin-inline-start: 6px; }
  &__save { justify-content: flex-end; margin-block-start: 16px; }
  &__save span { margin-inline-end: auto; font-size: 13px; color: var(--sd-modern-muted); }
  &__conflict { flex-wrap: wrap; }
  &__message { margin: 12px 0 0; font-size: 13px; }
  &__message[role="alert"] { color: rgb(var(--v-theme-error)); }
  &__dialog-heading {
    justify-content: space-between;
    padding: 18px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__dialog-heading h2 { margin: 0; font-size: 18px; font-weight: 600; }
  &__dialog-heading p { margin: 4px 0 0; font-size: 13px; color: var(--sd-modern-muted); }
}
@container service-inventory (max-width: 510px) {
  .service-workspace__tabs { gap: 0; }
  .service-workspace__preview { min-width: 36px; width: 36px; padding: 0; }
  .service-workspace__preview span { display: none; }
}
</style>
