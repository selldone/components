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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <!-- ████████████████████████ Structure ████████████████████████ -->
  <div
    v-if="modern"
    ref="field_workspace"
    class="b--valuation-workspace"
    :class="{ 'b--valuation-workspace--browse': browseFields, 'b--valuation-workspace--empty': !selectedField }"
    :inert="busy || undefined"
  >
    <aside ref="field_rail" class="b--valuation-field-rail" :aria-labelledby="`valuation-field-list-${$.uid}`" tabindex="-1">
      <header class="b--valuation-field-rail__header">
        <h3 :id="`valuation-field-list-${$.uid}`">{{ $t('valuation_add.modern.structure_title') }}</h3>
        <slot name="add-field" />
      </header>

      <draggable
        v-if="fields.length"
        :model-value="fields"
        :item-key="fieldKey"
        :animation="200"
        :disabled="busy"
        ghost-class="ghost"
        handle=".b--valuation-field-picker__handle"
        tag="ul"
        class="b--valuation-field-list"
        @start="drag = true"
        @end="drag = false"
        @update:model-value="$emit('update:modelValue', $event)"
      >
        <template #item="{ element, index }">
          <li class="b--valuation-field-list__row">
            <button
              class="b--valuation-field-picker"
              type="button"
              :aria-current="element === selectedField ? 'true' : undefined"
              :aria-controls="fieldEditorId(element)"
              @click="selectField(index, true)"
              @keydown.alt.up.prevent="moveField(index, -1)"
              @keydown.alt.down.prevent="moveField(index, 1)"
            >
              <span class="b--valuation-field-picker__handle" aria-hidden="true"><GripVertical :size="16" /></span>
              <component :is="fieldTypeIcon(element.type)" class="b--valuation-field-picker__type" :size="17" aria-hidden="true" />
              <span class="b--valuation-field-picker__copy">
                <strong>{{ fieldTitle(element) }}</strong>
                <span>{{ fieldTypeTitle(element.type) }}</span>
              </span>
              <ChevronRight class="b--valuation-field-picker__arrow" :size="17" aria-hidden="true" />
            </button>
          </li>
        </template>
      </draggable>
      <p v-else class="b--valuation-field-rail__empty">{{ $t('valuation_add.modern.fields_empty') }}</p>

      <div v-if="$slots['load-sample']" class="b--valuation-field-rail__sample">
        <slot name="load-sample" />
      </div>
    </aside>

    <section v-if="selectedField" class="b--valuation-field-detail" :aria-labelledby="`valuation-field-heading-${$.uid}`">
      <v-btn
        class="sd-modern-button sd-modern-button--inline b--valuation-field-back"
        type="button"
        variant="text"
        @click="showFieldList"
      >
        <ArrowLeft class="b--valuation-field-back__arrow me-2" :size="17" aria-hidden="true" />
        {{ $t('valuation_add.modern.field_back_to_list') }}
      </v-btn>
      <header class="b--valuation-field-detail__header">
        <div>
          <h3 :id="`valuation-field-heading-${$.uid}`">{{ fieldTitle(selectedField) }}</h3>
          <p>{{ fieldTypeTitle(selectedField.type) }}</p>
        </div>

        <v-menu location="bottom end">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              class="sd-modern-icon-button b--valuation-field-actions"
              type="button"
              icon
              variant="text"
              :aria-label="$t('valuation_add.modern.field_actions')"
            >
              <Ellipsis :size="19" aria-hidden="true" />
              <v-tooltip
                activator="parent"
                location="top"
                open-on-focus
                content-class="sd-modern-tooltip text-start"
                :text="$t('valuation_add.modern.field_actions')"
              />
            </v-btn>
          </template>
          <v-list density="compact" rounded="lg">
            <v-list-item
              class="b--valuation-field-move-up"
              :disabled="selectedIndex <= 0"
              :title="$t('valuation_add.modern.field_move_up')"
              @click="moveField(selectedIndex, -1)"
            >
              <template #prepend><ArrowUp :size="17" class="me-3" aria-hidden="true" /></template>
            </v-list-item>
            <v-list-item
              class="b--valuation-field-move-down"
              :disabled="selectedIndex >= fields.length - 1"
              :title="$t('valuation_add.modern.field_move_down')"
              @click="moveField(selectedIndex, 1)"
            >
              <template #prepend><ArrowDown :size="17" class="me-3" aria-hidden="true" /></template>
            </v-list-item>
            <v-list-item
              class="b--valuation-field-remove"
              :title="$t('global.actions.delete')"
              @click="removeField(selectedIndex)"
            >
              <template #prepend><Trash2 :size="17" class="me-3" aria-hidden="true" /></template>
            </v-list-item>
          </v-list>
        </v-menu>
      </header>

      <!-- Keep inactive fields in the same VForm and preserve their local editing state. -->
      <div
        v-for="(field, index) in fields"
        v-show="field === selectedField"
        :id="fieldEditorId(field)"
        :key="fieldKey(field)"
        :data-valuation-field-index="index"
        class="b--valuation-field-editor"
      >
        <b-valuation-form-structure-row
          :element="field"
          :sample-product="sampleProduct"
          :option-image-drafts="optionImageDrafts.get(field)"
          modern
          @change-option-image="(option, file) => $emit('change-option-image', field, option, file)"
        />
      </div>
    </section>
  </div>

  <template v-else>
    <draggable
      :animation="200"
      :disabled="busy"
      :inert="busy || undefined"
      :model-value="modelValue"
      ghostClass="ghost"
      handle=".handle"
      style="list-style-type: none"
      tag="div"
      @end="drag = false"
      @start="drag = true"
      @update:model-value="(val) => $emit('update:modelValue', val)"
    >
      <!-- It should be an html element not a component -->
      <template v-slot:item="{ element, index }">
        <b-valuation-form-structure-row
          :key="index"
          :collapse="drag || collapse"
          :element="element"
          :sample-product="sampleProduct"
          :option-image-drafts="optionImageDrafts.get(element)"
          class="mt-5"
          @change-option-image="(option, file) => $emit('change-option-image', element, option, file)"
          @remove="removeField(index)"
        >
        </b-valuation-form-structure-row>
      </template>
    </draggable>
    <div v-if="$slots['load-sample'] || $slots['add-field']" class="text-end m-3">
      <slot name="load-sample" />
      <slot name="add-field" />
    </div>
  </template>
