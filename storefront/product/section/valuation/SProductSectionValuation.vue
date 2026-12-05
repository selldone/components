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
  <div
    v-if="
      structure && preferences_valuation && valuationProduct?.price_input === 'custom'
    "
    :class="{
      '-preview': previewMode,
      's-product-section-valuation--compact-preview': compactPreview,
    }"
    class="s-product-section-valuation pricing-form text-start"
  >
    <u-loading-progress v-if="busy_save"></u-loading-progress>
    <div
      v-for="(item, index) in structure"
      :key="index"
      class="s-product-section-valuation__field"
      :class="{
        's-product-section-valuation__field--next-required':
          next_required_index === index,
      }"
    >
      <label
        v-if="
          compactPreview &&
          (!item.type ||
            item.type === 'number' ||
            (item.type === 'select' && hasOptions(item)))
        "
        :for="`valuation-choice-${$.uid}-${index}`"
        class="s-product-section-valuation__label"
      >
        {{ item.title }}
      </label>
      <v-expand-transition group>
        <!-- Normal -->
        <v-text-field
          v-if="!item.type"
          :id="compactPreview ? `valuation-choice-${$.uid}-${index}` : undefined"
          v-model="preferences_valuation[item.name]"
          :label="compactPreview ? undefined : item.title"
          :density="compactPreview ? 'compact' : undefined"
          :hide-details="compactPreview ? 'auto' : undefined"
          :persistent-placeholder="!!item.placeholder"
          :placeholder="item.placeholder"
          :readonly="readonly || busy_save"
          bg-color="transparent"
          class="s-product-section-valuation__input"
          variant="outlined"
          rounded="lg"
          @blur="debounceSavePreferences()"
          @update:model-value="
            $emit('update:preferences', preferences);
            $forceUpdate();
          "
        >
        </v-text-field>

        <!-- Number -->
        <u-number-input
          v-else-if="item.type === 'number'"
          :id="compactPreview ? `valuation-choice-${$.uid}-${index}` : undefined"
          v-model="preferences_valuation[item.name]"
          :label="compactPreview ? undefined : item.title"
          :dense="compactPreview"
          :hide-details="compactPreview"
          :text-center="!compactPreview"
          :min="0"
          :readonly="readonly || busy_save"
          background-color="transparent"
          :dark="$vuetify.theme.current.dark"
          class="s-product-section-valuation__input"
          variant="outlined"
          rounded="lg"
          @blur="debounceSavePreferences()"
          @update:model-value="$emit('update:preferences', preferences)"
        >
        </u-number-input>

        <!-- Select -->
        <v-select
          v-else-if="item.type === 'select' && hasOptions(item)"
          :id="compactPreview ? `valuation-choice-${$.uid}-${index}` : undefined"
          v-model="preferences_valuation[item.name]"
          :chips="item.multiple"
          :disabled="readonly"
          :items="selectItems(item)"
          :label="compactPreview ? undefined : item.title"
          :density="compactPreview ? 'compact' : undefined"
          :hide-details="compactPreview ? 'auto' : undefined"
          :multiple="item.multiple"
          :persistent-placeholder="compactPreview || !!item.placeholder"
          :placeholder="
            item.placeholder ||
            (compactPreview ? $t('valuation_add.modern.preview_choose_option') : undefined)
          "
          :readonly="readonly || busy_save"
          :return-object="false"
          aria-required="true"
          bg-color="transparent"
          class="s-product-section-valuation__input"
          clearable
          variant="outlined"
          rounded="lg"
          @click:clear="preferences_valuation[item.name] = null"
          @update:model-value="
            $emit('update:preferences', preferences);
            $forceUpdate();
            debounceSavePreferences();
          "
        >
          <template
            v-if="item.option_images && !item.multiple"
            #selection="{ internalItem }"
          >
            <span class="s-product-section-valuation__selection">
              <img
                v-if="internalItem.props.prependAvatar"
                :src="internalItem.props.prependAvatar"
                alt=""
                width="24"
                height="24"
                class="s-product-section-valuation__option-image"
              />
              <span class="v-select__selection-text">
                {{ internalItem.title }}
              </span>
            </span>
          </template>
        </v-select>
        <!-- switch -->
        <u-smart-switch
          v-else-if="item.type === 'switch' && hasOptions(item)"
          v-model="preferences_valuation[item.name]"
          v-bind="switchChoiceVisuals(item)"
          :false-description="item.false_desc"
          :false-disabled="!checkAvailable(`${item.name}-FALSE`)"
          :false-title="
            item.false_title ? item.false_title : $t('global.actions.no')
          "
          :label="item.title"
          :readonly="readonly || busy_save"
          :true-description="item.true_desc"
          :true-disabled="!checkAvailable(`${item.name}-TRUE`)"
          :true-title="
            item.true_title ? item.true_title : $t('global.actions.yes')
          "
          :dark="$vuetify.theme.current.dark"
          :accessible="compactPreview"
          :aria-label="compactPreview ? item.title : undefined"
          :border="compactPreview"
          :class="{ 'sd-modern-smart-select': compactPreview }"
          class="s-product-section-valuation__switch"
          @change="debounceSavePreferences"
          @update:model-value="
            $emit('update:preferences', preferences);
            $forceUpdate();
          "
        >
        </u-smart-switch>
      </v-expand-transition>
    </div>

    <slot></slot>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { FileHelper } from "@selldone/core-js/utils/file/FileHelper.ts";
