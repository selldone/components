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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div
    class="b--valuation-form-structure-row"
    :class="{ 'b--valuation-form-structure-row--modern': modern }"
  >
    <v-row v-if="!modern" align="center" class="py-1" no-gutters>
      <v-icon class="handle cursor-move" title="Drag and move">
        unfold_more
      </v-icon>
      <v-icon class="mx-1">{{ getType(element.type).icon }}</v-icon>
      <b class="mx-1 small">{{ element.title }}</b>
      <span class="mx-1 small">/ {{ $t(getType(element.type).title) }}</span>
      <v-spacer></v-spacer>

      <v-btn
        class="mx-2"
        :class="{ 'rotate-180': !local_collapse }"
        :title="$t('global.actions.delete')"
        :aria-label="
          $t(
            local_collapse
              ? 'valuation_add.structure.expand_action'
              : 'valuation_add.structure.collapse_action',
          )
        "
        color="#fff"
        icon
        size="small"
        variant="text"
        @click="local_collapse = !local_collapse"
      >
        <v-icon size="20">arrow_drop_down</v-icon>
      </v-btn>
      <u-button-circle
        :title="$t('global.actions.delete')"
        icon="close"
        @click="$emit('remove')"
      />
    </v-row>
    <v-expand-transition>
      <div v-if="modern || !local_collapse">
        <div class="b--valuation-item">
          <!-- ████████████████████████ General Attributes ████████████████████████ -->

          <div :class="{ 'b--valuation-labeled-field': modern }">
            <label v-if="modern" :for="`valuation-field-customer-label-${$.uid}`">
              {{ $t('valuation_add.modern.field_customer_label') }}
            </label>
            <v-text-field
              :id="modern ? `valuation-field-customer-label-${$.uid}` : undefined"
              v-model="element.title"
              :class="{ 'b--valuation-row-customer-label': modern }"
              :label="modern ? undefined : $t('global.form_builder.title_input')"
              :density="modern ? 'compact' : undefined"
              :rules="[GlobalRules.required()]"
              color="primary"
              messages=" "
              persistent-placeholder
              :placeholder="
                modern
                  ? $t('valuation_add.modern.field_customer_label_example')
                  : 'Public label. Ex: Name, Prefer state, Description, ...'
              "
              :variant="modern ? 'outlined' : 'underlined'"
              @blur="generateFieldName()"
            >
              <template v-if="modern" #append-inner>
                <v-btn
                  class="sd-modern-icon-button sd-modern-input-action b--valuation-row-settings-toggle"
                  type="button"
                  icon
                  variant="text"
                  :aria-label="$t('valuation_add.modern.field_settings')"
                  :aria-expanded="field_settings_open"
                  :aria-controls="`valuation-field-settings-${$.uid}`"
                  @click.stop="field_settings_open = !field_settings_open"
                >
                  <Settings2 :size="16" aria-hidden="true" />
                  <v-tooltip
                    activator="parent"
                    location="top"
                    open-on-focus
                    content-class="sd-modern-tooltip text-start"
                    :text="$t('valuation_add.modern.field_settings')"
                  />
                </v-btn>
              </template>
              <template #message>
                <u-smart-suggestion
                  :samples="$tm('suggestions.valuation.structure.title')"
                  :modern="modern"
                  :preview-count="2"
                  :more-label="modern ? $t('valuation_add.modern.field_label_suggestions') : undefined"
                  @select="
                    (v) => {
                      element.title = v;
                      generateFieldName(!modern);
                    }
                  "
                />
              </template>
            </v-text-field>
            <component
              :is="modern ? 'details' : 'div'"
              :id="modern ? `valuation-field-settings-${$.uid}` : undefined"
              :class="{ 'b--valuation-row-settings': modern }"
              :open="modern ? field_settings_open : undefined"
              @toggle.self="field_settings_open = $event.target.open"
            >
              <summary v-if="modern" hidden>{{ $t("valuation_add.modern.field_settings") }}</summary>
              <div :class="{ 'b--valuation-row-settings__content': modern }">
                <div v-if="hasPlaceholder" :class="{ 'b--valuation-labeled-field': modern }">
                  <label v-if="modern" :for="`valuation-field-placeholder-${$.uid}`">
                    {{ $t('global.form_builder.placeholder_input') }}
                  </label>
                  <v-text-field
                    :id="modern ? `valuation-field-placeholder-${$.uid}` : undefined"
                    v-model="element.placeholder"
                    :label="modern ? undefined : $t('global.form_builder.placeholder_input')"
                    :density="modern ? 'compact' : undefined"
                    :hide-details="modern ? 'auto' : undefined"
                    color="primary"
                    :placeholder="modern ? $t('valuation_add.modern.field_placeholder_example') : 'Ex: Select an item...'"
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                </div>
                <div :class="{ 'b--valuation-labeled-field b--valuation-internal-name': modern, 'b--valuation-settings-full': modern && !hasPlaceholder }">
                  <label v-if="modern" :for="`valuation-field-internal-name-${$.uid}`">
                    {{ $t('valuation_add.modern.field_internal_name') }}
                  </label>
                  <v-text-field
                    :id="modern ? `valuation-field-internal-name-${$.uid}` : undefined"
                    v-model="element.name"
                    :append-inner-icon="modern ? undefined : lock_name ? 'lock_open' : 'lock'"
                    :density="modern ? 'compact' : undefined"
                    :disabled="!modern && lock_name"
                    :readonly="modern && lock_name"
                    :label="modern ? undefined : $t('global.form_builder.name_input')"
                    :rules="[GlobalRules.counter(32), GlobalRules.required()]"
                    color="primary"
                    :counter="modern && lock_name ? false : 32"
                    :hint="modern ? $t('valuation_add.modern.field_internal_name_hint') : 'Unique name for the system.'"
                    :hide-details="modern ? 'auto' : undefined"
                    persistent-placeholder
                    :placeholder="modern ? 'field_name' : 'Ex: name, state, desc, ...'"
                    :variant="modern ? 'outlined' : 'underlined'"
                    @click:append-inner="lock_name = !lock_name"
                  >
                    <template v-if="modern" #append-inner>
                      <v-btn
                        class="sd-modern-icon-button sd-modern-input-action b--valuation-row-name-lock"
                        type="button"
                        icon
                        variant="text"
                        :aria-label="nameLockAction"
                        :aria-pressed="lock_name"
                        @click.stop="lock_name = !lock_name"
                      >
                        <LockKeyhole v-if="lock_name" :size="16" aria-hidden="true" />
                        <LockKeyholeOpen v-else :size="16" aria-hidden="true" />
                        <v-tooltip
                          activator="parent"
                          location="top"
                          open-on-focus
                          content-class="sd-modern-tooltip text-start"
                          :text="nameLockAction"
                        />
                      </v-btn>
                    </template>
                  </v-text-field>
                </div>

                <template v-if="element.type === 'switch'">
                  <hr v-if="!modern" />
                  <v-text-field
                    v-model="element.true_title"
                    :density="modern ? 'comfortable' : undefined"
                    append-inner-icon="check_circle_outline"
                    color="primary"
                    label="True value title"
                    persistent-placeholder
                    placeholder="Ex: Active, On, Yes, ..."
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                  <v-text-field
                    v-model="element.true_desc"
                    :density="modern ? 'comfortable' : undefined"
                    append-inner-icon="check_circle_outline"
                    color="primary"
                    label="True value description"
                    persistent-placeholder
                    placeholder="Ex: I want to..."
                    :variant="modern ? 'outlined' : 'underlined'"
                  />

                  <v-text-field
                    v-model="element.false_title"
                    :density="modern ? 'comfortable' : undefined"
                    append-inner-icon="highlight_off"
                    color="primary"
                    label="False value title"
                    persistent-placeholder
                    placeholder="Ex: Inactive, Off, No, ..."
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                  <v-text-field
                    v-model="element.false_desc"
                    :density="modern ? 'comfortable' : undefined"
                    append-inner-icon="highlight_off"
                    color="primary"
                    label="False value description"
                    persistent-placeholder
                    placeholder="Ex: I don't want to..."
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                  <hr v-if="!modern" />
                </template>

                <!-- ████████████████████████ Defaults ████████████████████████ -->
                <u-smart-switch
                  v-if="element.type === 'switch'"
                  v-model="element.default"
                  :class="{ 'sd-modern-smart-select b--valuation-settings-full': modern }"
                  :label="$t('global.form_builder.default')"
                  border
                  false-icon="close"
                  false-title="False"
                  true-icon="check"
                  true-title="True"
                />

                <!-- ████████████████████████ Number ████████████████████████ -->
                <u-smart-switch
                  v-if="element.type === 'number'"
                  v-model="element.decimal"
                  :class="{ 'sd-modern-smart-select b--valuation-settings-full': modern }"
                  border
                  false-description="Ex. 10, 15, 18, ..."
                  false-title="Integer"
                  true-description="Ex. 12.5, 18.30, ... (Two floating digits are permitted!)"
                  true-title="Decimal"
                />
              </div>
            </component>
          </div>

          <!-- ████████████████████████ Customer choices ████████████████████████ -->
          <div
            v-if="element.type === 'select' || element.type === 'switch'"
            :class="{ 'b--valuation-row-choices': modern }"
          >
            <v-combobox
              v-if="!modern && element.type === 'select'"
              v-model="element.selects"
              :items="[]"
              :label="$t('global.form_builder.value_input')"
              :messages="$t('global.form_builder.value_input_message')"
              :rules="[GlobalRules.required()]"
              chips
              clearable
              closable-chips
              multiple
              variant="underlined"
              @update:model-value="$forceUpdate()"
            >
              <template v-slot:chip="{ internalItem: item, props }">
                <v-chip v-bind="props">
                  {{ item.raw }}
                </v-chip>
              </template>
            </v-combobox>

            <div
              v-if="modern || optionImageChoices.length"
              class="b--valuation-row-option-images"
              role="group"
              :aria-labelledby="`valuation-option-images-${$.uid}`"
            >
              <p :id="`valuation-option-images-${$.uid}`" class="mb-1 font-weight-medium">
                {{ $t(modern ? 'global.commons.options' : 'valuation_add.option_images.title') }}
              </p>
              <p v-if="optionImageChoices.length" class="mb-2 text-medium-emphasis">
                {{ $t("valuation_add.option_images.hint") }}
              </p>
              <input
                ref="option_image_input"
                class="d-none"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                @change="selectOptionImage"
              />
              <component
                :is="modern ? 'table' : 'div'"
                v-if="optionImageChoices.length"
                :class="{ 'b--valuation-row-option-table': modern }"
                :aria-labelledby="modern ? `valuation-option-images-${$.uid}` : undefined"
              >
                <thead v-if="modern">
                  <tr>
                    <th scope="col">{{ $t('valuation_add.modern.field_option_column') }}</th>
                    <th scope="col" class="b--valuation-row-option-table__photo-header">{{ $t('global.commons.image') }}</th>
                    <th v-if="element.type === 'select'" scope="col" class="b--valuation-row-option-table__actions-header"><span class="d-sr-only">{{ $t('global.commons.actions') }}</span></th>
                  </tr>
                </thead>
                <component :is="modern ? 'tbody' : 'div'">
                  <component
                    :is="modern ? 'tr' : 'div'"
                    v-for="(choice, choiceIndex) in optionImageChoices"
                    :key="choice.value"
                    class="b--valuation-row-option-image"
                  >
                    <component
                      :is="modern ? 'th' : 'span'"
                      :scope="modern ? 'row' : undefined"
                      :id="`valuation-option-${$.uid}-${choiceIndex}`"
                      class="b--valuation-row-option-image__title"
                    >{{ choice.title }}</component>
                    <component :is="modern ? 'td' : 'div'" class="b--valuation-row-option-picture">
                      <div class="b--valuation-row-option-actions">
                        <v-btn
                          class="b--valuation-row-option-image__tile"
                          :class="modern && !choice.preview && !choice.pending ? 'sd-modern-button b--valuation-row-option-image__tile--empty' : 'sd-modern-icon-button'"
                          type="button"
                          :icon="!modern || !!choice.preview || choice.pending"
                          variant="outlined"
                          :aria-label="choice.action"
                          @click="openOptionImagePicker(choice.value)"
                        >
                          <img v-if="choice.preview" :src="choice.preview" alt="" />
                          <ImagePlus v-else-if="modern" :size="16" aria-hidden="true" />
                          <v-icon v-else size="20" aria-hidden="true">add_photo_alternate</v-icon>
                          <span v-if="modern && !choice.preview && !choice.pending" class="b--valuation-row-option-image__tile-label">{{ $t('valuation_add.modern.field_choose_photo') }}</span>
                          <v-tooltip
                            activator="parent"
                            location="top"
                            :open-on-focus="true"
                            content-class="sd-modern-tooltip text-start"
                            :persistent="false"
                          >{{ choice.action }}</v-tooltip>
                        </v-btn>
                        <v-btn
                          v-if="choice.pending || choice.preview"
                          :class="modern ? 'sd-modern-icon-button b--valuation-row-remove-option-image' : 'sd-modern-button sd-modern-button--inline'"
                          :icon="modern"
                          :aria-label="modern ? $t(choice.pending ? 'valuation_add.option_images.discard' : 'valuation_add.option_images.remove') : undefined"
                          :aria-describedby="modern ? `valuation-option-${$.uid}-${choiceIndex}` : undefined"
                          type="button"
                          variant="text"
                          @click="resetOptionImage(choice, $event)"
                        >
                          <template v-if="modern">
                            <Undo2 v-if="choice.pending" :size="16" aria-hidden="true" />
                            <ImageOff v-else :size="16" aria-hidden="true" />
                            <v-tooltip
                              activator="parent"
                              location="top"
                              :open-on-focus="true"
                              content-class="sd-modern-tooltip text-start"
                              :persistent="false"
                            >{{ $t(choice.pending ? 'valuation_add.option_images.discard' : 'valuation_add.option_images.remove') }}</v-tooltip>
                          </template>
                          <template v-else>
                            {{ $t(choice.pending ? 'valuation_add.option_images.discard' : 'valuation_add.option_images.remove') }}
                          </template>
                        </v-btn>
                      </div>
                    </component>
                    <td v-if="modern && element.type === 'select'">
                      <v-btn
                        class="sd-modern-icon-button b--valuation-row-remove-option"
                        :aria-label="$t('valuation_add.modern.field_remove_option', { option: choice.title })"
                        type="button"
                        variant="text"
                        icon
                        @click="removeOption(choice.value)"
                      >
                        <Trash2 :size="16" aria-hidden="true" />
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :open-on-focus="true"
                          content-class="sd-modern-tooltip text-start"
                          :persistent="false"
                        >{{ $t('valuation_add.modern.field_remove_option', { option: choice.title }) }}</v-tooltip>
                      </v-btn>
                    </td>
                  </component>
                </component>
              </component>
              <div
                v-if="modern && element.type === 'select'"
                class="b--valuation-row-new-option"
                @focusout="(event) => { if (!event.currentTarget.contains(event.relatedTarget)) addOption(); }"
              >
                <v-text-field
                  ref="new_option_input"
                  v-model="new_option"
                  :label="$t('valuation_add.modern.field_new_option')"
                  :messages="$t('valuation_add.modern.field_options_hint')"
                  :rules="[GlobalRules.required()]"
                  :validation-value="element.selects?.length || 0"
                  density="comfortable"
                  variant="outlined"
                  @keydown.enter="addOptionOnEnter"
                />
                <v-btn
                  class="sd-modern-button b--valuation-row-add-option"
                  :disabled="!canAddOption"
                  type="button"
                  variant="outlined"
                  @click="addOption(true)"
                >
                  <Plus class="me-1" :size="16" aria-hidden="true" />
                  {{ $t('global.actions.add') }}
                </v-btn>
              </div>
            </div>
          </div>

          <!-- ████████████████████████ Pricing ████████████████████████ -->
          <component
            :is="modern ? 'details' : 'div'"
            v-if="['select', 'switch', 'number'].includes(element.type) || (!modern && element.pricing)"
            :class="{ 'b--valuation-row-disclosure b--valuation-row-price-settings': modern }"
          >
            <summary v-if="modern">
              <Calculator :size="16" aria-hidden="true" />
              <span>{{ $t("valuation_add.modern.field_price_effect") }}</span>
              <span class="b--valuation-row-price-settings__status">{{ priceSummary }}</span>
              <ChevronDown
                class="b--valuation-row-disclosure__chevron"
                :size="16"
                aria-hidden="true"
              />
            </summary>
            <div :class="{ 'b--valuation-row-price-settings__content': modern }">
              <div v-if="modern" class="b--valuation-labeled-field b--valuation-price-mode">
                <label :for="`valuation-calculation-type-${$.uid}`">
                  {{ $t('valuation_add.modern.field_calculation_type') }}
                </label>
                <v-select
                  :id="`valuation-calculation-type-${$.uid}`"
                  :items="calculationModes"
                  :model-value="priceMode"
                  class="b--valuation-row-calculation-mode"
                  density="compact"
                  hide-details
                  variant="outlined"
                  @update:model-value="setPriceMode"
                />
              </div>
              <u-smart-switch
                v-else-if="['select', 'switch', 'number'].includes(element.type)"
                v-model="element.pricing"
                :false-title="$t('global.actions.no')"
                :force-show-all="false"
                :true-title="$t('global.actions.yes')"
                border
                class="my-3"
                false-description="It has no effect on the price."
                false-gray
                label="Valuation"
                true-description="It affects the price calculation."
                true-icon="functions"
              ></u-smart-switch>

              <!-- ▅▅▅▅▅▅▅▅▅ Pricing > Enable ▅▅▅▅▅▅▅▅▅ -->
              <v-expand-transition>
                <div v-if="element.pricing">
                  <!-- ▅▅▅▅▅▅▅▅▅ Pricing > select / switch ▅▅▅▅▅▅▅▅▅ -->

                  <template
                    v-if="element.type === 'select' || element.type === 'switch'"
                  >
                    <u-smart-switch
                      v-if="!modern"
                      v-model="element.sum"
                      border
                      class="my-3"
                      false-description="Primary product cost multiplied by a constant. For example, to increase the price by 15%, it should be 1.15"
                      false-icon="close"
                      false-title="Multiplication"
                      label="Pricing formula"
                      true-description="Add a constant value to the primary product pricing."
                      true-icon="add"
                      true-title="Sum"
                      @change="(sum) => setAction(element, sum)"
                    >
                    </u-smart-switch>

                    <v-table :class="{ 'b--valuation-row-pricing sd-modern-table sd-modern-table--dense': modern }">
                      <template v-slot:default>
                        <thead>
                          <tr>
                            <th scope="col">
                              {{
                                modern
                                  ? $t("valuation_add.modern.field_option_column")
                                  : "Option"
                              }}
                            </th>
                            <th scope="col" :class="modern ? 'b--valuation-row-pricing__value-column' : 'text-center'">
                              {{
                                modern
                                  ? $t(
                                      element.sum
                                        ? "global.commons.amount"
                                        : "valuation_add.modern.field_multiplier",
                                    )
                                  : "Value"
                              }}
                            </th>
                            <th scope="col" :class="{ 'b--valuation-row-pricing__sample-column': modern }">
                              {{ modern ? $t("valuation_add.modern.field_sample_price") : "Price" }}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr
                            v-for="select in element.type === 'select'
                              ? element.selects
                              : ['true', 'false']"
                            :key="select"
                          >
                            <th v-if="modern" scope="row">{{ priceChoiceLabel(select) }}</th>
                            <td v-else>{{ select }}</td>
                            <td>
                              <!-- Sum mode -->
                              <u-price-input
                                v-if="element.sum"
                                v-model="element.lookup[select]"
                                :currency="sampleProduct.currency"
                                :dark="modern && $vuetify.theme.current.dark"
                                :variant="modern ? 'outlined' : undefined"
                                :aria-label="modern ? $t('valuation_add.modern.field_price_option_amount', { option: priceChoiceLabel(select) }) : undefined"
                                allow-negative
                                :class="
                                  modern
                                    ? 'b--valuation-row-value'
                                    : 'strong-field center-input'
                                "
                                dense
                                :flat="!modern"
                                hide-details
                                :solo="!modern"
                                @update:model-value="$forceUpdate()"
                              ></u-price-input>
                              <!-- Multiply mode -->
                              <u-number-input
                                v-else
                                v-model="element.lookup[select]"
                                :decimal="2"
                                :min="0"
                                :step="0.1"
                                :dark="modern && $vuetify.theme.current.dark"
                                :variant="modern ? 'outlined' : undefined"
                                :suffix="modern ? '×' : undefined"
                                :aria-label="modern ? $t('valuation_add.modern.field_price_option_multiplier', { option: priceChoiceLabel(select) }) : undefined"
                                :class="
                                  modern
                                    ? 'b--valuation-row-value b--valuation-row-number-value'
                                    : 'strong-field center-input'
                                "
                                dense
                                :flat="!modern"
                                hide-details
                                :solo="!modern"
                                @update:model-value="$forceUpdate()"
                              ></u-number-input>
                            </td>
                            <td :class="{ 'b--valuation-row-pricing__sample': modern }">
                              <u-price
                                :amount="
                                  modern
                                    ? samplePriceFor(element.type === 'switch' ? select === 'true' : select)
                                    : element.sum
                                      ? sampleProduct.price + (element.lookup[select] || 0)
                                      : sampleProduct.price * element.lookup[select]
                                "
                                :currency="sampleProduct.currency"
                              />
                            </td>
                          </tr>
                        </tbody>
                      </template>
                    </v-table>
                  </template>

                  <!-- ▅▅▅▅▅▅▅▅▅ Pricing > Number ▅▅▅▅▅▅▅▅▅ -->

                  <template v-if="element.type === 'number'">
                    <div :class="{ 'b--valuation-price-unit': modern }">
                      <label v-if="modern" :for="`valuation-amount-per-unit-${$.uid}`">
                        {{ $t('valuation_add.modern.field_amount_per_unit') }}
                      </label>
                      <u-number-input
                        :id="modern ? `valuation-amount-per-unit-${$.uid}` : undefined"
                        v-model="element.factor"
                        :decimal="5"
                        :min="0"
                        :step="0.1"
                        :class="
                          modern
                            ? 'b--valuation-row-value b--valuation-row-number-value'
                            : 'strong-field center-input'
                        "
                        :dark="modern && $vuetify.theme.current.dark"
                        :dense="modern"
                        hide-details
                        :label="modern ? undefined : 'Input factor'"
                        :messages="modern ? undefined : 'Add user input value * Input factor to the price.'"
                        :variant="modern ? 'outlined' : 'underlined'"
                        @update:model-value="$forceUpdate()"
                      />
                    </div>

                    <div v-if="modern" class="b--valuation-price-unit-samples">
                      <span v-for="units in [1, 10]" :key="units">
                        {{ $t('valuation_add.modern.field_sample_for_units', { count: $n(units) }) }}
                        <u-price :amount="samplePriceFor(units)" :currency="sampleProduct.currency" />
                      </span>
                    </div>
                    <div v-else>
                      <v-list-subheader>Some calculated example</v-list-subheader>
                      <v-list-subheader class="pa-1">
                        If user enter <b>1</b>:
                        <u-price
                          :amount="
                            sampleProduct.price +
                            (element.factor ? element.factor : 0) * 1
                          "
                          :currency="sampleProduct.currency"
                          class="mx-2"
                        ></u-price>
                      </v-list-subheader>
                      <v-list-subheader class="pa-1">
                        If user enter <b>10</b>:
                        <u-price
                          :amount="
                            sampleProduct.price +
                            (element.factor ? element.factor : 0) * 10
                          "
                          :currency="sampleProduct.currency"
                          class="mx-2"
                        ></u-price>
                      </v-list-subheader>
                    </div>
                  </template>
                </div>
              </v-expand-transition>
            </div>
          </component>

        </div>
      </div>
    </v-expand-transition>
  </div>
