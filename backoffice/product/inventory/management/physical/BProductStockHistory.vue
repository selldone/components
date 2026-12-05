<template>
  <figure class="b-product-stock-history text-start" :aria-labelledby="titleId">
    <figcaption class="b-product-stock-history__heading">
      <div>
        <h3 :id="titleId">{{ $t('add_product.inventory_modern.stock_history.title') }}</h3>
        <p>
          {{ $t('add_product.inventory_modern.stock_history.description') }}
          <template v-if="unit"> · {{ $t('add_product.inventory_modern.stock_history.unit', { unit }) }}</template>
        </p>
      </div>
      <div v-if="chart?.netChange != null" class="b-product-stock-history__net">
        <span>{{ $t('add_product.inventory_modern.stock_history.net_change') }}</span>
        <bdi>{{ $n(chart.netChange, changeFormat) }}</bdi>
      </div>
    </figcaption>

    <u-chart-placeholder
      v-if="!chart"
      kind="stream"
      :title="$t('add_product.inventory_modern.stock_history.no_history')"
    />

    <template v-if="axis && (chart || movementChart)">
      <div class="b-product-stock-history__chart">
        <div v-if="chart" class="b-product-stock-history__labels">
          <div
            v-for="guide in chart.guides"
            :key="guide.count"
            class="b-product-stock-history__label"
            :style="{ insetBlockStart: guide.labelY + '%' }"
          >
            <span>{{ guide.labels.map(label => $t(label)).join(' · ') }}</span>
            <bdi>{{ $n(guide.count, countFormat) }}</bdi>
          </div>
        </div>

        <svg
          v-if="chart"
          class="b-product-stock-history__leaders b-product-stock-history__directional"
          viewBox="0 0 16 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <line
            v-for="guide in chart.guides"
            :key="guide.count"
            x1="0"
            x2="16"
            :y1="guide.labelY"
            :y2="guide.y"
          />
        </svg>

        <div class="b-product-stock-history__body">
          <div
            v-if="chart"
            class="b-product-stock-history__plot"
            @pointermove="examinePoint"
            @pointerleave="examinedDay = null"
            @click="pickPoint"
          >
            <svg
              class="b-product-stock-history__drawing b-product-stock-history__directional"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <line
                v-for="guide in chart.guides"
                :key="guide.count"
                x1="0"
                x2="100"
                :y1="guide.y"
                :y2="guide.y"
                class="b-product-stock-history__guide"
              />
              <line
                v-if="activePoint"
                :x1="activePoint.x"
                :x2="activePoint.x"
                :y1="activePoint.y"
                y2="100"
                class="b-product-stock-history__selection-line"
              />
              <line
                v-for="segment in chart.segments"
                :key="segment.to.day"
                :x1="segment.from.x"
                :x2="segment.to.x"
                :y1="segment.from.y"
                :y2="segment.to.y"
                class="b-product-stock-history__line"
              />
            </svg>

            <button
              v-for="(point, index) in chart.points"
              :key="point.day"
              type="button"
              class="b-product-stock-history__point b-product-stock-history__align"
              :class="{ 'b-product-stock-history__point--active': activePoint?.day === point.day }"
              :style="{ insetInlineStart: point.x + '%', insetBlockStart: point.y + '%' }"
              :aria-label="[
                $t('add_product.inventory_modern.stock_history.recorded_count', {
                  date: dateLabel(point.day), count: formatters().count.format(point.count),
                }),
                point.change === null ? '' : $t('add_product.inventory_modern.stock_history.change', { change: formatters().change.format(point.change) }),
                point.previousDay === null ? '' : $t('add_product.inventory_modern.stock_history.since', { date: dateLabel(point.previousDay) }),
              ].filter(Boolean).join(' · ')"
              :aria-pressed="selectedPoint?.day === point.day"
              :tabindex="selectedPoint?.day === point.day ? 0 : -1"
              @focus="selectPoint(point.day)"
              @click.stop="selectPoint(point.day)"
              @keydown="navigatePoints($event, index)"
            />

            <bdi
              v-if="activePoint?.change != null"
              class="b-product-stock-history__change b-product-stock-history__align"
              :style="{
                insetInlineStart: 'clamp(34px, ' + activePoint.x + '%, calc(100% - 34px))',
                insetBlockStart: activePoint.y + '%',
              }"
              :class="{ 'b-product-stock-history__change--below': activePoint.y < 39 }"
              aria-hidden="true"
            >{{ $n(activePoint.change, changeFormat) }}</bdi>
          </div>

          <div
            v-if="movementChart"
            class="b-product-stock-history__movement-plot"
            role="group"
            :aria-labelledby="movementsId"
            @pointermove="examineMovement"
            @pointerleave="examinedMovementDay = null"
            @click="pickMovement"
          >
            <svg
              class="b-product-stock-history__movement-drawing b-product-stock-history__directional"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <line x1="0" x2="100" y1="50" y2="50" class="b-product-stock-history__guide" />
              <line
                v-if="activeMovement"
                :x1="activeMovement.x"
                :x2="activeMovement.x"
                y1="0"
                y2="100"
                class="b-product-stock-history__selection-line"
              />
              <rect
                v-for="bar in movementChart.bars"
                :key="bar.key"
                :x="bar.x"
                :y="bar.y"
                :width="bar.width"
                :height="bar.height"
                :class="'b-product-stock-history__movement--' + bar.series"
              />
            </svg>
            <button
              v-for="(movement, index) in movementChart.points"
              :key="movement.day"
              type="button"
              class="b-product-stock-history__movement-point"
              :style="{ insetInlineStart: movement.x + '%' }"
              :aria-label="[dateLabel(movement.day), ...movementSeries.map(({ key, label }) =>
                $t(label) + ' · ' + $t('add_product.inventory_modern.stock_history.movements_amounts', {
                  added: formatters().count.format(movement[key].added),
                  removed: formatters().count.format(movement[key].removed),
                }),
              )].join(' · ')"
              :aria-pressed="selectedMovement?.day === movement.day"
              :tabindex="selectedMovement?.day === movement.day ? 0 : -1"
              @focus="selectMovement(movement.day)"
              @click.stop="selectMovement(movement.day)"
              @keydown="navigatePoints($event, index)"
            />
          </div>

          <div class="b-product-stock-history__dates" aria-hidden="true">
            <span
              v-for="day in axis.ticks"
              :key="day"
              class="b-product-stock-history__date"
            >{{ dateLabel(day) }}</span>
          </div>
        </div>
      </div>

      <p v-if="activePoint" class="b-product-stock-history__detail" role="status">
        {{ $t('add_product.inventory_modern.stock_history.recorded_count', {
          date: dateLabel(activePoint.day), count: $n(activePoint.count, countFormat),
        }) }}
        <span v-if="activePoint.change !== null && activePoint.previousDay !== null">
          {{ $t('add_product.inventory_modern.stock_history.change', { change: $n(activePoint.change, changeFormat) }) }}
          {{ $t('add_product.inventory_modern.stock_history.since', { date: dateLabel(activePoint.previousDay) }) }}
        </span>
      </p>

      <div v-if="movementChart && activeMovement" class="b-product-stock-history__movements">
        <div class="b-product-stock-history__movement-heading">
          <strong :id="movementsId">{{ $t('add_product.inventory_modern.stock_history.movements_title') }}</strong>
          <span>
            {{ $t('add_product.inventory_modern.stock_history.movements_coverage', {
              start: dateLabel(movementChart.start), end: dateLabel(movementChart.end),
            }) }}
          </span>
        </div>
        <div class="b-product-stock-history__movement-detail" role="status">
          <strong>{{ dateLabel(activeMovement.day) }}</strong>
          <span v-for="{ key, label } in movementSeries" :key="key">
            <i :class="'b-product-stock-history__movement--' + key" aria-hidden="true" />
            {{ $t(label) }}
            <span class="b-product-stock-history__movement-amounts">
              {{ $t('add_product.inventory_modern.stock_history.movements_amounts', {
                added: $n(activeMovement[key].added, countFormat),
                removed: $n(activeMovement[key].removed, countFormat),
              }) }}
            </span>
          </span>
        </div>
      </div>
    </template>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { DateConverter } from '@selldone/core-js/helper/date/DateConverter';
