<template>
  <section class="b-product-add-ons text-start" :aria-labelledby="`product-add-ons-title-${$.uid}`">
    <header class="sd-modern-header">
      <div>
        <h2 :id="`product-add-ons-title-${$.uid}`" class="sd-modern-title-text b-product-add-ons__heading">{{ text('tabs.addon') }}</h2>
        <p class="sd-modern-subtitle">{{ text('subtitle') }}</p>
      </div>
      <div v-if="!blocked" class="sd-modern-actions">
        <v-btn v-if="assigned" class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" prepend-icon="edit" :disabled="workspaceBusy" @click="openEditor(true)">
          {{ text('edit') }}
        </v-btn>
        <template v-else>
          <v-btn class="sd-modern-button" variant="text" prepend-icon="list_alt" :disabled="workspaceBusy" @click="openLibrary">
            {{ text('use_existing') }}
          </v-btn>
          <v-btn class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" prepend-icon="add" :disabled="workspaceBusy" @click="openEditor(false)">
            {{ text('create') }}
          </v-btn>
        </template>
      </div>
    </header>

    <p v-if="blocked" class="sd-modern-notice mb-4">{{ text('dimension_price') }}</p>
    <div v-if="assigned" class="sd-modern-widget">
      <div class="b-product-add-ons__template">
        <span class="sd-modern-icon" aria-hidden="true"><v-icon size="20">layers</v-icon></span>
        <div class="b-product-add-ons__identity">
          <h3 class="sd-modern-title-text">{{ assigned.title }}</h3>
          <p class="sd-modern-subtitle">{{ assigned.products_count != null && assigned.products_count > 1 ? text('used_by', { count: $n(assigned.products_count) }) : text('used_here') }}</p>
        </div>
        <v-btn v-if="!blocked" class="sd-modern-button sd-modern-button--inline" variant="text" prepend-icon="list_alt" :disabled="workspaceBusy" @click="openLibrary">
          {{ text('change') }}
        </v-btn>
      </div>

      <div class="b-product-add-ons__columns">
        <div>
          <table class="b-product-add-ons__table">
            <thead>
              <tr>
                <th scope="col" class="sd-modern-list-header">{{ text('option') }}</th>
                <th scope="col" class="sd-modern-list-header">{{ text('price_rule') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="field in assigned.structure" :key="field.name">
                <th scope="row">{{ field.title }}</th>
                <td v-if="!field.pricing">{{ text('included') }}</td>
                <td v-else-if="field.type === 'switch' && field.lookup?.true != null">
                  <span v-if="field.sum" class="b-product-add-ons__amount" dir="ltr">+<u-price :amount="field.lookup.true" :currency="currency" /></span>
                  <span v-else dir="ltr">×{{ $n(field.lookup.true) }}</span>
                </td>
                <td v-else>{{ text('variable') }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="hasMultipliers" class="sd-modern-subtitle mt-3">{{ text('rule_order') }}</p>
        </div>
        <section class="b-product-add-ons__preview" :aria-labelledby="`add-on-preview-${$.uid}`">
          <h3 :id="`add-on-preview-${$.uid}`">{{ text('preview') }}</h3>
          <p class="sd-modern-subtitle">{{ text('preview_hint') }}</p>
          <div v-if="previewVariants.length" class="b-product-add-ons__variant">
            <v-avatar v-if="variant?.image" rounded="lg" size="40" aria-hidden="true">
              <v-img :src="getShopImagePath(variant.image, 128)" alt="" cover />
            </v-avatar>
            <v-select :model-value="variant?.id" :items="previewVariants" item-title="title" item-value="id" :label="text('variant')" variant="outlined" density="compact" hide-details @update:model-value="variantId = $event" />
          </div>
          <div v-if="basePrice != null" class="b-product-add-ons__price b-product-add-ons__starting-price">
            <span>{{ text('starting_price') }}</span>
            <u-price :amount="basePrice" :currency="currency" />
          </div>
          <template v-if="simple">
            <v-checkbox v-for="field in assigned.structure" :key="field.name" v-model="preferences.valuation[field.name]" :label="field.title" color="primary" density="compact" hide-details />
          </template>
          <s-product-section-valuation v-else :key="assigned.id" v-model:preferences="preferences" compact-preview preview-mode />
          <div class="b-product-add-ons__price b-product-add-ons__total" aria-live="polite">
            <span>{{ text('preview_price') }}</span>
            <u-price v-if="previewPrice != null" :amount="previewPrice" :currency="currency" />
            <span v-else>{{ text('price_unavailable') }}</span>
          </div>
        </section>
      </div>
    </div>
    <div v-else-if="!blocked" class="sd-modern-widget">
      <p class="sd-modern-subtitle">{{ text('empty') }}</p>
    </div>

    <v-dialog v-model="libraryOpen" max-width="485" :persistent="workspaceBusy">
      <v-card v-if="libraryOpen" class="b-product-add-ons__dialog text-start">
        <h3 class="sd-modern-title-text">{{ text('library') }}</h3>
        <b-valuation-input v-model="selected" :shop="shop" :label="text('title')" :disabled="workspaceBusy" variant="outlined" class="mt-4" />
        <div class="sd-modern-actions justify-space-between">
          <v-btn class="sd-modern-button" prepend-icon="add" variant="text" :disabled="workspaceBusy" @click="openEditor(false)">{{ text('create') }}</v-btn>
          <v-btn v-if="assigned" class="sd-modern-button" variant="text" :disabled="workspaceBusy" @click="applyTemplate(null)">{{ text('remove') }}</v-btn>
        </div>
        <div class="sd-modern-actions justify-end mt-3">
          <v-btn class="sd-modern-button" variant="text" :disabled="workspaceBusy" @click="libraryOpen = false">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn class="sd-modern-button" color="primary" variant="flat" :disabled="!selected || workspaceBusy" :loading="assigning" @click="applyTemplate(selected)">{{ text('apply') }}</v-btn>
        </div>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editorOpen" max-width="530" :persistent="workspaceBusy">
      <v-card v-if="editorOpen" class="b-product-add-ons__dialog text-start">
        <form @submit.prevent="saveTemplate">
          <h3 class="sd-modern-title-text">{{ text(editing ? 'edit' : 'create') }}</h3>
          <p class="sd-modern-subtitle mt-1">{{ text(editing ? 'edit_scope' : 'create_scope') }}</p>
          <v-text-field v-model="title" :label="text('name')" :disabled="workspaceBusy || !!savedTemplate" :maxlength="80" required variant="outlined" density="compact" class="mt-4" />
          <fieldset v-for="(row, index) in rows" :key="row.name" class="b-product-add-ons__row" :disabled="workspaceBusy || !!savedTemplate">
            <legend>{{ text('option_number', { number: $n(index + 1) }) }}</legend>
            <v-text-field v-model="row.title" :label="text('option')" :maxlength="80" required variant="outlined" density="compact" />
            <div class="b-product-add-ons__rule">
              <v-select v-model="row.sum" :items="priceRules" :label="text('price_rule')" variant="outlined" density="compact" />
              <v-text-field v-model="row.value" :label="text('rule_value')" :suffix="row.sum ? product.currency : '×'" type="number" :min="row.sum ? 0 : 0.0001" step="any" required variant="outlined" density="compact" />
            </div>
            <v-btn v-if="rows.length > 1" type="button" class="sd-modern-button" variant="text" size="small" :disabled="workspaceBusy || !!savedTemplate" @click="rows.splice(index, 1)">{{ text('remove_option') }}</v-btn>
          </fieldset>
          <v-btn type="button" class="sd-modern-button" variant="text" prepend-icon="add" :disabled="workspaceBusy || !!savedTemplate" @click="addRow">{{ text('add_option') }}</v-btn>
          <p v-if="savedTemplate" class="sd-modern-notice mt-3" role="status">{{ text('attach_retry') }}</p>
          <div class="sd-modern-actions justify-end mt-3">
            <v-btn type="button" class="sd-modern-button" variant="text" :disabled="workspaceBusy" @click="editorOpen = false">{{ $t('global.actions.cancel') }}</v-btn>
            <v-btn type="submit" class="sd-modern-button" color="primary" variant="flat" prepend-icon="save" :loading="workspaceBusy" :disabled="!validDraft || workspaceBusy">
              {{ savedTemplate ? text('apply') : editing ? $t('global.actions.save_changes') : text('save_apply') }}
            </v-btn>
          </div>
        </form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="advancedOpen" fullscreen>
      <b-valuation-add v-if="advancedOpen" :shop="shop" :product="product" :valuation="assigned" :modern="modern" @edit="updateTemplate" @close="closeAdvanced" />
    </v-dialog>
  </section>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import type { Shop } from '@selldone/core-js/models/shop/shop.model';
import { Product } from '@selldone/core-js/models/shop/product/product.model';
import type { Valuation } from '@selldone/core-js/models/shop/accounting/valuation/valuation.model';
import { PriceHelper } from '@selldone/core-js/helper/price/PriceHelper';
import NotificationService from '@selldone/components-vue/plugins/notification/NotificationService.ts';
import BValuationInput from '@selldone/components-vue/backoffice/valuation/input/BValuationInput.vue';
import BValuationAdd from '@selldone/components-vue/backoffice/valuation/add/BValuationAdd.vue';
import SProductSectionValuation from '@selldone/components-vue/storefront/product/section/valuation/SProductSectionValuation.vue';

interface AddOnRow {
  name: string;
  title: string;
  sum: boolean;
  value: number | string;
}

export default defineComponent({
  name: 'BProductAddOns',
  components: { BValuationInput, BValuationAdd, SProductSectionValuation },
  props: {
    shop: { type: Object as PropType<Shop>, required: true },
    product: { type: Object as PropType<Product>, required: true },
    modern: Boolean,
  },
  provide() {
    return { $product: this.product, $shop: this.shop };
  },
  data: () => ({
    libraryOpen: false,
    editorOpen: false,
    advancedOpen: false,
    assigning: false,
    saving: false,
    editing: false,
    selected: null as Valuation | null,
    savedTemplate: null as Valuation | null,
    title: '',
    rows: [] as AddOnRow[],
    preferences: { valuation: {} } as Valuation.Preferences,
    variantId: null as number | null,
    active: true,
  }),
  computed: {
    assigned(): Valuation | null {
      return this.product.valuation ?? null;
    },
    blocked() {
      return this.product.price_input === Product.PriceInputType.AREA || this.product.price_input === Product.PriceInputType.VOLUME;
    },
    workspaceBusy() {
      return this.assigning || this.saving;
    },
    simple() {
      return !!this.assigned?.structure?.length && !this.assigned.conditions?.unavailable?.length &&
        this.assigned.structure.every(field => field.type === 'switch' && field.pricing && !field.default &&
          !field.lookup?.false && !field.true_title && !field.false_title && !field.option_images &&
          /^addon_[a-f0-9]{32}$/.test(field.name));
    },
    hasMultipliers() {
      return this.simple && this.assigned?.structure.some(field => !field.sum);
    },
    priceRules() {
      return [{ title: this.text('fixed'), value: true }, { title: this.text('multiply'), value: false }];
    },
    validDraft() {
      return !!this.title.trim() && this.rows.length > 0 && this.rows.every(row => {
        const amount = Number(row.value);
        return row.title.trim() && row.value !== '' && Number.isFinite(amount) && (row.sum ? amount >= 0 : amount > 0);
      });
    },
    previewVariants() {
      return (this.product.product_variants ?? []).filter(variant => !variant.deleted_at).map(variant => ({
        id: variant.id,
        title: [variant.style, variant.type, variant.pack, variant.volume, variant.weight, variant.color].filter(Boolean).join(' · ') || variant.sku || `SPV-${variant.id}`,
      }));
    },
    variant() {
      const selected = this.previewVariants.find(variant => variant.id === this.variantId) ?? this.previewVariants[0];
      return this.product.product_variants?.find(variant => variant.id === selected?.id) ?? null;
    },
    currency() {
      return this.variant?.pricing ? this.variant.currency : this.product.currency;
    },
    basePrice() {
      return this.priceFor(null);
    },
    previewPrice() {
      return this.priceFor(this.preferences);
    },
  },
  watch: {
    'assigned.id'() {
      this.preferences = { valuation: {} };
    },
  },
  mounted() {
    if (this.assigned && this.assigned.products_count == null) this.refreshCount(this.assigned.id);
  },
  beforeUnmount() {
    this.active = false;
  },
  methods: {
    priceFor(preferences: Valuation.Preferences | null) {
      try {
        return PriceHelper.priceProductByCurrency(this.shop, this.product, this.variant, this.currency, preferences, this.assigned);
      } catch {
        return null;
      }
    },
    text(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`b_product_inventory.add_ons.${key}`, values);
    },
    openLibrary() {
      this.selected = this.assigned;
      this.libraryOpen = true;
    },
    openEditor(edit: boolean) {
      this.libraryOpen = false;
      this.editing = edit;
      if (edit && !this.simple) {
        this.advancedOpen = true;
        return;
      }
      this.savedTemplate = null;
      this.title = edit ? this.assigned!.title : '';
      this.rows = edit ? this.assigned!.structure.map(field => ({
        name: field.name, title: field.title, sum: !!field.sum, value: field.lookup?.true ?? '',
      })) : [];
      if (!edit) this.addRow();
      this.editorOpen = true;
    },
    addRow() {
      this.rows.push({ name: `addon_${crypto.randomUUID().replaceAll('-', '')}`, title: '', sum: true, value: '' });
    },
    async refreshCount(id: number) {
      try {
        const { data } = await axios.get(window.API.GET_SHOP_VALUATIONS(this.shop.id), { params: { contain: id, limit: 0 } });
        const template = data.valuations?.find(valuation => valuation.id === id);
        if (this.active && template && this.assigned?.id === id) this.assigned.products_count = template.products_count;
      } catch {
        // The current assignment is usable when its usage count is unavailable.
      }
    },
    async applyTemplate(template: Valuation | null) {
      if (!this.active || this.blocked || this.assigning) return false;
      this.assigning = true;
      const product = this.product;
      try {
        const { data } = await axios.post(window.API.POST_SET_PRODUCT_VALUATION(this.shop.id, product.id), { valuation_id: template?.id ?? null, addons: true });
        if (!this.active || product !== this.product) return false;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return false;
        }
        const assigned = data.valuation ?? null;
        Object.assign(product, {
          valuation: assigned,
          valuation_id: assigned?.id ?? null,
          price_input: assigned ? Product.PriceInputType.CUSTOM : Product.PriceInputType.DEFAULT,
        });
        this.preferences = { valuation: {} };
        this.libraryOpen = false;
        if (assigned) this.refreshCount(assigned.id);
        NotificationService.showSuccessAlert(null, this.text(assigned ? 'applied' : 'removed'));
        return true;
      } catch (error) {
        if (this.active) NotificationService.showLaravelError(error);
        return false;
      } finally {
        this.assigning = false;
      }
    },
    async saveTemplate() {
      if (this.workspaceBusy || this.blocked || !this.validDraft) return;
      this.saving = true;
      try {
        if (!this.savedTemplate) {
          const current = this.editing ? this.assigned : null;
          const payload = {
            title: this.title.trim(),
            structure: this.rows.map(row => ({
              ...current?.structure.find(field => field.name === row.name),
              name: row.name,
              title: row.title.trim(),
              type: 'switch',
              pricing: true,
              sum: row.sum,
              lookup: { true: Number(row.value) },
            })),
          };
          const { data } = current
            ? await axios.put(window.API.PUT_EDIT_SHOP_VALUATION(this.shop.id, current.id), payload)
            : await axios.post(window.API.POST_ADD_SHOP_VALUATION(this.shop.id), payload);
          if (!this.active) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          if (current) {
            this.updateTemplate(data.valuation);
            this.editorOpen = false;
            NotificationService.showSuccessAlert(null, this.text('saved'));
            return;
          }
          // A separate assignment can fail after creation. Retry with the saved ID.
          this.savedTemplate = data.valuation;
        }
        if (await this.applyTemplate(this.savedTemplate)) this.editorOpen = false;
      } catch (error) {
        if (this.active) NotificationService.showLaravelError(error);
      } finally {
        this.saving = false;
      }
    },
    updateTemplate(template: Valuation) {
      if (!this.assigned || this.assigned.id !== template.id) return;
      this.product.valuation = template;
      this.preferences = { valuation: {} };
    },
    closeAdvanced(template?: Valuation) {
      if (template) this.updateTemplate(template);
      this.advancedOpen = false;
    },
  },
});
</script>

<style lang="scss" scoped>
.b-product-add-ons {
  min-width: 0;

  &__heading { font-size: 22px; }
  &__template,
  &__price {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  &__template { padding-block-end: 16px; margin-block-end: 20px; border-block-end: 1px solid var(--sd-modern-border); }
  &__identity { flex: 1 1 150px; overflow-wrap: anywhere; }
  &__preview h3 { font-size: 16px; font-weight: 600; }
  &__columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 20px; align-items: start; }
  &__rule { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
  &__preview { min-width: 0; border-radius: 12px; padding: 16px; background: var(--sd-modern-inset); }
  &__variant { display: flex; align-items: center; gap: 10px; margin-block-start: 14px; }
  &__price { justify-content: space-between; }
  &__starting-price { margin-block: 12px 4px; color: var(--sd-modern-muted); font-size: var(--sd-modern-font-small); }
  &__total { margin-block-start: 8px; padding-block-start: 12px; border-block-start: 1px solid var(--sd-modern-border); font-weight: 600; }
  &__table { width: 100%; border-collapse: collapse; }
  &__table :is(th, td) { text-align: start; padding: 10px 12px; border-block-end: 1px solid var(--sd-modern-border); }
  &__table th { font-weight: 500; overflow-wrap: anywhere; }
  &__table tr > :last-child { text-align: end; }
  &__amount { display: inline-flex; gap: 2px; align-items: center; }
  &__dialog { padding: clamp(14px, 3vw, 22px); }
  &__row { min-inline-size: 0; border: 0; border-block-start: 1px solid var(--sd-modern-border); margin-block: 8px 12px; padding: 8px 0 0; }
  &__row legend { color: var(--sd-modern-muted); padding-inline-end: 8px; }
}
</style>
