<template>
  <section class="b-product-inventory-mode text-start" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`" class="sd-modern-title-text">{{ $t('b_product_inventory.stock_mode.title') }}</h2>
    <p class="sd-modern-subtitle">{{ $t('b_product_inventory.stock_mode.subtitle') }}</p>
    <div class="b-product-inventory-mode__cards">
      <button
        v-for="option in modes"
        :key="option"
        :ref="`${option}Card`"
        type="button"
        class="b-product-inventory-mode__card"
        :aria-labelledby="`${id}-${option}-label`"
        :aria-describedby="`${id}-${option}-description`"
        :aria-pressed="mode === option"
        :aria-haspopup="option === 'single' && mode === 'variants' && savedVariants.length ? 'dialog' : undefined"
        :disabled="disabled || busy || (option === 'single' && disableSingle)"
        @click="select(option)"
      >
        <span class="sd-modern-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <path v-if="option === 'single'" d="M12 2.75 21 7.5v9l-9 4.75-9-4.75v-9l9-4.75ZM3 7.5l9 4.75 9-4.75M12 12.25v9M7.5 5.125l9 4.75V13" />
            <g v-else>
              <path d="M12 2.75 16.25 5v4.5L12 11.75 7.75 9.5V5L12 2.75ZM7.75 5 12 7.25 16.25 5M12 7.25v4.5" />
              <path d="M6 11.75 10.25 14v4.5L6 20.75l-4.25-2.25V14L6 11.75ZM1.75 14 6 16.25 10.25 14M6 16.25v4.5" />
              <path d="M18 11.75 22.25 14v4.5L18 20.75l-4.25-2.25V14L18 11.75ZM13.75 14 18 16.25 22.25 14M18 16.25v4.5" />
            </g>
          </svg>
        </span>
        <span class="b-product-inventory-mode__copy">
          <strong :id="`${id}-${option}-label`">{{ $t(`b_product_inventory.stock_mode.${option}`) }}</strong>
          <span :id="`${id}-${option}-description`" class="sd-modern-subtitle">{{ $t(`b_product_inventory.stock_mode.${option}_hint`) }}</span>
        </span>
        <span class="b-product-inventory-mode__indicator" aria-hidden="true" />
      </button>
    </div>

    <v-dialog
      :model-value="dialog"
      :persistent="busy"
      :aria-labelledby="`${id}-confirm-title`"
      :aria-describedby="`${id}-confirm-description`"
      max-width="460"
      @update:model-value="!$event && closeDialog()"
      @after-enter="$refs.confirmationField?.focus?.()"
      @after-leave="restoreFocus"
    >
      <v-card v-if="dialog" class="b-product-inventory-mode__dialog text-start" rounded="xl">
        <form @submit.prevent="convert">
          <v-card-text class="b-product-inventory-mode__dialog-fields">
            <v-icon icon="warning_amber" color="error" aria-hidden="true" />
            <h2 :id="`${id}-confirm-title`" class="sd-modern-title-text">{{ $t('b_product_inventory.stock_mode.confirm_title') }}</h2>
            <p :id="`${id}-confirm-description`" class="sd-modern-subtitle">
              {{ $t('b_product_inventory.stock_mode.confirm_description', { count: $n(variantIds.length) }, variantIds.length) }}
            </p>
            <v-text-field
              v-model="quantity"
              :label="$t('b_product_inventory.stock_mode.starting_quantity')"
              :hint="$t('b_product_inventory.stock_mode.suggested_quantity')"
              :error-messages="parsedQuantity === null ? [$t(product.unit_float ? 'b_product_inventory.stock_mode.invalid_decimal' : 'b_product_inventory.stock_mode.invalid_whole')] : []"
              :inputmode="product.unit_float ? 'decimal' : 'numeric'"
              :disabled="busy"
              variant="outlined"
              persistent-hint
              required
            />
            <v-text-field
              ref="confirmationField"
              v-model="confirmation"
              :label="$t('b_product_inventory.stock_mode.type_confirmation', { word: 'DELETE' })"
              :disabled="busy"
              variant="outlined"
              dir="ltr"
              autocomplete="off"
              autocapitalize="off"
              :spellcheck="false"
              hide-details
              required
            />
            <p v-if="error" class="sd-modern-subtitle" role="alert">{{ error }}</p>
          </v-card-text>
          <v-card-actions class="b-product-inventory-mode__dialog-actions">
            <v-btn class="sd-modern-button" type="button" variant="text" :disabled="busy" @click="closeDialog">
              {{ $t('global.actions.cancel') }}
            </v-btn>
            <v-btn class="sd-modern-button sd-modern-button--danger" type="submit" variant="flat" :disabled="!canConvert" :loading="busy">
              {{ $t('b_product_inventory.stock_mode.confirm_action') }}
            </v-btn>
          </v-card-actions>
        </form>
      </v-card>
    </v-dialog>
  </section>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { NumberHelper } from '@selldone/core-js/helper/number/NumberHelper';
import type { Product } from '@selldone/core-js/models/shop/product/product.model';
import type { ProductVariant } from '@selldone/core-js/models/shop/product/product_variant.model';

type InventoryMode = 'single' | 'variants';

export default defineComponent({
  name: 'BProductInventoryMode',
  props: {
    product: { type: Object as PropType<Product>, required: true },
    mode: { type: String as PropType<InventoryMode>, required: true },
    variants: { type: Array as PropType<ProductVariant[]>, required: true },
    busy: Boolean,
    disabled: Boolean,
    disableSingle: Boolean,
    error: String,
  },
  emits: ['select-variants', 'select-single', 'dialog-open', 'convert'],
  data: () => ({
    modes: ['single', 'variants'] as InventoryMode[],
    dialog: false,
    quantity: '',
    confirmation: '',
    variantIds: [] as number[],
  }),
  computed: {
    id(): string {
      return `product-inventory-mode-${this.$.uid}`;
    },
    savedVariants(): ProductVariant[] {
      return this.variants.filter(variant => !variant.deleted_at);
    },
    parsedQuantity(): number | null {
      const value = NumberHelper.toEnglishDigits(this.quantity.trim()).replace('٫', '.');
      const pattern = this.product.unit_float ? /^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/ : /^\d+$/;
      const quantity = Number(value);
      return pattern.test(value) && Number.isFinite(quantity) ? quantity : null;
    },
    canConvert(): boolean {
      return this.dialog && !this.busy && !this.disabled && !this.disableSingle &&
        this.mode === 'variants' && this.confirmation === 'DELETE' && this.parsedQuantity !== null;
    },
  },
  watch: {
    mode(value) {
      if (value === 'single') this.dialog = false;
    },
    'product.id'() {
      this.dialog = false;
    },
  },
  methods: {
    select(mode: InventoryMode) {
      if (this.busy || this.disabled || mode === this.mode) return;
      if (mode === 'variants') {
        this.$emit('select-variants');
        return;
      }
      if (this.disableSingle) return;
      if (!this.savedVariants.length) {
        this.$emit('select-single');
        return;
      }

      const suggestedStock = this.savedVariants.reduce((sum, variant) => sum + Number(variant.quantity ?? 0), 0);
      this.quantity = String(Number(suggestedStock.toFixed(this.product.unit_float ? 3 : 0)));
      this.variantIds = this.savedVariants.map(variant => variant.id);
      this.confirmation = '';
      this.$emit('dialog-open');
      this.dialog = true;
    },
    closeDialog() {
      if (!this.busy) this.dialog = false;
    },
    restoreFocus() {
      const cards = this.$refs.singleCard as HTMLButtonElement[] | undefined;
      cards?.[0]?.focus({ preventScroll: true });
    },
    convert() {
      if (!this.canConvert) return;
      this.$emit('convert', { quantity: this.parsedQuantity, variant_ids: [...this.variantIds], confirmation: this.confirmation });
    },
  },
});
</script>

<style lang="scss" scoped>
.b-product-inventory-mode {
  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 272px), 1fr));
    gap: 12px;
    margin-block-start: 12px;
  }

  &__card {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 12px;
    padding: 14px;
    border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.14));
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    text-align: start;

    &:disabled { opacity: 0.55; }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
    &:hover:not(:disabled) { border-color: rgb(var(--v-theme-primary)); }
    &[aria-pressed='true'] {
      border-color: rgb(var(--v-theme-primary));
      background: color-mix(in srgb, rgb(var(--v-theme-primary)) 6%, rgb(var(--v-theme-surface)));

      .sd-modern-icon { color: rgb(var(--v-theme-primary)); background: rgb(var(--v-theme-surface)); }
      .b-product-inventory-mode__indicator { border: 4px solid rgb(var(--v-theme-primary)); }
    }
  }

  &__copy {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    strong { display: block; font-size: 15px; font-weight: 600; }
  }

  &__indicator {
    flex: 0 0 15px;
    height: 15px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.6);
    border-radius: 50%;
  }

  &__dialog { --sd-modern-muted: rgba(var(--v-theme-on-surface), 0.66); }
  &__dialog-fields { display: grid; gap: 12px; }
  &__dialog-actions { justify-content: flex-end; flex-wrap: wrap; padding-inline: 16px; }
}
</style>