import type { TimeSeries } from '@selldone/core-js/timeserie/TimeSeries';
import UChartPlaceholder from '../../../../../ui/chart/placeholder/UChartPlaceholder.vue';

interface StockMovements {
  start_date: string;
  end_date: string;
  days: {
    date: string;
    orders_in: number;
    orders_out: number;
    edits_in: number;
    edits_out: number;
  }[];
  available: boolean;
  complete: boolean;
}

const props = withDefaults(defineProps<{
  timeSeries: Pick<TimeSeries, 'raw_data' | 'startDate' | 'endDate'>;
  fractionDigits?: number;
  unit?: string;
  movements?: StockMovements | null;
}>(), { fractionDigits: 0 });

const titleId = `product-stock-history-${useId()}`;
const movementsId = `${titleId}-movements`;
const selectedDay = ref<number | null>(null);
const examinedDay = ref<number | null>(null);
const selectedMovementDay = ref<number | null>(null);
const examinedMovementDay = ref<number | null>(null);
const countFormat = computed(() => ({ maximumFractionDigits: props.fractionDigits }));
const changeFormat = computed(() => ({ ...countFormat.value, signDisplay: 'exceptZero' as const }));
const dayMs = 86_400_000;
let cachedFormatters: { key: string; date: Intl.DateTimeFormat; count: Intl.NumberFormat; change: Intl.NumberFormat } | undefined;

