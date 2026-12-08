<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <div class="b-virtual-items-importer text-start" @dragover="dragover" @drop="drop">
    <div class="sd-modern-content">
      <header class="sd-modern-header b-virtual-items-importer__header">
        <div class="sd-modern-title">
          <v-icon class="sd-modern-icon--plain" aria-hidden="true">upload</v-icon>
          <div>
            <h1 class="sd-modern-title-text b-virtual-items-importer__title">
              {{ $t(copy + "title") }}
            </h1>
            <i18n-t :keypath="copy + 'subtitle'" tag="p" class="sd-modern-subtitle">
              <template #product
                ><b class="b-virtual-items-importer__product-name">{{ product.title }}</b></template
              >
            </i18n-t>
          </div>
        </div>
        <v-btn-toggle
          :model-value="true"
          class="sd-modern-segmented b-virtual-items-importer__mode"
          :aria-label="$t('add_virtual_item.modern.entry_method')"
          mandatory
          rounded="lg"
          @update:model-value="(bulk) => !bulk && manual()"
        >
          <v-btn :value="false" :disabled="busy_send" height="auto" rounded="lg">
            {{ $t("add_virtual_item.modern.manual") }}
          </v-btn>
          <v-btn :value="true" :disabled="busy_send" height="auto" rounded="lg">
            {{ $t("add_virtual_item.modern.bulk") }}
          </v-btn>
        </v-btn-toggle>
        <v-btn
          :aria-label="$t('global.actions.close')"
          :disabled="busy_send"
          class="sd-modern-button b-virtual-items-importer__close"
          variant="outlined"
          @click="close"
        >
          <v-icon size="17">close</v-icon>
          <span class="b-virtual-items-importer__close-text">{{
            $t("global.actions.close")
          }}</span>
        </v-btn>
      </header>

      <section class="sd-modern-widget b-virtual-items-importer__card" :aria-busy="busy_send">
        <div class="b-virtual-items-importer__steps-phone" aria-hidden="true">
          <span>{{ $t(steps[step - 1]) }}</span>
          <span>{{ $t(copy + "step_of", { step: $n(step), total: $n(steps.length) }) }}</span>
        </div>
        <ol class="b-virtual-items-importer__steps" :aria-label="$t(copy + 'steps_label')">
          <li
            v-for="(label, index) in steps"
            :key="label"
            :class="{ '-done': step > index + 1 }"
            :aria-current="step === index + 1 ? 'step' : undefined"
          >
            <span class="b-virtual-items-importer__step-number" aria-hidden="true">
              <v-icon v-if="step > index + 1" size="14">check</v-icon>
              <template v-else>{{ $n(index + 1) }}</template>
            </span>
            <span class="b-virtual-items-importer__step-label">{{ $t(label) }}</span>
          </li>
        </ol>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 1 : Select & review ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <!-- Keep the editable spreadsheet mounted: step 2 sends its (edited) rows. -->
        <div v-show="step === 1">
          <div class="b-virtual-items-importer__body">
            <header class="b-virtual-items-importer__section-head">
              <div>
                <h2>{{ $t(copy + "data_title") }}</h2>
                <p>{{ $t(copy + "data_help") }}</p>
              </div>
              <v-btn
                :disabled="!outputs.length"
                class="sd-modern-button sd-modern-button--inline b-virtual-items-importer__template"
                color="primary"
                variant="text"
                @click="downloadTemplate"
              >
                <v-icon start size="16">download</v-icon>
                <span>{{ $t(copy + "download_template") }}</span>
              </v-btn>
            </header>

            <div
              v-if="form_problem"
              class="sd-modern-notice b-virtual-items-importer__notice"
              role="alert"
            >
              <line-icon name="err" :size="17" class="text-error" />
              <p class="sd-modern-notice__content">
                <b>{{ $t(copy + "form_" + form_problem + "_title") }}</b>
                {{ $t(copy + "form_" + form_problem + "_help") }}
              </p>
            </div>

            <div class="b-virtual-items-importer__data">
              <b-spreadsheet-virtual-items
                ref="spreadsheet"
                modern
                :product="product"
                :can-select-file="!busy_send && !form_problem"
                @update:converting="converting_file = $event"
                @update:file-name="file_name = $event"
                @update:headers="headers = $event"
                @update:total-items="total_items = $event"
                @update:valid="(val) => (is_valid = val)"
              ></b-spreadsheet-virtual-items>
            </div>

            <!-- Column guide: until a usable file is loaded. -->
            <section
              v-if="show_columns"
              class="b-virtual-items-importer__columns"
              aria-labelledby="virtual-items-import-columns-title"
            >
              <div class="b-virtual-items-importer__columns-bar">
                <div class="b-virtual-items-importer__columns-head">
                  <h3 id="virtual-items-import-columns-title">{{ $t(copy + "columns_title") }}</h3>
                  <span>{{ $t(copy + "columns_help") }}</span>
                </div>
                <a
                  :href="output_form_href"
                  class="b-virtual-items-importer__link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    >{{ $t("add_virtual_item.edit_outputs")
                    }}<v-icon size="14" aria-hidden="true">north_east</v-icon></span
                  >
                </a>
              </div>
              <ul class="b-virtual-items-importer__fields">
                <li v-for="(column, index) in columns" :key="index">
                  <span class="b-virtual-items-importer__field-name">
                    <bdi v-if="column.name" dir="ltr" class="b-virtual-items-importer__chip">{{
                      column.name
                    }}</bdi>
                    <span v-else class="b-virtual-items-importer__chip -nameless">{{
                      $t(copy + "column_no_name")
                    }}</span>
                  </span>
                  <span class="b-virtual-items-importer__field-info">
                    <span>{{ column.title }}</span>
                    <span class="b-virtual-items-importer__type">{{ column.type }}</span>
                    <span v-if="column.options" class="b-virtual-items-importer__options">{{
                      column.options
                    }}</span>
                  </span>
                  <span
                    v-if="column.state"
                    class="b-virtual-items-importer__field-state"
                    :class="'-' + column.state"
                  >
                    <line-icon
                      :name="column.state === 'found' ? 'tick' : 'err'"
                      :size="15"
                      :class="column.state === 'found' ? 'text-success' : 'text-error'"
                    />
                    {{ $t(copy + "column_" + column.state) }}
                  </span>
                </li>
              </ul>
            </section>
          </div>

          <footer class="b-virtual-items-importer__footer">
            <span class="b-virtual-items-importer__footer-note">
              <template v-if="continue_note === 'count'">
                <b>{{ $t(copy + "items_count", { count: $n(total_items) }, total_items) }}</b>
                {{ $t(copy + "in_file") }}
              </template>
              <template v-else>{{ $t(copy + continue_note) }}</template>
            </span>
            <v-btn
              :disabled="!can_continue"
              class="sd-modern-button"
              color="primary"
              variant="flat"
              @click="reviewImport"
            >
              {{ $t("global.actions.continue") }}
              <v-icon end size="18">{{ $t("icons.chevron_next") }}</v-icon>
            </v-btn>
          </footer>
        </div>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 2 : Check & import ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <template v-if="step === 2">
          <div class="b-virtual-items-importer__body">
            <header class="b-virtual-items-importer__section-head">
              <div>
                <h2>{{ $t(copy + "check_title") }}</h2>
                <p>
                  {{
                    $t(copy + (has_variants ? "check_help" : "check_help_single"), {
                      size: $n(batch_size),
                    })
                  }}
                </p>
              </div>
            </header>

            <dl class="b-virtual-items-importer__summary">
              <div>
                <dt>
                  <span class="b-virtual-items-importer__summary-icon"><line-icon name="sheet" /></span>
                  <span>{{ $t(copy + "summary_file") }}</span>
                </dt>
                <dd>
                  <bdi :title="file_name">{{ file_name || $t(copy + "converted") }}</bdi>
                </dd>
              </div>
              <div>
                <dt>
                  <span class="b-virtual-items-importer__summary-icon"><line-icon name="key" /></span>
                  <span>{{ $t(copy + "summary_items") }}</span>
                </dt>
                <dd>{{ $t(copy + "items_count", { count: $n(total_items) }, total_items) }}</dd>
              </div>
              <div>
                <dt>
                  <span class="b-virtual-items-importer__summary-icon"><line-icon name="stack" /></span>
                  <span>{{ $t(copy + "summary_batches") }}</span>
                </dt>
                <dd>
                  {{
                    $t(
                      copy + "batches",
                      { count: $n(batches_count), size: $n(batch_size) },
                      batches_count,
                    )
                  }}
                </dd>
              </div>
            </dl>

            <section
              class="b-virtual-items-importer__destination"
              aria-labelledby="virtual-items-import-destination"
            >
              <h3 id="virtual-items-import-destination">
                <line-icon name="box" />{{ $t(copy + "destination_title") }}
              </h3>
              <div
                class="b-virtual-items-importer__destination-grid"
                :class="{ '-single': !has_variants }"
              >
                <div class="b-virtual-items-importer__product">
                  <img
                    v-if="product.icon"
                    :src="getShopImagePath(product.icon, 128)"
                    alt=""
                    class="b-virtual-items-importer__thumb"
                  />
                  <span v-else class="b-virtual-items-importer__thumb -empty" aria-hidden="true"
                    ><line-icon name="key" :size="21"
                  /></span>
                  <div>
                    <div class="b-virtual-items-importer__product-title">{{ product.title }}</div>
                    <div class="b-virtual-items-importer__product-meta">
                      {{ $t(copy + "product_meta", { count: $n(open_items) }, open_items) }}
                    </div>
                  </div>
                </div>
                <div v-if="has_variants" class="b-virtual-items-importer__variant">
                  <label :for="variantFieldId">{{ $t("global.commons.variant") }}</label>
                  <b-product-variant-input
                    :id="variantFieldId"
                    v-model="selected_variant"
                    :product-variants="product.product_variants"
                    :disabled="busy_send"
                    class="b-virtual-items-importer__control"
                    density="compact"
                    hide-details="auto"
                    :menu-props="{ contentClass: 'sd-modern-select-menu' }"
                    return-object
                    variant="outlined"
                  ></b-product-variant-input>
                  <p>{{ $t(copy + "variant_help") }}</p>
                </div>
              </div>
            </section>

            <div v-if="busy_send" class="b-virtual-items-importer__progress">
              <div role="status">
                <span>{{ $t(copy + "importing") }}</span>
                <bdi>{{ $n(progress / 100, { style: "percent", maximumFractionDigits: 0 }) }}</bdi>
              </div>
              <v-progress-linear
                :model-value="progress"
                :aria-label="$t(copy + 'progress_label')"
                color="primary"
                height="6"
                rounded
              />
              <p>
                {{ $t(copy + "batch_progress", { sent: $n(batches_sent), total: $n(batches_count) }) }}
              </p>
            </div>
            <div v-else class="sd-modern-notice b-virtual-items-importer__notice">
              <line-icon name="info" :size="17" class="b-virtual-items-importer__muted" />
              <p class="sd-modern-notice__content">{{ $t(copy + "before_import") }}</p>
            </div>
          </div>

          <footer class="b-virtual-items-importer__footer">
            <v-btn :disabled="busy_send" class="sd-modern-button" variant="text" @click="goBack">
              <v-icon start size="18">{{ $t("icons.chevron_back") }}</v-icon>
              {{ $t("global.actions.back") }}
            </v-btn>
            <!-- While sending, the button keeps its color and says so; clicks are ignored. -->
            <v-btn
              :disabled="!can_import && !busy_send"
              :aria-disabled="busy_send ? 'true' : undefined"
              :class="{ '-busy': busy_send }"
              class="sd-modern-button b-virtual-items-importer__import"
              color="primary"
              variant="flat"
              @click="postToServer"
            >
              <template v-if="busy_send">
                <v-progress-circular
                  class="b-virtual-items-importer__import-spinner"
                  indeterminate
                  size="17"
                  width="2"
                  aria-hidden="true"
                />
                {{ $t(copy + "importing_action") }}
              </template>
              <template v-else>
                <v-icon start size="18">upload</v-icon>
                {{ $t(copy + "import_action", { count: $n(total_items) }, total_items) }}
              </template>
            </v-btn>
          </footer>
        </template>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 3 : Results ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <template v-if="step === 3">
          <div class="b-virtual-items-importer__body">
            <header class="b-virtual-items-importer__section-head">
              <div>
                <h2>{{ $t(copy + (has_request_errors ? "results_unknown_title" : "results_success_title")) }}</h2>
                <p>
                  {{
                    $t(copy + (has_request_errors ? "results_unknown_help" : "results_success_help"), {
                      imported: $n(result_add),
                      total: $n(result_rows),
                    })
                  }}
                </p>
              </div>
            </header>

            <dl class="b-virtual-items-importer__results">
              <div>
                <dt>
                  <span class="-added"><line-icon name="plus" :size="15" /></span>{{ $t(copy + "added") }}
                </dt>
                <dd>
                  <strong>{{ $n(result_add) }}</strong>
                  <span>{{ $t(copy + "added_help") }}</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span class="-failed"><line-icon name="err" :size="15" /></span>{{ $t(copy + "failed") }}
                </dt>
                <dd>
                  <strong>{{ has_request_errors && !result_fails ? "—" : $n(result_fails) }}</strong>
                  <span>{{ $t(copy + "failed_help") }}</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span><line-icon name="box" :size="15" /></span>{{ $t(copy + "in_stock") }}
                </dt>
                <dd>
                  <strong>{{ $n(open_items) }}</strong>
                  <span>{{ $t(copy + "in_stock_help") }}</span>
                </dd>
              </div>
            </dl>

            <!-- Server row messages, with row numbers matching the preview. -->
            <div v-if="errors.length" class="b-virtual-items-importer__errors">
              <h3>{{ $t(copy + "errors_title") }}</h3>
              <ul>
                <li v-for="(error, i) in errors" :key="i">
                  <line-icon name="err" :size="16" class="text-error" />
                  <span v-if="error.row !== null"
                    ><b>{{ $t(copy + "error_row", { row: $n(error.row) }) }}</b> ·
                    {{ error.short_row ? $t(copy + "short_row") : error.message }}</span
                  >
                  <span v-else>{{ error.message }}</span>
                </li>
              </ul>
              <p>{{ $t(copy + "errors_help") }}</p>
            </div>
            <div v-if="has_request_errors" class="b-virtual-items-importer__errors">
              <h3>{{ $t(copy + "request_errors_title") }}</h3>
              <ul>
                <li v-for="(error, i) in request_errors" :key="i">
                  <line-icon name="err" :size="16" class="text-error" />
                  <span
                    ><b>{{
                      error.from === error.to
                        ? $t(copy + "error_row", { row: $n(error.from) })
                        : $t(copy + "batch_rows", { from: $n(error.from), to: $n(error.to) })
                    }}</b>
                    · {{ error.message }}</span
                  >
                </li>
              </ul>
              <p>{{ $t(copy + "request_errors_help") }}</p>
            </div>
          </div>

          <footer class="b-virtual-items-importer__footer">
            <v-btn class="sd-modern-button" variant="text" @click="importAnother">
              <v-icon start size="18">upload</v-icon>
              {{ $t(copy + "import_another") }}
            </v-btn>
            <v-btn class="sd-modern-button" color="primary" variant="flat" @click="close">
              {{ $t(copy + "back_to_inventory") }}
              <v-icon end size="18">{{ $t("icons.chevron_next") }}</v-icon>
            </v-btn>
          </footer>
        </template>
      </section>

      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ How importing virtual items works ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
      <div v-if="step === 1" class="b-virtual-items-importer__how">
        <button
          type="button"
          class="b-virtual-items-importer__how-toggle"
          :aria-expanded="show_how ? 'true' : 'false'"
          aria-controls="virtual-items-import-how"
          @click="show_how = !show_how"
        >
          <line-icon name="help" :size="17" class="b-virtual-items-importer__muted" />
          {{ $t(copy + "how_title") }}
          <v-icon
            size="16"
            aria-hidden="true"
            :class="{ '-open': show_how }"
            class="b-virtual-items-importer__how-chevron"
            >expand_more</v-icon
          >
        </button>
        <div v-show="show_how" id="virtual-items-import-how" class="b-virtual-items-importer__how-panel">
          <!-- Inert artwork: a fictional file, each row added, a blank row skipped. -->
          <div class="b-virtual-items-importer__art sd-modern-illustration" aria-hidden="true">
            <svg class="b-virtual-items-importer__art-links" viewBox="0 0 600 232" focusable="false">
              <path class="-draw" style="--d: 0.9s" pathLength="1" d="M214 116 C232 116 238 116 254 116" />
              <path class="-draw" style="--d: 1.5s" pathLength="1" d="M372 116 C384 116 380 47 392 47" />
              <path class="-draw" style="--d: 1.5s" pathLength="1" d="M372 116 C382 116 382 121 392 121" />
              <path class="-draw -muted" style="--d: 1.5s" pathLength="1" d="M372 116 C384 116 380 195 392 195" />
            </svg>
            <div class="b-virtual-items-importer__art-sheet -in">
              <div class="b-virtual-items-importer__art-sheet-head">
                <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="14" height="14" focusable="false">
                  <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
                  <path d="M4 9h16M4 14.5h16M10 9v11.5" />
                </svg>
                <bdi dir="ltr">licenses.csv</bdi>
              </div>
              <div class="b-virtual-items-importer__art-row -cols">
                <bdi dir="ltr">license_key</bdi><bdi dir="ltr">edition</bdi>
              </div>
              <div class="b-virtual-items-importer__art-row -in" style="--d: 0.2s">
                <bdi dir="ltr" class="-code">DEMO-4K7Q-M2XP</bdi><bdi dir="ltr">Pro</bdi>
              </div>
              <div class="b-virtual-items-importer__art-row -in" style="--d: 0.35s">
                <bdi dir="ltr" class="-code">DEMO-9XTL-H3QA</bdi><bdi dir="ltr">Standard</bdi>
              </div>
              <div class="b-virtual-items-importer__art-row -blank -in" style="--d: 0.5s">
                <i>{{ $t(copy + "art.blank_row") }}</i>
              </div>
            </div>
            <div
              class="b-virtual-items-importer__art-action sd-modern-illustration__action -in"
              style="--d: 1.1s"
            >
              <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="14" height="14" focusable="false">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {{ $t(copy + "art.add_row") }}
            </div>
            <ul class="b-virtual-items-importer__art-results">
              <li v-for="(id, index) in [1041, 1042]" :key="id" class="-in" :style="{ '--d': 2 + index * 0.3 + 's' }">
                <span class="-added">
                  <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="15" height="15" focusable="false">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
                <span>
                  <b>{{ $t(copy + "art.item", { id: $n(id, { useGrouping: false }) }) }}</b>
                  <small>{{ $t(copy + "art.open_item") }}</small>
                </span>
              </li>
              <li class="-in" style="--d: 2.6s">
                <span>
                  <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="15" height="15" focusable="false">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M8.2 12h7.6" />
                  </svg>
                </span>
                <span>
                  <b>{{ $t(copy + "art.blank_title") }}</b>
                  <small>{{ $t(copy + "art.skipped") }}</small>
                </span>
              </li>
            </ul>
          </div>

          <!-- The same story in words, outside the hidden artwork. -->
          <ul class="b-virtual-items-importer__facts">
            <li v-for="fact in facts" :key="fact.key">
              <span><line-icon :name="fact.icon" :size="17" /></span>
              <div>
                <h4>{{ $t(copy + "facts." + fact.key + "_title") }}</h4>
                <p>{{ $t(copy + "facts." + fact.key + "_text") }}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Drop overlay ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <!-- The drop itself bubbles to the root handler. -->
    <div v-if="show_drop" class="b-virtual-items-importer__drop" @dragleave="dragleave">
      <div>
        <span class="b-virtual-items-importer__drop-art">
          <b-spreadsheet-virtual-items-file-art :size="56" />
        </span>
        <p>{{ $t(copy + "drop_overlay_title") }}</p>
        <span>{{ $t(copy + "drop_overlay_formats") }}</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { h, useId } from "vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import BSpreadsheetVirtualItems from "../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItems.vue";
