<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <!-- Inline card insights: period totals with a daily sparkline. -->
  <div class="c-insights-mini">
    <div class="c-insights-mini__head">
      <span class="c-modern-flag"
        ><i aria-hidden="true" class="c-ms -s14">insights</i
        >{{ $t("community.page.insights") }}</span
      >
      <span>{{ $t("community.page.last_days", { days: days }) }}</span>
    </div>
    <div :class="{ '-four': wide }" class="c-insights-mini__grid">
      <div v-for="item in items" :key="item.key" class="c-insights-mini__item">
        <span class="c-insights-mini__label">{{ item.title }}</span>
        <div class="c-insights-mini__row">
          <b>{{ numeralFormat(timeSeries.totalOf(item.key), "0.[0]a") }}</b>
          <svg
            aria-hidden="true"
            class="c-insights-mini__spark"
            preserveAspectRatio="none"
            viewBox="0 0 56 20"
          >
            <path :d="sparkPath(item.key, true)" class="-area" />
            <path :d="sparkPath(item.key)" class="-line" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { TimeSeries } from "@selldone/core-js/timeserie/TimeSeries";

/**
 * <community-insights-mini>
 */
export default {
  name: "CommunityInsightsMini",
  props: {
    timeSeries: { type: TimeSeries, required: true },
    /** [{ key, title }] columns of the time series to show. */
    items: { type: Array, required: true },
    days: { type: Number, default: 7 },
    /** One row of four on wide cards (topics list), otherwise two columns. */
    wide: Boolean,
  },
  methods: {
    sparkPath(key: string, area = false) {
      const values = this.timeSeries
        .arrayOfForceInterpolateZero(key)
        .map((v) => Number(v) || 0);
      if (values.length < 2) values.push(values[0] || 0);
      const max = Math.max(...values, 1);
      const step = 56 / (values.length - 1);
      const points = values.map(
        (v, i) =>
          `${(i * step).toFixed(1)} ${(18 - (v / max) * 16).toFixed(1)}`,
      );
      const line = "M" + points.join(" L");
      return area ? `${line} L56 20 L0 20 Z` : line;
    },
  },
};
</script>

<style lang="scss" scoped>
.c-insights-mini {
  padding: 11px 16px 13px;
  border-top: 1px dashed #e3e0ef;
  background: #fbfbfe;
}

.c-insights-mini__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
  color: var(--cm-muted);
  font-size: 11.5px;
}

.c-insights-mini__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px 16px;

  &.-four {
    grid-template-columns: repeat(4, minmax(0, 1fr));

    @media (max-width: 600px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

.c-insights-mini__item {
  min-width: 0;
}

.c-insights-mini__label {
  display: block;
  overflow: hidden;
  color: var(--cm-muted);
  font-size: 11.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.c-insights-mini__row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;

  b {
    color: var(--cm-ink);
    font-size: 15.5px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
}

.c-insights-mini__spark {
  flex: 0 1 56px;
  width: 56px;
  min-width: 32px;
  height: 20px;
  overflow: visible;

  .-area {
    fill: rgba(79, 70, 229, 0.1);
  }

  .-line {
    fill: none;
    stroke: var(--cm-indigo);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
}
</style>
