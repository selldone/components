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
  <!-- Approval path: done steps, the current one, then what follows. -->
  <ol class="b-email-review-steps text-start">
    <li
      v-for="(step, i) in steps"
      :key="i"
      :class="{ 'is-done': i < current, 'is-current': i === current }"
      :aria-current="i === current ? 'step' : undefined"
    >
      <span aria-hidden="true"
        ><v-icon v-if="i < current" size="13">check</v-icon
        ><template v-else>{{ i + 1 }}</template></span
      >{{ step }}
    </li>
  </ol>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailReviewSteps",
  props: {
    steps: { type: Array, required: true },
    current: { type: Number, default: 0 },
  },
});
</script>

<style lang="scss" scoped>
.b-email-review-steps {
  display: flex;
  flex-direction: column;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  li {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-block-end: 14px;
    font-size: 13px;
    line-height: 22px;
    color: var(--sd-modern-muted);
    &:last-child {
      padding-block-end: 0;
    }
    &:not(:last-child)::after {
      content: "";
      position: absolute;
      inset-inline-start: 11px;
      top: 24px;
      bottom: 2px;
      width: 2px;
      background: rgba(var(--v-theme-on-surface), 0.1);
    }
    > span {
      display: grid;
      place-items: center;
      flex: none;
      width: 24px;
      height: 24px;
      box-sizing: border-box;
      border-radius: 50%;
      border: 2px solid #c9cdd4;
      background: rgb(var(--v-theme-surface));
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
    }
    &.is-done {
      color: rgb(var(--v-theme-on-surface));
      &::after {
        background: #2e9e5b;
      }
      > span {
        border-color: #2e9e5b;
        background: #2e9e5b;
        color: #fff;
      }
    }
    &.is-current {
      color: rgb(var(--v-theme-on-surface));
      font-weight: 600;
      > span {
        border-color: rgb(var(--v-theme-primary));
        color: rgb(var(--v-theme-primary));
      }
    }
  }
}
</style>
