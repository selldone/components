<template>
  <span
    v-if="status"
    class="b-order-step-status"
    :data-step-status="status"
    role="img"
    :aria-label="$t(status === 'complete' ? 'global.commons.done' : 'process_center.modern.cod_flow_now')"
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path class="b-order-step-status__frame" d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z" stroke-width="1.5" />
      <path v-if="status === 'complete'" class="b-order-step-status__check" d="m7.4 12.2 3 3.1 6.2-6.5" stroke-width="2.1" />
      <g v-else class="b-order-step-status__hourglass" stroke-width="1.6">
        <path d="M8.2 7h7.6m-7.6 10h7.6M9 7v1.3c0 1.4 1.1 2.4 3 3.7-1.9 1.3-3 2.3-3 3.7V17m6-10v1.3c0 1.4-1.1 2.4-3 3.7 1.9 1.3 3 2.3 3 3.7V17" />
        <path d="m10.2 16.8 1.8-2 1.8 2Z" fill="currentColor" stroke="none" />
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
defineProps<{ status: "complete" | "active" | null }>();
</script>

<style scoped>
.b-order-step-status {
  display: inline-flex;
  flex: none;
  align-self: center;
  align-items: center;
  margin-inline-start: 8px;
  vertical-align: middle;
  color: color-mix(in srgb, rgb(var(--v-theme-success)) 72%, rgb(var(--v-theme-on-surface)));
}

.b-order-step-status[data-step-status="active"] {
  color: color-mix(in srgb, rgb(var(--v-theme-warning)) 72%, rgb(var(--v-theme-on-surface)));
}

.b-order-step-status__frame {
  fill: color-mix(in srgb, currentColor 12%, transparent);
}
</style>