function calendarDay(date: Date) {
  // The range chooser supplies local dates, whereas the snapshots are UTC-day buckets.
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
}

function formatters() {
  const language = globalThis.window?.$language;
  const locale = language?.full_locale;
  const calendar = language?.calendar?.calendar ?? 'gregory';
  const key = `${locale}/${calendar}/${props.fractionDigits}`;
  if (cachedFormatters?.key !== key) {
    cachedFormatters = {
      key,
      date: new Intl.DateTimeFormat(locale, { calendar, timeZone: 'UTC', month: 'short', day: 'numeric' }),
      count: new Intl.NumberFormat(locale, countFormat.value),
      change: new Intl.NumberFormat(locale, changeFormat.value),
    };
  }
  return cachedFormatters;
}

function dateLabel(day: number) {
  return formatters().date.format(day * dayMs);
}

const axis = computed(() => {
  const start = calendarDay(props.timeSeries.startDate);
  const end = calendarDay(props.timeSeries.endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null;
  const x = (day: number) => start === end ? 50 : 4 + (day - start) / (end - start) * 92;
  const ticks = end - start > 1 ? [start, Math.floor((start + end) / 2), end] : [...new Set([start, end])];
  return { start, end, x, ticks };
});

const chart = computed(() => {
  if (!axis.value) return null;
  const { start, end, x } = axis.value;

  const counts = new Map<number, { count: number; time: number }>();
  for (const row of props.timeSeries.raw_data) {
    const date = DateConverter.convertToLocalTime(row?.created_at);
    if (!date || !Number.isFinite(date.getTime())) continue;
    const rawCount = row?.count;
    if (typeof rawCount !== 'number' && (typeof rawCount !== 'string' || !rawCount.trim())) continue;

    const count = Number(rawCount);
    const time = date.getTime();
    const day = Math.floor(time / dayMs);
    if (!Number.isFinite(count) || day < start || day > end) continue;

    const prior = counts.get(day);
    if (!prior || time >= prior.time) counts.set(day, { count, time });
  }

  const snapshots = [...counts].sort(([dayA], [dayB]) => dayA - dayB);
  if (!snapshots.length) return null;

  const quantities = snapshots.map(([, { count }]) => count);
  const baseline = quantities[0];
  const high = Math.max(...quantities);
  const low = Math.min(...quantities);
  const y = (count: number) => high === low ? 50 : 12 + (high - count) / (high - low) * 76;
  const difference = (after: number, before: number) => Number((after - before).toFixed(props.fractionDigits));

  const points = snapshots.map(([day, { count }], index) => {
    const previous = snapshots[index - 1];
    return {
      day, count, x: x(day), y: y(count),
      previousDay: previous?.[0] ?? null,
      change: previous ? difference(count, previous[1].count) : null,
    };
  });

  const levels = new Map<number, string[]>();
  const references = [
    { count: baseline, label: 'add_product.inventory_modern.stock_history.baseline' },
    { count: high, label: 'add_product.inventory_modern.stock_history.peak' },
    { count: low, label: 'add_product.inventory_modern.stock_history.low' },
  ];
  for (const { count, label } of references) {
    if (!levels.has(count)) levels.set(count, []);
    levels.get(count)!.push(label);
  }

  const guides = [...levels]
    .sort(([countA], [countB]) => countB - countA)
    .map(([count, labels]) => ({ count, labels, y: y(count), labelY: y(count) }));

  // Separate nearby legend labels without moving the dashed quantity lines.
  for (let i = 1; i < guides.length; i++) {
    guides[i].labelY = Math.max(guides[i].y, guides[i - 1].labelY + 27);
  }
  guides[guides.length - 1].labelY = Math.min(87, guides.at(-1)!.labelY);
  for (let i = guides.length - 2; i >= 0; i--) {
    guides[i].labelY = Math.min(guides[i].labelY, guides[i + 1].labelY - 27);
  }

  return {
    points,
    guides,
    segments: points.slice(1).map((to, i) => ({ from: points[i], to })),
    netChange: points.length > 1 ? difference(points.at(-1)!.count, baseline) : null,
  };
});

const movementSeries = [
  { key: 'orders', label: 'add_product.inventory_modern.stock_history.movements_orders' },
  { key: 'edits', label: 'add_product.inventory_modern.stock_history.movements_edits' },
] as const;

function utcDay(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date + 'T00:00:00Z') / dayMs : NaN;
}

