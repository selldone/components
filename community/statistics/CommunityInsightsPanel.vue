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
  <!-- Modern community insights: KPI tiles, daily activity, reactions, post types, member actions. -->
  <div :aria-busy="loading" class="c-insights-panel">
    <div v-if="loadError" class="c-insights-panel__error" role="alert">
      <i aria-hidden="true" class="c-ms">info</i>
      <span>{{ $t("community.page.insights_error") }}</span>
      <v-btn
        class="c-modern-btn -outline"
        variant="flat"
        @click="$emit('retry')"
        >{{ $t("community.community.modern.retry") }}
      </v-btn>
    </div>

    <template v-else>
      <!-- KPI tiles -->
      <div
        :class="{ '-four': kpis.length === 4 }"
        class="c-insights-panel__kpis"
      >
        <div v-for="kpi in kpis" :key="kpi.key" class="c-insights-panel__kpi">
          <span class="c-insights-panel__kpi-label"
            ><i aria-hidden="true" class="c-ms -s18">{{ kpi.icon }}</i
            >{{ kpi.title }}</span
          >
          <div class="c-insights-panel__kpi-value">
            <b>{{ format(total(kpi.key)) }}</b>
            <small
              v-if="ready"
              :class="{ '-none': !today(kpi.key) }"
              class="c-insights-panel__today"
              >{{
                today(kpi.key)
                  ? $t("community.page.plus_today", {
                      count: numeralFormat(today(kpi.key), "0.[0]a"),
                    })
                  : $t("community.page.none_today")
              }}</small
            >
          </div>
          <svg
            v-if="ready"
            aria-hidden="true"
            class="c-insights-panel__spark"
            preserveAspectRatio="none"
            viewBox="0 0 160 30"
          >
            <path
              :d="sparkPath(kpi.key, true)"
              :fill="kpi.color"
              fill-opacity="0.1"
            />
            <path
              :d="sparkPath(kpi.key)"
              :stroke="kpi.color"
              class="-line"
              fill="none"
            />
          </svg>
          <div v-else class="c-insights-panel__placeholder"></div>
        </div>
      </div>

      <div class="c-insights-panel__grid">
        <!-- Posts and comments per day -->
        <section class="c-insights-panel__box -chart">
          <h4>
            {{ $t("community.page.daily_activity") }}
            <span class="c-insights-panel__legend">
              <span
                ><i style="background: #4f46e5"></i
                >{{ $t("community.commons.posts") }}</span
              >
              <span
                ><i style="background: #a5b0fb"></i
                >{{ $t("community.commons.comments") }}</span
              >
            </span>
          </h4>
          <svg
            v-if="ready"
            :aria-label="$t('community.page.daily_activity')"
            class="c-insights-panel__columns"
            dir="ltr"
            role="img"
            viewBox="0 0 600 200"
          >
            <g v-for="tick in chart.ticks" :key="'t' + tick.value">
              <line
                :stroke="tick.value ? '#efedf6' : '#d9d6e4'"
                :x1="34"
                :x2="596"
                :y1="tick.y"
                :y2="tick.y"
              />
              <text
                :x="26"
                :y="tick.y + 4"
                fill="#8e88a3"
                font-size="11"
                text-anchor="end"
              >
                {{ tick.value }}
              </text>
            </g>
            <g v-for="bar in chart.bars" :key="bar.index">
              <title>
                {{ bar.label }}: {{ bar.posts }}
                {{ $t("community.commons.posts") }}, {{ bar.comments }}
                {{ $t("community.commons.comments") }}
              </title>
              <rect
                :height="bar.postsHeight"
                :width="chart.barWidth"
                :x="bar.x"
                :y="bar.postsY"
                fill="#4f46e5"
              />
              <path
                v-if="bar.commentsPath"
                :d="bar.commentsPath"
                fill="#a5b0fb"
              />
              <text
                v-if="bar.showLabel"
                :fill="bar.last ? '#12102a' : '#8e88a3'"
                :font-weight="bar.last ? 600 : 400"
                :x="bar.x + chart.barWidth / 2"
                :y="194"
                font-size="11"
                text-anchor="middle"
              >
                {{ bar.last ? $t("community.page.today") : bar.label }}
              </text>
            </g>
          </svg>
          <div v-else class="c-insights-panel__placeholder -chart"></div>
        </section>

        <!-- Reactions + post types -->
        <section class="c-insights-panel__box">
          <h4>
            {{ $t("community.commons.reactions") }}
            <span v-if="reactions_total !== null">{{
              $t("community.page.total_count", {
                count: numeralFormat(reactions_total, "0,0"),
              })
            }}</span>
          </h4>
          <div class="c-insights-panel__bars">
            <div v-for="row in reaction_rows" :key="row.key" class="-row">
              <span
                ><i aria-hidden="true" class="c-ms -s16">{{ row.icon }}</i
                >{{ row.title }}</span
              >
              <div class="-track">
                <i :style="{ width: row.percent + '%' }"></i>
              </div>
              <b>{{ format(row.value) }}</b>
            </div>
          </div>

          <h4 class="mt-4">
            {{ $t("community.page.post_types") }}
            <span v-if="posts_total !== null">{{
              $t("community.page.posts_count", {
                count: numeralFormat(posts_total, "0,0"),
              })
            }}</span>
          </h4>
          <div aria-hidden="true" class="c-insights-panel__stack">
            <i
              v-for="type in type_rows.filter((t) => t.percent)"
              :key="type.key"
              :style="{ width: type.percent + '%', background: type.color }"
            ></i>
          </div>
          <div class="c-insights-panel__types">
            <span v-for="type in type_rows" :key="type.key"
              ><i :style="{ background: type.color }"></i>{{ type.title }}
              <b>{{ type.value === null ? "—" : type.percent + "%" }}</b></span
            >
          </div>
        </section>

        <!-- Member actions -->
        <section class="c-insights-panel__box">
          <h4>
            {{ $t("community.page.member_actions") }}
            <span>{{ $t("community.page.member_actions_subtitle") }}</span>
          </h4>
          <div class="c-insights-panel__actions">
            <div v-for="row in action_rows" :key="row.key" class="-row">
              <span
                ><i aria-hidden="true" class="c-ms -s18">{{ row.icon }}</i
                >{{ row.title }}</span
              >
              <b :class="{ '-alert': row.alert && row.value > 0 }">{{
                format(row.value)
              }}</b>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
