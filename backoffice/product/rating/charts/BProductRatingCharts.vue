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
  <component
    :is="modern ? 'section' : 's-widget-box'"
    :class="{
      'b-product-analytics b-product-ratings-modern sd-modern-widget text-start':
        modern,
    }"
    :icon-to="{
      name: IS_VENDOR_PANEL ? 'Vendor_AddProduct' : 'BPageProductEdit',
      params: { product_id: product.id },
      hash: '#rating',
    }"
    :sub-title="
      modern ? undefined : $t('product_admin.dashboard.survey.title_small')
    "
    :title="
      modern
        ? undefined
        : `<h5 class='align-items-center pb-1'>    <span class='circle bg-primary mr-sm' style='font-size: 6px;'></span>  ${$t(
            'product_admin.dashboard.survey.title',
          )}  </h5>`
    "
    :icon="modern ? undefined : 'fa:fas fa-poll'"
  >
    <header v-if="modern" class="sd-modern-header">
      <b-product-overview-title icon="star">
        <h2 class="sd-modern-title-text">
          {{ $t("b_product_dashboard.analytics.ratings_title") }}
        </h2>
        <p class="sd-modern-subtitle">
          {{ $t("b_product_dashboard.analytics.ratings_subtitle") }}
          <v-btn
            icon
            variant="text"
            class="sd-modern-info-button"
            :aria-label="$t('b_product_dashboard.analytics.recorded_score')"
            ><v-icon size="14">info_outline</v-icon
            ><v-tooltip
              activator="parent"
              location="top"
              open-on-focus
              open-on-click
              content-class="sd-modern-tooltip text-start"
              >{{
                $t("b_product_dashboard.analytics.rating_score_scope")
              }}</v-tooltip
            ></v-btn
          >
        </p>
      </b-product-overview-title>
      <v-btn
        :to="{
          name: IS_VENDOR_PANEL ? 'Vendor_AddProduct' : 'BPageProductEdit',
          params: { product_id: product.id },
          hash: '#rating',
        }"
        variant="text"
        color="primary"
        class="sd-modern-button sd-modern-button--small"
        >{{ $t("b_product_dashboard.analytics.rating_criteria") }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.rating_criteria.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.rating_criteria.body') }}</p></v-tooltip></v-btn
      >
    </header>
    <!-- All-time average first; the criteria and radar below explain it. -->
    <div v-if="modern && product.rate_count" class="b-product-ratings-modern__average">
      <strong>{{ numeralFormat(product.rate, "0.0") }}</strong>
      <div>
        <v-rating :model-value="Number(product.rate) || 0" readonly half-increments density="compact" size="16" active-color="amber-darken-2" color="grey-lighten-1" dir="ltr" />
        <small>{{ $t("b_product_dashboard.overview.ratings_count", { count: numeralFormat(product.rate_count, "0,0") }) }} · {{ $t("b_product_dashboard.overview.all_time_label") }}</small>
      </div>
    </div>
    <!-- No criterion scores: a gray ghost of the stars, criteria and radar takes the card's spare height. -->
    <u-chart-placeholder
      v-if="modern && !product_ratings_wit_value.length"
      kind="ratings"
      :title="
        product_ratings.length
          ? $t('b_product_dashboard.analytics.ratings_empty_title')
          : $t('b_product_dashboard.analytics.ratings_empty_criteria_title')
      "
      :text="
        product_ratings.length
          ? $t('b_product_dashboard.analytics.ratings_empty')
          : $t('b_product_dashboard.analytics.ratings_empty_criteria')
      "
      :min-height="360"
      class="b-product-ratings-modern__placeholder"
    />
    <div v-else :class="{ 'b-product-ratings-modern__criteria': modern }">
      <template v-if="product_ratings_wit_value?.length">
        <!-- Modern: one row per criterion (name, word, bar); the average sits above, so no second star line. -->
        <ul v-if="modern" class="b-product-ratings-modern__list" role="list">
          <li v-for="item in product_ratings" :key="item.id">
            <span class="b-product-ratings-modern__name" :title="item.name">{{ item.name }}</span>
            <span class="b-product-ratings-modern__word">{{ ratingWord(item) }}</span>
            <span class="b-product-ratings-modern__bar" aria-hidden="true"><span :style="{ width: `${ratingPercent(item)}%` }" /></span>
          </li>
        </ul>
        <s-shop-product-rating-view v-else :product="product" class="mb-3" view-only />

        <apexchart
          :options="modern ? modernRadarOptions : radar_chart_options"
          :series="modern ? modernRadarSeries : radar_series"
          :height="modern ? 220 : undefined"
          type="radar"
          dir="ltr"
        ></apexchart>
      </template>
      <div v-else class="pa-3 text-muted text-center">
        {{ $t("product_admin.dashboard.survey.users_not_rated_msg") }}
      </div>
    </div>

    <v-spacer v-if="!modern"></v-spacer>
    <v-container
      :class="modern ? 'b-product-ratings-modern__stats pa-0' : 'text-center'"
      fluid
    >
      <v-row align="start">
        <v-col :cols="modern ? 4 : 12" sm="4">
          <div
            :class="modern ? 'b-product-ratings-modern__value' : 'text-h4 mt-7'"
          >
            {{ numeralFormat(product.rate_count, "0,0.[0]a") }}
          </div>
          <small>
            <i class="fas fa-users" />
            {{ $t("product_admin.dashboard.survey.total_participation") }}
          </small>
          <v-tooltip
            activator="parent"
            location="top"
            open-on-focus
            content-class="sd-modern-tooltip text-start"
          >
            {{
              $t("product_admin.dashboard.survey.total_participation_tooltip")
            }}
          </v-tooltip>
        </v-col>

        <v-col :cols="modern ? 4 : 12" sm="4">
          <v-rating
            v-if="!modern"
            v-model="todayData.rating_star"
            :readonly="true"
            active-color="yellow-darken-3"
            class="mb-2"
            color="grey-darken-1"
            density="compact"
            dir="ltr"
            half-increments
            hover
            size="small"
          />

          <div :class="modern ? 'b-product-ratings-modern__value' : 'text-h4'">
            {{ numeralFormat(todayData.ratings, "0,0.[0]a") }}
          </div>
          <small>
            <i class="fas fa-calendar-day" />
            {{ $t("product_admin.dashboard.survey.today_participation") }}
          </small>
          <p v-if="modern && todayData.ratings" class="sd-modern-subtitle">
            {{ $t("b_product_dashboard.analytics.recorded_score") }}:
            {{ numeralFormat(todayData.rating_star, "0.[00]") }}
          </p>
        </v-col>

        <v-col :cols="modern ? 4 : 12" sm="4">
          <v-rating
            v-if="!modern"
            v-model="lastWeekData.rating_star"
            :readonly="true"
            active-color="yellow-darken-3"
            class="mb-2"
            color="grey-darken-1"
            density="compact"
            dir="ltr"
            half-increments
            hover
            size="small"
          />

          <div :class="modern ? 'b-product-ratings-modern__value' : 'text-h4'">
            {{ numeralFormat(lastWeekData.ratings, "0,0.[0]a") }}
          </div>
          <small>
            <i class="fas fa-calendar-week" />
            {{ $t("product_admin.dashboard.survey.last7days_participation") }}
          </small>
          <p v-if="modern && lastWeekData.ratings" class="sd-modern-subtitle">
            {{ $t("b_product_dashboard.analytics.recorded_score") }}:
            {{ numeralFormat(lastWeekData.rating_star, "0.[00]") }}
          </p>
        </v-col>
      </v-row>
    </v-container>

    <u-chart-placeholder
      v-if="modern && !has_period_ratings"
      kind="bars"
      :text="$t('b_product_dashboard.analytics.ratings_empty_period')"
      :min-height="200"
    />
    <apexchart
      v-else
      :options="options"
      :series="modern ? modernSeries : series"
      :class="modern ? '' : 'mt-1 mx-n6 mx-sm-0'"
      dir="ltr"
      height="200"
      type="line"
      width="100%"
    />
  </component>
</template>

<script lang="ts">
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";
import SShopProductRatingView from "../../../../storefront/product/rating/SShopProductRatingView.vue";
import UChartPlaceholder from "../../../../ui/chart/placeholder/UChartPlaceholder.vue";

import numeral from "numeral";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";

export default {
  name: "BProductRatingCharts",
  components: { BProductOverviewTitle, SShopProductRatingView, SWidgetBox, UChartPlaceholder },
  props: {
    modern: Boolean,
    product: {
      required: true,
      type: Object,
    },
    timeSeries: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    series: [
      {
        type: "line",
        name: "",
        data: [],
      },

      {
        type: "column",
        name: "",
        data: [],
      },
    ],

    radar_series: [
      {
        name: "Ratings",
        data: [],
      },
    ],
    radar_chart_options: {
      toolbar: {
        show: false, // Optionally hide the toolbar
      },

      chart: {
        id: "vuechart-example",
      },
      xaxis: {
        categories: [],
        labels: {
          formatter: function (val) {
            // Check if the screen width is small, adjust 768 to your requirement
            if (window.innerWidth <= 768) {
              return val.length > 8 ? val.substring(0, 8) + "..." : val;
            }
            return val;
          },
        },
      },
      labels: [],

      yaxis: {
        show: false,
        max: 100,
      },

      dataLabels: {
        enabled: true,
        background: {
          enabled: true,
          borderRadius: 2,
        },
      },

      fill: {
        type: "solid",
      },
    },
  }),

  computed: {
    modernRadarSeries() {
      return [
        {
          name: this.$t("b_product_dashboard.analytics.rating_criteria"),
          data: this.product_ratings_wit_value.map(
            (item) => (item.value / item.count) * 20,
          ),
        },
      ];
    },
    modernRadarOptions() {
      return {
        chart: {
          fontFamily: "var(--font)",
          toolbar: { show: false },
          zoom: { enabled: false },
        },
        colors: ["#1685e6"],
        stroke: { width: 2 },
        fill: { opacity: 0.12 },
        markers: { size: 2 },
        plotOptions: { radar: { size: this.$vuetify.display.xs ? 58 : 80 } },
        xaxis: {
          categories: this.product_ratings_wit_value.map((item) => item.name),
          // The criteria list beside the radar names each axis; the tooltip still does too.
          labels: { show: false },
        },
        yaxis: { min: 0, max: 100, tickAmount: 4, show: false },
        dataLabels: { enabled: false },
        tooltip: {
          y: {
            formatter: (value) => numeral(value).format("0.[0]") + " / 100",
          },
        },
      };
    },
    modernSeries() {
      return [
        {
          type: "column",
          name: this.$t("product_admin.dashboard.survey.chart.participate"),
          data: this.timeSeries.raw_data.map((row) => [
            DateConverter.convertToLocalTime(row.created_at, true)?.getTime(),
            row.ratings,
          ]),
        },
        {
          type: "line",
          name: this.$t("b_product_dashboard.analytics.recorded_score"),
          data: this.timeSeries.raw_data.map((row) => [
            DateConverter.convertToLocalTime(row.created_at, true)?.getTime(),
            row.ratings > 0 ? row.rating_star : null,
          ]),
        },
      ];
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    has_period_ratings() {
      return this.timeSeries.raw_data.some((row) => row.ratings > 0);
    },

    todayData() {
      return this.timeSeries.todayData();
    },
    yesterdayData() {
      return this.timeSeries.yesterdayData();
    },
    lastWeekData() {
      return this.timeSeries.lastWeekData();
    },

    options() {
      if (this.modern)
        return {
          chart: {
            background: "transparent",
            fontFamily: "var(--font)",
            stacked: false,
            zoom: { enabled: false },
            toolbar: { show: false },
          },
          colors: ["#ffb11c", "#456071"],
          stroke: { width: [0, 2], curve: "straight" },
          markers: { size: [0, 2] },
          fill: { type: "solid", opacity: [0.8, 1] },
          dataLabels: { enabled: false },
          plotOptions: { bar: { columnWidth: "55%", borderRadius: 1 } },
          legend: { position: "bottom", fontSize: "11px", fontWeight: 400 },
          xaxis: {
            type: "datetime",
            tickAmount: 3,
            labels: {
              style: { fontSize: "11px" },
              formatter: (value) =>
                DateConverter.ConvertTimestampToShortString(value),
            },
            axisBorder: { show: false },
            axisTicks: { show: false },
          },
          yaxis: [
            {
              seriesName: this.$t(
                "product_admin.dashboard.survey.chart.participate",
              ),
              min: 0,
              labels: {
                style: { fontSize: "11px" },
                formatter: (value) => numeral(value).format("0,0"),
              },
            },
            {
              seriesName: this.$t(
                "b_product_dashboard.analytics.recorded_score",
              ),
              opposite: true,
              min: 0,
              max: Math.max(
                5,
                ...this.timeSeries.raw_data.map(
                  (row) => Number(row.rating_star) || 0,
                ),
              ),
              labels: {
                style: { fontSize: "11px" },
                formatter: (value) => numeral(value).format("0.[0]"),
              },
            },
          ],
          tooltip: {
            shared: true,
            intersect: false,
            x: {
              formatter: (value) =>
                DateConverter.ConvertTimestampToShortString(value),
            },
            y: {
              formatter: (value) =>
                value == null ? "—" : numeral(value).format("0,0.[00]"),
            },
          },
          grid: { borderColor: "rgba(128,128,128,.18)", strokeDashArray: 4 },
        };
      return {
        colors: ["#345", "#FFA000"],

        chart: {
          stacked: false,

          zoom: {
            enabled: true,
          },

          // 🞇 Toolbar (for line)
          toolbar: {
            show: true,
            tools: {
              download: true,
              selection: true,
              zoom: true,
              zoomin: true,
              zoomout: true,
              pan: true,
              reset: true,
              customIcons: [],
            },
          },

          fontFamily: "var(--font)",
        },

        // 🞇 Stroke chart
        stroke: {
          curve: "smooth",
          colors: "#345",
          width: 2,
          dashArray: 0,
        },

        // 🞇 Bar chart
        plotOptions: {
          bar: {
            horizontal: false,
            endingShape: "flat",
            columnWidth: "50%",
            distributed: false,
            colors: {
              ranges: [
                {
                  from: 0,
                  to: 2.5,
                  color: "#FFC107",
                },
                {
                  from: 2.5,
                  to: 5,
                  color: "#FFA000",
                },
              ],
              backgroundBarColors: [],
              backgroundBarOpacity: 1,
            },
            dataLabels: {
              position: "top",
              maxItems: 100,
              hideOverflowingLabels: true,
            },
          },
        },

        xaxis: {
          categories: [],
          tickAmount: 4,
          type: "datetime",
          labels: {
            show: true,
            rotate: -45,
            rotateAlways: false,
            hideOverlappingLabels: true,
            showDuplicates: false,
            trim: true,
            minHeight: undefined,
            maxHeight: 60,
            style: {
              colors: [],
              fontSize: "10px",
            },
            offsetX: 0,
            offsetY: 0,
            format: undefined,
            formatter: function (value, timestamp, index) {
              return DateConverter.ConvertTimestampToShortString(value);
            },
          },
        },

        tooltip: {
          x: {
            formatter: function (value, timestamp, index) {
              return DateConverter.ConvertTimestampToShortString(value);
            },
          },

          y: {
            formatter: function (value, timestamp, index) {
              return numeral(value).format("0.[0]a");
            },
          },
        },

        yaxis: [
          // 🞧 Y axis ▶ ratings
          {
            seriesName: this.$t(
              "product_admin.dashboard.survey.chart.participate",
            ),
            axisTicks: {
              show: true,
            },
            axisBorder: {
              show: false,
            },
            title: {
              text: this.$t(
                "product_admin.dashboard.survey.chart.participate_title",
              ),
            },

            labels: {
              formatter: function (value, timestamp, index) {
                return numeral(value).format("0.[0]a");
              },
            },
          },
          // 🞧 Y axis ▶ rating value
          {
            opposite: true,
            seriesName: "score",
            axisTicks: {
              show: true,
            },
            axisBorder: {
              show: false,
            },
            title: {
              text: this.$t("product_admin.dashboard.survey.chart.score"),
            },

            labels: {
              formatter: function (value, timestamp, index) {
                return numeral(value).format("0.[0]a");
              },
            },
          },
        ],
      };
    },

    product_ratings() {
      return this.product.ratings || [];
    },
    product_ratings_wit_value() {
      return this.product_ratings.filter((item) => item.count > 0);
    },
  },

  created() {
    this.options.xaxis.categories =
      this.timeSeries.arrayOfTimeAbsolute("created_at");

    this.series[0].data = this.timeSeries.arrayOf(
      "ratings",
      true,
      "created_at",
    );
    this.series[0].name = this.$t(
      "product_admin.dashboard.survey.chart.participate",
    );

    this.series[1].data = this.timeSeries.arrayOf(
      "rating_star",
      true,
      "created_at",
    );
    this.series[1].name = this.$t("product_admin.dashboard.survey.chart.score");

    this.loadRadarData();
  },
  mounted() {},
  beforeUnmount() {},

  methods: {
    // Same scale and words as the storefront rating bars (URatingBar).
    ratingPercent(item) {
      return item.count ? (item.value * 100) / (item.count * 5) : 0;
    },
    ratingWord(item) {
      if (!item.count) return "—";
      const percent = this.ratingPercent(item);
      return this.$tm("surveys")[[30, 50, 70, 90].filter((limit) => percent >= limit).length];
    },
    loadRadarData() {
      if (!this.product_ratings_wit_value.length) return;

      this.radar_series[0].data = this.product_ratings_wit_value.map(
        (item) => (item.value / item.count) * 20,
      );

      this.radar_chart_options.xaxis.categories =
        this.product_ratings_wit_value.map((item) => item.name);
    },
  },
};
</script>

<style scoped lang="scss">
.b-product-ratings-modern {
  // A column, so the no-ratings ghost can grow into the height the dashboard row leaves.
  display: flex;
  flex-direction: column;

  &__placeholder {
    flex: 1 1 auto;
  }
  container: product-ratings / inline-size;

  &__average {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: -6px 0 12px;
    strong { font-size: 34px; font-weight: 500; line-height: 40px; font-variant-numeric: tabular-nums; }
    small { display: block; }
  }
  &__criteria {
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr) 220px;
    align-items: center;
  }
  &__criteria > * {
    min-width: 0;
  }
  &__list {
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 64px;
      grid-template-areas: "name word" "bar word";
      gap: 3px 8px;
      align-items: center;
    }
  }
  &__name {
    grid-area: name;
    overflow: hidden;
    font-size: 12.5px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__word {
    grid-area: word;
    color: rgb(var(--v-theme-on-surface));
    font-size: 12px;
    text-align: end;
  }
  &__bar {
    grid-area: bar;
    height: 6px;
    overflow: hidden;
    border-radius: 3px;
    background: var(--sd-modern-inset);
    > span { display: block; height: 100%; border-radius: 3px; background: #2f6fdb; }
  }
  @container product-ratings (max-width: 400px) {
    &__criteria { grid-template-columns: minmax(0, 1fr); }
  }
  &__stats {
    margin-block: 14px 10px;
    padding-block-start: 14px !important;
    border-block-start: 1px solid var(--sd-modern-border);
    .v-col { padding-block: 0; }
  }
  &__value {
    font-size: 18px;
    font-weight: 500;
    line-height: 24px;
    font-variant-numeric: tabular-nums;
  }
  small {
    font-size: 12px;
    color: var(--sd-modern-muted);
    line-height: 19px;
  }
  :deep(.u--rating-bar) {
    font-size: 12px;
  }
}
</style>
