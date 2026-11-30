<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <div
    v-if="autoFixedPosition"
    ref="anchor"
    v-intersect="{ handler: onIntersect, options: { threshold: [0.99] } }"
    class="s-widget-buttons flex-grow-1"
  >
    <!-- Holds the bar's exact place (height and margins, so margins collapse as before) while the
         bar is fixed: nothing on the page moves and the observed box is the same in both states. -->
    <div
      v-if="fixed"
      :style="{
        height: `${placeholder.height}px`,
        marginTop: `${placeholder.marginTop}px`,
        marginBottom: `${placeholder.marginBottom}px`,
      }"
      class="s-widget-buttons__placeholder"
      aria-hidden="true"
    ></div>
    <div
      ref="bar"
      :class="{ '-fixed-bottom': fixed }"
      :style="
        fixed
          ? {
              '--s-widget-buttons-left': `${placeholder.left}px`,
              '--s-widget-buttons-width': `${placeholder.width}px`,
            }
          : undefined
      "
      class="widget-buttons"
    >
      <slot></slot>
    </div>
  </div>
  <div v-else class="s-widget-buttons widget-buttons">
    <slot></slot>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "SWidgetButtons",
  props: {
    autoFixedPosition: {
      type: Boolean,
      default: false,
    },
  },
  data: () => ({
    // Starts in place: fixing before the first observer answer made the bar flash on mount.
    fixed: false,
    placeholder: { left: 0, width: 0, height: 0, marginTop: 0, marginBottom: 0 },
    resizeObserver: null as ResizeObserver | null,
  }),
  mounted() {
    if (!this.autoFixedPosition || typeof ResizeObserver === "undefined") return;
    // A layout change (window, side menu) moves the bar's place; follow it while fixed.
    this.resizeObserver = new ResizeObserver(() => {
      if (this.fixed) this.measure();
    });
    this.resizeObserver.observe(this.$refs.anchor as Element);
  },
  beforeUnmount() {
    this.resizeObserver?.disconnect();
  },
  methods: {
    onIntersect(_isIntersecting: boolean, entries: IntersectionObserverEntry[]) {
      const entry = entries?.[entries.length - 1];
      if (!entry) return;
      // Fixed only while the bar's place is still below the viewport. Once the place is fully
      // visible, or scrolled past at the top, the bar sits in it again.
      const fixed =
        entry.intersectionRatio < 0.99 && entry.boundingClientRect.top > 0;
      if (fixed && !this.fixed) this.measure();
      this.fixed = fixed;
    },

    // Reads the bar in its normal place so the fixed bar keeps its buttons exactly where they were
    // (no jump to the window edges) and its place keeps the same size (no layout shift). A page that
    // pads or borders the fixed bar more than the normal one grows it outward around the same buttons.
    measure() {
      const bar = this.$refs.bar as HTMLElement | undefined;
      if (!bar) return;
      const px = (value: string) => parseFloat(value) || 0;
      // Both states are read synchronously by toggling the class: nothing is painted in between.
      const wasFixed = bar.classList.contains("-fixed-bottom");
      bar.classList.remove("-fixed-bottom");
      const rect = bar.getBoundingClientRect();
      const flow = getComputedStyle(bar);
      const flowStart = px(flow.paddingLeft) + px(flow.borderLeftWidth);
      const flowSides = flowStart + px(flow.paddingRight) + px(flow.borderRightWidth);
      const marginTop = px(flow.marginTop);
      const marginBottom = px(flow.marginBottom);
      bar.classList.add("-fixed-bottom");
      const fixed = getComputedStyle(bar);
      const fixedStart = px(fixed.paddingLeft) + px(fixed.borderLeftWidth);
      const fixedSides = fixedStart + px(fixed.paddingRight) + px(fixed.borderRightWidth);
      if (!wasFixed) bar.classList.remove("-fixed-bottom");

      this.placeholder = {
        left: rect.left + flowStart - fixedStart,
        width: rect.width - flowSides + fixedSides,
        height: rect.height,
        marginTop,
        marginBottom,
      };
    },
  },
});
</script>

<style lang="scss" scoped>
// No animated switch between the two states (the global .widget-buttons transition animated
// width and padding on every switch). The fixed state reuses the measured geometry; page rules
// written for `.widget-buttons.-fixed-bottom` itself still win and keep their own design.
:where(.s-widget-buttons) > div.widget-buttons {
  transition: none;

  &.-fixed-bottom {
    box-sizing: border-box;
    left: var(--s-widget-buttons-left, 0);
    right: auto;
    width: var(--s-widget-buttons-width, 100%);
    min-width: 0;
    max-width: none;
    margin-inline: 0;
  }
}
</style>
