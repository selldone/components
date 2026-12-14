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
  <section class="b-vendor-pricing-add__widget">
    <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ Pricing rule ▂▂▂▂▂▂▂▂▂▂▂▂ -->
    <header class="b-vendor-pricing-add__widget-head">
      <v-icon size="19" aria-hidden="true">percent</v-icon>
      <div>
        <h3>{{ t("editor.rule") }}</h3>
        <p>{{ t("editor.rule_help") }}</p>
      </div>
    </header>
    <u-number-input
      v-model="value"
      :label="t('editor.commission')"
      :min="0"
      :disabled="disabled"
      :messages="
        changed
          ? t('editor.commission_was', { value: percent(pricing.commission) })
          : t('editor.commission_help')
      "
      :error-messages="!valid ? t('editor.commission_error') : undefined"
      suffix="%"
      :text-center="false"
      required
      variant="underlined"
      class="sd-modern-underlined-field b-vendor-pricing-add__commission"
    />
    <!-- Try it: any vendor price through this commission. -->
    <div class="b-vendor-pricing-add__try" aria-live="polite">
      <span class="b-vendor-pricing-add__caption"
        ><v-icon size="13" aria-hidden="true">calculate</v-icon
        >{{ t("editor.try") }}</span
      >
      <div class="b-vendor-pricing-add__try-row">
        <label class="b-vendor-pricing-add__try-input">
          <span>{{ t("editor.vendor_price") }}</span>
          <input
            v-model="price"
            type="number"
            inputmode="decimal"
            min="0"
            step="any"
            dir="ltr"
            :disabled="disabled"
          />
        </label>
        <v-icon
          class="b-vendor-pricing-add__try-arrow"
          size="18"
          aria-hidden="true"
          >{{ arrow }}</v-icon
        >
        <div class="b-vendor-pricing-add__try-output">
          <span>{{ t("editor.product_price") }}</span>
          <strong
            ><bdi>{{
              tryPrice === null
                ? "—"
                : $n(tryPrice, { maximumFractionDigits: 2 })
            }}</bdi
            ><s v-if="changed && tryWas !== null"
              ><bdi>{{ $n(tryWas, { maximumFractionDigits: 2 }) }}</bdi></s
            ></strong
          >
        </div>
      </div>
      <p>
        {{
          tryPrice === null
            ? t("editor.try_invalid")
            : t("editor.earn", {
                amount: $n(tryEarn, { maximumFractionDigits: 2 }),
              })
        }}
      </p>
    </div>
    <!-- Before saving a new commission: what it reprices. -->
    <div
      v-if="changed && (offers || tiers)"
      class="b-vendor-pricing-add__notice"
    >
      <v-icon size="17" aria-hidden="true">refresh</v-icon>
      <div>
        <b>{{ repriceText }}</b>
        <p>
          {{
            t("editor.reprice_note", {
              from: percent(pricing.commission),
              to: percent(commission),
              before: $n(pricedAt(pricing.commission), {
                maximumFractionDigits: 2,
              }),
              after: $n(examplePrice, { maximumFractionDigits: 2 }),
            })
          }}
        </p>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
import UNumberInput from "../../../../ui/number/input/UNumberInput.vue";
import {
  PRICE_FACTOR,
  PricingCopy,
  pricedAt,
  validCommission,
} from "./vendorPricingAdd.ts";

/**
 * The editor's Pricing rule card: the commission field, Try it and, for a plan in use,
 * what saving a new commission reprices.
 */
export default {
  name: "BVendorPricingAddRule",
  mixins: [PricingCopy],
  components: { UNumberInput },
  props: {
    /** The saved plan, or null for a new one. */
    pricing: {},
    commission: {},
    /** Try it: a sample vendor price, never saved. */
    vendorPrice: {},
    disabled: Boolean,
  },
  emits: ["update:commission", "update:vendorPrice"],
  computed: {
    value: {
      get() {
        return this.commission;
      },
      set(value) {
        this.$emit("update:commission", value);
      },
    },
    price: {
      get() {
        return this.vendorPrice;
      },
      set(value) {
        this.$emit("update:vendorPrice", value);
      },
    },
    valid() {
      return validCommission(this.commission);
    },
    /** A valid commission that differs from the saved one. */
    changed() {
      return (
        !!this.pricing &&
        this.valid &&
        Number(this.commission) !== Number(this.pricing.commission)
      );
    },
    /** What a vendor price of 100 sells for. */
    examplePrice() {
      return this.valid ? pricedAt(this.commission) : null;
    },
    tryPrice() {
      return this.valid ? pricedAt(this.commission, this.vendorPrice) : null;
    },
    tryWas() {
      return this.pricing
        ? pricedAt(this.pricing.commission, this.vendorPrice)
        : null;
    },
    tryEarn() {
      return this.tryPrice === null
        ? 0
        : Math.round(
            (this.tryPrice - Number(this.vendorPrice)) * PRICE_FACTOR,
          ) / PRICE_FACTOR;
    },
    offers() {
      return this.pricing?.offers_count || 0;
    },
    tiers() {
      return this.pricing?.tiers_count || 0;
    },
    repriceText() {
      const offers = this.countText("offers", this.offers),
        tiers = this.countText("tiers", this.tiers);
      if (this.offers && this.tiers)
        return this.t("editor.reprice", { offers, tiers });
      return this.offers
        ? this.t("editor.reprice_offers", { offers })
        : this.t("editor.reprice_tiers", { tiers });
    },
    arrow() {
      return this.$vuetify?.locale?.isRtl ? "arrow_back" : "arrow_forward";
    },
  },
  methods: {
    pricedAt,
  },
};
</script>

