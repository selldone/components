<template>
  <section class="b-order-cart-item-block">
    <header>
      <h3><b-order-processing-icon v-if="icon" :name="icon" :size="17" />{{ title }}</h3>
      <slot name="end" />
    </header>
    <slot />
  </section>
</template>

<script lang="ts">
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

/** One titled part of an opened basket item. */
export default {
  name: "BOrderCartItemBlock",
  components: { BOrderProcessingIcon },
  props: { icon: String, title: { type: String, required: true } },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-block {
  min-width: 0;

  > header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 2px 14px;
    margin-block-end: 10px;
  }
  h3 {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 13.5px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: 0;
  }
  h3 > svg {
    color: var(--sd-modern-muted);
  }
}
</style>
