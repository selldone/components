<template>
  <table class="b-order-cart-item-answers" :class="{ 'b-order-cart-item-answers--priced': !!effects }">
    <thead>
      <tr>
        <th scope="col">{{ $t("process_center.modern." + (plain ? "basket_code_field" : "basket_question")) }}</th>
        <th scope="col">{{ $t("process_center.modern." + (plain ? "basket_code_value" : "basket_answer")) }}</th>
        <th v-if="effects" scope="col">{{ $t("process_center.modern.basket_price") }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.name">
        <th scope="row"><bdi>{{ row.title }}</bdi></th>
        <td>
          <div v-for="(choice, index) in row.choices" :key="index" class="b-order-cart-item-answers__choice">
            <button
              v-if="choice.image && !failed.has(choice.image)"
              type="button"
              class="b-order-cart-item-answers__picture"
              aria-haspopup="dialog"
              :aria-label="[$t('global.actions.show_preview'), row.title, choice.label].join(' · ')"
              @click="$emit('preview', choice, $event)"
            >
              <img :src="choice.image" alt="" width="36" height="36" loading="lazy" @error="failed.add(choice.image)" />
            </button>
            <div>
              <bdi>{{ choice.label }}</bdi>
              <span v-if="choice.description" class="b-order-cart-item-answers__note">{{ choice.description }}</span>
            </div>
          </div>
          <template v-for="file in row.files ?? []" :key="file.id">
            <component
              :is="downloadable ? 'button' : 'span'"
              :type="downloadable ? 'button' : undefined"
              class="b-order-cart-item-answers__file"
              @click="downloadable && $emit('download', file)"
            >
              <b-order-processing-icon :name="downloadable ? 'download' : 'file'" :size="15" />
              <bdi dir="ltr">{{ file.filename }}</bdi>
              <small v-if="file.size">{{ fileSize(file.size, getCurrentLanguage().full_locale) }}</small>
            </component>
          </template>
          <span v-if="!row.choices.length && !row.files?.length" class="b-order-cart-item-answers__empty">{{ $t("process_center.modern.basket_valuation_no_answer") }}</span>
        </td>
        <td v-if="effects">
          <bdi v-if="effects[row.name]" dir="ltr">
            <template v-if="effects[row.name].operation === 'multiply'">×{{ effects[row.name].value }}</template>
            <template v-else>{{ effects[row.name].value < 0 ? "−" : "+" }}<u-price :amount="Math.abs(effects[row.name].value)" :currency="currency" /></template>
          </bdi>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts">
import type { PropType } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { fileSize, type FormEffect } from "./basket-item";

export type AnswerRow = {
  name: string;
  title: string;
  choices: { label: string; description?: string; image?: string | null }[];
  files?: Record<string, any>[];
};

/** Saved answers of a form, one question in a row. */
export default {
  name: "BOrderCartItemAnswers",
  components: { BOrderProcessingIcon },
  emits: ["preview", "download"],
  props: {
    rows: { type: Array as PropType<AnswerRow[]>, required: true },
    /** What each answer did to the price, by field name. */
    effects: Object as PropType<Record<string, FormEffect>>,
    currency: String,
    downloadable: Boolean,
    /** Fields and values of a delivered code instead of questions and answers. */
    plain: Boolean,
  },
  data: () => ({ failed: new Set<string>() }),
  methods: { fileSize },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-answers {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
  line-height: 19px;

  // This table sits in a cell of the order table, whose compact cell rules reach every nested cell.
  &.b-order-cart-item-answers :is(th, td) {
    padding: 9px 0 !important;
    border-block-end: 1px solid rgba(var(--v-theme-on-surface), 0.06);
    font-weight: 400;
    text-align: start;
    vertical-align: middle;
    overflow-wrap: anywhere;
  }
  &.b-order-cart-item-answers th {
    padding-inline-end: 12px !important;
    color: var(--sd-modern-muted);
  }
  &.b-order-cart-item-answers thead th {
    width: 62%;
    padding-block: 0 5px !important;
    border-color: var(--sd-modern-border);
    font-size: 10px !important;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }
  &.b-order-cart-item-answers thead th:first-child {
    width: 38%;
  }
  &--priced.b-order-cart-item-answers thead th:nth-child(2) {
    width: 42%;
  }
  &--priced.b-order-cart-item-answers :is(thead th, tbody td):nth-child(3) {
    width: 20%;
    padding-inline-end: 0 !important;
    font-variant-numeric: tabular-nums;
    text-align: end;
  }
  &--priced.b-order-cart-item-answers tbody td:nth-child(3) {
    font-weight: 500;
  }
  &__choice {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  &__choice + &__choice {
    margin-block-start: 6px;
  }
  &__choice > div {
    min-width: 0;
    white-space: pre-line;
  }
  &__picture {
    flex: none;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    box-shadow: 0 0 0 1px var(--sd-modern-border);
    cursor: zoom-in;
  }
  &__picture > img {
    display: block;
    border-radius: 8px;
    object-fit: cover;
  }
  &__note {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
  }
  &__file {
    display: flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 500;
    text-align: start;
  }
  button.b-order-cart-item-answers__file {
    color: rgb(var(--v-theme-primary));
    cursor: pointer;
  }
  button.b-order-cart-item-answers__file:hover bdi {
    text-decoration: underline;
  }
  &__file > bdi {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__file > small {
    flex: none;
    color: var(--sd-modern-muted);
    font-size: inherit;
    font-weight: 400;
  }
  &__empty {
    color: var(--sd-modern-muted);
  }
  button:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }
  @media (max-width: 700px), (pointer: coarse) {
    button.b-order-cart-item-answers__file {
      min-height: 44px;
    }
  }
}
</style>
