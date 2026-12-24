<template>
  <b-order-cart-item-block class="b-order-cart-item-delivery" icon="key" :title="$t('process_center.modern.basket_codes')">
    <template #end>
      <span class="b-order-cart-item-delivery__actions">
        <button v-if="ready.length" type="button" :aria-pressed="shown" @click="shown = !shown">
          {{ $t(shown ? "process_center.modern.basket_codes_hide" : "process_center.modern.basket_codes_show") }}
        </button>
        <router-link v-if="ready.length < codes.rows.length" :to="to">
          {{ $t(readonly ? "process_center.modern.virtual_open_form" : "process_center.modern.basket_codes_add") }}<b-order-processing-icon name="arrow" :size="14" class="b-order-cart-item-delivery__arrow" />
        </router-link>
      </span>
    </template>

    <b-order-cart-item-answers v-if="codes.rows.length === 1" plain :rows="single" />
    <div v-else class="b-order-cart-item-delivery__scroll" tabindex="0" role="group" :aria-label="$t('process_center.modern.basket_codes')">
      <table>
        <thead>
          <tr>
            <th v-for="field in codes.fields" :key="field.name" scope="col">{{ field.title }}</th>
            <th scope="col">{{ $t("global.commons.state") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in codes.rows" :key="row.key">
            <td v-for="(value, index) in row.values" :key="index">
              <bdi v-if="value" dir="ltr">{{ shown ? value : maskCode(value) }}</bdi>
              <span v-else-if="!row.status && !index" class="b-order-cart-item-delivery__empty">{{ $t("process_center.modern.basket_codes_empty") }}</span>
            </td>
            <td>
              <span class="sd-modern-status sd-modern-status--plain">
                <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + tone(row.status)" aria-hidden="true" />{{ $t(state(row.status)) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </b-order-cart-item-block>
</template>

<script lang="ts">
import type { PropType } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { deliveryCodes, maskCode } from "./basket-item";
import BOrderCartItemAnswers, { type AnswerRow } from "./BOrderCartItemAnswers.vue";
import BOrderCartItemBlock from "./BOrderCartItemBlock.vue";

/** The codes, keys or tickets kept for a virtual product. They stay masked until someone asks for them. */
export default {
  name: "BOrderCartItemDelivery",
  components: { BOrderCartItemAnswers, BOrderCartItemBlock, BOrderProcessingIcon },
  props: {
    codes: { type: Object as PropType<NonNullable<ReturnType<typeof deliveryCodes>>>, required: true },
    /** The page where missing codes are added. */
    to: { type: Object, required: true },
    /** The reader can open that page, but only the shop adds a code there. */
    readonly: Boolean,
  },
  data: () => ({ shown: false }),
  computed: {
    ready() {
      return this.codes.rows.filter((row) => row.status);
    },
    single(): AnswerRow[] {
      return this.codes.fields.map((field, index) => {
        const value = this.codes.rows[0].values[index];
        return { ...field, choices: value ? [{ label: this.shown ? value : maskCode(value) }] : [] };
      });
    },
  },
  methods: {
    maskCode,
    tone(status: string | null) {
      return !status ? "warning" : status === "Canceled" ? "error" : "success";
    },
    state(status: string | null) {
      if (!status) return "process_center.modern.basket_codes_missing";
      return { Payed: "global.status.sold", Canceled: "global.status.canceled" }[status] ?? "global.status.reserved";
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-delivery {
  &__actions {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0 18px;
  }
  &__actions > :is(a, button) {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 0;
    border: 0;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
    cursor: pointer;
  }
  &__actions > :is(a, button):hover {
    text-decoration: underline;
  }
  &__actions > :is(a, button):focus-visible,
  &__scroll:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
    border-radius: 4px;
  }
  .v-locale--is-rtl &__arrow {
    transform: scaleX(-1);
  }
  &__scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 13px;
    line-height: 19px;
  }
  // This table sits in a cell of the order table, whose compact cell rules reach every nested cell.
  &__scroll.b-order-cart-item-delivery__scroll :is(th, td) {
    padding: 9px 0 !important;
    padding-inline-end: 16px !important;
    border-block-end: 1px solid rgba(var(--v-theme-on-surface), 0.06);
    font-weight: 400;
    text-align: start;
    white-space: nowrap;
  }
  &__scroll.b-order-cart-item-delivery__scroll td:first-child {
    font-weight: 500;
  }
  &__scroll.b-order-cart-item-delivery__scroll th {
    padding-block: 0 5px !important;
    border-color: var(--sd-modern-border);
    color: var(--sd-modern-muted);
    font-size: 10px !important;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }
  &__empty {
    color: var(--sd-modern-muted);
    font-weight: 400;
  }
  @media (max-width: 700px), (pointer: coarse) {
    &__actions > :is(a, button) {
      min-height: 44px;
    }
  }
}
</style>
