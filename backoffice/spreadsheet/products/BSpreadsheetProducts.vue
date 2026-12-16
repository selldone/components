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
    :class="{ 'b-spreadsheet-products--modern text-start': modern }"
    :aria-busy="converting_file"
  >
    <template v-if="modern">
      <!-- One hidden native picker; the drop zone and the file row open it. -->
      <input
        ref="picker"
        class="b-spreadsheet-products__picker"
        type="file"
        accept=".csv,.xls,.xlsx"
        tabindex="-1"
        aria-hidden="true"
        @change="pickFile"
      />

      <div v-if="!file" class="b-spreadsheet-products__drop">
        <b-spreadsheet-products-file-art />
        <div class="b-spreadsheet-products__drop-copy">
          <p>{{ $t("importer.product_importer.drop_title") }}</p>
          <span>{{ $t("importer.product_importer.file_formats") }}</span>
        </div>
        <v-btn
          :disabled="!canSelectFile"
          class="sd-modern-button b-spreadsheet-products__select"
          variant="outlined"
          @click="openPicker"
        >
          <v-icon start size="16">upload_file</v-icon>
          {{ $t("importer.product_importer.select_file") }}
        </v-btn>
      </div>

      <div
        v-else-if="!converting_file"
        class="b-spreadsheet-products__file"
        :class="{ '-problem': file_problem }"
      >
        <b-spreadsheet-products-file-art
          :size="44"
          :badge="file_problem ? 'error' : 'check'"
        />
        <div class="b-spreadsheet-products__file-text">
          <bdi class="b-spreadsheet-products__file-name" :title="file_name">{{
            file_name || $t("importer.product_importer.converted")
          }}</bdi>
          <p
            :class="{ '-problem': file_problem }"
            :role="file_problem ? 'alert' : 'status'"
            aria-live="polite"
          >
            <v-icon v-if="file_problem" color="error" size="14" aria-hidden="true"
              >error_outline</v-icon
            >
            <span>{{ file_message }}</span>
          </p>
        </div>
        <div v-if="$slots.fileActions" class="b-spreadsheet-products__file-actions">
          <slot name="fileActions" :remove="removeFile" />
        </div>
        <div v-else class="b-spreadsheet-products__file-actions">
          <v-btn
            :disabled="!canSelectFile"
            class="sd-modern-button"
            variant="text"
            @click="openPicker"
          >
            <v-icon start size="16">sync</v-icon>
            {{ $t("importer.product_importer.replace_file") }}
          </v-btn>
          <v-btn
            :aria-label="$t('importer.product_importer.remove_file')"
            :title="$t('importer.product_importer.remove_file')"
            :disabled="!canSelectFile"
            class="b-spreadsheet-products__remove"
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
      hide-details
      label="Select products .csv / .xlsx file..."
      prepend-icon=""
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
      :filename="file_name || file?.name"
    />

    <!-- Modern preview opens on the everyday columns; "Show all columns" reveals the rest. -->
    <b-spreadsheet
      v-show="!converting_file && !(modern && file_problem)"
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
import {
  ProductsCsvFormat,
  ProductsCsvHeaders,
  ProductsCsvStyler,
} from "@selldone/core-js";
import { CategoriesCsvFormat } from "@selldone/core-js";
import BSpreadsheet from "../BSpreadsheet.vue";
import ImportInvalidCharacterErrorDialog from "../../spreadsheet/dialog/ImportInvalidCharacterErrorDialog.vue";
import SpreadsheetMixin from "../../spreadsheet/mixins/SpreadsheetMixin";
import { TemporaryDataHelper } from "../../../utils/temporary-data/TemporaryDataHelper";
import BSpreadsheetProductsFileArt from "./BSpreadsheetProductsFileArt.vue";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const Papa = require("papaparse");

