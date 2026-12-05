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
  <div class="discount-code-row">
    <Transition name="discount-code-swap" @before-leave="element => { element.inert = true }">
      <div v-if="!show_discount_code_input" class="discount-code-actions">
        <v-btn
          variant="flat" rounded="pill" :loading="busy" aria-expanded="false"
          class="discount-code-toggle" @click="openInput"
        >
          <template #prepend><BadgePercent :size="16" :stroke-width="1.75" aria-hidden="true" /></template>
          <span class="discount-code-caption">{{ modelValue ? $t("global.discount_input.limit", {
            percent: modelValue.percent,
            limit: FormatNumberCurrency(modelValue.limit),
            currency: GetUserSelectedCurrencyName(),
          }) : $t("global.discount_input.action") }}</span>
        </v-btn>
        <button
          v-if="modelValue" type="button" class="discount-code-icon"
          :aria-label="$t('global.actions.delete') + ' · ' + $t('global.discount_input.code_input')"
          :disabled="busy" @click="setDiscountCode(null)">
          <X :size="15" aria-hidden="true" />
        </button>
      </div>

      <form v-else class="discount-code-editor" @submit.prevent="discount_code_code?.trim() && setDiscountCode(discount_code_code)">
        <BadgePercent class="discount-code-mark" :size="16" :stroke-width="1.75" aria-hidden="true" />
        <input ref="editor" v-model="discount_code_code" type="text"
          :placeholder="$t('global.discount_input.code_input')" :aria-label="$t('global.discount_input.code_input')"
          autocomplete="off" autocapitalize="off" :spellcheck="false" :disabled="busy"
          @keydown.esc.prevent="closeInput" />
        <v-btn type="submit" class="discount-code-apply" variant="text"
          :aria-label="$t('global.actions.apply')" :loading="busy" :disabled="busy || !discount_code_code?.trim()">
          <span class="discount-code-apply-label">{{ $t("global.actions.apply") }}</span>
          <Check class="discount-code-apply-icon" :size="16" aria-hidden="true" />
        </v-btn>
        <button type="button" class="discount-code-icon" :aria-label="$t('global.actions.cancel')"
          :disabled="busy" @click="closeInput">
          <X :size="15" aria-hidden="true" />
        </button>
      </form>
    </Transition>
  </div>
</template>

<script lang="ts">
import { BadgePercent, Check, X } from "@lucide/vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";


