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
  <!-- █████████████████████ Dialog > Product tags █████████████████████ -->
  <!-- Centered dialog on desktop; a bottom sheet with square bottom corners on phones. Tags autosave. -->
  <component
    :is="phone ? 'v-bottom-sheet' : 'v-dialog'"
    :model-value="modelValue"
    :aria-labelledby="`${$.uid}-tags-title`"
    :aria-describedby="`${$.uid}-tags-product`"
    max-width="720"
    :width="phone ? '100%' : 'calc(100% - 32px)'"
    scrollable
    @update:model-value="(v) => $emit('update:modelValue', v)"
  >
    <v-card
      class="b-product-tags-dialog text-start"
      :class="{ 'b-product-tags-dialog--sheet': phone }"
    >
      <header class="b-product-tags-dialog__heading">
        <v-avatar class="b-product-tags-dialog__identity" rounded size="40">
          <v-img v-if="icon" :src="icon" />
          <v-icon v-else aria-hidden="true">sell</v-icon>
        </v-avatar>
        <div class="b-product-tags-dialog__heading-copy">
          <h2 :id="`${$.uid}-tags-title`" class="b-product-tags-dialog__title">
            {{ $t("product_tags.dialog.title") }}
            <span class="b-product-tags-dialog__count">{{ product.tags?.length || 0 }}</span>
          </h2>
          <p :id="`${$.uid}-tags-product`" class="b-product-tags-dialog__product">
            <bdi>{{ product.title }}</bdi>
          </p>
        </div>
        <v-btn
          class="b-product-tags-dialog__close sd-modern-icon-button"
          :aria-label="$t('global.actions.close')"
          icon
          variant="text"
          @click="close"
        >
          <v-icon aria-hidden="true">close</v-icon>
          <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">
            {{ $t("global.actions.close") }}
          </v-tooltip>
        </v-btn>
      </header>

      <v-card-text class="b-product-tags-dialog__content">
        <b-product-tags-input ref="input" :product="product" dialog @status="status = $event" />

        <!-- ⬬⬬⬬⬬ Where tags work · one tag → store search, landing pages, related products ⬬⬬⬬⬬ -->
        <h3 class="b-product-tags-dialog__eyebrow">{{ $t("product_tags.dialog.uses_title") }}</h3>
        <div class="b-product-tags-dialog__uses sd-modern-illustration">
          <svg
            v-if="!phone"
            class="b-product-tags-dialog__art"
            viewBox="0 0 672 206"
            aria-hidden="true"
            focusable="false"
          >
            <rect class="ta-card" x="206" y="4" width="260" height="46" rx="14" />
            <g class="ta-chip">
              <rect class="ta-chip-bg" x="220" y="16" width="70" height="22" rx="7" />
              <rect class="ta-chip-ink" x="230" y="24" width="44" height="6" rx="3" />
            </g>
            <g class="ta-chip ta-chip--2">
              <rect class="ta-chip-bg" x="298" y="16" width="78" height="22" rx="7" />
              <rect class="ta-chip-ink" x="308" y="24" width="52" height="6" rx="3" />
            </g>
            <path class="ta-caret" d="M386 20v14" />
            <path class="ta-wire" d="M336 50 C 336 78, 104 70, 104 96" />
            <path class="ta-wire ta-wire--2" d="M336 50 C 336 70, 336 76, 336 96" />
            <path class="ta-wire ta-wire--3" d="M336 50 C 336 78, 568 70, 568 96" />
            <g class="ta-tile">
              <rect class="ta-card" x="4" y="96" width="200" height="106" rx="14" />
              <rect class="ta-inset" x="18" y="110" width="172" height="24" rx="12" />
              <circle class="ta-symbol" cx="32" cy="122" r="5" />
              <path class="ta-symbol" d="M36 126l3 3" />
              <rect class="ta-chip-ink" x="48" y="119" width="58" height="6" rx="3" />
              <rect class="ta-thumb" x="18" y="144" width="22" height="22" rx="6" />
              <rect class="ta-bar" x="48" y="148" width="92" height="6" rx="3" />
              <circle class="ta-dot" cx="178" cy="155" r="4" />
              <rect class="ta-thumb ta-thumb--b" x="18" y="172" width="22" height="22" rx="6" />
              <rect class="ta-bar" x="48" y="176" width="74" height="6" rx="3" />
              <circle class="ta-dot" cx="178" cy="183" r="4" />
            </g>
            <g class="ta-tile ta-tile--2">
              <rect class="ta-card" x="236" y="96" width="200" height="106" rx="14" />
              <rect class="ta-inset" x="250" y="110" width="30" height="18" rx="6" />
              <rect class="ta-accent" x="286" y="110" width="58" height="18" rx="6" />
              <rect class="ta-on-accent" x="295" y="116" width="40" height="6" rx="3" />
              <rect class="ta-inset" x="350" y="110" width="36" height="18" rx="6" />
              <rect class="ta-thumb" x="250" y="138" width="50" height="50" rx="9" />
              <rect class="ta-thumb ta-thumb--a" x="311" y="138" width="50" height="50" rx="9" />
              <rect class="ta-thumb ta-thumb--b" x="372" y="138" width="50" height="50" rx="9" />
              <circle class="ta-dot" cx="292" cy="146" r="4" />
              <circle class="ta-dot" cx="353" cy="146" r="4" />
              <circle class="ta-dot" cx="414" cy="146" r="4" />
            </g>
            <g class="ta-tile ta-tile--3">
              <rect class="ta-card" x="468" y="96" width="200" height="106" rx="14" />
              <rect class="ta-thumb" x="482" y="110" width="40" height="40" rx="9" />
              <rect class="ta-bar" x="532" y="114" width="96" height="7" rx="3.5" />
              <rect class="ta-bar ta-bar--soft" x="532" y="128" width="64" height="6" rx="3" />
              <rect class="ta-thumb ta-thumb--a" x="482" y="160" width="38" height="32" rx="7" />
              <rect class="ta-thumb ta-thumb--b" x="526" y="160" width="38" height="32" rx="7" />
              <rect class="ta-thumb" x="570" y="160" width="38" height="32" rx="7" />
              <circle class="ta-dot" cx="514" cy="166" r="4" />
              <circle class="ta-dot" cx="558" cy="166" r="4" />
              <circle class="ta-dot" cx="602" cy="166" r="4" />
            </g>
          </svg>
          <svg
            v-else
            class="b-product-tags-dialog__art"
            viewBox="0 0 318 46"
            aria-hidden="true"
            focusable="false"
          >
            <rect class="ta-card" x="1" y="1" width="316" height="44" rx="13" />
            <g class="ta-chip">
              <rect class="ta-chip-bg" x="12" y="12" width="70" height="22" rx="7" />
              <rect class="ta-chip-ink" x="22" y="20" width="44" height="6" rx="3" />
            </g>
            <g class="ta-chip ta-chip--2">
              <rect class="ta-chip-bg" x="90" y="12" width="78" height="22" rx="7" />
              <rect class="ta-chip-ink" x="100" y="20" width="52" height="6" rx="3" />
            </g>
          </svg>
          <!-- The same story in words: readable without the artwork. -->
          <ul class="b-product-tags-dialog__captions">
            <li v-for="(use, i) in uses" :key="use" class="b-product-tags-dialog__caption" :class="`ta-tile--${i + 1}`">
              <strong>{{ $t(`product_tags.dialog.${use}_title`) }}</strong>
              <p>{{ $t(`product_tags.dialog.${use}_body`) }}</p>
            </li>
          </ul>
        </div>
      </v-card-text>

      <v-card-actions class="b-product-tags-dialog__actions">
        <span class="b-product-tags-dialog__status" role="status">
          <v-icon
            size="18"
            aria-hidden="true"
            :class="{ 'b-product-tags-dialog__spin': status === 'saving', 'b-product-tags-dialog__saved': status === 'saved' }"
          >{{ status === "saving" ? "sync" : status === "saved" ? "check_circle_outline" : "cloud_done" }}</v-icon>
          {{
            status === "saving"
              ? $t("product_tags.dialog.status_saving")
              : status === "saved"
                ? $t("product_tags.dialog.status_saved", product.tags?.length || 0)
                : $t("product_tags.dialog.status_idle")
          }}
        </span>
        <v-btn
          class="b-product-tags-dialog__done sd-modern-button sd-modern-button--primary"
          color="primary"
          variant="flat"
          @click="close"
        >
          <v-icon start aria-hidden="true">check</v-icon>
          {{ $t("product_tags.dialog.done") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </component>
</template>

<script lang="ts">
import BProductTagsInput from "../input/BProductTagsInput.vue";

export default {
  name: "BProductTagsDialog",
  components: { BProductTagsInput },
  emits: ["update:modelValue"],
  props: {
    modelValue: Boolean,
    product: { type: Object, required: true },
    /** Product image URL for the header. */
    icon: {},
  },

  data: () => ({
    /** idle | saving | saved — reported by BProductTagsInput. */
    status: "idle",
    uses: ["search", "landing", "related"],
  }),

  computed: {
    phone() {
      return !!this.$vuetify?.display?.xs;
    },
  },

  watch: {
    modelValue(open) {
      if (open && this.status === "saved") this.status = "idle";
    },
  },

  methods: {
    // Closing sends any change still waiting for the autosave delay.
    close() {
      this.$refs.input?.saveNow();
      this.$emit("update:modelValue", false);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-tags-dialog {
  --b-tags-border: var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
  --b-tags-muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
  --b-tags-inset: rgba(var(--v-theme-on-surface), 0.04);
  --b-tags-pad: 22px;
  min-height: 0;
  padding: 0 !important;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--b-tags-border);
  border-radius: 16px !important;
  box-shadow: 0 18px 48px rgba(var(--v-theme-on-surface), 0.2) !important;
  font-size: 14px;
  line-height: 21px;
  letter-spacing: normal;
  overflow: hidden !important;

  &.b-product-tags-dialog--sheet {
    --b-tags-pad: 16px;
    border-radius: 16px 16px 0 0 !important;
  }

  .b-product-tags-dialog__heading {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 12px;
    padding: 18px var(--b-tags-pad);
  }
  .b-product-tags-dialog__identity {
    flex-shrink: 0;
    border-radius: 10px !important;
    background: var(--b-tags-inset);
    > .v-icon {
      color: var(--b-tags-muted);
    }
  }
  .b-product-tags-dialog__heading-copy {
    flex: 1;
    min-width: 0;
  }
  .b-product-tags-dialog__title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 0;
    font-size: 18px;
    font-weight: 500;
    line-height: 25px;
    letter-spacing: -0.2px;
  }
  .b-product-tags-dialog__count {
    color: var(--b-tags-muted);
    font-size: 13px;
    font-weight: 400;
    line-height: 20px;
    letter-spacing: normal;
  }
  .b-product-tags-dialog__product {
    margin: 2px 0 0;
    color: var(--b-tags-muted);
    font-size: 13px;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .b-product-tags-dialog__close.v-btn {
    flex: 0 0 34px;
    width: 34px !important;
    min-width: 34px !important;
    height: 34px !important;
    padding: 0;
    border: 1px solid var(--b-tags-border);
    border-radius: 8px;
    @media (max-width: 600px), (pointer: coarse) {
      flex-basis: 44px;
      width: 44px !important;
      min-width: 44px !important;
      height: 44px !important;
    }
  }
  .b-product-tags-dialog__content {
    min-height: 0;
    padding: 4px var(--b-tags-pad) 20px !important;
    font-size: 14px;
    line-height: 21px;
    letter-spacing: normal;
  }
  .b-product-tags-dialog__eyebrow {
    margin: 24px 0 10px;
    color: var(--b-tags-muted);
    font-size: 10px;
    font-weight: 500;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }

  // ━━━━ Where tags work ━━━━
  .b-product-tags-dialog__uses {
    // Teal art accent for tags; independent of the theme's primary blue.
    --sd-modern-illustration-accent-rgb: 14, 124, 134;
    padding: 14px 14px 4px;
    border-radius: 14px;
    background: var(--b-tags-inset);
  }
  .b-product-tags-dialog__captions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
    margin: 0;
    padding: 10px 4px 12px;
    list-style: none;
    strong {
      display: block;
      font-size: 14px;
      font-weight: 500;
      line-height: 21px;
    }
    p {
      margin: 2px 0 0;
      color: var(--b-tags-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }
  // Phone: captions become stacked tiles, each wired from the tag field above.
  &.b-product-tags-dialog--sheet {
    .b-product-tags-dialog__uses {
      padding: 12px;
    }
    .b-product-tags-dialog__captions {
      grid-template-columns: minmax(0, 1fr);
      gap: 10px;
      padding: 10px 0 0;
    }
    .b-product-tags-dialog__caption {
      position: relative;
      margin-inline-start: 26px;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgb(var(--v-theme-surface));
      box-shadow: inset 0 0 0 1px var(--b-tags-border);
      animation: b-tags-in 0.5s 1.7s ease-out both;
      &::before {
        content: "";
        position: absolute;
        inset-inline-start: -17px;
        inset-block-start: -10px;
        width: 17px;
        height: 32px;
        border-inline-start: 1.6px solid rgba(var(--sd-modern-illustration-accent-rgb), 0.6);
        border-block-end: 1.6px solid rgba(var(--sd-modern-illustration-accent-rgb), 0.6);
        border-end-start-radius: 10px;
      }
      strong {
        display: flex;
        align-items: center;
        gap: 8px;
        &::before {
          content: "";
          flex: 0 0 8px;
          height: 8px;
          border-radius: 50%;
          background: rgb(var(--sd-modern-illustration-accent-rgb));
        }
      }
    }
    .ta-tile--2 {
      animation-delay: 2.05s;
    }
    .ta-tile--3 {
      animation-delay: 2.4s;
    }
  }

  // ━━━━ Footer ━━━━
  .b-product-tags-dialog__actions {
    flex-shrink: 0;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 9px;
    min-height: 0;
    padding: 14px var(--b-tags-pad) 18px;
    border-block-start: 1px solid var(--b-tags-border);
  }
  .b-product-tags-dialog__status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--b-tags-muted);
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-tags-dialog__saved {
    color: rgb(var(--v-theme-success));
  }
  .b-product-tags-dialog__spin {
    animation: b-tags-spin 1s linear infinite;
  }
  .b-product-tags-dialog__done.v-btn {
    min-height: 42px;
    margin: 0;
    padding: 10px 16px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0 !important;
    text-transform: none;
  }
  &.b-product-tags-dialog--sheet .b-product-tags-dialog__done.v-btn {
    flex: 1 1 100%;
    min-height: 44px;
  }
}

// ━━━━ Story (≤ 4s, once): chips appear → wires draw → search, landing pages, related light up ━━━━
.b-product-tags-dialog__art {
  display: block;
  width: 100%;
  height: auto;

  * {
    transform-box: fill-box;
  }
  .ta-card {
    fill: rgb(var(--v-theme-surface));
    stroke: rgba(var(--v-theme-on-surface), 0.1);
  }
  .ta-inset {
    fill: rgba(var(--v-theme-on-surface), 0.05);
    stroke: rgba(var(--v-theme-on-surface), 0.08);
  }
  .ta-bar {
    fill: rgba(var(--v-theme-on-surface), 0.13);
  }
  .ta-bar--soft {
    fill: rgba(var(--v-theme-on-surface), 0.07);
  }
  .ta-chip-bg {
    fill: rgba(var(--sd-modern-illustration-accent-rgb), 0.14);
    stroke: rgba(var(--sd-modern-illustration-accent-rgb), 0.45);
  }
  .ta-chip-ink {
    fill: rgba(var(--sd-modern-illustration-accent-rgb), 0.7);
  }
  .ta-accent,
  .ta-dot {
    fill: rgb(var(--sd-modern-illustration-accent-rgb));
  }
  .ta-on-accent {
    fill: rgb(var(--v-theme-surface));
    opacity: 0.85;
  }
  .ta-thumb {
    fill: rgba(var(--v-theme-on-surface), 0.08);
  }
  .ta-thumb--a {
    fill: rgba(var(--sd-modern-illustration-highlight-rgb, 236, 101, 132), 0.16);
  }
  .ta-thumb--b {
    fill: rgba(var(--sd-modern-illustration-accent-rgb), 0.14);
  }
  .ta-caret {
    stroke: rgb(var(--v-theme-on-surface));
    stroke-width: 1.4;
    stroke-linecap: round;
  }
  .ta-symbol {
    fill: none;
    stroke: rgba(var(--v-theme-on-surface), 0.6);
    stroke-width: 1.4;
    stroke-linecap: round;
  }
  .ta-wire {
    fill: none;
    stroke: rgba(var(--sd-modern-illustration-accent-rgb), 0.6);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-dasharray: 420;
    stroke-dashoffset: 420;
    animation: b-tags-draw 0.8s 0.85s ease-out forwards;
  }
  .ta-wire--2 {
    animation-delay: 1.05s;
  }
  .ta-wire--3 {
    animation-delay: 1.25s;
  }
  .ta-chip {
    animation: b-tags-pop 0.45s ease-out both;
  }
  .ta-chip--2 {
    animation-delay: 0.35s;
  }
  .ta-tile {
    animation: b-tags-in 0.5s 1.7s ease-out both;
  }
  .ta-tile--2 {
    animation-delay: 2.05s;
  }
  .ta-tile--3 {
    animation-delay: 2.4s;
  }
  .ta-dot {
    animation: b-tags-glow 0.6s 3.1s ease-out both;
  }
}

// The flow runs from the field toward the reading end, so mirror it with the captions in RTL.
.v-locale--is-rtl .b-product-tags-dialog__art {
  transform: scaleX(-1);
}

@media (prefers-reduced-motion: reduce) {
  .b-product-tags-dialog__art *,
  .b-product-tags-dialog__caption,
  .b-product-tags-dialog__spin {
    animation: none !important;
  }
  .b-product-tags-dialog__art .ta-wire {
    stroke-dashoffset: 0;
  }
}

@keyframes b-tags-pop {
  from {
    opacity: 0;
    transform: scale(0.7);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes b-tags-draw {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes b-tags-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes b-tags-glow {
  from {
    opacity: 0.25;
  }
  to {
    opacity: 1;
  }
}
@keyframes b-tags-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