import USmartSwitch from "../../../../ui/smart/switch/USmartSwitch.vue";
import UNumberInput from "../../../../ui/number/input/UNumberInput.vue";
import { debounce } from "lodash-es";
import { getValuationChoiceImage } from "./getValuationChoiceImage";

export default {
  name: "SProductSectionValuation",
  components: { UNumberInput, USmartSwitch },
  inject: {
    $shop: { default: null },
    $product: { default: null },
  },
  props: {
    currentVariant: {},
    product: Object,
    preferences: {
      required: true,
      type: Object,
    },

    readonly: {
      type: Boolean,
      default: false,
    },

    correspondingBasketItem: {},

    manualSave: Boolean,
    previewMode: Boolean,
    compactPreview: Boolean,
  },

  data: () => ({
    FileHelper: FileHelper,
    busy_delete: null,
    busy_download: null,

    preferences_valuation: {},

    busy_save: false,
  }),

  computed: {
    valuationProduct() {
      return this.product ?? this.$product;
    },
    valuation() {
      return this.valuationProduct?.valuation;
    },

    structure() {
      return this.valuation && this.valuation.structure;
    },

    conditions() {
      return this.valuation && this.valuation.conditions;
    },

    unavailable() {
      return this.conditions && this.conditions.unavailable;
    },

    selected_values() {
      if (!this.preferences_valuation) return [];

      return Object.values(this.preferences_valuation);
    },

    basket() {
      const type = this.valuationProduct?.type;
      return type ? this.getBasket(type) : null;
    },

    next_required_index() {
      if (this.readonly || !this.structure || !this.preferences_valuation)
        return -1;

      // Checkout requires available Select choices; text, numbers and switches are optional.
      return this.structure.findIndex((row) => {
        if (row.type !== "select" || !this.hasOptions(row)) return false;
        const value = this.preferences_valuation[row.name];
        return (
          value === null ||
          value === undefined ||
          value === "" ||
          (Array.isArray(value) && !value.length)
        );
      });
    },
  },

  watch: {
    preferences: {
      handler() {
        this.assignPreferences();
      },
      deep: true,
    },
  },

  created() {
    this.assignPreferences();
  },

  methods: {
    selectItems(item) {
      const options = this.filterSelects(
        item.selects,
        this.preferences_valuation[item.name],
      );
      if (!item.option_images) return options;

      return options.map((value) => {
        const image = getValuationChoiceImage(item, value);
        return image ? { title: value, value, props: { prependAvatar: image } } : value;
      });
    },

    switchChoiceVisuals(item) {
      const trueImage = getValuationChoiceImage(item, true);
      const falseImage = getValuationChoiceImage(item, false);

      return {
        trueImage,
        falseImage,
        trueIcon: trueImage ? undefined : "check",
        falseIcon: falseImage ? undefined : "close",
      };
    },

    hasOptions(item) {
      if (item.type === "select") {
        return this.filterSelects(
          item.selects,
          this.preferences_valuation[item.name],
        ).length;
      } else if (item.type === "switch") {
        return (
          this.checkAvailable(`${item.name}-FALSE`) ||
          this.checkAvailable(`${item.name}-TRUE`)
        );
      }
      return true;
    },

    assignPreferences() {
      this.preferences_valuation = this.preferences.valuation;
    },

    filterSelects(items, ignore_current_val) {
      if (!items) return [];
      if (!this.unavailable || !this.unavailable.length) return items;
      return items.filter(
        (item) => item === ignore_current_val || this.checkAvailable(item),
      );
    },
    checkAvailable(item) {
      if (!this.unavailable || !this.unavailable.length) return true;

      return !this.unavailable.some((unval) => {
        const arr = unval.split(":"); // Extract two side of keys.
        //  console.log('split',arr,'item',item,'selected_values',this.selected_values,  arr.includes(item),this.selected_values.includes(arr[0]) || this.selected_values.includes(arr[1]))
        // Item + previously selected items not be in constraints:
        return (
          //1. Item included in the split array
          arr.includes(item) &&
          //2. Selected items included in the split array
          (this.selected_values.includes(arr[0]) ||
            this.selected_values.includes(arr[1]))
        );
      });
    },

    debounceSavePreferences: debounce(
      function () {
        if (!this.manualSave) this.saveBasketItemPreferences();
      },
      1000,
      { maxWait: 3000, trailing: true },
    ),

    saveBasketItemPreferences() {
      if (this.previewMode || this.readonly || this.busy_save) return;
      const itemId = this.correspondingBasketItem?.id;
      if (!itemId) return;
      const basket = this.basket;
      if (!basket) return;

      this.busy_save = true;

      return axios
        .put(
          window.XAPI.PUT_BASKET_ITEM_PREFERENCES(
            this.$shop.name,
            this.valuationProduct.id,
          ),
          {
            basket_id: basket.id,
            basket_item_id: itemId,
            variant_id: this.currentVariant ? this.currentVariant.id : null,
            ...(this.manualSave && this.correspondingBasketItem.vendor_product_id
              ? { vendor_product_id: this.correspondingBasketItem.vendor_product_id }
              : {}),
            preferences: this.preferences,
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            const currentBasket = this.basket;
            if (currentBasket?.id !== basket.id || (data.item && data.item.id !== itemId)) return false;
            if (data.basket?.id === basket.id && data.bill) {
              // The refreshed basket includes the price and tax of every line.
              this.setBasketBill(data.basket, data.bill);
              if (!data.item) return true; // Repricing removed the selected line.
            } else {
              const savedItem = currentBasket.items.find((item) => item.id === itemId);
              if (!savedItem || !data.item) return false;
              Object.assign(savedItem, data.item);
              if (data.bill) this.setBasketBill(currentBasket, data.bill);
            }

            NotificationService.showSuccessAlert(
              null,
              this.$t("global.basket_item_message.notifications.success"),
            );
            return true;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
            return false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save = false;
          //     this.show = this.fill_percent < 95 || this.forceShow;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-product-section-valuation {
  position: relative;
  width: 100%;
  max-width: 580px;
  min-width: 0;
  margin-block-start: 20px;
  margin-inline: auto;
  padding: 20px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  border-radius: 16px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));

  &__field {
    position: relative;
    min-width: 0;
    margin-block-end: 16px;

    &:last-of-type {
      margin-block-end: 0;
    }

    &:empty {
      display: none;
    }
  }

  &__input {
    margin: 0;
    font-size: 15px;
  }

  &__input :deep(.v-field__input) {
    min-width: 0;
    font-size: 15px;
    font-weight: 400;
  }

  &__selection {
    display: inline-flex;
    min-width: 0;
    align-items: center;
    gap: 6px;
  }

  &__option-image {
    display: block;
    flex-shrink: 0;
    border-radius: 4px;
    object-fit: cover;
  }

  &__switch {
    margin: 0;
  }

  &__switch :deep(h3) {
    margin-block: 0 8px !important;
    font-size: 14px;
    font-weight: 600;
  }

  &__switch :deep(.border-between-vertical > .row-hover) {
    background-color: transparent !important;
  }

  &__field--next-required
    :deep(.v-field:not(.v-field--error) .v-field__outline) {
    --v-field-border-width: 2px;
    --v-field-border-opacity: 1;
    color: rgb(var(--v-theme-primary));
  }

  @media (max-width: 600px) {
    padding: 16px;
  }
}

.s-product-section-valuation--compact-preview {
  max-width: none;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;

  .s-product-section-valuation__field {
    margin-block-end: 13px;

    &:last-of-type {
      margin-block-end: 0;
    }
  }

  .s-product-section-valuation__label {
    display: block;
    margin-block-end: 5px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  .s-product-section-valuation__input :deep(.v-field) {
    font-size: 14px;

    .v-field__input {
      font-size: inherit;
    }
  }
}
</style>
