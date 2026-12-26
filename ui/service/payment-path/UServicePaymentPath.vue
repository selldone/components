<template>
  <s-article-flow
    class="u-service-payment-path"
    :block="block"
    :legend-labels="{ data: block.title }"
    compact
  >
    <template #caption>
      <figcaption class="d-sr-only">{{ block.title }}</figcaption>
    </template>
    <template #stage-decoration="{ boxes, size }">
      <svg
        v-if="size"
        class="u-service-payment-path__route no-inv"
        :viewBox="`0 0 ${size.w} ${size.h}`"
        aria-hidden="true"
        focusable="false"
      >
        <g
          v-for="(link, index) in serviceConnectors(boxes)"
          :key="index"
          :style="{ '--wire-delay': 0.32 + index * 1.3 + 's' }"
        >
          <path :d="link.path" />
          <path class="route-line" :d="link.path" pathLength="100" />
          <path class="route-traveler route-halo" :d="link.path" pathLength="100" />
          <path class="route-traveler" :d="link.path" pathLength="100" />
          <circle :cx="link.x" :cy="link.y" r="3.1" />
          <path class="route-tip" :d="link.tip" />
        </g>
      </svg>
    </template>
    <template #node-icon="{ node }">
      <u-service-payment-step class="u-service-payment-path__step" :step="node.id" />
    </template>
    <template #node-caption="{ node }">
      <span v-if="'isAmount' in node && node.isAmount" class="u-service-payment-path__step-note is-amount">
        <slot name="amount" :node="node">{{ node.caption }}</slot>
      </span>
      <span v-else-if="node.caption" class="u-service-payment-path__step-note">
        {{ node.caption }}
      </span>
    </template>
  </s-article-flow>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import SArticleFlow from "../../../article/add-on/flowchart/SArticleFlow.vue";
import type { ApiDocFlowBlock, ApiDocFlowBox } from "../../../article/add-on/flowchart/flow-content";
import UServicePaymentStep from "./UServicePaymentStep.vue";

export default defineComponent({
  name: "UServicePaymentPath",
  components: { SArticleFlow, UServicePaymentStep },
  props: {
    block: { type: Object as PropType<ApiDocFlowBlock>, required: true },
  },
  methods: {
    // Use the renderer’s measured anchors so wrapping and RTL keep the direction of travel.
    serviceConnectors(boxes: Record<string, ApiDocFlowBox>) {
      const links = [];
      for (const edge of this.block.edges) {
        const from = boxes[edge.from], to = boxes[edge.to];
        if (!from?.anchor || !to?.anchor) return [];
        const a = from.anchor, b = to.anchor;
        // The illustration's platform sits at 60% of the anchor height.
        if (to.y >= from.y + from.h - 1) {
          const x = a.x + a.w / 2, y = a.y + a.h;
          const endX = b.x + b.w / 2, endY = b.y - 4;
          const middle = (y + endY) / 2;
          const run = Math.min(16, (endY - y) * 0.2);
          links.push({
            x, y,
            path: `M${x} ${y} v${run} C${x} ${middle} ${endX} ${middle} ${endX} ${endY - run} V${endY}`,
            tip: `M${endX - 4} ${endY - 5} l4 5 4 -5`,
          });
        } else {
          const dir = b.x > a.x ? 1 : -1;
          const x = dir > 0 ? a.x + a.w : a.x, y = a.y + a.h * 0.6;
          const endX = dir > 0 ? b.x - 4 : b.x + b.w + 4, endY = b.y + b.h * 0.6;
          const middle = (x + endX) / 2;
          const run = dir * Math.min(16, Math.abs(endX - x) * 0.2);
          links.push({
            x, y,
            path: `M${x} ${y} h${run} C${middle} ${y} ${middle} ${endY} ${endX - run} ${endY} H${endX}`,
            tip: `M${endX - dir * 5} ${endY - 4} l${dir * 5} 4 ${-dir * 5} 4`,
          });
        }
      }
      return links;
    },
  },
});
</script>

