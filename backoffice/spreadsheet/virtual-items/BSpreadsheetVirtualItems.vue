<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <div :class="{ 'b-spreadsheet-virtual-items--modern': modern }" :aria-busy="converting_file">
    <div :class="{ 'b-spreadsheet-virtual-items__picker': modern }">
      <div v-if="modern" class="b-spreadsheet-virtual-items__description">
        <v-icon size="22" aria-hidden="true">upload_file</v-icon>
        <div>
          <strong>{{ $t('add_virtual_item.modern.file_title') }}</strong>
          <p>{{ $t('add_virtual_item.modern.file_formats') }}</p>
        </div>
      </div>
      <v-file-input
        v-if="modern || !converted_file"
        v-model="input_files"
        :class="modern ? 'b-spreadsheet-virtual-items__input' : 'mb-6'"
        :disabled="!canSelectFile"
        :density="modern ? 'compact' : undefined"
        accept=".csv,.xls,.xlsx"
        prepend-icon=""
        hide-details
        :label="modern ? $t('importer.product_workspace.select_file') : 'Select virtual items .csv / .xls / .xlsx file'"
        show-size
        :variant="modern ? 'outlined' : 'solo'"
        @update:model-value="selectFile"
      >
        <template v-if="!modern" v-slot:prepend-inner>
          <img
            class="me-3"
            height="24"
            src="../../../assets/file/excel.svg"
            width="24"
          />
        </template>
      </v-file-input>
    </div>

    <b-spreadsheet-conversion-progress

      v-if="converting_file"

      :filename="file?.name"

    />

    <b-spreadsheet
      v-show="!converting_file"
      ref="sheet"
      :cols="cols"
      :headers="headers"
      :items="items"
      :modern="modern"
      :styler="styler"
    ></b-spreadsheet>
  </div>
</template>

<script lang="ts">
import BSpreadsheet from "../BSpreadsheet.vue";
import SpreadsheetMixin from "../../spreadsheet/mixins/SpreadsheetMixin";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const Papa = require("papaparse");

export default {
  name: "BSpreadsheetVirtualItems",
  mixins: [SpreadsheetMixin ],

  components: {
    BSpreadsheet,
  },
  props: {
    modern: Boolean,
    canSelectFile: {
      type: Boolean,
      default: true,
    },

    product: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    headers: null,
    items: null,

    input_files: null,
  }),

  computed: {
    outputs() {
      return this.product.outputs;
    },
    styler() {
      let out = {};
      this.outputs.forEach((item) => {
        out[item.name] = {
          type: "text",
        };
      });

      return out;
    },
    cols() {
      let out = [];
      this.outputs.forEach((item) => {
        out.push(item.name);
      });

      return out;
    },
  },
  watch: {},

  created() {},

  methods: {
    /**
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     * 🛑 DO NOT CHANGE IT!
     * This function is called externally.
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     * Triggered by the parent component to get a chunk of data for transmission to the server.
     * This function processes a dataset, splitting it into chunks based on the specified size.
     * It handles variant types and ensures that the data is correctly segmented.
     *
     * @param callback - Function to be called with each chunk of data.
     * @param chunk_size - The size of each data chunk; defaults to 100.
     * @param delay - The delay between processing each chunk; defaults to 3000ms.
     * @param onError - Callback function to be executed in case of an error.
     * @return {Promise<boolean>} - Returns a promise that resolves to true when data processing is complete.
     *
     * The function begins by verifying that necessary data (items and headers) is present.
     * If not, it invokes the onError callback and returns false. It then calculates the
     * dataset size and identifies indexes of products, excluding variants. For each chunk,
     * it slices the data and invokes the callback function with the current chunk, the progress,
     * and a flag indicating if it is the end of the data. The function returns true upon
     * successful completion of all data chunks.
     */
    async generateItemsJson(callback, chunk_size = 100, delay = 3000, onError) {
      if (this.converting_file || !this.items || !this.headers) {
        onError();

        return false;
      }

      const dataset_size = this.items.length;

      // Chunk by categories:
      for (let i = 0; i < dataset_size / chunk_size; i++) {
        let is_end = false;

        const start = i * chunk_size;
        let end = (i + 1) * chunk_size;

        if (end >= dataset_size) {
          is_end = true;
          end = dataset_size /*- 1*/;
        }

        console.log("i", i, "start", start, "end", end);

        await callback(
          [this.headers, ...this.items.slice(start, end)],
          is_end ? 100 : (100 * end) / dataset_size,
          is_end,
        );
        // await new Promise((res) => setTimeout(res, delay));

        if (is_end) break; // Make sure loop ended!
      }

      return true;
    },

    CheckValidFile(headers) {
      if (!headers) return false;
      return !this.cols.some((it) => {
        return !headers.includes(it);
      });
    },

    /**
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     * 🛑 DO NOT CHANGE IT!
     * This function is called by {@link SpreadsheetMixin}.
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     * Triggered when a CSV file is received, either directly from the user or from the server
     * following the conversion of an Excel file to CSV. The function parses the CSV file and
     * handles different scenarios based on the file content.
     *
     * The function uses the 'Papa.parse' method to parse the CSV file. Upon successful parsing,
     * it checks if the file format is valid. If it is a product CSV, it processes the file
     * accordingly. If it's identified as a category CSV, it saves the temporary data and
     * navigates to the 'BPageShopClassificationImporter'. In case of invalid format or parsing
     * error, it shows an error alert and updates the component state.
     *
     * Note: This function directly affects the UI by triggering alerts and routing based on the
     * file content and format.
     */

    parseFile() {
      const selectedFile = this.file;
      const version = this.conversion_version;
      const config = {
        complete: (results, file) => {
          if (this.file !== selectedFile || this.conversion_version !== version) {
            return;
          }
          //  console.log("Parsing complete:", results, file);
          NotificationService.showSuccessAlert(null, "Load CSV file completed.");
          this.loadCsvToSheet(results);

          let valid = this.CheckValidFile(this.headers);

          this.$emit("update:valid", valid);
        },
        error: () => {
          if (this.file !== selectedFile || this.conversion_version !== version) {
            return;
          }
          NotificationService.showErrorAlert(null, "Parsing error!");
          this.$emit("update:valid", false);
        },
      };

      Papa.parse(this.file, config);
    },
    loadCsvToSheet({ data, errors, meta }) {
      this.headers = null;
      this.items = null;

      this.$nextTick(() => {
        this.$refs.sheet.goFirst();
      });

      if (!data || !data.length) {
        NotificationService.showErrorAlert(null, "Can not read this file!");
      }

      const sheet = data;

      if (sheet.length > 0) this.headers = sheet[0];
      if (sheet.length > 1) {
        this.items = sheet.slice(1);
      }

      // Update after change prop:
      this.$nextTick(() => {
        this.$refs.sheet.showPagedData();
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-spreadsheet-virtual-items--modern {
  min-width: 0;

  .b-spreadsheet-virtual-items__picker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 12px;
    padding: 13px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.26);
    border-radius: 10px;
  }

  .b-spreadsheet-virtual-items__description {
    display: flex;
    align-items: center;
    gap: 10px;

    .v-icon,
    p {
      color: var(--sd-modern-muted);
    }

    strong {
      font-weight: 600;
    }

    p {
      margin: 0;
      font-size: var(--sd-modern-font-small);
    }
  }

  .b-spreadsheet-virtual-items__input {
    flex: 1 1 180px;
    min-width: 0;
    --v-input-control-height: 44px;
  }
}
</style>
