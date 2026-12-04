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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <v-card
    :color="transparent ? 'transparent' : undefined"
    class="b-valuation-add text-start"
    :class="{ 'b-valuation-add--modern': modern }"
    flat
  >
    <v-card-title :class="{ 'b-valuation-add__header': modern }">
      <template v-if="modern">
        <div class="b-valuation-add__header-top">
          <div class="b-valuation-add__heading">
            <span class="b-valuation-add__heading-icon" aria-hidden="true">
              <SlidersHorizontal :size="20" />
            </span>
            <div class="b-valuation-add__heading-copy">
              <div class="b-valuation-add__title-row">
                <h1 class="sd-modern-page-title">
                  {{
                    $t(
                      cloneMode && !saved_valuation
                        ? "valuation_add.modern.editor_clone"
                        : valuation || saved_valuation
                          ? "valuation_add.modern.editor_edit"
                          : "valuation_add.modern.editor_new",
                    )
                  }}
                </h1>
                <products-dense-images-circles
                  v-if="!cloneMode && valuation?.product_ids?.length"
                  :ids="valuation.product_ids"
                  :max-count="3"
                  :size="24"
                  class="b-valuation-add__header-products"
                  aria-hidden="true"
                  inline
                  border
                />
              </div>
              <p class="sd-modern-subtitle">
                {{ title || $t("valuation_add.modern.editor_subtitle") }}
              </p>
            </div>
          </div>
          <v-btn
            class="sd-modern-icon-button"
            icon
            variant="text"
            :aria-label="$t('global.actions.close')"
            @click="close"
          >
            <X :size="18" aria-hidden="true" />
            <v-tooltip
              activator="parent"
              location="top"
              :open-on-focus="true"
              content-class="sd-modern-tooltip text-start"
              :persistent="false"
              :text="$t('global.actions.close')"
            />
          </v-btn>
        </div>
        <nav
          class="b-valuation-add__nav"
          :aria-label="$t('valuation_add.modern.section_navigation')"
        >
          <button
            v-for="section in editorSections"
            :key="section.value"
            type="button"
            :aria-current="activeSection === section.value ? 'location' : undefined"
            :aria-controls="'valuation-' + $.uid + '-' + section.value"
            @click="activeSection = section.value"
          >
            <component :is="section.icon" :size="16" aria-hidden="true" />
            <span>{{ section.title }}</span>
          </button>
        </nav>
      </template>
      <template v-else>
        <v-icon class="me-2">calculate</v-icon>
        {{
          valuation
            ? $t("valuation_add.title_edit")
            : $t("valuation_add.title_add")
        }}
      </template>
    </v-card-title>
    <v-card-text ref="body" :class="{ 'b-valuation-add__body sd-modern-canvas': modern }">
      <v-form ref="form" lazy-validation :class="{ 'b-valuation-add__grid': modern }">
        <div :class="{ 'b-valuation-add__main': modern }">
          <!-- ████████████████████████ Config ████████████████████████ -->

          <div
            v-show="!modern || activeSection === 'settings'"
            :id="modern ? 'valuation-' + $.uid + '-settings' : undefined"
            :class="
              modern
                ? 'sd-modern-widget b-valuation-add__panel b-valuation-add__settings'
                : 'widget-box mb-5'
            "
          >
            <u-widget-header
              :class="{ 'sd-modern-form-header': modern }"
              :title="
                $t(
                  modern
                    ? 'valuation_add.modern.details_title'
                    : 'global.commons.config',
                )
              "
              :icon="modern ? undefined : 'tune'"
            ></u-widget-header>
            <v-list-subheader :class="{ 'b-valuation-add__subtitle': modern }">
              {{
                $t(
                  modern
                    ? "valuation_add.modern.details_subtitle"
                    : "valuation_add.config.subtitle",
                )
              }}
            </v-list-subheader>

            <div class="b-valuation-add__identity-editor">
              <div class="b-valuation-add__title-field">
                <label v-if="modern" :for="`valuation-title-${$.uid}`">
                  {{ $t("global.commons.title") }} <span aria-hidden="true">*</span>
                </label>
                <v-text-field
                  :id="modern ? `valuation-title-${$.uid}` : undefined"
                  v-model="title"
                  :label="modern ? undefined : $t('global.commons.title') + '*'"
                  :aria-required="modern ? true : undefined"
                  :rules="[GlobalRules.counter(120), GlobalRules.required()]"
                  :messages="$t('valuation_add.inputs.title.message')"
                  :placeholder="$t('valuation_add.inputs.title.placeholder')"
                  :variant="modern ? 'outlined' : 'underlined'"
                  :density="modern ? 'compact' : undefined"
                  :rounded="modern ? 'lg' : undefined"
                />
              </div>
              <u-smart-suggestion
                v-if="!title || !valuation?.id"
                class="b-valuation-add__title-suggestions"
                :samples="$tm('suggestions.valuation.title')"
                @select="(v) => (title = v)"
              />
              <div class="b-valuation-add__image-actions">
                <input
                  ref="icon_input"
                  class="d-none"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  :disabled="busy_save"
                  @change="
                    selectIcon($event.target.files?.[0]);
                    $event.target.value = '';
                  "
                />
                <button
                  ref="icon_tile"
                  type="button"
                  class="b-valuation-add__image-tile"
                  :class="{ 'b-valuation-add__image-tile--filled': form_image }"
                  :disabled="busy_save"
                  :aria-label="
                    $t(
                      form_image
                        ? 'valuation_add.modern.icon_change'
                        : 'valuation_add.modern.icon_choose',
                    )
                  "
                  :aria-describedby="`valuation-image-help-${$.uid}`"
                  :aria-invalid="!!icon_error"
                  @click="$refs.icon_input.click()"
                >
                  <v-img v-if="form_image" :src="form_image" alt="" cover />
                  <template v-else>
                    <ImagePlus v-if="modern" :size="23" aria-hidden="true" />
                    <v-icon v-else size="26" aria-hidden="true"
                      >add_photo_alternate</v-icon
                    >
                    <span v-if="!modern">
                      {{ $t("valuation_add.modern.icon_choose") }}
                    </span>
                  </template>
                  <span v-if="modern && form_image" class="b-valuation-add__image-edit" aria-hidden="true">
                    <Pencil :size="14" />
                  </span>
                  <v-icon
                    v-else-if="form_image"
                    class="b-valuation-add__image-edit"
                    size="16"
                    aria-hidden="true"
                    >edit</v-icon
                  >
                  <v-tooltip
                    activator="parent"
                    location="top"
                    :open-on-focus="true"
                    content-class="sd-modern-tooltip text-start"
                    :persistent="false"
                    >{{
                      $t(
                        form_image
                          ? "valuation_add.modern.icon_change"
                          : "valuation_add.modern.icon_choose",
                      )
                    }}</v-tooltip
                  >
                </button>
                <button
                  v-if="icon_file"
                  type="button"
                  class="b-valuation-add__image-discard"
                  :disabled="busy_save"
                  @click="selectIcon(null)"
                >
                  {{ $t("valuation_add.modern.icon_discard") }}
                  <v-tooltip
                    activator="parent"
                    location="top"
                    :open-on-focus="true"
                    content-class="sd-modern-tooltip text-start"
                    :persistent="false"
                    >{{ $t("valuation_add.modern.icon_discard") }}</v-tooltip
                  >
                </button>
              </div>
              <div class="b-valuation-add__image-help">
                <p v-if="modern" class="b-valuation-add__image-label">
                  {{ $t("valuation_add.modern.icon_label") }}
                </p>
                <p :id="`valuation-image-help-${$.uid}`">
                  {{ $t("valuation_add.modern.icon_hint") }}
                </p>
                <p v-if="icon_error" role="alert" class="mt-1 text-high-emphasis">
                  {{ icon_error }}
                </p>
              </div>
            </div>
            <p
              v-if="icon_upload_error"
              role="alert"
              class="b-valuation-add__identity-error"
            >
              <Info v-if="modern" :size="17" class="me-1" aria-hidden="true" />
              <v-icon v-else size="18" class="me-1" aria-hidden="true"
                >info_outline</v-icon
              >
              {{ icon_upload_error }}
            </p>
          </div>
          <!-- ████████████████████████ Structure ████████████████████████ -->

          <div
            v-show="!modern || activeSection === 'form'"
            :id="modern ? 'valuation-' + $.uid + '-form' : undefined"
            :class="{ 'widget-box mb-5': !modern }"
          >
            <u-widget-header
              v-if="!modern"
              :add-caption="
                collapse
                  ? $t('valuation_add.structure.expand_action')
                  : $t('valuation_add.structure.collapse_action')
              "
              :add-icon="collapse ? 'unfold_more' : 'unfold_less'"
              add-text
              icon="table_view"
              :title="$t('valuation_add.structure.title')"
              @click:add="collapse = !collapse"
            />
            <v-list-subheader v-if="!modern">
              {{ $t("valuation_add.structure.subtitle") }}
            </v-list-subheader>

            <p
              v-if="option_image_upload_error"
              role="alert"
              class="b-valuation-add__icon-error"
            >
              <Info v-if="modern" :size="17" class="me-1" aria-hidden="true" />
              <v-icon v-else size="18" class="me-1" aria-hidden="true">info_outline</v-icon>
              {{ option_image_upload_error }}
            </p>
            <b-valuation-form-structure
              :key="sample_revision"
              ref="structure"
              v-model="structure"
              :collapse="collapse"
              :sample-product="product"
              :modern="modern"
              :busy="busy_save"
              :option-image-drafts="option_image_drafts"
              @change-option-image="changeOptionImage"
            >
              <template #load-sample>
                <v-btn
                  :class="modern ? 'sd-modern-button sd-modern-button--inline' : 'me-1'"
                  variant="text"
                  :disabled="busy_save"
                  @click="samples_dialog = true"
                >
                  <FlaskConical v-if="modern" :size="16" class="me-2" aria-hidden="true" />
                  <v-icon v-else start aria-hidden="true">science</v-icon>
                  {{ $t("valuation_add.load_sample") }}
                </v-btn>
              </template>
              <template #add-field>
                <v-menu :min-width="160">
                  <template #activator="{ props }">
                    <v-btn
                      ref="add_field"
                      v-bind="props"
                      :class="{ 'sd-modern-icon-button': modern }"
                      :disabled="busy_save"
                      :icon="modern"
                      :aria-label="modern ? $t('valuation_add.modern.add_field') : undefined"
                      :variant="modern ? 'text' : 'elevated'"
                    >
                      <Plus v-if="modern" :size="18" aria-hidden="true" />
                      <v-icon v-else start size="20" aria-hidden="true">add</v-icon>
                      <template v-if="!modern">{{ $t("global.form_builder.add_item_action") }}</template>
                      <v-tooltip
                        v-if="modern"
                        activator="parent"
                        location="top"
                        :open-on-focus="true"
                        content-class="sd-modern-tooltip text-start"
                        :persistent="false"
                        :text="$t('valuation_add.modern.add_field')"
                      />
                    </v-btn>
                  </template>
                  <v-list class="text-start" rounded="lg">
                    <v-list-item
                      v-for="(item_type, index) in types"
                      :key="index"
                      :prepend-icon="modern ? undefined : item_type.icon"
                      @click="addField(item_type.value)"
                    >
                      <template v-if="modern" #prepend>
                        <component :is="fieldPickerIcon(item_type.value)" :size="17" class="me-3" aria-hidden="true" />
                      </template>
                      <v-list-item-title>
                        <b>{{ item_type.title }}</b>
                        <span
                          v-if="modern && item_type.valuation"
                          class="ms-2 b-valuation-add__type-price-icon"
                          aria-hidden="true"
                          title="Has pricing formula"
                        >
                          <Calculator :size="15" />
                        </span>
                        <v-icon
                          v-else-if="item_type.valuation"
                          class="ms-2"
                          color="primary"
                          size="small"
                          title="Has pricing formula"
                        >price_change</v-icon>
                      </v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>
              </template>
            </b-valuation-form-structure>

            <!-- Preview -->
            <div
              v-if="
                !modern && $vuetify.display.lgAndUp && structure?.length > 0
              "
              style="
                max-width: 30vw;
                left: 50%;
                position: fixed;
                transform: translate(320px, 0);
                top: 0;
                bottom: 0;
                width: 30%;
              "
            >
              <div class="pa-3 text-muted text-center mt-5">
                <v-icon class="me-1">science</v-icon>
                {{ $t("valuation_add.valuation_preview") }}
              </div>

              <s-product-section-valuation
                v-model:preferences="preview_valuation"
                class="my-5"
                preview-mode
              ></s-product-section-valuation>
            </div>
          </div>
        </div>

        <!-- ████████████████████████ Conditions ████████████████████████ -->
        <div
          v-show="!modern || activeSection === 'availability'"
          :id="modern ? 'valuation-' + $.uid + '-availability' : undefined"
          :class="
            modern
              ? 'sd-modern-widget b-valuation-add__panel b-valuation-add__conditions'
              : 'widget-box mb-5'
          "
        >
          <u-widget-header
            :class="{ 'sd-modern-form-header': modern }"
            :icon="modern ? undefined : 'rule_folder'"
            :title="
              $t(
                modern
                  ? 'valuation_add.modern.conditions_title'
                  : 'valuation_add.conditions.title',
              )
            "
          >
            <template v-if="modern" #append-title>
              <span
                class="sd-modern-status sd-modern-status--plain b-valuation-add__conditions-count"
              >
                {{
                  $t(
                    "valuation_add.modern.blocked_combinations",
                    conditions?.unavailable?.length ?? 0,
                  )
                }}
              </span>
            </template>
          </u-widget-header>
          <v-list-subheader :class="{ 'b-valuation-add__subtitle': modern }"
            >{{
              $t(
                modern
                  ? "valuation_add.modern.conditions_hint"
                  : "valuation_add.conditions.subtitle",
              )
            }}
          </v-list-subheader>

          <b-valuation-form-condition
            :key="sample_revision"
            v-model="conditions"
            :shop="shop"
            :structure="structure"
            :modern="modern"
          ></b-valuation-form-condition>
        </div>
        <section
          v-if="modern"
          v-show="activeSection === 'preview'"
          :id="'valuation-' + $.uid + '-preview'"
          class="sd-modern-widget b-valuation-add__panel b-valuation-add__preview"
          :aria-labelledby="'valuation-preview-title-' + $.uid"
        >
          <header class="b-valuation-add__preview-header">
            <h2
              :id="'valuation-preview-title-' + $.uid"
              class="sd-modern-title-text"
            >
              {{ $t("valuation_add.modern.preview_title") }}
            </h2>
            <p class="sd-modern-subtitle">
              {{ $t("valuation_add.modern.preview_subtitle") }}
            </p>
          </header>
          <div class="b-valuation-add__preview-quote">
            <div class="b-valuation-add__preview-total">
              <span>{{ $t("valuation_add.modern.preview_total") }}</span>
              <output aria-live="polite">
                <u-price :amount="preview_total" :currency="product.currency" />
              </output>
            </div>
            <div class="b-valuation-add__preview-base">
              <span>{{ $t("valuation_add.modern.preview_base") }}</span>
              <u-price :amount="product.price" :currency="product.currency" />
            </div>
          </div>
          <s-product-section-valuation
            v-if="structure.length"
            v-model:preferences="preview_valuation"
            class="b-valuation-add__customer-form"
            compact-preview
            preview-mode
          />
          <p v-else class="sd-modern-empty-state">
            {{ $t("valuation_add.modern.preview_empty") }}
          </p>
          <p class="sd-modern-subtitle b-valuation-add__preview-note">
            {{ $t("valuation_add.modern.preview_hint") }}
          </p>
        </section>
      </v-form>
    </v-card-text>
    <v-card-actions :class="{ 'b-valuation-add__footer': modern }">
      <div :class="modern ? 'b-valuation-add__actions' : 'widget-buttons'">
        <v-btn
          :class="{ 'sd-modern-button': modern }"
          size="x-large"
          variant="text"
          @click="close"
        >
          <v-icon v-if="!modern" start>close</v-icon>
          {{ $t("global.actions.close") }}
          <v-tooltip
            v-if="modern"
            activator="parent"
            location="top"
            :open-on-focus="true"
            content-class="sd-modern-tooltip text-start"
            :persistent="false"
            >{{ $t("global.actions.close") }}</v-tooltip
          >
        </v-btn>

        <v-btn
          v-if="valuation && cloneMode && !saved_valuation"
          :class="{ 'sd-modern-button': modern }"
          :loading="busy_save"
          color="primary"
          size="x-large"
          variant="elevated"
          @click="saveValuation(true)"
        >
          <Plus v-if="modern" :size="17" class="me-2" aria-hidden="true" />
          <v-icon v-else start>add</v-icon>
          {{ $t("global.actions.create_clone") }}
          <v-tooltip
            v-if="modern"
            activator="parent"
            location="top"
            :open-on-focus="true"
            content-class="sd-modern-tooltip text-start"
            :persistent="false"
            >{{ $t("global.actions.create_clone") }}</v-tooltip
          >
        </v-btn>

        <v-btn
          v-else-if="valuation || saved_valuation"
          :class="{ 'sd-modern-button': modern }"
          :loading="busy_save"
          color="primary"
          size="x-large"
          variant="elevated"
          @click="saveValuation()"
        >
          <Save v-if="modern" :size="17" class="me-2" aria-hidden="true" />
          <v-icon v-else start>save</v-icon>
          {{ $t("global.actions.save") }}
          <v-tooltip
            v-if="modern"
            activator="parent"
            location="top"
            :open-on-focus="true"
            content-class="sd-modern-tooltip text-start"
            :persistent="false"
            >{{ $t("global.actions.save") }}</v-tooltip
          >
        </v-btn>
        <v-btn
          v-else
          :class="{ 'sd-modern-button': modern }"
          :loading="busy_save"
          color="primary"
          size="x-large"
          variant="elevated"
          @click="saveValuation(true)"
        >
          <Plus v-if="modern" :size="17" class="me-2" aria-hidden="true" />
          <v-icon v-else start>add</v-icon>
          {{ $t("global.actions.add") }}
          <v-tooltip
            v-if="modern"
            activator="parent"
            location="top"
            :open-on-focus="true"
            content-class="sd-modern-tooltip text-start"
            :persistent="false"
            >{{ $t("global.actions.add") }}</v-tooltip
          >
        </v-btn>
      </div>
    </v-card-actions>

    <!-- ███████████████████████ Sample dialog ███████████████████████ -->
    <v-bottom-sheet
      v-model="samples_dialog"
      content-class="rounded-t-xl"
      max-width="98vw"
      width="960px"
      scrollable
    >
      <v-card
        class="rounded-t-xl text-start b-valuation-add__sample-picker"
        :class="{ 'b-valuation-add__samples': modern }"
        rounded="0"
      >
        <v-card-title class="b-valuation-add__sample-header">
          <h2>{{ $t("valuation_add.samples.title") }}</h2>
          <p>{{ $t("valuation_add.samples.subtitle") }}</p>
        </v-card-title>

        <v-card-text class="b-valuation-add__sample-body">
          <section class="b-valuation-add__sample-guide">
            <h3>{{ $t("valuation_add.samples.reuse_title") }}</h3>
            <p>{{ $t("valuation_add.samples.reuse_description") }}</p>
          </section>
          <div class="b-valuation-add__sample-grid">
            <button
              v-for="item in samples"
              :key="item.id"
              type="button"
              class="b-valuation-add__sample"
              :disabled="busy_save"
              @click="loadSample(item)"
            >
              <img
                :src="item.image"
                alt=""
                width="64"
                height="64"
                loading="lazy"
              />
              <span class="b-valuation-add__sample-copy">
                <strong>{{ item.title }}</strong>
                <span>{{ item.description }}</span>
                <small>
                  {{
                    $t("valuation_add.samples.fields_count", {
                      count: $n(item.structure.length),
                    })
                  }}
                  <span
                    v-if="item.conditions.unavailable.length"
                    class="b-valuation-add__sample-conditions"
                  >
                    {{
                      $t("valuation_add.samples.unavailable_count", {
                        count: $n(item.conditions.unavailable.length),
                      })
                    }}
                  </span>
                </small>
              </span>
              <v-tooltip
                activator="parent"
                location="top"
                max-width="320"
                content-class="sd-modern-tooltip"
                >{{ $t("valuation_add.samples.load_help") }}</v-tooltip
              >
            </button>
          </div>
          <section
            class="b-valuation-add__sample-guide b-valuation-add__sample-inventory"
          >
            <h3>
              <Info v-if="modern" :size="17" class="me-2" aria-hidden="true" />
              <v-icon v-else size="18" class="me-2">info_outline</v-icon>
              {{ $t("valuation_add.samples.inventory_title") }}
            </h3>
            <p>{{ $t("valuation_add.samples.inventory_description") }}</p>
            <p>{{ $t("valuation_add.samples.pricing_note") }}</p>
          </section>
        </v-card-text>

        <v-card-actions class="b-valuation-add__sample-footer">
          <v-btn size="large" variant="text" @click="samples_dialog = false">
            <X v-if="modern" :size="17" class="me-2" aria-hidden="true" />
            <v-icon v-else start>close</v-icon>
            {{ $t("global.actions.close") }}
            <v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip"
              >{{ $t("global.actions.close") }}</v-tooltip
            >
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>
  </v-card>
