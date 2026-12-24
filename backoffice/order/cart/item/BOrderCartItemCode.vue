<template>
  <span class="b-order-cart-item-code">
    <button type="button" :aria-label="[$t('global.actions.copy'), label, value].filter(Boolean).join(' ')" @click.stop="copy">
      <span v-if="label" class="b-order-cart-item-code__label">{{ label }}</span>
      <bdi dir="ltr">{{ value }}</bdi>
      <b-order-processing-icon
        :name="copied ? 'check' : 'copy'"
        :size="13"
        class="b-order-cart-item-code__sign"
        :class="{ 'b-order-cart-item-code__sign--copied': copied }"
      />
    </button>
    <span class="b-order-cart-item-code__tip" role="status">{{ copied ? $t("process_center.modern.basket_copied") : "" }}</span>
  </span>
</template>

<script lang="ts">
import { ExecuteCopyToClipboard } from "@selldone/components-vue/directives/copy/CopyDirective";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

/** An identifier that is its own copy button. */
export default {
  name: "BOrderCartItemCode",
  components: { BOrderProcessingIcon },
  props: { label: String, value: { type: String, required: true } },
  data: () => ({ copied: false, timer: undefined as ReturnType<typeof setTimeout> | undefined }),
  beforeUnmount() {
    clearTimeout(this.timer);
  },
  methods: {
    async copy() {
      try {
        await navigator.clipboard.writeText(this.value);
      } catch {
        // Browsers offer the clipboard API on secure pages only.
        return ExecuteCopyToClipboard(this, this.value);
      }
      this.copied = true;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => (this.copied = false), 1600);
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-code {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: calc(100% + 10px);
  margin-inline: -5px;

  > button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    min-height: 22px;
    padding: 0 5px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-size: 12px;
    line-height: 18px;
    text-align: start;
    cursor: copy;
    transition: background-color 0.16s;
  }
  > button:hover {
    background: rgba(var(--v-theme-primary), 0.08);
  }
  > button:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 1px;
  }
  bdi {
    min-width: 0;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  &__label {
    flex: none;
    color: var(--sd-modern-muted);
    white-space: nowrap;
  }
  &__sign {
    color: rgb(var(--v-theme-primary));
    opacity: 0;
  }
  > button:is(:hover, :focus-visible) .b-order-cart-item-code__sign,
  &__sign--copied {
    opacity: 1;
  }
  &__sign--copied {
    color: rgb(var(--v-theme-success));
    stroke-width: 2.8;
  }
  &__tip {
    position: absolute;
    z-index: 2;
    inset-block-start: calc(100% + 3px);
    inset-inline-start: 0;
    padding: 3px 9px;
    border-radius: 7px;
    background: #212121;
    color: #fff;
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
    pointer-events: none;
  }
  &__tip:empty {
    display: none;
  }
  @media (max-width: 700px), (pointer: coarse) {
    > button {
      min-height: 44px;
      margin-block: -9px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    > button {
      transition: none;
    }
  }
}
</style>
