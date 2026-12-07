<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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

<!--
  One variant of a custom property set in the Variant names section: its name and icon over
  the store's. Empty name or icon keeps the store's.
-->
<template>
  <li v-if="store" class="b-property-set-row" :data-code="modelValue.code">
    <span class="b-property-set-row__tile" aria-hidden="true">
      <v-icon size="22">{{ icon_shown }}</v-icon>
      <span
        v-if="changed"
        class="b-property-set-row__dot"
        :title="t('changed')"
      ></span>
    </span>

    <v-text-field
      class="b-property-set-row__name"
      :model-value="modelValue.name"
      :label="store.name"
      :placeholder="t('name_placeholder', { name: store.name })"
      :aria-label="t('name_aria', { name: store.name })"
      :disabled="disabled"
      maxlength="64"
      density="compact"
      variant="outlined"
      hide-details
      persistent-placeholder
      @update:model-value="update({ name: $event ?? '' })"
    ></v-text-field>

    <v-text-field
      class="b-property-set-row__icon"
      :model-value="modelValue.icon"
      :label="t('icon')"
      :placeholder="t('icon_placeholder', { icon: store.icon })"
      :aria-label="t('icon_aria', { name: store.name })"
      :disabled="disabled"
      dir="ltr"
      maxlength="64"
      density="compact"
      variant="outlined"
      hide-details
      persistent-placeholder
      @update:model-value="update({ icon: $event ?? '' })"
    ></v-text-field>

    <v-btn
      class="b-property-set-row__reset"
      :aria-label="t('reset_aria', { name: store.name })"
      :disabled="disabled || (!modelValue.name && !modelValue.icon)"
      density="comfortable"
      icon
      size="small"
      variant="text"
      @click="update({ name: '', icon: '' })"
    >
      <v-icon size="20">restart_alt</v-icon>
      <v-tooltip
        activator="parent"
        location="top"
        :open-on-focus="true"
        content-class="sd-modern-tooltip text-start"
        >{{ t("reset") }}</v-tooltip
      >
    </v-btn>
  </li>
</template>

<script lang="ts">
import { ProductVariants } from "@selldone/core-js/enums/product/ProductVariants.ts";

export default {
  name: "BPropertySetVariantRow",
  emits: ["update:modelValue"],
  props: {
    // { code, name, icon, values }; empty name/icon keep the store's.
    modelValue: {
      required: true,
      type: Object,
    },
    disabled: Boolean,
  },

  computed: {
    // Store-wide name and icon (Settings › Theme › Custom variants already applied).
    store() {
      const variant = ProductVariants[this.modelValue?.code];
      return variant
        ? { name: this.$t(variant.name), icon: variant.icon }
        : null;
    },
    name() {
      return (this.modelValue.name || "").trim();
    },
    icon() {
      return (this.modelValue.icon || "").trim();
    },
    icon_shown() {
      return this.icon || this.store.icon;
    },
    changed() {
      return (
        (!!this.name && this.name !== this.store.name) ||
        (!!this.icon && this.icon !== this.store.icon)
      );
    },
  },

  methods: {
    t(key, ...args) {
      return this.$t(`property_set_add.editor.row.${key}`, ...args);
    },
    update(patch) {
      this.$emit("update:modelValue", { ...this.modelValue, ...patch });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-property-set-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1.2fr) minmax(0, 1fr) 36px;
  align-items: center;
  gap: 8px 10px;
  padding: 12px 14px;
  background: rgb(var(--v-theme-surface));

  & + & {
    border-block-start: 1px solid var(--sd-modern-border);
  }

  &__tile {
    position: relative;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
  }

  &__dot {
    position: absolute;
    top: -3px;
    inset-inline-end: -3px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: rgb(var(--v-theme-primary));
    box-shadow: 0 0 0 2px rgb(var(--v-theme-surface));
  }
}

// Phone: icon tile beside the name, the icon field under the name, reset at the end.
@media (max-width: 599px) {
  .b-property-set-row {
    grid-template-columns: 40px minmax(0, 1fr) 36px;
    padding: 12px;

    &__icon {
      grid-column: 2;
      grid-row: 2;
    }

    &__reset {
      grid-column: 3;
      grid-row: 1;
    }
  }
}
</style>
