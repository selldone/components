<template>
  <!-- Shell of the Schedule, Details & pricing and Progress cards of a service order. A finished card folds to one line. -->
  <section class="sd-modern-widget b-order-service-card text-start" :class="{ 'b-order-service-card--folded': folded }" :aria-label="title">
    <!-- The whole folded line opens the card; its title also folds it again. The arrow does both for the keyboard. -->
    <header class="b-order-service-card__header" :class="{ 'service-press': folded }" @click="folded && (open = true)">
      <b-order-processing-icon :name="icon" class="b-order-service-card__icon" />
      <div class="b-order-service-card__heading" :class="{ 'service-press': done }" @click.stop="done && (open = !open)">
        <h2>
          {{ title }}
          <span v-if="count" class="b-order-service-card__count">{{ $n(count) }}</span>
          <b-order-step-status :status="folded ? 'complete' : status" class="b-order-service-card__step" />
        </h2>
        <p v-if="!folded && subtitle">{{ subtitle }}</p>
      </div>
      <div class="b-order-service-card__end">
        <span v-if="folded" class="service-muted"><slot name="summary"></slot></span>
        <slot v-else name="end"></slot>
      </div>
      <v-btn
        v-if="done"
        icon
        variant="text"
        class="b-order-service-card__toggle"
        :aria-expanded="!folded"
        :aria-label="$t(folded ? 'order_service.open' : 'order_service.close', { title })"
        @click.stop="open = !open"
      >
        <b-order-processing-icon name="chevron" :size="18" :class="{ 'rotate-180': !folded }" />
      </v-btn>
    </header>
    <slot v-if="!folded"></slot>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BOrderStepStatus from "../../icon/BOrderStepStatus.vue";

const props = defineProps<{
  icon: "calendar" | "service" | "checklist";
  title: string;
  subtitle?: string;
  count?: number;
  status?: "complete" | "active" | null;
  /** The card's job is over: it shows one line with its summary until it is opened. */
  done?: boolean;
}>();
const open = defineModel<boolean>("open", { default: false });
const folded = computed(() => !!props.done && !open.value);
</script>

