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
  <div
    :class="{ 'b-spreadsheet-customers--modern text-start': modern }"
    :aria-busy="converting_file"
  >
    <template v-if="modern">
      <!-- One hidden native picker; the drop zone and the file row open it. -->
      <input
        ref="picker"
        class="b-spreadsheet-customers__picker"
        type="file"
        accept=".csv,.xls,.xlsx"
        tabindex="-1"
        aria-hidden="true"
        @change="pickFile"
      />

      <div v-if="!file" class="b-spreadsheet-customers__drop">
        <b-spreadsheet-customers-file-art />
        <div class="b-spreadsheet-customers__drop-copy">
          <p>{{ $t("importer.customer_workspace.drop_title") }}</p>
          <span>{{ $t("importer.customer_workspace.file_formats") }}</span>
        </div>
        <v-btn
          :disabled="!canSelectFile"
          class="sd-modern-button b-spreadsheet-customers__select"
          variant="outlined"
          @click="openPicker"
        >
          <v-icon start size="16">upload_file</v-icon>
          {{ $t("importer.customer_workspace.select_file") }}
        </v-btn>
      </div>

      <div v-else-if="!converting_file" class="b-spreadsheet-customers__file">
        <b-spreadsheet-customers-file-art
          :size="44"
          :badge="file_problem ? 'error' : 'check'"
        />
        <div class="b-spreadsheet-customers__file-text">
          <bdi class="b-spreadsheet-customers__file-name" :title="file_name">{{
            file_name || $t("importer.customer_workspace.converted")
          }}</bdi>
          <p
            :class="{ 'text-error': file_problem }"
            :role="file_problem ? 'alert' : 'status'"
            aria-live="polite"
          >
            {{ file_message }}
          </p>
        </div>
        <div class="b-spreadsheet-customers__file-actions">
          <v-btn
            :disabled="!canSelectFile"
            class="sd-modern-button"
            variant="text"
            @click="openPicker"
          >
            <v-icon start size="16">sync</v-icon>
            {{ $t("importer.customer_workspace.replace_file") }}
          </v-btn>
          <v-btn
            :aria-label="$t('importer.customer_workspace.remove_file')"
            :title="$t('importer.customer_workspace.remove_file')"
            :disabled="!canSelectFile"
            class="b-spreadsheet-customers__remove"
            icon
            variant="outlined"
            @click="removeFile"
          >
            <v-icon size="17">close</v-icon>
          </v-btn>
        </div>
      </div>
    </template>

    <v-file-input
      v-else-if="!converted_file"
      v-model="input_files"
      :disabled="!canSelectFile"
      accept=".csv,.xls,.xlsx"
      append-icon="attach"
      hide-details
      label="Select customers .csv / .xlsx file"
      show-size
      variant="outlined"
      @update:model-value="selectFile"
    >
      <template v-slot:prepend-inner>
        <img
          class="me-3"
          height="24"
          src="../../../assets/file/excel.svg"
          width="24"
        />
      </template>
    </v-file-input>

    <b-spreadsheet-conversion-progress

      v-if="converting_file"

      :filename="file?.name"

    />

    <!-- Modern preview: only for a usable file, on the everyday columns; "Show all columns" reveals the rest. -->
    <b-spreadsheet
      v-show="!converting_file && (!modern || file_state === 'ready')"
      ref="sheet"
      :cols="modern ? preview_cols : cols"
      :headers="headers"
      :items="items"
      :modern="modern"
      :styler="styler"
    ></b-spreadsheet>

    <import-invalid-character-error-dialog v-model="invalid_char">
    </import-invalid-character-error-dialog>
  </div>
</template>

<script lang="ts">
import BSpreadsheet from "../BSpreadsheet.vue";
import ImportInvalidCharacterErrorDialog from "../../spreadsheet/dialog/ImportInvalidCharacterErrorDialog.vue";
import {
  CustomersCsvFormat,
  CustomersCsvHeaders,
  CustomersCsvStyler,
} from "@selldone/core-js";
import SpreadsheetMixin from "../../spreadsheet/mixins/SpreadsheetMixin";
import BSpreadsheetCustomersFileArt from "./BSpreadsheetCustomersFileArt.vue";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const Papa = require("papaparse");

