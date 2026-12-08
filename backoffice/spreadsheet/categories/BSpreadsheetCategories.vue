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
    class="b-spreadsheet-categories text-start"
    :class="{ 'b-spreadsheet-categories--modern': modern }"
    :aria-busy="converting_file"
  >
    <template v-if="modern">
      <!-- One hidden native picker; the drop zone and the file row open it. -->
      <input
        ref="picker"
        class="b-spreadsheet-categories__picker"
        type="file"
        accept=".csv,.xls,.xlsx"
        tabindex="-1"
        aria-hidden="true"
        @change="pickFile"
      />

      <div v-if="!file" class="b-spreadsheet-categories__drop">
        <b-spreadsheet-vendors-file-art />
        <div class="b-spreadsheet-categories__drop-copy">
          <p>{{ $t("importer.category_workspace.drop_title") }}</p>
          <span>{{ $t("importer.category_workspace.file_formats") }}</span>
        </div>
        <v-btn
          :disabled="!canSelectFile"
          class="sd-modern-button b-spreadsheet-categories__select"
          variant="outlined"
          @click="openPicker"
        >
          <v-icon start size="16">upload_file</v-icon>
          {{ $t("importer.category_workspace.select_file") }}
        </v-btn>
      </div>

      <div v-else-if="!converting_file" class="b-spreadsheet-categories__file">
        <span class="b-spreadsheet-categories__file-art">
          <b-spreadsheet-vendors-file-art
            :size="44"
            :badge="parse_state === 'ready' ? 'check' : 'none'"
          />
          <!-- Same 52px grid as the artwork: a red badge for files that cannot be imported. -->
          <svg
            v-if="file_problem"
            class="b-spreadsheet-categories__file-error"
            viewBox="0 0 52 52"
            width="44"
            height="44"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="40" cy="40" r="9" />
            <path d="M40 35.5v5M40 43.6v.2" />
          </svg>
        </span>
        <div class="b-spreadsheet-categories__file-text">
          <bdi class="b-spreadsheet-categories__file-name" :title="display_name">{{
            display_name
          }}</bdi>
          <p :role="file_problem ? 'alert' : 'status'" aria-live="polite">
            {{ file_message }}
          </p>
        </div>
        <div class="b-spreadsheet-categories__file-actions">
          <v-btn
            :disabled="!canSelectFile"
            class="sd-modern-button"
            variant="text"
            @click="openPicker"
          >
            <v-icon start size="16">sync</v-icon>
            {{ $t("importer.category_workspace.replace_file") }}
          </v-btn>
          <v-btn
            :aria-label="$t('importer.category_workspace.remove_file')"
            :title="$t('importer.category_workspace.remove_file')"
            :disabled="!canSelectFile"
            class="b-spreadsheet-categories__remove"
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
      v-else
      v-model="input_files"
      :disabled="!canSelectFile"
      :loading="parse_state === 'reading'"
      accept=".csv,.xls,.xlsx"
      clearable
      hide-details
      label="Select categories .csv / .xls / .xlsx file"
      show-size
      variant="outlined"
      @update:model-value="selectFile"
    >
      <template #prepend-inner>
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
import {
  CategoriesCsvFormat,
  CategoriesCsvHeaders,
  CategoriesCsvStyler,
} from "@selldone/core-js";
import { ProductsCsvFormat } from "@selldone/core-js";
import BSpreadsheet from "../BSpreadsheet.vue";
import SpreadsheetMixin from "../mixins/SpreadsheetMixin";
import BSpreadsheetVendorsFileArt from "../vendors/BSpreadsheetVendorsFileArt.vue";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { TemporaryDataHelper } from "../../../utils/temporary-data/TemporaryDataHelper";

const Papa = require("papaparse");

