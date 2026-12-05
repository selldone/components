<template>
  <figure v-if="scope" class="sd-modern-widget b-product-inventory-activity text-start" :aria-labelledby="`inventory-activity-${$.uid}`" :aria-busy="busy">
    <figcaption class="b-product-inventory-activity__header">
      <div>
        <h3 :id="`inventory-activity-${$.uid}`" class="sd-modern-title-text">{{ $t('product_inventory_activity.title') }}</h3>
        <p class="sd-modern-subtitle">{{ $t('product_inventory_activity.description') }}</p>
      </div>
      <p v-if="report?.available && report.complete && totalChanges" class="b-product-inventory-activity__total">
        {{ $t('product_inventory_activity.total', { count: $n(totalChanges) }, totalChanges) }}
      </p>
    </figcaption>

    <p v-if="busy && !report" role="status" class="sd-modern-subtitle mt-3">{{ $t('product_inventory_activity.loading') }}</p>
    <div v-if="failed" class="b-product-inventory-activity__retry">
      <p role="status" class="sd-modern-subtitle">{{ $t('product_inventory_activity.error') }}</p>
      <v-btn class="sd-modern-button" variant="text" :disabled="busy" @click="load">{{ $t('product_inventory_activity.retry') }}</v-btn>
    </div>

    <template v-if="report">
      <p v-if="!report.available" class="sd-modern-subtitle mt-3" role="status">{{ $t('product_inventory_activity.unavailable') }}</p>
      <p v-else-if="!report.complete" class="sd-modern-subtitle mt-3" role="status">{{ $t('product_inventory_activity.incomplete') }}</p>
      <template v-else>
        <p v-if="!totalChanges" class="sd-modern-subtitle mt-3" role="status">{{ $t('product_inventory_activity.empty') }}</p>
        <u-chart-bar
          v-else
          class="b-product-inventory-activity__chart mt-3"
          :dataset="dataset"
          :labels="[$t('product_inventory_activity.changes')]"
          :colors="['rgb(var(--v-theme-primary))']"
          :start-date="startDate"
          :end-date="endDate"
          :height="84"
          :show-title="false"
          fit
          hide-dates
        />
        <p class="sd-modern-subtitle mt-2">{{ period }}</p>
        <p v-if="report.own_only" class="sd-modern-subtitle">{{ $t('product_inventory_activity.own_only') }}</p>
      </template>
    </template>
  </figure>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import UChartBar from '../../../../../ui/chart/bar/UChartBar.vue';
import DateMixin from '../../../../../mixin/date/DateMixin';

interface InventoryReport {
  days: { date: string; count: number }[];
  available: boolean;
  complete: boolean;
  own_only: boolean;
}

export default defineComponent({
  name: 'BProductInventoryActivity',
  components: { UChartBar },
  mixins: [DateMixin],
  props: {
    shop: Object,
    product: Object,
    refreshKey: { type: Number, default: 0 },
  },
  data: () => ({
    report: null as InventoryReport | null,
    request: null as AbortController | null,
    busy: false,
    failed: false,
  }),
  computed: {
    scope() {
      const shopId = Number(this.shop?.id);
      const productId = Number(this.product?.id);
      const viewerId = this.$store?.getters.getUser?.id ?? '';
      return Number.isSafeInteger(shopId) && shopId > 0 && Number.isSafeInteger(productId) && productId > 0 &&
        shopId === Number(this.product?.shop_id) ? `${shopId}:${productId}:${viewerId}` : null;
    },
    dataset() { return this.report?.days.map(day => [day.count]) ?? []; },
    totalChanges() { return this.report?.days.reduce((total, day) => total + day.count, 0) ?? 0; },
    startDate() { return new Date(`${this.report?.days[0]?.date}T00:00:00`); },
    endDate() { return new Date(`${this.report?.days.at(-1)?.date}T00:00:00`); },
    period() {
      const days = this.report?.days;
      if (!days?.length) return '';
      return this.$t('product_inventory_activity.period', {
        start: this.getLocalDateString(`${days[0].date}T00:00:00`),
        end: this.getLocalDateString(`${days[days.length - 1].date}T00:00:00`),
      });
    },
  },
  watch: {
    scope: {
      immediate: true,
      handler() {
        this.report = null;
        this.load();
      },
    },
    refreshKey() { this.load(); },
  },
  beforeUnmount() {
    this.request?.abort();
    this.request = null;
  },
  methods: {
    async load() {
      this.request?.abort();
      this.request = null;
      this.busy = false;
      this.failed = false;
      if (!this.scope) return;

      const scope = this.scope;
      const [shopId, productId] = scope.split(':');
      const request = new AbortController();
      this.request = request;
      this.busy = true;
      try {
        const { data } = await axios.get(`${window.API.selldone_api_url}/shops/${shopId}/products/${productId}/timeline`, {
          params: { category: 'inventory' },
          signal: request.signal,
        });
        if (this.request !== request || this.scope !== scope) return;
        const report = data.inventory_activity;
        if (typeof report?.available !== 'boolean' || typeof report?.complete !== 'boolean' || !Array.isArray(report.days) ||
          report.available && report.complete && (!report.days.length || report.days.some(day => !/^\d{4}-\d{2}-\d{2}$/.test(day?.date) ||
            !Number.isSafeInteger(day?.count) || day.count < 0))) throw new Error('Invalid inventory activity response');
        this.report = report;
      } catch (error: unknown) {
        if (this.request !== request || this.scope !== scope) return;
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403 || status === 404) {
          this.report = { days: [], available: false, complete: false, own_only: false };
        } else {
          this.failed = true;
        }
      } finally {
        if (this.request === request) {
          this.request = null;
          this.busy = false;
        }
      }
    },
  },
});
</script>

<style scoped>
.b-product-inventory-activity { min-width: 0; margin: 0; }
.b-product-inventory-activity h3 { font-size: 15px; font-weight: 600; }
.b-product-inventory-activity__header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.b-product-inventory-activity__header > div { flex: 1 1 13rem; min-inline-size: 0; }
.b-product-inventory-activity__total { margin-inline-start: auto; color: var(--sd-modern-muted); font-size: 12px; text-align: end; white-space: nowrap; }
.b-product-inventory-activity__chart { border-block-end: 1px solid var(--sd-modern-border); }
.b-product-inventory-activity__retry { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block-start: 8px; }
</style>