</template>

<script lang="ts">
import USmartSuggestion from "../../../ui/smart/suggestion/USmartSuggestion.vue";
import BValuationFormStructure from "../../valuation/form/structure/BValuationFormStructure.vue";
import { ValuationStructureItemType } from "../ValuationStructureItemType.ts";
import BValuationFormCondition from "../../valuation/form/condition/BValuationFormCondition.vue";
import SProductSectionValuation from "../../../storefront/product/section/valuation/SProductSectionValuation.vue";
import ProductsDenseImagesCircles from "../../../storefront/product/products-dense-images-circles/ProductsDenseImagesCircles.vue";
import { computed } from "vue";
import {
  Calculator,
  Eye,
  FlaskConical,
  GitMerge,
  Hash,
  ImagePlus,
  Info,
  List,
  ListTree,
  Pencil,
  Plus,
  Save,
  Settings2,
  SlidersHorizontal,
  TextCursorInput,
  ToggleLeft,
  X,
} from "@lucide/vue";
import { PriceHelper } from "@selldone/core-js/helper/price/PriceHelper.ts";
import { createValuationSamples } from "./ValuationSamples";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const fieldPickerIcons = { number: Hash, select: List, switch: ToggleLeft };

export default {
  name: "BValuationAdd",
  mixins: [],
  components: {
    SProductSectionValuation,
    ProductsDenseImagesCircles,
    BValuationFormCondition,
    BValuationFormStructure,
    USmartSuggestion,
    Calculator,
    FlaskConical,
    ImagePlus,
    Info,
    Pencil,
    Plus,
    Save,
    SlidersHorizontal,
    X,
  },

  provide() {
    return {
      /**
       * Simulate product
       */
      $product: computed(() => {
        return {
          ...this.preview_product,
          valuation: { structure: this.structure, conditions: this.conditions },
        };
      }),
    };
  },

  emits: ["close", "edit", "add", "update:valuation"],
  props: {
    shop: {
      required: true,
      type: Object,
    },

    product: {
      // Sample product
      required: true,
      type: Object,
    },

    valuation: {
      required: false,
      type: Object,
    },
    cloneMode: {
      // Is clone mode? Create a clone from discountCode
      default: false,
      type: Boolean,
    },

    hasFile: {
      default: false,
      type: Boolean,
    },
    icon: {},
    hint: {},

    transparent: {
      default: false,
      type: Boolean,
    },
    modern: {
      default: false,
      type: Boolean,
    },
  },

  data: () => ({
    activeSection: "settings",
    title: null,
    structure: [],
    conditions: null,

    busy_save: false,
    saved_valuation: null,
    save_reported: false,
    icon_file: null,
    icon_preview: "",
    icon_error: "",
    icon_upload_error: "",
    option_image_drafts: new Map(),
    option_image_upload_error: "",

    drag: false,

    collapse: false,

    samples_dialog: false,
    sample_revision: 0,

    types: ValuationStructureItemType,

    preview_valuation: { valuation: {} },
  }),

  computed: {
    editorSections() {
      return [
        {
          value: "settings",
          title: this.$t("valuation_add.modern.section_settings"),
          icon: Settings2,
        },
        {
          value: "form",
          title: this.$t("valuation_add.modern.section_form"),
          icon: ListTree,
        },
        {
          value: "availability",
          title: this.$t("valuation_add.modern.section_availability"),
          icon: GitMerge,
        },
        {
          value: "preview",
          title: this.$t("valuation_add.modern.preview_title"),
          icon: Eye,
        },
      ];
    },
    samples() {
      return createValuationSamples(this.$t.bind(this));
    },
    form_image() {
      return (
        this.icon_preview ||
        this.saved_valuation?.icon_url ||
        (!this.cloneMode && this.valuation?.icon_url) ||
        null
      );
    },
    preview_total() {
      return PriceHelper.ApplyValuation(
        {
          ...this.valuation,
          structure: this.structure,
          conditions: this.conditions,
        },
        this.preview_valuation,
        this.product.price,
      );
    },
    preview_product() {
      return Object.assign(
        {
          valuation: { structure: this.structure, conditions: this.conditions },
        },
        this.product,
      );
    },
  },

  watch: {
    activeSection() {
      const body = this.$refs.body?.$el;
      if (body) body.scrollTop = 0;
    },
    valuation() {
      this.init();
    },
    "shop.id"() {
      this.init();
    },
  },
  created() {
    this.init();
  },
  beforeUnmount() {
    this.releaseIcon();
    this.releaseOptionImages();
  },
  methods: {
    fieldPickerIcon(type) {
      return fieldPickerIcons[type] ?? TextCursorInput;
    },
    loadSample(item) {
      if (this.busy_save) return;
      this.releaseOptionImages();
      if (!this.title) this.title = item.title;
      // Keep the catalog independent from subsequent edits to this draft.
      this.structure = JSON.parse(JSON.stringify(item.structure));
      this.conditions = JSON.parse(JSON.stringify(item.conditions));
      this.preview_valuation = { valuation: {} };
      // Recreate editors that keep local references to the previous fields.
      this.sample_revision++;
      this.collapse = true;
      this.samples_dialog = false;
    },
    init() {
      this.releaseIcon();
      this.releaseOptionImages();
      this.activeSection = this.modern ? "settings" : "form";
      this.saved_valuation = null;
      this.save_reported = false;
      this.icon_error = "";
      this.icon_upload_error = "";
      if (this.valuation) {
        this.title = this.valuation.title;
        this.structure = JSON.parse(JSON.stringify(this.valuation.structure ?? []));
        this.conditions = Object.assign({}, this.valuation.conditions);
      } else {
        this.structure = [];
        this.conditions = {};
      }

      if (this.cloneMode) {
        this.title += " - 🍒clone";
        this.structure.forEach((row) => delete row.option_images);
      }

      // Default collapse if valuation is not null (in edit mode)
      this.collapse = !!this.valuation;
    },

    addField(type) {
      if (this.busy_save) return;
      this.structure.push({
        name: "",
        title: "",
        type: type,
        pricing: false,
        sum: true,
        lookup: {} /*Pricing lookup table*/,
      });
      if (this.modern) {
        const index = this.structure.length - 1;
        this.$nextTick(() => this.$refs.structure?.selectField(index, true));
      }
    },

    releaseIcon() {
      if (this.icon_preview) URL.revokeObjectURL(this.icon_preview);
      this.icon_preview = "";
      this.icon_file = null;
    },
    selectIcon(value) {
      if (this.busy_save) return;
      const file = Array.isArray(value) ? value[0] : value;
      this.icon_error = "";
      this.icon_upload_error = "";
      if (file && !this.validImageFile(file)) {
        this.icon_error = this.$t("valuation_add.modern.icon_invalid");
        return;
      }
      this.releaseIcon();
      if (!file) return;
      this.icon_file = file;
      this.icon_preview = URL.createObjectURL(file);
    },
    validImageFile(file) {
      return (
        ["image/png", "image/jpeg", "image/webp"].includes(file.type) &&
        file.size > 0 && file.size <= 2 * 1024 * 1024
      );
    },
    releaseOptionImages() {
      for (const drafts of this.option_image_drafts.values()) {
        for (const { preview } of drafts.values()) {
          if (preview) URL.revokeObjectURL(preview);
        }
      }
      this.option_image_drafts = new Map();
      this.option_image_upload_error = "";
    },
    changeOptionImage(row, option, file) {
      if (this.busy_save) return;
      if (file && !this.validImageFile(file)) {
        NotificationService.showErrorAlert(null, this.$t("valuation_add.modern.icon_invalid"));
        return;
      }
      this.option_image_upload_error = "";
      const drafts = this.option_image_drafts.get(row);
      const previous = drafts?.get(option);
      if (previous?.preview) URL.revokeObjectURL(previous.preview);
      if (file === undefined) {
        drafts?.delete(option);
        return;
      }
      if (!drafts) this.option_image_drafts.set(row, new Map());
      this.option_image_drafts.get(row).set(option, {
        file,
        preview: file ? URL.createObjectURL(file) : null,
      });
    },
    applySavedOptionImages(valuation) {
      if (!Array.isArray(valuation.structure)) return;
      for (const row of this.structure) {
        const saved = valuation.structure.find((item) => item.name === row.name && item.type === row.type);
        if (saved?.option_images) row.option_images = saved.option_images;
        else delete row.option_images;
      }
    },
    async saveOptionImages(shopId, draftsByRow) {
      try {
        for (const [row, drafts] of draftsByRow) {
          if (!this.structure.includes(row)) continue;
          const options = row.type === "switch"
            ? ["true", "false"]
            : row.type === "select" && Array.isArray(row.selects)
              ? row.selects.map(String)
              : [];
          for (const [option, { file, preview }] of drafts) {
            if (!options.includes(option)) continue;
            const body = new FormData();
            body.append("name", row.name);
            body.append("option", option);
            if (file) body.append("photo", file);
            else body.append("remove", "1");
            const { data } = await axios.post(
              window.API.POST_SHOP_VALUATION_OPTION_IMAGE(shopId, this.saved_valuation.id),
              body,
            );
            if (this.option_image_drafts !== draftsByRow || this.shop.id !== shopId) return false;
            if (data.error || !data.valuation?.id) {
              if (data.error_msg) NotificationService.showErrorAlert(null, data.error_msg);
              return false;
            }
            this.saved_valuation = data.valuation;
            this.applySavedOptionImages(data.valuation);
            if (preview) URL.revokeObjectURL(preview);
            drafts.delete(option);
          }
        }
        return true;
      } catch (error) {
        if (this.option_image_drafts === draftsByRow && this.shop.id === shopId) {
          NotificationService.showLaravelError(error);
        }
        return false;
      }
    },
    async saveValuation(create = false) {
      if (this.busy_save) return;
      if (this.icon_error) {
        if (this.modern) {
          this.activeSection = "settings";
          await this.$nextTick();
          this.$refs.icon_tile?.focus();
        }
        return;
      }
      this.busy_save = true;
      const shopId = this.shop.id;
      const drafts = this.option_image_drafts;
      try {
        const { valid, errors } = await this.$refs.form.validate();
        if (this.option_image_drafts !== drafts || this.shop.id !== shopId) return;
        if (!valid) {
          if (this.modern) {
            const invalidId = errors?.[0]?.id;
            const input = invalidId ? document.getElementById(invalidId) : null;
            this.activeSection = input?.closest(".b-valuation-add__settings")
              ? "settings"
              : "form";
            if (input && this.activeSection === "form") {
              this.$refs.structure?.revealFieldForInput(input);
            }
            this.busy_save = false;
            await this.$nextTick();
            const disclosure = input?.closest("details");
            if (disclosure) disclosure.open = true;
            input?.focus();
          }
          return;
        }
        if (this.modern && !this.structure.length) {
          this.activeSection = "form";
          this.busy_save = false;
          await this.$nextTick();
          this.$refs.add_field?.$el?.focus();
          return;
        }
        this.icon_upload_error = "";
        this.option_image_upload_error = "";
        const target = this.saved_valuation || (!create && this.valuation);
        const created = !this.valuation || this.cloneMode;
        const payload = {
          title: this.title,
          structure: this.structure.map((field) => {
            const row = { ...field };
            delete row.option_images;
            return row;
          }),
          conditions: this.conditions,
        };
        const { data } = target
          ? await axios.put(
              window.API.PUT_EDIT_SHOP_VALUATION(shopId, target.id),
              payload,
            )
          : await axios.post(
              window.API.POST_ADD_SHOP_VALUATION(shopId),
              payload,
            );
        if (this.option_image_drafts !== drafts || this.shop.id !== shopId) return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        // Retain the created ID so an image-upload retry never creates another form.
        this.saved_valuation = data.valuation;
        this.save_reported = false;
        this.applySavedOptionImages(data.valuation);
        if (this.icon_file) {
          try {
            const body = new FormData();
            body.append("photo", this.icon_file);
            const response = await axios.post(
              window.API.POST_SHOP_VALUATION_ICON(
                shopId,
                this.saved_valuation.id,
              ),
              body,
            );
            if (this.option_image_drafts !== drafts || this.shop.id !== shopId) return;
            if (response.data.error) {
              NotificationService.showErrorAlert(null, response.data.error_msg);
              this.icon_upload_error = this.$t(
                "valuation_add.modern.icon_upload_retry",
              );
              if (this.modern) this.activeSection = "settings";
              return;
            }
            this.saved_valuation = response.data.valuation;
            this.releaseIcon();
          } catch (error) {
            if (this.option_image_drafts !== drafts || this.shop.id !== shopId) return;
            this.icon_upload_error = this.$t(
              "valuation_add.modern.icon_upload_retry",
            );
            if (this.modern) this.activeSection = "settings";
            NotificationService.showLaravelError(error);
            return;
          }
        }
        const imagesSaved = await this.saveOptionImages(shopId, drafts);
        if (this.option_image_drafts !== drafts || this.shop.id !== shopId) return;
        if (!imagesSaved) {
          this.option_image_upload_error = this.$t("valuation_add.option_images.save_retry");
          if (this.modern) this.activeSection = "form";
          return;
        }
        const saved = this.saved_valuation;
        this.releaseOptionImages();
        // Product-editor callers close or reset the editor when these events arrive.
        this.$emit("update:valuation", saved);
        this.$emit(created ? "add" : "edit", saved);
        this.save_reported = true;
        NotificationService.showSuccessAlert(
          null,
          this.$t(
            created
              ? "valuation_add.modern.created"
              : "valuation_add.modern.saved",
          ),
        );
        this.close();
      } catch (error) {
        NotificationService.showLaravelError(error);
      } finally {
        this.busy_save = false;
      }
    },

    close() {
      this.$emit("close", this.save_reported ? null : this.saved_valuation);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-valuation-add__sample-picker {
  max-height: 92dvh;
}
.b-valuation-add__sample-header {
  padding: 24px 28px 16px;
  white-space: normal;
  h2 {
    margin: 0 0 6px;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.4;
  }
  p {
    margin: 0;
    color: rgba(var(--v-theme-on-surface), 0.65);
    font-size: 13px;
    line-height: 1.6;
  }
}
.b-valuation-add__sample-body {
  padding: 0 28px 24px !important;
  overflow-y: auto;
}
.b-valuation-add__sample-guide {
  h3 {
    margin: 0 0 6px;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.6;
  }
  p {
    margin: 0 0 8px;
    color: rgba(var(--v-theme-on-surface), 0.65);
    font-size: 13px;
    line-height: 1.7;
  }
}
.b-valuation-add__sample-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-block: 20px;
}
.b-valuation-add__sample {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  padding: 16px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 14px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  text-align: start;
  cursor: pointer;
  img {
    flex-shrink: 0;
    border-radius: 12px;
    object-fit: contain;
  }
  &:hover {
    border-color: rgb(var(--v-theme-primary));
  }
  &:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
}
.b-valuation-add__sample-copy {
  display: grid;
  gap: 5px;
  min-width: 0;
  strong {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }
  > span {
    font-size: 12px;
    line-height: 1.6;
    color: rgba(var(--v-theme-on-surface), 0.65);
  }
  small {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    font-size: 11px;
    line-height: 1.5;
    color: rgba(var(--v-theme-on-surface), 0.65);
  }
}
.b-valuation-add__sample-conditions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  &::before {
    content: "";
    width: 5px;
    height: 5px;
    flex-shrink: 0;
    border-radius: 50%;
    background: rgb(var(--v-theme-primary));
  }
}
.b-valuation-add__sample-inventory {
  padding-block-start: 18px;
  border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}
.b-valuation-add__sample-footer {
  justify-content: flex-end;
  padding: 12px 24px;
  border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  :deep(.v-btn) {
    text-transform: none;
    letter-spacing: normal;
  }
}
@media (max-width: 699px) {
  .b-valuation-add__sample-header {
    padding: 20px 20px 16px;
  }
  .b-valuation-add__sample-body {
    padding-inline: 20px !important;
  }
  .b-valuation-add__sample-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
.b-valuation-add__identity-editor {
  display: grid;
  grid-template-areas:
    "image title"
    "help help"
    "suggestions suggestions";
  grid-template-columns: 88px minmax(0, 1fr);
  align-items: flex-start;
  column-gap: 20px;
}
.b-valuation-add__title-field {
  grid-area: title;
  min-width: 0;
}
.b-valuation-add__title-suggestions {
  grid-area: suggestions;
  min-width: 0;
}
.b-valuation-add__image-actions {
  grid-area: image;
  display: grid;
  gap: 4px;
}
.b-valuation-add__image-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 88px;
  height: 88px;
  border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.28);
  border-radius: 14px;
  overflow: hidden;
  background: rgb(var(--v-theme-surface));
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  > span {
    padding-inline: 4px;
  }
  :deep(.v-img) {
    width: 100%;
    height: 100%;
  }
  &:hover {
    border-color: rgb(var(--v-theme-primary));
  }
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
  &--filled {
    border-style: solid;
  }
}
.b-valuation-add__image-edit {
  position: absolute;
  inset-inline-end: 5px;
  bottom: 5px;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}
