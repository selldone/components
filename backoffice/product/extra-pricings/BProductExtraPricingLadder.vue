<template>
  <section
    class="b-product-price-ladder"
    :class="{ 'b-product-price-ladder--dark': currentTheme.dark }"
    :aria-labelledby="headingId"
  >
    <header class="b-product-price-ladder__header">
      <div>
        <h3 :id="headingId">{{ copy("title") }}</h3>
        <p>{{ copy(basis === "configured" ? "configured_price" : "effective_price") }}</p>
      </div>
      <div class="b-product-price-ladder__mode" role="group" :aria-label="copy('price_basis')">
        <button
          type="button"
          :aria-pressed="basis === 'configured'"
          @click="basis = 'configured'"
        >{{ copy("configured") }}</button>
        <button
          type="button"
          :aria-pressed="basis === 'effective'"
          @click="basis = 'effective'"
        >{{ copy("today") }}</button>
      </div>
    </header>

    <div v-if="tiers.length" class="b-product-price-ladder__legend">
      <span v-if="savedTiers.length"><i class="b-product-price-ladder__key-saved" aria-hidden="true" />{{ copy("saved") }}</span>
      <template v-if="draftTier">
        <span><i class="b-product-price-ladder__key-preview" aria-hidden="true" />{{ copy("after_save") }}</span>
        <span><i class="b-product-price-ladder__key-draft" aria-hidden="true" />{{ copy("draft") }}</span>
      </template>
    </div>

    <div ref="chartHost" class="b-product-price-ladder__chart">
      <svg
        v-if="tiers.length"
        class="b-product-price-ladder__plot"
        :viewBox="`0 0 ${chartWidth} 172`"
        :aria-labelledby="`${headingId}-plot ${headingId}-description`"
        preserveAspectRatio="none"
        role="img"
      >
        <title :id="`${headingId}-plot`">{{ copy(draftTier ? "chart_title" : "title") }}</title>
        <desc :id="`${headingId}-description`">{{ copy("chart_description") }} {{ axisTitle }}</desc>

        <g v-for="tick in chart.priceTicks" :key="tick.value">
          <line
            :x1="chart.left" :x2="chart.right" :y1="tick.y" :y2="tick.y"
            class="b-product-price-ladder__gridline"
          />
          <text
            :x="chart.priceLabelX" :y="tick.y + 4"
            :text-anchor="isRtl ? 'start' : 'end'"
            class="b-product-price-ladder__axis"
          >{{ tick.label }}</text>
        </g>
        <g v-if="chart.draftMark">
          <rect
            :x="chart.draftMark.left" :y="chart.top"
            :width="chart.draftMark.width" :height="chart.bottom - chart.top"
            class="b-product-price-ladder__interval"
          />
          <line
            :x1="chart.draftMark.x" :x2="chart.draftMark.x"
            :y1="chart.top" :y2="chart.bottom"
            class="b-product-price-ladder__anchor"
          />
        </g>
        <path v-if="draftTier" :d="chart.proposedPath" class="b-product-price-ladder__preview" />
        <path v-if="savedTiers.length" :d="chart.savedPath" class="b-product-price-ladder__saved" />
        <circle
          v-for="point in chart.savedPoints" :key="point.key"
          :cx="point.x" :cy="point.y" :r="point.key === savedSelection ? 4.5 : 2.5"
          :class="{ 'b-product-price-ladder__point--selected': point.key === savedSelection }"
          class="b-product-price-ladder__point"
        />
        <rect
          v-if="chart.draftMark"
          :x="chart.draftMark.x - 4" :y="chart.draftMark.y - 4"
          :transform="`rotate(45 ${chart.draftMark.x} ${chart.draftMark.y})`"
          width="8" height="8" class="b-product-price-ladder__diamond"
        />
        <g v-for="tick in chart.quantityTicks" :key="tick.value">
          <line
            :x1="tick.x" :x2="tick.x" :y1="chart.bottom" :y2="chart.bottom + 4"
            class="b-product-price-ladder__gridline"
          />
          <text
            :x="tick.x" y="166" text-anchor="middle" class="b-product-price-ladder__axis"
          >{{ tick.label }}</text>
        </g>
        <line
          v-for="mark in chart.occupiedMarks" :key="mark.value"
          :x1="mark.x" :x2="mark.x" :y1="chart.bottom - 5" :y2="chart.bottom"
          class="b-product-price-ladder__occupied"
        >
          <title>{{ copy("threshold", { quantity: quantities.format(mark.value), unit }) }}</title>
        </line>
      </svg>
      <div
        v-if="draftTier && chart.draftMark && !disabled"
        :aria-describedby="`${headingId}-move-help`"
        :aria-label="copy('move_threshold')"
        :aria-valuemin="minimumThreshold"
        :aria-valuemax="maximumThreshold"
        :aria-valuenow="draftTier.min"
        :aria-valuetext="threshold(draftTier)"
        :class="{ 'b-product-price-ladder__handle--dragging': drag }"
        :style="{ left: `${100 * chart.draftMark.x / chartWidth}%`, top: `${chart.draftMark.y}px` }"
        class="b-product-price-ladder__handle"
        role="slider"
        tabindex="0"
        @focus="lockAxis"
        @blur="releaseAxis"
        @keydown="handleThresholdKey"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @pointerup="finishDrag"
        @pointercancel="cancelDrag"
        @lostpointercapture="cancelDrag"
      />
    </div>
    <p v-if="!tiers.length">{{ copy("empty") }}</p>
    <template v-else>
      <p class="b-product-price-ladder__axis-title">{{ axisTitle }}</p>
      <p v-if="draftTier && !disabled" :id="`${headingId}-move-help`" class="b-product-price-ladder__move-help">
        {{ copy("move_help") }}
      </p>
      <div class="b-product-price-ladder__tiers" role="group" :aria-label="copy('tier_list')">
        <button
          v-for="tier in tiers"
          :key="tier.key"
          type="button"
          :aria-label="rowLabel(tier)"
          :aria-pressed="tier.key === selectedKey"
          :class="{ 'b-product-price-ladder__tier--draft': tier.key === 'draft' }"
          @click="selectedKey = tier.key"
        >
          <span>{{ tier.key === "draft" ? copy("draft") + " " : "" }}{{ threshold(tier, "") }}</span>
          <strong><bdi>{{ priceLabel(tier[basis]) }}</bdi></strong>
        </button>
      </div>
      <div class="b-product-price-ladder__inspection" role="status">
        <template v-if="selectedTier">
          <span v-if="selectedTier.key === 'draft' && editedTier">
            {{ copy("saved") }} {{ rowLabel(editedTier) }}
          </span>
          <strong>{{ rowLabel(selectedTier) }}</strong>
          <span v-if="applicability">{{ applicability }}</span>
          <span v-if="selectedTier.discountState">
            {{ t(workspace + "period_" + selectedTier.discountState) }}
          </span>
        </template>
        <span v-else>{{ copy("invalid_draft") }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { useRtl, useTheme } from "vuetify";
import { useI18n } from "vue-i18n";
import { Currency } from "@selldone/core-js/enums/payment/Currency";

type LadderTier = {
  key: string;
  min: number;
  configured: number;
  effective: number;
  discountState?: "scheduled" | "active" | "ended";
};

const props = defineProps<{
  savedTiers: LadderTier[];
  draftTier: LadderTier | null;
  editingKey: string | null;
  reservedMinimums: number[];
  disabled?: boolean;
  currency: string;
  unit: string;
}>();
const emit = defineEmits<{ "update:minimum": [minimum: number] }>();

const { locale, t } = useI18n({ useScope: "global" });
const { isRtl } = useRtl();
const { current: currentTheme } = useTheme();
const workspace = "add_product.pricing.workspace.";
const copy = (key: string, values: Record<string, string> = {}) =>
  t(workspace + "ladder." + key, values);
const headingId = useId();
const basis = ref<"configured" | "effective">("configured");
const selectedKey = ref("draft");
const chartHost = ref<HTMLElement>();
const chartWidth = ref(460);
const lockedLog = ref<number | null>(null);
const drag = shallowRef<{
  pointer: number;
  handle: HTMLElement;
  startX: number;
  lastX: number;
  startingMinimum: number;
  lastMinimum: number;
  logPerPixel: number;
  direction: number;
} | null>(null);
let observer: ResizeObserver | undefined;

onMounted(() => {
  const host = chartHost.value;
  if (!host) return;
  const measure = () => {
    chartWidth.value = Math.max(160, Math.round(host.clientWidth));
  };
  measure();
  observer = new ResizeObserver(measure);
  observer.observe(host);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  stopDrag();
});

const proposed = computed(() => {
  if (!props.draftTier) return [];
  return [
    ...props.savedTiers.filter(tier => tier.key !== props.editingKey),
    props.draftTier,
  ].sort((a, b) => a.min - b.min);
});
const tiers = computed(() => {
  if (!props.draftTier) return props.savedTiers;
  return [...props.savedTiers, props.draftTier].sort((a, b) => a.min - b.min);
});
const editedTier = computed(() => props.savedTiers.find(tier => tier.key === props.editingKey));
const selectedTier = computed(() => tiers.value.find(tier => tier.key === selectedKey.value));
const savedSelection = computed(() => selectedKey.value === "draft" ? props.editingKey : selectedKey.value);
const axisTitle = computed(() => copy("quantity_axis", { unit: props.unit }));
const minimumThreshold = 2;
const reserved = computed(() => new Set(
  (props.reservedMinimums ?? []).filter(min => Number.isSafeInteger(min) && min >= minimumThreshold),
));
const maximumThreshold = computed(() => Math.min(Number.MAX_SAFE_INTEGER, Math.floor(10 ** chart.value.maxLog)));

watch(() => !!props.draftTier && !props.disabled, enabled => {
  if (enabled) return;
  stopDrag();
  lockedLog.value = null;
});

function lockAxis() {
  lockedLog.value ??= chart.value.maxLog;
}

function releaseAxis() {
  if (!drag.value) lockedLog.value = null;
}

function nextFreeMinimum(min: number, direction: number) {
  const max = maximumThreshold.value;
  while (min >= minimumThreshold && min <= max && reserved.value.has(min)) {
    min += direction;
  }
  return min >= minimumThreshold && min <= max ? min : null;
}

function handleThresholdKey(event: KeyboardEvent) {
  const tier = props.draftTier;
  if (!tier || props.disabled) return;
  if (event.key === "Escape" && drag.value) {
    event.preventDefault();
    event.stopPropagation();
    stopDrag(true);
    return;
  }
  if (drag.value) return;

  const steps: Record<string, number> = {
    ArrowUp: 1,
    ArrowDown: -1,
    ArrowLeft: isRtl.value ? 1 : -1,
    ArrowRight: isRtl.value ? -1 : 1,
  };
  let minimum: number | null;
  if (event.key === "Home") minimum = nextFreeMinimum(minimumThreshold, 1);
  else if (event.key === "End") minimum = nextFreeMinimum(maximumThreshold.value, -1);
  else if (Object.hasOwn(steps, event.key)) {
    const direction = steps[event.key];
    minimum = nextFreeMinimum(tier.min + direction, direction);
  } else return;

  event.preventDefault();
  event.stopPropagation();
  selectedKey.value = "draft";
  if (minimum !== null && minimum !== tier.min) emit("update:minimum", minimum);
}

function startDrag(event: PointerEvent) {
  const tier = props.draftTier;
  const host = chartHost.value;
  if (!tier || !host || props.disabled || drag.value || event.button !== 0 || !event.isPrimary) return;
  const { left, right, maxLog } = chart.value;
  const plotWidth = (right - left) / chartWidth.value * host.getBoundingClientRect().width;
  if (plotWidth <= 0) return;

  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  handle.focus({ preventScroll: true });
  lockAxis();
  selectedKey.value = "draft";
  handle.setPointerCapture(event.pointerId);
  drag.value = {
    pointer: event.pointerId,
    handle,
    startX: event.clientX,
    lastX: event.clientX,
    startingMinimum: tier.min,
    lastMinimum: tier.min,
    logPerPixel: (isRtl.value ? -1 : 1) * maxLog / plotWidth,
    direction: 0,
  };
}

function moveDrag(event: PointerEvent) {
  const gesture = drag.value;
  if (!gesture || props.disabled || !props.draftTier || gesture.pointer !== event.pointerId) return;
  const delta = event.clientX - gesture.startX;
  const pointed = 10 ** (Math.log10(gesture.startingMinimum) + delta * gesture.logPerPixel);
  const rounded = Math.round(Math.max(minimumThreshold, Math.min(maximumThreshold.value, pointed)));
  const low = nextFreeMinimum(rounded, -1);
  const high = nextFreeMinimum(rounded, 1);
  const direction = (event.clientX - gesture.lastX) * gesture.logPerPixel;
  gesture.lastX = event.clientX;
  if (direction) gesture.direction = direction;
  let minimum = low ?? high;
  if (low !== null && high !== null && low !== high) {
    const lowDistance = pointed - low;
    const highDistance = high - pointed;
    // At an occupied threshold, break an even tie in the direction of travel.
    const tie = Math.abs(lowDistance - highDistance) < 1e-8;
    if (tie ? gesture.direction > 0 : highDistance < lowDistance) minimum = high;
  }
  if (minimum === null || minimum === gesture.lastMinimum) return;
  gesture.lastMinimum = minimum;
  emit("update:minimum", minimum);
}

function finishDrag(event: PointerEvent) {
  if (drag.value?.pointer !== event.pointerId) return;
  moveDrag(event);
  stopDrag();
}

function cancelDrag(event: PointerEvent) {
  if (drag.value?.pointer === event.pointerId) stopDrag(true);
}

function stopDrag(restore = false) {
  const gesture = drag.value;
  if (!gesture) return;
  drag.value = null;
  if (gesture.handle.hasPointerCapture(gesture.pointer)) {
    gesture.handle.releasePointerCapture(gesture.pointer);
  }
  if (restore && !props.disabled && props.draftTier && gesture.lastMinimum !== gesture.startingMinimum) {
    emit("update:minimum", gesture.startingMinimum);
  }
  if (!gesture.handle.matches(":focus")) releaseAxis();
}

const currencyDigits = computed(() => Currency[props.currency]?.floats ?? 2);
const isoCurrency = computed(() => /^[a-z]{3}$/i.test(props.currency));
const exactPrice = computed(() => new Intl.NumberFormat(locale.value, {
  ...(isoCurrency.value ? { style: "currency", currency: props.currency } : {}),
  minimumFractionDigits: currencyDigits.value,
  maximumFractionDigits: currencyDigits.value,
}));
const axisPrice = computed(() => new Intl.NumberFormat(locale.value, {
  ...(isoCurrency.value ? { style: "currency", currency: props.currency } : {}),
  notation: "compact",
  maximumFractionDigits: currencyDigits.value,
}));
const quantities = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }));
const tickQuantities = computed(() => new Intl.NumberFormat(locale.value, { notation: "compact", maximumFractionDigits: 1 }));