import BSpreadsheetVirtualItemsFileArt from "../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItemsFileArt.vue";
import BProductVariantInput from "../../../variants/input/BProductVariantInput.vue";
import {
  BATCH_SIZE,
  missingColumns,
  outputFormProblem,
  parseRowError,
  templateCsv,
} from "./VirtualItemsImport.ts";

// Thin line icons from the approved canvas (24px grid, 1.8 stroke), as in the vendor importer.
const LINE_ICONS = {
  sheet: ["M6.5 3.5h11A2.5 2.5 0 0 1 20 6v12a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5z", "M4 9h16M4 14.5h16M10 9v11.5"],
  key: ["M11.5 15.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z", "m10.6 13 8.4-8.4M16.2 7.4l2.4 2.4M13.9 9.7l1.9 1.9"],
  stack: ["m12 4 8.5 4.5L12 13 3.5 8.5z", "m3.5 12.5 8.5 4.5 8.5-4.5"],
  box: ["M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z", "M3.5 7.5 12 11.5l8.5-4M12 11.5v9"],
  plus: ["M12 5v14M5 12h14"],
  tick: ["m5.5 12.5 4 4 9-9"],
  err: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M12 7.8v5M12 16v.2"],
  info: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M12 11v5.5M12 7.5v.5"],
  help: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M9.7 9.7a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1.1.8-1.1 1.5v.4M12 16.6v.2"],
  lock: ["M7.2 10.5h9.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2H7.2A2.2 2.2 0 0 1 5 18.3v-5.6a2.2 2.2 0 0 1 2.2-2.2z", "M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2.2"],
  form: ["M6.5 3.5h11A2.5 2.5 0 0 1 20 6v12a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5z", "M8 8.5h8M8 12.5h8M8 16.5h4.5"],
};