/**
 * <community-insights-panel>
 */
export default {
  name: "CommunityInsightsPanel",
  props: {
    /** TimeSeries of community, category or topic daily data (null while loading). */
    timeSeries: {},
    loading: Boolean,
    loadError: Boolean,
    level: {
      type: String, // community | category | topic
      default: "community",
    },
  },
  emits: ["retry"],

  computed: {
    ready() {
      return !!this.timeSeries && !this.loading;
    },
    kpis() {
      const posts = {
        key: "posts",
        icon: "article",
        title: this.$t("community.commons.posts"),
      };
      const comments = {
        key: "comments",
        icon: "chat_bubble",
        title: this.$t("community.commons.comments"),
      };
      const reactions = {
        key: "reactions",
        icon: "favorite",
        title: this.$t("community.commons.reactions"),
      };
      const impressions = {
        key: "impressions",
        icon: "visibility",
        title: this.$t("community.commons.impressions"),
        color: "#1baf7a",
      };
      const topics = {
        key: "topics",
        icon: "add_comment",
        title: this.$t("community.page.new_topics"),
      };
      const list =
        this.level === "community"
          ? [posts, comments, reactions, impressions, topics]
          : this.level === "category"
            ? [posts, comments, impressions, topics]
            : [posts, comments, impressions, reactions];
      return list.map((kpi) => ({ color: "#4f46e5", ...kpi }));
    },
    chart() {
      if (!this.ready) return { ticks: [], bars: [] };
      const posts = this.points("posts");
      const comments = this.points("comments");
      const count = posts.length;
      const totals = posts.map((p, i) => p.value + (comments[i]?.value || 0));
      const peak = Math.max(1, ...totals);
      const step =
        peak > 80 ? 50 : peak > 40 ? 20 : peak > 10 ? 10 : peak > 4 ? 2 : 1;
      const max = Math.ceil(peak / step) * step;
      const top = 10,
        bottom = 176,
        left = 34,
        width = 600 - left - 8;
      const y = (v) => top + (bottom - top) * (1 - v / max);
      const columnWidth = width / Math.max(count, 1);
      const barWidth = Math.min(26, columnWidth * 0.58);
      const ticks = [];
      for (let value = 0; value <= max; value += step)
        ticks.push({ value, y: +y(value).toFixed(1) });
      const formatter = new Intl.DateTimeFormat(this.$i18n?.locale || "en", {
        ...(count <= 7
          ? { weekday: "short" }
          : { month: "short", day: "numeric" }),
      });
      const bars = posts.map((point, index) => {
        const x = +(
          left +
          index * columnWidth +
          (columnWidth - barWidth) / 2
        ).toFixed(1);
        const postsY = y(point.value);
        const topY = y(point.value + (comments[index]?.value || 0));
        let commentsPath = null;
        if (postsY - topY >= 3) {
          // Rounded top, 2px surface gap above the posts segment.
          const r = Math.min(4, (postsY - topY - 2) / 2);
          commentsPath = `M${x} ${(postsY - 2).toFixed(1)} V${(topY + r).toFixed(1)} Q${x} ${topY.toFixed(1)} ${(x + r).toFixed(1)} ${topY.toFixed(1)} H${(x + barWidth - r).toFixed(1)} Q${(x + barWidth).toFixed(1)} ${topY.toFixed(1)} ${(x + barWidth).toFixed(1)} ${(topY + r).toFixed(1)} V${(postsY - 2).toFixed(1)} Z`;
        }
        return {
          index,
          x,
          posts: point.value,
          comments: comments[index]?.value || 0,
          postsY: +postsY.toFixed(1),
          postsHeight: +(bottom - postsY).toFixed(1),
          commentsPath,
          label: formatter.format(new Date(point.time)),
          last: index === count - 1,
          showLabel: count <= 7 || (count - 1 - index) % 5 === 0,
        };
      });
      return { ticks, bars, barWidth: +barWidth.toFixed(1) };
    },
    reaction_rows() {
      const rows = [
        ["likes", "thumb_up", "LIKE"],
        ["claps", "sign_language", "CLAP"],
        ["ideas", "lightbulb", "IDEA"],
        ["smiles", "sentiment_satisfied", "SMILE"],
        ["disagrees", "thumb_down", "DISAGREE"],
      ].map(([key, icon, code]) => ({
        key,
        icon,
        title: this.$t("community.post_reaction." + code),
        value: this.total(key),
      }));
      const peak = Math.max(1, ...rows.map((r) => r.value || 0));
      return rows.map((r) => ({
        ...r,
        percent: ((r.value || 0) / peak) * 100,
      }));
    },
    reactions_total() {
      return this.total("reactions");
    },
    type_rows() {
      const rows = [
        ["texts", "text", "#4f46e5"],
        ["images", "image", "#7c74ee"],
        ["links", "link", "#a5b0fb"],
        ["videos", "video", "#1baf7a"],
        ["voices", "voice", "#eda100"],
        ["products", "product", "#e87ba4"],
      ].map(([key, label, color]) => ({
        key,
        color,
        title: this.$t("community.commons." + label),
        value: this.total(key),
      }));
      const sum = rows.reduce((s, r) => s + (r.value || 0), 0);
      return rows.map((r) => ({
        ...r,
        percent: sum ? Math.round(((r.value || 0) / sum) * 100) : 0,
      }));
    },
    posts_total() {
      return this.total("posts");
    },
    action_rows() {
      return [
        ["saves", "bookmark", "community.commons.saves"],
        ["shares", "share", "community.commons.shares"],
        ["embeds", "code", "community.commons.embeds"],
        ["reports", "flag", "community.community.modern.reports", true],
        ["deletes", "delete", "community.page.deleted_posts"],
      ].map(([key, icon, title, alert]) => ({
        key,
        icon,
        alert,
        title: this.$t(title),
        value: this.total(key),
      }));
    },
  },

  methods: {
    // Missing columns stay unknown (—) instead of a made-up zero.
    total(key) {
      if (!this.ready) return null;
      const rows = this.timeSeries.raw_data || [];
      if (rows.length && !rows.some((row) => row[key] != null)) return null;
      return this.timeSeries.totalOf(key);
    },
    today(key) {
      return (this.ready && this.timeSeries.todayData()?.[key]) || 0;
    },
    points(key) {
      return this.timeSeries
        .arrayOfForceInterpolateZero(key, true)
        .map(([time, value]) => ({ time, value: Number(value) || 0 }));
    },
    format(value) {
      return value === null ? "—" : this.numeralFormat(value, "0,0.[0]a");
    },
    sparkPath(key, area = false) {
      const values = this.points(key).map((p) => p.value);
      if (values.length < 2) values.push(values[0] || 0);
      const peak = Math.max(...values, 1);
      const step = 156 / (values.length - 1);
      const line =
        "M" +
        values
          .map(
            (v, i) =>
              `${(2 + i * step).toFixed(1)} ${(27 - (v / peak) * 24).toFixed(1)}`,
          )
          .join(" L");
      return area ? `${line} L158 30 L2 30 Z` : line;
    },
  },
};
</script>

