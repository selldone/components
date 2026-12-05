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
      's-product-section-valuation--photo-cards': photoCards,
    }"
    class="s-product-section-valuation pricing-form text-start"
  >
    <u-loading-progress v-if="busy_save"></u-loading-progress>
    <template v-for="(item, index) in structure" :key="item.name">
      <button
        v-if="index === extraFieldsStart"
        type="button"
        class="valuation-more"
        :aria-expanded="extrasOpen"
        :aria-controls="structure.slice(index).map((_, i) => `valuation-field-${$.uid}-${index + i}`).join(' ')"
        @click="extrasOpen = !extrasOpen"
      >
        {{ $t('global.commons.more_options') }}
        <v-icon :icon="extrasOpen ? 'expand_less' : 'expand_more'" size="18" aria-hidden="true" />
      </button>
    <div
      v-show="extraFieldsStart < 0 || index < extraFieldsStart || extrasOpen"
      :id="`valuation-field-${$.uid}-${index}`"
      class="s-product-section-valuation__field"
      :class="{
        's-product-section-valuation__field--next-required':
          next_required_index === index,
      }"
    >
      <label
        v-if="
          separateLabels && !cardGroups[index] &&
          (!item.type ||
            item.type === 'number' ||
            (item.type === 'select' && hasOptions(item)))
        "
        :for="`valuation-choice-${$.uid}-${index}`"
        class="s-product-section-valuation__label"
      >
        {{ item.title }}
        <small v-if="photoCards">{{ $t(item.type === 'select' ? 'global.commons.required' : 'global.commons.optional') }}</small>
      </label>
      <fieldset v-if="cardGroups[index]" class="valuation-choices" :aria-label="item.title" :disabled="readonly || busy_save">
        <legend>
          <span>{{ item.title }}</span>
          <span class="valuation-choices__meta">
            <button v-if="preferences_valuation[item.name] != null && !readonly"
                    type="button" class="valuation-choices__clear" :disabled="busy_save" @click="setChoice(item, null)">
              {{ $t('global.actions.clear') }}
            </button>
            <small>{{ $t(item.type === 'select' ? 'global.commons.required' : 'global.commons.optional') }}</small>
          </span>
        </legend>
        <div class="valuation-choices__grid" :class="{
          'valuation-choices__grid--switch': item.type === 'switch',
          'valuation-choices__grid--plain': item.type === 'select' && !cardGroups[index].pictured,
        }">
          <label
            v-for="choice in cardGroups[index].choices"
            :key="String(choice.value)"
            class="valuation-choice"
            :class="{ 'valuation-choice--disabled': choice.disabled, 'valuation-choice--selected': choice.selected }"
          >
            <input
              type="radio"
              :name="`valuation-option-${$.uid}-${index}`"
              :checked="choice.selected"
              :disabled="choice.disabled"
              :required="item.type === 'select' && !readonly"
              :value="choice.value"
              @change="setChoice(item, choice.value)"
            />
            <span v-if="choice.image || (cardGroups[index].pictured && item.type === 'select')" class="valuation-choice__media">
              <img v-if="choice.image" :key="choice.image" :src="choice.image" alt="" loading="lazy" @error="$event.target.hidden = true" />
            </span>
            <span class="valuation-choice__body">
              <strong>{{ choice.title }}</strong>
              <span v-if="choice.description" class="valuation-choice__detail">{{ choice.description }}</span>
              <span v-if="choice.delta !== null" class="valuation-choice__price">
                <template v-if="choice.delta === 0">{{ $t('global.valuation_choices.included') }}</template>
                <bdi v-else dir="ltr">{{ choice.delta > 0 ? '+' : '−' }}<u-price :amount="Math.abs(choice.delta)" :currency="priceCurrency" /></bdi>
              </span>
            </span>
            <span class="valuation-choice__radio" aria-hidden="true"></span>
          </label>
        </div>
      </fieldset>
      <v-expand-transition v-else group>
        <!-- Normal -->
        <v-text-field
          v-if="!item.type"
          :id="separateLabels ? `valuation-choice-${$.uid}-${index}` : undefined"
          v-model="preferences_valuation[item.name]"
          :label="separateLabels ? undefined : item.title"
          :density="separateLabels ? 'compact' : undefined"
          :hide-details="separateLabels ? 'auto' : undefined"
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
        <div v-else-if="item.type === 'number'" :class="{ 'valuation-number': photoCards }">
          <div :class="{ 'valuation-number__stepper': photoCards }">
            <button v-if="photoCards" type="button" :aria-label="$t('global.valuation_choices.decrease', { field: item.title })"
                    :disabled="readonly || busy_save || !(preferences_valuation[item.name] > 0)" @click="stepNumber(item, -1)">
              <v-icon icon="remove" size="16" aria-hidden="true" />
            </button>
            <u-number-input
              :id="separateLabels ? `valuation-choice-${$.uid}-${index}` : undefined"
              v-model="preferences_valuation[item.name]"
              :label="separateLabels ? undefined : item.title"
              :dense="separateLabels"
              :hide-details="separateLabels"
              :text-center="photoCards || !separateLabels"
              :min="0"
              :readonly="readonly || busy_save"
              background-color="transparent"
              :dark="$vuetify.theme.current.dark"
              class="s-product-section-valuation__input"
              :variant="photoCards ? 'plain' : 'outlined'"
              rounded="lg"
              @blur="debounceSavePreferences()"
              @update:model-value="$emit('update:preferences', preferences)"
            />
            <button v-if="photoCards" type="button" :aria-label="$t('global.valuation_choices.increase', { field: item.title })"
                    :disabled="readonly || busy_save" @click="stepNumber(item, 1)">
              <v-icon icon="add" size="16" aria-hidden="true" />
            </button>
          </div>
          <small v-if="numberUnitPrices[index] != null" class="valuation-number__rate">
            <u-price :amount="numberUnitPrices[index]" :currency="priceCurrency" /> / {{ $t('global.commons.unit') }}
          </small>
        </div>

        <!-- Select -->
        <v-select
          v-else-if="item.type === 'select' && hasOptions(item)"
          :id="separateLabels ? `valuation-choice-${$.uid}-${index}` : undefined"
          v-model="preferences_valuation[item.name]"
          :chips="item.multiple"
          :disabled="readonly"
          :items="selectItems(item)"
          :label="separateLabels ? undefined : item.title"
          :density="separateLabels ? 'compact' : undefined"
          :hide-details="separateLabels ? 'auto' : undefined"
          :multiple="item.multiple"
          :persistent-placeholder="separateLabels || !!item.placeholder"
          :placeholder="
            item.placeholder ||
            (photoCards ? $t('global.valuation_choices.choose_option') : compactPreview ? $t('valuation_add.modern.preview_choose_option') : undefined)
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
    </template>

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
    photoCards: Boolean,
    priceForPreferences: Function,
    priceCurrency: String,
  },

  data: () => ({
    FileHelper: FileHelper,
    busy_delete: null,
    busy_download: null,

    preferences_valuation: {},

    busy_save: false,
    extrasOpen: false,
  }),

  computed: {
    separateLabels() {
      return this.compactPreview || this.photoCards;
    },
    extraFieldsStart() {
      if (!this.photoCards || !this.structure?.length) return -1;
      // Only fold optional trailing fields. A merchant's interleaved field order is meaningful.
      let start = this.structure.length;
      while (start && (!this.structure[start - 1].type || this.structure[start - 1].type === "number")) start--;
      return start > 0 && start < this.structure.length ? start : -1;
    },
    cardGroups() {
      if (!this.photoCards || !this.preferences_valuation) return [];
      return (this.structure || []).map((item) => this.cardGroup(item));
    },
    numberUnitPrices() {
      if (!this.photoCards || !this.priceForPreferences || !this.priceCurrency) return [];
      return (this.structure || []).map(item => {
        if (item.type !== "number" || !item.pricing || !item.factor) return null;
        const zero = this.priceWithChoice(item, 0), one = this.priceWithChoice(item, 1);
        return Number.isFinite(zero) && Number.isFinite(one) ? one - zero : null;
      });
    },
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

      if (this.valuationProduct?.type !== "PHYSICAL") return Object.values(this.preferences_valuation);
      // Physical checkout compares named switch states and select values only.
      return (this.structure || []).flatMap((row) => {
        const value = this.preferences_valuation[row.name];
        if (row.type === "select" && value != null && value !== "") return (Array.isArray(value) ? value : [value]).map(String);
        if (row.type !== "switch") return [];
        if ([true, 1, "1", "true"].includes(value)) return [row.name + "-TRUE"];
        if ([false, 0, "0", "false"].includes(value)) return [row.name + "-FALSE"];
        return [];
      });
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
    stepNumber(item, step) {
      const current = Number(this.preferences_valuation[item.name] || 0);
      if (Number.isFinite(current)) this.setChoice(item, Math.max(0, current + step));
    },
    priceWithChoice(item, value) {
      return this.priceForPreferences?.({ ...this.preferences, valuation: { ...this.preferences_valuation, [item.name]: value } });
    },
    cardGroup(item) {
      const isSwitch = item.type === "switch";
      if (!isSwitch && (item.type !== "select" || item.multiple || !item.selects?.length || item.selects.length > 6)) return null;
      const values = isSwitch ? [false, true] : this.filterSelects(item.selects, this.preferences_valuation[item.name]);
      if (!values.length) return null;
      const pictured = !isSwitch && values.some(value => getValuationChoiceImage(item, value));
      if (!isSwitch && !pictured && !item.pricing) return null;

      const before = item.pricing && this.priceCurrency ? this.priceWithChoice(item, null) : null;
      const choices = values.map(value => {
        const after = Number.isFinite(before) ? this.priceWithChoice(item, value) : null;
        const side = String(value);
        const condition = isSwitch ? item.name + (value ? "-TRUE" : "-FALSE") : value;
        return {
          value,
          selected: isSwitch ? this.selected_values.includes(condition) : this.preferences_valuation[item.name] === value,
          title: isSwitch ? item[side + "_title"] || this.$t(value ? "global.actions.yes" : "global.actions.no") : value,
          description: isSwitch ? item[side + "_desc"] : null,
          image: getValuationChoiceImage(item, value),
          disabled: isSwitch && !this.checkAvailable(condition),
          delta: !item.pricing ? 0 : Number.isFinite(after) ? after - before : null,
        };
      });
      return choices.every(choice => choice.disabled) ? null : { pictured, choices };
    },
    setChoice(item, value) {
      if (this.readonly || this.busy_save) return;
      this.preferences_valuation[item.name] = value;
      this.$emit("update:preferences", this.preferences);
      this.debounceSavePreferences();
    },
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

      return !this.unavailable.some((pair) => {
        if (typeof pair !== "string") return false;
        const [left, right] = pair.split(":");
        return (String(item) === left && this.selected_values.includes(right)) ||
          (String(item) === right && this.selected_values.includes(left));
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

.s-product-section-valuation--compact-preview,
.s-product-section-valuation--photo-cards {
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

.s-product-section-valuation--photo-cards {
  container-type: inline-size;
  --choice-border: rgba(var(--v-theme-on-surface), .15);
  --choice-muted: rgba(var(--v-theme-on-surface), .68);
  margin: 0;
  color: inherit;
  .s-product-section-valuation__field { margin-block-end: 17px; }
  .s-product-section-valuation__label,
  .valuation-choices legend {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 0;
    margin-block-end: 8px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.45;
  }
  .s-product-section-valuation__label small, .valuation-choices legend small {
    flex-shrink: 0;
    color: var(--choice-muted);
    font-size: 12px;
    font-weight: 400;
  }
  .s-product-section-valuation__field--next-required .valuation-choices__grid {
    outline: 1.5px solid rgb(var(--v-theme-primary));
    outline-offset: 3px;
  }
  .valuation-more, .valuation-choices__clear {
    font-family: inherit;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  .valuation-more {
    display: flex;
    justify-content: space-between;
    align-items: center;
    inline-size: 100%;
    min-height: 44px;
    padding-inline: 1px;
    border-block-start: 1px solid var(--choice-border);
    font-size: 13px;
    text-align: start;
    font-weight: 550;
  }
  .valuation-choices__clear {
    padding-inline: 4px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
  }
  .valuation-number__stepper {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--choice-border);
    border-radius: 8px;
    button {
      width: 38px;
      min-height: 38px;
      border-radius: 7px;
      &:disabled { opacity: .44; }
      &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); }
    }
    .s-product-section-valuation__input { width: 64px; min-width: 0; }
    :deep(.v-field__input) { min-height: 38px; padding: 0; text-align: center; }
  }
  .valuation-number__rate {
    display: block;
    margin-block-start: 5px;
    color: var(--choice-muted);
    font-size: 12px;
  }
}
.valuation-choices {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  &__meta { display: flex; flex-shrink: 0; align-items: baseline; gap: 6px; }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 94px), 1fr));
    gap: 7px;
    border-radius: 9px;
    @container (min-width: 362px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    &:has(> :only-child) { grid-template-columns: minmax(0, 1fr); }
    &:has(> :nth-child(2):last-child), &--switch { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    &--plain { grid-template-columns: repeat(auto-fit, minmax(min(100%, 110px), 1fr)); }
  }
}
.valuation-choice {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 44px;
  overflow: hidden;
  border: 1px solid var(--choice-border);
  border-radius: 9px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  cursor: pointer;
  &:hover:not(:has(input:disabled)) { border-color: rgb(var(--v-theme-primary)); }
  &:has(input:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  &--disabled { opacity: .58; cursor: default; }
  &--selected {
    border-color: rgb(var(--v-theme-primary));
    box-shadow: inset 0 0 0 1px rgb(var(--v-theme-primary));
    background: color-mix(in srgb, rgb(var(--v-theme-primary)) 6%, rgb(var(--v-theme-surface)));
  }
  &__radio {
    position: absolute;
    inset-inline-end: 7px;
    inset-block-start: 7px;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    border: 1px solid var(--choice-muted);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
  }
  &--selected &__radio {
    border: 4px solid rgb(var(--v-theme-surface));
    outline: 1px solid rgb(var(--v-theme-primary));
    background: rgb(var(--v-theme-primary));
  }
  &__media {
    display: block;
    overflow: hidden;
    width: 100%;
    aspect-ratio: 1.42;
    background: rgba(var(--v-theme-on-surface), .045);
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    img[hidden] { display: none; }
  }
  &__body {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 8px 9px;
    overflow-wrap: anywhere;
    text-align: start;
    strong { font-size: 13px; font-weight: 600; line-height: 1.45; }
  }
  &__detail, &__price { color: var(--choice-muted); font-size: 12px; line-height: 1.4; }
  &__price { font-variant-numeric: tabular-nums; }
}
.valuation-choices__grid--switch .valuation-choice,
.valuation-choices__grid--plain .valuation-choice {
  flex-direction: row;
  align-items: center;
  gap: 7px;
  min-height: 51px;
  padding: 8px 9px;
  .valuation-choice__body { flex: 1; padding: 0; }
  .valuation-choice__media { flex: 0 0 33px; width: 33px; height: 33px; border-radius: 6px; }
  .valuation-choice__radio { position: static; }
}
@container (max-width: 330px) {
  .valuation-choices__grid.valuation-choices__grid--switch { grid-template-columns: minmax(0, 1fr); }
}
@media (pointer:coarse) {
  .s-product-section-valuation--photo-cards .valuation-choices__clear { min-height: 44px; }
  .s-product-section-valuation--photo-cards .valuation-number__stepper button { width: 44px; min-height: 44px; }
}
</style>
