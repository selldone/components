<template>
  <section class="b-product-add-ons text-start" :aria-labelledby="`product-add-ons-title-${$.uid}`">
    <header class="sd-modern-header">
      <div>
        <h2 :id="`product-add-ons-title-${$.uid}`" class="sd-modern-title-text b-product-add-ons__heading">{{ text('tabs.addon') }}</h2>
      </div>
      <div v-if="!blocked" class="sd-modern-actions">
        <v-btn v-if="assigned" class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" prepend-icon="edit" :disabled="workspaceBusy" @click="openEditor(assigned)">
          {{ text('edit') }}
        </v-btn>
        <template v-else>
          <v-btn class="sd-modern-button" variant="text" prepend-icon="list_alt" :disabled="workspaceBusy" @click="openLibrary">
            {{ text('use_existing') }}
          </v-btn>
          <v-btn class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat" prepend-icon="add" :disabled="workspaceBusy" @click="openEditor(null)">
            {{ text('create') }}
          </v-btn>
        </template>
      </div>
    </header>

    <p v-if="blocked" class="sd-modern-notice mb-4">{{ text('dimension_price') }}</p>
    <template v-if="assigned">
      <div class="sd-modern-widget b-product-add-ons__template">
        <v-avatar class="b-product-add-ons__avatar" rounded="lg" size="48" aria-hidden="true">
          <v-img v-if="formImage" :src="formImage" cover alt="">
            <template #error><v-icon size="20">layers</v-icon></template>
          </v-img>
          <v-icon v-else size="20">layers</v-icon>
        </v-avatar>
        <div class="b-product-add-ons__identity">
          <h3 class="sd-modern-title-text">{{ assigned.title }}</h3>
          <p class="sd-modern-subtitle">{{ assigned.products_count != null && assigned.products_count > 1 ? text('used_by', { count: $n(assigned.products_count) }) : text('used_here') }}</p>
        </div>
        <v-btn v-if="!blocked" class="sd-modern-button" variant="text" color="primary" :disabled="workspaceBusy" @click="openLibrary">
          {{ text('change') }}
        </v-btn>
      </div>

      <div class="b-product-add-ons__columns">
        <b-product-add-ons-structure :key="assigned.id" :form="assigned" :currency="currency" />
        <section class="sd-modern-widget b-product-add-ons__preview" :aria-labelledby="`add-on-preview-${$.uid}`">
          <header class="b-product-add-ons__preview-header">
            <div>
              <h3 :id="`add-on-preview-${$.uid}`">{{ text('preview') }}</h3>
              <p v-if="product.title" class="sd-modern-subtitle">{{ product.title }}</p>
            </div>
            <div v-if="basePrice != null" class="b-product-add-ons__starting-price">
              <span>{{ text('starting_price') }}</span>
              <u-price :amount="basePrice" :currency="currency" />
            </div>
          </header>
          <div v-if="previewVariants.length" class="b-product-add-ons__variant">
            <v-avatar v-if="variant?.image" rounded="lg" size="40" aria-hidden="true">
              <v-img :src="getShopImagePath(variant.image, 128)" alt="" cover />
            </v-avatar>
            <v-select :model-value="variant?.id" :items="previewVariants" item-title="title" item-value="id" :label="text('variant')" variant="outlined" density="compact" hide-details @update:model-value="variantId = $event" />
          </div>
          <s-product-section-valuation
            :key="assigned.id"
            v-model:preferences="preferences"
            :product="product"
            :current-variant="variant"
            :price-for-preferences="priceFor"
            :price-currency="currency"
            compact-preview
            photo-cards
            preview-mode
          />
          <details v-if="previewPrice != null && basePrice != null" class="b-product-add-ons__total">
            <summary>
              <span>{{ text('preview_price') }} <v-icon class="b-product-add-ons__total-arrow" size="15" aria-hidden="true">expand_more</v-icon></span>
              <span class="b-product-add-ons__total-amount" aria-live="polite"><u-price :amount="previewPrice" :currency="currency" /></span>
            </summary>
            <dl class="b-product-add-ons__breakdown">
              <div><dt>{{ text('starting_price') }}</dt><dd><u-price :amount="basePrice" :currency="currency" /></dd></div>
              <div><dt>{{ text('tabs.addon') }}</dt><dd><u-price :amount="previewPrice - basePrice" :currency="currency" /></dd></div>
            </dl>
          </details>
          <p v-else class="sd-modern-subtitle" role="status">{{ text('price_unavailable') }}</p>
        </section>
      </div>
    </template>
    <div v-else-if="!blocked" class="sd-modern-widget">
      <p class="sd-modern-subtitle">{{ text('empty') }}</p>
    </div>

    <v-dialog v-model="libraryOpen" max-width="485" :persistent="workspaceBusy">
      <v-card v-if="libraryOpen" class="b-product-add-ons__dialog text-start">
        <h3 class="sd-modern-title-text">{{ text('library') }}</h3>
        <b-valuation-input v-model="selected" :shop="shop" :label="text('title')" :disabled="workspaceBusy" variant="outlined" class="mt-4" />
        <div class="sd-modern-actions justify-space-between">
          <v-btn class="sd-modern-button" prepend-icon="add" variant="text" :disabled="workspaceBusy" @click="openEditor(null)">{{ text('create') }}</v-btn>
          <v-btn v-if="assigned" class="sd-modern-button" variant="text" :disabled="workspaceBusy" @click="applyTemplate(null)">{{ text('remove') }}</v-btn>
        </div>
        <div class="sd-modern-actions justify-end mt-3">
          <v-btn class="sd-modern-button" variant="text" :disabled="workspaceBusy" @click="libraryOpen = false">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn class="sd-modern-button" color="primary" variant="flat" :disabled="!selected || workspaceBusy" :loading="assigning" @click="applyTemplate(selected)">{{ text('apply') }}</v-btn>
        </div>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editorOpen" fullscreen scrollable transition="dialog-bottom-transition">
      <b-valuation-add
        v-if="editorOpen"
        :shop="shop"
        :product="{ price: product.price, currency: product.currency, price_input: 'custom' }"
        :valuation="editorValuation"
        :modern="modern"
        has-file
        @add="applyCreatedForm"
        @edit="updateTemplate"
        @close="closeEditor"
      />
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
import { withValuationDefaults } from '@selldone/components-vue/storefront/product/section/valuation/withValuationDefaults';
import BProductAddOnsStructure from './BProductAddOnsStructure.vue';

