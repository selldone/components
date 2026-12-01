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
  <div>
    <!-- Modern: shows its own loading and error states. -->
    <community-insights-panel
      v-if="modern"
      :load-error="load_error"
      :loading="busy"
      :time-series="timeSeries"
      level="topic"
      @retry="fetchTopicInfo"
    ></community-insights-panel>
    <community-statistic-view
      v-else-if="timeSeries && topic"
      :community="community"
      :timeSeries="timeSeries"
      :title="$t('community.topic.statistics')"
      :topic="topic"
      class="fadeIn"
      is-topic
    ></community-statistic-view>

    <community-statistic-view-skeleton
      v-else
    ></community-statistic-view-skeleton>

    <div v-if="!modern" style="height: 5vh"></div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CommunityStatisticView from "../statistics/CommunityStatisticView.vue";
import { TimeSeries } from "@selldone/core-js/timeserie/TimeSeries";
import CommunityStatisticViewSkeleton from "../statistics/CommunityStatisticViewSkeleton.vue";
import CommunityInsightsPanel from "../statistics/CommunityInsightsPanel.vue";

export default {
  name: "CommunityTopicStatistic",
  mixins: [],

  components: {
    CommunityInsightsPanel,
    CommunityStatisticViewSkeleton,
    CommunityStatisticView,
  },
  props: {
    community: {
      required: true,
      type: Object,
    },
    topicId: { required: true },
    /** Modern official design. */
    modern: Boolean,
    /** Modern: Insights period chosen in the community bar. */
    periodDays: {
      type: Number,
      default: 7,
    },
  },

  data() {
    return {
      topic: null,
      data: null,
      busy: false,
      load_error: false,

      timeSeries: null,
      // ---------------------
      offset: 0,
      days: 7,
    };
  },

  watch: {
    periodDays(value) {
      if (this.modern) this.fetchCallback(0, value);
    },
  },
  created() {
    if (this.modern) this.days = this.periodDays;
    this.fetchTopicInfo();
  },
  methods: {
    fetchCallback: function (offset, days) {
      if (this.offset === offset && this.days === days) return; // No change!

      this.offset = offset;
      this.days = days;

      this.fetchTopicInfo();
    },

    //――――――――――――――――――――――― Topic full info ―――――――――――――――――――――――

    fetchTopicInfo() {
      this.busy = true;
      this.load_error = false;
      this.$emit("busy", true);

      axios
        .get(
          window.CAPI.GET_COMMUNITY_TOPIC_DATA(this.community.id, this.topicId),
          {
            params: {
              offset: this.offset,
              days: this.days,
            },
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }

          this.topic = data.topic;
          this.data = data.data;
          // Statistics:
          if (Array.isArray(data.data)) {
            this.timeSeries = new TimeSeries(
              data.data,
              "Topic Data",
              this.offset,
              this.days,
            );

            // Register fetch callback (Use to refresh by change time span)
            this.timeSeries.fetch = this.fetchCallback;
          } else this.timeSeries = null;
        })
        .catch((error) => {
          this.load_error = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
          this.$emit("busy", false);
        });
    },
  },
};
</script>

<style scoped></style>
