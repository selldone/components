<template>
  <dl class="b-order-cart-item-facts">
    <div v-for="row in rows" :key="row.label">
      <dt>{{ row.label }}</dt>
      <dd>
        <b-order-cart-item-code v-if="row.copy" :value="row.value" />
        <span v-else-if="row.tone" class="sd-modern-status sd-modern-status--plain">
          <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + row.tone" aria-hidden="true" />{{ row.value }}
        </span>
        <u-price v-else-if="row.amount != null" :amount="row.amount" :currency="row.currency" />
        <bdi v-else>{{ row.value }}</bdi>
        <bdi v-if="row.note" class="b-order-cart-item-facts__note">{{ row.note }}</bdi>
      </dd>
    </div>
  </dl>
</template>

<script lang="ts">
import type { PropType } from "vue";
import BOrderCartItemCode from "./BOrderCartItemCode.vue";

export type Fact = {
  label: string;
  value?: string;
  amount?: number;
  currency?: string;
  note?: string;
  tone?: "success" | "warning" | "error";
  /** The value is an identifier: a click copies it. */
  copy?: boolean;
};

/** Labels above values, in as many even columns as fit. */
export default {
  name: "BOrderCartItemFacts",
  components: { BOrderCartItemCode },
  props: { rows: { type: Array as PropType<Fact[]>, required: true } },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
  gap: 12px 20px;
  margin: 0;

  > div {
    min-width: 0;
  }
  dt {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 17px;
  }
  dd {
    margin: 1px 0 0;
    font-size: 13px;
    line-height: 19px;
    overflow-wrap: anywhere;
  }
  dd bdi {
    white-space: pre-line;
  }
  dd .sd-modern-status {
    font-size: 13px;
    font-weight: 400;
  }
  &__note {
    display: block;
  }
}
</style>
