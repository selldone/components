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
  <span
    v-if="!notShowZero || amount"
    :class="{
      medium: medium,
      large: large,
      'x-large': xLarge,
      dark: dark,
      '-invalid': !is_valid_amount,
      'u--price--line-through': lineThrough && is_valid_amount,
    }"
    :style="{ 'min-height': minHeight }"
    class="u--price"
  >
    <span v-if="is_valid_amount" class="u--price__value">
      <span v-if="isUnicode && !at_end">{{
        GetUserSelectedCurrencyName(currency_code, true)
      }}{{ symbol_space ? "\u00a0" : "" }}</span>{{ compact ? compact_amount : absolute_part
        }}<span v-if="!compact" class="small">{{ fraction_part }}</span>
      <span v-if="!isUnicode" class="mx-2 cur-name">{{
        GetUserSelectedCurrencyName(currency_code, true)
      }}</span>

      <!-- A real space replaces the start margin; null keeps the legacy margin-only gap. -->
      <span v-if="isUnicode && at_end" :class="symbol_space === null ? 'mx-1' : 'me-1'">{{ symbol_space ? "\u00a0" : "" }}{{
        GetUserSelectedCurrencyName(currency_code, true)
      }}</span>
    </span>
    <template v-else>
      {{ amount }}
      <small class="font-weight-medium text-red" style="font-size: 10px"
        >[{{ $t("global.commons.invalid") }}]</small
      >
    </template>

    <v-tooltip
      v-if="!is_valid_amount"
      activator="parent"
      content-class="text-start bg-black"
      location="bottom"
      max-width="320"
    >
      <b>Invalid amount!</b> <br />
      {{
        `⚡ To address the issue, navigate to Shop > Accounting > Exchange > Add Exchange Rate.`
      }}
      <hr />
      <div>
        Amount: {{ amount === null || amount === undefined ? "Null" : amount }},
        Currency: {{ currency_code }}
      </div>
    </v-tooltip>
  </span>
</template>

<script lang="ts">
import { CurrencyHelper } from "@selldone/core-js/helper/currency/CurrencyHelper";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";

export default {
  name: "UPrice",
  mixins: [CurrencyMixin],
  emits: ["update:amount"],
  props: {
    amount: {},
    currency: {}, // null: apply user selected currency (+ Accept currency object / string code)
    lineThrough: {
      type: Boolean,
      default: false,
    },
    medium: {
      type: Boolean,
      default: false,
    },

    large: {
      type: Boolean,
      default: false,
    },
    xLarge: {
      type: Boolean,
      default: false,
    },
    minHeight: {
      default: "unset",
    },
    dark: {
      type: Boolean,
      default: false,
    },
    notShowZero: {
      type: Boolean,
      default: false,
    },
    compact: Boolean,
  },

  computed: {
    /**
     * At times, when the number is incorrect (like when an exchange rate is unavailable), we might return an error message or an emoji.
     * @returns {boolean}
     */
    is_valid_amount() {
      return (
        this.amount !== null && this.amount !== undefined && !isNaN(this.amount)
      );
    },

    currency_code() {
      let out = this.isObject(this.currency)
        ? this.currency.code
        : this.currency;

      return out ? out : this.GetUserSelectedCurrency()?.code;
    },
    formatted_number() {
      if (!this.is_valid_amount) return null;
      return this.FormatNumberCurrency(this.amount, this.currency_code);
    },
    // Storefront prices use the shopper's decimal separator ("29,90" in German).
    decimal_index() {
      return this.formatted_number?.indexOf(this.PriceDecimalSeparator()) ?? -1;
    },
    absolute_part() {
      if (!this.is_valid_amount) return this.amount;
      return this.decimal_index < 0
        ? this.formatted_number
        : this.formatted_number.slice(0, this.decimal_index);
    },
    fraction_part() {
      if (!this.is_valid_amount || this.decimal_index < 0) return "";
      return this.formatted_number.slice(this.decimal_index).substring(0, 9);
    },
    compact_amount() {
      // Read the integer back from its digits: "1.200" is 1200 in German, not 1.2.
      const digits = Number(String(this.absolute_part).replace(/\D/g, ""));
      const value = /[-−]/.test(this.absolute_part) ? -digits : digits;
      return this.numeralFormat(value, "0.[0]a").replace(
        ".",
        this.PriceDecimalSeparator(),
      );
    },
    symbol_space() {
      return this.PriceSymbolSpace();
    },
    currency_name() {
      return this.GetUserSelectedCurrencyName(this.currency_code, true);
    },
    isUnicode() {
      return (
        this.currency_name ===
        CurrencyHelper.GetUserSelectedCurrencyUnicode(
          this.GetUserSelectedCurrency(this),
          this.currency_code,
        )
      );
    },

    shop() {
      return this.getShop();
    },
    // ―――――――――――――――――――――― Reverse currency sign position ――――――――――――――――――――――

    at_end() {
      if (this.shop && this.shop.theme && this.shop.theme.reverse_currency)
        return true;

      return CurrencyHelper.GetUserSelectedCurrencySignAtEnd(
        this.GetUserSelectedCurrency(this),
        this.currency_code,
      );
    },
  },

  watch:{
    amount(){
    this.autoFix()
    }
  },

  created() {
    this.autoFix()
  },

  methods:{
    autoFix(){
      // if number contains ',' for string part then remove it
      if (this.amount && typeof this.amount === 'string') {
        let corrected = this.amount.replace(/,/g, '');
        // Remove other strings:
        corrected = corrected.replace(/[^0-9.-]/g, '');

        if (!corrected || !/[0-9]/.test(corrected)) return;

        const parsed = parseFloat(corrected);
        if (!Number.isFinite(parsed)) return;

        this.$emit('update:amount', parsed);

       // console.log('Invalid number as price | Auto corrected:',this.amount  ,'-.',corrected);
      }
    }
  }
};
</script>

<style lang="scss" scoped>
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */
.u--price {
  font-weight: 600;
  unicode-bidi: plaintext;
  unicode-bidi: -webkit-isolate; // Solve invalid sign position in safari
  transition: all 0.5s;

  span {
    unicode-bidi: initial;
  }

  &.-invalid {
    color: red;
  }

  &.dark {
    color: #fff;
  }

  .small {
    font-size: 0.65em !important;
    font-weight: 500;
  }

  &.medium {
    font-size: 1.3rem;
  }

  &.large {
    font-size: 1.6rem;
  }

  &.x-large {
    font-size: 2.4rem;
  }

  .cur-name {
    font-size: 10px !important;
  }
}

// One intrinsic box keeps the stroke level across currency and smaller decimals.
.u--price--line-through > .u--price__value,
.text-decoration-line-through .u--price__value,
.line-through .u--price__value {
  display: inline-block;
  position: relative;
  vertical-align: baseline;
  white-space: nowrap;
  text-decoration: none;

  &::after {
    content: "";
    position: absolute;
    inset-inline: 0;
    inset-block-start: 50%;
    border-block-start: 1px solid currentColor;
    pointer-events: none;
  }
}
</style>
