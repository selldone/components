<template>
  <div class="sd-modern-title b-product-overview-title">
    <component
      :is="icons[icon]"
      class="b-product-overview-title__icon"
      :size="22"
      :stroke-width="1.8"
      aria-hidden="true"
      focusable="false"
    />
    <div><slot /></div>
  </div>
</template>

<script setup lang="ts">
import {
  Archive,
  BellRing,
  Boxes,
  Cable,
  ChartNoAxesCombined,
  ClipboardList,
  FileDown,
  FileText,
  MessagesSquare,
  Star,
  Store,
  Tag,
  Truck,
  Wallet,
  Workflow,
} from "@lucide/vue";

const icons = {
  archive: Archive,
  "bell-ring": BellRing,
  boxes: Boxes,
  cable: Cable,
  "chart-no-axes-combined": ChartNoAxesCombined,
  "clipboard-list": ClipboardList,
  "file-down": FileDown,
  "file-text": FileText,
  "messages-square": MessagesSquare,
  star: Star,
  store: Store,
  tag: Tag,
  truck: Truck,
  wallet: Wallet,
  workflow: Workflow,
};

defineProps<{ icon: keyof typeof icons }>();
</script>

<style scoped lang="scss">
.b-product-overview-title.sd-modern-title {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  text-align: start;

  > div { min-width: 0; }

  .b-product-overview-title__icon {
    justify-self: center;
    color: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 65%, rgb(var(--v-theme-surface)));
  }

  :slotted(.sd-modern-title-text) {
    margin: 0;
    color: rgb(var(--v-theme-on-surface));
    font-size: 20px;
    font-weight: 550;
    line-height: 1.22;
    letter-spacing: -.015em;
    overflow-wrap: anywhere;
  }

  :slotted(.sd-modern-subtitle) {
    margin: 7px 0 0;
    color: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 63%, rgb(var(--v-theme-surface)));
    font-size: 16px;
    font-weight: 400;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
}

@media (max-width: 390px) {
  .b-product-overview-title.sd-modern-title { gap: 13px; }
}
</style>