<style lang="scss" scoped>
.c-insights-panel__kpis {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;

  &.-four {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  @media (max-width: 960px) {
    &,
    &.-four {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

.c-insights-panel__kpi,
.c-insights-panel__box {
  min-width: 0;
  border: 1px solid var(--cm-line-2);
  border-radius: 16px;
  background: #fff;
}

.c-insights-panel__kpi {
  padding: 14px 16px 12px;
}

.c-insights-panel__kpi-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--cm-ink-2);
  font-size: 12.5px;

  .c-ms {
    color: var(--cm-muted);
  }
}

.c-insights-panel__kpi-value {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  margin: 6px 0 8px;

  b {
    color: var(--cm-ink);
    font-size: 28px;
    font-variant-numeric: tabular-nums;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.1;
  }
}

.c-insights-panel__today {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--cm-success-soft);
  color: var(--cm-success);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;

  &.-none {
    background: var(--cm-cloud);
    color: var(--cm-muted);
  }
}

.c-insights-panel__spark {
  display: block;
  width: 100%;
  height: 30px;
  overflow: visible;

  .-line {
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
}

.c-insights-panel__placeholder {
  height: 30px;
  border-radius: 8px;
  background: linear-gradient(90deg, #f3f2fc, #fafaff, #f3f2fc);

  &.-chart {
    height: 190px;
  }
}

.c-insights-panel__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  margin-top: 12px;

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);

    .-chart {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.c-insights-panel__box {
  padding: 16px 18px;

  h4 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 8px;
    margin: 0 0 12px;
    color: var(--cm-ink);
    font-size: 13.5px;
    font-weight: 650;

    > span {
      color: var(--cm-muted);
      font-size: 12px;
      font-weight: 500;
    }
  }
}

.c-insights-panel__legend {
  display: flex;
  gap: 14px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--cm-ink-2);
  }

  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
}