</template>

<script lang="ts">
import {
  Calculator,
  ChevronDown,
  ImageOff,
  ImagePlus,
  LockKeyhole,
  LockKeyholeOpen,
  Plus,
  Settings2,
  Trash2,
  Undo2,
} from "@lucide/vue";
import USmartSwitch from "../../../../../ui/smart/switch/USmartSwitch.vue";
import UNumberInput from "../../../../../ui/number/input/UNumberInput.vue";
import UPriceInput from "../../../../../ui/price/input/UPriceInput.vue";
import USmartSuggestion from "../../../../../ui/smart/suggestion/USmartSuggestion.vue";
import { ValuationStructureItemType } from "../../../ValuationStructureItemType.ts";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import { PriceHelper } from "@selldone/core-js/helper/price/PriceHelper.ts";
import type { Valuation } from "@selldone/core-js/models/shop/accounting/valuation/valuation.model.ts";
import { getValuationChoiceImage } from "../../../../../storefront/product/section/valuation/getValuationChoiceImage";

export default {
  name: "BValuationFormStructureRow",
  components: {
    Calculator,
    ChevronDown,
    ImageOff,
    ImagePlus,
    LockKeyhole,
    LockKeyholeOpen,
    Plus,
    Settings2,
    Trash2,
    Undo2,
    USmartSuggestion,
    UPriceInput,
    UNumberInput,
    USmartSwitch,
  },
  emits: ["remove", "change-option-image"],
  props: {
    element: {
      required: true,
      type: Object,
    },

    collapse: Boolean.prototype,
    modern: { type: Boolean, default: false },
    optionImageDrafts: Map,

    sampleProduct: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    types: ValuationStructureItemType,
    lock_name: true,
    field_settings_open: false,
    local_collapse: false,
    active_image_option: null,
    new_option: "",
  }),

  computed: {
    hasPlaceholder() {
      return !this.element.type || ["select", "text", "file"].includes(this.element.type);
    },
    nameLockAction() {
      return this.$t(this.lock_name
        ? "valuation_add.modern.field_unlock_name"
        : "valuation_add.modern.field_lock_name");
    },
    selectOptions() {
      return Array.isArray(this.element.selects) ? this.element.selects : [];
    },
    canAddOption() {
      const option = this.new_option.trim();
      return !!option && !this.selectOptions.some((value) => String(value) === option);
    },
    optionImageChoices() {
      const { type, true_title, false_title } = this.element;
      let options = [];
      if (type === "select") {
        const values = this.selectOptions
          .filter((value) => typeof value === "string" || typeof value === "number")
          .map(String);
        options = [...new Set(values)].map((value) => ({ value, title: value }));
      } else if (type === "switch") {
        options = [
          { value: "true", title: true_title || this.$t("global.actions.yes") },
          { value: "false", title: false_title || this.$t("global.actions.no") },
        ];
      }
      return options.map(({ value, title }) => {
        const draft = this.optionImageDrafts?.get(value);
        const preview = draft ? draft.preview : getValuationChoiceImage(this.element, value);
        const action = this.$t(
          preview ? "valuation_add.option_images.change" : "valuation_add.option_images.choose",
          { option: title },
        );
        return { value, title, preview, action, pending: !!draft };
      });
    },
    calculationModes() {
      const modes = [
        { value: "none", title: this.$t("valuation_add.modern.field_no_price_effect") },
        { value: "add", title: this.$t("valuation_add.modern.field_adds_to_price") },
      ];
      if (this.element.type !== "number") {
        modes.push({ value: "multiply", title: this.$t("valuation_add.modern.field_multiplies_price") });
      }
      return modes;
    },
    priceMode() {
      if (!this.element.pricing) return "none";
      return this.element.type === "number" || this.element.sum ? "add" : "multiply";
    },
    priceSummary() {
      return this.calculationModes.find((mode) => mode.value === this.priceMode)?.title;
    },
  },

  watch: {
    collapse() {
      this.local_collapse = this.collapse;
    },
  },
  created() {
    this.local_collapse = this.collapse;
  },
  methods: {
    setPriceMode(mode: string) {
      if (mode === "none") {
        this.element.pricing = false;
        return;
      }
      if (mode !== "add" && (mode !== "multiply" || this.element.type === "number")) return;

      if (this.element.type !== "number") {
        const sum = mode === "add";
        if (Boolean(this.element.sum) !== sum) this.setAction(this.element, sum);
        this.element.sum = sum;
      }
      this.element.pricing = true;
    },
    priceChoiceLabel(value: string | number) {
      if (this.element.type !== "switch") return value;
      return value === "true"
        ? this.element.true_title || this.$t("global.actions.yes")
        : this.element.false_title || this.$t("global.actions.no");
    },
    samplePriceFor(value: string | number | boolean) {
      return PriceHelper.ApplyValuation(
        { structure: [this.element] } as Valuation,
        { valuation: { [this.element.name]: value } },
        this.sampleProduct.price,
      );
    },
    generateFieldName(overwrite = false) {
      if (this.element.title && (overwrite || !this.element.name)) {
        this.element.name = Slugify.apply(this.element.title.substring(0, 32));
      }
    },
    addOption(focus = false) {
      if (!this.canAddOption) return;
      this.element.selects = [...this.selectOptions, this.new_option.trim()];
      this.new_option = "";
      if (focus) this.$nextTick(() => this.$refs.new_option_input?.focus?.());
    },

    addOptionOnEnter(event) {
      if (event.isComposing) return;
      event.preventDefault();
      this.addOption();
    },

    removeOption(option) {
      this.element.selects = this.selectOptions.filter((value) => String(value) !== option);
      if (this.optionImageDrafts?.has(option)) this.$emit("change-option-image", option, undefined);
      this.$nextTick(() => this.$refs.new_option_input?.focus?.());
    },

    openOptionImagePicker(option) {
      this.active_image_option = option;
      this.$refs.option_image_input.click();
    },

    resetOptionImage(choice, event) {
      const tile = event.currentTarget.closest(".b--valuation-row-option-image")?.querySelector(".b--valuation-row-option-image__tile");
      this.$emit("change-option-image", choice.value, choice.pending ? undefined : null);
      if (this.modern) this.$nextTick(() => tile?.focus());
    },

    selectOptionImage(event) {
      const input = event.target;
      const file = input.files?.[0];
      if (file) this.$emit("change-option-image", this.active_image_option, file);
      input.value = "";
    },

    getType(type) {
      let out = this.types.find((i) => i.value === type);
      return out ? out : this.types[0];
    },

    setAction(item, sum) {
      if (item.type === "select") {
        if (!item.selects) item.selects = [];

        if (!item.lookup || Array.isArray(item.lookup)) item.lookup = {};

        item.selects.forEach((select) => {
          item.lookup[select] = sum ? 0 : 1;
        });
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.b--valuation-row-option-images {
  margin-block: 16px 20px;
  font-size: 13px;
}

.b--valuation-row-option-image {
  &__tile {
    --sd-modern-icon-button-size: 44px;
    width: 44px;
    height: 44px;
    padding: 0;
    overflow: hidden;

    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__title {
    overflow-wrap: anywhere;
  }

}

.b--valuation-form-structure-row {
  position: relative;
  transition: all 0.4s ease-in-out;

  background: #0061e0;
  padding: 6px;
  border-radius: 14px;
  color: #fff;

  .b--valuation-item {
    color: #000;
    background: #fff;
    border-radius: 12px;
    padding: 12px;
    position: relative;
  }
}

.b--valuation-form-structure-row:not(.b--valuation-form-structure-row--modern) {
  .b--valuation-row-option-image {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    padding-block: 4px;

    &__title {
      grid-area: 1 / 2;
    }

    &__tile {
      grid-area: 1 / 1;
    }

    .sd-modern-button {
      grid-area: 1 / 3;
    }

    @media (max-width: 480px) {
      grid-template-columns: 44px minmax(0, 1fr);

      .sd-modern-button {
        grid-area: 2 / 2;
        justify-self: start;
        min-height: 44px;
        white-space: normal;
      }
    }
  }

  .b--valuation-row-option-picture,
  .b--valuation-row-option-actions {
    display: contents;
  }
}

.b--valuation-form-structure-row--modern {
  padding: 0;
  border-radius: 0;
  color: rgb(var(--v-theme-on-surface));
  background: transparent;
  transition: none;

  .b--valuation-item {
    display: grid;
    gap: 16px;
    min-width: 0;
    padding: 14px 0 0;
    border-radius: 0;
    color: rgb(var(--v-theme-on-surface));
    background: rgb(var(--v-theme-surface));
  }

  .b--valuation-row-choices {
    min-width: 0;
  }

  .b--valuation-row-option-images {
    margin: 0;
    --valuation-option-tile: 36px;
  }

  .b--valuation-row-option-table {
    width: 100%;
    margin-block: 8px 0;
    border-collapse: collapse;
    table-layout: fixed;

    th,
    td {
      padding: 6px 8px;
      text-align: start;
      overflow-wrap: anywhere;
    }

    thead th {
      background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), 0.025));
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
      font-size: 12px;
      font-weight: 500;
    }

    tbody tr {
      border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
    }

    tbody th {
      font-weight: 600;
    }

    &__photo-header {
      width: 166px;
    }

    &__actions-header {
      width: calc(var(--valuation-option-tile) + 16px);
    }
  }

  .b--valuation-row-option-image__tile {
    --sd-modern-icon-button-size: var(--valuation-option-tile);
    width: var(--valuation-option-tile);
    height: var(--valuation-option-tile);

    img {
      inset: 4px;
      width: calc(100% - 8px);
      height: calc(100% - 8px);
      border-radius: 4px;
    }

    &--empty {
      width: auto;
      min-width: var(--valuation-option-tile);
      min-height: var(--valuation-option-tile);
      padding-inline: 8px;
      font-size: 12px;

      :deep(.v-btn__content) {
        gap: 5px;
      }
    }
  }

  .b--valuation-row-remove-option,
  .b--valuation-row-remove-option-image {
    --sd-modern-icon-button-size: var(--valuation-option-tile);
  }

  .b--valuation-row-option-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .b--valuation-row-new-option {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 8px;
    margin-block-start: 8px;
  }

  .b--valuation-row-add-option {
    min-height: 44px;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .b--valuation-row-option-images {
      --valuation-option-tile: 44px;
    }
  }

  @media (max-width: 500px) {
    .b--valuation-row-option-table__photo-header {
      width: calc(var(--valuation-option-tile) * 2 + 22px);
    }

    .b--valuation-row-option-image__tile-label {
      display: none;
    }
  }

  .b--valuation-row-disclosure {
    min-width: 0;

    > summary {
      display: grid;
      grid-template-columns: 17px minmax(0, 1fr) 18px;
      align-items: center;
      gap: 8px;
      min-height: 42px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      overflow-wrap: anywhere;
      list-style: none;
      cursor: pointer;

      &::-webkit-details-marker {
        display: none;
      }

      &:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: 2px;
      }
    }

    &[open] > summary .b--valuation-row-disclosure__chevron {
      transform: rotate(180deg);
    }
  }

  .b--valuation-row-disclosure__chevron,
  .b--valuation-row-price-settings__status {
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
  }

  .b--valuation-row-price-settings {
    --valuation-price-control-height: 36px;
    border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
    border-radius: 8px;

    > summary {
      box-sizing: border-box;
      grid-template-columns: 17px minmax(0, 1fr) minmax(0, auto) 18px;
      padding: 8px 11px;

      &:hover {
        background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), 0.025));
      }
    }
  }

  .b--valuation-row-price-settings__status {
    font-weight: 400;
    text-align: end;
  }

  .b--valuation-row-price-settings__content {
    display: grid;
    gap: 12px;
    min-width: 0;
    padding: 8px 12px 12px;
  }

  .b--valuation-price-mode {
    width: min(100%, 290px);
  }

  .b--valuation-row-settings__content {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 10px;
    min-width: 0;
    padding: 11px;
    border-radius: 8px;
    background: var(--sd-modern-canvas-color, rgba(var(--v-theme-on-surface), 0.035));
  }

  .b--valuation-labeled-field {
    display: grid;
    gap: 5px;
    min-width: 0;

    > label {
      font-size: 13px;
      line-height: 20px;
      font-weight: 600;
    }

    > :deep(.v-input .v-field) {
      --v-input-control-height: 40px;
      border-radius: 7px;
      background: rgb(var(--v-theme-surface));
    }

    > :deep(.v-input input.v-field__input) {
      box-sizing: border-box;
    }
  }

  .b--valuation-row-settings:not([open]) {
    display: none;
  }

  .b--valuation-settings-full {
    grid-column: 1 / -1;
  }

  .b--valuation-internal-name :deep(input) {
    direction: ltr;
    text-align: start;
  }

  .b--valuation-row-settings-toggle[aria-expanded="true"] {
    color: rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), 0.08);
  }

  @media (max-width: 660px) {
    .b--valuation-row-settings__content {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .b--valuation-row-pricing {
    border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
    border-radius: 8px;

    :deep(table) {
      table-layout: fixed;
    }

    :deep(thead th) {
      background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), 0.025));
    }

    :deep(tbody th) {
      color: rgb(var(--v-theme-on-surface));
    }

    :deep(th),
    :deep(td) {
      box-sizing: border-box;
      overflow-wrap: anywhere;
    }
  }

  .b--valuation-row-pricing__value-column {
    width: 40%;
  }

  .b--valuation-row-pricing__sample-column {
    width: 28%;
  }

  .b--valuation-row-pricing__sample {
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
  }

  .b--valuation-row-calculation-mode,
  .b--valuation-row-value {
    :deep(.v-field) {
      --v-input-control-height: var(--valuation-price-control-height);
      height: var(--valuation-price-control-height);
      border-radius: 7px;
    }

    :deep(.v-field__input) {
      box-sizing: border-box;
      min-height: var(--valuation-price-control-height);
      padding-block: 0;
      font-size: 14px;
    }

    :deep(.v-field__append-inner) {
      padding-block: 0;
    }
  }

  .b--valuation-row-number-value :deep(.v-field__append-inner:has(> .v-chip:only-child)) {
    display: none;
  }

  .b--valuation-price-unit {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 170px);
    align-items: center;
    justify-content: start;
    gap: 12px;
    font-size: 13px;
    font-weight: 600;
  }

  .b--valuation-price-unit-samples {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-block-start: 8px;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    font-size: 12px;
  }

  @media (pointer: coarse), (max-width: 680px) {
    .b--valuation-labeled-field > :deep(.v-input .v-field) {
      --v-input-control-height: 50px;
    }

    .b--valuation-row-disclosure > summary {
      min-height: 44px;
    }

    .b--valuation-row-price-settings {
      --valuation-price-control-height: 44px;
    }
  }
}
</style>
