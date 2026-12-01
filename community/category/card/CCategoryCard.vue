<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Modern ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <div v-if="modern" class="c-modern-tray c-category-card">
    <router-link
      :to="{
        name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
        params: {
          category_id: category.id,
          category_slug: Slugify.apply(category.title),
        },
      }"
      class="c-modern-raised c-category-card__link"
    >
      <div class="c-category-card__media">
        <c-image-view
          v-if="category.image"
          :aspect-ratio="1.6"
          :src="getShopImagePath(category.image)"
          width="100%"
        ></c-image-view>
        <!-- No image: a calm cover tile, as in the mockup. -->
        <div
          v-else
          :style="{ '--cover': cover.background, color: cover.color }"
          class="c-category-card__cover"
        >
          <span class="c-category-card__glyph"
            ><i aria-hidden="true" class="c-ms">forum</i></span
          >
        </div>
        <div v-if="today_topics || today_posts" class="c-category-card__today">
          <span v-if="today_topics" class="c-category-card__chip"
            ><i></i
            >{{
              $t("community.page.new_topics_today", { count: today_topics })
            }}</span
          >
          <span v-else class="c-category-card__chip"
            ><i aria-hidden="true" class="c-ms -s14">chat_bubble</i
            >{{
              $t("community.page.posts_today", { count: today_posts })
            }}</span
          >
        </div>
      </div>
      <div class="c-category-card__body">
        <h3>
          <span dir="auto">{{ category.title }}</span>
          <i aria-hidden="true" class="c-ms -dir c-category-card__arrow"
            >arrow_forward</i
          >
        </h3>
        <p dir="auto">{{ category.desc }}</p>
        <div v-if="category.total_topics != null" class="c-category-card__meta">
          <span
            ><i aria-hidden="true" class="c-ms -s16">topic</i
            ><b>{{ numeralFormat(category.total_topics, "0,0") }}</b>
            {{ $t("community.page.facts_topics") }}</span
          >
          <span v-if="category.total_posts != null"
            ><i aria-hidden="true" class="c-ms -s16">article</i
            ><b>{{ numeralFormat(category.total_posts, "0,0") }}</b>
            {{ $t("community.page.facts_posts") }}</span
          >
        </div>
      </div>
      <community-insights-mini
        v-if="showReport && modern_series"
        :days="days"
        :items="keys"
        :time-series="modern_series"
      ></community-insights-mini>
    </router-link>
  </div>

  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <div
    v-else
    class="c-container -force-rounded pa-2 pa-sm-3 d-flex flex-column"
  >
    <v-card
      :to="{
        name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
        params: {
          category_id: category.id,
          category_slug: Slugify.apply(category.title),
        },
      }"
      class="c-widget -hover flex-grow-1"
    >
      <!-- Image -->
      <c-image-view
        :aspect-ratio="1"
        :src="getShopImagePath(category.image)"
        width="100%"
      >
        <v-fade-transition>
          <v-row v-if="showReport && timeSeries" class="sta">
            <!-- Value charts -->

            <v-col v-for="item in keys" :key="item.key" cols="6">
              <span class="text-subtitle-2"> {{ item.title }}</span>
              <small class="d-block">in last 7 days</small>

              <h3>{{ timeSeries.totalOf(item.key) }}</h3>
              <trend-sparkline
                :value="timeSeries.arrayOfForceInterpolateZero(item.key)"
                fill
                height="32"
              ></trend-sparkline>
            </v-col>

            <!-- background chart -->
            <u-sparkline
              :height="150"
              :line-width="2"
              :padding="0"
              :smooth="20"
              :value="timeSeries.arrayOfForceInterpolateZero('impressions')"
              auto-draw
              class="fadeIn delay_500"
              color="#29323977"
              fill
              stroke-linecap="round"
              style="
                position: absolute;
                left: 0;
                bottom: 0;
                z-index: -1;
                width: 100%;
              "
            >
            </u-sparkline>
          </v-row>
        </v-fade-transition>
      </c-image-view>

      <div
        v-if="todayData && todayData.topics"
        class="absolute-bottom-end text-subtitle-2 text-success"
        title="New topics today"
      >
        <v-icon color="#0ba360" size="x-small">lens</v-icon>
        {{ todayData.topics }}
      </div>

      <div
        v-if="todayData && todayData.comments"
        class="absolute-bottom-center text-subtitle-2 text-blue"
        title="New comments today"
      >
        <v-icon color="blue" size="x-small">comment</v-icon>
        {{ todayData.comments }}
      </div>

      <div
        v-if="todayData && todayData.posts"
        class="absolute-bottom-start text-subtitle-2 text-red"
        title="New posts today"
      >
        <v-icon color="red" size="x-small">person</v-icon>
        {{ todayData.posts }}
      </div>

      <v-card-title>{{ category.title }}</v-card-title>
      <v-card-subtitle style="min-height: 60px"
        >{{ category.desc }}
      </v-card-subtitle>
    </v-card>
  </div>
</template>

