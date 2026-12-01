<!--
  - Copyright (c) 2023. Selldone® Business OS™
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
  <div v-if="modern" class="c-modern-tray c-topic-card">
    <router-link
      :to="{
        name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
        params: {
          category_slug:
            $route.params
              .category_slug /*BUG in VUe3 Route. Not replace 'category_slug' optional params*/,
          topic_id: topic.id,
          topic_slug: Slugify.apply(topic.title),
        },
      }"
      class="c-modern-raised c-topic-card__link"
    >
      <div class="c-topic-card__main">
        <div class="c-topic-card__media">
          <c-image-view
            v-if="topic.image"
            :src="getShopImagePath(topic.image)"
            height="100%"
            width="100%"
          ></c-image-view>
          <i v-else aria-hidden="true" class="c-ms c-topic-card__glyph"
            >forum</i
          >
        </div>

        <div class="c-topic-card__body">
          <div
            v-if="
              topic.pin ||
              topic.trend ||
              topic.private ||
              is_cross ||
              subscription
            "
            class="c-topic-card__badges"
          >
            <span v-if="topic.pin" class="c-modern-badge -pin"
              ><i aria-hidden="true" class="c-ms -s14">push_pin</i
              >{{ $t("community.page.pinned") }}</span
            >
            <span v-if="topic.trend" class="c-modern-badge -trend"
              ><i aria-hidden="true" class="c-ms -s14">trending_up</i
              >{{ $t("community.commons.trend") }}</span
            >
            <span v-if="topic.private" class="c-modern-badge -private"
              ><i aria-hidden="true" class="c-ms -s14">lock</i
              >{{ $t("community.commons.private") }}</span
            >
            <span v-if="is_cross" class="c-modern-badge -cross"
              ><i aria-hidden="true" class="c-ms -s14">alt_route</i
              >{{ $t("community.page.cross_topic") }}</span
            >
            <span v-if="subscription" class="c-modern-badge -paid"
              ><i aria-hidden="true" class="c-ms -s14">workspace_premium</i
              ><u-price
                :amount="topic.price"
                :currency="topic.currency"
              ></u-price>
              / {{ subscription_title
              }}<template v-if="trial_title">
                · {{ trial_title }}</template
              ></span
            >
          </div>

          <h3 dir="auto">{{ topic.title }}</h3>
          <p v-if="topic.desc" dir="auto">{{ topic.desc }}</p>

          <div class="c-topic-card__foot">
            <u-dense-circles-users
              v-if="topic.contributors?.length"
              :ids="topic.contributors"
              :size="26"
            ></u-dense-circles-users>
            <span :title="$t('community.commons.posts')"
              ><i aria-hidden="true" class="c-ms -s16">article</i
              ><b>{{
                numeralFormat(topic.total_posts || 0, "0.[0]a")
              }}</b></span
            >
            <span :title="$t('community.commons.comments')"
              ><i aria-hidden="true" class="c-ms -s16">chat_bubble</i
              ><b>{{
                numeralFormat(topic.total_comments || 0, "0.[0]a")
              }}</b></span
            >
            <span v-if="topic.total_polls"
              ><i aria-hidden="true" class="c-ms -s16">poll</i
              ><b>{{ numeralFormat(topic.total_polls, "0.[0]a") }}</b></span
            >
            <span v-if="todayData?.posts" class="c-modern-badge -today">{{
              $t("community.page.plus_today", { count: todayData.posts })
            }}</span>
            <span
              v-if="topic.updated_at"
              class="c-topic-card__time"
              :title="getLocalTimeString(topic.updated_at)"
              ><i aria-hidden="true" class="c-ms -s16">schedule</i
              >{{ getFromNowString(topic.updated_at) }}</span
            >
          </div>
        </div>
      </div>

      <community-insights-mini
        v-if="showReport && show_reports && timeSeries"
        :items="keys"
        :time-series="timeSeries"
        wide
      ></community-insights-mini>
    </router-link>
  </div>

  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <v-col
    v-else
    :class="{ 'border-top-thick -red': topic.private }"
    class="c-container -force-rounded"
    cols="12"
  >
    <v-icon
      v-if="topic.pin"
      class="absolute-top-end ma-3"
      size="small"
      title="Pinned"
      >push_pin
    </v-icon>

    <router-link
      :class="{ 'flex-column': $vuetify.display.xs }"
      :to="{
        name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
        params: {
          category_slug:
            $route.params
              .category_slug /*BUG in VUe3 Route. Not replace 'category_slug' optional params*/,
          topic_id: topic.id,
          topic_slug: Slugify.apply(topic.title),
        },
      }"
      class="c-widget -hover d-flex text-black"
    >
      <c-image-view
        v-if="topic.image"
        :height="$vuetify.display.xs ? '100px' : 'auto'"
        :min-height="$vuetify.display.xs ? 100 : 200"
        :src="getShopImagePath(topic.image)"
        :width="$vuetify.display.xs ? '100%' : 200"
      ></c-image-view>

      <div
        class="ms-2 px-2 flex-grow-1 py-2 overflow-hidden d-flex flex-column"
      >
        <b class="d-block text-capitalize t-title"
          >{{ topic.title }}
          <v-chip
            v-if="topic.private"
            class="ms-1"
            color="red"
            variant="flat"
            pill
            size="x-small"
            >Private
          </v-chip>
          <v-chip
            v-if="topic.community_id !== community.id"
            class="ms-1"
            color="green"
            variant="flat"
            pill
            size="x-small"
            >Cross topic
          </v-chip>
        </b>

        <p class="single-line d-block m-0 typo-body my-1">
          {{ topic.desc }}
        </p>

        <!-- Monetization -->
        <p v-if="subscription" class="my-1 text-success text-subtitle-2">
          <v-icon class="me-1 mb-1" color="success" size="small"
            >monetization_on
          </v-icon>
          <u-price
            :amount="topic.price"
            :currency="topic.currency"
            class="mx-1"
          ></u-price>
          / {{ subscription_title }} + {{ trial_title }}
        </p>

        <!-- Statistics -->
        <div v-if="timeSeries && show_reports" class="my-2 fadeIn delay_2s">
          <v-row dense>
            <v-col v-for="item in keys" :key="item.key" cols="6" sm="3">
              <div class="d-flex single-line">
                <b class="x-small">{{ item.title }}</b>
                <v-spacer></v-spacer>
                <h3>{{ timeSeries.totalOf(item.key) }}</h3>
                <small class="ms-1"> / w</small>
              </div>

              <trend-sparkline
                :auto-draw="false"
                :value="timeSeries.arrayOfForceInterpolateZero(item.key)"
                fill
                height="32"
              ></trend-sparkline>
            </v-col>
          </v-row>
        </div>

        <v-spacer></v-spacer>

        <u-dense-circles-users
          v-if="topic.contributors"
          :ids="topic.contributors"
          :size="32"
        ></u-dense-circles-users>

        <div class="text-subtitle-2 d-flex align-center op-0-7">
          <v-spacer></v-spacer>

          <div v-if="topic.total_polls" class="me-2">
            {{ topic.total_polls }}
            <v-icon size="small">poll</v-icon>
          </div>

          <div class="me-2" title="Posts">
            {{ topic.total_posts }}

            <v-badge
              :content="
                todayData && todayData.posts
                  ? todayData.posts > 9
                    ? '+9'
                    : todayData.posts
                  : null
              "
              :model-value="todayData && todayData.posts > 0"
              color="#D32F2F"
            >
              <v-icon size="small">person</v-icon>
            </v-badge>
          </div>

          <span class="mx-2 op-0-4"> </span>

          <div class="me-4" title="Comments">
            {{ topic.total_comments }}

            <v-badge
              :content="
                todayData && todayData.comments
                  ? todayData.comments > 9
                    ? '+9'
                    : todayData.comments
                  : null
              "
              :model-value="todayData && todayData.comments > 0"
              bordered
              color="#D32F2F"
            >
              <v-icon size="small">comment</v-icon>
            </v-badge>
          </div>
        </div>
      </div>
    </router-link>

    <!-- Trend -->
    <u-ribbon v-if="topic.trend" red>
      <v-icon size="small">local_fire_department</v-icon>
      {{ $t("community.commons.trend") }}
    </u-ribbon>
  </v-col>