export default {
  name: "BSpreadsheetCategories",
  mixins: [SpreadsheetMixin],

  components: {
    BSpreadsheet,
    BSpreadsheetVendorsFileArt,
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
    styler: CategoriesCsvStyler,
    cols: CategoriesCsvHeaders,

    headers: null,
    items: null,

    input_files: null,
    parse_state: "idle",
    parse_version: 0,
    // Conversion replaces `file` with CSV text; the file row keeps the one the merchant chose.
    source_file: null,
  }),

  computed: {
    display_name() {
      return (
        this.source_file?.name ||
        this.temporary_data_pass?.name ||
        this.file?.name ||
        ""
      );
    },
    file_problem() {
      return ["empty", "invalid", "error"].includes(this.parse_state);
    },
    file_message() {
      const copy = (key, ...args) =>
        this.$t("importer.category_workspace." + key, ...args);
      if (this.parse_state === "ready") {
        const size = (this.source_file || this.file)?.size;
        const count = this.items.length;
        return [
          typeof size === "number" ? this.numeralFormat(size, "0.[0] b") : null,
          this.converted_file ? copy("converted") : null,
          copy("categories_count", { count: this.$n(count) }, count),
        ]
          .filter(Boolean)
          .join(" · ");
      }
      return copy(
        {
          empty: "empty_file",
          invalid: "invalid_format",
          error: "parsing_error",
        }[this.parse_state] || "reading_file",
      );
    },
  },
  watch: {
    items() {
      this.$emit("update:totalItems", this.items ? this.items.length : 0);
    },
    // Runs after the mixin's watcher, which already loads the handed-over file.
    temporary_data_pass() {
      this.source_file = null;
    },
    display_name: {
      handler(value) {
        this.$emit("update:fileName", value || null);
      },
      immediate: true,
    },
  },

  beforeUnmount() {
    this.parse_version++;
  },

  methods: {
    openPicker() {
      if (this.canSelectFile) this.$refs.picker?.click();
    },
    pickFile(event) {
      const input = event.target;
      const file = input.files?.[0];
      input.value = ""; // Choosing the same file again must still load it.
      this.openFile(file);
    },
    /**
     * Loads a file chosen in the picker or dropped on the importer page.
     * Excel files go through the mixin's existing conversion.
     */
    openFile(file) {
      if (!file || !this.canSelectFile) return;
      this.selectFile(file);
      this.source_file = file;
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
    async generateCategoriesJson(
      callback,
      chunk_size = 100,
      delay = 3000,
      onError,
    ) {
      if (
        this.converting_file ||
        !this.items?.length ||
        !this.headers ||
        this.parse_state !== "ready"
      ) {
        onError();

        return false;
      }

      const dataset_size = this.items.length;

      // Chunk categories:
      for (let i = 0; i < dataset_size / chunk_size; i++) {
        let is_end = false;

        const start = i * chunk_size;
        let end = (i + 1) * chunk_size;

        if (end >= dataset_size) {
          is_end = true;
          end = dataset_size /*- 1*/;
        }

        await callback(
          [this.headers, ...this.items.slice(start, end)],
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
      // Temporary route data changes before this importer unmounts.
      if (
        this.preventClearTemporaryDataFlag &&
        TemporaryDataHelper.Get(this)?.file === this.file
      )
        return;
      let file = this.file;
      // Conversion returns CSV text; the native picker still needs a real File.
      if (typeof file === "string") {
        const selected = Array.isArray(this.input_files)
          ? this.input_files[0]
          : this.input_files;
        const name =
          selected?.name?.replace(/\.xlsx?$/i, ".csv") || "categories.csv";
        file = new File([file], name, { type: "text/csv" });
        this.file = file;
      }
      if (!file) {
        this.resetToDefault();
        return;
      }
      const version = ++this.parse_version;
      this.input_files = file;
      this.parse_state = "reading";
      this.preventClearTemporaryDataFlag = false;
      this.headers = null;
      this.items = null;
      this.$emit("update:valid", false);
      const config = {
        skipEmptyLines: "greedy",
        complete: (results) => {
          if (version !== this.parse_version) return;
          this.loadCsvToSheet(results);

          if (!this.headers) {
            this.parse_state = "empty";
            return;
          }
          if (results.errors?.length) {
            this.parse_state = "error";
            NotificationService.showErrorAlert(
              null,
              this.$t("importer.category_workspace.parsing_error"),
            );
            return;
          }

          const formatValid = CategoriesCsvFormat.CheckValidFile(this.headers);

          if (!formatValid) {
            // Keep the selected file available to the product importer after navigation.
            if (ProductsCsvFormat.CheckValidFile(this.headers)) {
              this.parse_state = "idle";
              TemporaryDataHelper.Set(this, {
                file,
                converted_file: this.converted_file,
              });
              this.preventClearTemporaryData();
              this.$router.push({
                name: "BPageShopProductsImporter",
              });
              return;
            }
            this.parse_state = "invalid";
            NotificationService.showErrorAlert(
              null,
              this.$t("importer.category_workspace.invalid_format"),
            );
            return;
          }

          const valid = Boolean(this.items?.length);
          this.parse_state = valid ? "ready" : "empty";
          this.$emit("update:valid", valid);
          if (valid)
            NotificationService.showSuccessAlert(
              null,
              this.$t("importer.category_workspace.file_loaded"),
            );
        },
        error: () => {
          if (version !== this.parse_version) return;
          this.parse_state = "error";
          NotificationService.showErrorAlert(
            null,
            this.$t("importer.category_workspace.cannot_read"),
          );
          this.$emit("update:valid", false);
        },
      };

      Papa.parse(file, config);
    },
    resetToDefault() {
      this.parse_version++;
      this.conversion_version++;
      this.converting_file = false;
      this.file = null;
      this.input_files = null;
      this.source_file = null;
      this.headers = null;
      this.items = null;
      this.converted_file = false;
      this.invalid_char = false;
      this.preventClearTemporaryDataFlag = false;
      this.parse_state = "idle";
      this.$emit("update:valid", false);
    },
    loadCsvToSheet({ data, errors, meta }) {
      this.headers = null;
      this.items = null;

      this.$nextTick(() => {
        this.$refs.sheet?.goFirst();
      });

      const sheet = Array.isArray(data) ? data : [];

      if (sheet.length > 0) this.headers = sheet[0];
      if (sheet.length > 1) {
        this.items = sheet.slice(1);
      }

      // Update after change prop:
      this.$nextTick(() => {
        this.$refs.sheet?.showPagedData();
      });
    },
  },
};
</script>

<style lang="scss" scoped>
// Categories importer canvas: the vendor importer's drop zone, file row and framed preview.
.b-spreadsheet-categories--modern {
  min-width: 0;

  .b-spreadsheet-categories__picker {
    display: none;
  }

  .b-spreadsheet-categories__drop,
  .b-spreadsheet-categories__file {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .b-spreadsheet-categories__drop {
    padding: 18px;
    padding-inline-start: 20px;
    border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }

  .b-spreadsheet-categories__drop-copy {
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

  .b-spreadsheet-categories__select {
    flex: none;
    border-color: rgba(var(--v-theme-on-surface), 0.2);
  }

  .b-spreadsheet-categories__file {
    flex-wrap: wrap;
    gap: 12px 14px;
    padding: 12px;
    padding-inline-start: 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
  }

  .b-spreadsheet-categories__file-art {
    position: relative;
    flex: none;
  }

  .b-spreadsheet-categories__file-error {
    position: absolute;
    inset: 0;
    circle {
      fill: rgb(var(--v-theme-error));
    }
    path {
      fill: none;
      stroke: #fff;
      stroke-width: 2;
      stroke-linecap: round;
    }
  }

  .b-spreadsheet-categories__file-text {
    flex: 1 1 160px;
    min-width: 0;
    // Problem messages stay ink, not red: the badge carries the state.
    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
      &[role="alert"] {
        color: rgb(var(--v-theme-on-surface));
      }
    }
  }

  .b-spreadsheet-categories__file-name {
    display: block;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .b-spreadsheet-categories__file-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    > .sd-modern-button {
      min-height: 40px;
      padding-inline: 12px;
      font-size: 13px;
    }
  }

  .b-spreadsheet-categories__remove {
    width: 36px;
    height: 36px;
    border-color: var(--sd-modern-border);
    border-radius: 10px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Data preview ━━━━━━━━━━━━━━━━━━━━━━━━━━
  // A framed table with compact rows. The shared modern table forces its
  // spacing with !important, so these must too.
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
  // Image thumbnails (a 24px avatar) fit the 18px line at the start of the cell.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell .v-avatar) {
    width: 18px !important;
    height: 18px !important;
    margin: 0 !important;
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
    .b-spreadsheet-categories__drop {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
    }
    .b-spreadsheet-categories__select {
      width: 100%;
      min-height: 44px;
    }
    .b-spreadsheet-categories__file-actions {
      width: 100%;
    }
    .b-spreadsheet-categories__remove {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