.b-valuation-add__image-discard {
  min-height: 28px;
  font-size: 11px;
  line-height: 1.4;
  color: rgba(var(--v-theme-on-surface), 0.7);
  border-radius: 6px;
}
.b-valuation-add__image-tile:focus-visible,
.b-valuation-add__image-discard:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 3px;
}
.b-valuation-add__image-help {
  grid-area: help;
  margin-block: 12px 16px;
  font-size: 12px;
  line-height: 1.5;
  color: rgba(var(--v-theme-on-surface), 0.65);
}
.b-valuation-add__identity-error {
  margin-block: 12px 0;
  font-size: 13px;
  line-height: 20px;
}
.b-valuation-add__type-price-icon {
  display: inline-flex;
  color: rgb(var(--v-theme-primary));
  vertical-align: middle;
}
.b-valuation-add__icon-error {
  margin-block: 0 12px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 13px;
}
.b-valuation-add--modern {
  --valuation-editor-inset: max(24px, calc((100% - 992px) / 2));

  .b-valuation-add__header,
  > .b-valuation-add__footer.v-card-actions {
    padding-inline: var(--valuation-editor-inset);
    background: rgb(var(--v-theme-surface));
    border-color: rgba(var(--v-theme-on-surface), 0.09);
  }

  .b-valuation-add__header {
    padding-block: 16px 0;
    border-block-end-width: 1px;
    border-block-end-style: solid;
    white-space: normal;
  }

  .b-valuation-add__header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-block-end: 10px;
  }

  .b-valuation-add__heading {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .b-valuation-add__heading-icon {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 40px;
    block-size: 40px;
    border-radius: 10px;
    color: rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), 0.08);
  }
  .b-valuation-add__heading-copy {
    min-width: 0;
  }
  .b-valuation-add__title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .b-valuation-add__header-products {
    pointer-events: none;
  }

  .b-valuation-add__header h1 {
    font-size: 20px;
    font-weight: 500;
    line-height: 30px;
    letter-spacing: -0.4px;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .b-valuation-add__header .sd-modern-subtitle {
    font-size: 13px;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  .b-valuation-add__body {
    padding: 0;
  }

  .b-valuation-add__grid {
    width: min(1040px, 100%);
    margin-inline: auto;
    padding: 18px 24px;
  }

  .b-valuation-add__nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0 18px;

    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      min-width: 0;
      padding: 5px 6px;
      border-block-end: 2px solid transparent;
      color: var(--sd-modern-muted);
      font-size: 13px;
      font-weight: 500;
      line-height: 18px;
      text-align: start;
      overflow-wrap: anywhere;

      svg {
        flex: none;
      }

      &:hover {
        color: rgb(var(--v-theme-on-surface));
      }

      &:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: -2px;
        border-radius: 5px;
      }

      &[aria-current] {
        color: rgb(var(--v-theme-primary));
        border-block-end-color: currentColor;
      }
    }
  }

  .b-valuation-add__main {
    min-width: 0;
  }

  .b-valuation-add__panel {
    padding: 18px 20px;
    border-radius: 13px;
  }

  .b-valuation-add__settings,
  .b-valuation-add__preview {
    width: min(100%, 600px);
    margin-inline: auto;
  }

  .b-valuation-add__conditions-count {
    margin-inline-start: 12px;
  }

  :deep(.sd-modern-form-header.s--widget-header) {
    margin-block-end: 4px;

    h2 {
      font-size: 19px;
      font-weight: 500;
      line-height: 28px;
    }
  }

  .b-valuation-add__identity-editor {
    grid-template-areas:
      "title title"
      "suggestions suggestions"
      "divider divider"
      "image help";
    grid-template-columns: 64px minmax(0, 1fr);
    column-gap: 16px;

    &::before {
      content: "";
      grid-area: divider;
      margin-block: 14px 16px;
      border-block-start: 1px solid var(--sd-modern-border);
    }
  }

  .b-valuation-add__image-tile {
    width: 64px;
    height: 64px;
    border-radius: 10px;
  }

  .b-valuation-add__image-edit {
    display: grid;
    place-items: center;
    padding: 0;
  }

  .b-valuation-add__title-field label {
    display: block;
    margin-block-end: 5px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }

  .b-valuation-add__image-help {
    align-self: center;
    margin: 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  .b-valuation-add__image-label {
    margin-block-end: 4px;
    color: rgb(var(--v-theme-on-surface));
    font-size: 14px;
    font-weight: 500;
  }

  .b-valuation-add__subtitle {
    min-height: 0;
    padding: 0;
    margin-block: 0 14px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
    white-space: normal;
  }

  .b-valuation-add__subtitle :deep(.v-list-subheader__text) {
    white-space: normal;
    overflow: visible;
  }

  .b-valuation-add__preview-header {
    margin-block-end: 14px;

    h2 {
      font-size: 19px;
      font-weight: 500;
      line-height: 28px;
    }
  }

  .b-valuation-add__preview-quote {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 12px;
    padding: 12px 14px;
    border-radius: 9px;
    background: var(--sd-modern-canvas-color);
  }

  .b-valuation-add__preview-base,
  .b-valuation-add__preview-total {
    display: grid;
    font-size: 12px;
    line-height: 18px;
    color: var(--sd-modern-muted);
  }

  .b-valuation-add__preview-base {
    text-align: end;

    :deep(.u--price) {
      color: rgb(var(--v-theme-on-surface));
      font-size: 13px;
      font-variant-numeric: tabular-nums;
    }
  }

  .b-valuation-add__preview-total output {
    color: rgb(var(--v-theme-on-surface));
    font-size: 28px;
    line-height: 32px;
    letter-spacing: -0.7px;
    font-variant-numeric: tabular-nums;
  }

  .b-valuation-add__preview-note {
    padding-block-start: 12px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  .b-valuation-add__customer-form {
    max-width: none;
    margin-block: 16px;
  }

  // Align this workspace's native fullscreen actions with the centered header and form.
  &.b-valuation-add.v-card > .b-valuation-add__footer.v-card-actions {
    inline-size: 100%;
    margin-inline: 0;
    padding-inline: var(--valuation-editor-inset);
    padding-block: 11px;
    border-block-start-width: 1px;
    border-block-start-style: solid;
  }

  .b-valuation-add__actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    width: 100%;
    margin: 0;
  }

  @media (max-width: 720px) {
    --valuation-editor-inset: 18px;

    .b-valuation-add__grid {
      padding: 16px 18px;
    }

    .b-valuation-add__nav {
      column-gap: 8px;
    }
  }

  @media (max-width: 500px) {
    .b-valuation-add__nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 450px) {
    .b-valuation-add__heading-icon {
      display: none;
    }

    .b-valuation-add__grid {
      padding-block: 14px;
    }

    .b-valuation-add__panel {
      padding: 14px;
    }

    .b-valuation-add__conditions :deep(.sd-modern-form-header > div:first-child) {
      flex-wrap: wrap;

      > h2 {
        flex-basis: 100%;
      }
    }

    .b-valuation-add__conditions-count {
      order: 1;
      flex-basis: 100%;
      margin-inline-start: 0;
    }
  }

  @media (pointer: coarse) {
    .b-valuation-add__image-discard {
      min-height: 44px;
    }
  }
}
</style>
