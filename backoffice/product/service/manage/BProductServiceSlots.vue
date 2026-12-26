<template>
  <section class="sd-modern-widget b-svc-card">
    <v-select
      :model-value="outputs.slot_minutes ?? 60"
      :items="[15, 20, 30, 45, 60]"
      :disabled="disabled || locked"
      :label="$t('service_design.refined.slot_minutes')"
      :hint="$t(locked ? 'service_design.refined.slot_locked' : 'service_design.refined.slot_help')"
      persistent-hint
      variant="underlined"
      class="sd-modern-underlined-field"
      @update:model-value="$emit('change', 'slot_minutes', $event)"
    />
    <v-text-field
      v-for="field in ['min_notice_minutes', 'max_days_ahead']"
      :key="field"
      :model-value="outputs[field]"
      :disabled="disabled"
      :label="$t('service_design.refined.' + field)"
      :hint="$t('service_design.refined.' + field + '_help')"
      type="number"
      min="0"
      :max="field === 'max_days_ahead' ? 3660 : 5270400"
      step="1"
      clearable
      persistent-hint
      variant="underlined"
      class="sd-modern-underlined-field mt-3"
      @update:model-value="$emit('change', field, $event === '' || $event == null ? null : Number($event))"
    />
  </section>
</template>

<script setup lang="ts">
defineProps<{ outputs: Record<string, number>, disabled: boolean, locked: boolean }>();
defineEmits<{ change: [key: string, value: number | null] }>();
</script>
