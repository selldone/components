<!--
  - Copyright (c) 2023. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<template>
  <div>
    <div v-if="stepper" class="s-basket-count" :aria-busy="loading || loadingDelete || pending">
      <v-btn v-if="hasDelete" icon variant="text" size="small" class="s-basket-count__remove"
        :loading="loadingDelete" :disabled="loading || pending"
        :aria-label="$t('global.commons.remove_item')" @click.stop="$emit('click:delete')">
        <X :size="16" :stroke-width="1.75" aria-hidden="true" />
      </v-btn>
      <div class="s-basket-count__stepper" role="group" :aria-label="$t('global.commons.count')">
        <v-btn icon variant="text" size="small"
          :disabled="stepperDisabled || modelValue <= smallestQuantity"
          :aria-label="$t('global.service.cart.decrease_quantity')"
          @click.stop="submitQuantity(Number(modelValue) - 1)">
          <Minus :size="14" :stroke-width="1.75" aria-hidden="true" />
        </v-btn>
        <input
          :value="modelValue" :inputmode="decimal ? 'decimal' : 'numeric'"
          :aria-label="unit ? $t('global.commons.count') + ' (' + unit + ')' : $t('global.commons.count')"
          :disabled="stepperDisabled" :size="Math.max(1, String(modelValue).length)"
          @change="(event) => { submitQuantity(event.target.value); event.target.value = modelValue }"
          @keydown.enter.prevent="$event.target.blur()"
        />
        <small v-if="unit" class="s-basket-count__unit">{{ unit }}</small>
        <v-btn icon variant="text" size="small"
          :disabled="stepperDisabled || modelValue >= max"
          :aria-label="$t('global.service.cart.increase_quantity')"
          @click.stop="submitQuantity(Number(modelValue) + 1)">
          <Plus :size="14" :stroke-width="1.75" aria-hidden="true" />
        </v-btn>
      </div>
    </div>

    <div v-else :class="{ 's-basket-count-picker': hasDelete }">
      <v-btn v-if="hasDelete" icon flat rounded="0" class="s-basket-count-picker__remove"
        :color="backgroundColor" :loading="loadingDelete" :disabled="loading || pending"
        :aria-label="$t('global.commons.remove_item')" :title="$t('global.commons.remove_item')"
        @click.stop="$emit('click:delete')">
        <X :size="16" :stroke-width="1.75" aria-hidden="true" />
      </v-btn>
      <v-combobox
        ref="self"
        v-model:search="search"
        :bg-color="backgroundColor"
        :color="color"
        :custom-filter="() => true"
        :density="dense ? 'compact' : undefined"
        :disabled="disabled || loadingDelete"
        :flat="flat"
        :items="items"
        :label="$t('global.commons.count')"
        :loading="loading"
        :model-value="modelValue"
        :placeholder="$t('global.commons.count')"
        :readonly="loadingDelete"
        :rounded="hasDelete ? 0 : rounded"
        :theme="dark ? 'dark' : 'light'"
        :variant="variant ? variant : filled ? 'filled' : solo ? 'solo' : 'underlined'"
        :menu-icon="hasDelete ? ChevronDown : undefined"
        :inputmode="decimal ? 'decimal' : 'numeric'"
        :size="hasDelete ? 1 : undefined"
        :item-title="(it) => it === 0 ? $t('global.commons.remove_item') : it"
        class="s--shop-basket-item-count-select"
        hide-details
        @blur="focus = false"
        @focus="focus = true"
        @update:model-value="selectQuantity"
        @keydown.enter="$refs.self.blur()"
      >
        <template #item="{ internalItem: item, props }">
          <v-list-item v-bind="props" class="text-start">
            <template #title>
              <template v-if="item.raw">
                <b>{{ item.raw }}</b>
                <small class="ms-1">{{ unit || $t('global.commons.count_unit') }}</small>
              </template>
              <template v-else>{{ $t('global.commons.remove_item') }}</template>
            </template>
          </v-list-item>
        </template>

        <template #selection="{ internalItem: item }">
          <span v-if="item.raw && !focus" class="s-basket-count-value single-line" :class="{ 'center-view': noUnit }">
            {{ item.raw }}
            <small v-if="!noUnit">{{ unit || $t('global.commons.count_unit') }}</small>
          </span>
        </template>
        <template v-if="hasDelete" #append-item>
          <v-list-item :title="$t('global.commons.custom')" @click="openCustomQuantity" />
        </template>
      </v-combobox>
    </div>

    <v-dialog v-if="hasDelete && !stepper" v-model="customOpen" max-width="320"
      :aria-label="$t('global.commons.quantity')" @after-leave="$refs.self?.focus()">
      <v-card rounded="lg" class="pa-4">
        <form @submit.prevent="applyCustomQuantity">
          <v-text-field v-model="customQuantity" :label="$t('global.commons.quantity')" :suffix="unit"
            :hint="max != null ? min + ' – ' + max : undefined" persistent-hint
            :inputmode="decimal ? 'decimal' : 'numeric'" autofocus density="compact" variant="outlined" />
          <v-card-actions class="pa-0 pt-3 justify-end">
            <v-btn variant="text" @click="customOpen = false">{{ $t('global.actions.cancel') }}</v-btn>
            <v-btn type="submit" variant="tonal" :disabled="!validCustomQuantity">{{ $t('global.actions.apply') }}</v-btn>
          </v-card-actions>
        </form>
      </v-card>
    </v-dialog>

    <b v-if="showStockWarning && max != null && modelValue > max" class="small text-red text-start d-block py-1">
      <v-icon class="me-1" size="14">warning</v-icon>
      {{ $t("global.commons.not_in_stock") }}
    </b>
  </div>
