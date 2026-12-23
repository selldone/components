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
    :class="{
      'text-start': modern,
      'b-product-locations--modern': modern,
    }"
  >
    <div
      :class="
        modern
          ? 'sd-modern-widget b-product-locations__widget'
          : 'widget-box -large mb-5'
      "
    >
      <!-- Same heading as the editor's other tabs (Specifications): outline icon, title, muted intro. -->
      <header v-if="modern" class="b-product-locations__header">
        <div class="b-product-locations__heading">
          <b-product-location-icon name="pin" />
          <h2>{{ $t("b_product_inventory.locations.title") }}</h2>
          <!-- Profiles and "Use store locations" live in this menu (vendors get only the latter). -->
          <u-smart-menu
            v-if="location_menu_items.length"
            :items="location_menu_items"
            :title="$t('global.commons.more_options')"
            class="b-product-locations__menu"
            modern
          />
        </div>
        <p class="b-product-locations__intro">
          {{ $t("b_product_inventory.locations.subtitle") }}
        </p>
      </header>
      <!-- Which source decides where the draft sells: the store's locations until the product has its own rules. -->
      <section
        v-if="modern"
        class="b-product-locations__source"
        :aria-label="$t('product_location_restrictions.source.title')"
      >
        <p class="sd-modern-eyebrow">
          {{ $t("product_location_restrictions.source.title") }}
        </p>
        <ul class="b-product-locations__sources">
          <li
            v-for="option in source_options"
            :key="option.value"
            class="b-product-locations__source-option"
            :class="{
              'b-product-locations__source-option--current':
                option.value === location_source,
            }"
            :aria-current="option.value === location_source ? 'true' : undefined"
          >
            <b-product-location-icon :name="option.icon" />
            <div>
              <strong>{{ $t(`product_location_restrictions.source.${option.value}`) }}</strong>
              <span>{{ $t(`product_location_restrictions.source.${option.value}_hint`) }}</span>
            </div>
            <span
              v-if="option.value === location_source"
              class="sd-modern-status sd-modern-status--plain"
            >
              <i class="sd-modern-status__dot sd-modern-status__dot--success" aria-hidden="true" />
              {{ $t("product_location_restrictions.source.in_use") }}
            </span>
          </li>
        </ul>
        <div class="b-product-locations__summary">
          <p>{{ $t(`product_location_restrictions.source.${location_source_text}`) }}</p>
          <!-- The store's own countries; the product's rules are listed right below. -->
          <b-product-locations-summary
            v-if="location_source === 'store'"
            :countries="shop.countries"
            :limit="8"
          />
          <v-btn
            v-if="location_source === 'store' && !IS_VENDOR_PANEL"
            :to="{ name: 'BPageShopSettingLocations' }"
            variant="text"
            color="primary"
            class="sd-modern-button sd-modern-button--small sd-modern-button--inline b-product-locations__link"
          >
            {{ $t("product_flow.location.shop_locations") }}
            <template #append><b-product-location-icon name="arrow" :size="15" /></template>
          </v-btn>
        </div>
        <v-btn
          v-if="location_source === 'product'"
          variant="text"
          color="primary"
          class="sd-modern-button sd-modern-button--small sd-modern-button--inline b-product-locations__link"
          @click="$refs.checks.show()"
        >
          {{ $t("product_location_restrictions.checks.see") }}
          <template #append><b-product-location-icon name="down" :size="15" /></template>
        </v-btn>
      </section>
      <div class="b-product-locations__details">
        <u-widget-header
          v-if="!modern"
          :disabled="!locations"
          :add-caption="$t('product_location_restrictions.add_location_action')"
          :disabled-reason="$t('product_location_restrictions.no_restriction')"
          icon="mode_of_travel"
          :title="$t('product_location_restrictions.title')"
          @click:add="add_dialog = true"
        >
          <template v-slot:actions>
            <u-smart-menu
              v-if="!IS_VENDOR_PANEL"
              :items="location_menu_items"
              class="ms-2"
            >
            </u-smart-menu>
          </template>
        </u-widget-header>
        <b-product-location-rules
          :key="product.id"
          :model-value="location_rules"
          :countries="shop.countries"
          :exact-codes="has_countries"
          :check-kind="check_kind"
          :disabled="busy_save || busy_save_profile"
          @update:model-value="updateLocationRules"
        >
          <!-- A saved profile is the other way to start (the ⋮ menu is hidden in the vendor panel). -->
          <template v-if="modern" #empty-actions>
            <v-btn
              :disabled="busy_save || busy_save_profile"
              class="sd-modern-button sd-modern-button--form"
              variant="outlined"
              @click="dialog_load_profile = true"
              ><template #prepend><b-product-location-icon :size="17" name="download" /></template
              >{{ $t("product_location_restrictions.import.title") }}</v-btn
            >
          </template>
        </b-product-location-rules>

        <!-- Postal code lists: the legacy exact-code map, shown as bulk "Sell here" codes per country. -->
        <section v-if="modern" class="b-product-locations__lists">
          <div class="b-product-locations__lists-head">
            <h3>{{ $t("b_product_inventory.locations.lists.title") }}</h3>
            <v-tooltip
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-on-click="true"
              :open-on-focus="true"
            >
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  :aria-label="$t('b_product_inventory.locations.lists.how')"
                  class="sd-modern-icon-button sd-modern-info-button"
                  icon
                  variant="text"
                  ><b-product-location-icon :size="17" name="info"
                /></v-btn>
              </template>
              {{ $t("b_product_inventory.locations.lists.help") }}
            </v-tooltip>
            <v-btn
              v-if="locations"
              :disabled="busy_save || busy_save_profile"
              class="sd-modern-button sd-modern-button--small b-product-locations__lists-remove"
              variant="text"
              @click="setPostalLists(false)"
              ><template #prepend><b-product-location-icon :size="16" name="trash" /></template
              >{{ $t("b_product_inventory.locations.lists.remove") }}</v-btn
            >
          </div>
          <p class="b-product-locations__lists-subtitle">
            {{ $t("b_product_inventory.locations.lists.subtitle") }}
          </p>
          <div v-if="!locations" class="b-product-locations__lists-empty">
            <b-product-location-icon :size="22" name="list" />
            <div>
              <strong>{{ $t("b_product_inventory.locations.lists.empty_title") }}</strong>
              <p>{{ $t("b_product_inventory.locations.lists.empty_text") }}</p>
            </div>
            <v-btn
              :disabled="busy_save || busy_save_profile"
              class="sd-modern-button sd-modern-button--form"
              variant="outlined"
              @click="setPostalLists(true)"
              ><template #prepend><b-product-location-icon :size="17" name="add" /></template
              >{{ $t("b_product_inventory.locations.lists.add") }}</v-btn
            >
          </div>
        </section>

        <!-- Legacy layout keeps the original on/off switch for the exact-code list. -->
        <u-smart-toggle
          v-if="!modern"
          v-model="has_location"
          class="mt-4"
          accessible
          :disabled="busy_save || busy_save_profile"
          false-gray
          :true-description="
            $t(
              'product_location_restrictions.has_restriction_input.description',
            )
          "
          :true-title="
            $t('product_location_restrictions.has_restriction_input.title')
          "
          @change="
            (val) => {
              locations = val ? Object.assign({}, product.locations) : null;
              setting_changed = true;
            }
          "
        >
        </u-smart-toggle>

        <v-expand-transition>
          <div v-if="locations">
            <!-- ⬬⬬⬬⬬ Location restriction error ⬬⬬⬬⬬ -->
            <b-product-flow-errors-location
              :product="product"
            ></b-product-flow-errors-location>

            <v-table
              :class="
                modern
                  ? 'sd-modern-table sd-modern-table--dense b-product-locations__table'
                  : 'bg-transparent mb-5'
              "
              density="compact"
            >
              <template v-slot:default>
                <thead v-if="!modern || has_countries">
                  <tr>
                    <th class="text-start">
                      {{ $t("global.commons.country") }}
                    </th>

                    <th :class="modern ? 'text-start' : 'text-left'">
                      {{ $t("product_location_restrictions.zip_pin_code") }}
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody class="text-start">
                  <tr
                    v-for="(zips, country) in locations"
                    :key="country"
                    :data-country="country"
                  >
                    <td>
                      <!-- Country with its code count; an empty list sells nowhere in that country. -->
                      <div v-if="modern" class="b-product-locations__country">
                        <flag :iso="country" :squared="false" />
                        <div>
                          <span>{{ getCountryName(country) }}</span>
                          <small>{{
                            zips?.length
                              ? $t(
                                  "b_product_inventory.locations.lists.count",
                                  { count: zips.length },
                                  zips.length,
                                )
                              : $t("b_product_inventory.locations.lists.no_codes")
                          }}</small>
                        </div>
                      </div>
                      <div v-else class="min-width-200">
                        <b class="d-block">
                          <flag :iso="country" :squared="false" class="me-3" />
                          {{ country }}</b
                        >
                        <small>{{ getCountryName(country) }}</small>
                      </div>
                    </td>

                    <td>
                      <v-combobox
                        v-model="locations[country]"
                        bg-color="transparent"
                        chips
                        clearable
                        closable-chips
                        :disabled="busy_save || busy_save_profile"
                        :density="modern ? 'compact' : undefined"
                        flat
                        hide-details
                        :label="
                          modern
                            ? $t(
                                'b_product_inventory.locations.zip_placeholder',
                              )
                            : 'Enter zip/pin code and press enter to add...'
                        "
                        multiple
                        single-line
                        variant="solo"
                        @update:model-value="setting_changed = true"
                      >
                        <template v-slot:prepend-inner>
                          <v-icon
                            v-if="!locations[country]?.length"
                            :class="modern ? 'me-1 no-inv' : 'blink-me-linear me-1'"
                            :color="modern ? 'error' : 'red'"
                            size="small"
                            >circle
                          </v-icon>
                        </template>
                      </v-combobox>
                    </td>

                    <td>
                      <v-btn
                        :color="modern ? undefined : 'red'"
                        icon
                        :title="modern ? undefined : 'Remove'"
                        :aria-label="
                          modern
                            ? $t('b_product_inventory.locations.remove_country')
                            : undefined
                        "
                        :class="modern ? 'sd-modern-icon-button' : undefined"
                        :size="modern ? 'small' : undefined"
                        :disabled="busy_save || busy_save_profile"
                        variant="text"
                        @click="deleteCountry(country)"
                      >
                        <v-icon>close</v-icon>
                        <v-tooltip
                          v-if="modern"
                          activator="parent"
                          location="top"
                          content-class="sd-modern-tooltip text-start"
                          >{{
                            $t("b_product_inventory.locations.remove_country")
                          }}</v-tooltip
                        >
                      </v-btn>
                    </td>
                  </tr>
                  <!-- The list's last row adds a country in place; the cursor then moves to its ZIP codes. -->
                  <tr v-if="modern" class="b-product-locations__add-row">
                    <td colspan="3">
                      <s-country-select
                        :model-value="null"
                        :filter="addable_countries"
                        item-value="alpha2"
                        :disabled="busy_save || busy_save_profile"
                        :placeholder="
                          $t('b_product_inventory.locations.add_country')
                        "
                        variant="plain"
                        dense
                        hide-details
                        @update:model-value="addCountry"
                      >
                        <template #prepend-inner>
                          <v-icon size="20" aria-hidden="true"
                            >add_location_alt</v-icon
                          >
                        </template>
                      </s-country-select>
                    </td>
                  </tr>
                </tbody>
              </template>
            </v-table>

            <p
              v-if="modern && !has_countries"
              class="b-product-locations__lists-hint"
            >
              {{ $t("b_product_inventory.locations.lists.empty_list") }}
            </p>

            <div
              v-if="!modern && !Object.values(locations).some((v) => v.length)"
              class="py-5 text-center"
            >
              <div class="text-h4 font-weight-light text-muted">
                <v-icon class="me-1" size="large">wrong_location</v-icon>

                <span>{{
                  $t("product_location_restrictions.no_country_selected_error")
                }}</span>
              </div>

              <div class="max-widget-width my-5">
                <b-product-location-restrictions-input
                  v-model="selected_profile"
                  :shop="shop"
                  :disabled="busy_save || busy_save_profile"
                  :label="
                    $t(
                      'product_location_restrictions.load_profile_dialog.select_input.title',
                    )
                  "
                  :placeholder="
                    $t(
                      'product_location_restrictions.load_profile_dialog.select_input.placeholder',
                    )
                  "
                  variant="solo"
                  @update:model-value="setProfile()"
                ></b-product-location-restrictions-input>
                <div class="pa-3 text-muted">
                  {{ $t("global.commons.or") }}
                </div>
                <div v-html="$t('product_location_restrictions.tips')"></div>
              </div>
            </div>
          </div>
        </v-expand-transition>

        <v-expand-transition>
          <div v-if="setting_changed" class="b-product-locations__save-wrap">
            <!-- Modern: one quiet status beside Save instead of a paragraph. -->
            <div v-if="modern" class="b-product-locations__save">
              <span class="sd-modern-status sd-modern-status--plain" role="status">
                <i
                  class="sd-modern-status__dot sd-modern-status__dot--warning"
                  aria-hidden="true"
                />
                {{ $t("b_product_inventory.locations.unsaved") }}
              </span>
              <v-btn
                class="sd-modern-button sd-modern-button--form sd-modern-button--primary"
                :loading="busy_save"
                :disabled="busy_save_profile"
                color="primary"
                prepend-icon="save"
                @click="saveLocations"
                >{{ $t("global.actions.save") }}</v-btn
              >
            </div>
            <template v-else>
              <v-list-subheader>
                {{ $t("product_location_restrictions.need_save_message") }}
              </v-list-subheader>
              <div class="widget-buttons">
                <v-btn
                  :loading="busy_save"
                  :disabled="busy_save_profile"
                  color="primary"
                  size="x-large"
                  @click="saveLocations"
                >
                  <v-icon start>save</v-icon>
                  {{ $t("global.actions.save") }}
                </v-btn>
              </div>
            </template>
          </div>
        </v-expand-transition>

        <!-- Below Save, so the rules and their Save button stay together. -->
        <b-product-location-checks
          v-if="modern && location_source === 'product'"
          ref="checks"
          :kind="check_kind"
          :gateways="visible_gateways"
        />
      </div>
    </div>
    <!-- ██████████████████████ Dialog > Add country ██████████████████████ -->

    <v-bottom-sheet
      v-model="add_dialog"
      content-class="rounded-t-xl"
      :max-width="modern ? 720 : 840"
    >
      <v-card
        :class="
          modern
            ? 'b-product-locations-sheet text-start'
            : 'rounded-t-xl text-start'
        "
        :theme="
          modern ? (USER()?.preferences?.dark ? 'dark' : 'light') : undefined
        "
      >
        <v-card-title>
          <v-icon class="me-2" :color="modern ? undefined : '#111'"
            >add_location_alt</v-icon
          >

          {{ $t("product_location_restrictions.add_dialog.title") }}
        </v-card-title>

        <template v-slot:image>
          <v-img
            v-if="country_input"
            :src="`/images/worldmap/high/${country_input.toUpperCase()}.svg`"
            class="position-absolute pen op-0-3"
            height="100%"
            width="100%"
          >
          </v-img>
        </template>
        <v-card-text>
          <p>
            {{ $t("product_location_restrictions.add_dialog.message") }}
          </p>

          <div class="max-widget-width">
            <s-country-select
              v-model="country_input"
              :filter="shop.countries"
              class="my-5"
              clearable
              item-value="alpha2"
              :placeholder="$t('global.placeholders.select_a_country')"
            ></s-country-select>
          </div>
        </v-card-text>
        <v-card-actions>
          <div
            :class="
              modern ? 'b-product-locations-sheet__actions' : 'widget-buttons'
            "
          >
            <v-btn
              :size="modern ? undefined : 'x-large'"
              :class="
                modern ? 'sd-modern-button sd-modern-button--form' : undefined
              "
              variant="text"
              @click="add_dialog = false"
              prepend-icon="close"
            >
              {{ $t("global.actions.close") }}
            </v-btn>

            <v-btn
              :disabled="!country_input"
              color="primary"
              :size="modern ? undefined : 'x-large'"
              :class="
                modern ? 'sd-modern-button sd-modern-button--form' : undefined
              "
              variant="elevated"
              @click="addCountry()"
              prepend-icon="add"
            >
              {{ $t("global.actions.add") }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>

    <!-- ██████████████████████ Dialog > Save profile ██████████████████████ -->
    <v-bottom-sheet
      v-model="dialog_save_profile"
      content-class="rounded-t-xl"
      :max-width="modern ? 720 : 840"
    >
      <v-card
        :class="
          modern
            ? 'b-product-locations-sheet text-start'
            : 'rounded-t-xl text-start'
        "
        :theme="
          modern ? (USER()?.preferences?.dark ? 'dark' : 'light') : undefined
        "
      >
        <v-card-title>
          <v-icon class="me-2" :color="modern ? undefined : '#111'"
            >save</v-icon
          >

          {{ $t("product_location_restrictions.save_profile_dialog.title") }}
        </v-card-title>
        <v-card-text>
          {{ $t("product_location_restrictions.save_profile_dialog.message") }}
          <div class="max-widget-width">
            <v-text-field
              v-model="profile_title_input"
              :filter="shop.countries"
              class="my-5"
              :placeholder="
                $t(
                  'product_location_restrictions.save_profile_dialog.title_input.placeholder',
                )
              "
              :title="
                $t(
                  'product_location_restrictions.save_profile_dialog.title_input.title',
                )
              "
              variant="underlined"
            ></v-text-field>
          </div>
        </v-card-text>
        <v-card-actions>
          <div
            :class="
              modern ? 'b-product-locations-sheet__actions' : 'widget-buttons'
            "
          >
            <v-btn
              :size="modern ? undefined : 'x-large'"
              :class="
                modern ? 'sd-modern-button sd-modern-button--form' : undefined
              "
              variant="text"
              @click="dialog_save_profile = false"
              prepend-icon="close"
            >
              {{ $t("global.actions.close") }}
            </v-btn>

            <v-btn
              :loading="busy_save_profile"
              color="primary"
              :size="modern ? undefined : 'x-large'"
              :class="
                modern ? 'sd-modern-button sd-modern-button--form' : undefined
              "
              variant="elevated"
              @click="saveProfile()"
              prepend-icon="add"
            >
              {{ $t("global.actions.add") }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>

    <!-- ██████████████████████ Dialog > Load profile ██████████████████████ -->
    <v-bottom-sheet
      v-model="dialog_load_profile"
      content-class="rounded-t-xl"
      :max-width="modern ? 720 : 840"
    >
      <v-card
        :class="
          modern
            ? 'b-product-locations-sheet text-start'
            : 'rounded-t-xl text-start'
        "
        :theme="
          modern ? (USER()?.preferences?.dark ? 'dark' : 'light') : undefined
        "
      >
        <v-card-title>
          <v-icon class="me-2" :color="modern ? undefined : '#111'"
            >sim_card_download</v-icon
          >

          {{ $t("product_location_restrictions.load_profile_dialog.title") }}
        </v-card-title>
        <v-card-text>
          {{ $t("product_location_restrictions.load_profile_dialog.message") }}
          <div class="max-widget-width">
            <b-product-location-restrictions-input
              v-model="selected_profile"
              :shop="shop"
              :disabled="busy_save || busy_save_profile"
              class="my-5"
              :label="
                $t(
                  'product_location_restrictions.load_profile_dialog.select_input.title',
                )
              "
              :placeholder="
                $t(
                  'product_location_restrictions.load_profile_dialog.select_input.placeholder',
                )
              "
            ></b-product-location-restrictions-input>
          </div>
        </v-card-text>
        <v-card-actions>
          <div
            :class="
              modern ? 'b-product-locations-sheet__actions' : 'widget-buttons'
            "
          >
            <v-btn
              :size="modern ? undefined : 'x-large'"
              :class="
                modern ? 'sd-modern-button sd-modern-button--form' : undefined
              "
              variant="text"
              @click="dialog_load_profile = false"
              prepend-icon="close"
            >
              {{ $t("global.actions.close") }}
            </v-btn>

            <v-btn
              :class="{
                disabled: !selected_profile,
                'sd-modern-button sd-modern-button--form': modern,
              }"
              :disabled="!selected_profile || busy_save || busy_save_profile"
              color="primary"
              :size="modern ? undefined : 'x-large'"
              variant="elevated"
              @click="setProfile()"
              prepend-icon="download"
            >
              {{ $t("global.actions.load") }} {{ selected_profile?.title }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>
  </div>
</template>

<script lang="ts">
import { ProductType } from "@selldone/core-js/enums/product/ProductType";

import USmartToggle from "../../../../../ui/smart/toggle/USmartToggle.vue";
import SCountrySelect from "../../../../../ui/country/select/SCountrySelect.vue";
import USmartMenu from "../../../../../ui/smart/menu/USmartMenu.vue";
import BProductLocationRestrictionsInput from "../../../../product/location/restrictions/input/BProductLocationRestrictionsInput.vue";
import BProductFlowErrorsLocation from "../../../../product/flow/errors/location/BProductFlowErrorsLocation.vue";
import BProductLocationsSummary from "../../summary/BProductLocationsSummary.vue";
import BProductLocationRules from "./BProductLocationRules.vue";
import BProductLocationChecks from "./BProductLocationChecks.vue";
import BProductLocationIcon from "./BProductLocationIcon.vue";
import { getCodes } from "@selldone/core-js/models/general/country/country-helper.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BProductLocationRestrictionsList",
  mixins: [],
  components: {
    BProductLocationsSummary,
    BProductLocationRules,
    BProductLocationChecks,
    BProductLocationIcon,
    BProductFlowErrorsLocation,
    BProductLocationRestrictionsInput,
    USmartMenu,
    SCountrySelect,
    USmartToggle,
  },
  props: {
    modern: { type: Boolean, default: false },
    product: {
      required: true,
      type: Object,
    },
    shop: {
      required: true,
    },
    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },
  },
  data: () => ({
    locations: null,
    location_rules: [],

    has_location: false,

    country_input: null,
    add_dialog: false,
    busy_save: false,

    setting_changed: false,

    //----------------------------
    profile_title_input: null,
    dialog_save_profile: false,
    busy_save_profile: false,

    dialog_load_profile: false,
    selected_profile: null,
  }),
  computed: {
    location_menu_items() {
      const actions = [];
      // Saved profiles are shop-level, so the vendor panel never listed them.
      if (!this.IS_VENDOR_PANEL) {
        actions.push({
          title: this.$t("product_location_restrictions.import.title"),
          subtitle: this.$t("product_location_restrictions.import.subtitle"),
          icon: "sim_card_download",
          click: () => {
            this.dialog_load_profile = true;
          },
        });
        if (this.locations || this.location_rules.length) {
          actions.push({
            title: this.$t("product_location_restrictions.export.title"),
            subtitle: this.$t("product_location_restrictions.export.subtitle"),
            icon: "save",
            click: () => {
              this.profile_title_input = this.selected_profile?.title;
              this.dialog_save_profile = true;
            },
          });
        }
      }
      // Back to the store's locations: clears every product rule and list after a confirmation.
      if (this.modern && this.location_source === "product") {
        actions.push({
          title: this.$t("product_location_restrictions.source.use_store"),
          subtitle: this.$t("product_location_restrictions.source.use_store_subtitle"),
          icon: "restart_alt",
          click: () => this.useStoreLocations(),
        });
      }
      return actions;
    },
    has_countries() {
      return !!this.locations && Object.keys(this.locations).length > 0;
    },
    // Product::isAvailableForLocation: no rules → store locations; inclusions or exact codes → only matches; exclusions alone → store minus them.
    location_source() {
      return this.has_countries || this.location_rules.length ? "product" : "store";
    },
    location_source_text() {
      if (this.location_source === "store") return "store_text";
      return this.has_countries ||
        this.location_rules.some((rule) => rule.effect === "include")
        ? "include_text"
        : "exclude_text";
    },
    source_options() {
      return [
        { value: "store", icon: "store" },
        { value: "product", icon: "tune" },
      ];
    },
    // Which address the checkout compares with the rules; services and subscriptions only have the buyer's own answer.
    check_kind() {
      return { FILE: "file", VIRTUAL: "virtual", PHYSICAL: "physical" }[this.product.type] || "service";
    },
    // Vendors and staff without finance access don't see the shop's payment methods.
    visible_gateways() {
      if (this.IS_VENDOR_PANEL || !this.readShopAccess("ACCOUNTING")) return null;
      return this.shop.shop_gateways || null;
    },
    // Countries the store sells to that the rule does not list yet.
    addable_countries() {
      return (this.shop.countries || getCodes()).filter(
        (iso) => !this.locations?.[iso],
      );
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    isVirtual() {
      return this.product && this.product.type === ProductType.VIRTUAL.code;
    },
    isPhysical() {
      return this.product && this.product.type === ProductType.PHYSICAL.code;
    },
    isFile() {
      return this.product && this.product.type === ProductType.FILE.code;
    },
  },

  watch: {
    product() {
      this.init();
    },
  },

  created() {
    this.init();
  },
  methods: {
    init() {
      this.locations = this.product.locations
        ? Object.assign({}, this.product.locations)
        : null;

      this.has_location = !!this.product.locations;
      this.location_rules = this.product.location_rules?.map((rule) => ({ ...rule })) || [];
      this.selected_profile = null;
      this.setting_changed = false;
    },

    // The modern form of the legacy switch: adding restores the saved list (or starts empty), removing clears it.
    setPostalLists(on) {
      this.has_location = on;
      this.locations = on ? Object.assign({}, this.product.locations) : null;
      this.setting_changed = true;
      if (on) this.focusAddCountry();
    },

    // "Add a country…" stays disabled until the shared country list loads, so focus it once it can take input.
    focusAddCountry() {
      const focus = () => {
        // The clicked button is gone, so focus sits on the body; never take it back from another field.
        const active = this.$el.ownerDocument?.activeElement;
        if (active && active !== this.$el.ownerDocument.body) return;
        this.$el.querySelector?.(".b-product-locations__add-row input")?.focus();
      };
      if (this.$store.getters.getCountries?.length) return this.$nextTick(focus);

      const stop = this.$watch(
        () => this.$store.getters.getCountries?.length,
        (count) => {
          if (!count) return;
          stop();
          this.$nextTick(focus); // After the field re-renders enabled.
        },
      );
    },

    // Confirmed reset of the draft to the store's locations; like every edit here, Save applies it.
    useStoreLocations() {
      if (this.busy_save || this.busy_save_profile || this.location_source === "store") return;
      const { product } = this;
      NotificationService.openDangerAlert(
        this.$t("product_location_restrictions.source.use_store_title"),
        this.$t("product_location_restrictions.source.use_store_message", {
          rules: this.location_rules.length,
          lists: Object.keys(this.locations || {}).length,
        }),
        this.$t("product_location_restrictions.source.use_store_accept"),
        () => {
          if (this.product !== product || this.busy_save || this.busy_save_profile) return;
          this.location_rules = [];
          this.setPostalLists(false);
        },
      );
    },

    updateLocationRules(rules) {
      this.location_rules = rules;
      this.setting_changed = true;
    },

    addCountry(iso = this.country_input) {
      // Keys are ISO 3166 alpha-2 codes, as ProductLocationRule requires on save.
      if (typeof iso !== "string" || !/^[A-Z]{2}$/.test(iso)) return;
      if (!Array.isArray(this.locations[iso])) this.locations[iso] = [];

      this.add_dialog = false;
      this.setting_changed = true;
      this.country_input = null;
      // Continue with the new country's ZIP codes.
      this.$nextTick(() =>
        this.$el
          .querySelector?.(`tr[data-country="${iso}"] input`)
          ?.focus(),
      );
    },

    deleteCountry(country) {
      delete this.locations[country];
      this.setting_changed = true;
    },

    saveLocations() {
      if (this.busy_save || this.busy_save_profile) return;
      this.busy_save = true;
      const { product } = this;

      return axios
        .put(
          window.API.PUT_SET_PRODUCT_LOCATIONS(this.shop.id, product.id),
          {
            locations: this.locations,
            location_rules: this.location_rules.length ? this.location_rules : null,
          },
        )
        .then(({ data }) => {
          if (this.product !== product) return;
          if (!data.error) {
            product.locations = data.locations;
            product.location_rules = data.location_rules;
            this.setting_changed = false;
            NotificationService.showSuccessAlert(
              null,
              "The available locations for the product have been successfully updated.",
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save = false;
        });
    },

    saveProfile() {
      if (this.busy_save || this.busy_save_profile) return;
      this.busy_save_profile = true;

      return axios
        .post(window.API.POST_ADD_PRODUCT_LOCATIONS_SAVES(this.shop.id), {
          title: this.profile_title_input,
          locations: this.locations,
          location_rules: this.location_rules.length ? this.location_rules : null,
        })
        .then(({ data }) => {
          if (!data.error) {
            this.dialog_save_profile = false;
            NotificationService.showSuccessAlert(
              null,
              "The location set for the product has been saved successfully.",
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save_profile = false;
        });
    },

    setProfile() {
      if (!this.selected_profile || this.busy_save || this.busy_save_profile) return;

      this.locations = Object.keys(this.selected_profile.locations || {}).length
        ? Object.assign({}, this.selected_profile.locations)
        : null;
      this.has_location = !!this.locations;
      this.location_rules = this.selected_profile.location_rules?.map((rule) => ({ ...rule })) || [];
      this.dialog_load_profile = false;
      this.setting_changed = true; // A loaded profile is a draft until saved.
      NotificationService.showSuccessAlert(
        null,
        "The location set has been successfully loaded.",
      );
    },
  },
};
</script>

<style scoped lang="scss">
.b-product-locations--modern {
  --locations-line: rgba(var(--v-theme-on-surface), 0.16);
  --locations-link: rgb(var(--v-theme-primary));
  min-width: 0;
  display: flex;
  flex-direction: column;
  // Card and heading geometry follow the editor's Specifications tab.
  .b-product-locations__widget {
    min-width: 0;
    padding: 23px;
    border-radius: 18px;
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .b-product-locations__heading {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .b-product-locations__heading > svg {
    flex: 0 0 auto;
    color: var(--sd-modern-muted);
  }
  .b-product-locations__heading h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    line-height: 24px;
  }
  .b-product-locations__menu {
    margin-inline-start: auto;
  }
  // Quiet icon actions: the icon alone, on its own hover surface.
  .b-product-locations__menu :deep(.sd-modern-icon-button.v-btn),
  .sd-modern-icon-button.v-btn {
    --sd-modern-icon-button-size: 32px;
    border: 0;
    color: var(--sd-modern-muted);
    background: transparent;
  }
  .b-product-locations__intro {
    margin: 6px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
  }
  // Source track: the current source is raised like a selected segment; both stay readable.
  .b-product-locations__source {
    margin-block-start: 20px;
  }
  .b-product-locations__source > .sd-modern-eyebrow {
    margin-block-end: 8px;
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    letter-spacing: 0.65px;
  }
  .b-product-locations__sources {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    margin: 0;
    padding: 4px;
    list-style: none;
    border-radius: 14px;
    background: var(--sd-modern-inset);
    border: 1px solid var(--sd-modern-border);
  }
  .b-product-locations__source-option {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-width: 0;
    padding: 12px 14px;
    border-radius: 10px;
  }
  .b-product-locations__source-option > svg {
    color: var(--sd-modern-muted);
  }
  .b-product-locations__source-option > div {
    flex: 1;
    min-width: 0;
  }
  .b-product-locations__source-option strong {
    display: block;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
  }
  .b-product-locations__source-option > div > span {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  .b-product-locations__source-option > .sd-modern-status {
    flex: 0 0 auto;
    gap: 6px;
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
  }
  .b-product-locations__source-option--current {
    background: rgb(var(--v-theme-surface));
    box-shadow: var(--sd-modern-selected-shadow);
  }
  .b-product-locations__source-option--current > svg {
    color: rgb(var(--v-theme-on-surface));
  }
  // The label starts on the text edge; only its hover surface reaches past it.
  .b-product-locations__link.sd-modern-button {
    gap: 0;
    margin-inline-start: -10px;
    color: var(--locations-link) !important; // Over the legacy .text-primary blue.
    font-size: 13px;

    :deep(.v-btn__append) {
      margin-inline: 6px 0;
    }

    @media (min-width: 600px) and (pointer: fine) {
      min-height: 32px;
      height: 32px;
    }
  }

  .b-product-locations__summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin-block-start: 10px;
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-locations__summary > p {
    flex: 1 1 100%;
    margin: 0;
    color: var(--sd-modern-muted);
  }
  .b-product-locations__details {
    margin-block-start: 22px;
    min-width: 0;
  }
  .b-product-locations__details :deep(.v-list-subheader__text) {
    white-space: normal;
    overflow: visible;
  }
  .b-product-locations__details :deep(.v-list-subheader) {
    padding-inline: 0;
    min-height: 0;
    padding-block: 0 14px;
    white-space: normal;
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-locations__table {
    margin-block: 16px;
  }
  // Dense rows (shared --dense): one-line country, compact ZIP chips.
  .b-product-locations__table :deep(.v-field__input) {
    min-height: 36px;
    padding-block: 4px;
  }
  .b-product-locations__table :deep(.v-chip) {
    height: 24px;
    padding-inline: 9px 6px;
    font-size: 12px;
  }
  .b-product-locations__country {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 160px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    white-space: nowrap;
  }
  .b-product-locations__country > div {
    display: flex;
    flex-direction: column;
  }
  .b-product-locations__country small {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 17px;
  }
  // The add row reads as an action: primary icon and placeholder, quiet hover.
  .b-product-locations__add-row :deep(.v-field__prepend-inner > .v-icon),
  .b-product-locations__add-row :deep(input::placeholder) {
    color: rgb(var(--v-theme-primary));
    opacity: 1;
  }
  .b-product-locations__add-row :deep(input) {
    font-size: 14px;
  }
  .b-product-locations__add-row:hover > td {
    background: var(--sd-modern-inset);
  }
  // Postal code lists: same heading rhythm and empty state as the Location rules above.
  .b-product-locations__lists {
    margin-block-start: 32px;
  }
  .b-product-locations__lists-head {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
  }
  .b-product-locations__lists-head h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }
  .b-product-locations__lists-remove {
    margin-inline-start: auto;
  }
  .b-product-locations__lists-subtitle,
  .b-product-locations__lists-hint {
    margin: 2px 0 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-locations__lists-hint {
    margin: 0 0 8px;
    padding-inline: 12px;
  }
  .b-product-locations__lists-empty {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-block-start: 14px;
    padding: 16px;
    border: 1px dashed var(--locations-line);
    border-radius: 12px;
  }
  .b-product-locations__lists-empty > svg {
    color: var(--sd-modern-muted);
  }
  // Secondary actions: an outlined button with the ink of its label.
  .sd-modern-button--form.v-btn--variant-outlined {
    gap: 0;
    min-height: 40px;
    padding-block: 0;
    border-color: var(--locations-line);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));

    :deep(.v-btn__prepend) {
      margin-inline: 0 7px;
    }
  }
  .b-product-locations__lists-empty > div {
    flex: 1;
    min-width: 0;
  }
  .b-product-locations__lists-empty strong {
    display: block;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
  }
  .b-product-locations__lists-empty p {
    margin: 2px 0 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }
  // The animated wrapper stays spacing-free; the row carries the gap and divider.
  .b-product-locations__save-wrap {
    display: flow-root;
  }
  .b-product-locations__save {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-block-start: 28px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
    font-size: 13px;
  }
  @media (max-width: 599px), (pointer: coarse) {
    .b-product-locations__menu :deep(.sd-modern-icon-button.v-btn),
    .sd-modern-icon-button.v-btn {
      --sd-modern-icon-button-size: 44px;
    }
    .sd-modern-button--form.v-btn--variant-outlined {
      min-height: 44px;
    }
  }
  @media (max-width: 639px) {
    .b-product-locations__widget {
      padding: 18px;
      border-radius: 16px;
    }
    .b-product-locations__sources {
      grid-template-columns: minmax(0, 1fr);
    }
    .b-product-locations__lists-empty {
      flex-wrap: wrap;
    }
    .b-product-locations__lists-empty > .v-btn,
    .b-product-locations__save > .v-btn {
      flex: 1 1 100%;
      min-height: 44px;
    }
    .b-product-locations__table :deep(thead) {
      display: none;
    }
    .b-product-locations__table :deep(tr) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 44px;
      gap: 10px;
      padding: 12px;
      border-block-end: 1px solid var(--sd-modern-border);
    }
    .b-product-locations__table :deep(td) {
      padding: 0;
      border: 0;
      min-width: 0;
      height: auto;
    }
    .b-product-locations__table :deep(td:nth-child(2)) {
      grid-column: 1 / -1;
      grid-row: 2;
    }
    .b-product-locations__table :deep(td:nth-child(3)) {
      grid-column: 2;
      grid-row: 1;
    }
    .b-product-locations__add-row > td {
      grid-column: 1 / -1;
    }
  }
}
// The Vendor app uses a real dark theme, where links need a lighter blue.
.v-theme--dark .b-product-locations--modern {
  --locations-link: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-on-surface)));
}
// The app marks RTL only on .v-application, so :dir(rtl) never matches here.
.v-locale--is-rtl .b-product-locations__source > .sd-modern-eyebrow {
  letter-spacing: normal;
  text-transform: none;
}
.b-product-locations-sheet {
  border-start-start-radius: 16px;
  border-start-end-radius: 16px;
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  .v-card-title {
    font-size: 18px;
    font-weight: 500;
    line-height: 27px;
    white-space: normal;
    padding: 18px 22px;
  }
  .v-card-text {
    font-size: 14px;
    line-height: 22px;
    padding: 0 22px 18px;
  }
  .v-card-actions {
    padding: 12px 22px;
    border-block-start: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
  }
  .b-product-locations-sheet__actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 8px;
    width: 100%;
  }
  @media (max-width: 599px) {
    .v-card-title {
      padding: 16px;
    }
    .v-card-text {
      padding-inline: 16px;
    }
    .v-card-actions {
      padding: 12px 16px;
    }
  }
}
</style>