// Decorative only: every icon sits beside its own visible text.
const LineIcon = {
  name: "BVirtualItemsImporterLineIcon",
  props: { name: { type: String, required: true }, size: { type: [Number, String], default: 18 } },
  setup: (props) => () =>
    h(
      "svg",
      { class: "b-virtual-items-importer__line-icon", viewBox: "0 0 24 24", width: props.size, height: props.size, "aria-hidden": "true", focusable: "false" },
      (LINE_ICONS[props.name] || []).map((d) => h("path", { d })),
    ),
};

const COPY = "importer.virtual_items_workspace.";
const FIELD_TYPES = ["text", "select", "switch", "note"];

export default {
  name: "BProductVirtualItemsImporter",
  components: {
    BProductVariantInput,
    BSpreadsheetVirtualItems,
    BSpreadsheetVirtualItemsFileArt,
    LineIcon,
  },

  props: {
    product: {
      required: true,
      type: Object,
    },
  },

  emits: ["close", "manual", "refresh", "update:busy"],

  setup() {
    return { variantFieldId: useId() };
  },

  data: () => ({
    copy: COPY,
    batch_size: BATCH_SIZE,
    facts: [
      { key: "new", icon: "plus" },
      { key: "payment", icon: "lock" },
      { key: "form", icon: "form" },
    ],

    step: 1,
    is_valid: false,
    converting_file: false,
    file_name: null,
    headers: null,
    total_items: 0,

    selected_variant: null,

    progress: 0,
    busy_send: false,
    batches_sent: 0,

    result_rows: 0,
    result_fails: 0,
    result_add: 0,
    errors: [],
    request_errors: [],

    //------------------
    show_drop: false,
    show_how: true,
  }),

  computed: {
    steps() {
      return [COPY + "steps.select_review", COPY + "steps.check_import", COPY + "steps.results"];
    },

    outputs() {
      return this.product.outputs ?? [];
    },
    form_problem() {
      return outputFormProblem(this.outputs);
    },
    output_form_href() {
      return this.$router.resolve({
        name: "BPageProductEdit",
        params: { product_id: this.product.id },
        hash: "#outputs",
      }).href;
    },

    has_file() {
      return !!(this.file_name || this.converting_file || this.headers);
    },
    file_ready() {
      return !this.converting_file && this.is_valid && this.total_items > 0;
    },
    // The column guide stays while there is no file, or the file cannot be imported.
    show_columns() {
      return !!this.form_problem || !this.has_file || (!this.converting_file && !this.file_ready);
    },
    // After a file is read, each column says whether its header was found.
    columns() {
      const missing = this.headers ? missingColumns(this.outputs, this.headers) : null;
      return this.outputs.map((field) => {
        const type = field.type || "text";
        return {
          name: field.name,
          title: field.title,
          type: FIELD_TYPES.includes(type) ? this.$t(COPY + "field_types." + type) : type,
          options: type === "select" && field.selects?.length ? field.selects.join(", ") : null,
          state: !field.name ? "needs_name" : missing ? (missing.includes(field.name) ? "missing" : "found") : null,
        };
      });
    },

    can_continue() {
      return this.file_ready && !this.form_problem && !this.busy_send;
    },
    continue_note() {
      if (this.form_problem) return "form_hint";
      if (this.converting_file) return "converting_hint";
      if (this.file_ready) return "count";
      if (this.headers && !this.is_valid) return "invalid_hint";
      if (this.headers && this.is_valid) return "empty_hint";
      return "select_hint";
    },

    has_variants() {
      return !!this.product.product_variants?.length;
    },
    // The server rejects a product with variants when no variant is sent.
    can_import() {
      return this.can_continue && this.step === 2 && (!this.has_variants || !!this.selected_variant);
    },
    batches_count() {
      return Math.ceil(this.total_items / BATCH_SIZE);
    },
    open_items() {
      return Number(this.product.quantity) || 0;
    },

    has_request_errors() {
      return this.request_errors.length > 0;
    },
  },

  watch: {
    busy_send(value) {
      this.$emit("update:busy", value); // The host keeps the sheet open meanwhile.
    },
    has_file(value) {
      if (value) this.show_how = false;
    },
  },

  created() {
    this.selected_variant = this.product.product_variants?.[0] ?? null;
  },

  beforeUnmount() {
    if (this.busy_send) this.$emit("update:busy", false);
  },

  methods: {
    close() {
      if (!this.busy_send) this.$emit("close");
    },
    manual() {
      if (!this.busy_send) this.$emit("manual");
    },
    reviewImport() {
      if (this.can_continue) this.step = 2;
    },
    goBack() {
      if (!this.busy_send) this.step = 1;
    },
    importAnother() {
      if (this.busy_send) return;
      this.$refs.spreadsheet?.resetToDefault();
      this.step = 1;
      this.progress = 0;
    },

    downloadTemplate() {
      const blob = new Blob([templateCsv(this.outputs)], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `${this.product.title || "sample"}_template.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },

    async postToServer() {
      if (!this.can_import || this.busy_send) return;
      this.busy_send = true;
      this.progress = 0;
      this.batches_sent = 0;
      this.result_rows = 0;
      this.result_fails = 0;
      this.result_add = 0;
      this.errors = [];
      this.request_errors = [];

      const { shop_id, id: product_id } = this.product;
      const variant_id = this.selected_variant?.id ?? null;
      let sent_rows = 0;
      let invalid_data = false;

      try {
        await this.$refs.spreadsheet.generateItemsJson(
          async (values, progress) => {
            // Length 1: just the header, with no item rows.
            if (!values || values.length < 2) return;
            const offset = sent_rows;
            sent_rows += values.length - 1;
            const rows = { from: offset + 1, to: sent_rows };
            try {
              const { data } = await axios.post(
                window.API.POST_VIRTUAL_ITEM_BULK(shop_id, product_id),
                { variant_id, dataset: values },
              );
              if (data.error) {
                // The server refused the whole batch before adding any row.
                this.request_errors.push({ ...rows, message: data.error_msg || this.$t("global.notification.error_message") });
                NotificationService.showErrorAlert(null, data.error_msg);
              } else {
                this.result_fails += data.fail_count ?? 0;
                this.result_add += data.add ?? 0;
                this.errors.push(...(data.errors || []).map((error) => parseRowError(error, offset)));
                if (data.product) Object.assign(this.product, data.product); // ⚡ Open items count.
              }
            } catch (error) {
              // A refused request added nothing; with no answer, the rows may have been added.
              const status = error?.response?.status;
              this.request_errors.push({
                ...rows,
                message:
                  status && status < 500
                    ? error.response.data?.error_msg || error.response.data?.message || this.$t("global.notification.error_message")
                    : this.$t(COPY + "batch_unknown"),
              });
              NotificationService.showLaravelError(error);
            } finally {
              this.batches_sent++;
              this.progress = progress;
            }
          },
          BATCH_SIZE,
          1000,
          () => {
            invalid_data = true;
          },
        );
      } catch (error) {
        if (!sent_rows) invalid_data = true;
        else this.request_errors.push({ from: 1, to: sent_rows, message: this.$t(COPY + "batch_unknown") });
        NotificationService.showLaravelError(error);
      } finally {
        this.busy_send = false;
      }

      if (invalid_data || !sent_rows) {
        this.step = 1;
        NotificationService.showErrorAlert(null, "Data set is invalid!");
        return;
      }
      this.result_rows = sent_rows;
      this.step = 3;
      this.$emit("refresh"); // The inventory list reloads behind the sheet.
    },

    //-------------------------------------
    can_drop() {
      return this.step === 1 && !this.busy_send && !this.converting_file && !this.form_problem;
    },
    dragleave() {
      this.show_drop = false;
    },
    dragover(event) {
      event.preventDefault();
      if (!this.can_drop()) return;
      if (Array.from(event.dataTransfer?.items || []).some((item) => item.kind === "file")) {
        this.show_drop = true;
      }
    },
    drop(event) {
      // Never let the browser open a dropped file in place of the dashboard.
      event.preventDefault();
      const shown = this.show_drop;
      this.show_drop = false;
      if (!shown || !this.can_drop()) return;

      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      if (!/\.(csv|xlsx?)$/i.test(file.name)) {
        NotificationService.showErrorAlert(null, this.$t(COPY + "unsupported_file"));
        return;
      }
      // The spreadsheet converts Excel files and parses CSV, as its own picker does.
      this.$refs.spreadsheet?.selectFile(file);
    },
  },
};
</script>

<style lang="scss" scoped>
// Fullscreen importer: frame and header match the vendor importer.
.b-virtual-items-importer {
  position: relative;
  flex: none; // The sheet card is a flex column: grow with the content, the card scrolls.
  min-height: 100%;
  padding: 30px 26px 40px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  line-height: 1.6;

  &__line-icon {
    display: block;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  &__muted {
    color: var(--sd-modern-muted);
  }

  &__header {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 12px 10px;
    margin-block-end: 25px;
    .sd-modern-title {
      flex: 1 1 520px;
      gap: 13px;
      margin-inline-end: 6px;
    }
    .sd-modern-icon--plain {
      margin-block-start: 5px;
      font-size: 22px !important;
    }
    .sd-modern-subtitle {
      max-width: 640px;
      margin: 5px 0 0;
      font-size: 13px;
      line-height: 21px;
    }
  }
  .b-virtual-items-importer__title {
    font-size: 23px;
    font-weight: 600;
    line-height: 31px;
    letter-spacing: -0.4px;
  }
  &__product-name {
    color: rgb(var(--v-theme-on-surface));
    font-weight: 500;
  }
  &__mode.sd-modern-segmented {
    flex: none;
    flex-wrap: nowrap;
    border-radius: 12px;
    > .v-btn {
      min-height: 34px;
      padding: 0 14px;
      border-radius: 9px !important;
      font-size: 13px;
      line-height: 20px;
    }
    > .v-btn--active {
      font-weight: 600;
    }
  }
  &__close.sd-modern-button {
    flex: none;
    gap: 7px;
    min-height: 36px;
    padding: 7px 12px;
    font-size: 13px;
    border-color: rgba(var(--v-theme-on-surface), 0.2);
    > :deep(.v-btn__content) {
      gap: 7px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Stage card ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__card.sd-modern-widget {
    padding: 0;
    border-radius: 20px;
  }
  &__steps-phone {
    display: none;
  }
  &__steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin: 0;
    padding: 0 25px;
    list-style: none;
    border-block-end: 1px solid var(--sd-modern-border);
    > li {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      margin-block-end: -1px;
      padding: 16px 0 14px;
      border-block-end: 2px solid transparent;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
    > li.-done {
      color: inherit;
    }
    > li[aria-current="step"] {
      border-color: rgb(var(--v-theme-primary));
      color: inherit;
      font-weight: 500;
    }
  }
  &__step-number {
    display: inline-grid;
    place-items: center;
    flex: 0 0 24px;
    width: 24px;
    height: 24px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
    border-radius: 50%;
    font-size: 12px;
    font-weight: 400;
    .-done > & {
      color: rgb(var(--v-theme-surface));
      background: rgb(var(--v-theme-on-surface));
      border-color: transparent;
    }
    [aria-current="step"] > & {
      color: rgb(var(--v-theme-on-primary));
      background: rgb(var(--v-theme-primary));
      border-color: transparent;
    }
  }
  &__step-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__body {
    padding: 22px 25px 0;
  }
  &__section-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 6px 16px;
    > div {
      flex: 1 1 380px;
      min-width: 0;
    }
    h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
    p {
      margin: 3px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 21px;
    }
  }
  &__template > :deep(.v-btn__content) > span {
    border-block-end: 1px solid currentColor;
  }
  &__data {
    margin-block-start: 16px;
  }
  &__notice.sd-modern-notice {
    gap: 10px;
    margin-block-start: 16px;
    padding: 12px 14px;
    background: rgb(var(--v-theme-surface));
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    font-size: 13px;
    line-height: 21px;
    > .b-virtual-items-importer__line-icon {
      margin-block-start: 2px;
    }
    b {
      font-weight: 500;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-block-start: 24px;
    padding: 14px 25px;
    border-block-start: 1px solid var(--sd-modern-border);
    > .sd-modern-button {
      min-height: 40px;
      font-size: 13px;
    }
    > .sd-modern-button.v-btn--variant-text.v-btn--disabled {
      color: rgba(var(--v-theme-on-surface), 0.38);
      background: transparent;
    }
  }
  &__import.-busy {
    opacity: 0.85;
    pointer-events: none;
  }
  &__import-spinner {
    margin-inline-end: 7px;
  }
  &__footer-note {
    flex: 1 1 200px;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 21px;
    b {
      color: rgb(var(--v-theme-on-surface));
      font-weight: 500;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Column guide ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__columns {
    margin-block-start: 24px;
  }
  &__columns-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
  }
  &__columns-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
    min-width: 0;
    h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
    }
    span {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
  &__link {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    padding: 0 4px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    > span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border-block-end: 1px solid currentColor;
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
      border-radius: 4px;
    }
  }
  &__fields {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    > li {
      display: grid;
      grid-template-columns: 176px minmax(0, 1fr) auto;
      align-items: center;
      gap: 14px;
      padding: 10px 14px;
      + li {
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }
  }
  &__field-name {
    min-width: 0;
  }
  &__chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: 24px;
    padding: 0 8px;
    overflow: hidden;
    color: rgb(var(--v-theme-surface));
    background: rgb(var(--v-theme-on-surface));
    border-radius: 6px;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
    &.-nameless {
      color: var(--sd-modern-muted);
      background: transparent;
      border: 1px dashed rgba(var(--v-theme-on-surface), 0.3);
      font-family: inherit;
      font-style: italic;
    }
  }
  &__field-info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    min-width: 0;
    font-size: 13px;
    line-height: 20px;
  }
  &__type {
    padding: 1px 7px;
    color: var(--sd-modern-muted);
    background: var(--sd-modern-inset);
    border-radius: 6px;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }
  &__options {
    color: var(--sd-modern-muted);
    font-size: 12px;
  }
  &__field-state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    justify-self: end;
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    &.-found {
      color: var(--sd-modern-muted);
    }
    &.-missing {
      font-weight: 500;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Step 2 ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__summary {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin: 18px 0 0;
    padding: 14px 16px;
    background: var(--sd-modern-inset);
    border-radius: 14px;
    > div {
      display: grid;
      grid-template-columns: 36px minmax(0, 1fr);
      column-gap: 12px;
      min-width: 0;
    }
    // The icon spans both lines; the label and value stack beside it.
    dt {
      display: contents;
      > span:last-child {
        grid-column: 2;
        grid-row: 1;
        align-self: end;
        color: var(--sd-modern-muted);
        font-size: 12px;
        line-height: 18px;
      }
    }
    dd {
      grid-column: 2;
      grid-row: 2;
      overflow: hidden;
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__summary-icon {
    grid-column: 1;
    grid-row: 1 / span 2;
    align-self: center;
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    background: rgba(var(--v-theme-on-surface), 0.04);
    border-radius: 10px;
  }
  &__destination {
    margin-block-start: 18px;
    padding: 16px 18px 18px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
    h3 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
    }
  }
  &__destination-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 24px;
    margin-block-start: 14px;
    &.-single {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  &__product {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    > div {
      min-width: 0;
    }
  }
  &__thumb {
    flex: none;
    width: 44px;
    height: 44px;
    object-fit: cover;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    &.-empty {
      display: inline-grid;
      place-items: center;
      color: rgba(var(--v-theme-on-surface), 0.7);
      background: var(--sd-modern-inset);
    }
  }
  &__product-title {
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__product-meta {
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__variant {
    display: grid;
    gap: 5px;
    min-width: 0;
    > label {
      font-size: 13px;
      font-weight: 600;
      line-height: 20px;
    }
    > p {
      margin: 1px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
  &__control {
    min-width: 0;
    :deep(.v-field) {
      --v-input-control-height: 44px;
      --v-input-padding-top: 0px;
      --v-field-padding-start: 12px;
      --v-field-padding-end: 12px;
      --v-field-padding-top: 0px;
      --v-field-padding-bottom: 0px;
      border-radius: 8px;
    }
    :deep(.v-field__input) {
      font-family: inherit;
      font-size: 14px;
      line-height: 1.5;
    }
    :deep(.v-select__selection .product-variant-card-mini) {
      min-height: 0;
      padding: 0;
    }
  }
  &__progress {
    margin-block-start: 16px;
    padding: 14px 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    > div:first-child {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      margin-block-end: 10px;
      font-size: 13px;
      line-height: 20px;
      > span {
        font-weight: 500;
      }
      > bdi {
        font-variant-numeric: tabular-nums;
      }
    }
    > p {
      margin: 8px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Step 3 ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__results {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 18px 0 0;
    > div {
      min-width: 0;
      padding: 16px 18px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 16px;
    }
    dt {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
      > span {
        display: inline-grid;
        place-items: center;
        width: 26px;
        height: 26px;
        color: rgb(var(--v-theme-on-surface));
        background: rgba(var(--v-theme-on-surface), 0.05);
        border-radius: 8px;
        &.-added {
          background: rgba(29, 122, 80, 0.12);
        }
        &.-failed {
          background: rgba(var(--v-theme-error), 0.1);
        }
      }
    }
    dd {
      margin: 8px 0 0;
      > strong {
        display: block;
        font-size: 28px;
        font-weight: 600;
        line-height: 34px;
        letter-spacing: -0.5px;
        font-variant-numeric: tabular-nums;
      }
      > span {
        display: block;
        margin-block-start: 2px;
        color: var(--sd-modern-muted);
        font-size: 12px;
        line-height: 18px;
      }
    }
  }
  &__errors {
    margin-block-start: 18px;
    h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
    }
    ul {
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
      border: 1px solid var(--sd-modern-border);
      border-radius: 12px;
    }
    li {
      display: grid;
      grid-template-columns: 16px minmax(0, 1fr);
      gap: 10px;
      padding: 11px 14px;
      font-size: 13px;
      line-height: 20px;
      overflow-wrap: anywhere;
      + li {
        border-block-start: 1px solid var(--sd-modern-border);
      }
      b {
        font-weight: 500;
      }
      .b-virtual-items-importer__line-icon {
        margin-block-start: 2px;
      }
    }
    > p {
      margin: 6px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ How it works ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__how {
    margin-block-start: 18px;
  }
  &__how-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 0;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-size: 13px;
    line-height: 20px;
    background: none;
    border: 0;
    border-radius: 8px;
    cursor: pointer;
    > .v-icon {
      color: var(--sd-modern-muted);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }
  &__how-chevron {
    transition: transform 0.2s ease;
    &.-open {
      transform: rotate(180deg);
    }
  }
  &__how-panel {
    container: virtual-items-how / inline-size;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 24px 32px;
    margin-block-start: 8px;
    padding: 22px 24px;
    background: rgb(var(--v-theme-surface));
    border: 1px solid var(--sd-modern-border);
    border-radius: 18px;
  }
  &__facts {
    display: grid;
    flex: 1 1 300px;
    gap: 16px;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: flex;
      gap: 12px;
      > span {
        display: inline-grid;
        place-items: center;
        flex: 0 0 32px;
        width: 32px;
        height: 32px;
        background: rgba(var(--v-theme-on-surface), 0.04);
        border-radius: 10px;
      }
    }
    h4 {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 22px;
    }
    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 21px;
    }
  }

  // Inert artwork: fixed 600×232 stage on wide panels, stacked on narrow ones.
  &__art {
    --sd-modern-illustration-accent-rgb: 29, 122, 80; // Spreadsheet green.
    position: relative;
    flex: none;
    width: 600px;
    height: 232px;
    color: rgb(var(--v-theme-on-surface));
    user-select: none;
  }
  &__art-links {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: rgba(var(--sd-modern-illustration-accent-rgb), 0.55);
    stroke-width: 1.6;
    stroke-linecap: round;
    .-muted {
      stroke: rgba(var(--v-theme-on-surface), 0.3);
    }
    &:dir(rtl) {
      transform: scaleX(-1);
    }
  }
  &__art-sheet {
    position: absolute;
    inset-inline-start: 0;
    top: 44px;
    width: 214px;
    overflow: hidden;
    background: rgb(var(--v-theme-surface));
    border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
    border-radius: 18px;
  }
  &__art-sheet-head {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 10px;
    color: #fff;
    background: rgb(var(--sd-modern-illustration-accent-rgb));
    font-size: 11.5px;
    font-weight: 500;
    line-height: 16px;
  }
  &__art-row {
    display: grid;
    grid-template-columns: 128px minmax(0, 1fr);
    gap: 8px;
    padding: 6px 10px;
    border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.07);
    font-size: 11.5px;
    line-height: 16px;
    > * {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    > .-code {
      font-family: ui-monospace, Menlo, Consolas, monospace;
      font-size: 10.5px;
    }
    > bdi:not(.-code) {
      color: var(--sd-modern-muted);
    }
    &.-blank {
      display: block;
      color: var(--sd-modern-muted);
    }
    &.-cols {
      padding-block: 5px;
      border: 0;
      color: var(--sd-modern-muted);
      font-size: 10px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
  }
  &__art-action {
    position: absolute;
    inset-inline-start: 254px;
    top: 99px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 118px;
    height: 34px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  &__art-results {
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      position: absolute;
      inset-inline-start: 392px;
      display: flex;
      align-items: flex-start;
      gap: 9px;
      box-sizing: border-box;
      width: 206px;
      padding: 9px 11px;
      background: rgb(var(--v-theme-surface));
      border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
      border-radius: 14px;
      &:nth-child(1) {
        top: 22px;
      }
      &:nth-child(2) {
        top: 96px;
      }
      &:nth-child(3) {
        top: 170px;
      }
      > span:first-child {
        display: inline-grid;
        place-items: center;
        flex: 0 0 26px;
        height: 26px;
        background: rgba(var(--v-theme-on-surface), 0.05);
        border-radius: 8px;
        &.-added {
          background: rgba(var(--sd-modern-illustration-accent-rgb), 0.12);
        }
      }
      > span:last-child {
        min-width: 0;
      }
      b {
        display: block;
        font-size: 12px;
        font-weight: 500;
        line-height: 17px;
      }
      small {
        display: block;
        color: var(--sd-modern-muted);
        font-size: 11px;
        line-height: 15px;
      }
    }
  }

  // One brief sequence (≤ 3.1s): rows appear, each is added, the blank row is skipped.
  .-in {
    animation: b-virtual-items-art-in 0.5s ease-out both;
    animation-delay: var(--d, 0s);
  }
  .-draw {
    stroke-dasharray: 1;
    animation: b-virtual-items-art-draw 0.9s ease-in-out both;
    animation-delay: var(--d, 0s);
  }
  @media (prefers-reduced-motion: reduce) {
    .-in,
    .-draw {
      animation: none;
    }
  }

  @container virtual-items-how (max-width: 647px) {
    .b-virtual-items-importer__art {
      display: grid;
      justify-items: center;
      gap: 24px;
      width: 100%;
      height: auto;
    }
    .b-virtual-items-importer__art-links {
      display: none;
    }
    .b-virtual-items-importer__art-sheet,
    .b-virtual-items-importer__art-action,
    .b-virtual-items-importer__art-results > li {
      position: relative;
      inset: auto;
    }
    .b-virtual-items-importer__art-sheet,
    .b-virtual-items-importer__art-results {
      width: min(100%, 300px);
    }
    .b-virtual-items-importer__art-results {
      display: grid;
      gap: 8px;
      > li {
        width: 100%;
      }
    }
    // Straight connectors between the stacked steps.
    .b-virtual-items-importer__art-action::before,
    .b-virtual-items-importer__art-action::after {
      content: "";
      position: absolute;
      inset-inline-start: calc(50% - 0.8px);
      width: 1.6px;
      height: 18px;
      background: rgba(var(--sd-modern-illustration-accent-rgb), 0.55);
      border-radius: 1px;
    }
    .b-virtual-items-importer__art-action::before {
      bottom: calc(100% + 3px);
    }
    .b-virtual-items-importer__art-action::after {
      top: calc(100% + 3px);
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Drop overlay ━━━━━━━━━━━━━━━━━━━━━━━━━━
  &__drop {
    position: fixed;
    inset: 16px;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    background: rgba(var(--v-theme-surface), 0.92);
    border: 2px dashed rgb(var(--v-theme-primary));
    border-radius: 28px;
    > div {
      pointer-events: none; // dragleave fires only when leaving the overlay itself.
    }
    p {
      margin: 16px 0 0;
      font-size: 18px;
      font-weight: 600;
      line-height: 26px;
    }
    span:not(.b-virtual-items-importer__drop-art) {
      display: block;
      margin-block-start: 4px;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 21px;
    }
  }
  &__drop-art {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 84px;
    height: 84px;
    margin: 0 auto;
    background: rgb(var(--v-theme-surface));
    border-radius: 24px;
    box-shadow: 0 6px 24px rgba(var(--v-theme-on-surface), 0.12);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━ Narrow screens ━━━━━━━━━━━━━━━━━━━━━━━━━━
  @media (max-width: 920px) {
    padding: 26px 18px 32px;
  }
  @media (max-width: 599px) {
    padding: 22px 13px 28px;
    // Title and an icon-only Close share the first row; the switch spans the second.
    &__header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 14px 10px;
      margin-block-end: 18px;
      .sd-modern-title {
        grid-column: 1;
        grid-row: 1;
        gap: 10px;
        margin: 0;
      }
      .sd-modern-icon--plain {
        margin-block-start: 4px;
      }
      .sd-modern-subtitle {
        font-size: 12px;
        line-height: 20px;
      }
    }
    .b-virtual-items-importer__title {
      font-size: 22px;
      line-height: 30px;
    }
    &__mode.sd-modern-segmented {
      grid-column: 1 / -1;
      grid-row: 2;
      width: 100%;
      > .v-btn {
        flex: 1 1 0;
        min-height: 40px;
      }
    }
    &__close.sd-modern-button {
      grid-column: 2;
      grid-row: 1;
      width: 44px;
      min-width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 12px;
    }
    &__close-text {
      display: none;
    }
    &__steps-phone {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 14px 16px 0;
      font-size: 13px;
      line-height: 20px;
      > span:first-child {
        font-weight: 500;
      }
      > span:last-child {
        color: var(--sd-modern-muted);
      }
    }
    &__steps {
      gap: 6px;
      padding: 10px 16px 12px;
      > li {
        height: 4px;
        margin: 0;
        padding: 0;
        background: rgba(var(--v-theme-on-surface), 0.1);
        border: 0;
        border-radius: 2px;
        &.-done {
          background: rgb(var(--v-theme-on-surface));
        }
        &[aria-current="step"] {
          background: rgb(var(--v-theme-primary));
        }
        > span {
          // Keep the names for assistive technology; the bars carry the progress.
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }
      }
    }
    &__body {
      padding: 16px 16px 0;
    }
    &__section-head > div {
      flex-basis: 220px;
    }
    &__fields > li {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 6px 10px;
    }
    &__field-name {
      grid-column: 1 / -1;
    }
    &__summary,
    &__results,
    &__destination-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    &__summary {
      gap: 12px;
    }
    &__destination-grid {
      gap: 16px;
    }
    &__footer {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
      padding: 14px 16px 16px;
      > .sd-modern-button {
        min-height: 44px;
      }
    }
    // Step 2 and 3: the primary action sits above the secondary one, full width.
    &__footer > .sd-modern-button + .sd-modern-button {
      order: -1;
    }
    &__footer-note {
      flex-basis: auto;
    }
    &__how-panel {
      padding: 18px 16px;
    }
  }
  @media (pointer: coarse) {
    &__link,
    &__template {
      min-height: 44px;
    }
  }
}

@keyframes b-virtual-items-art-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes b-virtual-items-art-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
</style>