<style lang="scss" scoped>
.b-order-service-card {
  container: service-card / inline-size;
  // Shared by everything drawn inside the three cards; theme colors keep the dark window readable.
  --service-ok: color-mix(in srgb, rgb(var(--v-theme-success)) 72%, rgb(var(--v-theme-on-surface)));
  --service-bad: color-mix(in srgb, rgb(var(--v-theme-error)) 80%, rgb(var(--v-theme-on-surface)));
  --service-warn: color-mix(in srgb, rgb(var(--v-theme-warning)) 50%, rgb(var(--v-theme-on-surface)));
  --service-warn-line: color-mix(in srgb, rgb(var(--v-theme-warning)) 38%, rgb(var(--v-theme-surface)));
  --service-warn-tint: color-mix(in srgb, rgb(var(--v-theme-warning)) 8%, rgb(var(--v-theme-surface)));
  --service-line-strong: rgba(var(--v-theme-on-surface), 0.28);
  --service-tree: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 21%, rgb(var(--v-theme-surface)));
  // 1 from left to right, -1 from right to left.
  --service-reading: 1;
  .v-locale--is-rtl & { --service-reading: -1; :deep(.service-eyebrow) { font-size: 11px; letter-spacing: 0; } }
  scroll-margin-block-start: 90px;

  &.sd-modern-widget {
    padding: 20px;
    margin-block-end: 18px;
    border-radius: 16px;
    font-family: inherit;
    font-size: 13px;
    line-height: 19px;
  }
  &--folded.sd-modern-widget { padding-block: 12px; padding-inline: 20px 14px; }

  &__header {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 4px 10px;
    margin-block-end: 14px;
  }
  &--folded &__header { align-items: center; margin-block-end: 0; }
  &__icon { margin-block-start: 1px; }
  &__heading {
    flex: 1 1 320px;
    min-width: 0;
    h2 {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0 9px;
      margin: 0;
      font-family: inherit;
      font-size: 18px;
      font-weight: 500;
      line-height: 24px;
      letter-spacing: 0;
    }
    p { margin: 3px 0 0; color: var(--sd-modern-muted); font-size: 13px; line-height: 19px; }
  }
  &--folded &__heading { flex-basis: 0; }
  &__count { color: var(--sd-modern-muted); font-size: 14px; font-weight: 400; }
  &__step { margin-inline-start: 0; }
  &__end { display: flex; align-items: center; gap: 16px; min-height: 26px; }
  &__toggle.v-btn { --v-btn-height: 32px; flex: none; margin-block: -9px; width: 44px; height: 44px; border-radius: 9px; }

  @container service-card (max-width: 640px) {
    &__header { margin-block-end: 14px; }
    &__end { padding-inline-start: 32px; }
    &__heading { flex-basis: calc(100% - 90px); }
  }
  @media (max-width: 600px) {
    &.sd-modern-widget { padding: 17px 14px; }
    &--folded.sd-modern-widget { padding-block: 12px; padding-inline: 14px 6px; }
  }

  // ━━━━━━━━━ Small parts the three cards share ━━━━━━━━━
  :deep(.service-muted) { color: var(--sd-modern-muted); font-size: 12.5px; font-weight: 400; line-height: 18px; }
  :deep(.service-eyebrow) { color: var(--sd-modern-muted); font-size: 10px; font-weight: 400; line-height: 15px; letter-spacing: 0.65px; text-transform: uppercase; }
  :deep(.service-name) { display: block; font-size: 14px; font-weight: 500; line-height: 20px; overflow-wrap: anywhere; }
  :deep(.service-thumb) { flex: none; width: 42px; height: 42px; object-fit: cover; border-radius: 9px; background: var(--sd-modern-inset); }
  :deep(.service-status) { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 500; line-height: 18px; }
  :deep(.service-status--bad) { color: var(--service-bad); }
  :deep(.service-dot) { flex: none; width: 6px; height: 6px; border-radius: 50%; background: rgba(var(--v-theme-on-surface), 0.36); }
  :deep(.service-dot--ok) { background: rgb(var(--v-theme-success)); }
  :deep(.service-dot--warn) { background: rgb(var(--v-theme-warning)); }
  :deep(.service-dot--bad) { background: rgb(var(--v-theme-error)); }
  :deep(.service-dot--info) { background: rgb(var(--v-theme-primary)); }
  :deep(.service-note) { display: flex; align-items: flex-start; gap: 8px; margin: 0; color: var(--sd-modern-muted); font-size: 13px; line-height: 19px; > svg { margin-block-start: 1px; } }
  :deep(.service-block-title) { display: flex; align-items: center; gap: 8px; min-width: 0; margin: 0; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 20px; letter-spacing: 0; > svg { flex: none; color: var(--sd-modern-muted); } }
  :deep(.service-field) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    > :first-child { font-size: 12.5px; font-weight: 500; line-height: 18px; }
    > :is(input, .service-field__box) {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      height: 44px;
      padding: 0 12px;
      border: 1px solid rgba(var(--v-theme-on-surface), 0.22);
      border-radius: 9px;
      background: rgb(var(--v-theme-surface));
      color: rgb(var(--v-theme-on-surface));
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      &:focus-visible, &:has(input:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -1px; }
    }
    > .service-field__box {
      padding: 0;
      > input { flex: 1; width: 40px; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; color: inherit; font-size: 15px; font-weight: 600; text-align: center; appearance: textfield; }
      > input::-webkit-inner-spin-button { appearance: none; }
      > span { color: var(--sd-modern-muted); font-size: 13px; }
      > .v-btn { --v-btn-height: 28px; flex: none; width: 42px; height: 42px; border-radius: 9px; }
    }
    > .service-field__box--money { gap: 8px; padding: 0 12px; > input { font-size: 14px; font-weight: 400; text-align: start; } }
    > input::-webkit-calendar-picker-indicator { order: -1; margin-inline: 0 10px; }
    // A chosen date reads in words; the browser's own field shows while it is edited.
    &:has(> bdi) { position: relative; }
    > input:not(:focus):has(+ bdi) { color: transparent; }
    > input:focus + bdi { display: none; }
    > bdi { position: absolute; inset-inline-start: 43px; inset-block-end: 12px; font-size: 14px; font-weight: 400; line-height: 20px; pointer-events: none; }
    @media (max-width: 600px) { > input, > .service-field__box > input { font-size: 16px; } }
  }
  // A vendor's services hang from its logo like branches; a row sets where its branch meets it.
  :deep(.service-tree > *) {
    position: relative;
    margin-inline-start: 38px;
    // The gap reaches over the border and the space around a row, so the trunk has no breaks.
    &::before, &::after { content: ""; position: absolute; inset-inline-start: var(--branch-x, -16px); inset-block-start: calc(var(--branch-gap, 1px) * -1); pointer-events: none; }
    &:not(:last-child)::before { inset-block-end: calc(var(--branch-gap, 1px) * -1); border-inline-start: 1.5px solid var(--service-tree); }
    &::after {
      box-sizing: border-box;
      width: 23px;
      height: calc(var(--branch-y, 31px) + var(--branch-gap, 1px));
      border: solid var(--service-tree);
      border-width: 0 0 1.5px;
      border-inline-start-width: 1.5px;
      border-end-start-radius: 10px;
    }
  }
  @container service-card (max-width: 640px) {
    :deep(.service-tree > *) { margin-inline-start: 28px; &::after { width: 13px; } }
  }
  // Folded rows open with a click anywhere on them.
  .service-press, :deep(.service-press) { cursor: pointer; }
  :deep(.service-press--row) { &:hover { background: rgba(var(--v-theme-on-surface), 0.025); } }
  // One text size for the whole amount; the shared price shrinks its fraction.
  :deep(.u--price) { min-height: 0; font: inherit; color: inherit; .small { font-size: inherit !important; font-weight: inherit; } }
  :deep(.service-link.v-btn) {
    --v-btn-height: 36px;
    min-width: 0;
    min-height: 36px;
    height: auto;
    padding: 0;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0 !important;
    text-transform: none;
    > .v-btn__overlay { display: none; }
    &:hover { text-decoration: underline; text-underline-offset: 3px; }
    // The page's older stylesheet repaints this class in another blue.
    &.text-primary { color: rgb(var(--v-theme-primary)) !important; }
  }
  :deep(.service-button.v-btn) {
    min-height: 44px;
    font-size: 14px;
    border-color: var(--service-line-strong);
  }
  :deep(.service-button.v-btn--disabled.v-btn--variant-flat) { background: rgba(var(--v-theme-on-surface), 0.08) !important; color: var(--sd-modern-muted) !important; opacity: 1; > .v-btn__overlay { opacity: 0; } }
  :deep(.service-button--soft.v-btn) { border-color: var(--sd-modern-border); }
  :deep(.service-button--danger.v-btn) { color: var(--service-bad); border-color: color-mix(in srgb, rgb(var(--v-theme-error)) 34%, rgb(var(--v-theme-surface))); }
  // Arrows and hand-over glyphs follow the reading direction.
  :deep(.service-turn) { transform: scaleX(var(--service-reading)); }
  :deep(.service-next) { transform: rotate(calc(-90deg * var(--service-reading))); }
  :deep(.service-back) { transform: rotate(calc(90deg * var(--service-reading))); }
  @media (max-width: 600px), (pointer: coarse) {
    :deep(.service-link.v-btn) { min-height: 44px; }
  }
}
</style>
