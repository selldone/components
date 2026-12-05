<!--
  - Copyright (c) 2023. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved.
  -->

<template>
  <div
    v-if="hasTaxDetails"
    class="s--shop-basket-item-tax-info"
    :class="{
      's--shop-basket-item-tax-info--dense': dense,
      's--shop-basket-item-tax-info--error': isError,
      's--shop-basket-item-tax-info--end': alignEnd,
    }"
  >
    <div class="tax-line">
      <v-icon v-if="isError" class="tax-warning" size="x-small">
        warning
      </v-icon>

      <span class="tax-title">
        {{ profileTitle || $t("global.commons.tax") }}
        <v-tooltip
          v-if="profileTitle"
          activator="parent"
          content-class="bg-black text-start"
          location="bottom"
        >
          {{ profileTitle }}
        </v-tooltip>
      </span>

      <span v-if="isCollectingDisabled" class="tax-amount tax-collecting-disabled">
        Collecting disabled
        <v-tooltip
          activator="parent"
          content-class="bg-black text-start"
          location="bottom"
        >
          Tax collection is disabled in the external tax service for this item,
          so tax is not calculated for it.
        </v-tooltip>
      </span>

      <span v-else-if="showAmount" class="tax-amount">
        <span v-if="profileLabel" class="tax-label">{{ profileLabel }}</span>
        <u-price :amount="taxAmount" :currency="currency || undefined" />
      </span>
    </div>

    <div v-if="isError && errorMessage" class="tax-message">
      {{ errorMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  tax?: Record<string, any> | null;
  currency?: string | null;
  dense?: boolean;
  alignEnd?: boolean;
}>();

const hasTaxDetails = computed(() => {
  const tax = props.tax;
  return !!(
    tax &&
    (tax.tax_status_msg ||
      tax.error_msg ||
      tax.profile_title ||
      tax.profile_label ||
      tax.amount !== undefined)
  );
});

const isError = computed(() => !!props.tax?.error);

const profileTitle = computed(() => {
  const tax = props.tax;
  if (!tax?.profile_title) return null;
  if ("profile" in tax) return tax.profile ? tax.profile_title : null;
  // Older tax details may only contain the display title.
  return tax.profile_title === "Default shop tax" ? null : tax.profile_title;
});

const showAmount = computed(() => {
  return !!props.tax && !props.tax.error && props.tax.amount !== undefined;
});

const isCollectingDisabled = computed(() => {
  return props.tax?.tax_collecting_enable === false;
});

const taxAmount = computed(() => {
  const amount = Number(props.tax?.amount);
  return Number.isFinite(amount) ? amount : 0;
});

const profileLabel = computed(() => props.tax?.profile_label || null);

const errorMessage = computed(() => props.tax?.error_msg || props.tax?.tax_status_msg || null);
</script>

<style lang="scss" scoped>
.s--shop-basket-item-tax-info {
  display: block;
  max-width: 100%;
  margin-top: 4px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 0.76rem;
  font-weight: 400;
  line-height: 1.4;
  text-align: start;

  &--dense {
    font-size: 0.72rem;
  }

  &--error {
    color: rgb(var(--v-theme-on-surface));
  }

  &--end {
    text-align: end;

    .tax-line {
      justify-content: flex-end;
    }
  }

  .tax-line {
    display: flex;
    align-items: baseline;
    max-width: 100%;
    overflow: hidden;
    gap: 4px;
  }

  .tax-warning {
    flex: 0 0 auto;
    color: rgb(var(--v-theme-error));
    transform: translateY(1px);
  }

  .tax-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tax-amount {
    flex: 0 0 auto;
    margin-inline-start: 6px;
    color: rgb(var(--v-theme-on-surface));

    .u--price {
      font-weight: inherit;
    }
  }

  .tax-label {
    margin-inline-end: 4px;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  }

  .tax-collecting-disabled {
    color: rgb(var(--v-theme-on-surface));
  }

  .tax-message {
    margin-top: 2px;
    overflow-wrap: anywhere;
    color: rgb(var(--v-theme-on-surface));
  }
}
</style>
