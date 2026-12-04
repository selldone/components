<template>
  <svg
    class="receipt-preview"
    viewBox="0 0 90 100"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <g
      v-if="format === 'thermal'"
      :transform="width === 58 ? 'translate(9.34 0) scale(.79245 1)' : undefined"
    >
      <path
        class="receipt-preview__paper"
        d="M19 93.5v-87h52v87"
      />
      <path class="receipt-preview__rule" d="M19 93.5h52" stroke-dasharray="3 2" />
      <path d="M30 16h30m-26 9h22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
      <path d="M24.5 34h41m-41 31h41" stroke="currentColor" stroke-dasharray="2 2" />
      <path class="receipt-preview__rule" d="M25.5 43.5h18m15 0h6m-39 13h18m15 0h6" stroke-width="2" stroke-linecap="round" />
      <path d="M25.5 73.5h12m12 0h15" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
    </g>
    <g v-else>
      <rect class="receipt-preview__paper" x="11.5" y="6.5" width="67" height="87" rx="3.5" />
      <path class="receipt-preview__rule" d="M18 34h54m-54 31h54" />
      <path
        :class="{ 'receipt-preview__brand': format === 'pdf' }"
        d="M19 16h32m-32 9h25m-25 48.5h14m20 0h18"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
      />
      <g v-if="format === 'pdf'" class="receipt-preview__brand">
        <rect x="18" y="39" width="10" height="9" rx="2" fill="currentColor" fill-opacity=".25" />
        <rect x="18" y="52" width="10" height="9" rx="2" fill="currentColor" fill-opacity=".25" />
        <path class="receipt-preview__rule" d="M32 43.5h23m9 0h7m-39 13h23m9 0h7" stroke-width="2" stroke-linecap="round" />
      </g>
      <g v-else>
        <path class="receipt-preview__rule" d="M19 43.5h23m22 0h7m-52 13h23m22 0h7" stroke-width="2" stroke-linecap="round" />
        <path d="M28 81v5m7-5v5m7-5v5m7-5v5m7-5v5" stroke="currentColor" />
        <path d="M31.5 81v5m7-5v5m7-5v5m7-5v5m7-5v5" stroke="currentColor" stroke-width="2" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{
  format: "pdf" | "standard" | "thermal";
  width: 58 | 80;
}>();
</script>

<style scoped>
.receipt-preview {
  --paper-rule: rgba(var(--v-theme-on-surface), .17);
  color: rgba(var(--v-theme-on-surface), .72);
}

.receipt-preview__paper {
  fill: rgb(var(--v-theme-surface));
  stroke: var(--paper-rule);
}

.receipt-preview__rule {
  stroke: var(--paper-rule);
}

.receipt-preview__brand {
  color: rgb(var(--v-theme-primary));
}
</style>
