<template>
  <div class="order-parcel-summary text-start">
    <s-order-shipping-package-items v-if="items.length" :items="items" :show-item-status="showItemStatus" open />
    <dl v-if="hasCost || schedule">
      <template v-if="hasCost">
        <dt>{{ $t("global.commons.shipping_cost") }}</dt>
        <dd>
          <u-price v-if="cost > 0" :amount="cost" :currency="currency" />
          <template v-else>{{ $t(cost < 0 ? "basket_page.shipping_not_pay" : "basket_page.free_shipping") }}</template>
        </dd>
      </template>
      <template v-if="schedule">
        <dt>{{ $t(deliveryInfo.type === "Pickup" ? "global.service.availability.pickup" : "basket_page.receive_time") }}</dt>
        <dd>{{ schedule }}</dd>
      </template>
    </dl>
  </div>
</template>

<script lang="ts">
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import { TimeSpans } from "@selldone/core-js/enums/logistic/TimeSpans";
import { ETA } from "@selldone/core-js/enums/logistic/ETA";
import DateMixin from "../../../mixin/date/DateMixin";
import UPrice from "../../../ui/price/UPrice.vue";
import SOrderShippingPackageItems from "./SOrderShippingPackageItems.vue";

export default {
  name: "SOrderParcelSummary",
  components: { SOrderShippingPackageItems, UPrice },
  mixins: [DateMixin],
  props: {
    items: { type: Array, required: true },
    showItemStatus: Boolean,
    cost: [Number, String],
    currency: String,
    deliveryInfo: Object,
    eta: String,
  },
  computed: {
    hasCost() {
      return this.cost != null && this.cost !== "" && Number.isFinite(Number(this.cost));
    },
    schedule() {
      const info = this.deliveryInfo;
      if (!info || this.eta === ETA.None.code) return "";
      const dateOnly = this.eta === ETA.date.code;
      const dated = dateOnly || this.eta === ETA.date_time.code;
      // Old orders have the selection but may not have a snapshot of the method's ETA mode.
      if (dated || (!this.eta && info.date && !info.custom)) {
        return info.date ? this.getLocalTimeString(info.date, false, false, dateOnly) : "";
      }
      if (info.custom) {
        const labels = [];
        if (!this.eta || this.eta === ETA.weekday.code || this.eta === ETA.weekday_timeframe.code) {
          for (const day of info.days || []) {
            if (WeekDays[day]?.name) labels.push(this.$t(WeekDays[day].name));
          }
        }
        if (!this.eta || this.eta === ETA.timeframe.code || this.eta === ETA.weekday_timeframe.code) {
          for (const span of info.time_spans || []) {
            if (TimeSpans[span]?.name) labels.push(this.$t(TimeSpans[span].name));
          }
        }
        if (!labels.length && !this.eta && info.date) return this.getLocalTimeString(info.date);
        return labels.join(" · ");
      }
      return info.custom === false ? this.$t("basket_page.no_select_time") : "";
    },
  },
};
</script>

<style scoped>
.order-parcel-summary dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px 12px;
  font-size: .875rem;
  line-height: 1.5;
}
.order-parcel-summary dt { color: rgba(var(--v-theme-on-surface), .72); }
.order-parcel-summary dd { margin: 0; text-align: end; overflow-wrap: anywhere; }
</style>
