<!--
  - Copyright (c) 2023. Selldone® Business OS™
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
    class="b-vendors-importer text-start"
    @dragover="dragover"
    @drop="drop"
  >
    <div class="sd-modern-content">
      <header class="sd-modern-header b-vendors-importer__header">
        <div class="sd-modern-title">
          <v-icon class="sd-modern-icon--plain" aria-hidden="true">upload</v-icon>
          <div>
            <h1 class="sd-modern-title-text b-vendors-importer__title">
              {{ $t("importer.vendor_workspace.title") }}
            </h1>
            <p class="sd-modern-subtitle">
              {{ $t("importer.vendor_workspace.subtitle") }}
            </p>
          </div>
        </div>
        <v-btn
          :aria-label="$t('global.actions.close')"
          :disabled="busy_send"
          class="sd-modern-button b-vendors-importer__close"
          variant="outlined"
          @click="close"
        >
          <v-icon size="17">close</v-icon>
          <span class="b-vendors-importer__close-text">{{
            $t("global.actions.close")
          }}</span>
        </v-btn>
      </header>

      <section
        class="sd-modern-widget b-vendors-importer__card"
        :aria-busy="busy_send"
      >
        <div class="b-vendors-importer__steps-phone" aria-hidden="true">
          <span>{{ $t(steps[step - 1]) }}</span>
          <span>{{
            $t("importer.vendor_workspace.step_of", {
              step: $n(step),
              total: $n(steps.length),
            })
          }}</span>
        </div>
        <ol
          class="b-vendors-importer__steps"
          :aria-label="$t('importer.vendor_workspace.steps_label')"
        >
          <li
            v-for="(label, index) in steps"
            :key="label"
            :class="{ '-done': step > index + 1 }"
            :aria-current="step === index + 1 ? 'step' : undefined"
          >
            <span class="b-vendors-importer__step-number" aria-hidden="true">
              <v-icon v-if="step > index + 1" size="14">check</v-icon>
              <template v-else>{{ $n(index + 1) }}</template>
            </span>
            <span class="b-vendors-importer__step-label">{{ $t(label) }}</span>
          </li>
        </ol>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 1 : Select & review ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <!-- Keep the editable spreadsheet mounted: step 2 sends its (edited) rows. -->
        <div v-show="step === 1">
          <div class="b-vendors-importer__body">
            <header class="b-vendors-importer__section-head">
              <div>
                <h2>{{ $t("importer.vendor_workspace.data_title") }}</h2>
                <p>{{ $t("importer.vendor_workspace.data_help") }}</p>
              </div>
              <v-btn
                class="sd-modern-button sd-modern-button--inline"
                color="primary"
                href="/app/excel/vendors-import.xlsx"
                target="_blank"
                rel="noopener noreferrer"
                variant="text"
              >
                <v-icon start size="16">download</v-icon>
                {{ $t("importer.vendor_workspace.download_sample") }}
                <v-icon end size="14">north_east</v-icon>
              </v-btn>
            </header>

            <div class="b-vendors-importer__data">
              <b-spreadsheet-conversion-progress
                v-if="converting_file && converting_filename"
                :filename="converting_filename"
              />
              <b-spreadsheet-vendors
                v-show="!converting_filename"
                ref="spreadsheet"
                modern
                :can-select-file="!busy_send && !converting_filename"
                @update:converting="converting_file = $event"
                @update:file-name="file_name = $event"
                v-model:totalItems="total_items"
                @update:valid="(val) => (is_valid = val)"
              ></b-spreadsheet-vendors>
            </div>

            <div
              v-if="!personal_information_verified"
              class="sd-modern-notice b-vendors-importer__notice -kyc"
              role="alert"
            >
              <line-icon name="shield" :size="17" class="text-error" />
              <p class="sd-modern-notice__content">
                {{ $t("importer.vendor_workspace.kyc_alert") }}
              </p>
            </div>

            <!-- Column guide: until a valid file is loaded. -->
            <section
              v-if="show_columns"
              class="b-vendors-importer__columns"
              aria-labelledby="vendor-import-columns-title"
            >
              <div class="b-vendors-importer__columns-head">
                <h3 id="vendor-import-columns-title">
                  {{ $t("importer.vendor_workspace.columns_title") }}
                </h3>
                <span>{{ $t("importer.vendor_workspace.columns_help") }}</span>
              </div>
              <ul class="b-vendors-importer__groups">
                <li
                  v-for="group in column_groups"
                  :key="group.key"
                  :class="{ '-wide': group.wide }"
                >
                  <div class="b-vendors-importer__group-title">
                    <line-icon :name="group.icon" :size="16" />
                    {{ $t("importer.vendor_workspace.column_groups." + group.key) }}
                  </div>
                  <ul class="b-vendors-importer__chips">
                    <li
                      v-for="col in group.cols"
                      :key="col"
                      :class="{ '-required': group.required }"
                    >
                      <bdi dir="ltr">{{ col }}</bdi>
                    </li>
                  </ul>
                  <p v-if="group.hint">
                    {{ $t("importer.vendor_workspace." + group.hint) }}
                  </p>
                </li>
              </ul>
            </section>
          </div>

          <footer class="b-vendors-importer__footer">
            <span class="b-vendors-importer__footer-note">
              <template v-if="continue_note === 'count'">
                <b>{{
                  $t(
                    "importer.vendor_workspace.vendors_count",
                    { count: $n(total_items) },
                    total_items,
                  )
                }}</b>
                {{ $t("importer.vendor_workspace.in_file") }}
              </template>
              <template v-else>{{
                $t("importer.vendor_workspace." + continue_note)
              }}</template>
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
          <div class="b-vendors-importer__body">
            <header class="b-vendors-importer__section-head">
              <div>
                <h2>{{ $t("importer.vendor_workspace.check_title") }}</h2>
                <p>
                  {{
                    $t("importer.vendor_workspace.check_help", {
                      size: $n(batch_size),
                    })
                  }}
                </p>
              </div>
            </header>

            <dl class="b-vendors-importer__summary">
              <div>
                <dt>
                  <span class="b-vendors-importer__summary-icon"
                    ><line-icon name="sheet"
                  /></span>
                  <span>{{ $t("importer.vendor_workspace.summary_file") }}</span>
                </dt>
                <dd>
                  <bdi :title="file_name">{{
                    file_name || $t("importer.vendor_workspace.converted")
                  }}</bdi>
                </dd>
              </div>
              <div>
                <dt>
                  <span class="b-vendors-importer__summary-icon"
                    ><line-icon name="people"
                  /></span>
                  <span>{{ $t("importer.vendor_workspace.summary_rows") }}</span>
                </dt>
                <dd>
                  {{
                    $t(
                      "importer.vendor_workspace.rows_count",
                      { count: $n(total_items) },
                      total_items,
                    )
                  }}
                </dd>
              </div>
              <div>
                <dt>
                  <span class="b-vendors-importer__summary-icon"
                    ><line-icon name="stack"
                  /></span>
                  <span>{{ $t("importer.vendor_workspace.summary_batches") }}</span>
                </dt>
                <dd>
                  {{
                    $t(
                      "importer.vendor_workspace.batches",
                      { count: $n(batches_count), size: $n(batch_size) },
                      batches_count,
                    )
                  }}
                </dd>
              </div>
            </dl>

            <b-shop-quota-importer
              class="b-vendors-importer__quota"
              :new-count="total_items"
              :quota-key="shopQuota.Vendor"
              :shop="shop"
              modern
              framed
            />

            <div v-if="busy_send" class="b-vendors-importer__progress">
              <div role="status">
                <span>{{ $t("importer.vendor_workspace.importing") }}</span>
                <bdi>{{
                  $n(progress / 100, {
                    style: "percent",
                    maximumFractionDigits: 0,
                  })
                }}</bdi>
              </div>
              <v-progress-linear
                :model-value="progress"
                :aria-label="$t('importer.vendor_workspace.progress_label')"
                color="primary"
                height="6"
                rounded
              />
              <p>
                {{
                  $t("importer.vendor_workspace.batch_progress", {
                    sent: $n(batches_sent),
                    total: $n(batches_count),
                  })
                }}
              </p>
            </div>
            <div v-else class="sd-modern-notice b-vendors-importer__notice">
              <line-icon name="info" :size="17" class="b-vendors-importer__muted" />
              <p class="sd-modern-notice__content">
                {{ $t("importer.vendor_workspace.before_import") }}
              </p>
            </div>
          </div>

          <footer class="b-vendors-importer__footer">
            <v-btn
              :disabled="busy_send"
              class="sd-modern-button"
              variant="text"
              @click="goBack"
            >
              <v-icon start size="18">{{ $t("icons.chevron_back") }}</v-icon>
              {{ $t("global.actions.back") }}
            </v-btn>
            <!-- While sending, the button keeps its color and says so; clicks are ignored. -->
            <v-btn
              :disabled="!can_import && !busy_send"
              :aria-disabled="busy_send ? 'true' : undefined"
              :class="{ '-busy': busy_send }"
              class="sd-modern-button b-vendors-importer__import"
              color="primary"
              variant="flat"
              @click="postToServer"
            >
              <template v-if="busy_send">
                <v-progress-circular
                  class="b-vendors-importer__import-spinner"
                  indeterminate
                  size="17"
                  width="2"
                  aria-hidden="true"
                />
                {{ $t("importer.vendor_workspace.importing_action") }}
              </template>
              <template v-else>
                <v-icon start size="18">upload</v-icon>
                {{
                  $t(
                    "importer.vendor_workspace.import_action",
                    { count: $n(total_items) },
                    total_items,
                  )
                }}
              </template>
            </v-btn>
          </footer>
        </template>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 3 : Results ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <template v-if="step === 3">
          <div class="b-vendors-importer__body">
            <header class="b-vendors-importer__section-head">
              <div>
                <h2>{{ $t(result_title) }}</h2>
                <p>
                  {{
                    $t(result_help, {
                      imported: $n(result_success),
                      total: $n(result_rows),
                    })
                  }}
                </p>
              </div>
            </header>

            <dl class="b-vendors-importer__results">
              <div>
                <dt>
                  <span class="-added"><line-icon name="plus" :size="15" /></span
                  >{{ $t("importer.vendor_workspace.added") }}
                </dt>
                <dd>
                  <strong>{{ $n(result_add) }}</strong>
                  <span>{{ $t("importer.vendor_workspace.added_help") }}</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span><line-icon name="sync" :size="15" /></span
                  >{{ $t("importer.vendor_workspace.updated") }}
                </dt>
                <dd>
                  <strong>{{ $n(result_update) }}</strong>
                  <span>{{ $t("importer.vendor_workspace.updated_help") }}</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span class="-failed"><line-icon name="err" :size="15" /></span
                  >{{ $t("importer.vendor_workspace.failed") }}
                </dt>
                <dd>
                  <strong>{{
                    has_request_errors && !result_fails ? "—" : $n(result_fails)
                  }}</strong>
                  <span>{{ $t("importer.vendor_workspace.failed_help") }}</span>
                </dd>
              </div>
            </dl>

            <div
              v-if="result_add"
              class="sd-modern-notice b-vendors-importer__notice"
              role="status"
            >
              <line-icon name="user" :size="17" class="b-vendors-importer__muted" />
              <p class="sd-modern-notice__content">
                {{ $t("importer.vendor_workspace.owner_notice") }}
              </p>
            </div>

            <!-- Server row messages, with row numbers matching the preview. -->
            <div v-if="errors.length" class="b-vendors-importer__errors">
              <h3>{{ $t("importer.vendor_workspace.errors_title") }}</h3>
              <ul>
                <li v-for="(error, i) in errors" :key="i">
                  <line-icon name="err" :size="16" class="text-error" /><span>{{
                    error
                  }}</span>
                </li>
              </ul>
              <p>{{ $t("importer.vendor_workspace.errors_help") }}</p>
            </div>
            <div v-if="has_request_errors" class="b-vendors-importer__errors">
              <h3>{{ $t("importer.vendor_workspace.request_errors_title") }}</h3>
              <ul>
                <li v-for="(error, i) in request_errors" :key="i">
                  <line-icon name="err" :size="16" class="text-error" /><span>{{
                    error
                  }}</span>
                </li>
              </ul>
            </div>
          </div>

          <footer class="b-vendors-importer__footer">
            <v-btn class="sd-modern-button" variant="text" @click="importAnother">
              <v-icon start size="18">upload</v-icon>
              {{ $t("importer.vendor_workspace.import_another") }}
            </v-btn>
            <v-btn
              class="sd-modern-button"
              color="primary"
              variant="flat"
              @click="close"
            >
              {{ $t("importer.vendor_workspace.back_to_vendors") }}
              <v-icon end size="18">{{ $t("icons.chevron_next") }}</v-icon>
            </v-btn>
          </footer>
        </template>
      </section>

      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ How creating and updating vendors works ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
      <div v-if="step === 1" class="b-vendors-importer__how">
        <button
          type="button"
          class="b-vendors-importer__how-toggle"
          :aria-expanded="show_how ? 'true' : 'false'"
          aria-controls="vendor-import-how"
          @click="show_how = !show_how"
        >
          <line-icon name="help" :size="17" class="b-vendors-importer__muted" />
          {{ $t("importer.vendor_workspace.how_title") }}
          <v-icon
            size="16"
            aria-hidden="true"
            :class="{ '-open': show_how }"
            class="b-vendors-importer__how-chevron"
            >expand_more</v-icon
          >
        </button>
        <div
          v-show="show_how"
          id="vendor-import-how"
          class="b-vendors-importer__how-panel"
        >
          <!-- Inert artwork: a fictional file, matched by name, three outcomes. -->
          <div
            class="b-vendors-importer__art sd-modern-illustration"
            aria-hidden="true"
          >
            <svg
              class="b-vendors-importer__art-links"
              viewBox="0 0 600 232"
              focusable="false"
            >
              <path
                class="-draw"
                style="--d: 0.9s"
                pathLength="1"
                d="M214 116 C232 116 238 116 254 116"
              />
              <path
                class="-draw"
                style="--d: 1.5s"
                pathLength="1"
                d="M372 116 C384 116 380 47 392 47"
              />
              <path
                class="-draw"
                style="--d: 1.5s"
                pathLength="1"
                d="M372 116 C382 116 382 121 392 121"
              />
              <path
                class="-draw -muted"
                style="--d: 1.5s"
                pathLength="1"
                d="M372 116 C384 116 380 195 392 195"
              />
            </svg>
            <div class="b-vendors-importer__art-sheet -in">
              <div class="b-vendors-importer__art-sheet-head">
                <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="14" height="14" focusable="false">
                  <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
                  <path d="M4 9h16M4 14.5h16M10 9v11.5" />
                </svg>
                <bdi dir="ltr">vendors.xlsx</bdi>
              </div>
              <div class="b-vendors-importer__art-row -cols">
                <bdi dir="ltr">Name</bdi><bdi dir="ltr">Email</bdi>
              </div>
              <div class="b-vendors-importer__art-row -in" style="--d: 0.2s">
                <b>Lumen Studio</b><bdi dir="ltr">hi@lumen.example</bdi>
              </div>
              <div class="b-vendors-importer__art-row -in" style="--d: 0.35s">
                <b>Northwind</b><bdi dir="ltr">ops@northwind.example</bdi>
              </div>
              <div class="b-vendors-importer__art-row -in" style="--d: 0.5s">
                <i>{{ $t("importer.vendor_workspace.art.empty") }}</i
                ><bdi dir="ltr">sales@tern.example</bdi>
              </div>
            </div>
            <div
              class="b-vendors-importer__art-match sd-modern-illustration__action -in"
              style="--d: 1.1s"
            >
              <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="14" height="14" focusable="false">
                <circle cx="11" cy="11" r="6" />
                <path d="m15.5 15.5 4 4" />
              </svg>
              {{ $t("importer.vendor_workspace.art.match") }}
            </div>
            <ul class="b-vendors-importer__art-results">
              <li class="-in" style="--d: 2s">
                <span class="-added">
                  <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="15" height="15" focusable="false">
                    <path d="M12 5.5v13M5.5 12h13" />
                  </svg>
                </span>
                <span>
                  <b>Lumen Studio</b>
                  <small>{{ $t("importer.vendor_workspace.art.new_vendor") }}</small>
                </span>
              </li>
              <li class="-in" style="--d: 2.3s">
                <span>
                  <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="15" height="15" focusable="false">
                    <path d="M19.5 10A7.5 7.5 0 0 0 6.2 6.6L4.5 8.5" />
                    <path d="M4.5 4.5v4h4" />
                    <path d="M4.5 14a7.5 7.5 0 0 0 13.3 3.4l1.7-1.9" />
                    <path d="M19.5 19.5v-4h-4" />
                  </svg>
                </span>
                <span>
                  <b>Northwind</b>
                  <small>{{ $t("importer.vendor_workspace.art.updated") }}</small>
                </span>
              </li>
              <li class="-in" style="--d: 2.6s">
                <span class="-failed">
                  <svg class="sd-modern-illustration__icon" viewBox="0 0 24 24" width="15" height="15" focusable="false">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 7.8v5M12 16v.2" />
                  </svg>
                </span>
                <span>
                  <b>{{ $t("importer.vendor_workspace.art.row", { row: $n(3) }) }}</b>
                  <small>{{ $t("importer.vendor_workspace.art.not_imported") }}</small>
                </span>
              </li>
            </ul>
          </div>

          <!-- The same story in words, outside the hidden artwork. -->
          <ul class="b-vendors-importer__facts">
            <li v-for="fact in facts" :key="fact.key">
              <span><line-icon :name="fact.icon" :size="17" /></span>
              <div>
                <h4>
                  {{ $t("importer.vendor_workspace.facts." + fact.key + "_title") }}
                </h4>
                <p>
                  {{ $t("importer.vendor_workspace.facts." + fact.key + "_text") }}
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Drop overlay ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <!-- The drop itself bubbles to the root handler. -->
    <div
      v-if="show_drop"
      class="b-vendors-importer__drop"
      @dragleave="dragleave"
    >
      <div>
        <span class="b-vendors-importer__drop-art">
          <b-spreadsheet-vendors-file-art :size="56" />
        </span>
        <p>{{ $t("importer.vendor_workspace.drop_overlay_title") }}</p>
        <span>{{ $t("importer.vendor_workspace.drop_overlay_formats") }}</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { h } from "vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import BSpreadsheetConversionProgress from "@selldone/components-vue/backoffice/spreadsheet/conversion/BSpreadsheetConversionProgress.vue";
