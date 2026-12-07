<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <!-- How it goes out: batches the send job hands to the provider, from the job's own limits. -->
  <div v-if="batches.length" class="b-email-batch-plan text-start">
    <span class="b-email-batch-plan__cap">{{
      $t("email_builder.review.batches_title")
    }}</span>
    <div class="b-email-batch-plan__bars" aria-hidden="true">
      <div
        v-for="(batch, i) in shown"
        :key="i"
        :style="{ flex: batch.size }"
        :class="{ 'is-full': batch.size === batchSize }"
      >
        <span />
        <small
          ><b>{{ batch.label }}</b> · {{ $n(batch.size) }}</small
        >
      </div>
      <div v-if="hidden" class="is-more" :style="{ flex: batchSize }">
        <span />
        <small>{{
          $t("email_builder.review.batches_more", { count: $n(hidden) })
        }}</small>
      </div>
    </div>
    <p>
      {{
        $t("email_builder.review.batches_help", {
          provider,
          size: $n(batchSize),
          minutes: runMinutes,
          count: $n(recipients),
          duration: duration,
        })
      }}
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

const MAX_BARS = 6;

export default defineComponent({
  name: "BEmailBatchPlan",
  props: {
    recipients: { type: Number, default: 0 },
    batchSize: { type: Number, default: 0 },
    runMinutes: { type: Number, default: 0 },
    // First batch time (ISO); null starts right after approval.
    start: { type: String, default: null },
    provider: { type: String, default: "" },
  },
  computed: {
    batches() {
      if (!(this.recipients > 0) || !(this.batchSize > 0)) return [];
      const out = [];
      for (let left = this.recipients, i = 0; left > 0; left -= this.batchSize, i++)
        out.push({ size: Math.min(left, this.batchSize), label: this.label(i) });
      return out;
    },
    shown() {
      return this.batches.slice(0, MAX_BARS);
    },
    hidden() {
      return Math.max(0, this.batches.length - MAX_BARS);
    },
    // Time between the first and the last batch.
    duration() {
      const minutes = Math.max(0, this.batches.length - 1) * this.runMinutes;
      if (minutes < 60) {
        const n = Math.max(minutes, 1);
        return this.$t("email_builder.review.minutes", { n }, n);   // "1 minute" | "5 minutes"
      }
      const hours = Math.round((minutes / 60) * 10) / 10;
      return this.$t("email_builder.review.hours", { n: this.$n(hours) }, hours);
    },
  },
  methods: {
    label(i) {
      const offset = i * this.runMinutes;
      if (!this.start) return this.$t("email_builder.review.batch_offset", { minutes: offset });
      const at = new Date(new Date(this.start).getTime() + offset * 60000);
      return at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-batch-plan {
  margin-block-start: 18px;

  &__cap {
    display: block;
    margin-block-end: 8px;
    font-size: 10px;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    color: var(--sd-modern-muted);
  }
  &__bars {
    display: flex;
    gap: 4px;
    > div {
      min-width: 0;
      > span {
        display: block;
        height: 8px;
        border-radius: 4px;
        background: #b9cbea;
      }
      &.is-full > span {
        background: #7fa2dc;
      }
      &.is-more > span {
        background: repeating-linear-gradient(
          90deg,
          #d5deee 0 6px,
          transparent 6px 9px
        );
      }
      > small {
        display: block;
        margin-block-start: 6px;
        font-size: 12px;
        line-height: 17px;
        color: var(--sd-modern-muted);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        b {
          font-weight: 500;
          color: rgb(var(--v-theme-on-surface));
        }
      }
    }
  }
  p {
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 19px;
  }
}
</style>