export default {
  name: "BSpreadsheetCustomers",
  mixins: [SpreadsheetMixin ],

  components: {
    BSpreadsheetCustomersFileArt,
    ImportInvalidCharacterErrorDialog,
    BSpreadsheet,
  },
  props: {
    modern: { type: Boolean, default: false },
    canSelectFile: {
      type: Boolean,
      default: true,
    },
    totalItems: {},
  },

  emits: ["update:fileName"],

  data: () => ({
    styler: CustomersCsvStyler,
    cols: CustomersCsvHeaders,
    // Birthday renders on two lines; it waits behind "Show all columns" with the full address.
    preview_cols: ["Name", "Email", "Phone", "Level", "Segments", "Sex", "Currency", "Country", "City"],

    headers: null,
    items: null,

    input_files: null,
    // A converted Excel file arrives as CSV data without a name; keep the one the merchant chose.
    file_name: null,
  }),

  computed: {
    file_state() {
      if (this.headers === null && this.items === null) return "reading";
      if (!CustomersCsvFormat.CheckValidFile(this.headers)) return "invalid";
      return this.items?.length ? "ready" : "empty";
    },
    file_problem() {
      return ["invalid", "empty"].includes(this.file_state);
    },
    file_message() {
      if (this.file_state === "reading") return this.$t("importer.customer_workspace.reading_file");
      if (this.file_state === "invalid") return this.$t("importer.customer_workspace.invalid_format");
      if (this.file_state === "empty") return this.$t("importer.customer_workspace.empty_file");
      const size = this.file?.size;
      return [
        typeof size === "number" ? this.numeralFormat(size, "0.[0] b") : null,
        this.converted_file ? this.$t("importer.customer_workspace.converted_note") : null,
        this.$t("importer.customer_workspace.customers_count", { count: this.$n(this.items.length) }, this.items.length),
      ]
        .filter(Boolean)
        .join(" · ");
    },
  },
  watch: {
    items() {
      this.$emit("update:totalItems", this.items ? this.items.length : 0);
    },
    file(value) {
      if (value?.name) this.file_name = value.name;
      else if (!value) this.file_name = null;
    },
    // Runs after the mixin's watcher: a dropped Excel file carries its original name here.
    temporary_data_pass(value) {
      if (value?.name) this.file_name = value.name;
    },
    file_name(value) {
      this.$emit("update:fileName", value);
    },
  },

  created() {},
  methods: {
    openPicker() {
      if (this.canSelectFile) this.$refs.picker?.click();
    },
    pickFile(event) {
      const input = event.target;
      const file = input.files?.[0];
      input.value = ""; // Choosing the same file again must still load it.
      if (file && this.canSelectFile) this.selectFile(file);
    },
    removeFile() {
      if (this.canSelectFile) this.resetToDefault();
    },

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

    async generateCustomersJson(
      callback,
      chunk_size = 100,
      delay = 3000,
      onError,
    ) {
      if (this.converting_file || !this.items || !this.headers) {
        onError();

        return false;
      }

      const dataset_size = this.items.length;
      //console.log("dataset_size",dataset_size,this.items);

      // Chunk customers:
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
        //    await new Promise((res) => setTimeout(res, delay));

        if (is_end) break; // Make sure loop ended!
      }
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

          let valid = CustomersCsvFormat.CheckValidFile(this.headers);

          this.$emit("update:valid", valid);
        },
        error: () => {
          if (this.file !== selectedFile || this.conversion_version !== version) {
            return;
          }
          NotificationService.showErrorAlert(null, "Parsing error!");
          this.$emit("update:valid", false);

          this.file = null;
          this.converted_file = false;
        },
      };

      Papa.parse(this.file, config);
    },
    loadCsvToSheet({ data, errors, meta }) {
      console.log("Start load csv...");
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

      // Validate header:
      if (!this.isValidCustomersCsv(this.headers)) {
        this.items = [];
        NotificationService.showErrorAlert(null, "Invalid customers format.");
        return;
      }

      if (sheet.length > 0) this.headers = sheet[0];

      if (sheet.length > 1) {
        this.items = sheet.slice(1).filter((it) => {
          // AUTO FIX 1 : Filter empty rows!
          //console.log('filter',it)
          return it.length > 1 && it.some((x) => x.length); // Remove empty rows (without user name!)
        });
      }

      // Check invalid character UTF8:
      function hasInvalidChar(arr) {
        if (Array.isArray(arr)) return arr.some((i) => hasInvalidChar(i));
        else if (typeof arr === "string") return arr.includes("���");
        return false;
      }

      this.invalid_char = hasInvalidChar(sheet);

      // Update after change prop:
      this.$nextTick(() => {
        this.$refs.sheet.showPagedData();
      });
    },

    isValidCustomersCsv(headers) {
      return (
        !!headers?.includes("Name") && // An unreadable file has no header row.
        (headers.includes("Phone") || headers.includes("Email"))
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.b-spreadsheet-customers--modern {
  min-width: 0;

  .b-spreadsheet-customers__picker {
    display: none;
  }

  .b-spreadsheet-customers__drop,
  .b-spreadsheet-customers__file {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .b-spreadsheet-customers__drop {
    padding: 18px;
    padding-inline-start: 20px;
    border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }

  .b-spreadsheet-customers__drop-copy {
    flex: 1;
    min-width: 0;
    p {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
    }
    span {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 21px;
    }
  }

  .b-spreadsheet-customers__select {
    flex: none;
    border-color: rgba(var(--v-theme-on-surface), 0.2);
  }

  .b-spreadsheet-customers__file {
    flex-wrap: wrap;
    gap: 12px 14px;
    padding: 12px;
    padding-inline-start: 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
  }

  .b-spreadsheet-customers__file-text {
    flex: 1 1 160px;
    min-width: 0;
    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  .b-spreadsheet-customers__file-name {
    display: block;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .b-spreadsheet-customers__file-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    > .sd-modern-button {
      min-height: 40px;
      padding-inline: 12px;
      font-size: 13px;
    }
  }

  .b-spreadsheet-customers__remove {
    width: 36px;
    height: 36px;
    border-color: var(--sd-modern-border);
    border-radius: 10px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Data preview ━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Customer importer canvas: a framed table with compact rows. The shared
  // modern table forces its spacing with !important, so these must too.
  :deep(.b-spreadsheet__table) {
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    overflow: hidden;
  }
  :deep(.b-spreadsheet__table thead > tr > th) {
    height: 34px !important;
    padding: 8px 12px !important;
    border-block-start: 0;
  }
  :deep(.b-spreadsheet__table tbody > tr > td),
  :deep(.b-spreadsheet__table tbody > tr > th) {
    height: 36px !important;
    padding: 9px 12px !important;
    border-block-end-color: rgba(var(--v-theme-on-surface), 0.06) !important;
    font-size: 12.5px;
    line-height: 18px;
    white-space: nowrap;
  }
  :deep(.b-spreadsheet__table .b-spreadsheet__row-number) {
    font-size: 12px;
    text-align: end;
  }
  // The canvas keeps the "Invalid value" marker beside the value, so rows stay one line tall.
  :deep(.b-spreadsheet__table td.not-valid > .b--spreadsheet-value-cell) {
    display: inline-block;
  }
  :deep(.b-spreadsheet__table .b-spreadsheet__invalid) {
    display: inline-flex;
    vertical-align: top;
    gap: 4px;
    margin: 0;
    margin-inline-start: 8px;
    font-size: 12.5px;
    line-height: 18px;
    .v-icon {
      align-self: center;
    }
  }
  // Level: medal and code on one line; empty levels and Sex have no picture.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell img) {
    margin: 0 6px 0 0 !important;
    vertical-align: -3px;
    &:not([src]) {
      display: none;
    }
  }
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell small) {
    font-size: 12px;
  }
  :deep(.sd-modern-table-footer) {
    margin-block: 12px 0 !important;
    padding-block-start: 0;
    border: 0;
  }

  @media (max-width: 599px) {
    .b-spreadsheet-customers__drop {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
    }
    .b-spreadsheet-customers__select {
      width: 100%;
      min-height: 44px;
    }
    .b-spreadsheet-customers__file-actions {
      width: 100%;
    }
    .b-spreadsheet-customers__remove {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