import { FileFormatConverterOnline } from "@selldone/components-vue/utils/converters/FileFormatConverterOnline.ts";
import BSpreadsheetVendors from "../../spreadsheet/vendors/BSpreadsheetVendors.vue";
import BSpreadsheetVendorsFileArt from "../../spreadsheet/vendors/BSpreadsheetVendorsFileArt.vue";
import { TemporaryDataHelper } from "../../../utils/temporary-data/TemporaryDataHelper";
import BShopQuotaImporter from "@selldone/components-vue/backoffice/shop/quota/Importer/BShopQuotaImporter.vue";
import shopQuota from "@selldone/core-js/enums/shop/quota/ShopQuota";

// Rows per request. The server imports each request on its own and numbers its rows from 1.
const BATCH_SIZE = 100;

// Thin line icons from the approved canvas (24px grid, 1.8 stroke). The Material font has
// no outlined set here, and its filled glyphs read heavier than the rest of this page.
const LINE_ICONS = {
  sheet: ["M6.5 3.5h11A2.5 2.5 0 0 1 20 6v12a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5z", "M4 9h16M4 14.5h16M10 9v11.5"],
  people: ["M12.2 8.5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0z", "M3 19.5c.7-3.2 3-4.8 6-4.8s5.3 1.6 6 4.8M16 5.6a3 3 0 0 1 0 5.8M17.5 14.9c1.8.5 3 2 3.5 4.6"],
  stack: ["m12 4 8.5 4.5L12 13 3.5 8.5z", "m3.5 12.5 8.5 4.5 8.5-4.5"],
  key: ["M11.5 15.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z", "m10.6 13 8.4-8.4M16.2 7.4l2.4 2.4M13.9 9.7l1.9 1.9"],
  store: ["M4.5 10.5v9h15v-9", "M3 7l1.6-3.5h14.8L21 7v.6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z", "M9.5 19.5v-5h5v5"],
  user: ["M15.5 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z", "M5 19.5c.9-3.4 3.6-5.2 7-5.2s6.1 1.8 7 5.2"],
  doc: ["M6.5 3.5h8l4 4v13h-12z", "M14.5 3.5v4h4M9.5 12.5H15M9.5 16H15"],
  bank: ["M3.5 9.5 12 4l8.5 5.5z", "M5.5 10v7M9.8 10v7M14.2 10v7M18.5 10v7M3.5 19.5h17"],
  sync: ["M19.5 10A7.5 7.5 0 0 0 6.2 6.6L4.5 8.5", "M4.5 4.5v4h4", "M4.5 14a7.5 7.5 0 0 0 13.3 3.4l1.7-1.9", "M19.5 19.5v-4h-4"],
  plus: ["M12 5v14M5 12h14"],
  err: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M12 7.8v5M12 16v.2"],
  info: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M12 11v5.5M12 7.5v.5"],
  help: ["M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0z", "M9.7 9.7a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1.1.8-1.1 1.5v.4M12 16.6v.2"],
  shield: ["M12 3.5 19.5 6v5.5c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6z", "m9 12 2.2 2.2L15.5 10"],
};