export default {
  name: "SDiscountCodeInput",
  components: { BadgePercent, Check, X },
  mixins: [CurrencyMixin],
  emits: ["update:modelValue", "loading"],
  props: {
    modelValue: {},
    basket: {},
    loadId: {},
    currency: {},
  },

  data: () => ({
    //-------------- Discount Code ---------------
    show_discount_code_input: false,
    discount_code_code: null,

    busy: false,
    disposed: false,
  }),

  watch: {
    currency() {
      if (!this.busy) this.applyCampaignCode(true);
    },
    loadId(value) {
      if (value) this.setDiscountCode(value.code ?? value);
    },
  },
  mounted() {
    if (this.loadId) this.setDiscountCode(this.loadId.code ?? this.loadId);
    else if (!this.modelValue) this.applyCampaignCode(false);
  },
  beforeUnmount() {
    this.disposed = true;
    if (this.busy) this.$emit("loading", false);
  },

  methods: {
    openInput() {
      this.discount_code_code = this.modelValue?.code ?? "";
      this.show_discount_code_input = true;
      this.$nextTick(() => this.$refs.editor?.focus());
    },
    closeInput() {
      this.show_discount_code_input = false;
      this.$nextTick(() => this.$el.querySelector(".discount-code-toggle")?.focus());
    },
    applyCampaignCode(currencyChanged) {
      const offer = this.getShop().campaign?.discount_code;
      if (offer?.code && offer.currency === this.currency) {
        this.setDiscountCode(offer.code, false);
      } else if (currencyChanged && (this.modelValue || this.basket.discount_id)) {
        this.setDiscountCode(null, false);
      }
    },
    async setDiscountCode(code, notifyError = true) {
      if (this.busy) return;
      const basket = this.basket;
      const currency = this.currency;
      this.busy = true;
      this.$emit("loading", true);
      try {
        const { data } = await axios.put(window.XAPI.PUT_DISCOUNT_CODE(this.shop_name), {
          code: typeof code === "string" ? code.trim() : code,
          currency,
          type: basket.type,
        });
        if (this.disposed || this.basket.id !== basket.id) return;
        if (data.error) {
          if (notifyError && currency === this.currency) NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }

        basket.discount_id = data.discount_code?.id ?? null;
        if (currency !== this.currency) return;
        this.setBasketBill(basket, data.bill);
        this.$emit("update:modelValue", data.discount_code);
        if (data.discount_code) {
          NotificationService.showSuccessAlert(null, this.$t("global.discount_input.notifications.add_success"));
        }
        if (this.show_discount_code_input) this.closeInput();
      } catch (error) {
        if (!this.disposed && currency === this.currency) NotificationService.showLaravelError(error);
      } finally {
        this.busy = false;
        if (!this.disposed) {
          this.$emit("loading", false);
          if (currency !== this.currency) this.applyCampaignCode(true);
        }
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.discount-code-row {
  --code-height: 38px;
  --code-ink: var(--receipt-ink, rgb(var(--v-theme-on-surface)));
  --code-muted: var(--receipt-muted, rgba(var(--v-theme-on-surface), .72));
  --code-line: var(--receipt-line, rgba(var(--v-theme-on-surface), .2));
  --code-tint: var(--receipt-inset, rgba(var(--v-theme-on-surface), .06));
  --code-accent: var(--receipt-mint, currentColor);
  --code-offset: -5px;
  &:dir(rtl) { --code-offset: 5px; }
  position: relative;
  flex: 1 1 0;
  min-inline-size: 0;
  block-size: var(--code-height);
  container: discount-entry / inline-size;
}

.discount-code-actions, .discount-code-editor {
  display: flex;
  align-items: center;
  inline-size: 100%;
  block-size: 100%;
  min-inline-size: 0;
  gap: 4px;
}

.discount-code-toggle {
  max-inline-size: 100%;
  min-inline-size: 0;
  height: 100%;
  padding: 0 11px;
  border: 1px solid var(--code-line);
  background: var(--code-tint);
  color: var(--code-ink);
  :deep(.v-btn__content), .discount-code-caption {
    min-inline-size: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}
.discount-code-toggle, .discount-code-apply {
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
  letter-spacing: normal;
}
.discount-code-editor {
  padding-inline: 8px 2px;
  border: 1px solid var(--code-line);
  border-radius: 9px;
  background: var(--code-tint);
  color: var(--code-muted);
  &:focus-within { border-color: var(--code-accent); }
  input {
    flex: 1 1 0;
    min-inline-size: 0;
    block-size: 100%;
    padding: 0 2px;
    color: var(--code-ink);
    font: inherit;
    outline: none;
    &::placeholder { color: var(--code-muted); opacity: 1; }
  }
}

.discount-code-mark, .discount-code-icon { flex: none; }
.discount-code-icon {
  display: inline-grid;
  place-items: center;
  inline-size: 32px;
  block-size: 100%;
  color: var(--code-muted);
  border-radius: 7px;
  &:hover { color: var(--code-ink); }
}
.discount-code-apply {
  flex: none;
  padding-inline: 9px;
  min-inline-size: 32px;
  height: calc(100% - 4px);
  border-radius: 6px;
  color: var(--code-accent);
}
.discount-code-icon:focus-visible, .discount-code-apply:focus-visible {
  outline: 2px solid var(--code-accent);
  outline-offset: -2px;
}
.discount-code-apply-icon { display: none; }
@container discount-entry (max-width: 240px) {
  .discount-code-apply-label, .discount-code-mark { display: none; }
  .discount-code-apply-icon { display: block; }
}
.discount-code-swap-leave-active { position: absolute; inset: 0; pointer-events: none; }
.discount-code-swap-enter-active { transition: opacity 160ms ease-out, transform 160ms ease-out; }
.discount-code-swap-leave-active { transition: opacity 80ms ease-in; }
.discount-code-swap-enter-from { opacity: 0; transform: translateX(var(--code-offset)); }
.discount-code-swap-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .discount-code-swap-enter-active, .discount-code-swap-leave-active { transition: none; }
}
@media (pointer: coarse) {
  .discount-code-row { --code-height: 46px; }
  .discount-code-icon, .discount-code-apply { min-inline-size: 44px; }
  .discount-code-apply { height: 44px; }
  .discount-code-editor input { font-size: 16px; }
}
</style>
