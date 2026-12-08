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
  <component
    :is="modern ? 'section' : 's-widget-box'"
    :class="{
      'b-product-analytics b-product-sales-modern sd-modern-widget text-start':
        modern,
    }"
    :active="true"
    :icon-to="IS_VENDOR_PANEL ? undefined : { name: 'BPageProductOrders' }"
    :title="
      modern
        ? undefined
        : `<h5 class='align-items-center pb-1'>    <span class='circle bg-primary mx-sm' style='font-size: 6px;'></span> ${$t(
            'product_sell_widget.title',
          )}  </h5>`
    "
    :icon="modern ? undefined : 'shopping_basket'"
  >
    <header v-if="modern" class="sd-modern-header">
      <b-product-overview-title icon="chart-no-axes-combined">
        <h2 class="sd-modern-title-text">
          {{ $t("b_product_dashboard.analytics.sales_title") }}
        </h2>
        <p class="sd-modern-subtitle">
          {{ $t("b_product_dashboard.analytics.sales_subtitle") }}
        </p>
      </b-product-overview-title>
      <v-btn
        :to="{
          name: IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? 'Vendor_ProductOrdersPage'
            : 'BPageProductOrders',
        }"
        variant="text"
        color="primary"
        class="sd-modern-button sd-modern-button--small"
        >{{ $t("global.commons.orders")
        }}<v-icon size="16" class="ms-1 flip-image-rtl"
          >arrow_forward</v-icon
        ><v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.orders.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.orders.body') }}</p></v-tooltip></v-btn
      >
    </header>
    <template v-if="modern">
      <!-- Totals act as the legend; each comparison covers the latest recorded days only. -->
      <div class="b-product-sales-modern__legend">
        <span v-for="metric in modernMetrics" :key="metric.key">
          <i :style="{ background: metric.color }" aria-hidden="true" />
          {{ metric.label }} · <b>{{ numeralFormat(metric.value, "0,0") }}</b>
          <small
            v-if="
              metric.comparison.available && metric.comparison.value !== null
            "
          >
            <up-down-icon :value="metric.comparison.value" />
            {{ numeralFormat(metric.comparison.value, "0.[0]") }}%
            {{
              $t(
                "b_product_dashboard.overview.compare_previous",
                metric.comparison.days,
              )
            }}
          </small>
        </span>
      </div>
      <!-- Two panels on one time axis, so sales and views keep their own scales. -->
      <div
        v-for="panel in modernPanels"
        :key="panel.key"
        class="b-product-sales-modern__panel"
      >
        <span class="b-product-sales-modern__panel-label">{{
          panel.label
        }}</span>
        <apexchart
          :options="panel.options"
          :series="panel.series"
          :type="panel.type"
          :height="panel.height"
          dir="ltr"
          width="100%"
        />
      </div>
    </template>
    <v-row v-else>
      <v-col cols="12" lg="10" md="9" order-lg="2">
        <apexchart
          :options="options"
          :series="series"
          class="mt-3 mx-n4 mx-sm-0"
          :height="180"
          type="area"
          dir="ltr"
          width="100%"
        />
      </v-col>

      <v-col
        class="d-flex flex-wrap text-center"
        cols="12"
        lg="2"
        md="3"
        order-lg="1"
      >
        <div class="flex-grow-1 min-width-150">
          <h3 class="text-h3 font-weight-black">
            {{ numeralFormat(all_views, "0.[00] a") }}
          </h3>
          <p class="small m-0">{{ $t("global.commons.total_views") }}</p>
          <p class="small m-0 op-0-8 text-truncate">
            <up-down-icon :value="all_views_grow_week"></up-down-icon>
            {{ numeralFormat(all_views_grow_week, "0.[0]a") }}%
            {{ $t("global.commons.from_previous_n_days", { days: 7 }) }}
          </p>
        </div>

        <div class="flex-grow-1 min-width-150">
          <h3 class="text-h3 mt-2 font-weight-black">
            {{ numeralFormat(all_sells, "0.[00] a") }}
          </h3>
          <p class="small m-0">{{ $t("global.commons.total_sales") }}</p>
          <p class="small m-0 op-0-8 text-truncate">
            <up-down-icon :value="all_sells_grow_week"></up-down-icon>
            {{ numeralFormat(all_sells_grow_week, "0.[0]a") }}%
            {{ $t("global.commons.from_previous_n_days", { days: 7 }) }}
          </p>
        </div>
      </v-col>
    </v-row>
    <p v-if="modern" class="sd-modern-subtitle">
      {{ $t("b_product_dashboard.analytics.sales_scope") }}
    </p>
  </component>
