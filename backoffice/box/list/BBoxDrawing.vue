<!--
  - Copyright (c) 2025. Selldone® Business OS™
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
  <!-- One package drawn in isometric view; a shared scale keeps several drawings comparable. -->
  <svg
    v-if="shape"
    class="b-box-drawing"
    :class="{ 'b-box-drawing--dashed': dashed }"
    :width="shape.width"
    :height="shape.height"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <polygon class="b-box-drawing__left" :points="shape.left" />
    <polygon class="b-box-drawing__right" :points="shape.right" />
    <polygon class="b-box-drawing__top" :points="shape.top" />
    <template v-if="axes">
      <text
        :x="(shape.corners.front[0] + shape.corners.widthEnd[0]) / 2 - 6"
        :y="(shape.corners.front[1] + shape.corners.widthEnd[1]) / 2 + 16"
        text-anchor="middle"
      >
        {{ axes.width }}
      </text>
      <text
        :x="(shape.corners.front[0] + shape.corners.lengthEnd[0]) / 2 + 6"
        :y="(shape.corners.front[1] + shape.corners.lengthEnd[1]) / 2 + 16"
        text-anchor="middle"
      >
        {{ axes.length }}
      </text>
      <text
        :x="shape.corners.lengthEnd[0] + 8"
        :y="(shape.corners.lengthEnd[1] + shape.corners.lengthTop[1]) / 2 + 4"
        text-anchor="start"
      >
        {{ axes.height }}
      </text>
    </template>
  </svg>
</template>

<script lang="ts">
import {
  boxScale,
  boxShape,
  hasBoxSize,
} from "@selldone/components-vue/backoffice/box/list/boxDrawing.ts";

export default {
  name: "BBoxDrawing",

  props: {
    /** { width, length, height } */
    box: { type: Object, required: true },
    /** Pixels per unit. Without it the drawing fits into maxWidth × maxHeight. */
    scale: { type: Number },
    maxWidth: { type: Number, default: 40 },
    maxHeight: { type: Number, default: 34 },
    pad: { type: Number, default: 1 },
    dashed: Boolean,
    /** Accessible name; without it the drawing is decorative. */
    label: String,
    /** Short side letters, { width, length, height }. */
    axes: Object,
  },

  computed: {
    shape() {
      if (!hasBoxSize(this.box)) return null;
      const scale =
        this.scale || boxScale([this.box], this.maxHeight, this.maxWidth);
      return scale > 0 ? boxShape(this.box, scale, this.pad) : null;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-box-drawing {
  display: block;
  flex: none;
  overflow: visible;
  direction: ltr;

  polygon {
    stroke: var(--sd-modern-muted, #5e636e);
    stroke-width: 1.1;
    stroke-linejoin: round;
  }
  &--dashed polygon {
    stroke-dasharray: 4 3;
  }
  text {
    fill: var(--sd-modern-muted, #5e636e);
    font-size: 11px;
  }
}
.b-box-drawing__left {
  fill: #f7f7f8;
}
.b-box-drawing__right {
  fill: #eaebed;
}
.b-box-drawing__top {
  fill: #fff;
}
</style>
