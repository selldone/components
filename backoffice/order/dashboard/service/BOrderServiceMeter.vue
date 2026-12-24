<template>
  <!-- One segment per part of the work, filled as far as it is done. The text beside it says the same. -->
  <span class="b-order-service-meter" aria-hidden="true"><i v-for="(value, index) in parts" :key="index"><b :style="{ inlineSize: value + '%' }"></b></i></span>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ values: number[] }>();
/** Many small parts are read as one bar. */
const parts = computed(() => (props.values.length > 12 ? [props.values.reduce((sum, value) => sum + value, 0) / props.values.length] : props.values));
</script>

<style lang="scss" scoped>
.b-order-service-meter {
  display: flex;
  gap: 3px;
  i { flex: 1; height: 6px; overflow: hidden; border-radius: 6px; background: rgba(var(--v-theme-on-surface), 0.11); }
  b { display: block; height: 100%; background: rgb(var(--v-theme-success)); transition: inline-size 0.2s; }
}
</style>
