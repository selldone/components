<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
<template>
  <b-process-center-document-print-sheet
    v-model="selected"
    :basket="basket"
    :title="$t('process_center.menu.label')"
    :trigger-label="$t('process_center.menu.label')"
    trigger-icon="fa:fas fa-receipt"
    heading-icon="package"
    :options="options"
    :format-label="$t('process_center.label_export.format')"
    :action-label="$t('process_center.label_export.open_pdf')"
    :href="labelUrl"
  >
    <template v-if="$slots.activator" #activator="slotProps">
      <slot name="activator" v-bind="slotProps" />
    </template>

    <template #preview="{ format }">
      <b-process-center-label-preview :page="pages[format]" />
    </template>

    <template #details>
      <p class="label-print-hint">{{ $t("process_center.label_export.print_hint") }}</p>
    </template>
  </b-process-center-document-print-sheet>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { OrderExportPdfType } from "@selldone/core-js/enums/order/OrderExportPdfType.ts";
import BProcessCenterDocumentPrintSheet from "../BProcessCenterDocumentPrintSheet.vue";
import BProcessCenterLabelPreview from "./BProcessCenterLabelPreview.vue";

const pages = {
  a5: { width: 104, height: 73.3 },
  square: { width: 84, height: 84 },
  "thermal-4x6": { width: 60, height: 90 },
} as const;

type LabelFormat = keyof typeof pages;
const formats = Object.keys(pages) as LabelFormat[];

export default defineComponent({
  name: "BProcessCenterPrintLabelButton",
  components: { BProcessCenterDocumentPrintSheet, BProcessCenterLabelPreview },
  inject: ["$shop"],
  props: {
    basket: {
      type: Object,
      required: true,
    },
    pos: Boolean,
  },
  data() {
    return { pages, selected: "a5" as LabelFormat };
  },
  computed: {
    options() {
      return formats.map((value) => ({
        value,
        title: this.$t(`process_center.label_export.${value}_title`),
        description: this.$t(`process_center.label_export.${value}_description`),
      }));
    },
    labelUrl(): string {
      const size = this.selected === "a5" ? null : this.selected;
      const api = window.API;
      const type = OrderExportPdfType.LABEL;
      return this.pos
        ? api.GET_POS_ORDERS_PDF(this.$shop.id, this.basket.id, type, "pdf", size)
        : api.GET_ORDERS_PDF(this.$shop.id, this.basket.id, type, "pdf", size);
    },
  },
});
</script>

<style scoped>
.label-print-hint {
  margin: 0;
  color: var(--document-muted);
}
</style>
