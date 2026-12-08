<template>
  <div class="u-order-page-size">
    <span>{{ $t('global.data_sheet.rows_per_page') }}</span>
    <v-menu location="top end" :offset="4">
      <template #activator="{ props }">
        <button
          v-bind="props"
          type="button"
          class="u-order-page-size__trigger"
          :aria-label="`${$t('global.data_sheet.rows_per_page')} ${$n(modelValue)}`"
        >
          <span class="u-order-page-size__value">
            <bdi>{{ $n(modelValue) }}</bdi>
            <v-icon size="14" aria-hidden="true">expand_more</v-icon>
          </span>
        </button>
      </template>
      <v-list class="u-order-page-size__menu text-start" density="compact" role="menu">
        <v-list-item
          v-for="size in sizes"
          :key="size"
          :title="$n(size)"
          :active="size === modelValue"
          :aria-checked="size === modelValue"
          role="menuitemradio"
          @click="selectSize(size)"
        />
      </v-list>
    </v-menu>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ORDER_PAGE_SIZES, saveOrderPageSize } from "./OrderPageSize";

const props = withDefaults(defineProps<{ modelValue: number; limit?: number }>(), {
  limit: 100,
});
const emit = defineEmits<{ "update:modelValue": [size: number] }>();
const sizes = computed(() => ORDER_PAGE_SIZES.filter(size => size <= props.limit));

function selectSize(size: number) {
  saveOrderPageSize(size);
  if (size !== props.modelValue) emit("update:modelValue", size);
}
</script>

<style lang="scss" scoped>
.u-order-page-size {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
  font-size: 11px;
  line-height: 16px;
}

.u-order-page-size__trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 34px;
  min-block-size: 30px;
  padding-inline: 4px;
  border-radius: 6px;
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 1px;
  }
}

.u-order-page-size__value {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  border-block-end: 1px dotted currentColor;
}

.u-order-page-size__menu {
  min-inline-size: 70px;
  padding: 4px;
  border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.12));
  border-radius: 8px;

  > .v-list-item { min-block-size: 30px; border-radius: 4px; }
  :deep(.v-list-item-title) { font-size: 12px; }
}

@media (max-width: 599px), (pointer: coarse) {
  .u-order-page-size__trigger { min-inline-size: 44px; min-block-size: 44px; }
  .u-order-page-size__menu > .v-list-item { min-block-size: 44px; }
}
</style>
