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
  <template v-if="orderOptions">
    <!-- ▃▃▃▃▃▃▃▃▃ Price input mode for physical products ▃▃▃▃▃▃▃▃▃ -->
    <div
      v-if="
        item.preferences && item.preferences.dim_1 && item.preferences.dim_2
      "
      class="mt-2 d-flex align-stretch align-center"
    >
      <div
        :title="$t('global.commons.width')"
        class="pa-1 m-1 rounded border flex-grow-1"
      >
        {{ item.preferences.dim_1 }}
      </div>
      <v-icon size="x-small" class="my-auto">close</v-icon>
      <div
        :title="$t('global.commons.length')"
        class="pa-1 m-1 rounded border flex-grow-1"
      >
        {{ item.preferences.dim_2 }}
      </div>
      <template
        v-if="
          item.preferences.dim_3 && product?.price_input === 'volume'
        "
      >
        <v-icon size="x-small" class="my-auto">close</v-icon>
        <div
          :title="$t('global.commons.height')"
          class="pa-1 m-1 rounded border flex-grow-1"
        >
          {{ item.preferences.dim_3 }}
        </div>
      </template>
      <span v-if="item.preferences.dim_unit" class="ms-2">{{ item.preferences.dim_unit }}</span>
    </div>
    <!-- ▃▃▃▃▃▃▃▃▃ 🎗️ Subscription ▃▃▃▃▃▃▃▃▃ -->
    <div
      v-if="item.subscription_price && (item.subscription_price.title || item.subscription_price.description || item.subscription_price.price != null || BillingPeriod[item.subscription_price.period]?.title)"
      :title="modern ? undefined : item.subscription_price?.description"
      :class="
        modern
          ? 'b-order-cart-table-modern__plan text-start'
          : 'my-1 small text-start'
      "
    >
      <b :class="modern ? 'b-order-cart-table-modern__plan-title' : 'd-block'"
        ><img
          class="me-1"
          height="16"
          src="@selldone/core-js/assets/product-types/subscription.svg"
          width="16"
        />
          {{ item.subscription_price.title || $t('process_center.modern.subscription_unnamed_plan') }}
        <v-tooltip
          v-if="modern && item.subscription_price.description"
          location="top"
          content-class="sd-modern-tooltip text-start"
          :open-on-focus="true"
          :open-on-click="true"
        >
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              icon="info_outline"
              variant="text"
              class="sd-modern-icon-button sd-modern-info-button"
              :aria-label="$t('process_center.modern.subscription_plan_help')"
            ></v-btn>
          </template>
          {{ item.subscription_price.description }}
        </v-tooltip>
      </b>
      <u-price
        v-if="item.subscription_price.price != null && item.subscription_price.currency"
        :amount="item.subscription_price.price"
        :currency="item.subscription_price.currency"
      ></u-price>
      <template v-if="BillingPeriod[item.subscription_price.period]?.title">
        <template v-if="item.subscription_price.price != null && item.subscription_price.currency"> / </template>
        {{ $t(BillingPeriod[item.subscription_price.period].title) }}
      </template>
    </div>
  </template>
  <div
    v-if="pricing && (item.vendor_price || item.offer_amount || item.tax)"
    :class="inline ? 'b-order-cart-item-details__pricing' : 'b-order-cart-table-modern__price-annotations'"
  >
    <!-- --- Vendor Price --- -->

    <div v-if="item.vendor_price">
      <small>{{ $t("global.commons.vendor") }}:</small>
      <u-price
        :amount="item.vendor_price"
        :currency="item.currency"
        class="ms-1"
      ></u-price>
      <u-tooltip-tips
        >The cost of the item should be paid to the vendor.
      </u-tooltip-tips>
    </div>

    <div v-if="item.offer_amount">
      <v-chip class="ms-2" color="blue" size="small" title="Offer">
        <v-icon size="small" start>confirmation_number</v-icon>
        <u-price
          :amount="item.offer_amount"
          :currency="item.currency"
        ></u-price>
      </v-chip>
    </div>

    <!-- --- Tax --- -->

    <div v-if="item.tax" class="small border-between-vertical">
      <u-text-value-dashed title="Calculated tax by a dedicated rule.">
        <template v-slot:label>{{ $t("global.commons.tax") }}</template>
        <v-chip
          v-if="item.tax.included"
          class="mx-1"
          color="#CDDC39"
          label
          size="x-small"
          title="Included in product price"
          >included
        </v-chip>
        <u-price
          v-if="item.tax.amount != null"
          :amount="item.tax.amount"
          :currency="item.currency"
        ></u-price>
      </u-text-value-dashed>

      <u-text-value-dashed v-if="item.tax.shipping">
        <template v-slot:label>Shipping Tax</template>
        <u-price
          :amount="item.tax.shipping"
          :currency="item.currency"
        ></u-price>
      </u-text-value-dashed>
    </div>
  </div>
  <component
    :is="modern && !inline ? 'details' : 'div'"
    v-if="
      valuation &&
      item.preferences?.valuation &&
      product?.price_input === 'custom' &&
      product.valuation?.structure
    "
    :class="
      modern ? 'b-order-cart-table-modern__valuation' : 'small border-top'
    "
  >
    <summary v-if="modern && !inline">
      <v-icon size="16">tune</v-icon>
      {{ $t("process_center.modern.basket_valuation_details") }}
      <v-icon class="b-order-cart-table-modern__disclosure-icon" size="14"
        >expand_more</v-icon
      >
    </summary>
    <h4 v-else-if="inline" class="b-order-cart-item-details__heading">{{ $t('process_center.modern.basket_valuation_details') }}</h4>
    <u-text-value-dashed
      v-for="({ field, choices }, j) in valuationRows"
      :key="j"
      :title="field.placeholder"
      :wrap="choices.length > 1"
    >
      <template v-slot:label>{{ field.title }}</template>
      <span class="b-order-cart-item-details__choices">
        <span v-for="({ value, image, label }, index) in choices" :key="index" class="b-order-cart-item-details__choice">
          <v-tooltip
            v-if="modern && image && !unavailableValuationImages.has(image)"
            location="top"
            content-class="sd-modern-tooltip"
            :eager="false"
            :open-delay="150"
            interactive
            open-on-hover
            open-on-focus
            open-on-click
          >
            <template #activator="{ props }">
              <button
                v-bind="props"
                type="button"
                class="b-order-cart-item-details__image-trigger"
                :aria-label="[$t('global.actions.show_preview'), field.title || field.name, label].join(' · ')"
              >
                <img
                  class="b-order-cart-item-details__thumbnail"
                  :src="image"
                  alt=""
                  width="24"
                  height="24"
                  loading="lazy"
                  @error="unavailableValuationImages.add(image)"
                />
              </button>
            </template>
            <img class="b-order-cart-item-details__image-preview" :src="image" :alt="label" />
          </v-tooltip>
          <img
            v-else-if="image && !modern"
            class="b-order-cart-item-details__thumbnail"
            :src="image"
            alt=""
            width="24"
            height="24"
            loading="lazy"
          />
          <v-icon
            v-if="typeof value === 'boolean'"
            class="b-order-cart-item-details__check"
            :color="value ? 'green' : 'red'"
            aria-hidden="true"
          >{{ value ? "check" : "close" }}</v-icon>
          <bdi v-if="typeof value !== 'boolean'">{{ value }}</bdi>
          <bdi v-else :class="{ 'd-sr-only': !image }">{{ label }}</bdi><template v-if="index < choices.length - 1">,</template>
        </span>
      </span>
    </u-text-value-dashed>

    <v-btn
      class="tnt ma-1"
      color="primary"
      size="small"
      title="Custom valuation inputs."
      variant="text"
      @click="$emit('open-valuation', $event)"
    >
      <img
        class="me-1"
        height="16"
        src="../../../assets/icons/valuation.svg"
        width="16"
      />
      {{
        modern
          ? $t("process_center.modern.basket_valuation_preferences")
          : "Valuation Preferences"
      }}
    </v-btn>
  </component>
