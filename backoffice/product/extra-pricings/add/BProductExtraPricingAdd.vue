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
  <v-dialog
    v-if="workspaceMode"
    :model-value="modelValue"
    :persistent="busy"
    :aria-label="tierTitle"
    max-width="700"
    scrollable
    @after-enter="focusTierField"
    @after-leave="restoreDialogFocus"
    @update:model-value="updateDialog"
  >
    <v-card
      class="b-product-extra-pricing-dialog text-start"
      :aria-busy="busy"
      @keydown.enter="handleTierEnter"
    >
      <v-card-title tag="h2">{{ tierTitle }}</v-card-title>

      <v-card-text>
        <div ref="tierFields" class="b-product-extra-pricing-dialog__fields">
          <u-number-input
            v-model="clone_extra_pricing.min"
            :label="$t('add_product.pricing.workspace.minimum_quantity')"
            :suffix="tierUnit"
            :min="2"
            :disabled="disabled || busy"
            :dark="workspaceDark"
            :text-center="false"
            background-color="surface"
            dense
            hide-details
            required
            variant="outlined"
          />
          <u-price-input
            v-if="vendorProduct?.pricing"
            :model-value="workspacePrice"
            :label="$t('vendor_product_editor.base')"
            :suffix="currency"
            :decimal="currencyObject.floats"
            :dark="workspaceDark"
            background-color="surface"
            dense
            hide-details
            disabled
            variant="outlined"
          />
          <u-price-input
            v-else
            v-model="clone_extra_pricing.price"
            :label="$t(vendorProduct ? 'vendor_product_editor.base' : 'add_product.pricing.workspace.tier_price')"
            :suffix="currency"
            :decimal="currencyObject.floats"
            :disabled="disabled || busy"
            :dark="workspaceDark"
            background-color="surface"
            dense
            hide-details
            required
            update-on-input
            variant="outlined"
          />
          <u-price-input
            v-if="vendorProduct"
            v-model="clone_extra_pricing.raw_price"
            :label="$t('vendor_product_editor.raw')"
            :suffix="currency"
            :decimal="currencyObject.floats"
            :disabled="disabled || busy"
            :dark="workspaceDark"
            background-color="surface"
            dense
            hide-details
            required
            update-on-input
            variant="outlined"
          />
          <u-price-input
            v-model="clone_extra_pricing.discount"
            :label="$t('add_product.pricing.workspace.tier_discount')"
            :suffix="currency"
            :decimal="currencyObject.floats"
            :disabled="disabled || busy"
            :dark="workspaceDark"
            background-color="surface"
            dense
            hide-details
            update-on-input
            variant="outlined"
          />
        </div>

        <details class="b-product-extra-pricing-dialog__options" :open="showTierOptions" @toggle="showTierOptions = $event.target.open">
          <summary>{{ $t('add_product.pricing.workspace.tier_options') }}</summary>
          <div class="b-product-extra-pricing-dialog__fields">
            <u-price-input
              v-model="clone_extra_pricing.commission"
              :label="$t('add_product.pricing.workspace.tier_commission')"
              :suffix="currency"
              :decimal="currencyObject.floats"
              :disabled="disabled || busy"
              :dark="workspaceDark"
              background-color="surface"
              dense
              hide-details
              update-on-input
              variant="outlined"
            />
            <u-date-input
              v-model="clone_extra_pricing.dis_start"
              :disabled="disabled || busy"
              :label="$t('add_product.pricing.start_input')"
              :max="clone_extra_pricing.dis_end"
              :dark="workspaceDark"
              background-color="surface"
              clearable
              dense
              hide-details
              outlined
              return-utc
            />
            <u-date-input
              v-model="clone_extra_pricing.dis_end"
              :disabled="disabled || busy || (!clone_extra_pricing.dis_start && !clone_extra_pricing.dis_end)"
              :label="$t('add_product.pricing.end_input')"
              :min="clone_extra_pricing.dis_start"
              :dark="workspaceDark"
              background-color="surface"
              clearable
              dense
              hide-details
              outlined
              return-utc
            />
          </div>
        </details>

        <p v-if="validationError || configuredPrice < 0" class="b-product-extra-pricing-dialog__message" role="alert">
          <b-product-edit-info-icon name="CircleAlert" :size="16" />
          {{ validationError || $t('add_product.pricing.workspace.tier_negative') }}
        </p>

        <b-product-extra-pricing-ladder
          :saved-tiers="ladderSavedTiers"
          :draft-tier="ladderDraftTier"
          :editing-key="ladderEditingKey"
          :reserved-minimums="ladderReservedMinimums"
          :disabled="disabled || busy"
          :currency="currency"
          :unit="tierUnit"
          @update:minimum="setLadderMinimum"
        />
      </v-card-text>

      <v-card-actions class="b-product-extra-pricing-dialog__actions">
        <div class="b-product-extra-pricing-dialog__net">
          {{ $t('add_product.pricing.workspace.tier_after_discount') }}
          <u-price :amount="configuredPrice" :currency="currency" />
          <span v-if="price_label">{{ price_label }}</span>
          <small v-if="clone_extra_pricing.discount && (clone_extra_pricing.dis_start || clone_extra_pricing.dis_end)">
            {{ $t('add_product.pricing.workspace.tier_configured_help') }}
          </small>
        </div>
        <v-btn class="sd-modern-button sd-modern-button--small" type="button" variant="text" :disabled="busy" @click="closeDialog">
          {{ $t('global.actions.cancel') }}
        </v-btn>
        <v-btn
          class="sd-modern-button sd-modern-button--primary sd-modern-button--small"
          type="button"
          color="primary"
          variant="flat"
          :disabled="disabled || busy || !!validationError"
          :loading="busy_save"
          @click="saveTier"
        >
          {{ $t('add_product.pricing.workspace.tier_save') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
  <v-bottom-sheet
    v-else
    :max-width="modern ? 560 : 840"
    :model-value="modelValue"
    :theme="modern ? undefined : light ? 'light' : 'dark'"
    :content-class="modern ? undefined : 'rounded-t-xl'"
    scrollable
    width="98vw"
    @update:model-value="updateDialog"
  >
    <v-card
      :color="modern ? 'surface' : light ? '#fff' : '#111'"
      :title="
        modern
          ? undefined
          : $t('extra_pricing_add_dialog.title', {
              min: clone_extra_pricing.min,
            })
      "
      class="rounded-t-xl text-start"
      :class="{ 'sd-modern-widget b-product-extra-pricing-add': modern }"
      :prepend-icon="modern ? undefined : 'money'"
    >
      <header v-if="modern" class="b-product-extra-pricing-add__header">
        <h2>
          {{
            clone_extra_pricing.id
              ? $t("add_product.pricing.modern.quantity_pricing")
              : $t("add_product.pricing.modern.add_tier")
          }}
        </h2>
        <v-tooltip location="top" content-class="sd-modern-tooltip text-start">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              class="sd-modern-icon-button"
              :aria-label="$t('global.actions.close')"
              icon
              variant="text"
              @click="closeDialog"
            >
              <v-icon size="16" aria-hidden="true">close</v-icon>
            </v-btn>
          </template>
          {{ $t("global.actions.close") }}
        </v-tooltip>
      </header>
      <v-card-text :class="{ 'b-product-extra-pricing-add__body': modern }">
        <p v-if="modern" class="b-product-extra-pricing-add__help">
          {{ $t("add_product.pricing.modern.tier_rules") }}
        </p>
        <div v-else class="pb-5">
          {{ $t("extra_pricing_add_dialog.subtitle") }}
        </div>

        <div :class="{ 'b-product-extra-pricing-add__fields': modern }">
          <u-number-input
            v-model="clone_extra_pricing.min"
            :dark="modern ? undefined : !light"
            :label="
              $t(
                modern
                  ? 'add_product.pricing.modern.minimum_quantity'
                  : 'extra_pricing_add_dialog.min_quantity',
              )
            "
            :min="2"
            :text-center="false"
            class="sm-suffix price-input strong-field"
            :class="{ 'sd-modern-underlined-field': modern }"
            required
            variant="underlined"
          ></u-number-input>

          <u-price-input
            v-model="clone_extra_pricing.price"
            :dark="modern ? undefined : !light"
            :decimal="currencyObject.floats"
            :disabled="!!vendorProduct?.pricing"
            :label="
              vendorProduct
                ? 'Marketplace price'
                : $t('add_product.pricing.price_input')
            "
            :suffix="currencyName"
            class="sm-suffix price-input strong-field"
            :class="{ 'sd-modern-underlined-field': modern }"
            required
            variant="underlined"
          >
            <template v-if="vendorProduct" v-slot:append-inner>
              <!-- 🟣 Marketplace 🟣 -->
              <v-avatar class="mt-2 avatar-gradient -thin -shop" size="24"
                ><img :src="getShopImagePath(shop.icon, 96)"
              /></v-avatar>
            </template>
          </u-price-input>

          <!-- ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀ -->
          <template v-if="vendorProduct">
            <u-price-input
              v-model="clone_extra_pricing.raw_price"
              :dark="modern ? undefined : !light"
              :decimal="currencyObject.floats"
              :suffix="currencyName"
              class="sm-suffix price-input strong-field"
              :class="{ 'sd-modern-underlined-field': modern }"
              label="Vendor price"
              required
              variant="underlined"
              @blur="
                () => {
                  if (vendorProduct?.pricing) {
                    clone_extra_pricing.price =
                      (1 + vendorProduct?.pricing.commission / 100) *
                      clone_extra_pricing.raw_price;
                  }
                }
              "
            >
              <template v-slot:append-inner>
                <v-icon class="mt-2">storefront</v-icon>
              </template>
            </u-price-input>
          </template>
          <!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->
          <v-slide-y-transition leave-absolute>
            <div
              v-if="
                !modern && !show_commission && !clone_extra_pricing.commission
              "
              class="price-input my-0 text-end"
            >
              <v-btn
                class="tnt"
                size="small"
                variant="text"
                @click="show_commission = true"
              >
                <v-icon class="me-1" size="small">add</v-icon>
                {{ $t("add_product.pricing.add_commission_action") }}
              </v-btn>
            </div>
          </v-slide-y-transition>
          <v-slide-y-reverse-transition hide-on-leave>
            <div
              v-if="modern || show_commission || clone_extra_pricing.commission"
            >
              <u-price-input
                v-model="clone_extra_pricing.commission"
                :dark="modern ? undefined : !light"
                :decimal="currencyObject.floats"
                :label="$t('add_product.pricing.commission_input')"
                :suffix="currencyName"
                class="sm-suffix price-input strong-field"
                :class="{ 'sd-modern-underlined-field': modern }"
                clearable
                hide-details
                required
                @click:clear="
                  clone_extra_pricing.commission = 0;
                  show_commission = false;
                "
              />
            </div>
          </v-slide-y-reverse-transition>

          <u-price-input
            v-model="clone_extra_pricing.discount"
            :dark="modern ? undefined : !light"
            :decimal="currencyObject.floats"
            :label="$t('add_product.pricing.discount_input')"
            :messages="`${$t(
              'add_product.pricing.discount_input_message',
            )}: ${discount_percent}%`"
            :suffix="currencyName"
            class="sm-suffix price-input strong-field my-5"
            :class="{ 'sd-modern-underlined-field': modern }"
          />
        </div>

        <div
          :class="{ 'b-product-extra-pricing-add__total': modern }"
        >
          <div
            :class="
              modern
                ? 'b-product-extra-pricing-add__preview-label'
                : 'text-center line-height-normal d-flex align-center'
            "
          >
            <div
              v-if="!modern"
              class="flex-grow-1 mx-3"
              style="border-bottom: dashed thin #fff"
            ></div>
            <span class="d-block">
              {{
                pricing === PricingTypes.FIX.code
                    ? $t(
                        modern
                          ? "add_product.pricing.modern.after_discount"
                          : "global.commons.final_price",
                      )
                    : $t(
                        modern
                          ? "add_product.pricing.modern.starting_after_discount"
                          : "global.commons.starting_price",
                      )
              }}
            </span>
            <div
              v-if="!modern"
              class="flex-grow-1 mx-3"
              style="border-bottom: dashed thin #fff"
            ></div>
          </div>

          <div
            :class="
              modern
                ? 'b-product-extra-pricing-add__preview'
                : 'text-center my-3'
            "
          >
            <u-price
              :amount="calculatePrice"
              :class="{ 'text-danger': !modern && calculatePrice <= 0 }"
              :currency="currency"
              :x-large="!modern"
            >
            </u-price>
            <span v-if="price_label" class="ms-2">{{ price_label }}</span>
          </div>
        </div>
        <p
          v-if="modern && calculatePrice < 0"
          class="b-product-extra-pricing-add__warning"
          role="alert"
        >
          <v-icon size="16" color="error" aria-hidden="true"
            >error_outline</v-icon
          >{{ $t("add_product.pricing.modern.negative_total") }}
        </p>

        <v-expand-transition>
          <div v-if="clone_extra_pricing.discount">
            <v-expansion-panels
              :dark="modern ? undefined : !light"
              :model-value="has_discount_period ? 0 : null"
              class="mt-5 mx-auto"
              :class="{ 'b-product-extra-pricing-add__schedule': modern }"
              style="border-radius: 18px; overflow: hidden; max-width: 560px"
              @update:model-value="(val) => (has_discount_period = val === 0)"
            >
              <v-expansion-panel
                :style="
                  modern
                    ? undefined
                    : { 'background-color': light ? '#eee' : '#1e1e1ea8' }
                "
                elevation="0"
              >
                <v-expansion-panel-title color="transparent">
                  <v-icon
                    :color="has_discount_period ? 'success' : undefined"
                    class="flex-grow-0 me-2"
                    >{{
                      has_discount_period ? "check_circle" : "panorama_fish_eye"
                    }}
                  </v-icon>
                  <span class="flex-grow-1">{{ $t("add_product.pricing.has_discount_period_input") }}</span>

                  <v-chip
                    v-if="is_finished_discount"
                    :color="modern ? undefined : '#000'"
                    size="small"
                    variant="flat"
                  >
                    {{ $t("global.commons.finished") }}
                  </v-chip>
                </v-expansion-panel-title>
                <v-expansion-panel-text color="transparent">
                  <p class="text-start">
                    <v-icon>arrow_drop_down</v-icon>
                    {{ $t("add_product.pricing.discount_timespan") }}
                  </p>

                  <u-date-input
                    v-model="clone_extra_pricing.dis_start"
                    :label="$t('add_product.pricing.start_input')"
                    :max="clone_extra_pricing.dis_end"
                    :placeholder="
                      $t('add_product.pricing.start_input_placeholder')
                    "
                    class="mt-2"
                    :class="{ 'sd-modern-underlined-field': modern }"
                    clearable
                    :color="modern ? 'primary' : '#C2185B'"
                    prepend-inner-icon="play_arrow"
                    return-utc
                  />
                  <u-date-input
                    v-model="clone_extra_pricing.dis_end"
                    :disabled="!clone_extra_pricing.dis_start"
                    :label="$t('add_product.pricing.end_input')"
                    :min="clone_extra_pricing.dis_start"
                    :placeholder="
                      $t('add_product.pricing.end_input_placeholder')
                    "
                    class="mt-2"
                    :class="{ 'sd-modern-underlined-field': modern }"
                    clearable
                    :color="modern ? 'primary' : '#C2185B'"
                    prepend-inner-icon="stop"
                    return-utc
                  />

                  <u-time-progress-bar
                    :class="{ 'text-white': !modern && !light }"
                    :created-time="
                      clone_extra_pricing.created_at
                        ? clone_extra_pricing.created_at
                        : product.created_at
                    "
                    :end-time="clone_extra_pricing.dis_end"
                    :start-time="clone_extra_pricing.dis_start"
                    class="my-2"
                  />
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
          </div>
        </v-expand-transition>
      </v-card-text>
      <v-card-actions
        :class="{
          'sd-modern-form-actions b-product-extra-pricing-add__actions': modern,
        }"
      >
        <div
          :class="
            modern ? 'b-product-extra-pricing-add__buttons' : 'widget-buttons'
          "
        >
          <v-btn
            :size="modern ? 'default' : 'x-large'"
            :class="{ 'sd-modern-button': modern }"
            :variant="modern ? 'outlined' : 'text'"
            @click="closeDialog"
          >
            <v-icon v-if="!modern" start>close</v-icon>
            {{ $t(modern ? "global.actions.cancel" : "global.actions.close") }}
          </v-btn>
          <v-btn
            :loading="busy_save"
            color="primary"
            :size="modern ? 'default' : 'x-large'"
            :class="{ 'sd-modern-button sd-modern-button--primary': modern }"
            variant="elevated"
            @click="saveTier"
          >
            <v-icon start>{{ modern || clone_extra_pricing.id ? "save" : "add" }}</v-icon>
            {{
              $t(
                modern
                  ? "add_product.pricing.modern.save_tier"
                  : clone_extra_pricing.id ? "global.actions.save" : "global.actions.add",
              )
            }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>
</template>

<script lang="ts">
import { PricingTypes } from "@selldone/core-js/enums/product/PricingTypes";
import { PriceHelper } from "@selldone/core-js/helper/price/PriceHelper";
import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import UTimeProgressBar from "../../../../ui/time/progress-bar/UTimeProgressBar.vue";
import UDateInput from "../../../../ui/date/input/UDateInput.vue";
import UNumberInput from "../../../../ui/number/input/UNumberInput.vue";
import { DateConverter } from "@selldone/core-js";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { VBottomSheet } from "vuetify/components";
import BProductEditInfoIcon from "../../edit/info/BProductEditInfoIcon.vue";
import BProductExtraPricingLadder from "@selldone/components-vue/backoffice/product/extra-pricings/BProductExtraPricingLadder.vue";

export default {
  name: "BProductExtraPricingAdd",
  mixins: [CurrencyMixin, ProductMixin],

  components: {
    VBottomSheet,
    BProductEditInfoIcon,
    BProductExtraPricingLadder,
    UNumberInput,
    UDateInput,
    UTimeProgressBar,
    UPriceInput,
  },
  emits: ["update:modelValue", "onAdd", "onEdit", "onDelete", "activity"],
  props: {
    modern: { type: Boolean, default: false },
    workspace: { type: Boolean, default: false },
    basePricing: Object,
    disabled: { type: Boolean, default: false },
    modelValue: {},
    shop: {
      required: true,
      type: Object,
    },
    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },
    vendorProduct: {
      /*🟢 Add extra pricing to product<->vendor in the Product > Vendors tab🟢*/ required: false,
    },

    product: {
      required: true,
      type: Object,
    },

    variant: {
      required: false,
      type: Object,
    },

    extraPricing: {
      required: true,
      type: Object,
    },
    allExtraPricings: {
      // Active extra pricing for current product / variant / vendor
      required: false,
      type: Array,
    },

    transparent: {
      type: Boolean,
      default: false,
    },
    light: {
      type: Boolean,
      default: false,
    },
  },

  data: () => ({
    PricingTypes: PricingTypes,

    has_discount_period: false,

    show_commission: false,
    showTierOptions: false,

    busy_save: false,
    busy_delete: false,

    clone_extra_pricing: null,
    dialogActivator: null,
    ladderNow: Date.now(),
    ladderClock: null as ReturnType<typeof setTimeout> | null,
  }),

  computed: {
    workspaceMode() {
      return this.modern && this.workspace;
    },
    tierTitle() {
      return this.$t(
        this.clone_extra_pricing?.id
          ? "add_product.pricing.workspace.tier_edit_title"
          : "add_product.pricing.workspace.tier_add_title",
      );
    },
    tierUnit() {
      return this.product.unit || this.$t("global.commons.items");
    },
    ladderEditingKey() {
      const id = this.clone_extra_pricing?.id;
      return id == null ? null : String(id);
    },
    ladderReservedMinimums() {
      const editingId = Number(this.clone_extra_pricing?.id);
      return (this.allExtraPricings || [])
        .filter(tier => Number(tier.id) !== editingId)
        .map(tier => Number(tier.min));
    },
    ladderSavedTiers() {
      const base = this.ladderTier("base", 0, this.basePricing);
      const tiers = (this.allExtraPricings || [])
        .map(tier => this.ladderTier(String(tier.id), Number(tier.min), tier))
        .filter(tier => tier && tier.min >= 2)
        .sort((a, b) => a.min - b.min);
      return base ? [base, ...tiers] : tiers;
    },
    ladderDraftTier() {
      if (!this.clone_extra_pricing || this.validationError) return null;
      const { raw_price } = this.clone_extra_pricing;
      if (this.vendorProduct?.pricing && (raw_price == null || raw_price === ""))
        return null;
      return this.ladderTier("draft", Number(this.clone_extra_pricing.min), {
        ...this.clone_extra_pricing,
        price: this.workspacePrice,
      });
    },
    ladderBoundary() {
      if (!this.workspaceMode || !this.modelValue) return null;
      const tiers = [this.basePricing, ...(this.allExtraPricings || []), this.clone_extra_pricing];
      let next = Infinity;
      for (const tier of tiers) {
        if (!Number(tier?.discount)) continue;
        for (const date of [tier.dis_start, tier.dis_end]) {
          const time = DateConverter.convertToLocalTime(date)?.getTime();
          // The pricing helper excludes the start instant and includes the end instant.
          if (time != null && time >= this.ladderNow) next = Math.min(next, time + 1);
        }
      }
      return Number.isFinite(next) ? next : null;
    },
    workspaceDark() {
      return !!this.USER?.()?.preferences?.dark;
    },
    busy() {
      return this.busy_save || this.busy_delete;
    },
    validationError() {
      if (!this.workspaceMode || !this.clone_extra_pricing) return null;
      const minimumError = this.tierMinimumError(Number(this.clone_extra_pricing.min));
      if (minimumError) return minimumError;
      if (!this.clone_extra_pricing.id && (this.allExtraPricings?.length || 0) >= 10)
        return this.$t("add_product.pricing.workspace.tier_limit");
      const { dis_start, dis_end } = this.clone_extra_pricing;
      const start = DateConverter.convertToLocalTime(dis_start);
      const end = DateConverter.convertToLocalTime(dis_end);
      if ((start && !Number.isFinite(start.getTime())) ||
          (end && !Number.isFinite(end.getTime())) || (start && end && end < start))
        return this.$t("add_product.pricing.workspace.tier_dates_invalid");
      return null;
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    pricing() {
      return this.product.pricing;
    },
    price_label() {
      return this.product.price_label;
    },

    currency() {
      return (this.workspaceMode && this.vendorProduct?.currency) || this.product.currency;
    },
    currencyObject() {
      return this.GetCurrency(this.currency);
    },
    currencyName() {
      return this.getCurrencyName(this.currency);
    },

    workspacePrice() {
      if (!this.vendorProduct?.pricing) return this.clone_extra_pricing.price;
      return PriceHelper.FixPrecision(
        Number(this.clone_extra_pricing.raw_price) * (1 + Number(this.vendorProduct.pricing.commission) / 100),
        this.currencyObject.floats,
      );
    },
    configuredPrice() {
      return this.tierPrice({
        ...this.clone_extra_pricing,
        price: this.workspacePrice,
      });
    },
    calculatePrice() {
      return this.priceProductByCurrency(
        this.shop,
        {
          price: this.clone_extra_pricing.price,
          currency: this.currency,
          commission: this.clone_extra_pricing.commission,
          discount: this.clone_extra_pricing.discount,

          dis_start: this.clone_extra_pricing.dis_start,
          dis_end: this.clone_extra_pricing.dis_end,
        },
        null,
        this.currency,
      );
    },
    discount_percent() {
      return this.discountProductPercent(this.shop, {
        price: this.clone_extra_pricing.price,
        currency: this.currency,
        commission: this.clone_extra_pricing.commission,
        discount: this.clone_extra_pricing.discount,
      });
    },

    is_finished_discount() {
      return (
        (this.clone_extra_pricing?.dis_start ||
          this.clone_extra_pricing?.dis_end) &&
        !DateConverter.inBetweenDates(
          new Date(),
          DateConverter.convertToLocalTime(this.clone_extra_pricing.dis_start),
          DateConverter.convertToLocalTime(this.clone_extra_pricing.dis_end),
        )
      );
    },
  },

  watch: {
    busy: {
      immediate: true,
      handler(value) {
        if (!this.workspaceMode) return;
        this.$emit("activity", value);
      },
    },
    modelValue: {
      immediate: true,
      handler(value) {
        if (!this.workspaceMode) return;
        if (value) {
          this.ladderNow = Date.now();
          this.dialogActivator =
            typeof document !== "undefined" ? document.activeElement : null;
          this.init();
        }
      },
    },
    ladderBoundary: {
      immediate: true,
      handler(value) {
        if (this.ladderClock != null) clearTimeout(this.ladderClock);
        this.ladderClock = value == null ? null : setTimeout(() => {
          this.ladderNow = Date.now();
        }, Math.min(2147483647, Math.max(1, value - Date.now())));
      },
    },
    has_discount_period(value) {
      if (!value) {
        this.clone_extra_pricing.dis_start = null;
        this.clone_extra_pricing.dis_end = null;
      }
    },

    extraPricing() {
      this.init();
    },
  },

  created() {
    this.init();
  },

  beforeUnmount() {
    if (this.ladderClock != null) clearTimeout(this.ladderClock);
  },

  methods: {
    tierMinimumError(minimum: number) {
      if (!Number.isInteger(minimum) || minimum < 2)
        return this.$t("add_product.pricing.workspace.tier_min_invalid");
      if (this.ladderReservedMinimums.includes(minimum))
        return this.$t("add_product.pricing.workspace.tier_min_duplicate");
      return null;
    },
    setLadderMinimum(minimum: number) {
      if (!this.modelValue || !this.workspaceMode || this.disabled || this.busy ||
          !this.ladderDraftTier || this.tierMinimumError(minimum)) return;
      this.clone_extra_pricing.min = minimum;
    },
    tierPrice(pricing, scheduled = false) {
      if (pricing?.price == null || pricing.price === "") return null;
      const amounts = {
        currency: this.currency,
        price: Number(pricing.price),
        commission: Number(pricing.commission ?? 0),
        discount: Number(pricing.discount ?? 0),
      };
      if (scheduled)
        Object.assign(amounts, { dis_start: pricing.dis_start, dis_end: pricing.dis_end });
      return this.priceProductByCurrency(this.shop, amounts, null, this.currency);
    },
    ladderTier(key: string, min: number, pricing) {
      if (!Number.isFinite(min)) return null;
      const configured = this.tierPrice(pricing);
      const effective = this.tierPrice(pricing, true);
      if (!Number.isFinite(configured) || !Number.isFinite(effective)) return null;

      let discountState = null;
      const { dis_start, dis_end } = pricing;
      if (Number(pricing.discount) && (dis_start || dis_end)) {
        const now = new Date(this.ladderNow);
        const start = DateConverter.convertToLocalTime(dis_start);
        const end = DateConverter.convertToLocalTime(dis_end);
        const valid = (!start || Number.isFinite(start.getTime())) &&
          (!end || Number.isFinite(end.getTime())) && (!start || !end || start <= end);
        if (valid)
          discountState = start && now <= start ? "scheduled" : end && now > end ? "ended" : "active";
      }
      return { key, min, configured, effective, discountState };
    },
    updateDialog(value) {
      if (this.workspaceMode && this.busy) return;
      this.$emit("update:modelValue", value);
    },
    closeDialog() {
      this.updateDialog(false);
    },
    focusTierField() {
      (this.$refs.tierFields as HTMLElement | undefined)
        ?.querySelector<HTMLInputElement>("input:not(:disabled)")
        ?.focus({ preventScroll: true });
    },
    restoreDialogFocus() {
      if (this.modelValue) return;
      const activator = this.dialogActivator;
      this.dialogActivator = null;
      if (activator?.isConnected && !activator.disabled)
        activator.focus({ preventScroll: true });
    },
    init() {
      this.clone_extra_pricing = Object.assign({}, this.extraPricing);

      this.has_discount_period =
        this.clone_extra_pricing.dis_start || this.clone_extra_pricing.dis_end;
      this.showTierOptions = !!(this.clone_extra_pricing.commission || this.has_discount_period);
    },
    handleTierEnter(event: KeyboardEvent) {
      const input = event.target as HTMLInputElement;
      if (event.isComposing || event.defaultPrevented || input?.tagName !== "INPUT") return;
      event.preventDefault();
      event.stopPropagation();
      if (!input.readOnly && !event.repeat) this.saveTier();
    },
    saveTier() {
      if (this.clone_extra_pricing.id) this.editExtraPricing();
      else this.addExtraPricing();
    },

    addExtraPricing() {
      if (
        this.workspaceMode &&
        (this.disabled || this.busy || this.validationError)
      )
        return;
      const params = {
        variant_id: this.variant?.id,
        vendor_product_id: this.vendorProduct?.id,

        min: this.clone_extra_pricing.min,
        price: this.workspaceMode ? this.workspacePrice : this.clone_extra_pricing.price,
        raw_price: this.clone_extra_pricing.raw_price,

        commission: this.clone_extra_pricing.commission,
        discount: this.clone_extra_pricing.discount,
        dis_start: this.clone_extra_pricing.dis_start,
        dis_end: this.clone_extra_pricing.dis_end,
      };

      this.busy_save = true;

      axios
        .post(
          this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.POST_MY_VENDOR_PRODUCT_ADD_EXTRA_PRICINGS(
                this.$route.params.vendor_id,
                this.product.id,
              )
            : window.API.POST_PRODUCT_ADD_EXTRA_PRICINGS(
                this.shop.id,
                this.product.id,
              ),
          params,
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.$emit("onAdd", data.extra_pricing);
            this.$emit("update:modelValue", false);
            NotificationService.showSuccessAlert(
              null,
              this.modern
                ? this.$t("add_product.pricing.modern.tier_added")
                : "The product extra pricing added.",
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save = false;
        });
    },

    editExtraPricing() {
      if (
        this.workspaceMode &&
        (this.disabled || this.busy || this.validationError)
      )
        return;
      const params = {
        variant_id: this.variant?.id,
        vendor_product_id: this.vendorProduct?.id,

        min: this.clone_extra_pricing.min,
        price: this.workspaceMode ? this.workspacePrice : this.clone_extra_pricing.price,
        raw_price: this.clone_extra_pricing.raw_price,

        commission: this.clone_extra_pricing.commission,
        discount: this.clone_extra_pricing.discount,
        dis_start: this.clone_extra_pricing.dis_start,
        dis_end: this.clone_extra_pricing.dis_end,
      };

      this.busy_save = true;

      axios
        .put(
          this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.PUT_MY_VENDOR_PRODUCT_EDIT_EXTRA_PRICINGS(
                this.$route.params.vendor_id,
                this.product.id,
                this.extraPricing.id,
              )
            : window.API.PUT_PRODUCT_EDIT_EXTRA_PRICINGS(
                this.shop.id,
                this.product.id,
                this.extraPricing.id,
              ),
          params,
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.$emit("onEdit", data.extra_pricing);
            this.$emit("update:modelValue", false);
            NotificationService.showSuccessAlert(
              null,
              this.modern
                ? this.$t("add_product.pricing.modern.tier_updated")
                : "The product extra pricing updated.",
            );

            //----------------------------------------------
            Object.assign(this.extraPricing, data.extra_pricing);
            //----------------------------------------------
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save = false;
        });
    },

    showDelete() {
      NotificationService.openDangerAlert(
        this.modern
          ? this.$t("add_product.pricing.modern.delete_tier_title")
          : "Delete extra pricing",
        this.modern
          ? this.$t("add_product.pricing.modern.delete_tier_help")
          : "Are you certain you want to permanently remove this additional pricing?",
        this.modern ? this.$t("global.actions.delete") : "Yes, Delete now",
        () => {
          this.deleteNow();
        },
      );
    },
    deleteNow() {
      this.busy_delete = true;

      axios
        .delete(
          this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.DELETE_MY_VENDOR_PRODUCT_EDIT_EXTRA_PRICINGS(
                this.$route.params.vendor_id,
                this.product.id,
                this.extraPricing.id,
              )
            : window.API.DELETE_PRODUCT_EDIT_EXTRA_PRICINGS(
                this.shop.id,
                this.product.id,
                this.extraPricing.id,
              ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.$emit("onDelete", data.id);
            this.$emit("close");
            NotificationService.showSuccessAlert(
              null,
              this.modern
                ? this.$t("add_product.pricing.modern.tier_deleted")
                : "The product extra pricing has been deleted.",
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-extra-pricing-dialog {
  container-type: inline-size;
  border-radius: 18px !important;

  > .v-card-title {
    padding: 20px 24px 12px;
    font-size: 18px;
    font-weight: 600;
    line-height: 24px;
  }

  > .v-card-text { padding: 8px 24px 16px; }

  &__fields {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    > * { min-inline-size: 0; }
    :deep(.v-field) { border-radius: 7px; }
    :deep(.v-field__input) { font-size: 14px; }
    :deep(.v-field-label), :deep(.v-text-field__suffix) { font-size: 12px; }
  }

  &__options {
    margin-block: 10px 8px;
    font-size: 13px;
    summary { width: fit-content; padding-block: 7px; cursor: pointer; }
    summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
    .b-product-extra-pricing-dialog__fields { margin-block: 4px 12px; }
  }

  &__message {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin: 4px 0 8px;
    font-size: 12px;
    line-height: 19px;
    > svg { flex: none; margin-block-start: 2px; color: rgb(var(--v-theme-error)); }
  }

  &__actions {
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 24px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  &__net {
    flex: 1 1 150px;
    align-self: center;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
    :deep(.u--price) { margin-inline-start: 4px; color: rgb(var(--v-theme-on-surface)); font-weight: 600; }
    small { display: block; font-size: 11px; line-height: 16px; }
  }
}

@container (max-width: 470px) {
  .b-product-extra-pricing-dialog {
    > .v-card-title, > .v-card-text, &__actions { padding-inline: 16px; }
    &__fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 8px; }
    > .v-card-text > .b-product-extra-pricing-dialog__fields > :first-child,
    &__options &__fields > * { grid-column: 1 / -1; }
  }
}

@media (max-width: 799px), (pointer: coarse) {
  .b-product-extra-pricing-dialog__options > summary { min-block-size: 44px; align-content: center; }
  .b-product-extra-pricing-dialog__fields :deep(.v-field__input) { font-size: 16px; }
}

.price-input {
  max-width: 420px;
  margin: 12px auto;
}

.b-product-extra-pricing-add {
  --sd-modern-icon-button-size: 32px;
  padding: 0 !important;
  border-radius: 18px !important;
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  line-height: 22px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 20px;
    h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }
  &__body {
    padding: 8px 20px 20px !important;
  }
  &__help {
    margin: 0 0 20px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }
  &__fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 18px 20px;
  }
  &__fields > * {
    min-width: 0;
  }
  .price-input {
    width: 100%;
    max-width: none;
    margin: 0 !important;
  }
  :deep(.sd-modern-underlined-field .v-field__input),
  :deep(.sd-modern-underlined-field .v-field__input > input),
  :deep(.sd-modern-underlined-field .v-select__selection-text) {
    font-family: inherit;
    font-size: 16px !important;
    font-weight: 400 !important;
    line-height: 24px;
  }
  :deep(.sd-modern-underlined-field .v-field-label) {
    font-size: 13px !important;
    font-weight: 400 !important;
    line-height: 20px !important;
  }
  &__total {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding-block-start: 20px;
  }
  &__preview-label {
    font-size: 13px;
    line-height: 20px;
  }
  &__preview {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px;
  }
  &__preview :deep(.u--price) {
    font-size: 20px;
    font-weight: 500;
    line-height: 28px;
  }
  &__warning {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 20px;
  }
  &__schedule :deep(.v-expansion-panel) {
    background: rgb(var(--v-theme-surface));
    border: 1px solid var(--sd-modern-border);
  }
  &__schedule :deep(.v-expansion-panel-title) {
    min-height: 48px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 20px;
  }
  &__schedule :deep(.v-expansion-panel-text__wrapper) {
    padding: 0 14px 16px;
  }
  &__actions {
    padding: 14px 20px !important;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  &__buttons {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 8px;
    width: 100%;
    margin: 0;
    padding: 0;
  }
  &__buttons :deep(> .v-btn) {
    --v-btn-height: 42px;
    flex: 0 0 auto !important;
    order: 0 !important;
    width: auto !important;
    min-height: 42px !important;
    height: auto !important;
    margin: 0 !important;
    padding: 10px 16px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }
  .sd-modern-icon-button:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }

  @media (max-width: 600px) {
    &__fields {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 799px), (pointer: coarse) {
    --sd-modern-icon-button-size: 44px;
    &__buttons :deep(> .v-btn) {
      --v-btn-height: 44px;
      min-height: 44px !important;
    }
  }
}
</style>
