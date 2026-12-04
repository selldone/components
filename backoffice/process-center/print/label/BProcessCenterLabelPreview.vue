<template>
  <svg viewBox="0 0 128 112" fill="none" aria-hidden="true" focusable="false">
    <rect
      :x="(128 - page.width) / 2"
      :y="(112 - page.height) / 2"
      :width="page.width"
      :height="page.height"
      rx="3"
      fill="rgb(var(--v-theme-surface))"
      stroke="currentColor"
      stroke-opacity=".23"
    />
    <svg
      :x="(128 - page.width) / 2 + 5"
      :y="(112 - page.height) / 2 + 5"
      :width="page.width - 10"
      :height="page.height - 10"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <rect x="3" y="4" width="94" height="92" stroke="currentColor" stroke-opacity=".42" vector-effect="non-scaling-stroke" />
      <path d="M3 32h94M3 73h94M65 4v28" stroke="currentColor" stroke-opacity=".32" vector-effect="non-scaling-stroke" />
      <path d="M13 12h24M13 20h36M72 12h18M13 81h32M54 81h32" stroke="currentColor" stroke-opacity=".48" stroke-linecap="round" />
      <path d="M13 45h48" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      <path d="M13 54h57m-57 8h35m-35 28h23m18 0h19" stroke="currentColor" stroke-opacity=".55" stroke-linecap="round" />
      <path d="M72 20v6m4-6v6m4-6v6m5-6v6m4-6v6" stroke="currentColor" stroke-width="2" />
    </svg>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ page: { width: number; height: number } }>();
</script>