function priceLabel(amount: number, axis = false) {
  const amountText = (axis ? axisPrice : exactPrice).value.format(amount);
  return isoCurrency.value ? amountText : `${amountText} ${props.currency}`.trim();
}

function threshold(tier: LadderTier, unit = props.unit) {
  return tier.key === "base"
    ? copy("base")
    : copy("threshold", { quantity: quantities.value.format(tier.min), unit }).trim();
}

function rowLabel(tier: LadderTier) {
  const quantity = threshold(tier);
  return copy("tier_label", {
    quantity: tier.key === "draft" ? `${copy("draft")} ${quantity}` : quantity,
    price: priceLabel(tier[basis.value]),
  });
}

const applicability = computed(() => {
  const tier = selectedTier.value;
  if (!tier) return "";
  const curve = tier.key === "draft" ? proposed.value : props.savedTiers;
  const next = curve[curve.indexOf(tier) + 1];
  const unit = props.unit;
  const min = quantities.value.format(tier.min);
  if (tier.key === "base") {
    return next ? copy("below", { quantity: quantities.value.format(next.min), unit }) : "";
  }
  return next
    ? copy("range", { min, max: quantities.value.format(next.min), unit })
    : copy("above", { quantity: min, unit });
});

const chart = computed(() => {
  const top = 9;
  const bottom = 148;
  const values = tiers.value.map(tier => tier[basis.value]);
  const lowest = Math.min(0, ...values);
  const currencyUnit = 10 ** -currencyDigits.value;
  const highest = Math.max(currencyUnit, ...values);
  const interval = Math.max(currencyUnit, (highest - lowest) / 4);
  const magnitude = 10 ** Math.floor(Math.log10(interval));
  const step = ([1, 2, 5, 10].find(factor => factor * magnitude >= interval) ?? 10) * magnitude;
  const lowTick = Math.floor(lowest / step);
  const highTick = Math.ceil(highest / step);
  const y = (price: number) => bottom - (price / step - lowTick) / (highTick - lowTick) * (bottom - top);
  const priceTicks = Array.from({ length: highTick - lowTick + 1 }, (_, index) => {
    const value = (lowTick + index) * step;
    return { value, y: y(value), label: priceLabel(value, true) };
  });

  const labelGutter = Math.min(chartWidth.value - 58, Math.max(39, ...priceTicks.map(tick => tick.label.length * 6 + 8)));
  const left = isRtl.value ? 18 : labelGutter;
  const right = chartWidth.value - (isRtl.value ? labelGutter : 18);
  const priceLabelX = isRtl.value ? right + 6 : left - 6;
  const maxQuantity = Math.max(1, ...tiers.value.map(tier => tier.min));
  // The base is a sentinel at the beginning of the log scale, where quantity is one.
  const maxLog = lockedLog.value ?? Math.max(0.45, Math.log10(maxQuantity) + 0.22);
  const x = (quantity: number) => {
    const distance = Math.log10(Math.max(1, quantity)) / maxLog * (right - left);
    return isRtl.value ? right - distance : left + distance;
  };
  const lastX = isRtl.value ? left : right;
  const maxPower = Math.floor(maxLog);
  const powerStep = Math.max(1, Math.ceil(maxPower / Math.max(1, Math.floor((right - left) / 60) - 1)));
  const candidates = maxPower
    ? Array.from({ length: Math.floor(maxPower / powerStep) + 1 }, (_, index) => 10 ** (index * powerStep))
    : [1, 2, 5];
  const quantityTicks = candidates.filter(value => Math.log10(value) <= maxLog)
    .map(value => ({ value, x: x(value), label: tickQuantities.value.format(value) }));
  const occupiedMarks = props.draftTier && !props.disabled
    ? [...reserved.value].filter(value => Math.log10(value) <= maxLog).map(value => ({ value, x: x(value) }))
    : [];

  function curvePath(rows: LadderTier[]) {
    if (!rows.length) return "";
    const path = rows.map((tier, index) => {
      const pointX = x(tier.min);
      const pointY = y(tier[basis.value]);
      return index ? `H ${pointX} V ${pointY}` : `M ${pointX} ${pointY}`;
    });
    return `${path.join(" ")} H ${lastX}`;
  }

  let draftMark: { x: number; y: number; left: number; width: number } | null = null;
  if (props.draftTier) {
    const next = proposed.value[proposed.value.indexOf(props.draftTier) + 1];
    const start = x(props.draftTier.min);
    const end = next ? x(next.min) : lastX;
    draftMark = {
      x: start,
      y: y(props.draftTier[basis.value]),
      left: Math.min(start, end),
      width: Math.abs(end - start),
    };
  }

  return {
    top, bottom, left, right, priceLabelX, priceTicks, quantityTicks, occupiedMarks, draftMark, maxLog,
    savedPath: curvePath(props.savedTiers),
    proposedPath: curvePath(proposed.value),
    savedPoints: props.savedTiers.map(tier => ({ key: tier.key, x: x(tier.min), y: y(tier[basis.value]) })),
  };
});
</script>

