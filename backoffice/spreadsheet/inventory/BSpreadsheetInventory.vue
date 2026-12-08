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
    :class="{ 'b-spreadsheet-inventory--modern text-start': modern }"
    :aria-busy="converting_file"
  >
    <template v-if="modern">
      <!-- One hidden native picker; the drop zone and the file row open it. -->
      <input
        ref="picker"
        class="b-spreadsheet-inventory__picker"
        type="file"
        accept=".csv,.xls,.xlsx"
        tabindex="-1"
        aria-hidden="true"
        @change="pickFile"
      />

      <div v-if="!file" class="b-spreadsheet-inventory__drop">
        <b-spreadsheet-inventory-file-art />
        <div class="b-spreadsheet-inventory__drop-copy">
          <p>{{ $t("importer.inventory_workspace.drop_title") }}</p>
          <span>{{ $t("importer.inventory_workspace.file_formats") }}</span>
        </div>
        <v-btn
          :disabled="!canSelectFile"
          class="sd-modern-button b-spreadsheet-inventory__select"
          variant="outlined"
          @click="openPicker"
        >
          <v-icon start size="16">upload_file</v-icon>
          {{ $t("importer.inventory_workspace.select_file") }}
        </v-btn>
      </div>

      <div
        v-else-if="!converting_file"
        class="b-spreadsheet-inventory__file"
        :class="{ '-problem': file_problem }"
      >
        <b-spreadsheet-inventory-file-art
          :size="44"
          :badge="file_problem ? 'error' : file_state === 'ready' ? 'check' : 'none'"
        />
        <div class="b-spreadsheet-inventory__file-text">
          <bdi class="b-spreadsheet-inventory__file-name" :title="file_name">{{
            file_name || $t("importer.inventory_workspace.converted")
          }}</bdi>
          <p
            :class="{ 'text-error': file_problem }"
            :role="file_problem ? 'alert' : 'status'"
            aria-live="polite"
          >
            {{ file_message }}
          </p>
        </div>
        <!-- The format is found from the header row, never chosen. -->
        <span v-if="file_state === 'ready'" class="b-spreadsheet-inventory__format">
          <span>{{ $t("importer.inventory_workspace.format") }}</span>
          <b>{{
            $t("importer.inventory_workspace.formats." + inventory_import_type.code + ".name")
          }}</b>
        </span>
        <div class="b-spreadsheet-inventory__file-actions">
          <v-btn
            :disabled="!canSelectFile"
            class="sd-modern-button"
            variant="text"
            @click="openPicker"
          >
            <v-icon start size="16">sync</v-icon>
            {{ $t("importer.inventory_workspace.replace_file") }}
          </v-btn>
          <v-btn
            :aria-label="$t('importer.inventory_workspace.remove_file')"
            :title="$t('importer.inventory_workspace.remove_file')"
            :disabled="!canSelectFile"
            class="b-spreadsheet-inventory__remove"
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
      label="Select inventory .csv / .xlsx file..."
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
          alt=""
        />
      </template>
    </v-file-input>

    <b-spreadsheet-conversion-progress

      v-if="converting_file"

      :filename="file?.name"

    />

    <!-- Modern mode previews only a usable file; problems stay on the file row. -->
    <b-spreadsheet
      v-show="!converting_file && (!modern || file_state === 'ready')"
      ref="sheet"
      :cols="cols"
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
import {
  InventoryCsvFormat,
  InventoryCsvHeaders,
  InventoryCsvStyler,
  InventoryImportType,
} from "@selldone/core-js";
import BSpreadsheet from "../BSpreadsheet.vue";
import ImportInvalidCharacterErrorDialog from "../../spreadsheet/dialog/ImportInvalidCharacterErrorDialog.vue";
import SpreadsheetMixin from "../../spreadsheet/mixins/SpreadsheetMixin";
import BSpreadsheetInventoryFileArt from "./BSpreadsheetInventoryFileArt.vue";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const Papa = require("papaparse");