export default defineComponent({
  name: 'BProductAddOns',
  components: { BValuationInput, BValuationAdd, SProductSectionValuation, BProductAddOnsStructure },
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
    editorValuation: null as Valuation | null,
    assigning: false,
    selected: null as Valuation | null,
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
      return this.assigning || this.editorOpen;
    },
    formImage() {
      return this.assigned?.icon_url || (this.assigned?.icon && window.CDN.GET_PUBLIC_FILE_PATH(this.assigned.icon));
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
    assigned: {
      immediate: true,
      handler(form: Valuation | null) {
        this.preferences = { valuation: withValuationDefaults(form?.structure) };
      },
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
    openEditor(valuation: Valuation | null) {
      this.libraryOpen = false;
      this.editorValuation = valuation;
      this.editorOpen = true;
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
    async applyCreatedForm(form: Valuation) {
      this.editorOpen = false;
      this.selected = form;
      if (!(await this.applyTemplate(form)) && this.active) this.libraryOpen = true;
    },
    updateTemplate(form: Valuation) {
      if (this.assigned?.id !== form.id) return;
      this.product.valuation = { ...this.assigned, ...form };
    },
    closeEditor(saved?: Valuation) {
      this.editorOpen = false;
      if (!saved) return;
      // The form can already exist when its image upload is still incomplete.
      if (this.editorValuation) {
        this.updateTemplate(saved);
      } else {
        this.selected = saved;
        this.libraryOpen = true;
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-product-add-ons {
  min-width: 0;
  container: add-ons / inline-size;

  &__heading { font-size: 22px; }
  &__template.sd-modern-widget {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 13px;
    padding: 15px 19px;
    margin-block-end: 14px;
    border-radius: 13px;
  }
  &__avatar { flex: 0 0 auto; border-radius: 12px !important; color: var(--sd-modern-muted); background: var(--sd-modern-inset); }
  &__identity { flex: 1 1 150px; overflow-wrap: anywhere; }
  &__identity h3 { font-size: 16px; line-height: 21px; font-weight: 600; }
  &__identity p, &__preview-header p { margin-block: 2px 0; font-size: 12px; line-height: 18px; }
  &__columns { display: grid; grid-template-columns: minmax(184px, .76fr) minmax(0, 1.8fr); gap: 14px; align-items: start; }
  &__preview.sd-modern-widget { min-width: 0; padding: clamp(15px, 2.4cqi, 24px); border-radius: 14px; }
  &__preview-header { display: flex; gap: 12px; align-items: start; justify-content: space-between; margin-block-end: 17px; padding-block-end: 16px; border-block-end: 1px solid var(--sd-modern-border); }
  &__preview-header h3 { font-size: 20px; line-height: 25px; letter-spacing: -.025em; font-weight: 600; }
  &__preview-header > div { min-width: 0; overflow-wrap: anywhere; }
  &__starting-price { display: grid; justify-items: end; flex-shrink: 0; font-size: 16px; font-variant-numeric: tabular-nums; }
  &__starting-price > span:first-child { font-size: 12px; color: var(--sd-modern-muted); }
  &__variant { display: flex; align-items: center; gap: 10px; margin-block-end: 14px; }
  &__total { margin-block-start: 17px; padding-block-start: 12px; border-block-start: 1px solid var(--sd-modern-border); }
  &__total summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; font-size: 14px; font-weight: 600; list-style: none; cursor: pointer; }
  &__total summary::-webkit-details-marker { display: none; }
  &__total summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  &__total-arrow { color: var(--sd-modern-muted); }
  &__total[open] &__total-arrow { transform: rotate(180deg); }
  &__total-amount { font-size: 22px; line-height: 28px; font-variant-numeric: tabular-nums; }
  &__breakdown { margin: 0; }
  &__breakdown > div { display: flex; justify-content: space-between; gap: 12px; margin-block-start: 5px; font-size: 12px; color: var(--sd-modern-muted); }
  &__breakdown dd { margin: 0; }
  &__dialog { padding: clamp(14px, 3vw, 22px); }
  @container add-ons (max-width: 640px) {
    &__columns { grid-template-columns: minmax(0, 1fr); }
  }
  @container add-ons (max-width: 410px) {
    &__template.sd-modern-widget { padding: 12px; gap: 2px 10px; }
    &__template > .v-btn { margin-inline-start: 58px; }
  }
  @media (pointer: coarse) { &__total summary { min-height: 44px; } }
}
</style>
