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
    :title="$t(thermalOnly ? 'process_center.receipt_export.thermal_title' : 'process_center.receipt_export.title')"
    :trigger-label="$t('process_center.menu.receipt')"
    trigger-icon="fa:fas fa-scroll"
    heading-icon="receipt"
    :options="options"
    :format-label="$t('process_center.receipt_export.format')"
    :action-label="$t(isThermal ? 'process_center.receipt_export.print' : 'process_center.receipt_export.open_pdf')"
    :href="receiptUrl"
    :width="thermalOnly ? 460 : undefined"
  >
    <template v-if="$slots.activator" #activator="slotProps">
      <slot name="activator" v-bind="slotProps" />
    </template>

    <template #preview="{ format }">
      <b-process-center-receipt-preview :format="format" :width="rollWidth" />
    </template>

    <template v-if="thermalOnly" #standalone-preview>
      <b-process-center-receipt-preview format="thermal" :width="rollWidth" />
    </template>

    <template v-if="isThermal" #details="{ id }">
      <fieldset class="receipt-roll">
        <legend>{{ $t("process_center.receipt_export.roll_width") }}</legend>
        <div class="receipt-roll__widths">
          <label v-for="width in rollWidths" :key="width">
            <input v-model="rollWidth" type="radio" :name="id + '-width'" :value="width" />
            <span>{{ $t("process_center.receipt_export.width_mm", { width: $n(width) }) }}</span>
          </label>
        </div>
        <p>{{ $t("process_center.receipt_export.print_hint") }}</p>
      </fieldset>
    </template>
  </b-process-center-document-print-sheet>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { OrderExportPdfType } from "@selldone/core-js/enums/order/OrderExportPdfType.ts";
import BProcessCenterDocumentPrintSheet from "../BProcessCenterDocumentPrintSheet.vue";
import BProcessCenterReceiptPreview from "./BProcessCenterReceiptPreview.vue";

const formats = ["pdf", "standard", "thermal"] as const;
const rollWidths = [58, 80] as const;

export default defineComponent({
  name: "BProcessCenterPrintReceiptButton",
  components: { BProcessCenterDocumentPrintSheet, BProcessCenterReceiptPreview },
  inject: ["$shop"],
  props: {
    basket: {
      type: Object,
      required: true,
    },
    pos: Boolean,
    thermalOnly: Boolean,
  },
  data() {
    return {
      rollWidths,
      selected: "pdf" as (typeof formats)[number],
      rollWidth: 80 as (typeof rollWidths)[number],
    };
  },
  computed: {
    options() {
      return this.thermalOnly ? [] : formats.map((value) => ({
        value,
        title: this.$t(`process_center.receipt_export.${value}_title`),
        description: this.$t(`process_center.receipt_export.${value}_description`),
      }));
    },
    isThermal(): boolean {
      return this.thermalOnly || this.selected === "thermal";
    },
    receiptUrl(): string {
      const format = this.thermalOnly ? "thermal" : this.selected;
      const render = format === "thermal" ? `thermal-${this.rollWidth}` as const : format;
      const api = window.API;
      const type = OrderExportPdfType.RECEIPT;
      return this.pos
        ? api.GET_POS_ORDERS_PDF(this.$shop.id, this.basket.id, type, render)
        : api.GET_ORDERS_PDF(this.$shop.id, this.basket.id, type, render);
    },
  },
});
</script>

<style scoped lang="scss">
.receipt-roll {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;

  legend {
    margin-block-end: 6px;
    padding: 0;
    font-weight: 650;
  }

  p {
    margin: 8px 0 0;
    color: var(--document-muted);
  }

  &__widths {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    label {
      display: flex;
      align-items: center;
      gap: 8px;
      min-block-size: 44px;
      padding-inline: 12px;
      border: 1px solid var(--document-line);
      border-radius: 8px;
      cursor: pointer;
    }

    label:has(input:checked) {
      border-color: rgb(var(--v-theme-primary));
    }

    label:has(input:focus-visible) {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }

    input {
      flex: none;
      inline-size: 17px;
      block-size: 17px;
      margin: 0;
      accent-color: rgb(var(--v-theme-primary));
    }
  }
}
</style>