export default {
  name: "BSpreadsheetInventory",
  mixins: [SpreadsheetMixin ],

  emits: ["update:valid", "update:totalItems", "update:importType", "update:fileName", "update:fileState"],
  components: {
    BSpreadsheetInventoryFileArt,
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

  data: () => ({
    styler: InventoryCsvStyler,
    cols: InventoryCsvHeaders,

    headers: null,
    items: null,

    inventory_import_type: null,

    input_files: null,
    // A converted Excel file arrives as CSV data without a name or size; keep the chosen file's.
    file_name: null,
    file_size: null,
    read_done: false,
  }),

  computed: {
    // null (no file) | converting | reading | invalid | empty | ready
    file_state() {
      if (this.converting_file) return "converting";
      if (!this.file) return null;
      // A file with no header text has nothing to match: call it empty, not "missing columns".
      if (!this.headers?.some((header) => String(header).trim())) {
        return this.read_done ? "empty" : "reading";
      }
      if (!this.inventory_import_type) return "reading";
      // Same rule as parseFile(): every required column of the detected format.
      if (this.inventory_import_type.permanent_headers.some((header) => !this.headers.includes(header))) {
        return "invalid";
      }
      return this.items?.length ? "ready" : "empty";
    },
    file_problem() {
      return ["invalid", "empty"].includes(this.file_state);
    },
    // A rejected header row falls back to the full format, which lists 19 columns. Name the
    // format it was closest to instead: fewest missing columns, then fewest unknown ones.
    header_issue() {
      const headers = this.headers || [];
      return Object.values(InventoryImportType)
        .map((type) => ({
          missing: type.permanent_headers.filter((header) => !headers.includes(header)),
          extra: headers.filter(
            (header) => !type.permanent_headers.includes(header) && !type.optional_header.includes(header),
          ),
        }))
        .sort((a, b) => a.missing.length - b.missing.length || a.extra.length - b.extra.length)[0];
    },
    file_message() {
      const copy = (key, ...args) => this.$t("importer.inventory_workspace." + key, ...args);
      if (this.file_state === "reading") return copy("reading_file");
      if (this.file_state === "empty") return copy("empty_file");
      if (this.file_state === "invalid") {
        const { missing, extra } = this.header_issue;
        const columns = missing.length ? missing : extra;
        return copy(missing.length ? "missing_columns" : "extra_columns", { columns: this.columnList(columns) }, columns.length);
      }
      if (this.file_state !== "ready") return "";
      return [
        typeof this.file_size === "number" ? this.numeralFormat(this.file_size, "0.[0] b") : null,
        this.converted_file ? copy("converted") : null,
        copy("rows_count", { count: this.$n(this.items.length) }, this.items.length),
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
      if (value?.name) {
        this.file_name = value.name;
        this.file_size = value.size ?? null;
      } else if (!value) {
        this.file_name = null;
        this.file_size = null;
      }
    },
    // Runs after the mixin's watcher: a dropped Excel file carries its original name here.
    temporary_data_pass(value) {
      if (value?.name) {
        this.file_name = value.name;
        this.file_size = value.size ?? null;
      }
    },
    file_name(value) {
      this.$emit("update:fileName", value);
    },
    file_state: {
      handler(value) {
        this.$emit("update:fileState", value);
      },
      immediate: true,
    },
  },

  created() {
    const { name, size } = this.temporary_data_pass || {};
    if (name) {
      this.file_name = name;
      this.file_size = size ?? null;
    }
  },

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
    columnList(columns) {
      const names = columns.map(
        (column) => String(column).trim() || this.$t("importer.inventory_workspace.blank_column"),
      );
      return names.length > 3
        ? `${names.slice(0, 3).join(", ")} +${this.$n(names.length - 3)}`
        : names.join(", ");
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
    async generateInventoryJson(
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
      const index_type = this.headers.indexOf("Type");

      let products_indexes = [];
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        if (item[index_type] !== "VARIANT") {
          products_indexes.push(i);
        }
      }
      // Set last item: (If is variant!)
      if (this.items[this.items.length - 1][index_type] === "VARIANT") {
        products_indexes.push(this.items.length - 1);
      }

      console.log("products_indexes", products_indexes);

      // Chunk by products:
      for (let i = 0; i <= products_indexes.length / chunk_size; i++) {
        let is_end = false;

        const start_index = i * chunk_size;
        let end_index = (i + 1) * chunk_size;
        if (end_index >= products_indexes.length) {
          is_end = true;
          end_index = products_indexes.length - 1;
        }

        const start = products_indexes[start_index];
        const end = products_indexes[end_index];

        if (start === undefined || end === undefined) break; // Make sure start & end is valid!

        console.log("i", i, "start", start, "end", end, "is_end", is_end);

        await callback(
          [this.headers, ...this.items.slice(start, end + 1)], // +1 : end of slice in js
          is_end ? 100 : (100 * end) / dataset_size,
          is_end,
        );
        //  await new Promise((res) => setTimeout(res, delay));

        if (is_end) break; // Make sure loop ended!
      }

      return true;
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
      // An Excel file dropped on the inventory list arrives here unconverted: convert it first.
      if (!this.converted_file && /\.xlsx?$/i.test(this.file?.name || "")) {
        return this.parseOrConvertFile();
      }

      const selectedFile = this.file;
      const version = this.conversion_version;
      this.read_done = false;
      const config = {
        complete: (results, file) => {
          if (this.file !== selectedFile || this.conversion_version !== version) {
            return;
          }
          this.read_done = true;
          //  console.log("Parsing complete:", results, file);
          NotificationService.showSuccessAlert(null, "Load CSV file completed.");
          this.loadCsvToSheet(results);

          // A file without a header row has no format.
          this.inventory_import_type = this.headers
            ? InventoryCsvFormat.GetInventoryImportType(this.headers)
            : null;
          this.$emit("update:importType", this.inventory_import_type);

          let valid = InventoryCsvFormat.CheckValidFile(
            this.headers,
            this.inventory_import_type,
          );

          if (!valid) {
            NotificationService.showErrorAlert(
              null,
              "Invalid file format!<hr>" + InventoryCsvFormat.LastError,
            );
          }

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
        this.items = sheet.slice(1).filter((it) => {
          // AUTO FIX 1 : Filter empty rows!
          //console.log('filter',it)
          return it.length > 1 && it.some((x) => x.length); // Remove empty rows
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
  },
};
</script>

<style lang="scss" scoped>
// Inventory importer canvas: drop zone, file row and a framed preview (same as the vendor importer).
.b-spreadsheet-inventory--modern {
  min-width: 0;

  .b-spreadsheet-inventory__picker {
    display: none;
  }

  .b-spreadsheet-inventory__drop,
  .b-spreadsheet-inventory__file {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .b-spreadsheet-inventory__drop {
    padding: 18px;
    padding-inline-start: 20px;
    border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }

  .b-spreadsheet-inventory__drop-copy {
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

  .b-spreadsheet-inventory__select {
    flex: none;
    border-color: rgba(var(--v-theme-on-surface), 0.2);
  }

  .b-spreadsheet-inventory__file {
    flex-wrap: wrap;
    gap: 12px 14px;
    padding: 12px;
    padding-inline-start: 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
    &.-problem {
      border-color: rgba(var(--v-theme-error), 0.35);
    }
  }

  .b-spreadsheet-inventory__file-text {
    flex: 1 1 160px;
    min-width: 0;
    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  .b-spreadsheet-inventory__file-name {
    display: block;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .b-spreadsheet-inventory__format {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 26px;
    padding: 0 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 999px;
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    > span {
      color: var(--sd-modern-muted);
    }
    > b {
      font-weight: 500;
    }
  }

  .b-spreadsheet-inventory__file-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    > .sd-modern-button {
      min-height: 40px;
      padding-inline: 12px;
      font-size: 13px;
    }
  }

  .b-spreadsheet-inventory__remove {
    width: 36px;
    height: 36px;
    border-color: var(--sd-modern-border);
    border-radius: 10px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Data preview ━━━━━━━━━━━━━━━━━━━━━━━━━━
  // The shared modern table forces its spacing with !important, so these must too.
  :deep(.s--spreadsheet) {
    min-width: 0;
  }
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
  }
  :deep(.b-spreadsheet__table .b-spreadsheet__row-number) {
    font-size: 12px;
    text-align: end;
  }
  :deep(.sd-modern-table-footer) {
    margin-block: 12px 0 !important;
    padding-block-start: 0;
    border: 0;
  }

  @media (max-width: 599px) {
    .b-spreadsheet-inventory__drop {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
    }
    .b-spreadsheet-inventory__select {
      width: 100%;
      min-height: 44px;
    }
    .b-spreadsheet-inventory__file-actions {
      width: 100%;
    }
    .b-spreadsheet-inventory__remove {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
