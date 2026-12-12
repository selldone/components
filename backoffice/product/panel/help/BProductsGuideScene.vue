<template>
  <div class="b-products-help__stage sd-modern-illustration guide-scene" aria-hidden="true">
    <!-- The same sample product appears at both ends of each operation. -->
    <svg width="0" height="0" class="guide-scene__assets" focusable="false">
      <defs>
        <linearGradient :id="id + 'shell'" x1="0" y1="0" x2=".95" y2=".6">
          <stop stop-color="white" stop-opacity=".85" />
          <stop offset=".35" stop-color="white" stop-opacity=".25" />
          <stop offset=".62" stop-color="white" stop-opacity="0" />
          <stop offset="1" stop-color="black" stop-opacity=".24" />
        </linearGradient>
        <linearGradient :id="id + 'pad'" x2=".3" y2="1">
          <stop stop-color="white" stop-opacity=".3" />
          <stop offset=".32" stop-color="black" stop-opacity=".1" />
          <stop offset="1" stop-color="black" stop-opacity=".54" />
        </linearGradient>
        <radialGradient :id="id + 'shadow'">
          <stop stop-opacity=".21" /><stop offset="1" stop-opacity="0" />
        </radialGradient>
        <symbol :id="id + 'headphones'" viewBox="0 0 128 116">
          <ellipse cx="64" cy="106" rx="53" ry="7" :fill="'url(#' + id + 'shadow)'" />
          <g transform="rotate(-13 64 58)" fill="currentColor">
            <path d="M17 70V52a47 47 0 0 1 94 0v18h-9V52a38 38 0 0 0-76 0v18Z" />
            <path d="M17 70V52a47 47 0 0 1 94 0v18h-9V52a38 38 0 0 0-76 0v18Z" :fill="'url(#' + id + 'pad)'" />
            <path d="M20 45a44 44 0 0 1 88 0" fill="none" stroke="white" stroke-opacity=".46" stroke-width="2" />
            <path d="M29 36a38 38 0 0 1 70 0" fill="none" stroke="black" stroke-opacity=".22" stroke-width="4" stroke-linecap="round" />
            <g v-for="side in [0, 1]" :key="side" :transform="side ? 'translate(128 0) scale(-1 1)' : undefined">
              <g transform="rotate(-15 29 78)">
                <rect x="27" y="52" width="25" height="50" rx="12" />
                <rect x="27" y="52" width="25" height="50" rx="12" :fill="'url(#' + id + 'pad)'" />
                <path d="M44 56q6 16 0 40" fill="none" stroke="white" stroke-dasharray="1 2.5" stroke-opacity=".45" />
                <rect x="10" y="52" width="23" height="49" rx="11" />
                <rect x="10" y="52" width="23" height="49" rx="11" :fill="'url(#' + id + 'shell)'" />
                <ellipse cx="19" cy="76" rx="10" ry="19" stroke="white" stroke-opacity=".6" />
                <ellipse cx="19" cy="76" rx="10" ry="19" :fill="'url(#' + id + 'shell)'" />
                <ellipse cx="19" cy="76" rx="5.6" ry="11" stroke="white" stroke-opacity=".4" fill="none" />
              </g>
              <path d="M17 46h10v13l-2 4h-6l-2-4Z" />
              <path d="M17 46h10v13l-2 4h-6l-2-4Z" :fill="'url(#' + id + 'shell)'" />
              <path d="M18 50h8" stroke="white" stroke-opacity=".7" />
            </g>
          </g>
        </symbol>
        <symbol :id="id + 'check'" viewBox="0 0 24 24">
          <path d="m5 12 4 4 10-10" />
        </symbol>
        <symbol :id="id + 'cursor'" viewBox="0 0 24 24">
          <path d="m3 2 17 10-8 1 5 7-3 2-5-8-5 5Z" fill="currentColor" />
        </symbol>
      </defs>
    </svg>

    <div class="guide-scene__board">
      <div class="guide-scene__source">
        <template v-if="topic === 'create'">
          <strong>{{ $t('product_panel.workspace.help.create.source') }}</strong>
          <div class="guide-scene__field">
            <span>{{ $t('product_panel.workspace.help.sample_product') }}</span>
          </div>
          <span class="sd-modern-illustration__action">{{ $t('product_panel.workspace.help.create.action') }}</span>
        </template>

        <template v-else-if="topic === 'photos'">
          <div class="guide-scene__print">
            <svg class="guide-scene__product" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <bdi dir="ltr">photo.jpg</bdi>
          </div>
        </template>

        <template v-else-if="topic === 'sorting'">
          <strong>{{ $t('product_panel.workspace.help.sorting.before') }}</strong>
          <div v-for="price in [24, 12, 18]" :key="price" class="guide-scene__row">
            <svg :class="'price-' + price" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <bdi dir="ltr">${{ price }}</bdi>
          </div>
        </template>

        <template v-else-if="topic === 'bulk'">
          <strong>{{ $t('product_panel.workspace.help.bulk.source') }}</strong>
          <div v-for="n in 3" :key="n" class="guide-scene__row">
            <svg focusable="false" :class="'tone-' + n"><use :href="'#' + id + 'headphones'" /></svg>
            <span class="guide-scene__line" />
            <svg class="sd-modern-illustration__icon guide-scene__box" focusable="false" viewBox="0 0 24 24">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <use v-if="n !== 2" class="guide-scene__select" :href="'#' + id + 'check'" />
            </svg>
          </div>
        </template>

        <template v-else-if="topic === 'importing'">
          <bdi dir="ltr">products.xlsx</bdi>
          <div class="guide-scene__sheet">
            <span v-for="n in 12" :key="n" />
          </div>
          <span class="sd-modern-illustration__action">{{ $t('product_panel.workspace.help.importing.action') }}</span>
        </template>

        <template v-else-if="topic === 'filters'">
          <strong>{{ $t('product_panel.workspace.help.filters.source') }}</strong>
          <div class="guide-scene__swatches">
            <span v-for="n in 3" :key="n" :class="'tone-' + n">
              <svg v-if="n === 1" focusable="false" class="sd-modern-illustration__icon guide-scene__select" viewBox="0 0 24 24"><use :href="'#' + id + 'check'" /></svg>
            </span>
          </div>
          <div class="guide-scene__range" />
        </template>

        <template v-else>
          <strong v-if="topic !== 'stock'">{{ $t(`product_panel.workspace.help.${topic}.source`) }}</strong>
          <svg class="guide-scene__product" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
          <bdi v-if="topic === 'stock'" dir="ltr">$24.00</bdi>
          <span v-if="topic === 'status'" class="sd-modern-illustration__action">{{ $t('product_panel.workspace.help.status.action') }}</span>
        </template>
        <svg v-if="['create', 'filters', 'importing', 'status'].includes(topic)" class="guide-scene__cursor" focusable="false" viewBox="0 0 24 24"><use :href="'#' + id + 'cursor'" /></svg>
      </div>

      <div class="guide-scene__path">
        <svg class="sd-modern-illustration__icon" viewBox="0 0 80 38" focusable="false">
          <circle cx="4" cy="28" r="3" fill="currentColor" />
          <path d="M4 28C28 28 36 10 74 10m-7-6 7 6-7 6" pathLength="1" />
        </svg>
        <div v-if="topic === 'photos' || topic === 'categories'" class="guide-scene__parcel">
          <div>
            <svg focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <svg class="guide-scene__cursor" focusable="false" viewBox="0 0 24 24"><use :href="'#' + id + 'cursor'" /></svg>
          </div>
        </div>
      </div>

      <div class="guide-scene__result">
        <template v-if="topic === 'photos'">
          <div class="guide-scene__row">
            <svg class="guide-scene__reveal" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <strong>{{ $t('product_panel.workspace.help.photos.main') }}</strong>
          </div>
          <div class="guide-scene__row">
            <svg class="tone-2" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <strong>{{ $t('product_panel.workspace.help.photos.gallery') }}</strong>
            <svg class="guide-scene__reveal" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
          </div>
        </template>

        <template v-else-if="topic === 'sorting'">
          <strong>{{ $t('product_panel.workspace.help.sorting.after') }}</strong>
          <div v-for="price in [12, 18, 24]" :key="price" class="guide-scene__row">
            <svg :class="'price-' + price" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <bdi dir="ltr">${{ price }}</bdi>
          </div>
        </template>

        <template v-else-if="topic === 'stock'">
          <strong>{{ $t('product_panel.workspace.help.stock.result') }}</strong>
          <div v-for="(quantity, index) in [12, 8, 4]" :key="quantity" class="guide-scene__row">
            <svg :class="'tone-' + (index + 1)" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <span class="guide-scene__bar" :class="'tone-' + (index + 1)" :style="{ width: quantity * 4 + '%' }" />
            <bdi>{{ $n(quantity) }}</bdi>
          </div>
        </template>

        <template v-else-if="topic === 'categories'">
          <div class="guide-scene__folder">
            <svg focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
          </div>
          <strong>{{ $t('product_panel.workspace.help.categories.result') }}</strong>
        </template>

        <template v-else-if="topic === 'bulk' || topic === 'importing'">
          <span v-if="topic === 'bulk'" class="sd-modern-illustration__action">{{ $t('product_panel.workspace.help.bulk.action') }}</span>
          <strong v-else>{{ $t('product_panel.workspace.help.importing.result') }}</strong>
          <div v-for="n in topic === 'bulk' ? [1, 3] : [1, 2, 3]" :key="n" class="guide-scene__row guide-scene__reveal">
            <svg :class="'tone-' + n" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <span v-if="topic === 'bulk'">{{ $t('product_panel.workspace.help.bulk.result') }}</span>
            <span v-else class="guide-scene__line" />
            <svg class="sd-modern-illustration__icon guide-scene__tick" focusable="false" viewBox="0 0 24 24"><use :href="'#' + id + 'check'" /></svg>
          </div>
        </template>

        <template v-else>
          <div class="guide-scene__showcase">
            <svg class="guide-scene__product guide-scene__reveal" focusable="false"><use :href="'#' + id + 'headphones'" /></svg>
            <svg class="sd-modern-illustration__icon guide-scene__tick" focusable="false" viewBox="0 0 24 24"><use :href="'#' + id + 'check'" /></svg>
          </div>
          <strong>{{ $t('product_panel.workspace.help.sample_product') }}</strong>
          <span>{{ $t(`product_panel.workspace.help.${topic}.result`) }}</span>
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "BProductsGuideScene",
  props: { topic: { type: String, required: true } },
  computed: {
    id() {
      return `guide-${this.$.uid}-`;
    },
  },
};
</script>