<script lang="ts">
import CImageView from "../../../community/image/view/CImageView.vue";
import TrendSparkline from "../../../community/statistics/TrendSparkline.vue";
import { TimeSeries } from "@selldone/core-js/timeserie/TimeSeries.ts";
import USparkline from "../../../ui/chart/sparkline/USparkline.vue";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import CommunityInsightsMini from "../../statistics/CommunityInsightsMini.vue";

export default {
  name: "CCategoryCard",
  components: { CommunityInsightsMini, USparkline, TrendSparkline, CImageView },
  props: {
    category: {
      required: true,
      type: Object,
    },
    showReport: {
      type: Boolean,
      default: false,
    },
    /** Modern official design. */
    modern: Boolean,
    /** Modern: period of `category.data`, which follows the community insights period. */
    days: {
      type: Number,
      default: 7,
    },
  },

  data() {
    return {
      Slugify: Slugify,

      timeSeries: null,

      keys: [
        { key: "topics", title: this.$t("community.commons.topics") },
        { key: "posts", title: this.$t("community.commons.posts") },
        { key: "comments", title: this.$t("community.commons.comments") },
        { key: "reactions", title: this.$t("community.commons.reactions") },
      ],
    };
  },

  computed: {
    todayData() {
      return this.timeSeries && this.timeSeries.todayData();
    },
    // Modern: rebuilt when the community period changes the category data.
    modern_series() {
      return this.category.data
        ? new TimeSeries(this.category.data, null, 0, this.days)
        : null;
    },
    // Mockup cover tones, picked per category so a card keeps its color.
    cover() {
      const tones = [
        ["#e8ecff", "#cfd6ff", "#4f46e5"],
        ["#fdeef6", "#f8d3e8", "#b0306f"],
        ["#e6f6ee", "#c4ecd8", "#0b7a4b"],
        ["#f1ecff", "#ddd0ff", "#6d3fd6"],
        ["#fff4e5", "#ffe1b8", "#a8580a"],
        ["#e6f4fb", "#c5e4f5", "#0b6a94"],
      ];
      const [from, to, color] = tones[(this.category.id || 0) % tones.length];
      return { background: `linear-gradient(135deg, ${from}, ${to})`, color };
    },
    today_topics() {
      return this.modern_series?.todayData()?.topics || 0;
    },
    today_posts() {
      return this.modern_series?.todayData()?.posts || 0;
    },
  },

  created() {
    if (this.category.data)
      this.timeSeries = new TimeSeries(this.category.data, null, 0, 7);
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-category-card {
  display: flex;
  flex-direction: column;
}

.c-category-card__link {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
}

.c-category-card__media {
  position: relative;
  background: var(--cm-cloud);
}

.c-category-card__cover {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1.6;
  overflow: hidden;
  background: var(--cover);

  &::before,
  &::after {
    content: "";
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
  }

  &::before {
    top: -38%;
    inset-inline-start: -22%;
    width: 78%;
    aspect-ratio: 1;
  }

  &::after {
    bottom: -34%;
    inset-inline-end: -14%;
    width: 52%;
    aspect-ratio: 1;
  }
}

.c-category-card__glyph {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 10px 24px -12px rgba(18, 16, 42, 0.35);

  .c-ms {
    font-size: 38px;
  }
}

.c-category-card__today {
  position: absolute;
  z-index: 1;
  top: 10px;
  inset-inline-start: 10px;
  display: flex;
  gap: 6px;
}

.c-category-card__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding-inline: 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 1px 2px rgba(18, 16, 42, 0.1);
  color: var(--cm-ink);
  font-size: 11.5px;
  font-weight: 600;

  i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--cm-success);
  }
}

.c-category-card__body {
  flex: 1 1 auto;
  padding: 15px 17px 16px;

  h3 {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    margin: 0 0 5px;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.015em;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  p {
    display: -webkit-box;
    min-height: 40px;
    margin: 0;
    overflow: hidden;
    color: var(--cm-ink-2);
    font-size: 13.5px;
    line-height: 1.5;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
}

.c-category-card__arrow {
  flex: none;
  margin-top: 1px;
  color: #c4bfd6;
  font-size: 20px;
  transition:
    transform 0.2s ease,
    color 0.2s ease;

  .c-category-card__link:hover & {
    color: var(--cm-indigo);
    transform: translateX(3px);
  }

  .v-locale--is-rtl & {
    transform: scaleX(-1);
  }

  .v-locale--is-rtl .c-category-card__link:hover & {
    transform: scaleX(-1) translateX(3px);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.c-category-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 13px;
  color: var(--cm-muted);
  font-size: 12.5px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  b {
    color: var(--cm-ink-2);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
}

.v-locale--is-rtl .c-category-card__body h3 {
  letter-spacing: 0;
}

// ━━━━━━━━━━━━━━━━━━ Classic ━━━━━━━━━━━━━━━━━━
.sta {
  width: 100%;
  background: #ffffffd9;
  height: 100%;
  margin: 0;

  small {
    font-weight: 400;
  }
}
</style>