</template>

<script lang="ts">
import BValuationFormStructureRow from "../../../valuation/form/structure/row/BValuationFormStructureRow.vue";
import { defineAsyncComponent } from "vue";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  Ellipsis,
  GripVertical,
  Hash,
  List,
  Paperclip,
  TextCursorInput,
  ToggleLeft,
  Trash2,
} from "@lucide/vue";

const fieldKeys = new WeakMap<object, number>();
let lastFieldKey = 0;

const fieldTypes = {
  select: { icon: List, label: "global.form_builder.types.selective" },
  switch: { icon: ToggleLeft, label: "global.form_builder.types.switch" },
  number: { icon: Hash, label: "global.form_builder.types.number" },
  file: { icon: Paperclip, label: "global.form_builder.types.file" },
};

export default {
  name: "BValuationFormStructure",
  emits: ["update:modelValue", "change-option-image"],
  components: {
    BValuationFormStructureRow,
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    ChevronRight,
    Ellipsis,
    GripVertical,
    Trash2,

    draggable: defineAsyncComponent(() => import("@selldone/components-vue/ui/sortable/USortableList.ts")),
  },
  props: {
    modelValue: {},

    sampleProduct: {
      // Sample product
      required: true,
      type: Object,
    },

    collapse: Boolean.prototype,
    modern: { type: Boolean, default: false },
    busy: Boolean,
    optionImageDrafts: { type: Map, default: () => new Map() },
  },

  data: () => ({
    drag: false,
    activeField: null,
    browseFields: false,
  }),

  computed: {
    fields() {
      return Array.isArray(this.modelValue) ? this.modelValue : [];
    },
    selectedField() {
      return this.fields.includes(this.activeField) ? this.activeField : this.fields[0];
    },
    selectedIndex() {
      return this.fields.indexOf(this.selectedField);
    },
  },

  created() {
    this.check();
    if (this.modern) this.activeField = this.selectedField;
  },
  methods: {
    /**
     * Make sure look up value is object not array!
     */
    check() {
      let structure = this.modelValue;

      if (!structure || !Array.isArray(structure)) {
        structure = [];
      }

      structure.forEach((row) => {
        if (!row.lookup || Array.isArray(row.lookup)) row.lookup = {};
      });
      this.$emit("update:modelValue", structure);
    },

    removeField(index) {
      if (this.modern) {
        if (this.busy || !this.fields[index]) return;
        const structure = this.fields.slice();
        const [removed] = structure.splice(index, 1);
        this.$emit("update:modelValue", structure);
        if (removed !== this.selectedField) return;
        this.activeField = structure[Math.min(index, structure.length - 1)] ?? null;
        this.$nextTick(() => {
          if (this.activeField) this.focusField(this.activeField);
          else this.showFieldList();
        });
        return;
      }
      this.modelValue.splice(index, 1);
      this.$emit("update:modelValue", this.modelValue.slice());
      this.$forceUpdate(); // Force refresh component!
    },

    moveField(index, direction) {
      const target = index + direction;
      if (this.busy || this.drag || !this.fields[index] || target < 0 || target >= this.fields.length)
        return;

      const structure = this.fields.slice();
      const [field] = structure.splice(index, 1);
      structure.splice(target, 0, field);
      this.$emit("update:modelValue", structure);
    },

    fieldKey(field) {
      if (!fieldKeys.has(field)) fieldKeys.set(field, ++lastFieldKey);
      return fieldKeys.get(field);
    },
    fieldEditorId(field) {
      return `valuation-field-editor-${this.$.uid}-${this.fieldKey(field)}`;
    },
    fieldTitle(field) {
      return field.title || this.$t("valuation_add.modern.field_untitled");
    },
    fieldTypeIcon(type) {
      return fieldTypes[type]?.icon || TextCursorInput;
    },
    fieldTypeTitle(type) {
      return this.$t(fieldTypes[type]?.label || "global.form_builder.types.simple");
    },
    selectField(index, focus = false) {
      const field = this.fields[index];
      if (!this.modern || !field) return false;
      this.activeField = field;
      this.browseFields = false;
      if (focus) this.$nextTick(() => this.focusField(field));
      return true;
    },
    revealFieldForInput(input) {
      const panel = input?.closest?.("[data-valuation-field-index]");
      if (!panel || !this.$refs.field_workspace?.contains(panel)) return false;
      return this.selectField(Number(panel.dataset.valuationFieldIndex));
    },
    focusField(field) {
      this.$refs.field_workspace?.querySelector(`#${this.fieldEditorId(field)} .b--valuation-row-customer-label input`)?.focus();
    },
    showFieldList() {
      this.browseFields = true;
      this.$nextTick(() => {
        const rail = this.$refs.field_rail;
        (rail?.querySelector('[aria-current="true"]') || rail)?.focus();
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b--valuation-workspace {
  display: grid;
  grid-template-columns: minmax(0, 238px) minmax(0, 1fr);
  align-items: start;
  gap: 16px;
  min-width: 0;
  --valuation-field-border: var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.12));
  --valuation-field-muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));

  &--empty {
    grid-template-columns: minmax(0, 1fr);
  }
}

.b--valuation-field-rail,
.b--valuation-field-detail {
  min-width: 0;
  border: 1px solid var(--valuation-field-border);
  border-radius: 12px;
  background: rgb(var(--v-theme-surface));
}

.b--valuation-field-rail {
  padding: 12px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-block-end: 8px;
  }

  &__empty {
    margin-block: 6px 12px;
    color: var(--valuation-field-muted);
    font-size: 13px;
  }

  &__sample {
    margin-block-start: 10px;
  }
}

