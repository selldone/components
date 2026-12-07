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
  Suggested values of one variant in a custom property set: offered first when the variant is
  added to a product, and the order of its options on the product page.
-->
<template>
  <li v-if="store" class="b-property-set-values" :data-code="modelValue.code">
    <span class="b-property-set-values__variant">
      <v-icon size="20" aria-hidden="true">{{ icon }}</v-icon>
      <span>{{ name }}</span>
    </span>

    <div class="b-property-set-values__list">
      <span
        v-for="(value, i) in values"
        :key="value"
        class="b-property-set-values__value"
        >{{ value
        }}<button
          type="button"
          class="b-property-set-values__remove"
          :aria-label="t('remove_value', { value })"
          :title="t('remove_value', { value })"
          :disabled="disabled"
          @click="removeValue(i)"
        >
          <v-icon size="14" aria-hidden="true">close</v-icon>
        </button></span
      >
      <span v-if="adding" class="b-property-set-values__draft">
        <input
          ref="draftInput"
          v-model="draft"
          :placeholder="t('value_placeholder')"
          :aria-label="t('value_aria', { name })"
          maxlength="32"
          @keydown.enter.prevent="commitValue"
          @keydown.esc.prevent="closeDraft"
          @blur="commitValue(false)"
        />
        <button
          type="button"
          class="b-property-set-values__remove"
          :aria-label="t('add_value')"
          :title="t('add_value')"
          @mousedown.prevent
          @click="commitValue"
        >
          <v-icon size="16" aria-hidden="true">check</v-icon>
        </button>
      </span>
      <button
        v-else
        type="button"
        class="b-property-set-values__add"
        :disabled="disabled"
        @click="openDraft"
      >
        <v-icon size="16" aria-hidden="true">add</v-icon>
        {{ t("add_value") }}
      </button>
    </div>
  </li>
</template>

<script lang="ts">
import { ProductVariants } from "@selldone/core-js/enums/product/ProductVariants.ts";

export default {
  name: "BPropertySetVariantValues",
  emits: ["update:modelValue"],
  props: {
    // { code, name, icon, values }; this row edits values only.
    modelValue: {
      required: true,
      type: Object,
    },
    disabled: Boolean,
  },
  data() {
    return {
      adding: false,
      draft: "",
    };
  },

  computed: {
    store() {
      const variant = ProductVariants[this.modelValue?.code];
      return variant
        ? { name: this.$t(variant.name), icon: variant.icon }
        : null;
    },
    // The name and icon this set shows, so the row reads as customers will see it.
    name() {
      return (this.modelValue.name || "").trim() || this.store.name;
    },
    icon() {
      return (this.modelValue.icon || "").trim() || this.store.icon;
    },
    values() {
      return Array.isArray(this.modelValue.values) ? this.modelValue.values : [];
    },
  },

  methods: {
    t(key, ...args) {
      return this.$t(`property_set_add.editor.row.${key}`, ...args);
    },
    update(values) {
      this.$emit("update:modelValue", { ...this.modelValue, values });
    },
    openDraft() {
      this.adding = true;
      this.draft = "";
      this.$nextTick(() => this.$refs.draftInput?.focus());
    },
    closeDraft() {
      this.adding = false;
      this.draft = "";
    },
    // Enter adds and keeps typing; leaving the field adds what was typed and closes it.
    commitValue(keepOpen = true) {
      const value = this.draft.trim();
      if (value && !this.values.includes(value))
        this.update([...this.values, value]);
      this.draft = "";
      if (keepOpen === false || !value) this.adding = false;
    },
    removeValue(index) {
      this.update(this.values.filter((_, i) => i !== index));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-property-set-values {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  align-items: start;
  gap: 8px 14px;
  padding: 12px 14px;
  background: rgb(var(--v-theme-surface));

  & + & {
    border-block-start: 1px solid var(--sd-modern-border);
  }

  &__variant {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 26px;
    font-weight: 500;

    > span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .v-icon {
      flex: none;
      color: rgba(var(--v-theme-on-surface), 0.78);
    }
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  &__value,
  &__draft {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 26px;
    padding-block: 2px;
    padding-inline: 9px 3px;
    border-radius: 7px;
    background: var(--sd-modern-inset);
    font-size: 12px;
    line-height: 18px;
  }

  &__draft {
    background: rgb(var(--v-theme-surface));
    box-shadow: inset 0 0 0 1px rgb(var(--v-theme-primary));

    input {
      width: 168px;
      min-width: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
    }
  }

  &__remove {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 5px;
    color: var(--sd-modern-muted);

    &:hover:not(:disabled) {
      background: rgba(var(--v-theme-on-surface), 0.06);
    }
  }

  &__add {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    height: 26px;
    padding-inline: 4px 8px;
    border-radius: 7px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;

    &:hover:not(:disabled) {
      background: rgba(var(--v-theme-primary), 0.06);
    }

    &:disabled {
      opacity: 0.5;
    }
  }

  button:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 1px;
  }
}

// Phone: the variant above its values.
@media (max-width: 599px) {
  .b-property-set-values {
    grid-template-columns: minmax(0, 1fr);
    padding: 12px;
  }
}
</style>