const movementChart = computed(() => {
  const range = axis.value;
  const report = props.movements;
  if (!range || report?.available !== true || report.complete !== true || !Array.isArray(report.days)) return null;

  const start = Math.max(range.start, utcDay(report.start_date));
  const end = Math.min(range.end, utcDay(report.end_date));
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null;

  const points = report.days.flatMap(row => {
    const day = utcDay(row?.date);
    if (!Number.isFinite(day) || day < start || day > end) return [];
    const quantities = [row.orders_in, row.orders_out, row.edits_in, row.edits_out];
    if (quantities.some(value => !Number.isFinite(value) || value < 0) || !quantities.some(Boolean)) return [];
    return [{
      day,
      x: range.x(day),
      orders: { added: row.orders_in, removed: row.orders_out },
      edits: { added: row.edits_in, removed: row.edits_out },
    }];
  }).sort((a, b) => a.day - b.day);
  if (!points.length) return null;

  const max = Math.max(...points.flatMap(point => [point.orders.added, point.orders.removed, point.edits.added, point.edits.removed]));
  const width = Math.min(1.7, 38 / Math.max(range.end - range.start, 1));
  const bars = points.flatMap(point => movementSeries.flatMap(({ key }, index) => {
    const { added, removed } = point[key];
    const x = point.x + (index === 0 ? -1.2 : .2) * width;
    const up = added / max * 44;
    const down = removed / max * 44;
    return [
      { key: `${point.day}-${key}-in`, series: key, x, y: 50 - up, width, height: up },
      { key: `${point.day}-${key}-out`, series: key, x, y: 50, width, height: down },
    ].filter(bar => bar.height > 0);
  }));
  return { start, end, points, bars };
});

