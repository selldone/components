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
  <section class="b-vendor-pricing-add__widget">
    <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Plan details ▂▂▂▂▂▂▂▂▂▂▂▂ -->
    <header class="b-vendor-pricing-add__widget-head">
      <v-icon size="19" aria-hidden="true">article</v-icon>
      <div>
        <h3>{{ t("editor.details") }}</h3>
        <p>{{ t("editor.details_help") }}</p>
      </div>
    </header>
    <v-text-field
      v-model="titleValue"
      :label="t('editor.title')"
      :placeholder="t('editor.title_placeholder')"
      :disabled="disabled"
      :error-messages="titleError ? t('editor.title_error') : undefined"
      maxlength="255"
      counter="255"
      persistent-counter
      required
      persistent-placeholder
      variant="underlined"
      class="sd-modern-underlined-field b-vendor-pricing-add__field"
      messages=" "
      dir="auto"
    >
      <template #append-inner>
        <b-translation-button-vendor-pricing
          v-if="pricing?.id"
          :label="t('editor.title')"
          :pricing="pricing"
          :shop="shop"
          translation-key="title"
          :button-text="translatedText('title')"
          :inert="disabled"
        />
      </template>
      <template #message="{ message }">
        <span
          v-if="message && message !== ' '"
          class="b-vendor-pricing-add__error"
          ><v-icon size="14" aria-hidden="true">warning_amber</v-icon
          >{{ message }}</span
        >
      </template>
      <template #counter="{ value }">
        <span class="b-vendor-pricing-add__counter">{{
          t("editor.counter", { count: $n(value || 0), max: $n(255) })
        }}</span>
      </template>
    </v-text-field>
    <div v-if="!pricing" class="b-vendor-pricing-add__suggestions">
      <span class="b-vendor-pricing-add__suggestions-label"
        ><v-icon size="14" aria-hidden="true">auto_awesome</v-icon
        >{{ t("editor.suggestions") }}</span
      >
      <u-smart-suggestion
        modern
        no-random
        :preview-count="7"
        :more-label="t('editor.more_suggestions')"
        :samples="$tm('suggestions.vendor_pricing.title')"
        :inert="disabled"
        @select="(value) => (titleValue = value)"
      />
    </div>
    <v-textarea
      v-model="descriptionValue"
      :label="t('editor.description')"
      :placeholder="t('editor.description_placeholder')"
      :disabled="disabled"
      persistent-placeholder
      auto-grow
      rows="3"
      variant="underlined"
      class="sd-modern-underlined-field b-vendor-pricing-add__description"
      hide-details
      dir="auto"
    >
      <template #append-inner>
        <b-translation-button-vendor-pricing
          v-if="pricing?.id"
          :label="t('editor.description')"
          :pricing="pricing"
          :shop="shop"
          translation-key="description"
          :button-text="translatedText('description')"
          :inert="disabled"
        />
      </template>
    </v-textarea>
  </section>
</template>

<script lang="ts">
import BTranslationButtonVendorPricing from "../../../translation/button/vendor-pricing/BTranslationButtonVendorPricing.vue";
import USmartSuggestion from "@selldone/components-vue/ui/smart/suggestion/USmartSuggestion.vue";
import { PricingCopy, validTitle } from "./vendorPricingAdd.ts";

/**
 * The editor's Plan details card: title with its counter and title suggestions (new plans),
 * the optional description and, for a saved plan, the field translation buttons.
 */
export default {
  name: "BVendorPricingAddDetails",
  mixins: [PricingCopy],
  components: { USmartSuggestion, BTranslationButtonVendorPricing },
  props: {
    title: {},
    description: {},
    /** The saved plan, or null for a new one. */
    pricing: {},
    shop: { required: true },
    disabled: Boolean,
  },
  emits: ["update:title", "update:description"],
  computed: {
    titleValue: {
      get() {
        return this.title;
      },
      set(value) {
        this.$emit("update:title", value);
      },
    },
    descriptionValue: {
      get() {
        return this.description;
      },
      set(value) {
        this.$emit("update:description", value);
      },
    },
    /** Untouched new plans (title null) show no error yet. */
    titleError() {
      return this.title !== null && !validTitle(this.title);
    },
  },
  methods: {
    /** The translate button shows how many languages have this field. */
    translatedText(key) {
      const count = Object.values(this.pricing?.translations || {}).filter(
        (entry) => entry?.[key],
      ).length;
      return count ? this.$n(count) : undefined;
    },
  },
};
</script>

<style lang="scss" scoped>
// The card, its head and the field type come from BVendorPricingAddModern.
.b-vendor-pricing-add {
  &__field {
    margin-block-end: 12px;
  }
  &__error {
    display: inline-flex;
    align-items: flex-start;
    gap: 5px;
    .v-icon {
      margin-block-start: 1px;
    }
  }
  &__counter {
    color: var(--b-pricing-muted);
    white-space: nowrap;
  }
  // Translations: a quiet 28px chip with the translated-language count.
  &__widget
    :deep(.sd-modern-input-action-host .sd-modern-button--inline.v-btn) {
    height: 28px !important;
    min-height: 28px !important;
    padding: 0 8px !important;
    border: 1px solid var(--b-pricing-border);
    border-radius: 8px;
    font-size: 12px;
    font-weight: 400;
  }
  &__suggestions {
    margin: 0 0 18px;
  }
  &__suggestions-label {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--b-pricing-muted);
    font-size: 12px;
    line-height: 17px;
  }
  // Pill suggestions, like the canvas: outranks the shared compact chips.
  &__suggestions :deep(.u-smart-suggestion) {
    gap: 6px;
    padding-block-start: 7px;
  }
  &__suggestions :deep(.u-smart-suggestion .u-smart-suggestion__sample.v-btn) {
    min-height: 28px;
    height: 28px;
    padding: 0 10px;
    border: 1px solid var(--b-pricing-border);
    border-radius: 14px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-size: 12px;
    line-height: 17px;
  }
  &__suggestions
    :deep(.u-smart-suggestion .u-smart-suggestion__sample.v-btn:hover) {
    background: var(--b-pricing-inset);
  }
}
</style>