// Decorative only: every icon sits beside its own visible text.
const LineIcon = {
  name: "BVendorsImporterLineIcon",
  props: { name: { type: String, required: true }, size: { type: [Number, String], default: 18 } },
  setup: (props) => () =>
    h(
      "svg",
      { class: "b-vendors-importer__line-icon", viewBox: "0 0 24 24", width: props.size, height: props.size, "aria-hidden": "true", focusable: "false" },
      (LINE_ICONS[props.name] || []).map((d) => h("path", { d })),
    ),
};

// Display groups for the column guide. Every VendorsCsvHeaders column belongs to one group;
// Invite is read by the server even though the sample file leaves it out.
const COLUMN_GROUPS = [
  { key: "required", icon: "key", cols: ["Name"], hint: "required_hint", required: true },
  { key: "profile", icon: "store", cols: ["Description", "Icon", "Web", "Tel", "Address", "Country", "State"] },
  { key: "status_owner", icon: "user", cols: ["Enable", "Access", "Email", "Invite"], hint: "status_hint" },
  { key: "business", icon: "doc", cols: ["Business", "Business Name", "Tax ID"] },
  { key: "bank", icon: "bank", wide: true, cols: ["Bank", "Bank Account Name", "Bank Account Number", "Bank Routing Number", "IBAN", "Swift", "Bank Address"] },
];