</template>

<script lang="ts">
import { NumberHelper } from "@selldone/core-js/helper/number/NumberHelper";
import { ChevronDown, Minus, Plus, X } from "@lucide/vue";

export default {
  name: "SShopBasketItemCountSelect",
  components: { Minus, Plus, X },
  setup: () => ({ ChevronDown }),
  emits: ["change", "update:modelValue", "click:delete"],
  props: {
    modelValue: {},
    stepper: Boolean,
    pending: Boolean,
    showStockWarning: { type: Boolean, default: true },

    min: {
      default: 0,
    },
    max: {},
    loading: {},
    noUnit: {
      type: Boolean,
      default: false,
    },
    unit: {},
    disabled: {
      type: Boolean,
      default: false,
    },
    hasDelete: {
      type: Boolean,
      default: false,
    },
    loadingDelete: { type: Boolean },

    color: {},
    backgroundColor: {},
    dark: {
      type: Boolean,
      default: false,
    },
    filled: {
      type: Boolean,
      default: false,
    },
    solo: {
      type: Boolean,
      default: false,
    },
    variant: {},
    flat: {
      type: Boolean,
      default: false,
    },
    dense: {
      type: Boolean,
      default: false,
    },
    rounded: {},
    decimal: {
      type: Number,
      default: 0, // Default to 0 decimal places
    },

  },
  data: () => {
    return {
      focus: false,
      search: null,
      customOpen: false,
      customQuantity: "",
    };
  },

  computed: {
    validCustomQuantity() {
      if (!this.customQuantity.trim() || this.disabled || this.loading || this.loadingDelete || this.pending) return false;
      const count = NumberHelper.toEnglishNumber(this.customQuantity);
      return Number.isFinite(count) && count === this.correctValue(count);
    },
    smallestQuantity() {
      return Math.max(Number(this.min) || 0, this.decimal ? 10 ** -this.decimal : 1);
    },
    stepperDisabled() {
      return this.disabled || this.loading || this.loadingDelete || this.pending || this.max < this.smallestQuantity;
    },
    items() {
      let N = Math.min(this.max, 20);

      let multi = 1;
      if (this.min >= 10) multi = 10;
      if (this.min >= 100) multi = 100;
      if (this.min >= 1000) multi = 1000;

      let foo = [];
      for (let i = 0; i <= N && i * multi + this.min <= this.max; i++) {
        foo.push(i * multi + this.min);
      }
      return foo;
    },
  },

  methods: {
    selectQuantity(value) {
      const count = NumberHelper.toEnglishNumber(String(value ?? ''));
      if (value != null && String(value).trim() && Number.isFinite(count)) {
        const quantity = this.correctValue(count);
        this.$emit('change', quantity);
        this.$emit('update:modelValue', quantity);
      }
      this.$refs.self.blur();
    },
    openCustomQuantity() {
      this.$refs.self.blur();
      this.customQuantity = String(this.modelValue);
      this.customOpen = true;
    },
    applyCustomQuantity() {
      if (!this.validCustomQuantity) return;
      this.customOpen = false;
      this.selectQuantity(this.customQuantity);
    },
    submitQuantity(value) {
      if (this.stepperDisabled || !String(value).trim()) return;
      const count = NumberHelper.toEnglishNumber(String(value));
      if (!Number.isFinite(count)) return;
      const quantity = Math.max(this.smallestQuantity, this.correctValue(count));
      if (quantity === Number(this.modelValue)) return;
      this.$emit('change', quantity);
    },
    correctValue(val) {
      let out = NumberHelper.toEnglishFloat(val, this.decimal);
      if (out > this.max) out = this.max;
      if (out < this.min) out = this.min;

      // Format the output to the correct number of decimal places
      return out;
    },
  },
};
</script>