.b--valuation-field-rail__header h3,
.b--valuation-field-detail__header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.b--valuation-field-list {
  margin: 0;
  padding: 0;
  list-style: none;

  &__row + &__row {
    border-block-start: 1px solid var(--valuation-field-border);
  }
}

.b--valuation-field-picker {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  inline-size: 100%;
  min-block-size: 56px;
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: rgb(var(--v-theme-on-surface));
  text-align: start;
  cursor: pointer;

  &__handle {
    display: grid;
    align-self: stretch;
    place-items: center;
    color: var(--valuation-field-muted);
    cursor: grab;
    touch-action: none;
  }

  &__type,
  &__arrow,
  &__copy > span {
    color: var(--valuation-field-muted);
  }

  &__copy {
    display: grid;
    font-size: 12px;
    line-height: 1.45;
    overflow-wrap: anywhere;

    > strong {
      font-size: 13px;
      font-weight: 600;
    }
  }

  &:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: -2px;
  }

  &:hover {
    background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), 0.035));
  }

  &[aria-current="true"] {
    border-color: rgba(var(--v-theme-primary), 0.23);
    background: rgba(var(--v-theme-primary), 0.08);

    .b--valuation-field-picker__arrow,
    .b--valuation-field-picker__copy > strong {
      color: rgb(var(--v-theme-primary));
    }
  }
}

.b--valuation-field-picker__arrow:dir(rtl),
.b--valuation-field-back__arrow:dir(rtl) {
  transform: scaleX(-1);
}

.b--valuation-field-detail {
  padding: 16px 20px 20px;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    border-block-end: 1px solid var(--valuation-field-border);
    padding-block-end: 12px;
  }

  &__header h3 {
    font-size: 17px;
  }

  &__header p {
    margin: 2px 0 0;
    color: var(--valuation-field-muted);
    font-size: 13px;
  }
}

.b--valuation-field-back {
  display: none;
}

@media (max-width: 720px) {
  .b--valuation-workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;

    &--browse .b--valuation-field-detail,
    &:not(.b--valuation-workspace--browse, .b--valuation-workspace--empty) .b--valuation-field-rail {
      display: none;
    }
  }

  .b--valuation-field-detail {
    padding: 12px;
  }

  .b--valuation-field-back {
    display: inline-flex;
    min-height: 44px;
    margin-block-end: 6px;
    color: rgb(var(--v-theme-primary));
  }
}
</style>