export default {
  name: "BVendorsImporter",
  components: {
    BSpreadsheetConversionProgress,
    BShopQuotaImporter,
    BSpreadsheetVendors,
    BSpreadsheetVendorsFileArt,
    LineIcon,
  },

  props: {
    shop: {
      required: true,
    },
  },

  emits: ["close", "success", "update:busy"],

  data: () => ({
    shopQuota: shopQuota,
    batch_size: BATCH_SIZE,
    column_groups: COLUMN_GROUPS,
    facts: [
      { key: "match", icon: "sync" },
      { key: "new", icon: "plus" },
      { key: "owner", icon: "user" },
    ],

    step: 1,
    is_valid: false,
    converting_file: false,
    converting_filename: "",
    file_name: null,

    progress: 0,
    busy_send: false,
    batches_sent: 0,

    total_items: 0,

    result_rows: 0,
    result_success: 0,
    result_fails: 0,
    result_add: 0,
    result_update: 0,
    errors: [],
    request_errors: [],

    //------------------
    show_drop: false,
    show_how: true,
  }),
  computed: {
    steps() {
      return [
        "importer.vendor_workspace.steps.select_review",
        "importer.vendor_workspace.steps.check_import",
        "importer.vendor_workspace.steps.results",
      ];
    },

    personal_information_verified() {
      return this.USER().personal_information_verified;
    },

    has_file() {
      return !!(this.file_name || this.converting_filename || this.converting_file || this.total_items);
    },
    // The column guide stays while there is no file, or the file is unusable.
    show_columns() {
      return !this.has_file || (!this.converting_file && !this.is_valid);
    },

    file_ready() {
      return !this.converting_file && this.is_valid && this.total_items > 0;
    },
    can_continue() {
      return this.file_ready && !this.busy_send && this.personal_information_verified;
    },
    can_import() {
      return this.can_continue && this.step === 2;
    },
    continue_note() {
      if (this.converting_file) return "converting_hint";
      if (this.file_ready) return this.personal_information_verified ? "count" : "kyc_hint";
      return "select_hint";
    },

    batches_count() {
      return Math.ceil(this.total_items / BATCH_SIZE);
    },

    has_request_errors() {
      return this.request_errors.length > 0;
    },
    // Row failures are counted in the tiles and listed below; only unconfirmed batches change the heading.
    result_title() {
      return this.has_request_errors
        ? "importer.vendor_workspace.results_unknown_title"
        : "importer.vendor_workspace.results_success_title";
    },
    result_help() {
      return this.has_request_errors
        ? "importer.vendor_workspace.results_unknown_help"
        : "importer.vendor_workspace.results_success_help";
    },
  },

  watch: {
    busy_send(value) {
      this.$emit("update:busy", value); // The host keeps the dialog open meanwhile.
    },
    has_file(value) {
      if (value) this.show_how = false;
    },
  },

  beforeUnmount() {
    this.converting_file = false;
    this.converting_filename = "";
    if (this.busy_send) this.$emit("update:busy", false);
  },

  methods: {
    close() {
      if (!this.busy_send) this.$emit("close");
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

    // Server rows restart at 1 in every request; shift them to match the preview's Row column.
    withRowOffset(error, offset) {
      return offset
        ? String(error).replace(/^(\d+)(?= \|)/, (row) => String(Number(row) + offset))
        : error;
    },

    async postToServer() {
      if (!this.can_import || this.busy_send) return;
      this.busy_send = true;
      this.progress = 0;
      this.batches_sent = 0;
      this.result_rows = 0;
      this.result_success = 0;
      this.result_fails = 0;
      this.result_add = 0;
      this.result_update = 0;
      this.errors = [];
      this.request_errors = [];

      const shop_id = this.shop.id;
      let sent_rows = 0;
      let invalid_data = false;

      try {
        await this.$refs.spreadsheet.generateVendorsJson(
          async (values, progress) => {
            // Length 1: just the header, with no vendor rows.
            if (!values || values.length < 2) return;
            const offset = sent_rows;
            sent_rows += values.length - 1;
            try {
              const { data } = await axios.post(
                window.API.POST_IMPORT_VENDORS(shop_id),
                { dataset: values },
              );
              if (data.error) {
                this.request_errors.push(
                  data.error_msg || this.$t("global.notification.error_message"),
                );
                NotificationService.showErrorAlert(null, data.error_msg);
              } else {
                this.result_success += data.success_count ?? 0;
                this.result_fails += data.fail_count ?? 0;
                this.result_add += data.added_count ?? 0;
                this.result_update += data.updated_count ?? 0;
                this.errors.push(
                  ...(data.errors || []).map((error) =>
                    this.withRowOffset(error, offset),
                  ),
                );
              }
            } catch (error) {
              this.request_errors.push(
                error.response?.data?.error_msg ||
                  error.response?.data?.message ||
                  this.$t("global.notification.error_message"),
              );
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
        else this.request_errors.push(this.$t("global.notification.error_message"));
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
      this.$emit("success"); // The vendors list reloads behind the dialog.
    },

    //-------------------------------------
    dragleave() {
      this.show_drop = false;
    },
    dragover(event) {
      event.preventDefault();
      if (this.converting_file || this.busy_send || this.step !== 1) return;

      // CSV or Excel file:
      if (
        Object.values(event.dataTransfer.items).some((i) => {
          return i.type.includes("application/vnd") || i.type.includes("csv"); // text/csv
        })
      ) {
        this.show_drop = true;
      }
    },

    async drop(event) {
      // Never let the browser open a dropped file in place of the dashboard.
      event.preventDefault();
      if (this.converting_file || this.busy_send || this.step !== 1) return;
      if (!this.show_drop) return;

      this.show_drop = false;

      const files = event.dataTransfer.files;

      if (files.length) {
        const file = files[0];

        // Upload to convert file format:
        if (
          file.name.toLowerCase().endsWith(".xls") ||
          file.name.toLowerCase().endsWith(".xlsx")
        ) {
          // Online convert excel to csv:
          const shopId = this.shop.id;
          const routeShopId = this.$route.params.shop_id;
          this.$refs.spreadsheet?.resetToDefault();
          this.is_valid = false;
          this.total_items = 0;
          this.converting_file = true;
          this.converting_filename = file.name;
          try {
            await FileFormatConverterOnline.ConvertToCsv(
              this,
              routeShopId,
              file,
              (data) => {
                if (
                  !this.converting_file ||
                  this.converting_filename !== file.name ||
                  this.shop.id !== shopId ||
                  this.$route.params.shop_id !== routeShopId
                ) return;
                this.loadCsvImport(data, true, file.name);
              },
            );
          } catch (error) {
            // Upload failures are handled by UploadHelper; report unexpected failures too.
            NotificationService.showLaravelError(error);
          } finally {
            this.converting_file = false;
            this.converting_filename = "";
          }

          return;
        }
        if (!file.name.toLowerCase().endsWith(".csv")) {
          NotificationService.showErrorAlert(null, "Acceptable file format is CSV!");
          return;
        }
        if (file.size > 20 * 1024 * 1024) {
          NotificationService.showErrorAlert(null, "Maximum file size limited to 20MB!");
          return;
        }

        this.loadCsvImport(file, false, file.name);
      }
    },

    loadCsvImport(file, converted_file = false, name = null) {
      // 🔹Save the temporary data (the spreadsheet watches it):
      TemporaryDataHelper.Set(this, {
        file: file,
        converted_file: converted_file,
        name: name,
      });

      this.$router.replace({
        hash: "#intent-" + Math.round(Math.random() * 9999),
      });
    },
  },
};
</script>

<style lang="scss" scoped>
// Fullscreen importer: frame and header match the Marketplace pages behind it.
.b-vendors-importer {
  position: relative;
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
    flex-wrap: nowrap;
    gap: 16px;
    margin-block-end: 25px;
    .sd-modern-title {
      flex: 1;
      gap: 13px;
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
  .b-vendors-importer__title {
    font-size: 23px;
    font-weight: 600;
    line-height: 31px;
    letter-spacing: -0.4px;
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
    > .b-vendors-importer__line-icon {
      margin-block-start: 2px;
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
  &__columns-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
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
  &__groups {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    > li {
      min-width: 0;
      padding: 12px 14px 14px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 14px;
      &.-wide {
        grid-column: span 2;
      }
      > p {
        margin: 8px 0 0;
        color: var(--sd-modern-muted);
        font-size: 12px;
        line-height: 18px;
      }
    }
  }
  &__group-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    .b-vendors-importer__line-icon {
      color: var(--sd-modern-muted);
    }
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 9px 0 0;
    padding: 0;
    list-style: none;
    > li {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 0 8px;
      background: var(--sd-modern-inset);
      border: 1px solid var(--sd-modern-border);
      border-radius: 6px;
      font-size: 12px;
      line-height: 18px;
      white-space: nowrap;
      &.-required {
        color: rgb(var(--v-theme-surface));
        background: rgb(var(--v-theme-on-surface));
        border-color: transparent;
        font-weight: 500;
      }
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
    flex: 0 0 36px;
    width: 36px;
    height: 36px;
    background: rgba(var(--v-theme-on-surface), 0.04);
    border-radius: 10px;
  }
  &__quota {
    margin-block-start: 18px;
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
      .b-vendors-importer__line-icon {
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
    container: vendor-how / inline-size;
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
    grid-template-columns: 92px minmax(0, 1fr);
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
    > b {
      font-weight: 500;
    }
    > i {
      color: rgb(var(--v-theme-error));
    }
    > bdi {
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
  &__art-match {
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
        &.-failed {
          background: rgba(var(--v-theme-error), 0.1);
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

  // One brief sequence (≤ 3.1s): rows appear, the name is matched, three outcomes follow.
  .-in {
    animation: b-vendors-art-in 0.5s ease-out both;
    animation-delay: var(--d, 0s);
  }
  .-draw {
    stroke-dasharray: 1;
    animation: b-vendors-art-draw 0.9s ease-in-out both;
    animation-delay: var(--d, 0s);
  }
  @media (prefers-reduced-motion: reduce) {
    .-in,
    .-draw {
      animation: none;
    }
  }

  @container vendor-how (max-width: 647px) {
    .b-vendors-importer__art {
      display: grid;
      justify-items: center;
      gap: 24px;
      width: 100%;
      height: auto;
    }
    .b-vendors-importer__art-links {
      display: none;
    }
    .b-vendors-importer__art-sheet,
    .b-vendors-importer__art-match,
    .b-vendors-importer__art-results > li {
      position: relative;
      inset: auto;
    }
    .b-vendors-importer__art-sheet,
    .b-vendors-importer__art-results {
      width: min(100%, 300px);
    }
    .b-vendors-importer__art-results {
      display: grid;
      gap: 8px;
      > li {
        width: 100%;
      }
    }
    // Straight connectors between the stacked steps.
    .b-vendors-importer__art-match::before,
    .b-vendors-importer__art-match::after {
      content: "";
      position: absolute;
      inset-inline-start: calc(50% - 0.8px);
      width: 1.6px;
      height: 18px;
      background: rgba(var(--sd-modern-illustration-accent-rgb), 0.55);
      border-radius: 1px;
    }
    .b-vendors-importer__art-match::before {
      bottom: calc(100% + 3px);
    }
    .b-vendors-importer__art-match::after {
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
    span:not(.b-vendors-importer__drop-art) {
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
    &__groups {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 599px) {
    padding: 22px 13px 28px;
    &__header {
      gap: 10px;
      margin-block-end: 20px;
      .sd-modern-title {
        gap: 10px;
      }
      .sd-modern-icon--plain {
        margin-block-start: 4px;
      }
      .sd-modern-subtitle {
        font-size: 12px;
        line-height: 20px;
      }
    }
    .b-vendors-importer__title {
      font-size: 22px;
      line-height: 30px;
    }
    &__close.sd-modern-button {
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
    &__groups {
      grid-template-columns: minmax(0, 1fr);
      > li.-wide {
        grid-column: auto;
      }
    }
    &__summary,
    &__results {
      grid-template-columns: minmax(0, 1fr);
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
    &__footer-note {
      flex-basis: auto;
    }
    &__how-panel {
      padding: 18px 16px;
    }
  }
}

@keyframes b-vendors-art-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes b-vendors-art-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
</style>
