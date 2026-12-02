<template>
  <svg
    class="s-launch-icon"
    :class="{ 's-launch-icon--draw': draw }"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path class="s-launch-icon__stroke" :d="glyph_paths.s" pathLength="1" />
    <path v-if="glyph_paths.f" class="s-launch-icon__fill" :d="glyph_paths.f" />
    <path
      v-if="glyph_paths.b"
      class="s-launch-icon__accent"
      :d="glyph_paths.b"
      pathLength="1"
    />
  </svg>
</template>

<script lang="ts">
// Launch plan outline glyphs: 24px grid, soft corners, one accent element per glyph (--lp-accent).
const c = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const spark = (x: number, y: number, s: number) => {
  const k = s * 0.2;
  return `M${x} ${y - s}C${x + k} ${y - k} ${x + k} ${y - k} ${x + s} ${y}C${x + k} ${y + k} ${x + k} ${y + k} ${x} ${y + s}C${x - k} ${y + k} ${x - k} ${y + k} ${x - s} ${y}C${x - k} ${y - k} ${x - k} ${y - k} ${x} ${y - s}Z`;
};

export const LAUNCH_PLAN_GLYPHS: Record<
  string,
  { s: string; f?: string; b?: string }
> = {
  ai: {
    s: "M8.5 11h5a1 1 0 0 1 1 1v1.5a3.5 3.5 0 0 1-7 0V12a1 1 0 0 1 1-1Z M9.5 11V7.5 M12.5 11V7.5 M11 17v1.5a2 2 0 0 0 2 2h1",
    f: spark(18.3, 5.7, 3.3),
  },
  brand: {
    s: "M4.5 9.5 5.6 5.8A1.8 1.8 0 0 1 7.3 4.5h9.4a1.8 1.8 0 0 1 1.7 1.3l1.1 3.7 M4.5 9.5a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0 M5.5 11.8v6.2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-6.2 M10 19.5v-3a2 2 0 0 1 4 0v3",
    f: c(12, 7, 1.3),
  },
  model: {
    s:
      rr(4, 8, 16, 11.5, 3) +
      " M9 8V6.8A1.8 1.8 0 0 1 10.8 5h2.4A1.8 1.8 0 0 1 15 6.8V8 M4 13.5h5.5 M14.5 13.5H20",
    f: rr(10, 11.6, 4, 3.8, 1.4),
  },
  products: {
    s: "M10.94 4.07Q12 3.5 13.06 4.07L18.44 6.93Q19.5 7.5 19.5 8.7V15.3Q19.5 16.5 18.44 17.07L13.06 19.93Q12 20.5 10.94 19.93L5.56 17.07Q4.5 16.5 4.5 15.3V8.7Q4.5 7.5 5.56 6.93Z M4.9 7.8 12 11.5 19.1 7.8 M12 11.5v8.6 M8.3 5.5l7.4 4",
    f: c(16, 14.3, 1.5),
  },
  catalog: {
    s:
      rr(4, 4, 7, 7, 2.6) +
      " " +
      rr(13, 4, 7, 7, 2.6) +
      " " +
      rr(4, 13, 7, 7, 2.6),
    f: rr(13, 13, 7, 7, 2.6),
  },
  payments: {
    s: rr(3.5, 6, 17, 12.5, 3.2) + " M3.5 10.5h17 M7 15h3.5",
    f: c(16.3, 15, 1.6),
  },
  shipping: {
    s:
      rr(3.5, 6.5, 10, 10, 2.4) +
      " M13.5 9.5h2.9a1.6 1.6 0 0 1 1.2.5l2.4 2.6a1.6 1.6 0 0 1 .5 1.1v1.8a1 1 0 0 1-1 1h-6 " +
      c(7.5, 17.6, 1.9) +
      " " +
      c(16.8, 17.6, 1.9),
    f: rr(6, 9, 4.5, 3, 1.2),
  },
  policies: {
    s: "M8.5 3.5h5l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-14a1.5 1.5 0 0 1 1.5-1.5Z M13.5 3.5v3a1.5 1.5 0 0 0 1.5 1.5h3",
    f: "M12.5 11.2l3 1.1v2.3c0 1.8-1.3 3.1-3 3.7-1.7-.6-3-1.9-3-3.7v-2.3Z",
  },
  layout: {
    s: rr(3.5, 4.5, 17, 15, 3.2) + " M3.5 8.5h17 M7 12h6 M7 15.5h3.5",
    f: c(16.3, 14.3, 2.2),
  },
  domain: {
    s:
      c(12, 12, 8.5) +
      " M3.5 12h17 M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z",
    f: c(18.4, 5.6, 2.3),
  },
  test: {
    s:
      "M3.5 4.5h1.4a1 1 0 0 1 1 .8l1.9 9.4h9.6a1 1 0 0 0 1-.75l1.6-6.1a.8.8 0 0 0-.8-1H6.4 " +
      c(9.2, 19, 1.3) +
      " " +
      c(16.3, 19, 1.3),
    b: "M10.4 10.7l1.7 1.7 3.4-3.4",
  },
  launch: {
    s: "M4 10.5v3a1 1 0 0 0 1 1h2l6 3.6a.65.65 0 0 0 1-.55V6.45a.65.65 0 0 0-1-.55L7 9.5H5a1 1 0 0 0-1 1Z M7 14.5l1.1 4.3a1 1 0 0 0 1 .7h1a.8.8 0 0 0 .8-1l-1-4",
    b: "M17.4 9.2a4 4 0 0 1 0 5.6 M19.6 6.9a7.2 7.2 0 0 1 0 10.2",
  },
  sale: {
    s: "M7.5 3.5h9A1.5 1.5 0 0 1 18 5v15.5l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3V5a1.5 1.5 0 0 1 1.5-1.5Z M9.5 7.5h5 M9.5 10.5h5",
    f: spark(12, 15.2, 2.7),
  },
  reports: {
    s: rr(3.5, 3.5, 17, 17, 3.2) + " M8 16v-3 M12 16V8 M16 16v-5.5",
    f: c(16, 7.4, 1.4),
  },
  migrate: {
    s: "M5 8.5h12.5 M14.5 5.5l3 3-3 3 M19 15.5H6.5 M9.5 12.5l-3 3 3 3",
    f: c(5, 8.5, 1.6),
  },
  learn: {
    s: "M12 6.5c-2.4-1.6-5-2-7.5-1v13c2.5-1 5.1-.6 7.5 1 2.4-1.6 5-2 7.5-1v-13c-2.5-1-5.1-.6-7.5 1Z M12 6.5v13",
    f: "M15 4.9v5.4l1.4-1 1.4 1V5.2Z",
  },
  expert: {
    s:
      c(12, 8.2, 3.3) +
      " M5.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5 M7.2 9.6V8a4.8 4.8 0 0 1 9.6 0v1.6",
    f: c(16.8, 10.8, 1.4),
  },
  prompt: {
    s: "M5.5 7.5h8.5a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5H10l-3.2 2.6a.5.5 0 0 1-.8-.4v-2.2h-.5A2.5 2.5 0 0 1 3 15v-5a2.5 2.5 0 0 1 2.5-2.5Z M6.5 11.5h6 M6.5 14.3h3.5",
    f: spark(18.6, 5.4, 3.2),
  },
  self: {
    s: "M7.6 5.3l9.2 5a.6.6 0 0 1-.1 1.1L13 12.6l2.8 3.8a.7.7 0 0 1-.15 1l-.9.66a.7.7 0 0 1-1-.15l-2.8-3.8-2.2 3.2a.6.6 0 0 1-1.1-.3L6.7 5.9a.6.6 0 0 1 .9-.6Z",
    b: "M4.2 4.6 5.4 5.8 M3.6 9h1.6 M8.8 2.4V4",
  },
};

