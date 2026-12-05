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
  <div v-if="modern" class="b-product-variant-value-input">
    <div v-if="detailsLayout && variantCode !== 'color'" class="b-product-variant-value-input__label-row">
      <label
        :id="`${optionId}-label`"
        :for="optionId"
        class="b-product-variant-value-input__label"
      >{{ name }}</label>
      <bdi
        :id="`${optionId}-count`"
        class="b-product-variant-value-input__count"
        :class="{ 'b-product-variant-value-input__count--visible': optionFocused }"
      >{{ optionTextLength }} / {{ optionTextLimit }}</bdi>
    </div>
    <div v-if="variantCode === 'color' && detailsLayout" class="b-product-variant-value-input__details">
      <label
        :id="`${optionId}-label`"
        :for="optionId"
        class="b-product-variant-value-input__label"
      >{{ $t("global.variants.color") }}</label>
      <button
        :id="optionId"
        ref="detailsColorButton"
        class="b-product-variant-value-input__selection"
        type="button"
        :aria-labelledby="`${optionId}-label ${optionId}-selection`"
        :aria-expanded="color_dialog"
        aria-haspopup="dialog"
        :disabled="disabled"
        @click="openDetailsColor"
      >
        <u-color-circle v-if="modelValue" :color="modelValue" :size="26" aria-hidden="true" />
        <v-icon v-else size="22" aria-hidden="true">palette</v-icon>
        <span :id="`${optionId}-selection`" class="b-product-variant-value-input__selection-text">
          <strong v-if="modelValue"><u-color-name :color="modelValue" /></strong>
          <span v-else>{{ $t("b_product_inventory.editor.choose_color") }}</span>
          <small v-if="modelValue"><bdi dir="ltr">{{ modelValue }}</bdi></small>
        </span>
        <v-icon size="18" aria-hidden="true">expand_more</v-icon>
      </button>
    </div>
    <v-text-field
      v-else-if="variantCode === 'color'"
      :model-value="modelValue"
      @update:model-value="(value) => $emit('update:modelValue', value)"
      :counter="32"
      :disabled="disabled"
      :label="name"
      class="sd-modern-underlined-field b-product-variant-value-input__color-field"
      messages=" "
      required
      variant="underlined"
      @blur="validateColor"
    >
      <template #append-inner>
        <v-btn
          icon
          variant="text"
          class="sd-modern-icon-button sd-modern-input-action"
          :disabled="disabled"
          :aria-label="$t('b_product_inventory.editor.choose_color')"
          @click="color_dialog = true"
        >
          <u-color-circle :color="modelValue" :size="22" />
          <v-tooltip
            activator="parent"
            location="top"
            content-class="sd-modern-tooltip text-start"
            >{{ $t("b_product_inventory.editor.choose_color") }}</v-tooltip
          >
        </v-btn>
      </template>
      <template #message>
        <u-color-name v-if="modelValue" :color="modelValue" />
      </template>
    </v-text-field>

    <v-combobox
      v-else-if="items?.length"
      :id="detailsLayout ? optionId : undefined"
      :model-value="optionValue"
      @update:model-value="updateOption"
      @update:focused="setOptionFocus"
      :counter="detailsLayout ? undefined : optionTextLimit"
      :hide-details="detailsLayout ? 'auto' : undefined"
      v-bind="optionCountDescription"
      :error-messages="optionError || undefined"
      :disabled="disabled"
      :label="detailsLayout ? undefined : name"
      :items="items"
      :class="detailsLayout ? 'b-product-variant-value-input__option' : 'sd-modern-underlined-field'"
      :density="detailsLayout ? 'comfortable' : undefined"
      required
      :variant="detailsLayout ? 'outlined' : 'underlined'"
    >
      <template #prepend-inner>
        <u-variant-asset-image
          v-if="modelValue"
          :size="26"
          :value="modelValue"
        />
      </template>
      <template #append-inner>
        <b-product-graphical-assets-selector
          modern
          :disabled="disabled"
          @select="selectGraphic"
        />
        <v-btn
          v-if="optionGraphic"
          icon
          variant="text"
          class="sd-modern-icon-button sd-modern-input-action"
          :disabled="disabled"
          :aria-label="$t('b_product_inventory.editor.remove_graphic')"
          @click.stop="removeGraphic"
        >
          <v-icon size="18" aria-hidden="true">close</v-icon>
          <v-tooltip
            activator="parent"
            location="top"
            content-class="sd-modern-tooltip text-start"
          >{{ $t("b_product_inventory.editor.remove_graphic") }}</v-tooltip>
        </v-btn>
      </template>
    </v-combobox>

    <v-text-field
      v-else
      :id="detailsLayout ? optionId : undefined"
      :model-value="optionValue"
      @update:model-value="updateOption"
      @update:focused="setOptionFocus"
      :counter="detailsLayout ? undefined : optionTextLimit"
      :hide-details="detailsLayout ? 'auto' : undefined"
      v-bind="optionCountDescription"
      :error-messages="optionError || undefined"
      :disabled="disabled"
      :label="detailsLayout ? undefined : name"
      :class="detailsLayout ? 'b-product-variant-value-input__option' : 'sd-modern-underlined-field'"
      :density="detailsLayout ? 'comfortable' : undefined"
      required
      :variant="detailsLayout ? 'outlined' : 'underlined'"
    >
      <template #prepend-inner>
        <u-variant-asset-image
          v-if="modelValue"
          :size="26"
          :value="modelValue"
        />
      </template>
      <template #append-inner>
        <b-product-graphical-assets-selector
          modern
          :disabled="disabled"
          @select="selectGraphic"
        />
        <v-btn
          v-if="optionGraphic"
          icon
          variant="text"
          class="sd-modern-icon-button sd-modern-input-action"
          :disabled="disabled"
          :aria-label="$t('b_product_inventory.editor.remove_graphic')"
          @click.stop="removeGraphic"
        >
          <v-icon size="18" aria-hidden="true">close</v-icon>
          <v-tooltip
            activator="parent"
            location="top"
            content-class="sd-modern-tooltip text-start"
          >{{ $t("b_product_inventory.editor.remove_graphic") }}</v-tooltip>
        </v-btn>
      </template>
    </v-text-field>

    <v-dialog
      v-if="variantCode === 'color'"
      v-model="color_dialog"
      :fullscreen="$vuetify.display.xs"
      :aria-label="detailsLayout ? $t('b_product_inventory.editor.color_codes') : undefined"
      max-width="560"
      scrollable
      @after-leave="restoreColorFocus"
    >
      <v-card
        class="sd-modern-widget b-product-variant-value-input__palette text-start"
        :class="{ 'b-product-variant-value-input__palette--details': detailsLayout }"
        :theme="USER()?.preferences?.dark ? 'dark' : 'light'"
      >
        <header class="b-product-variant-value-input__palette-header">
          <h2>{{ $t(detailsLayout ? "b_product_inventory.editor.color_codes" : "b_product_inventory.editor.choose_color") }}</h2>
          <v-btn
            icon
            variant="text"
            class="sd-modern-icon-button"
            :aria-label="$t('global.actions.close')"
            @click="color_dialog = false"
          >
            <v-icon>close</v-icon>
            <v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("global.actions.close") }}</v-tooltip
            >
          </v-btn>
        </header>
        <v-card-text>
          <div v-if="detailsLayout" class="b-product-variant-value-input__color-selection">
            <v-switch
              :model-value="multipleColors"
              :label="$t('b_product_inventory.editor.multiple_colors')"
              :disabled="disabled"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="setMultipleColors"
            />
            <div class="b-product-variant-value-input__chips" role="group" :aria-label="$t('b_product_inventory.editor.selected_colors')">
              <button
                v-for="(code, index) in selectedColors" :key="index"
                type="button"
                :aria-label="$t('b_product_inventory.editor.remove_color', { color: code })"
                :disabled="disabled"
                @click="removeDetailsColor(index)"
              >
                <u-color-circle :color="code" :size="16" aria-hidden="true" />
                <bdi dir="ltr">{{ code }}</bdi>
                <v-icon size="16" aria-hidden="true">close</v-icon>
              </button>
            </div>
          </div>
          <div class="b-product-variant-value-input__colors">
            <v-btn
              v-for="item in show_all_colors ? colors : colors.limit(22)"
              :key="item"
              :icon="!detailsLayout"
              variant="text"
              class="b-product-variant-value-input__color no-inv"
              :disabled="disabled"
              :aria-label="GetNameOfColor(item) || item"
              :aria-pressed="detailsLayout ? selectedColorIndex(item) >= 0 : modelValue === item"
              @click="selectColor(item)"
            >
              <u-color-circle :color="item" :size="24" />
              <span v-if="detailsLayout">{{ GetNameOfColor(item) || item }}</span>
              <v-tooltip
                activator="parent"
                location="top"
                content-class="sd-modern-tooltip text-start"
                >{{ GetNameOfColor(item) }} · {{ item }}</v-tooltip
              >
            </v-btn>
          </div>
          <div class="b-product-variant-value-input__palette-actions">
            <v-btn
              v-if="!show_all_colors"
              variant="text"
              class="sd-modern-button sd-modern-button--inline"
              :disabled="disabled"
              @click="show_all_colors = true"
              >{{ $t("global.actions.show_all") }}</v-btn
            >
            <u-color-plate-name
              :disabled="disabled"
              :title="$t('b_product_inventory.editor.choose_color')"
              :button-text="$t('b_product_inventory.editor.color_palette')"
              :search-label="$t('b_product_inventory.editor.search_colors')"
              :close-text="$t('global.actions.close')"
              @select="selectColor"
            />
          </div>
          <div v-if="detailsLayout" class="b-product-variant-value-input__hex">
            <v-text-field
              ref="detailsHex"
              :model-value="hexColor"
              :label="$t('b_product_inventory.editor.hex_code')"
              :disabled="disabled"
              :error-messages="detailsColorMessage"
              placeholder="#C2185B"
              autocomplete="off"
              variant="outlined"
              density="comfortable"
              @update:model-value="setHexColor"
              @keydown.enter.prevent.stop="addHexColor"
            />
            <v-btn
              type="button"
              class="sd-modern-button"
              variant="outlined"
              prepend-icon="add"
              :disabled="disabled || !hexColor.trim()"
              @click="addHexColor"
            >{{ $t("b_product_inventory.editor.add_color") }}</v-btn>
          </div>
        </v-card-text>
        <v-card-actions v-if="detailsLayout" class="b-product-variant-value-input__details-actions">
          <v-btn type="button" class="sd-modern-button" variant="text" @click="color_dialog = false">
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            type="button"
            class="sd-modern-button sd-modern-button--primary"
            color="primary"
            variant="flat"
            :disabled="disabled || !!colorSelectionError"
            @click="applyDetailsColors"
          >{{ $t("b_product_inventory.editor.apply_colors") }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>

  <!-- ━━━━━━━━━━━━━━ Color ━━━━━━━━━━━━━━ -->
  <div v-else-if="variantCode === 'color'">
    <v-text-field
      :model-value="modelValue"
      @update:model-value="(v) => $emit('update:modelValue', v)"
      :counter="32"
      :disabled="disabled"
      :label="name"
      :prepend-inner-icon="icon"
      required
      variant="underlined"
      @blur="validateColor"
    >
      <template v-slot:append-inner>
        <div class="d-flex align-center">
          <u-color-name
            :color="modelValue"
            class="x-small mx-1 min-width-75"
          ></u-color-name>
          <u-color-circle :color="modelValue"></u-color-circle>
        </div>
      </template>
    </v-text-field>

    <div v-if="!disabled" class="text-center">
      <v-expand-transition group>
        <v-btn
          v-for="item in show_all_colors ? colors : colors.limit(22)"
          :key="item"
          :title="GetNameOfColor(item)"
          class="mx-1 color-button-ball no-inv"
          icon
          size="32"
          variant="text"
          @click="$emit('update:modelValue', item)"
        >
          <u-color-circle :color="item" :size="20" class="circle-border m-1">
          </u-color-circle>
        </v-btn>
      </v-expand-transition>

      <v-btn
        v-if="!show_all_colors"
        class="m-1 tnt"
        color="primary"
        variant="text"
        @click="show_all_colors = true"
        >{{ $t("global.actions.show_all") }}...
      </v-btn>

      <u-color-plate-name
        @select="(v) => $emit('update:modelValue', v)"
      ></u-color-plate-name>
    </div>
  </div>
  <!-- ━━━━━━━━━━━━━━ Other > With suggested items in property set ━━━━━━━━━━━━━━ -->

  <v-combobox
    v-else-if="items?.length"
    :model-value="modelValue"
    @update:model-value="(v) => $emit('update:modelValue', v)"
    :counter="21"
    :disabled="disabled"
    :label="name"
    :prepend-inner-icon="icon"
    class="input-variant"
    messages=" "
    required
    variant="underlined"
    :items="items"
  >
    <template v-if="modelValue" v-slot:append-inner>
      <u-variant-asset-image
        :size="24"
        :value="modelValue"
      ></u-variant-asset-image>
    </template>

    <template v-slot:message>
      <b-product-graphical-assets-selector
        @select="(v) => $emit('update:modelValue', v)"
      ></b-product-graphical-assets-selector>
    </template>
  </v-combobox>
  <!-- ━━━━━━━━━━━━━━ Other > Default ━━━━━━━━━━━━━━ -->
  <v-text-field
    v-else
    :model-value="modelValue"
    @update:model-value="(v) => $emit('update:modelValue', v)"
    :counter="21"
    :disabled="disabled"
    :label="name"
    :prepend-inner-icon="icon"
    class="input-variant"
    messages=" "
    required
    variant="underlined"
  >
    <template v-if="modelValue" v-slot:append-inner>
      <u-variant-asset-image
        :size="24"
        :value="modelValue"
      ></u-variant-asset-image>
    </template>

    <template v-slot:message>
      <b-product-graphical-assets-selector
        @select="(v) => $emit('update:modelValue', v)"
      ></b-product-graphical-assets-selector>
    </template>
  </v-text-field>
</template>

<script lang="ts">
import { defineComponent, useId } from "vue";
import UColorName from "@selldone/components-vue/ui/color/name/UColorName.vue";
import UColorCircle from "@selldone/components-vue/ui/color/circle/UColorCircle.vue";
import {
  GetVariantDefaultValuesByCode,
  GetVariantIconByCode,
  GetVariantNameByCode,
  ProductVariants,
} from "@selldone/core-js/enums/product/ProductVariants.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import VariantColorsSet from "@selldone/core-js/helper/color/VariantColorsSet.ts";
import { GetNameOfColor } from "@selldone/core-js/helper/color/ColorHelper.ts";
import BProductGraphicalAssetsSelector from "@selldone/components-vue/backoffice/product/graphical-assets/selector/BProductGraphicalAssetsSelector.vue";
import UVariantAssetImage from "@selldone/components-vue/ui/variant/asset/image/UVariantAssetImage.vue";
import UColorPlateName from "@selldone/components-vue/ui/color/plate-name/UColorPlateName.vue";

const colorLimit = 32;
const optionLimit = 21;
const hexPattern = /^#(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i;
const assetPattern = /\{[^{}]+\}/;

export default defineComponent({
  name: "BProductVariantValueInput",
  components: {
    UColorPlateName,
    UVariantAssetImage,
    BProductGraphicalAssetsSelector,
    UColorCircle,
    UColorName,
  },
  inject: ["$product"],
  emits: ["update:modelValue"],
  props: {
    modern: { type: Boolean, default: false },
    detailsLayout: { type: Boolean, default: false },
    modelValue: {},
    variantCode: {
      type: String,
      required: true,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup() {
    return { optionId: useId() };
  },

  data() {
    return {
      GetNameOfColor: GetNameOfColor,
      ProductVariants: ProductVariants,
      colors: VariantColorsSet,

      show_all_colors: false,
      color_dialog: false,
      selectedColors: [] as string[],
      multipleColors: true,
      hexColor: "",
      hexError: "",
      optionLimit,
      optionError: "",
      optionFocused: false,
    };
  },

  computed: {
    name() {
      return this.$t(GetVariantNameByCode(this.variantCode, this.$product));
    },
    icon() {
      return GetVariantIconByCode(this.variantCode, this.$product);
    },

    items() {
      return GetVariantDefaultValuesByCode(this.variantCode, this.$product);
    },
    optionGraphic() {
      return this.detailsLayout && typeof this.modelValue === "string"
        ? this.modelValue.match(assetPattern)?.[0]
        : undefined;
    },
    optionValue() {
      if (!this.optionGraphic) return this.modelValue;
      const text = String(this.modelValue).replace(this.optionGraphic, "").trim();
      if (this.variantCode === "weight") return text;
      if (this.optionFocused) return this.modelValue;
      return text || this.optionGraphic.slice(1, -1).replace(/[-_]+/g, " ").trim();
    },
    optionTextLimit() {
      return this.variantCode === "weight" && this.optionGraphic
        ? Math.max(0, optionLimit - [...this.optionGraphic].length)
        : optionLimit;
    },
    optionTextLength() {
      return [...String(this.optionValue ?? "")].length;
    },
    optionCountDescription() {
      return this.detailsLayout && !this.optionError
        ? { "aria-describedby": `${this.optionId}-count` }
        : {};
    },
    colorSelectionError() {
      if (this.selectedColors.some(value => !hexPattern.test(value))) return "invalid_color_code";
      if (this.selectedColors.join("/").length > colorLimit) return "color_limit";
      return "";
    },
    detailsColorMessage() {
      const error = this.hexError || this.colorSelectionError;
      return error ? this.$t("b_product_inventory.editor." + error, { limit: colorLimit }) : "";
    },
  },

  watch: {
    disabled(value) {
      if (value) this.color_dialog = false;
    },
  },

  methods: {
    selectColor(value) {
      if (this.disabled) return;
      if (this.detailsLayout) {
        this.toggleDetailsColor(value);
        return;
      }
      this.$emit("update:modelValue", value);
      this.color_dialog = false;
    },
    openDetailsColor() {
      if (this.disabled) return;
      this.selectedColors = String(this.modelValue || "").split("/").map(value => value.trim()).filter(Boolean);
      this.multipleColors = true;
      this.hexColor = "";
      this.hexError = "";
      this.show_all_colors = false;
      this.color_dialog = true;
    },
    restoreColorFocus() {
      if (this.detailsLayout && !this.disabled) {
        (this.$refs.detailsColorButton as HTMLElement | undefined)?.focus({ preventScroll: true });
      }
    },
    selectedColorIndex(value: string) {
      return this.selectedColors.findIndex(color => color.toUpperCase() === value.toUpperCase());
    },
    setMultipleColors(value: boolean | null) {
      if (this.disabled) return;
      this.multipleColors = !!value;
      if (!this.multipleColors) this.selectedColors = this.selectedColors.slice(0, 1);
      this.hexError = "";
    },
    removeDetailsColor(index: number) {
      if (this.disabled) return;
      this.selectedColors.splice(index, 1);
      this.hexError = "";
      this.$nextTick(() => (this.$refs.detailsHex as { focus?: () => void } | undefined)?.focus?.());
    },
    toggleDetailsColor(value: string) {
      this.hexError = "";
      const index = this.selectedColorIndex(value);
      if (index >= 0) this.selectedColors.splice(index, 1);
      else this.stageColor(value);
    },
    stageColor(value: string) {
      const selected = this.multipleColors ? [...this.selectedColors, value] : [value];
      if (selected.join("/").length > colorLimit) {
        this.hexError = "color_limit";
        return false;
      }
      this.selectedColors = selected;
      return true;
    },
    setHexColor(value: string | null) {
      this.hexColor = value || "";
      this.hexError = "";
    },
    addHexColor() {
      if (this.disabled || !this.hexColor.trim()) return;
      const value = "#" + this.hexColor.trim().replace(/^#/, "").toUpperCase();
      if (!hexPattern.test(value)) {
        this.hexError = "invalid_color_code";
        return;
      }
      if (this.selectedColorIndex(value) >= 0 || this.stageColor(value)) this.setHexColor("");
    },
    applyDetailsColors() {
      if (this.disabled || this.colorSelectionError) return;
      this.$emit("update:modelValue", this.selectedColors.join("/"));
      this.color_dialog = false;
    },
    setOptionFocus(focused: boolean) {
      if (this.detailsLayout) this.optionFocused = focused;
    },
    updateOption(value) {
      if (!this.detailsLayout) {
        this.$emit("update:modelValue", value);
        return;
      }
      if (this.disabled) return;
      // The resting caption is display text. A blur must not replace the asset token with it.
      if (!this.optionFocused && this.optionGraphic && value === this.optionValue) return;
      const encoded = this.variantCode === "weight" && this.optionGraphic && !assetPattern.test(value || "")
        ? `${value ?? ""}${this.optionGraphic}`
        : value;
      this.optionError = typeof encoded === "string" && [...encoded].length > optionLimit
        ? this.$t("b_product_inventory.editor.option_value_limit", { limit: optionLimit })
        : "";
      this.$emit("update:modelValue", encoded);
    },
    selectGraphic(value: string) {
      if (this.detailsLayout && this.disabled) return;
      const encoded = this.detailsLayout && this.variantCode === "weight"
        ? this.optionGraphic ? String(this.modelValue).replace(this.optionGraphic, value) : `${this.modelValue ?? ""}${value}`
        : value;
      if (this.detailsLayout && [...encoded].length > optionLimit) {
        this.optionError = this.$t("b_product_inventory.editor.option_value_limit", { limit: optionLimit });
        return;
      }
      this.optionError = "";
      this.$emit("update:modelValue", encoded);
    },
    removeGraphic() {
      if (this.disabled || !this.optionGraphic) return;
      this.optionError = "";
      this.$emit("update:modelValue", String(this.modelValue).replace(this.optionGraphic, "").trim());
    },
    validateColor() {
      if (this.disabled || !this.modelValue) return;
      const valid = String(this.modelValue)
        .split("/")
        .every((value) => hexPattern.test(value.trim()));
      if (!valid)
        NotificationService.showErrorAlert(
          null,
          this.$t("b_product_inventory.editor.invalid_color"),
        );
    },
  },
});
</script>

<style scoped lang="scss">
.b-product-variant-value-input {
  min-width: 0;

  &__details {
    display: grid;
    gap: var(--variant-details-label-gap, 5px);
  }

  &__label {
    display: block;
    color: rgb(var(--v-theme-on-surface));
    font-size: 12px;
    font-weight: 550;
    line-height: 18px;
  }

  &__label-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  &__count {
    flex: none;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .68));
    font-size: 11px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
    visibility: hidden;

    &--visible {
      visibility: visible;
    }
  }

  &__selection {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    min-block-size: var(--variant-details-field-height, 48px);
    padding: 5px 9px;
    border: 1px solid rgba(var(--v-theme-on-surface), .17);
    border-radius: 8px;
    color: rgb(var(--v-theme-on-surface));
    text-align: start;

    &:disabled {
      opacity: var(--v-disabled-opacity);
    }

    &:hover:not(:disabled) {
      border-color: rgba(var(--v-theme-on-surface), .52);
    }
  }

  &__selection-text {
    display: grid;
    flex: 1 1 auto;
    min-inline-size: 0;
    font-size: 13px;
    line-height: 18px;
    overflow-wrap: anywhere;

    strong {
      font-weight: 600;
    }

    small {
      color: rgba(var(--v-theme-on-surface), .68);
      font-size: 11px;
      line-height: 16px;
    }
  }

  &__selection, &__chips button {
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }

  &__color-field :deep(input) {
    direction: ltr;
    text-align: start;
  }

  &__palette.v-card {
    padding: 0;
    border-radius: 16px;
    color: rgb(var(--v-theme-on-surface));
  }

  &__palette-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 20px 24px 12px;

    h2 {
      margin: 0;
      font-size: 16px;
      line-height: 24px;
      font-weight: 500;
    }
  }

  &__color-selection {
    display: grid;
    gap: 6px;
    margin-block-end: 10px;
  }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-block-size: 34px;
      padding: 4px 8px;
      border: 1px solid rgba(var(--v-theme-on-surface), .13);
      border-radius: 8px;
      font-size: 12px;
    }
  }

  &__colors {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
    gap: 8px;
  }

  &__color.v-btn {
    width: 44px;
    height: 44px;
    min-width: 44px;
    margin-inline: auto;
  }

  &__palette-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 20px;
    font-size: 13px;
    line-height: 20px;
  }

  &__palette--details {
    .b-product-variant-value-input__colors {
      grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr));
      gap: 6px;
    }

    .b-product-variant-value-input__color.v-btn {
      inline-size: 100%;
      justify-content: flex-start;
      padding-inline: 8px;
      border: 1px solid rgba(var(--v-theme-on-surface), .13);
      border-radius: 8px;
      font-size: 12px;
      text-align: start;
      text-transform: none;

      &[aria-pressed="true"] {
        border-color: rgb(var(--v-theme-primary));
        background: rgba(var(--v-theme-primary), .07);
      }

      :deep(.v-btn__content) {
        gap: 7px;
        white-space: normal;
      }
    }
  }

  &__option {
    margin-block-start: var(--variant-details-label-gap, 5px);

    :deep(.v-field) {
      --v-input-control-height: var(--variant-details-field-height, 48px);
      border-radius: 8px;
    }

    :deep(.sd-modern-input-action-host + .sd-modern-input-action) {
      margin-inline-start: 4px;
    }
  }

  &__hex {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 6px 8px;
    margin-block-start: 12px;

    .v-input {
      flex: 1 1 170px;
      min-inline-size: 0;
    }

    :deep(input) {
      direction: ltr;
      text-align: start;
    }
  }

  &__details-actions {
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 24px 16px;
    border-block-start: 1px solid rgba(var(--v-theme-on-surface), .13);
  }
}

@media (max-width: 600px) {
  .b-product-variant-value-input__palette.v-card {
    border-radius: 0;
  }
}

@media (pointer: coarse) {
  .b-product-variant-value-input__chips button {
    min-block-size: 44px;
  }
}
</style>