const selectedPoint = computed(() => chart.value?.points.find(point => point.day === selectedDay.value) ?? chart.value?.points.at(-1));
const activePoint = computed(() => chart.value?.points.find(point => point.day === examinedDay.value) ?? selectedPoint.value);
const selectedMovement = computed(() => movementChart.value?.points.find(point => point.day === selectedMovementDay.value) ?? movementChart.value?.points.at(-1));
const activeMovement = computed(() => movementChart.value?.points.find(point => point.day === examinedMovementDay.value) ?? selectedMovement.value);

function selectPoint(day: number) {
  selectedDay.value = day;
  examinedDay.value = null;
}

function nearestDay(event: MouseEvent, points: ReadonlyArray<{ day: number; x: number }> | undefined = chart.value?.points) {
  const plot = event.currentTarget as HTMLElement;
  const bounds = plot.getBoundingClientRect();
  if (!points?.length || !bounds.width) return null;
  const pointer = (event.clientX - bounds.left) / bounds.width * 100;
  const x = getComputedStyle(plot).direction === 'rtl' ? 100 - pointer : pointer;
  return points.reduce((closest, point) =>
    Math.abs(point.x - x) < Math.abs(closest.x - x) ? point : closest,
  ).day;
}

function examinePoint(event: PointerEvent) {
  if (event.pointerType !== 'touch') examinedDay.value = nearestDay(event);
}

function pickPoint(event: MouseEvent) {
  const day = nearestDay(event);
  if (day !== null) selectPoint(day);
}

function selectMovement(day: number) {
  selectedMovementDay.value = day;
  examinedMovementDay.value = null;
}

function examineMovement(event: PointerEvent) {
  if (event.pointerType !== 'touch' && movementChart.value) {
    examinedMovementDay.value = nearestDay(event, movementChart.value.points);
  }
}

function pickMovement(event: MouseEvent) {
  if (!movementChart.value) return;
  const day = nearestDay(event, movementChart.value.points);
  if (day !== null) selectMovement(day);
}

function navigatePoints(event: KeyboardEvent, index: number) {
  const point = event.currentTarget as HTMLButtonElement;
  const buttons = point.parentElement?.querySelectorAll('button');
  if (!buttons?.length) return;
  const forward = getComputedStyle(point).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const backward = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
  let target: number;
  switch (event.key) {
    case 'Home': target = 0; break;
    case 'End': target = buttons.length - 1; break;
    case forward: target = Math.min(index + 1, buttons.length - 1); break;
    case backward: target = Math.max(index - 1, 0); break;
    default: return;
  }
  event.preventDefault();
  buttons[target].focus();
}
</script>