export default {
  name: "SLaunchPlanIcon",
  props: {
    glyph: { type: String, required: true },
    size: { type: [Number, String], default: 24 },
    // Draws the outline once on mount (pathLength-based, reduced-motion safe).
    draw: Boolean,
  },
  computed: {
    glyph_paths() {
      return LAUNCH_PLAN_GLYPHS[this.glyph] || LAUNCH_PLAN_GLYPHS.products;
    },
  },
};
</script>

<style lang="scss" scoped>
.s-launch-icon {
  display: block;
  flex: none;
  color: inherit;
  &__stroke,
  &__accent {
    fill: none;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  &__stroke {
    stroke: currentColor;
  }
  &__fill {
    fill: var(--lp-accent, currentColor);
  }
  &__accent {
    stroke: var(--lp-accent, currentColor);
  }
  // A host can start the drawing later with --lp-draw-delay (keep the total under 4 s).
  &--draw {
    .s-launch-icon__stroke,
    .s-launch-icon__accent {
      stroke-dasharray: 1;
      animation: s-launch-icon-draw 0.9s cubic-bezier(0.4, 0, 0.2, 1) both;
      animation-delay: var(--lp-draw-delay, 0s);
    }
    .s-launch-icon__accent {
      animation-delay: calc(var(--lp-draw-delay, 0s) + 0.5s);
    }
    .s-launch-icon__fill {
      transform-box: fill-box;
      transform-origin: center;
      animation: s-launch-icon-pop 0.45s cubic-bezier(0.3, 1.4, 0.6, 1) both;
      animation-delay: calc(var(--lp-draw-delay, 0s) + 0.7s);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    &--draw .s-launch-icon__stroke,
    &--draw .s-launch-icon__accent,
    &--draw .s-launch-icon__fill {
      animation: none;
    }
  }
}
@keyframes s-launch-icon-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes s-launch-icon-pop {
  from {
    opacity: 0;
    transform: scale(0.3);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