</template>

<script lang="ts">
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";

import numeral from "numeral";
import UpDownIcon from "../../../../ui/icon/UpDownIcon.vue";
import { getPeriodComparison } from "../../../dashboard/shop/performance/periodComparison";

export default {
  name: "BProductOrderSalesPerformance",
  components: { BProductOverviewTitle, UpDownIcon, SWidgetBox },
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
    start_date: null,
    end_date: null,
    // Same hues as the key figures above the card.
    palette: { sell: "#2E9E5B", views: "#D9822B" },
  }),

  computed: {
    modernMetrics() {
      return [
        {
          key: "sell",
          label: this.$t("b_product_dashboard.overview.units_sold"),
          color: this.palette.sell,
          value: this.all_sells,
          comparison: getPeriodComparison(this.timeSeries, (row) => row.sell),
        },
        {
          key: "views",
          label: this.$t("b_product_dashboard.overview.views"),
          color: this.palette.views,
          value: this.all_views,
          comparison: getPeriodComparison(this.timeSeries, (row) => row.views),
        },
      ];
    },
    modernPanels() {
      return [
        {
          key: "sell",
          type: "bar",
          height: 120,
          color: this.palette.sell,
          label: this.$t("b_product_dashboard.overview.units_sold"),
        },
        {
          key: "views",
          type: "area",
          height: 150,
          color: this.palette.views,
          label: this.$t("b_product_dashboard.analytics.page_views"),
        },
      ].map((panel) => {
        const data = this.timeSeries.arrayOf(panel.key, true, "created_at");
        const peak = data.reduce(
          (best, point) => (point[1] > (best?.[1] ?? 0) ? point : best),
          null,
        );
        return {
          ...panel,
          series: [{ name: panel.label, data }],
          options: {
            chart: {
              id: `product-${panel.key}`,
              group: `product-sales-views-${this.product.id}`,
              background: "transparent",
              fontFamily: "inherit",
              toolbar: { show: false },
              zoom: { enabled: false },
            },
            colors: [panel.color],
            dataLabels: { enabled: false },
            legend: { show: false },
            stroke:
              panel.type === "bar"
                ? { show: false }
                : { width: 2, curve: "smooth" },
            fill: { type: "solid", opacity: panel.type === "bar" ? 1 : 0.1 },
            plotOptions: { bar: { columnWidth: "55%", borderRadius: 2 } },
            markers: { size: 0, hover: { size: 4 } },
            grid: {
              borderColor: "rgba(0,0,0,.08)",
              strokeDashArray: 3,
              padding: { top: -12, left: 6, right: 6 },
              xaxis: { lines: { show: false } },
            },
            xaxis: {
              type: "datetime",
              labels: {
                show: panel.key === "views",
                formatter: (value) =>
                  DateConverter.ConvertTimestampToShortString(value),
              },
              axisBorder: { show: false },
              axisTicks: { show: false },
              tooltip: { enabled: false },
            },
            // Equal label widths keep both panels aligned on the shared axis.
            yaxis: {
              min: 0,
              tickAmount: 2,
              forceNiceScale: true,
              labels: {
                minWidth: 30,
                maxWidth: 30,
                formatter: (value) => numeral(value).format("0.[0]a"),
              },
            },
            tooltip: {
              x: {
                formatter: (value) =>
                  DateConverter.ConvertTimestampToShortString(value, false),
              },
              y: { formatter: (value) => numeral(value).format("0,0") },
            },
            annotations: {
              points:
                panel.type === "area" && peak
                  ? [
                      {
                        x: peak[0],
                        y: peak[1],
                        marker: {
                          size: 4,
                          fillColor: "#fff",
                          strokeColor: panel.color,
                          strokeWidth: 2,
                        },
                        label: {
                          borderWidth: 0,
                          offsetY: -4,
                          style: {
                            background: "transparent",
                            color: "#3E434C",
                            fontSize: "10px",
                          },
                          text: `${numeral(peak[1]).format("0,0")} · ${DateConverter.ConvertTimestampToShortString(peak[0], false)}`,
                        },
                      },
                    ]
                  : [],
            },
          },
        };
      });
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    options() {
      return {
        theme: {
          mode: "light",
          palette: "palette1",
        },

        chart: {
          //  height: 200,
          type: "area",
          stacked: true,
          background: "transparent",
          fontFamily: "var(--font)",
        },
        colors: ["#388E3C", "#FFA000"],
        dataLabels: {
          enabled: false,
        },
        stroke: {
          show: false,
          width: 3,
          curve: "straight",
        },
        markers: {
          size: 0,
        },

        fill: {
          type: "solid",
          opacity: 0.7,
          /* gradient: {
            opacityFrom: 0.75,
            opacityTo: 0.8,
          }*/
        },
        legend: {
          position: "bottom",
          horizontalAlign: "center",
        },
        xaxis: {
          type: "datetime",
          labels: {
            format: undefined,
            formatter: function (value, timestamp, index) {
              return DateConverter.ConvertTimestampToShortString(value);
            },
          },
          categories: this.timeSeries.arrayOfTimeAbsolute("created_at"),
        },
        tooltip: {
          //   intersect: true,
          //  shared: false,
          x: {
            formatter: function (value, timestamp, index) {
              return DateConverter.ConvertTimestampToShortString(value, false);
            },
          },

          y: {
            formatter: function (value, timestamp, index) {
              return numeral(value).format("0,0.[00]");
            },
          },
        },

        grid: {
          show: true,
          strokeDashArray: [2, 3],
          position: "back",
          xaxis: {
            lines: {
              show: true,
            },
          },
          yaxis: {
            lines: {
              show: true,
            },
          },
        },
      };
    },

    series() {
      let series = [
        {
          name: this.$t("global.commons.sales"),
          data: this.timeSeries.arrayOf("sell", true, "created_at"),
        },
        {
          name: this.$t("global.commons.views"),
          data: this.timeSeries.arrayOf("views", true, "created_at"),
        },
      ];

      return series;
    },

    all_sells() {
      return this.getSumByKey("sell");
    },
    all_views() {
      return this.getSumByKey("views");
    },

    all_sells_grow_week() {
      let _new = this.getSumByKey("sell", 0, 7);
      let _old = this.getSumByKey("sell", 7, 7);
      if (_old === 0) _old = 0.001;
      return (100 * (_new - _old)) / _old;
    },
    all_views_grow_week() {
      let _new = this.getSumByKey("views", 0, 7);
      let _old = this.getSumByKey("views", 7, 7);
      if (_old === 0) _old = 0.001;
      return (100 * (_new - _old)) / _old;
    },
  },
  methods: {
    getSumByKey(key, offset = null, days = null) {
      let start = null;
      let end = null;

      if (offset != null && days != null) {
        start = offset + days;
        end = offset;
      }

      // console.log('start',DateConverter.GetStartOfDateBefore(start),'end',DateConverter.GetStartOfDateBefore(end))

      return this.timeSeries.totalOf(
        key,
        DateConverter.GetStartOfDateBefore(start),
        DateConverter.GetEndOfDateBefore(end),
      );
    },
  },
  created() {},
  mounted() {},
  beforeUnmount() {},
};
</script>

<style lang="scss" scoped>
.b-product-sales-modern {
  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin: -6px 0 8px;
    font-size: 12px;
    line-height: 19px;
    > span {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }
    i {
      width: 8px;
      height: 8px;
      border-radius: 2px;
      margin-inline-end: 2px;
    }
    b {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      margin-inline-start: 4px;
    }
  }
  &__panel {
    position: relative;
    min-width: 0;
  }
  &__panel-label {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 16px;
  }
}
h6 {
  font-size: 1.5rem;
  font-weight: 400;
}
</style>