<style lang="scss" scoped>
// The card, its head and the field type come from BVendorPricingAddModern.
.b-vendor-pricing-add {
  // Commission: 22px value with % right after it. The card class outranks the shared 15px field rule.
  &__widget &__commission.sd-modern-underlined-field {
    :deep(.v-field__input),
    :deep(.v-text-field__suffix) {
      min-height: 38px;
      font-size: 22px !important;
      font-weight: 600;
      line-height: 30px !important;
      font-variant-numeric: tabular-nums;
    }
    :deep(.v-text-field__suffix) {
      padding: 28px 0 8px 6px;
      font-weight: 400;
      color: var(--b-pricing-muted);
      opacity: 1;
    }
    // UNumberInput has no message slot: the same warning marker as the title error.
    &.v-input--error :deep(.v-messages__message)::before {
      content: "warning_amber";
      margin-inline-end: 5px;
      font-family: "Material Icons";
      font-size: 14px;
      font-feature-settings: "liga";
      line-height: 1;
      vertical-align: -2px;
    }
    // The value sizes to its digits so % sits right after it, like the canvas.
    :deep(.v-field__input) {
      flex: 0 1 auto;
      width: auto;
      min-width: 1.2ch;
      padding-inline-start: 0;
      field-sizing: content;
      text-align: start;
    }
  }

  // ― Try it
  &__try {
    margin-block-start: 14px;
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--b-pricing-canvas);
    > p {
      margin: 8px 0 0;
      color: var(--b-pricing-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  &__caption {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--b-pricing-muted);
    font-size: 10px;
    letter-spacing: 0.65px;
    line-height: 15px;
    text-transform: uppercase;
  }
  &__try-row {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    margin-block-start: 8px;
  }
  &__try-input,
  &__try-output {
    flex: 1;
    min-width: 0;
    > span {
      display: block;
      color: var(--b-pricing-muted);
      font-size: 11px;
      line-height: 16px;
    }
  }
  &__try-input input {
    display: block;
    width: 100%;
    height: 38px;
    margin-block-start: 3px;
    padding: 0 11px;
    box-sizing: border-box;
    border: 1px solid var(--b-pricing-border);
    border-radius: 10px;
    outline: 0;
    background: rgb(var(--v-theme-surface));
    color: inherit;
    font: inherit;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    &:focus-visible {
      border-color: rgb(var(--v-theme-primary));
      box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
    }
  }
  // Centred on the 38px vendor price box.
  &__try-arrow {
    flex: none;
    align-self: flex-end;
    margin-block-end: 10px;
    color: var(--b-pricing-muted);
  }
  &__try-output strong {
    display: flex;
    align-items: baseline;
    gap: 8px;
    height: 38px;
    margin-block-start: 3px;
    padding-block-start: 4px;
    box-sizing: border-box;
    font-size: 22px;
    font-weight: 600;
    line-height: 30px;
    font-variant-numeric: tabular-nums;
    s {
      color: var(--b-pricing-muted);
      font-size: 13px;
      font-weight: 400;
    }
  }
  &__notice {
    display: flex;
    gap: 10px;
    margin-block-start: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--b-pricing-inset);
    > .v-icon {
      flex: none;
      margin-block-start: 1px;
    }
    b {
      display: block;
      font-weight: 600;
    }
    p {
      margin: 0;
      color: var(--b-pricing-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
}

@media (max-width: 599.98px) {
  // Phone inputs stay at 16px, the commission value included.
  .b-vendor-pricing-add__widget
    .b-vendor-pricing-add__commission.sd-modern-underlined-field
    :deep(.v-field__input),
  .b-vendor-pricing-add__try-input input {
    font-size: 16px !important;
  }
}
</style>