</template>

<script lang="ts">
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import type { Valuation } from "@selldone/core-js/models/shop/accounting/valuation/valuation.model";
import UTextValueDashed from "../../../ui/text/value-dashed/UTextValueDashed.vue";
import UTooltipTips from "@selldone/components-vue/ui/tooltip/tips/UTooltipTips.vue";
import { getValuationChoiceImage, normalizeSavedValuationChoice } from "../../../storefront/product/section/valuation/getValuationChoiceImage";

export default {
  name: "BOrderCartItemDetails",
  components: { UTextValueDashed, UTooltipTips },
  emits: ["open-valuation"],
  props: {
    item: { type: Object, required: true },
    product: Object,
    modern: Boolean,
    inline: Boolean,
    orderOptions: Boolean,
    pricing: Boolean,
    valuation: Boolean,
  },
  data: () => ({ BillingPeriod, unavailableValuationImages: new Set<string>() }),
  computed: {
    valuationRows() {
      const selected = this.item.preferences?.valuation;
      const structure: Valuation.IDataItem[] = this.product?.valuation?.structure ?? [];
      return Object.values(structure).map((field) => {
        const value = selected && Object.hasOwn(selected, field.name) ? selected[field.name] : undefined;
        const values = field.type === "select" && Array.isArray(value) ? value : [value];
        return {
          field,
          choices: values.map((saved) => {
            const value = this.modern ? normalizeSavedValuationChoice(field, saved) : saved;
            const image = getValuationChoiceImage(field, value);
            const label = typeof value === "boolean"
              ? value
                ? field.true_title || this.$t("global.actions.yes")
                : field.false_title || this.$t("global.actions.no")
              : String(value ?? "");
            return { value, image, label };
          }),
        };
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-cart-table-modern {
  &__plan {
    margin-block: 2px;
    font-size: 12px;
    line-height: 18px;
  }
  &__plan-title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    margin-block-end: 4px;
    font-size: 12px;
    line-height: 18px;
    font-weight: 500;
  }
  &__plan-title > img {
    flex: none;
    margin-inline-end: 0 !important;
  }
  &__plan .u--price {
    font-size: 12px;
  }
  &__valuation {
    margin-block-start: 5px;
    text-align: start;
    font-size: 11px;
    line-height: 17px;
    overflow-wrap: anywhere;
  }
  &__valuation > summary {
    display: flex;
    align-items: center;
    gap: 4px;
    width: fit-content;
    min-height: 32px;
    padding-block: 3px;
    color: rgb(var(--v-theme-primary));
    cursor: pointer;
    list-style: none;
  }
  &__valuation > summary::-webkit-details-marker {
    display: none;
  }
  &__valuation > summary:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
    border-radius: 4px;
  }
  &__valuation[open] &__disclosure-icon {
    transform: rotate(180deg);
  }
  &__valuation > .v-btn {
    min-width: 0;
    max-width: 100%;
    margin-inline: 0 !important;
    padding-inline: 0;
    font-size: 11px;
  }
  &__valuation > .v-btn :deep(.v-btn__content) {
    white-space: normal;
    text-align: start;
  }
}

.b-order-cart-table-modern__price-annotations {
  display: contents;
}

.b-order-cart-item-details__pricing {
  margin-block-start: 6px;
  text-align: start;
}
.b-order-cart-item-details__heading {
  margin: 0 0 4px;
  font-size: inherit;
  font-weight: 500;
}
.b-order-cart-item-details__choices,
.b-order-cart-item-details__choice {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.b-order-cart-item-details__thumbnail {
  display: block;
  flex: none;
  border-radius: 4px;
  object-fit: cover;
}
.b-order-cart-item-details__image-trigger {
  display: inline-grid;
  flex: none;
  place-items: center;
  min-inline-size: 28px;
  min-block-size: 28px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: zoom-in;
}
.b-order-cart-item-details__image-trigger:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.b-order-cart-item-details__image-preview {
  display: block;
  inline-size: min(176px, 100%);
  aspect-ratio: 1;
  object-fit: contain;
  border-radius: 6px;
}
@media (max-width: 700px), (pointer: coarse) {
  .b-order-cart-table-modern__valuation > summary,
  .b-order-cart-table-modern__valuation > .v-btn {
    min-height: 44px;
  }
  .b-order-cart-item-details__image-trigger {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}
</style>