<style lang="scss" scoped>
.guide-scene {
  --sd-modern-illustration-accent-rgb: 117, 78, 198;
  --accent: rgb(var(--sd-modern-illustration-accent-rgb));
  --paper: rgb(var(--v-theme-surface));
  --tint: color-mix(in srgb, var(--accent) 10%, var(--paper));
  --ink: color-mix(in srgb, var(--accent) 70%, rgb(var(--v-theme-on-surface)));
  container: guide-art / inline-size;
  pointer-events: none;
  user-select: none;
  font-size: var(--sd-modern-font-small);
  line-height: 20px;
  font-variant-numeric: tabular-nums;

  &__assets { position: absolute; }
  &__board {
    display: grid;
    grid-template-columns: minmax(0, 204px) min(17%, 108px) minmax(0, 204px);
    justify-content: center;
    align-items: center;
    min-height: 252px;
    padding: 28px 24px;
    border-radius: 16px;
    background:
      radial-gradient(rgba(var(--sd-modern-illustration-accent-rgb), .14) .8px, transparent 1px) center / 16px 16px,
      color-mix(in srgb, var(--accent) 5%, var(--paper));
  }
  &__source, &__result {
    display: grid;
    justify-items: center;
    align-content: center;
    position: relative;
    min-width: 0;
    padding: 16px;
    border-radius: 18px;
    text-align: center;
    background: var(--paper);
    box-shadow: 0 1px 3px var(--sd-modern-border), 0 7px 18px rgba(var(--sd-modern-illustration-accent-rgb), .09);
    overflow-wrap: anywhere;
  }
  &__result { border-radius: 14px; animation: guide-result 3.2s ease both; }
  strong { font-weight: 600; }
  &__source > strong:first-child, &__source > bdi:first-child, &__result > strong:first-child { margin-block-end: 8px; }
  &__result > span:last-child:not(.sd-modern-illustration__action) { color: var(--sd-modern-muted); }
  .sd-modern-illustration__action { padding: 7px 12px; margin-block-start: 10px; border-radius: 9px; font-weight: 500; animation: guide-press 2s ease both; }
  &__result .sd-modern-illustration__action { margin: 0 0 8px; animation-duration: 3.3s; }
  &__field { width: 100%; padding: 8px; border-radius: 8px; background: var(--sd-modern-inset); border: 1px solid var(--sd-modern-border); }
  &__field span { display: block; animation: guide-type 1.15s steps(16) both; }
  &__field span:dir(rtl) { --start: inset(0 0 0 100%); }
  &__product { width: 108px; height: 98px; max-width: 100%; color: var(--accent); }
  &__showcase, &__print {
    display: grid;
    place-items: center;
    background: linear-gradient(140deg, var(--tint), color-mix(in srgb, var(--accent) 22%, var(--paper)));
    border-radius: 10px;
    width: 100%;
    padding: 6px;
  }
  &__showcase { position: relative; margin-block-end: 8px; }
  &__showcase .guide-scene__tick { position: absolute; inset-inline-end: -8px; top: -8px; }
  &__source:has(.guide-scene__print) { padding: 9px; transform: rotate(-6deg); width: min(154px, 94%); justify-self: center; animation: guide-lift 2.6s ease both; }
  &__print { background: var(--tint); padding: 10px 0 0; }
  &__print bdi { width: 100%; background: var(--paper); padding-top: 6px; }
  &__cursor {
    position: absolute;
    inset-inline-start: calc(50% + 24px);
    inset-block-end: -5px;
    width: 25px;
    height: 25px;
    stroke: var(--paper);
    stroke-linejoin: round;
    stroke-width: 1.5;
    filter: drop-shadow(0 2px 2px var(--sd-modern-border));
    animation: guide-point 2.1s ease both;
  }
  &__cursor:dir(rtl) { scale: -1 1; }
  &__source:has(.guide-scene__swatches) .guide-scene__cursor { inset-inline-start: calc(50% - 33px); inset-block-end: 28px; }
  &__path {
    position: relative;
    width: 80px;
    max-width: 90%;
    aspect-ratio: 80 / 38;
    justify-self: center;
    color: var(--ink);
  }
  &__path:dir(rtl) { transform: scaleX(-1); }
  &__path > svg { height: 100%; width: 100%; }
  &__path path { stroke-dasharray: 1; animation: guide-trace 2.4s ease both; }
  &__path { z-index: 1; }
  // The travelling copy exists only during the drag. Both static endpoints stay in place.
  &__parcel {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    transform: scale(0);
    animation: guide-carry 3s ease-in-out both;

    > div { position: relative; width: 50px; height: 46px; padding: 3px; border-radius: 9px; background: var(--paper); box-shadow: 0 3px 12px var(--sd-modern-border); }
    svg:first-child { width: 100%; height: 100%; color: var(--accent); }
    .guide-scene__cursor { inset-inline-start: 66%; bottom: -7px; color: rgb(var(--v-theme-on-surface)); }
  }
  &__row { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 42px; text-align: start; }
  &__row > svg:first-child, &__row > svg.guide-scene__reveal {
    width: 36px;
    height: 36px;
    flex: none;
    color: var(--accent);
    background: var(--sd-modern-inset);
    border-radius: 8px;
  }
  &__row > bdi, &__row > svg:last-child:not(:first-child) { margin-inline-start: auto; }
  &__row:has(strong) { min-height: 60px; }
  &__row:has(strong) + &__row { border-block-start: 1px solid var(--sd-modern-border); }
  &__row:has(strong) > svg.guide-scene__reveal:last-child { width: 30px; height: 30px; }
  &__row > .tone-2:first-child, &__row > .price-18:first-child, .tone-2 { color: rgb(var(--sd-modern-illustration-highlight-rgb)); }
  &__row > .tone-3:first-child, &__row > .price-24:first-child, .tone-3 { color: rgb(49, 146, 150); }
  &__tick, &__box { width: 20px; height: 20px; color: var(--ink); }
  &__tick { border-radius: 50%; color: white; background: var(--accent); padding: 2px; animation: guide-check 3.6s ease both; }
  &__line, &__bar { height: 6px; border-radius: 4px; background: var(--sd-modern-border); width: 42%; }
  &__bar { color: var(--accent); background: currentColor; transform-origin: left; animation: guide-bar 3.4s ease both; }
  &__bar:dir(rtl) { transform-origin: right; }
  &__select { animation: guide-select 1.3s ease both; }
  &__row:nth-child(4) .guide-scene__select { animation-duration: 2.1s; }
  &__reveal { animation: guide-reveal 3.2s ease both; }
  &__reveal:nth-child(3), &__row:nth-child(2) > &__reveal:last-child { animation-duration: 3.6s; }
  &__reveal:nth-child(4) { animation-duration: 3.9s; }
  &__result .guide-scene__row:has(.price-12, .price-18) { --from: 100%; animation: guide-sort 3.6s ease both; }
  &__result .guide-scene__row:has(.price-24) { animation: guide-reorder 3.6s ease both; }
  &__sheet { display: grid; width: 100%; grid-template-columns: 2fr 1fr 1fr; gap: 4px; }
  &__sheet span { border-radius: 2px; height: 9px; background: var(--tint); animation: guide-select 1.4s ease both; }
  &__sheet span:nth-child(-n+3) { background: var(--accent); animation-duration: .6s; }
  &__sheet span:nth-child(n+10) { animation-duration: 1.9s; }
  &__swatches { display: flex; gap: 12px; margin-block: 10px; color: var(--accent); }
  &__swatches span { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: currentColor; }
  &__swatches svg { width: 19px; height: 19px; color: white; }
  &__range { margin: 12px 0; height: 4px; width: 92%; background: var(--tint); border-radius: 4px; }
  &__range::before { content: ""; display: block; width: 55%; margin-inline: auto; height: 100%; background: var(--accent); }
  &__folder {
    width: 116px;
    height: 86px;
    position: relative;
    margin: 18px 0 10px;
    border-radius: 0 10px 10px 10px;
    background: var(--accent);
  }
  &__folder::before { content: ""; position: absolute; left: 0; top: -10px; width: 49%; height: 12px; background: var(--accent); border-radius: 6px 12px 0 0; }
  &__folder::after { content: ""; position: absolute; inset: 36% 0 0; border-radius: 8px; background: linear-gradient(160deg, var(--tint), color-mix(in srgb, var(--accent) 52%, var(--paper))); transform: perspective(130px) rotateX(-10deg); transform-origin: bottom; }
  &__folder svg { width: 74px; height: 67px; border: 3px solid var(--paper); border-radius: 9px; color: var(--accent); background: var(--tint); transform: translateY(-18px) rotate(8deg); animation: guide-file 3.5s ease both; }
  @container guide-art (max-width: 470px) {
    &__board { grid-template-columns: minmax(0, 248px); padding: 18px 14px; }
    &__source, &__result { padding: 12px; }
    &__product { width: 78px; height: 71px; }
    &__source > .guide-scene__cursor { inset-block-end: -8px; }
    &__path, &__path:dir(rtl) { width: 46px; margin-block: 16px; transform: rotate(90deg); }
    &__parcel > div { rotate: -90deg; }
    &__source:has(.guide-scene__print) { width: min(128px, 95%); }
    &__row { min-height: 36px; }
    &__row > svg:first-child { width: 30px; height: 30px; }
    &__row:has(strong) { min-height: 50px; }
  }
  @media (prefers-reduced-motion: reduce) {
    & *, & *::before, & *::after { animation: none !important; }
  }
}
@keyframes guide-type { 0%, 22% { clip-path: var(--start, inset(0 100% 0 0)); } 100% { clip-path: inset(0); } }
@keyframes guide-select { 0%, 45% { opacity: 0; } 80%, 100% { opacity: 1; } }
@keyframes guide-press { 0%, 55%, 85%, 100% { transform: none; } 68% { transform: scale(.94); } }
@keyframes guide-point { 0%, 25% { opacity: 0; transform: translate(14px, 8px); } 55%, 100% { opacity: 1; transform: none; } }
@keyframes guide-lift { 0%, 28%, 100% { transform: rotate(-6deg); } 58% { transform: translateY(-7px) rotate(-1deg); } }
@keyframes guide-trace { 0%, 52% { stroke-dashoffset: 1; } 100% { stroke-dashoffset: 0; } }
@keyframes guide-carry {
  0%, 32% { transform: translate(-82px, 8px) scale(0); }
  43% { transform: translate(-82px, 8px) rotate(-6deg); }
  64% { transform: translate(0, -6px); }
  78% { transform: translate(80px, -12px) scale(.85); }
  88%, 100% { transform: translate(80px, -12px) scale(0); }
}
@keyframes guide-result { 0%, 46% { opacity: .48; } 74%, 100% { opacity: 1; } }
@keyframes guide-sort { 0%, 61% { transform: translateY(var(--from)); } 91%, 100% { transform: none; } }
@keyframes guide-reorder {
  0%, 51% { transform: translateY(-200%); }
  62% { opacity: 0; transform: translateY(-200%); }
  86% { opacity: 0; transform: none; }
  100% { opacity: 1; transform: none; }
}
@keyframes guide-reveal { 0%, 61% { opacity: 0; transform: translateY(6px); } 94%, 100% { opacity: 1; transform: none; } }
@keyframes guide-check { 0%, 78% { opacity: 0; transform: scale(.85); } 100% { opacity: 1; transform: none; } }
@keyframes guide-bar { 0%, 60% { transform: scaleX(0); } 95%, 100% { transform: scaleX(1); } }
@keyframes guide-file { 0%, 60% { opacity: 0; transform: translateY(-30px); } 94%, 100% { opacity: 1; transform: translateY(-18px) rotate(8deg); } }
</style>
