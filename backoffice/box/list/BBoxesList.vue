<!--
  - Copyright (c) 2025. Selldone® Business OS™
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  - BBoxesList — Manage seller-defined shipping boxes (packages) for a shop or a vendor.
  -  • modern: Packages page (size line-up, list, delete dialog, editor with a live preview)
  -  • legacy: <u-widget-header> list with the original editor
  -  • API calls strictly via window.API.* / window.VAPI.* (no manual path building)
  -  • DB auto-increment id is used (no client uid)
-->

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <!-- ━━━━━━━━━━━━━━━━━━ BBoxesList ━━━━━━━━━━━━━━━━━━ -->
  <div :class="modern ? 'b-boxes-list--modern text-start' : 'py-10'">
    <header v-if="modern" class="sd-modern-header">
      <div class="sd-modern-title">
        <span class="sd-modern-icon sd-modern-icon--plain"
          ><v-icon>inventory_2</v-icon></span
        >
        <div>
          <h1 class="sd-modern-title-text b-boxes-list__title">
            {{ $t("transportation_boxes.page.title") }}
          </h1>
          <p class="sd-modern-subtitle">
            {{ $t("transportation_boxes.page.subtitle") }}
          </p>
        </div>
      </div>
      <v-btn
        v-if="canManageBoxes"
        class="sd-modern-button sd-modern-button--small"
        color="primary"
        variant="flat"
        prepend-icon="add"
        @click="openCreateDialog()"
      >
        {{ $t("transportation_boxes.page.add") }}
      </v-btn>
    </header>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Sizes at a glance ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <section
      v-if="modern && lineup.length"
      class="sd-modern-widget b-boxes-list__sizes"
      aria-labelledby="b-boxes-list-sizes"
    >
      <div class="b-boxes-list__sizes-head">
        <h2 id="b-boxes-list-sizes" class="sd-modern-list-header">
          {{ $t("transportation_boxes.sizes.title") }}
        </h2>
        <p>
          {{
            summary.count > lineup.length
              ? $t("transportation_boxes.sizes.caption_partial", {
                  count: $n(lineup.length),
                })
              : $t("transportation_boxes.sizes.caption")
          }}
        </p>
      </div>
      <ul class="b-boxes-list__lineup">
        <li v-for="box in lineup" :key="box.id">
          <component
            :is="canManageBoxes ? 'button' : 'div'"
            :type="canManageBoxes ? 'button' : undefined"
            class="b-boxes-list__lineup-item"
            :title="
              canManageBoxes
                ? $t('transportation_boxes.sizes.edit', { name: box.name })
                : undefined
            "
            @click="canManageBoxes && openEditDialog(box)"
          >
            <span class="b-boxes-list__lineup-art">
              <b-box-drawing :box="box" :scale="lineupScale" :pad="2" />
            </span>
            <span class="b-boxes-list__lineup-name">{{ box.name }}</span>
            <span class="b-boxes-list__lineup-size">{{ sizeText(box) }}</span>
          </component>
        </li>
      </ul>
      <div
        v-if="summary.without_weight"
        role="status"
        class="b-boxes-list__missing"
      >
        <v-icon size="18" class="b-boxes-list__missing-icon" aria-hidden="true"
          >scale</v-icon
        >
        <span class="b-boxes-list__missing-text">
          <template v-if="missingWeightBox">
            <b>{{ missingWeightBox.name }}</b>
            {{ $t("transportation_boxes.sizes.missing_one") }}
          </template>
          <template v-else>
            {{
              $t(
                "transportation_boxes.sizes.missing_many",
                { count: $n(summary.without_weight) },
                summary.without_weight,
              )
            }}
          </template>
        </span>
        <v-btn
          v-if="missingWeightBox && canManageBoxes"
          class="sd-modern-button sd-modern-button--small b-boxes-list__missing-action"
          color="primary"
          variant="text"
          append-icon="chevron_right"
          @click="openEditDialog(missingWeightBox)"
        >
          {{ $t("transportation_boxes.sizes.add_weight") }}
        </v-btn>
        <v-btn
          v-else-if="!missingWeightBox"
          class="sd-modern-button sd-modern-button--small b-boxes-list__missing-action"
          color="primary"
          variant="text"
          append-icon="chevron_right"
          @click="showMissingWeight()"
        >
          {{ $t("transportation_boxes.sizes.show_missing") }}
        </v-btn>
      </div>
    </section>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ List ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <div
      class="s-table-loading"
      :class="
        modern
          ? 'sd-modern-widget sd-modern-widget--stacked b-boxes-list__widget'
          : 'widget-box -large mb-5 min-height-50vh'
      "
      :aria-label="modern ? $t('transportation_boxes.list.label') : undefined"
      :role="modern ? 'region' : undefined"
      :aria-busy="busy_fetch"
    >
      <u-widget-header
        v-if="!modern"
        :title="$t('transportation_boxes.title')"
        icon="inventory_2"
        :add-caption="
          canManageBoxes ? $t('transportation_boxes.add_action') : undefined
        "
        @click:add="openCreateDialog()"
      />

      <v-list-subheader v-if="!modern">
        {{ $t("transportation_boxes.subtitle") }}
      </v-list-subheader>

      <b-list-loading-state
        v-if="busy_fetch && boxes?.length"
        kind="shipping"
        compact
        class="sd-modern-list-refresh"
      />

      <!-- Top tools (search) -->
      <div v-if="modern" class="sd-modern-list-toolbar b-boxes-list__toolbar">
        <span class="b-boxes-list__count">
          {{ $t("transportation_boxes.list.all") }}
          <small role="status">{{ countText }}</small>
        </span>
        <v-text-field
          v-model="search"
          :placeholder="$t('transportation_boxes.list.search')"
          :aria-label="$t('transportation_boxes.list.search')"
          class="b-boxes-list__search"
          clearable
          hide-details
          prepend-inner-icon="search"
          single-line
          variant="plain"
        />
      </div>
      <v-row v-else align="center" no-gutters>
        <v-spacer></v-spacer>
        <v-text-field
          v-model="search"
          :placeholder="$t('global.commons.search')"
          :aria-label="$t('global.commons.search')"
          class="max-width-field"
          clearable
          hide-details
          prepend-inner-icon="search"
          single-line
          variant="plain"
        />
      </v-row>

      <!-- Server-side data table -->
      <v-data-table-server
        :aria-busy="busy_fetch"
        :loading="busy_fetch"
        :mobile="modern ? $vuetify.display.smAndDown : $vuetify.display.xs"
        v-model:options="options"
        :page="page"
        v-model:sort-by="sortBy"
        :header-props="{ sortByText: $t('global.commons.sort_by') }"
        :headers="headers"
        :items="boxes"
        :items-length="totalItems"
        :items-per-page="itemsPerPage"
        :loading-text="$t('global.commons.waiting_load_data')"
        :row-props="
          () => ({
            class: canManageBoxes
              ? modern
                ? 'sd-modern-clickable-item'
                : 'row-hover'
              : 'excluded',
          })
        "
        class="bg-transparent"
        :class="
          modern
            ? 'sd-modern-data-table sd-modern-data-table--compact b-boxes-list__table'
            : 'min-height-60vh'
        "
        density="compact"
        hide-default-footer
        item-key="id"
        v-on="
          canManageBoxes
            ? { 'click:row': (_, r) => openEditDialog(r.item) }
            : {}
        "
      >
        <template v-if="!boxes?.length" #loading>
          <b-list-loading-state kind="shipping" />
        </template>

        <template #item.name="{ item }">
          <div v-if="modern" class="b-boxes-list__package">
            <span class="b-boxes-list__tile"
              ><b-box-drawing :box="item"
            /></span>
            <span class="b-boxes-list__identity">
              <span class="b-boxes-list__name">{{ item.name }}</span>
              <span v-if="hasSize(item)" class="b-boxes-list__note">{{
                volumeText(item)
              }}</span>
            </span>
          </div>
          <div v-else class="d-flex align-center">
            <u-cube
              v-if="item?.width && item?.length && item?.height"
              :size="24"
              :x="item?.width"
              :y="item?.length"
              :z="item?.height"
              class="me-1 d-inline"
              noAnimation
            ></u-cube>
            <span class="font-weight-bold">{{ item.name }}</span>
          </div>
        </template>

        <!-- Modern only: one Size column sorted by volume. -->
        <template #item.volume="{ item }">
          <span class="b-boxes-list__size">{{ sizeText(item) }}</span>
          <small class="b-boxes-list__note">{{
            $t("transportation_boxes.list.size_caption")
          }}</small>
        </template>

        <template #item.length="{ item }">
          <span>{{ item.length }}</span> <small>{{ size_unit }}</small>
        </template>
        <template #item.width="{ item }">
          <span>{{ item.width }}</span> <small>{{ size_unit }}</small>
        </template>
        <template #item.height="{ item }">
          <span>{{ item.height }}</span> <small>{{ size_unit }}</small>
        </template>
        <template #item.weight="{ item }">
          <template v-if="modern">
            <span v-if="item.weight != null" class="b-boxes-list__weight">{{
              weightText(item)
            }}</span>
            <span v-else class="b-boxes-list__not-set" tabindex="0" @click.stop>
              <span class="b-boxes-list__dot" aria-hidden="true"></span>
              {{ $t("transportation_boxes.list.not_set") }}
              <v-tooltip
                activator="parent"
                location="top"
                :open-on-focus="true"
                content-class="sd-modern-tooltip text-start"
                >{{ $t("transportation_boxes.list.not_set_hint") }}</v-tooltip
              >
            </span>
          </template>
          <template v-else>
            <span>{{ item.weight }}</span> <small>{{ mass_unit }}</small>
          </template>
        </template>

        <template #item.actions="{ item }">
          <div :class="{ 'b-boxes-list__actions': modern }" @click.stop>
            <v-btn
              v-if="modern && canManageBoxes"
              class="sd-modern-icon-button"
              icon
              variant="text"
              :aria-label="
                $t('transportation_boxes.sizes.edit', { name: item.name })
              "
              @click.stop="openEditDialog(item)"
            >
              <v-icon aria-hidden="true">edit</v-icon>
              <v-tooltip
                activator="parent"
                location="top"
                :open-on-focus="true"
                content-class="sd-modern-tooltip text-start"
                >{{ $t("global.actions.edit") }}</v-tooltip
              >
            </v-btn>
            <u-smart-menu
              v-if="canManageBoxes"
              :modern="modern"
              :class="{ 'b-boxes-list__menu': modern }"
              :title="
                modern
                  ? $t('transportation_boxes.list.more')
                  : $t('global.commons.actions')
              "
              :items="menuItems(item)"
              :loading="busy_duplicate === item.id"
            >
            </u-smart-menu>
          </div>
        </template>

        <template #no-data>
          <template v-if="modern && emptyStateLoaded && !busy_fetch">
            <b-list-empty-state
              v-if="totalItems > 0"
              kind="shipping"
              :title="$t('dashboard_empty_state.empty_page.title')"
              :description="$t('dashboard_empty_state.empty_page.description')"
            />
            <div
              v-else-if="search"
              role="status"
              class="b-boxes-list__no-results"
            >
              <p>
                {{ $t("transportation_boxes.list.no_results", { search }) }}
              </p>
              <small>{{
                $t("transportation_boxes.list.no_results_note")
              }}</small>
            </div>
            <div v-else class="b-boxes-list__empty">
              <div
                class="b-boxes-list__empty-art"
                role="img"
                :aria-label="$t('transportation_boxes.empty_state.art')"
              >
                <b-box-drawing
                  v-for="(box, index) in emptyArt"
                  :key="index"
                  :box="box"
                  :scale="1.3"
                  dashed
                />
              </div>
              <h2>{{ $t("transportation_boxes.empty_state.title") }}</h2>
              <p>{{ $t("transportation_boxes.empty_state.description") }}</p>
              <ol class="b-boxes-list__steps">
                <li v-for="(step, index) in emptySteps" :key="step">
                  <span class="b-boxes-list__step-number">{{
                    $n(index + 1)
                  }}</span>
                  <span>
                    <b>{{ $t(`transportation_boxes.empty_state.${step}`) }}</b>
                    <small>{{
                      $t(`transportation_boxes.empty_state.${step}_note`, {
                        unit: size_unit_name,
                      })
                    }}</small>
                  </span>
                </li>
              </ol>
            </div>
          </template>
          <div v-else-if="!modern" class="pa-6 text-medium-emphasis">
            {{ $t("transportation_boxes.empty") }}
          </div>
        </template>

        <!-- Footer pagination -->
        <template #bottom>
          <div
            v-if="!modern || totalItems > 0"
            :class="{ 'sd-modern-table-footer b-boxes-list__footer': modern }"
          >
            <span v-if="modern" class="sd-modern-page-summary">{{
              $t(
                "transportation_boxes.list.total",
                { count: $n(totalItems) },
                totalItems,
              )
            }}</span>
            <v-pagination
              v-model="page"
              :length="pageCount"
              :class="{ 'sd-modern-pagination': modern }"
              :rounded="modern ? undefined : true"
            />
          </div>
        </template>
      </v-data-table-server>

      <!-- Dialog: Create / Edit Box -->
      <v-bottom-sheet
        v-if="canManageBoxes"
        v-model="dialog"
        :max-width="modern ? 760 : 720"
        width="98vw"
        content-class="rounded-t-xl"
        scrollable
        attach
      >
        <v-card
          rounded="t-xl"
          :class="{ 'b-boxes-list-form--modern text-start': modern }"
        >
          <v-card-title
            class="d-flex align-center"
            :class="{ 'b-boxes-list-form__title': modern }"
          >
            <v-icon class="me-2">inventory_2</v-icon>
            <span v-if="modern">
              {{
                editMode
                  ? $t("transportation_boxes.editor.edit")
                  : $t("transportation_boxes.editor.new")
              }}
            </span>
            <span v-else>
              {{
                editMode
                  ? $t("transportation_boxes.edit")
                  : $t("transportation_boxes.new")
              }}
            </span>
            <v-spacer></v-spacer>
            <v-btn
              icon
              variant="text"
              :aria-label="$t('global.actions.close')"
              :class="{ 'sd-modern-icon-button': modern }"
              @click="dialog = false"
            >
              <v-icon>close</v-icon>
            </v-btn>
          </v-card-title>

          <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Modern editor ▂▂▂▂▂▂▂▂▂▂▂▂ -->
          <v-card-text v-if="modern" class="b-boxes-list-form__body">
            <div class="b-boxes-list-form__grid">
              <div class="b-boxes-list-form__fields">
                <div>
                  <v-text-field
                    v-model="form.name"
                    :label="$t('global.commons.name')"
                    :placeholder="
                      $t('transportation_boxes.editor.name_placeholder')
                    "
                    class="sd-modern-underlined-field"
                    variant="underlined"
                    clearable
                    :rules="[GlobalRules.required()]"
                    :counter="255"
                    hide-details
                  />
                  <u-smart-suggestion
                    :samples="$tm('suggestions.boxes.name')"
                    class="b-boxes-list-form__suggestions"
                    @select="(v) => (form.name = v)"
                  ></u-smart-suggestion>
                </div>

                <fieldset
                  class="b-boxes-list-form__size"
                  aria-describedby="b-boxes-list-form-size-help"
                >
                  <legend class="sd-modern-list-header">
                    {{ $t("transportation_boxes.editor.size") }}
                  </legend>
                  <p id="b-boxes-list-form-size-help">
                    {{
                      $t("transportation_boxes.editor.size_help", {
                        unit: size_unit_name,
                      })
                    }}
                  </p>
                  <div class="b-boxes-list-form__dims">
                    <u-number-input
                      v-for="side in ['length', 'width', 'height']"
                      :key="side"
                      v-model="form[side]"
                      class="sd-modern-underlined-field"
                      :min="0"
                      :step="1"
                      :decimal="3"
                      :label="$t(`global.commons.${side}`)"
                      placeholder="0"
                      variant="underlined"
                      :text-center="false"
                      :rules="[GlobalRules.required()]"
                      :suffix="size_unit"
                      hide-details
                    />
                  </div>
                </fieldset>

                <div class="b-boxes-list-form__weight">
                  <u-number-input
                    v-model="form.weight"
                    class="sd-modern-underlined-field"
                    :min="0"
                    :step="1"
                    :decimal="3"
                    :label="$t('transportation_boxes.default_weight')"
                    placeholder="0"
                    variant="underlined"
                    :text-center="false"
                    :suffix="mass_unit"
                    hide-details
                  />
                  <p>
                    {{ $t("transportation_boxes.editor.weight_help") }}
                  </p>
                </div>
              </div>

              <aside
                class="b-boxes-list-form__preview"
                :aria-label="$t('transportation_boxes.editor.preview')"
              >
                <div class="b-boxes-list-form__preview-art">
                  <b-box-drawing
                    v-if="formHasSize"
                    :box="form"
                    :max-width="180"
                    :max-height="140"
                    :pad="2"
                    :label="
                      $t('transportation_boxes.editor.preview_label', {
                        length: number(form.length),
                        width: number(form.width),
                        height: number(form.height),
                        unit: size_unit,
                      })
                    "
                    :axes="axes"
                  />
                  <span v-else>{{
                    $t("transportation_boxes.editor.preview_empty")
                  }}</span>
                </div>
                <template v-if="formHasSize">
                  <div class="b-boxes-list-form__volume">
                    <b>{{ volumeText(form) }}</b>
                    <small>{{
                      $t("transportation_boxes.editor.volume")
                    }}</small>
                  </div>
                  <div v-if="formRank" class="b-boxes-list-form__rank">
                    <div class="b-boxes-list-form__rank-title">
                      {{ $t("transportation_boxes.editor.among") }}
                    </div>
                    <div class="b-boxes-list-form__rank-bar" aria-hidden="true">
                      <span
                        v-for="mark in formRank.marks"
                        :key="mark.id"
                        class="b-boxes-list-form__rank-mark"
                        :style="{ insetInlineStart: mark.position }"
                        :title="mark.title"
                      ></span>
                      <span
                        class="b-boxes-list-form__rank-me"
                        :style="{ insetInlineStart: formRank.position }"
                      ></span>
                    </div>
                    <div role="status" class="b-boxes-list-form__rank-text">
                      {{ formRank.text }}
                    </div>
                  </div>
                </template>
              </aside>
            </div>
          </v-card-text>

          <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Legacy editor ▂▂▂▂▂▂▂▂▂▂▂▂ -->
          <v-card-text v-else>
            <u-cube
              v-if="form?.width && form?.length && form?.height"
              :size="100"
              :x="form?.width"
              :y="form?.length"
              :z="form?.height"
            ></u-cube>

            <div class="py-3">
              <div>
                <v-text-field
                  v-model="form.name"
                  :label="$t('global.commons.name')"
                  variant="underlined"
                  clearable
                  :rules="[GlobalRules.required()]"
                  :counter="255"
                  hide-details
                />
                <u-smart-suggestion
                  :samples="$tm('suggestions.boxes.name')"
                  class="mb-4"
                  @select="(v) => (form.name = v)"
                ></u-smart-suggestion>
              </div>
            </div>

            <v-row>
              <v-col cols="12" sm="4" md="4">
                <u-number-input
                  v-model="form.length"
                  :min="0"
                  :step="1"
                  :decimal="3"
                  :label="$t('global.commons.length')"
                  variant="underlined"
                  :rules="[GlobalRules.required()]"
                  :prefix="size_unit"
                />
              </v-col>
              <v-col cols="12" sm="4" md="4">
                <u-number-input
                  v-model="form.width"
                  :min="0"
                  :step="1"
                  :decimal="3"
                  :label="$t('global.commons.width')"
                  variant="underlined"
                  :rules="[GlobalRules.required()]"
                  :prefix="size_unit"
                />
              </v-col>
              <v-col cols="12" sm="4" md="4">
                <u-number-input
                  v-model="form.height"
                  :min="0"
                  :step="1"
                  :decimal="3"
                  :label="$t('global.commons.height')"
                  variant="underlined"
                  :rules="[GlobalRules.required()]"
                  :prefix="size_unit"
                />
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <u-number-input
                  v-model="form.weight"
                  :min="0"
                  :step="1"
                  :decimal="3"
                  :label="$t('transportation_boxes.default_weight')"
                  variant="underlined"
                  :prefix="mass_unit"
                />
              </v-col>
            </v-row>
          </v-card-text>

          <v-card-actions
            class="justify-end"
            :class="{
              'sd-modern-form-actions b-boxes-list-form__actions': modern,
            }"
          >
            <div class="widget-buttons">
              <v-btn
                @click="dialog = false"
                :class="{ 'sd-modern-button': modern }"
                size="x-large"
                prepend-icon="close"
                variant="text"
              >
                {{ $t("global.actions.cancel") }}
              </v-btn>
              <v-btn
                :loading="busy"
                :class="{ 'sd-modern-button': modern }"
                color="primary"
                @click="submit"
                variant="elevated"
                :prepend-icon="editMode ? 'save' : 'add'"
                size="x-large"
                :disabled="
                  !canManageBoxes ||
                  busy ||
                  !(form?.width && form?.length && form?.height && form.name)
                "
              >
                {{
                  editMode
                    ? $t("global.actions.save_changes")
                    : modern
                      ? $t("transportation_boxes.editor.add")
                      : $t("global.actions.create")
                }}
              </v-btn>
            </div>
          </v-card-actions>
        </v-card>
      </v-bottom-sheet>
    </div>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Delete (modern) ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <v-dialog
      v-if="modern"
      v-model="delete_dialog"
      max-width="460"
      :persistent="busy"
    >
      <v-card
        v-if="delete_target"
        class="sd-modern-widget b-boxes-list-delete text-start"
        role="alertdialog"
        aria-labelledby="b-boxes-list-delete-title"
        aria-describedby="b-boxes-list-delete-message"
      >
        <div class="b-boxes-list-delete__head">
          <span class="b-boxes-list-delete__tile"
            ><b-box-drawing
              :box="delete_target"
              :max-width="42"
              :max-height="36"
          /></span>
          <div>
            <h2 id="b-boxes-list-delete-title">
              {{
                $t("transportation_boxes.delete.title", {
                  name: delete_target.name,
                })
              }}
            </h2>
            <p class="b-boxes-list-delete__size">
              {{ sizeText(delete_target) }}
              <template v-if="delete_target.weight != null">
                · {{ weightText(delete_target) }}</template
              >
            </p>
            <p id="b-boxes-list-delete-message">
              {{ $t("transportation_boxes.delete.message") }}
            </p>
          </div>
        </div>
        <div class="sd-modern-actions b-boxes-list-delete__actions">
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            :disabled="busy"
            @click="delete_dialog = false"
            >{{ $t("global.actions.cancel") }}</v-btn
          >
          <v-btn
            class="sd-modern-button"
            color="error"
            variant="elevated"
            prepend-icon="delete"
            :loading="busy"
            @click="confirmDelete()"
            >{{ $t("transportation_boxes.delete.action") }}</v-btn
          >
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import GlobalRules from "@selldone/core-js/helper/rules/GlobalRules.ts";
import UNumberInput from "@selldone/components-vue/ui/number/input/UNumberInput.vue";
import { throttle } from "lodash-es";
import USmartMenu from "@selldone/components-vue/ui/smart/menu/USmartMenu.vue";
import { ShopOptionsHelper } from "@selldone/core-js/helper";
import UCube from "@selldone/components-vue/ui/cube/UCube.vue";
import USmartSuggestion from "@selldone/components-vue/ui/smart/suggestion/USmartSuggestion.vue";
import { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions";
import { VendorMemberTypes } from "@selldone/core-js/models/shop/vendor/vendor_member.model";
import BBoxDrawing from "@selldone/components-vue/backoffice/box/list/BBoxDrawing.vue";
import {
  boxScale,
  boxVolume,
  hasBoxSize,
  sameBoxSize,
} from "@selldone/components-vue/backoffice/box/list/boxDrawing.ts";

export default {
  name: "BBoxesList",
  components: {
    BBoxDrawing,
    BListLoadingState,
    BListEmptyState,
    USmartSuggestion,
    UCube,
    USmartMenu,
    UNumberInput,
    UWidgetHeader,
  },

  // shared for Shop & Vendor hosts
  inject: ["$shop", "$vendor"],

  props: {
    modern: Boolean,
  },

  data: () => ({
    // list
    boxes: [] as any[],
    // modern: whole-list totals and the smallest packages (search does not apply)
    summary: null as {
      count: number;
      without_weight: number;
      sizes: any[];
    } | null,

    // fetching flags
    busy: false,
    busy_fetch: false,
    busy_duplicate: null as number | null,
    emptyStateLoaded: false,
    emptyStateRequest: 0,

    // pagination & sorting (server)
    page: 1,
    itemsPerPage: 10,
    totalItems: 0,
    options: {} as any,
    sortBy: [{ key: "id", order: "desc" }] as any[],

    // search
    search: null as string | null,

    // dialog
    dialog: false,
    editMode: false,
    formOwner: null as string | null,
    form: {
      id: null as number | null,
      name: "",
      length: null as number | null,
      width: null as number | null,
      height: null as number | null,
      weight: null as number | null,
    },

    // modern delete confirmation
    delete_dialog: false,
    delete_target: null as any,
    delete_action: null as null | (() => any),
  }),

  computed: {
    headers() {
      if (this.modern)
        return [
          {
            title: this.$t("transportation_boxes.list.package"),
            key: "name",
            sortable: true,
          },
          {
            title: this.$t("transportation_boxes.list.size"),
            key: "volume",
            sortable: true,
          },
          {
            title: this.$t("transportation_boxes.default_weight"),
            key: "weight",
            sortable: true,
          },
          { title: "", key: "actions", sortable: false, align: "end" },
        ];
      return [
        {
          title: this.$t("global.commons.name"),
          key: "name",
          sortable: true,
          align: "start",
        },
        {
          title: this.$t("global.commons.length"),
          key: "length",
          sortable: true,
          align: "end",
        },
        {
          title: this.$t("global.commons.width"),
          key: "width",
          sortable: true,
          align: "end",
        },
        {
          title: this.$t("global.commons.height"),
          key: "height",
          sortable: true,
          align: "end",
        },
        {
          title: this.$t("global.commons.weight"),
          key: "weight",
          sortable: true,
          align: "end",
        },
        {
          title: this.$t("global.commons.actions"),
          key: "actions",
          sortable: false,
          align: "end",
        },
      ];
    },
    canManageBoxes(): boolean {
      if (!this.$shop?.id) return false;
      return this.isVendor
        ? this.writeVendorAccess(
            this.$vendor,
            VendorMemberTypes.VendorMemberRegionCode.SHIPPING,
          )
        : this.writeShopAccess(ShopPermissionRegions.LOGISTIC.code);
    },
    ownerKey(): string {
      const ownerId = this.isVendor ? this.$vendor.id : this.$shop?.id;
      return `${this.isVendor ? "vendor" : "shop"}:${this.$shop?.id}:${ownerId}`;
    },
    size_unit() {
      return ShopOptionsHelper.GetSizeUnit(this.$shop);
    },
    mass_unit() {
      return ShopOptionsHelper.GetMassUnit(this.$shop);
    },
    /** "Inch" rather than "in" in sentences. */
    size_unit_name(): string {
      const key = `global.size_unit_name.${this.size_unit}`;
      return this.$te(key) ? this.$t(key) : this.size_unit;
    },

    GlobalRules() {
      return GlobalRules;
    },

    isVendor(): boolean {
      return !!(this as any).$vendor && !!(this as any).$vendor.id;
    },

    API(): any {
      return this.isVendor ? (window as any).VAPI : (window as any).API;
    },

    ownerId(): string | number {
      return this.isVendor ? (this as any).$vendor.id : (this as any).$shop.id;
    },

    pageCount(): number {
      return Math.ceil(this.totalItems / this.itemsPerPage) || 1;
    },

    // ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
    /** Smallest first, all drawn to one scale. */
    lineup(): any[] {
      return (this.summary?.sizes || []).filter(hasBoxSize);
    },
    lineupScale(): number {
      return boxScale(this.lineup, 112, 150);
    },
    /** Named only when the one package without a weight is in the line-up. */
    missingWeightBox(): any {
      if (this.summary?.without_weight !== 1) return null;
      return this.lineup.find((box) => box.weight == null) || null;
    },
    countText(): string {
      if (this.search && this.summary)
        return this.$t("transportation_boxes.list.count_of", {
          count: this.$n(this.totalItems),
          total: this.$n(this.summary.count),
        });
      return this.$n(this.totalItems);
    },
    emptyArt() {
      return [
        { width: 22, length: 26, height: 14 },
        { width: 30, length: 34, height: 22 },
        { width: 40, length: 44, height: 36 },
      ];
    },
    emptySteps() {
      return ["measure", "add", "pick"];
    },
    axes() {
      return {
        width: this.$t("transportation_boxes.editor.axis_width"),
        length: this.$t("transportation_boxes.editor.axis_length"),
        height: this.$t("transportation_boxes.editor.axis_height"),
      };
    },
    formHasSize(): boolean {
      return hasBoxSize(this.form);
    },
    /** Where the edited size sits among the other packages; only when the line-up holds them all. */
    formRank(): null | { text: string; position: string; marks: any[] } {
      const summary = this.summary;
      if (
        !this.formHasSize ||
        !summary?.sizes ||
        summary.count > summary.sizes.length
      )
        return null;

      const others = this.lineup
        .filter((box) => !(this.editMode && box.id === this.form.id))
        .sort((a, b) => boxVolume(a) - boxVolume(b));
      const mine = boxVolume(this.form);
      const same = others.find((box) => sameBoxSize(box, this.form));
      const below = others.filter((box) => boxVolume(box) <= mine);
      const above = others.filter((box) => boxVolume(box) > mine);
      const t = (key: string, values?: any) =>
        this.$t(`transportation_boxes.editor.${key}`, values);

      let text;
      if (same) text = t("rank_same", { name: same.name });
      else if (!others.length) text = t("rank_first");
      else if (!below.length)
        text = t("rank_smallest", { name: above[0].name });
      else if (!above.length)
        text = t("rank_largest", { name: below[below.length - 1].name });
      else
        text = t("rank_between", {
          smaller: below[below.length - 1].name,
          larger: above[0].name,
        });

      // Log scale: a small mailer and a large carton both stay readable.
      const volumes = others.map(boxVolume).concat(mine);
      const lo = Math.log(Math.min(...volumes));
      const hi = Math.log(Math.max(...volumes));
      const at = (volume: number) =>
        `${(hi === lo ? 50 : ((Math.log(volume) - lo) / (hi - lo)) * 100).toFixed(1)}%`;

      return {
        text,
        position: at(mine),
        marks: others.map((box) => ({
          id: box.id,
          position: at(boxVolume(box)),
          title: `${box.name} · ${this.sizeText(box)}`,
        })),
      };
    },
  },

  watch: {
    ownerKey() {
      this.dialog = false;
      this.formOwner = null;
      this.delete_dialog = false;
      this.summary = null;
    },
    canManageBoxes(value) {
      if (!value) {
        this.dialog = false;
        this.formOwner = null;
        this.delete_dialog = false;
      }
    },
    // server table driver
    options: {
      handler() {
        const { sortBy, page, itemsPerPage } = this.options;
        this.fetchBoxes(
          page || this.page,
          sortBy?.[0]?.key || this.sortBy?.[0]?.key || "id",
          (sortBy?.[0]?.order || this.sortBy?.[0]?.order || "desc") === "desc",
          itemsPerPage || this.itemsPerPage,
        );
      },
      deep: true,
    },

    // throttled search
    search: throttle(
      function () {
        const { sortBy, itemsPerPage } = this.options;
        this.page = 1;
        this.fetchBoxes(
          1,
          sortBy?.[0]?.key || this.sortBy?.[0]?.key || "id",
          (sortBy?.[0]?.order || this.sortBy?.[0]?.order || "desc") === "desc",
          itemsPerPage || this.itemsPerPage,
        );
      },
      (window as any).SERACH_THROTTLE || 500,
    ),
  },

  created() {
    // Packages read smallest first, like the size line-up.
    if (this.modern) this.sortBy = [{ key: "volume", order: "asc" }];
    // initialize options for first fetch
    this.options = {
      page: this.page,
      itemsPerPage: this.itemsPerPage,
      sortBy: this.sortBy,
    };
  },

  methods: {
    // -------------------- Fetch (Server) --------------------
    fetchBoxes(
      page = 1,
      sortKey: string | null = "id",
      sortDesc = true,
      ipp?: number,
    ) {
      const emptyRequest = ++this.emptyStateRequest;
      this.busy_fetch = true;
      this.emptyStateLoaded = false;
      this.page = page;
      if (ipp) this.itemsPerPage = ipp;

      // vendor: VAPI.GET_MY_VENDOR_BOXES(vendor_id)
      // shop  : API.GET_SHOP_BOXES(shop_id)
      const url = this.isVendor
        ? this.API.GET_MY_VENDOR_BOXES(this.ownerId)
        : this.API.GET_SHOP_BOXES(this.ownerId);

      axios
        .get(url, {
          params: {
            offset: (this.page - 1) * this.itemsPerPage,
            limit: this.itemsPerPage,
            sortBy: sortKey,
            sortDesc: !!sortDesc,
            search: this.search,
            summary: this.modern ? true : undefined,
          },
        })
        .then(({ data }) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          if (!data.error) {
            // Accept flexible payloads
            this.boxes = data.boxes || data.items || data.data || [];
            this.emptyStateLoaded = Array.isArray(
              data.boxes || data.items || data.data,
            );
            this.totalItems =
              data.total ?? data.totalItems ?? this.boxes.length;
            if (this.modern) this.summary = data.summary || null;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (emptyRequest !== this.emptyStateRequest) return;
          this.busy_fetch = false;
        });
    },

    refresh() {
      this.fetchBoxes(
        this.page,
        this.sortBy?.[0]?.key,
        this.sortBy?.[0]?.order === "desc",
        this.itemsPerPage,
      );
    },

    // -------------------- Formatting (modern) --------------------
    number(value: any): string {
      return this.$n(Number(value) || 0, { maximumFractionDigits: 3 });
    },
    hasSize(box: any): boolean {
      return hasBoxSize(box);
    },
    sizeText(box: any): string {
      return `${this.number(box.length)} × ${this.number(box.width)} × ${this.number(box.height)} ${this.size_unit}`;
    },
    volumeText(box: any): string {
      return this.$t("transportation_boxes.list.volume", {
        volume: this.$n(Math.round(boxVolume(box))),
        unit: this.size_unit,
      });
    },
    weightText(box: any): string {
      return `${this.number(box.weight)} ${this.mass_unit}`;
    },

    menuItems(box: any) {
      if (!this.modern)
        return [
          {
            title: this.$t("global.actions.delete"),
            icon: "clear",
            click: () => this.removeBox(box),
          },
        ];
      return [
        {
          title: this.$t("transportation_boxes.list.duplicate"),
          subtitle: this.$t("transportation_boxes.list.duplicate_hint", {
            name: this.copyName(box),
          }),
          icon: "content_copy",
          click: () => this.duplicateBox(box),
        },
        {
          title: this.$t("transportation_boxes.list.delete"),
          icon: "delete",
          click: () => this.removeBox(box),
        },
      ];
    },

    // Packages without a weight sort first by weight.
    showMissingWeight() {
      this.sortBy = [{ key: "weight", order: "asc" }];
      this.options = { ...this.options, page: 1, sortBy: this.sortBy };
    },

    // -------------------- UI / Dialog --------------------
    openCreateDialog() {
      if (!this.canManageBoxes || this.busy) return;
      this.editMode = false;
      this.formOwner = this.ownerKey;
      // Modern starts empty so a new package is measured, not a copy of a sample size.
      this.form = (
        this.modern
          ? {
              id: null,
              name: "",
              length: null,
              width: null,
              height: null,
              weight: null,
            }
          : { id: null, name: "", length: 20, width: 20, height: 10, weight: 1 }
      ) as any;
      this.dialog = true;
    },

    openEditDialog(box: any) {
      if (!this.canManageBoxes || this.busy || !box?.id) return;
      this.editMode = true;
      this.formOwner = this.ownerKey;
      this.form = {
        id: box.id,
        name: box.name,
        length: box.length,
        width: box.width,
        height: box.height,
        weight: box.weight,
      } as any;
      this.dialog = true;
    },

    // -------------------- Create / Update --------------------
    submit() {
      // The shared editor must use the current Shop or Vendor write permission.
      if (
        !this.canManageBoxes ||
        this.busy ||
        !this.dialog ||
        this.formOwner !== this.ownerKey
      )
        return;
      if (
        !this.form.name ||
        this.form.length == null ||
        this.form.width == null ||
        this.form.height == null
      ) {
        NotificationService.showErrorAlert(
          null,
          this.$t("global.messages.fill_required"),
        );
        return;
      }

      this.busy = true;
      const ownerKey = this.ownerKey;

      const payload = {
        name: this.form.name,
        length: this.form.length,
        width: this.form.width,
        height: this.form.height,
        weight: this.form.weight,
      };

      if (this.editMode && this.form.id) {
        const url = this.isVendor
          ? this.API.PUT_MY_VENDOR_BOXES_EDIT(
              this.ownerId,
              String(this.form.id),
            )
          : this.API.PUT_SHOP_BOXES_EDIT(this.ownerId, String(this.form.id));

        axios
          .put(url, payload)
          .then(({ data }) => {
            if (this.ownerKey !== ownerKey) return;
            if (!data.error) {
              NotificationService.showSuccessAlert(
                null,
                this.$t("transportation_boxes.updated"),
              );
              this.dialog = false;
              this.refresh();
            } else {
              NotificationService.showErrorAlert(null, data.error_msg);
            }
          })
          .catch((error) => NotificationService.showLaravelError(error))
          .finally(() => (this.busy = false));
      } else {
        const url = this.isVendor
          ? this.API.POST_MY_VENDOR_BOXES_ADD(this.ownerId)
          : this.API.POST_SHOP_BOXES_ADD(this.ownerId);

        axios
          .post(url, payload)
          .then(({ data }) => {
            if (this.ownerKey !== ownerKey) return;
            if (!data.error) {
              NotificationService.showSuccessAlert(
                null,
                this.$t("transportation_boxes.created"),
              );
              this.dialog = false;
              this.refresh();
            } else {
              NotificationService.showErrorAlert(null, data.error_msg);
            }
          })
          .catch((error) => NotificationService.showLaravelError(error))
          .finally(() => (this.busy = false));
      }
    },

    // -------------------- Duplicate (modern) --------------------
    copyName(box: any): string {
      return String(
        this.$t("transportation_boxes.list.copy_name", { name: box.name }),
      ).slice(0, 255);
    },

    duplicateBox(box: any) {
      if (!this.canManageBoxes || this.busy || !box?.id) return;
      this.busy = true;
      this.busy_duplicate = box.id;
      const ownerKey = this.ownerKey;

      const url = this.isVendor
        ? this.API.POST_MY_VENDOR_BOXES_ADD(this.ownerId)
        : this.API.POST_SHOP_BOXES_ADD(this.ownerId);

      return axios
        .post(url, {
          name: this.copyName(box),
          length: box.length,
          width: box.width,
          height: box.height,
          weight: box.weight,
        })
        .then(({ data }) => {
          if (this.ownerKey !== ownerKey) return;
          if (!data.error) {
            NotificationService.showSuccessAlert(
              null,
              this.$t("transportation_boxes.list.duplicated"),
            );
            this.refresh();
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => NotificationService.showLaravelError(error))
        .finally(() => {
          this.busy = false;
          this.busy_duplicate = null;
        });
    },

    // -------------------- Delete --------------------
    removeBox(box: any) {
      if (!this.canManageBoxes || this.busy || !box?.id) return;
      const ownerKey = this.ownerKey;
      const boxId = String(box.id);
      let confirmed = false;
      const remove = () => {
        // Confirmation can outlive its owner context or the user's write access.
        if (
          confirmed ||
          !this.canManageBoxes ||
          this.busy ||
          this.ownerKey !== ownerKey
        )
          return;
        confirmed = true;
        this.busy = true;

        const url = this.isVendor
          ? this.API.DELETE_MY_VENDOR_BOX(this.ownerId, boxId)
          : this.API.DELETE_SHOP_BOX(this.ownerId, boxId);

        return axios
          .delete(url)
          .then(({ data }) => {
            if (this.ownerKey !== ownerKey) return;
            if (!data.error) {
              NotificationService.showSuccessAlert(
                null,
                this.$t("transportation_boxes.deleted"),
              );
              this.refresh();
            } else {
              NotificationService.showErrorAlert(null, data.error_msg);
            }
          })
          .catch((error) => NotificationService.showLaravelError(error))
          .finally(() => {
            this.busy = false;
            // A used confirmation closes; deleting again starts from the menu.
            if (this.delete_action === remove) this.delete_dialog = false;
          });
      };
      if (!this.modern) return remove();
      this.delete_target = box;
      this.delete_action = remove;
      this.delete_dialog = true;
    },

    confirmDelete() {
      return this.delete_action?.();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-boxes-list--modern {
  .b-boxes-list__title {
    font-size: 21px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.25px;
  }
  .sd-modern-subtitle {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 1.45;
  }

  // Sizes at a glance: every package on one scale, standing on a shared floor.
  .b-boxes-list__sizes {
    padding: 16px 20px 12px;
  }
  .b-boxes-list__sizes-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    h2 {
      margin: 0;
      color: rgb(var(--v-theme-on-surface));
      font-weight: 500;
    }
    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  .b-boxes-list__lineup {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    margin: 8px 0 0;
    padding: 0 0 2px;
    overflow-x: auto;
    list-style: none;
    scrollbar-width: none;
    li {
      flex: none;
    }
  }
  .b-boxes-list__lineup-item {
    display: grid;
    justify-items: center;
    gap: 6px;
    min-width: 128px;
    padding: 10px 10px 8px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: center;
  }
  button.b-boxes-list__lineup-item {
    cursor: pointer;
    &:hover {
      background: var(--sd-modern-inset);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: -2px;
    }
  }
  .b-boxes-list__lineup-art {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    min-width: 108px;
    height: 128px;
    border-block-end: 1px dashed
      var(--sd-modern-border-strong, rgba(22, 24, 29, 0.18));
  }
  .b-boxes-list__lineup-name {
    max-width: 132px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    line-height: 16px;
    font-weight: 600;
  }
  .b-boxes-list__lineup-size {
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 16px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .b-boxes-list__missing {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    margin-block-start: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
  }
  .b-boxes-list__missing-icon {
    color: #b26a00;
  }
  .b-boxes-list__missing-text {
    flex: 1 1 280px;
    min-width: 0;
    font-size: 13px;
    line-height: 19px;
    b {
      font-weight: 600;
    }
  }
  .v-locale--is-rtl & :deep(.b-boxes-list__missing-action .v-btn__append) {
    transform: scaleX(-1);
  }

  // List
  .b-boxes-list__widget {
    padding: 0;
    overflow: visible;
  }
  :deep(.sd-modern-data-table > .v-table__wrapper) {
    overflow: visible;
  }
  .b-boxes-list__toolbar.sd-modern-list-toolbar {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin: 0;
    padding: 12px 14px 12px 22px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  .b-boxes-list__count {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
    font-size: 14px;
    line-height: 20px;
    font-weight: 600;
    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      font-weight: 400;
      font-variant-numeric: tabular-nums;
    }
  }
  .b-boxes-list__search {
    flex: 0 1 280px;
    min-width: 180px;
  }
  :deep(.b-boxes-list__toolbar .v-field__input) {
    font-size: 12px;
  }
  .b-boxes-list__table :deep(td) {
    padding-block: 10px !important;
    vertical-align: middle;
  }

  .b-boxes-list__package {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 200px;
  }
  .b-boxes-list__tile {
    flex: none;
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
  }
  .b-boxes-list__identity {
    display: grid;
    justify-items: start;
    gap: 2px;
    min-width: 0;
  }
  .b-boxes-list__name {
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .b-boxes-list__note {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
    font-variant-numeric: tabular-nums;
  }
  .b-boxes-list__size,
  .b-boxes-list__weight {
    display: block;
    font-size: 13px;
    line-height: 19px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .b-boxes-list__not-set {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 19px;
    cursor: help;
  }
  .b-boxes-list__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #e08a00;
  }
  .b-boxes-list__actions {
    display: flex !important;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: nowrap;
    gap: 8px;
    white-space: nowrap;
  }
  .b-boxes-list__footer {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding: 12px 18px;
  }

  .b-boxes-list__no-results {
    padding: 36px 22px;
    text-align: center;
    p {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
    }
    small {
      color: var(--sd-modern-muted);
      font-size: 13px;
    }
  }
  .b-boxes-list__empty {
    display: grid;
    justify-items: center;
    padding: 40px clamp(20px, 4vw, 48px) 36px;
    text-align: center;
    h2 {
      margin: 20px 0 0;
      font-size: 17px;
      line-height: 24px;
      font-weight: 600;
    }
    > p {
      max-width: 460px;
      margin: 6px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 19px;
    }
  }
  .b-boxes-list__empty-art {
    display: flex;
    align-items: flex-end;
    gap: 14px;
    padding: 0 10px;
    border-block-end: 1px dashed
      var(--sd-modern-border-strong, rgba(22, 24, 29, 0.18));
  }
  .b-boxes-list__steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px 28px;
    width: min(820px, 100%);
    margin: 28px 0 0;
    padding: 20px 0 0;
    list-style: none;
    text-align: start;
    border-block-start: 1px solid var(--sd-modern-border);
    li {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
    }
    b {
      display: block;
      font-size: 13px;
      line-height: 19px;
      font-weight: 600;
    }
    small {
      display: block;
      margin-block-start: 2px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
  .b-boxes-list__step-number {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--sd-modern-inset);
    font-size: 12px;
    font-weight: 600;
  }
}

.b-boxes-list-form--modern {
  .b-boxes-list-form__title {
    padding: 20px 24px 4px;
    font-size: 19px;
    font-weight: 600;
    line-height: 1.4;
    white-space: normal;
  }
  .b-boxes-list-form__body {
    padding: 12px 24px 20px;
    font-size: var(--sd-modern-font-body, 14px);
  }
  .b-boxes-list-form__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 236px;
    gap: 24px;
  }
  .b-boxes-list-form__fields {
    display: grid;
    // A fixed track: the suggestion chips scroll instead of widening the column.
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 18px;
    min-width: 0;
    > * {
      min-width: 0;
    }
  }
  .b-boxes-list-form__suggestions {
    margin-block-start: 6px;
  }
  .b-boxes-list-form__size {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    legend {
      padding: 0;
      color: rgb(var(--v-theme-on-surface));
      font-weight: 500;
    }
    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  .b-boxes-list-form__dims {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin-block-start: 8px;
  }
  .b-boxes-list-form__weight {
    max-width: 220px;
    p {
      margin: 4px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  .b-boxes-list-form__preview {
    display: grid;
    align-self: start;
    gap: 10px;
    min-width: 0;
    padding: 14px 14px 16px;
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }
  .b-boxes-list-form__preview-art {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 176px;
    span {
      max-width: 170px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
      text-align: center;
    }
  }
  .b-boxes-list-form__volume {
    text-align: center;
    b {
      display: block;
      font-size: 15px;
      line-height: 22px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 16px;
    }
  }
  .b-boxes-list-form__rank {
    padding-block-start: 10px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  .b-boxes-list-form__rank-title {
    color: var(--sd-modern-muted);
    font-size: 10px;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }
  .b-boxes-list-form__rank-bar {
    position: relative;
    height: 14px;
    margin: 8px 4px 6px;
    &::before {
      content: "";
      position: absolute;
      inset-inline: 0;
      top: 6px;
      height: 2px;
      border-radius: 2px;
      background: var(--sd-modern-border-strong, #e2e4e8);
    }
  }
  .b-boxes-list-form__rank-mark {
    position: absolute;
    top: 3px;
    width: 8px;
    height: 8px;
    margin-inline-start: -4px;
    border-radius: 50%;
    background: #a3a8b1;
  }
  .b-boxes-list-form__rank-me {
    position: absolute;
    top: 0;
    width: 14px;
    height: 14px;
    margin-inline-start: -7px;
    box-sizing: border-box;
    border: 3px solid rgb(var(--v-theme-primary));
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
  }
  .b-boxes-list-form__rank-text {
    font-size: 12px;
    line-height: 17px;
  }
  .b-boxes-list-form__actions {
    padding: 12px 16px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
}

// The delete dialog is teleported, so it is styled by its own root class.
.b-boxes-list-delete {
  padding: 22px 24px 18px !important;
  h2 {
    margin: 0;
    font-size: 17px;
    line-height: 24px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  p {
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 19px;
  }
  .b-boxes-list-delete__size {
    margin-block-start: 2px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
    font-variant-numeric: tabular-nums;
  }
}
.b-boxes-list-delete__head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}
.b-boxes-list-delete__tile {
  flex: none;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: var(--sd-modern-inset);
}
.b-boxes-list-delete__actions {
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  margin-block-start: 20px;
}

@media (max-width: 959px) {
  .b-boxes-list--modern {
    .b-boxes-list__steps {
      grid-template-columns: minmax(0, 1fr);
    }
    // Native mobile rows give each value only the space beside its label.
    .b-boxes-list__package {
      min-width: 0;
    }
    .b-boxes-list__identity {
      justify-items: end;
      text-align: end;
    }
  }
}
@media (max-width: 599px) {
  .b-boxes-list--modern {
    .b-boxes-list__title {
      font-size: 19px;
    }
    .b-boxes-list__sizes {
      padding-inline: 14px;
    }
    .b-boxes-list__toolbar.sd-modern-list-toolbar {
      padding-inline: 14px;
    }
    .b-boxes-list__search {
      flex-basis: 100%;
    }
    :deep(.b-boxes-list__toolbar .v-field__input) {
      font-size: 16px;
    }
  }
  .b-boxes-list-form--modern {
    .b-boxes-list-form__title {
      padding-inline: 16px;
    }
    .b-boxes-list-form__body {
      padding-inline: 16px;
    }
    .b-boxes-list-form__grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .b-boxes-list-form__dims {
      gap: 10px;
    }
    .b-boxes-list-form__actions {
      padding-inline: 8px;
    }
  }
}
</style>