export default {
  name: "BSpreadsheetProducts",
  mixins: [SpreadsheetMixin],
  components: {
    BSpreadsheetProductsFileArt,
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

  emits: ["update:fileName", "update:productsCount"],

  data: () => ({
    styler: ProductsCsvStyler,
    cols: ProductsCsvHeaders,
    preview_cols: ["Type", "Title", "SKU", "Price", "Currency", "Quantity", "V_Color", "V_Style"],

    headers: null,
    items: null,

    input_files: null,
    // A converted Excel file arrives as CSV data without a name or size; keep the merchant's own.
    file_name: null,
    file_size: null,
  }),

  computed: {
    file_state() {
      if (this.headers === null && this.items === null) return "reading";
      if (!ProductsCsvFormat.CheckValidFile(this.headers)) return "invalid";
      return this.items?.length ? "ready" : "empty";
    },
    file_problem() {
      return ["invalid", "empty"].includes(this.file_state);
    },
    // VARIANT rows belong to the product row above them; every other row is a product.
    products_count() {
      const type = this.headers?.indexOf("Type") ?? -1;
      return (this.items || []).filter((row) => row[type] !== "VARIANT").length;
    },
    file_message() {
      const copy = "importer.product_importer.";
      if (this.file_state === "reading") return this.$t(copy + "reading_file");
      if (this.file_state === "invalid") return this.$t(copy + "invalid_format");
      if (this.file_state === "empty") return this.$t(copy + "empty_file");
      const rows = this.items.length;
      const variants = rows - this.products_count;
      return [
        typeof this.file_size === "number" ? this.numeralFormat(this.file_size, "0.[0] b") : null,
        this.converted_file ? this.$t(copy + "converted") : null,
        this.$t(copy + "file_rows", {
          rows: this.$t(copy + "rows_count", { count: this.$n(rows) }, rows),
          products: this.$t(copy + "products_count", { count: this.$n(this.products_count) }, this.products_count),
          variants: this.$t(copy + "variants_count", { count: this.$n(variants) }, variants),
        }),
      ]
        .filter(Boolean)
        .join(" · ");
    },
  },
  watch: {
    items() {
      this.$emit("update:totalItems", this.items ? this.items.length : 0);
    },
    products_count(value) {
      this.$emit("update:productsCount", value);
    },
    file(value) {
      if (value?.name) this.file_name = value.name;
      if (typeof value?.size === "number") this.file_size = value.size;
      if (!value) this.file_name = this.file_size = null;
    },
    // Runs after the mixin's watcher: a dropped Excel file carries its original name here.
    temporary_data_pass(value) {
      this.readTemporaryName(value);
    },
    file_name(value) {
      this.$emit("update:fileName", value);
    },
  },

  created() {
    this.readTemporaryName(TemporaryDataHelper.Get(this));
  },
  methods: {
    readTemporaryName(data) {
      if (data?.name) this.file_name = data.name;
      if (typeof data?.size === "number") this.file_size = data.size;
    },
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
     * If not, it invokes the onError callback and returns false. Each batch holds at most
     * `chunk_size` products and starts at a product row (the first batch at row 0), so a
     * product travels with its VARIANT rows and every row is sent exactly once, in order.
     * `values` holds the sheet's own row objects: callers locate a batch with
     * `items.indexOf(values[1])`. An empty sheet sends one header-only, final batch.
     * The function returns true upon successful completion of all data chunks.
     */
    async generateJson(callback, chunk_size = 100, delay = 3000, onError) {
      if (this.converting_file || !this.items || !this.headers) {
        onError();

        return false;
      }

      const dataset_size = this.items.length;
      const index_type = this.headers.indexOf("Type");

      // Chunk by products: a new batch starts before every chunk_size-th product row.
      const starts = [0];
      let products = 0;
      this.items.forEach((item, i) => {
        if (item[index_type] === "VARIANT") return;
        if (products && products % chunk_size === 0) starts.push(i);
        products++;
      });

      for (let b = 0; b < starts.length; b++) {
        const end = starts[b + 1] ?? dataset_size; // Exclusive: the next batch's first row.
        const is_end = b === starts.length - 1;

        await callback(
          [this.headers, ...this.items.slice(starts[b], end)],
          is_end ? 100 : (100 * end) / dataset_size,
          is_end,
        );
        //  await new Promise((res) => setTimeout(res, delay));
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
      const selectedFile = this.file;
      const version = this.conversion_version;
      const config = {
        complete: (results, file) => {
          if (this.file !== selectedFile || this.conversion_version !== version) {
            return;
          }
          //  console.log("Parsing complete:", results, file);
          NotificationService.showSuccessAlert(
            null,
            "Load CSV file completed.",
          );
          this.loadCsvToSheet(results);

          let valid = ProductsCsvFormat.CheckValidFile(this.headers);

          if (!valid) {
            // Maybe is category
            if (CategoriesCsvFormat.CheckValidFile(this.headers)) {
              //🔹Save the temporary data:
              TemporaryDataHelper.Set(this, {
                file: file,
                converted_file: false,
              });
              this.preventClearTemporaryData();

              this.$router.push({
                name: "BPageShopClassificationImporter",
              });
              return;
            }
            NotificationService.showErrorAlert(null, "Invalid file format!");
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

    /**
     * Load data to spreadsheet.
     * @param data
     * @param errors
     * @param meta
     */
    loadCsvToSheet({ data, errors, meta }) {
      console.log("Start load csv...");
      this.headers = null;
      this.items = null;

      this.$nextTick(() => {
        this.$refs.sheet?.goFirst();
      });

      if (!data || !data.length) {
        NotificationService.showErrorAlert(null, "Can not read this file!");
      }

      const sheet = data || [];

      // An unreadable file has no header row; [] marks it as read but invalid.
      this.headers = sheet.length > 0 ? sheet[0] : [];
      if (sheet.length > 1) {
        this.items = sheet.slice(1).filter((it) => {
          // AUTO FIX 1 : Filter empty rows!
          //console.log('filter',it)
          return it.length > 1 && it.some((x) => x.length); // Remove empty rows
        });
      }

      // AUTO FIX 2 : Product file correction:
      if (this.isProductCsv(this.headers)) {
        ProductsCsvHeaders.forEach((item_header) => {
          if (!this.headers.includes(item_header)) {
            this.headers.push(item_header);
            this.items?.forEach((row) => {
              let def =
                ProductsCsvStyler[item_header] &&
                ProductsCsvStyler[item_header].default
                  ? ProductsCsvStyler[item_header].default
                  : "";

              //console.log('this.$route.query.category',this.$route.query.category)
              // Set current category:
              if (item_header === "Category") def = this.$route.query.category;

              row.push(def);
            });
          }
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
        this.$refs.sheet?.showPagedData();
      });
    },

    isProductCsv(headers) {
      return (
        headers?.includes("Price") ||
        headers?.includes("Type") ||
        headers?.includes("Quantity")
      ); // Check these for find out It's for product!
    },
  },
};
</script>

<style lang="scss" scoped>
.b-spreadsheet-products--modern {
  min-width: 0;

  .b-spreadsheet-products__picker {
    display: none;
  }

  .b-spreadsheet-products__drop,
  .b-spreadsheet-products__file {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .b-spreadsheet-products__drop {
    padding: 18px;
    padding-inline-start: 20px;
    border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }

  .b-spreadsheet-products__drop-copy {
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

  .b-spreadsheet-products__select {
    flex: none;
    border-color: rgba(var(--v-theme-on-surface), 0.2);
  }

  .b-spreadsheet-products__file {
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

  .b-spreadsheet-products__file-text {
    flex: 1 1 160px;
    min-width: 0;
    p {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
      &.-problem {
        color: rgb(var(--v-theme-on-surface));
      }
      > .v-icon {
        margin-block-start: 2px;
      }
    }
  }

  .b-spreadsheet-products__file-name {
    display: block;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .b-spreadsheet-products__file-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    > .sd-modern-button {
      min-height: 40px;
      padding-inline: 12px;
      font-size: 13px;
    }
  }

  .b-spreadsheet-products__remove {
    width: 36px;
    height: 36px;
    border-color: var(--sd-modern-border);
    border-radius: 10px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Data preview ━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Products importer canvas: a framed table with compact rows. The shared
  // modern table forces its spacing with !important, so these must too.
  :deep(.b-spreadsheet--modern) {
    margin-block-start: 22px;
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
  // TRUE / FALSE toggles (UCheck sets an inline 24px size) fit the 18px line.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell .v-icon) {
    width: 16px !important;
    height: 18px !important;
    font-size: 16px !important;
    vertical-align: top;
  }
  // Type and other picture cells: the 16px picture sits on the 18px line instead of growing the row.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell img) {
    margin: 0 !important;
    margin-inline-end: 6px !important;
    vertical-align: -3px;
  }
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell small) {
    font-size: 12px;
  }
  // One-line 34px headers: the shared 28px help button overlaps the padding,
  // and variant columns show their key beside the name.
  :deep(.b-spreadsheet__table thead .b-spreadsheet-header-column__help) {
    margin-block: -5px !important;
    vertical-align: top;
  }
  :deep(.b-spreadsheet__table thead .b-spreadsheet-header-column__key) {
    display: inline !important;
    margin-inline-start: 6px;
  }
  // Currency flag and price text also stay on the 18px line.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell .--flag),
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell .--flag .fi) {
    width: 16px !important;
    height: 16px !important;
    vertical-align: -3px;
  }
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell > .d-inline-flex) {
    vertical-align: top;
  }
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell .u--price .small) {
    line-height: 1;
  }
  // Color cells: an 18px swatch on the 18px line; the cell stays clickable.
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell > .d-flex.py-1) {
    padding-block: 0 !important;
  }
  :deep(.b-spreadsheet__table .b--spreadsheet-value-cell > .d-flex > .v-btn--icon) {
    width: 18px !important;
    height: 18px !important;
    .v-icon {
      font-size: 14px !important;
    }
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
    .b-spreadsheet-products__drop {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
    }
    .b-spreadsheet-products__select {
      width: 100%;
      min-height: 44px;
    }
    .b-spreadsheet-products__file-actions {
      width: 100%;
      > .sd-modern-button {
        min-height: 44px;
      }
    }
    .b-spreadsheet-products__remove {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