<style lang="scss" scoped>
.u-service-payment-path.api-doc-content {
  --route-blue: #0964e2;
  --route-light: #b6d2fb;
  --route-amount: #0656c5;
  --route-offset: 34px;
  .v-theme--dark & {
    --route-blue: #74afff;
    --route-light: #3f669c;
    --route-amount: #94c0ff;
  }
  :deep(.api-doc-content__flow) {
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
  }
  :deep(.api-doc-content__stage) {
    grid-auto-rows: 1fr;
    padding: 0 0 var(--route-offset);
    --doc-flow-compact-gap: clamp(34px, 6%, 66px);
  }
  :deep(.api-doc-content__wires),
  :deep(.api-doc-content__legend),
  :deep(.api-doc-content__index) { display: none; }
  .u-service-payment-path__route {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--route-light);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    pointer-events: none;
    circle, .route-line, .route-tip, .route-traveler { stroke: var(--route-blue); }
    circle { fill: rgb(var(--v-theme-surface)); }
    .route-traveler {
      opacity: 0;
      stroke-width: 6;
      stroke-dasharray: .01 110;
    }
    .route-halo {
      stroke: var(--route-light);
      stroke-width: 12;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    :deep(.api-doc-content__flow--play) {
      .route-line {
        stroke-dasharray: 100;
        animation: service-payment-draw .98s ease-in-out var(--wire-delay) both;
      }
      .route-traveler {
        animation: service-payment-travel .98s ease-in-out var(--wire-delay) both;
      }
      .route-tip {
        animation: service-payment-tip .98s ease-out var(--wire-delay) both;
      }
      .is-amount {
        animation: service-payment-amount .42s ease-out var(--step-delay) both;
      }
    }
  }
  @keyframes service-payment-draw {
    from { stroke-dashoffset: 100; }
    to { stroke-dashoffset: 0; }
  }
  @keyframes service-payment-tip {
    0%, 77% { stroke: var(--route-light); }
    100% { stroke: var(--route-blue); }
  }
  @keyframes service-payment-amount {
    from { transform: translateY(3px); opacity: .6; }
    to { transform: none; opacity: 1; }
  }
  @keyframes service-payment-travel {
    0% { opacity: 0; stroke-dashoffset: 0; }
    9%, 91% { opacity: 1; }
    100% { opacity: 0; stroke-dashoffset: -100; }
  }
  :deep(.api-doc-content__tile) {
    --step-delay: 0s;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 88px auto auto;
    align-content: center;
    justify-items: center;
    align-self: stretch;
    min-height: 136px;
    padding: 0;
    gap: 0;
    background: transparent;
    border: 0;
    box-shadow: none;
    animation: none;
  }
  :deep(.api-doc-content__tile:nth-of-type(2)) {
    --step-delay: 1.3s;
    --step-edge: var(--route-blue);
  }
  :deep(.api-doc-content__tile:nth-of-type(3)) { --step-delay: 2.6s; }
  :deep(.api-doc-content__stage--compact .api-doc-content__tile:not(:nth-of-type(2))) {
    top: var(--route-offset);
  }
  :deep(.api-doc-content__tile-head) { display: contents; }
  :deep(.api-doc-content__tile-head strong) {
    display: block;
    overflow: visible;
    white-space: normal;
    overflow-wrap: anywhere;
    margin-block-start: 6px;
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -.22px;
    text-wrap: balance;
  }
  .u-service-payment-path__step-note {
    margin-block-start: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .66));
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    unicode-bidi: isolate;
    &.is-amount {
      color: var(--route-amount);
      font-size: var(--service-payment-amount-size, 13px);
      line-height: var(--service-payment-amount-line-height, 18px);
      font-weight: 600;
    }
  }
  // The desktop receipt is narrower than the article grid's stacking threshold.
  // Keep the three steps in one row and let the measured anchors route the arrows.
  &.u-service-payment-path--inline {
    --route-offset: 18px;
    --service-payment-amount-size: 16px;
    --service-payment-amount-line-height: 22px;
    :deep(.api-doc-content__stage) {
      display: flex;
      column-gap: 8px;
    }
    :deep(.api-doc-content__tile) {
      flex: 1;
      min-height: 0;
      grid-template-rows: auto 1fr auto;
      align-items: center;
      text-align: center;
      &:not(:nth-of-type(2)) { top: var(--route-offset); }
    }
    .u-service-payment-path__step {
      width: clamp(54px, 16cqi, 72px);
      height: auto;
    }
    :deep(.api-doc-content__tile-head strong) {
      font-size: 13px;
      line-height: 17px;
    }
    .u-service-payment-path__step-note:not(.is-amount) {
      font-size: 12px;
      line-height: 16px;
      text-wrap: balance;
    }
  }
  &:not(.u-service-payment-path--inline) :deep(.api-doc-content__stage--compact-column) {
    --route-offset: clamp(20px, 8vw, 34px);
    padding: 0;
    padding-inline-start: var(--route-offset);
    row-gap: 36px !important;
    .api-doc-content__tile {
      grid-template-columns: 70px minmax(0, 1fr);
      grid-template-rows: auto auto;
      min-height: 82px;
      padding: 8px 6px;
      column-gap: 8px;
      text-align: start;
      justify-items: start;
      &:not(:nth-of-type(2)) { inset-inline-start: calc(-1 * var(--route-offset)); }
    }
    .u-service-payment-path__step {
      grid-row: 1 / 3;
      align-self: center;
      width: 70px;
      height: auto;
    }
    .api-doc-content__tile-head strong {
      align-self: end;
      margin: 0;
    }
    .u-service-payment-path__step-note { align-self: start; }
  }
}
</style>