.c-insights-panel__columns {
  display: block;
  width: 100%;
  height: auto;
}

.c-insights-panel__bars .-row {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 10px;
  padding-block: 4px;
  font-size: 12.5px;

  > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    overflow: hidden;
    color: var(--cm-ink-2);
    white-space: nowrap;

    .c-ms {
      color: var(--cm-muted);
    }
  }

  .-track {
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--cm-line-2);

    i {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: var(--cm-indigo);
    }
  }

  b {
    color: var(--cm-ink);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    text-align: end;
  }
}

.c-insights-panel__stack {
  display: flex;
  gap: 2px;
  height: 10px;
  margin: 4px 0 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--cm-line-2);

  i {
    display: block;
    height: 100%;
  }
}

.c-insights-panel__types {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  color: var(--cm-ink-2);
  font-size: 12px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  i {
    width: 9px;
    height: 9px;
    border-radius: 3px;
  }

  b {
    color: var(--cm-ink);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
}

.c-insights-panel__actions .-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-block: 8px;
  border-bottom: 1px solid var(--cm-line-2);
  color: var(--cm-ink-2);
  font-size: 13px;

  &:last-child {
    border-bottom: 0;
  }

  > span {
    display: inline-flex;
    align-items: center;
    gap: 8px;

    .c-ms {
      color: var(--cm-muted);
    }
  }

  b {
    color: var(--cm-ink);
    font-variant-numeric: tabular-nums;
    font-weight: 650;

    &.-alert {
      color: #c53030;
    }
  }
}

.c-insights-panel__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding: 16px 18px;
  border: 1px solid var(--cm-line-2);
  border-radius: 16px;
  background: #fff;
  color: var(--cm-ink);
}

.v-locale--is-rtl .c-insights-panel__kpi-value b {
  letter-spacing: 0;
}
</style>