</template>

<script lang="ts">
import UDenseCirclesUsers from "../../ui/dense-circles/users/UDenseCirclesUsers.vue";
import CImageView from "../../community/image/view/CImageView.vue";
import URibbon from "../../ui/ribbon/URibbon.vue";
import TrendSparkline from "../statistics/TrendSparkline.vue";
import { TimeSeries } from "@selldone/core-js/timeserie/TimeSeries";
import { CommunityTopic } from "@selldone/core-js";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import CommunityInsightsMini from "../statistics/CommunityInsightsMini.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

export default {
  name: "CommunityTopicCard",
  mixins: [DateMixin],
  components: {
    CommunityInsightsMini,
    TrendSparkline,
    URibbon,
    CImageView,
    UDenseCirclesUsers,
  },
  props: {
    community: {
      type: Object,
      required: true,
    },
    topic: {
      type: Object,
      required: true,
    },
    /** Modern official design. */
    modern: Boolean,
    /** Modern: show the admin insights strip (Insights switch). */
    showReport: Boolean,
  },

  data() {
    return {
      Slugify: Slugify,
      timeSeries: null,

      keys: [
        { key: "posts", title: this.$t("community.commons.posts") },
        { key: "comments", title: this.$t("community.commons.comments") },
        { key: "impressions", title: this.$t("community.commons.impressions") },
        { key: "reactions", title: this.$t("community.commons.reactions") },
      ],
    };
  },

  computed: {
    access() {
      return this.community.access;
    },
    show_reports() {
      return this.access && (this.access.admin || this.access.moderator);
    },
    is_cross() {
      return this.topic.community_id !== this.community.id;
    },

    todayData() {
      return this.timeSeries && this.timeSeries.todayData();
    },

    subscription() {
      return this.topic.subscription;
    },
    trial() {
      return this.topic.trial;
    },
    subscription_title() {
      return (
        this.subscription &&
        this.$t(CommunityTopic.SubscriptionTypes[this.subscription].name)
      );
    },
    trial_title() {
      return this.trial && this.$t(CommunityTopic.TrialTypes[this.trial].name);
    },
  },
  created() {
    if (this.topic.data)
      this.timeSeries = new TimeSeries(this.topic.data, null, 0, 7);
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-topic-card__main {
  display: grid;
  grid-template-columns: 128px minmax(0, 1fr);

  @media (max-width: 600px) {
    grid-template-columns: 76px minmax(0, 1fr);
  }
}

.c-topic-card__media {
  display: grid;
  place-items: center;
  min-height: 132px;
  overflow: hidden;
  background: linear-gradient(135deg, #eef0ff, #d9dcff);
  color: #3b35b4;

  @media (max-width: 600px) {
    min-height: 96px;
  }
}

.c-topic-card__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 15px 20px;

  h3 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.015em;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  p {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    color: var(--cm-ink-2);
    font-size: 14px;
    line-height: 1.5;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 1;
  }

  @media (max-width: 600px) {
    padding: 12px 14px;

    p {
      -webkit-line-clamp: 2;
    }
  }
}

.c-topic-card__glyph {
  font-size: 34px;
}

.c-topic-card__time {
  margin-inline-start: auto;
}

.c-topic-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.c-topic-card__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  margin-top: 6px;
  color: var(--cm-muted);
  font-size: 12.5px;

  > span:not(.c-modern-badge) {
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

.v-locale--is-rtl .c-topic-card__body h3 {
  letter-spacing: 0;
}

// ━━━━━━━━━━━━━━━━━━ Classic ━━━━━━━━━━━━━━━━━━
.badge-circle {
  background-color: red;
  color: #fff;
  font-size: 8px;
  font-weight: 500;
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.t-title {
  font-size: 140%;
}
</style>