<style lang="scss">
.s-basket-count {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;

  &__stepper {
    display: inline-flex;
    align-items: center;
    max-inline-size: 100%;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 7px;
    gap: 3px;

    .v-btn { inline-size: 28px; block-size: 32px; border-radius: 6px; }

    input {
      min-inline-size: 1.15ch;
      max-inline-size: 9ch;
      block-size: 32px;
      text-align: center;
      color: inherit;
      font: inherit;
      font-size: .9375rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
    }

    input:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
  }

  &__unit {
    white-space: normal;
    overflow-wrap: anywhere;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
    font-size: .6875rem;
    line-height: 1.2;
  }
  &__remove.v-btn { inline-size: 32px; block-size: 32px; }
}

.s--shop-basket-item-count-select {
  .center-view { display: block; text-align: center; inline-size: 100%; }
}

.s-basket-count-picker {
  display: inline-flex;
  align-items: stretch;
  max-inline-size: 100%;
  min-block-size: 44px;
  overflow: hidden;
  border-radius: 7px;
  vertical-align: middle;

  &:focus-within { outline: 2px solid currentColor; outline-offset: 2px; }

  .s-basket-count-picker__remove {
    flex: none;
    inline-size: 36px;
    block-size: auto;
    border-inline-end: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  }
  .s--shop-basket-item-count-select {
    flex: 1 1 auto;
    min-inline-size: min(100px, 100%);
    max-inline-size: 100%;
    font-variant-numeric: tabular-nums;
  }
  .v-field {
    --v-input-control-height: 44px;
    --v-field-padding-start: 10px;
    --v-field-padding-end: 6px;
    --v-field-padding-after: 6px;
    font: inherit;
    font-size: .875rem;
  }
  .lucide-chevron-down { inline-size: 14px; block-size: 14px; stroke-width: 1.75; }
  // When the selection is shown, only its text should contribute to the picker's intrinsic width.
  .v-field:not(.v-field--focused) input { inline-size: 0; }
  .s-basket-count-value {
    display: inline-flex;
    align-items: baseline;
    gap: 3px;
    max-inline-size: 100%;
    font-size: .9375rem;
    font-weight: 650;
    line-height: 1.15;
  }
  .s-basket-count-value small {
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: .6875rem;
    font-weight: 550;
  }
}

@media (pointer: coarse) {
  .s-basket-count .v-btn, .s-basket-count input { min-inline-size: 44px; block-size: 44px; }
  .s-basket-count input, .s-basket-count-picker input { font-size: 1rem; }
  .s-basket-count-picker .s-basket-count-picker__remove { inline-size: 44px; }
}
</style>
