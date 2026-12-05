<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <v-btn
    :color="modern ? undefined : modelValue ? '#222' : '#aaa'"
    :variant="modern ? 'outlined' : modelValue ? 'elevated' : 'outlined'"
    :class="modern ? ['b-inventory-option', { '-selected': modelValue }] : 'm-1 tnt'"
    :disabled="disabled"
    :aria-label="modern ? $t(GetVariantNameByCode(variantCode, product)) : undefined"
    :aria-pressed="!!modelValue"
    :aria-describedby="modern && modelValue && items?.length ? `inventory-option-values-${$.uid}` : undefined"
    @click="!disabled && $emit('update:modelValue', !modelValue)"
    :min-height="modern ? 58 : 52"
    :style="{ order: GetVariantOrderIndexByCode(variantCode, product) }"
  >
    <v-icon
      :start="!modern"
      :size="modern ? 16 : undefined"
      :class="{ 'b-inventory-option__icon': modern }"
      aria-hidden="true"
    >
      {{ GetVariantIconByCode(variantCode, product) }}
    </v-icon>
    <span class="text-start d-block" :class="{ 'b-inventory-option__content': modern }">
      <span class="d-block" :class="{ 'b-inventory-option__name': modern }">
        {{ $t(GetVariantNameByCode(variantCode, product)) }}
      </span>
      <span
        v-if="items?.length && (!modern || modelValue)"
        :id="modern ? `inventory-option-values-${$.uid}` : undefined"
        :class="modern ? 'b-inventory-option__values' : 'mt-1 d-flex flex-wrap align-center lhn'"
        :style="modern ? undefined : 'font-size: 8px; max-width: 140px'"
      >
        <!-- color -->
        <template v-if="variantCode === 'color'">
          <u-color-circle
            v-for="it in items.limit(max)"
            :color="it"
            :key="it"
            :size="modern ? 14 : 10"
            :class="{ 'b-inventory-option__swatch': modern }"
            border-less
            :style="{
              order: GetVariantValueIndexCode(variantCode, product, it),
              marginInlineEnd: modern ? undefined : '2px',
              border: modern ? undefined : 'solid 1px #fff',
            }"
          ></u-color-circle>
        </template>

        <!-- Others -->
        <template v-else>
          <span
            v-for="(it, index) in items.limit(max)"
            :key="it"
            :class="{ 'b-inventory-option__value': modern }"
            :style="{
              order: GetVariantValueIndexCode(variantCode, product, it),
              marginInlineEnd: modern ? undefined : '3px',
            }"
          >
            <u-variant-asset-image
              :size="modern ? 16 : 10"
              :value="it"
            ></u-variant-asset-image>
            <span>{{ it.removeVariantAsset() }}</span><span v-if="index !== items.length - 1 && !modern">,</span>
          </span>
        </template>
        <v-icon v-if="items.length > max" :class="{ 'b-inventory-option__overflow': modern }" :size="modern ? 12 : 10">more_horiz</v-icon>
      </span>
    </span>
    <span v-if="modern" class="b-inventory-option__state" aria-hidden="true">
      {{ $t(modelValue ? 'b_product_inventory.options_on' : 'b_product_inventory.options_off') }}
      <span class="b-inventory-option__switch"></span>
    </span>
  </v-btn>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import UColorCircle from "@selldone/components-vue/ui/color/circle/UColorCircle.vue";
import UVariantAssetImage from "@selldone/components-vue/ui/variant/asset/image/UVariantAssetImage.vue";
import {
  GetVariantIconByCode,
  GetVariantNameByCode,
  GetVariantOrderIndexByCode,
  GetVariantValueIndexCode,
} from "@selldone/core-js/enums/product/ProductVariants.ts";

export default defineComponent({
  name: "BProductVariantsOptionButton",
  components: { UVariantAssetImage, UColorCircle },
  emits: ["update:modelValue"],
  props: {
    modern: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    modelValue: {},

    variantCode: {
      type: String,
      required: true,
    },

    product: {
      type: Object,
      required: true,
    },

    max: {
      type: Number,
      default: 4,
    },
  },
  data() {
    return {
      GetVariantNameByCode: GetVariantNameByCode,
      GetVariantIconByCode: GetVariantIconByCode,
      GetVariantOrderIndexByCode: GetVariantOrderIndexByCode,
      GetVariantValueIndexCode: GetVariantValueIndexCode,
    };
  },

  computed: {
    product_variants() {
      return this.product.product_variants;
    },
    items() {
      return (
        this.product_variants?.length &&
        this.product_variants
          .map((i) => i[this.variantCode])
          .filter((i) => !!i)
          .unique()
      );
    },
  },
});
</script>

<style scoped lang="scss">
.b-inventory-option {
  --b-option-muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .66));
  --b-option-surface: rgb(var(--v-theme-surface));
  --b-option-accent: rgb(var(--v-theme-primary));
  --b-option-border: var(--sd-modern-border, rgba(var(--v-theme-on-surface), .12));
  min-inline-size: 0;
  inline-size: 100%;
  block-size: auto;
  padding: 7px 9px;
  border: 1px solid var(--b-option-border);
  border-radius: 9px;
  color: rgb(var(--v-theme-on-surface));
  background: var(--b-option-surface);
  text-transform: none;
  letter-spacing: normal;
  font-size: 13px;
  font-weight: 400;

  &.-selected {
    background: color-mix(in srgb, var(--b-option-accent) 6%, var(--b-option-surface));
    border-color: color-mix(in srgb, var(--b-option-accent) 25%, var(--b-option-border));
  }

  &:focus-visible { outline: 2px solid var(--b-option-accent); outline-offset: 2px; }

  :deep(.v-btn__content) {
    inline-size: 100%;
    min-inline-size: 0;
    justify-content: flex-start;
    gap: 7px;
    white-space: normal;
  }

  &__icon { flex: 0 0 24px; color: var(--b-option-muted); }
  &__content { min-inline-size: 0; flex: 1; }
  &__name { font-weight: 570; line-height: 18px; overflow-wrap: anywhere; }
  &__values {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin-block-start: 2px;
    font-size: 12px;
    line-height: 16px;
    color: var(--b-option-muted);
  }

  &__value {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    max-inline-size: 100%;
    padding-inline: 5px;
    border-radius: 4px;
    background: var(--b-option-surface);
    overflow-wrap: anywhere;
  }
  &__value > span { min-inline-size: 0; }
  &__swatch { flex: none; border: 1px solid var(--b-option-surface); }
  &__overflow { flex: none; order: 1000; }

  &__state { display: inline-flex; align-items: center; gap: 7px; flex: none; color: var(--b-option-muted); font-size: 12px; }
  &__switch {
    position: relative;
    flex: none;
    inline-size: 30px;
    block-size: 18px;
    border: 1px solid var(--b-option-muted);
    border-radius: 20px;
    background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), .025));

    &::before {
      content: '';
      position: absolute;
      inset-block-start: 2px;
      inset-inline-start: 2px;
      inline-size: 12px;
      block-size: 12px;
      border-radius: 50%;
      background: var(--b-option-muted);
    }
  }

  &.-selected &__switch {
    border-color: var(--b-option-accent);
    background: var(--b-option-accent);

    &::before {
      inset-inline-start: auto;
      inset-inline-end: 2px;
      background: rgb(var(--v-theme-on-primary));
    }
  }
}
</style>