<style lang="scss" scoped>
.b-product-price-ladder {
  --ladder-ink: rgb(var(--v-theme-on-surface));
  --ladder-muted: rgba(var(--v-theme-on-surface), .68);
  --ladder-border: rgba(var(--v-theme-on-surface), .13);
  --ladder-grid: rgba(var(--v-theme-on-surface), .11);
  --ladder-inset: #f8f9fb;
  --ladder-surface: rgb(var(--v-theme-surface));
  --ladder-draft: rgb(var(--v-theme-primary));
  --ladder-tint: #eaf2fe;
  min-inline-size: 0;
  padding: 15px clamp(10px, 2.4%, 16px) 12px;
  border: 1px solid var(--ladder-border);
  border-radius: 13px;
  color: var(--ladder-ink);
  background: var(--ladder-inset);
  text-align: start;
  font-variant-numeric: tabular-nums;

  &--dark {
    --ladder-inset: #191b1e;
    --ladder-tint: #243858;
  }

  h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    line-height: 1.3;
  }

  p {
    margin: 0;
    color: var(--ladder-muted);
    font-size: 12px;
    line-height: 1.45;
  }

  button {
    border-radius: 7px;
    text-align: start;

    &:focus-visible {
      outline: 2px solid var(--ladder-draft);
      outline-offset: 2px;
    }
  }

  &__header, &__legend, &__inspection {
    display: flex;
    flex-wrap: wrap;
  }

  &__header {
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__mode {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--ladder-border);
    border-radius: 8px;

    button {
      padding: 5px 8px;
      color: var(--ladder-muted);
      font-size: 11px;

      &[aria-pressed="true"] {
        color: var(--ladder-ink);
        background: var(--ladder-surface);
        box-shadow: 0 1px 3px var(--ladder-border);
      }
    }
  }

  &__legend {
    gap: 2px 13px;
    margin-block: 10px 2px;
    color: var(--ladder-muted);
    font-size: 11px;

    span {
      display: inline-flex;
      gap: 5px;
      align-items: center;
    }

    i {
      inline-size: 12px;
      border-block-start: 2px solid var(--ladder-draft);
    }

    .b-product-price-ladder__key-saved {
      border-block-start: 2px dashed var(--ladder-muted);
    }

    .b-product-price-ladder__key-draft {
      inline-size: 7px;
      block-size: 7px;
      margin-inline: 2px;
      border: 1.5px solid var(--ladder-draft);
      transform: rotate(45deg);
    }
  }

  &__plot {
    display: block;
    inline-size: 100%;
    block-size: 172px;
    direction: ltr; // Numeric coordinates are reflected for RTL before rendering.
  }

  &__chart {
    position: relative;
  }

  &__handle {
    position: absolute;
    inline-size: 44px;
    block-size: 44px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    cursor: grab;
    touch-action: pan-y;
    user-select: none;

    &:focus-visible {
      outline: 2px solid var(--ladder-draft);
      outline-offset: -2px;
    }

    &--dragging {
      cursor: grabbing;
    }
  }

  &__axis {
    fill: var(--ladder-muted);
    font-size: 11px;
  }

  & &__axis-title {
    font-size: 11px;
    text-align: center;
  }

  & &__move-help {
    margin-block-start: 4px;
    font-size: 11px;
  }

  &__gridline {
    stroke: var(--ladder-grid);
  }

  &__occupied {
    stroke: var(--ladder-muted);
    stroke-width: 1.5;
  }

  &__saved, &__preview, &__anchor {
    fill: none;
  }

  &__saved {
    stroke: var(--ladder-muted);
    stroke-width: 1.65;
    stroke-dasharray: 4 4;
  }

  &__preview {
    stroke: var(--ladder-draft);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  &__interval {
    fill: var(--ladder-tint);
  }

  &__anchor {
    stroke: var(--ladder-draft);
    stroke-dasharray: 2 3;
  }

  &__diamond, &__point {
    fill: var(--ladder-surface);
  }

  &__diamond {
    stroke: var(--ladder-draft);
    stroke-width: 2;
  }

  &__point {
    stroke: var(--ladder-muted);
    stroke-width: 1.35;

    &--selected {
      stroke: var(--ladder-ink);
      stroke-width: 2;
    }
  }

  &__tiers {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
    gap: 4px;
    margin-block: 11px 8px;

    button {
      display: grid;
      align-content: center;
      min-inline-size: 0;
      min-block-size: 44px;
      padding: 4px 6px;
      border: 1px solid transparent;
      overflow-wrap: anywhere;
      line-height: 1.4;

      > span {
        color: var(--ladder-muted);
        font-size: 11px;
      }

      strong {
        font-size: 12px;
        font-weight: 650;
      }

      &[aria-pressed="true"] {
        border-color: var(--ladder-border);
        background: var(--ladder-surface);
      }

      &:hover, &.b-product-price-ladder__tier--draft {
        background: var(--ladder-tint);
      }
    }
  }

  &__inspection {
    gap: 2px 12px;
    align-items: baseline;
    padding-block-start: 8px;
    border-block-start: 1px solid var(--ladder-border);
    color: var(--ladder-muted);
    font-size: 11px;

    strong {
      color: var(--ladder-ink);
      font-weight: 650;
    }
  }

  @media (pointer: coarse) {
    &__mode button {
      min-block-size: 44px;
    }
  }
}
</style>