<style scoped lang="scss">
.b-product-stock-history {
  --plot-height: 124px;
  --guide-ink: rgba(var(--v-theme-on-surface), .28);
  --stock-ink: rgb(var(--v-theme-primary));
  --orders-ink: rgb(var(--v-theme-success));
  --edits-ink: rgb(var(--v-theme-warning));
  --plot-surface: rgb(var(--v-theme-surface));
  --align-x: -50%;
  min-inline-size: 0;
  margin: 20px 0 0;
  padding-block-start: 16px;
  border-block-start: 1px solid var(--sd-modern-border);
  font-variant-numeric: tabular-nums;

  &:dir(rtl), .v-locale--is-rtl & { --align-x: 50%; }

  &__heading {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px 14px;
    margin-block-end: 14px;
    h3 { margin: 0 0 3px; font-size: 15px; font-weight: 600; line-height: 1.35; }
    p { margin: 0; color: var(--sd-modern-muted); font-size: 12px; line-height: 1.45; }
  }

  &__net {
    flex: none;
    text-align: end;
    span { display: block; color: var(--sd-modern-muted); font-size: 12px; }
    bdi { font-size: 20px; font-weight: 600; }
  }

  &__chart { display: grid; grid-template-columns: minmax(48px, 18%) 14px minmax(0, 1fr); align-items: start; }
  &__body { grid-column: 3; }
  &__labels { position: relative; block-size: var(--plot-height); }
  &__label {
    position: absolute;
    inset-inline: 0 4px;
    translate: 0 -50%;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 1.1;
    text-align: end;
    span, bdi { display: block; overflow-wrap: anywhere; }
    bdi { color: rgb(var(--v-theme-on-surface)); font-weight: 600; }
  }

  &__directional {
    &:dir(rtl), .v-locale--is-rtl & { transform: scaleX(-1); }
  }
  &__leaders, &__drawing { inline-size: 100%; block-size: var(--plot-height); overflow: visible; }
  &__leaders line, &__guide {
    stroke: var(--guide-ink);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  &__guide { stroke-dasharray: 4 4; }
  &__plot { position: relative; block-size: var(--plot-height); cursor: crosshair; }
  &__drawing { position: absolute; inset: 0; pointer-events: none; }
  &__line, &__selection-line {
    vector-effect: non-scaling-stroke;
    stroke: var(--stock-ink);
    stroke-width: 2;
    stroke-linecap: round;
  }
  &__selection-line { opacity: .24; stroke-width: 1; stroke-dasharray: 3 3; }
  &__align { position: absolute; translate: var(--align-x) -50%; }
  &__point {
    inline-size: min(8%, 20px);
    block-size: 20px;
    border-radius: 50%;
    cursor: inherit;
    &::before {
      content: '';
      display: block;
      margin: auto;
      inline-size: 6px;
      block-size: 6px;
      border: 1.5px solid var(--plot-surface);
      border-radius: inherit;
      background: var(--stock-ink);
    }
    &--active { z-index: 1; }
    &--active::before { inline-size: 10px; block-size: 10px; outline: 1px solid var(--stock-ink); }
    &:focus-visible { z-index: 2; outline: 2px solid var(--stock-ink); outline-offset: 1px; }
  }

  &__change {
    z-index: 3;
    translate: var(--align-x) calc(-100% - 8px);
    max-inline-size: min(50%, 64px);
    padding: 1px 5px;
    overflow: hidden;
    border: 1px solid var(--guide-ink);
    border-radius: 5px;
    background: var(--plot-surface);
    font-size: 11px;
    font-weight: 600;
    line-height: 1.45;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
    &--below { translate: var(--align-x) 8px; }
  }
  &__movement-plot {
    position: relative;
    block-size: 58px;
    margin-block-start: 5px;
    cursor: crosshair;
  }
  &__movement-drawing { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; pointer-events: none; }
  &__movement-point {
    position: absolute;
    inset-block: 0;
    inline-size: min(8%, 20px);
    translate: var(--align-x) 0;
    border-radius: 4px;
    cursor: inherit;
    &:focus-visible { z-index: 1; outline: 2px solid var(--stock-ink); outline-offset: -2px; }
  }
  &__movement--orders { color: var(--orders-ink); fill: currentColor; }
  &__movement--edits { color: var(--edits-ink); fill: currentColor; }

  &__movements { margin-block-start: 8px; font-size: 11px; }
  &__movement-heading, &__movement-detail {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  &__movement-heading { justify-content: space-between; }
  &__movement-heading > span, &__movement-amounts { color: var(--sd-modern-muted); }
  &__movement-detail {
    margin-block-start: 3px;
    > span { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 2px 6px; min-inline-size: 0; }
    i { align-self: center; inline-size: 7px; block-size: 7px; border-radius: 2px; background: currentColor; }
  }
  &__dates {
    display: flex;
    justify-content: space-between;
    gap: 4px;
    margin-block-start: 5px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 1.2;
  }
  &__date:only-child { margin-inline: auto; }
  &__date:last-child { text-align: end; }

  &__detail {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 10px;
    margin: 10px 0 0;
    font-size: 12px;
    font-weight: 600;
    span { color: var(--sd-modern-muted); font-weight: 400; }
  }
}

@container product-stock (max-width: 390px) {
  .b-product-stock-history__chart { grid-template-columns: minmax(54px, 24%) 8px minmax(0, 1fr); }
}
</style>
