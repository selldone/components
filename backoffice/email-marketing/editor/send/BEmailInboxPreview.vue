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
  <!-- How the email sits in an inbox list and as a phone notification. -->
  <div class="b-email-inbox-preview text-start">
    <span class="b-email-inbox-preview__cap">{{
      $t("email_builder.review.inbox_preview")
    }}</span>
    <div class="b-email-inbox-preview__row">
      <div class="b-email-inbox-preview__list" aria-hidden="true">
        <div
          v-for="(item, i) in rows"
          :key="i"
          :class="{ 'is-mine': item.mine }"
        >
          <span class="b-email-inbox-preview__from">{{ item.from }}</span>
          <span class="b-email-inbox-preview__text"
            ><b>{{ item.subject }}</b>
            <span v-if="item.preview">— {{ item.preview }}</span></span
          >
          <span class="b-email-inbox-preview__time">{{ item.time }}</span>
        </div>
      </div>
      <div class="b-email-inbox-preview__phone" aria-hidden="true">
        <span
          class="b-email-inbox-preview__avatar"
          :style="{ backgroundColor: color || '#5B6C8F' }"
          >{{ (sender || "?").charAt(0).toUpperCase() }}</span
        >
        <span class="b-email-inbox-preview__note">
          <span
            ><b>{{ sender }}</b><span>{{ time }}</span></span
          >
          <b>{{ subject || $t("email_builder.design.no_subject") }}</b>
          <span v-if="preheader">{{ preheader }}</span>
        </span>
      </div>
    </div>
    <p class="b-email-inbox-preview__help">
      {{ $t("email_builder.review.inbox_help") }}
    </p>
    <!-- Screen readers get the same facts once, without the decorative neighbours. -->
    <p class="d-sr-only">
      {{ sender }} — {{ subject }} — {{ preheader }}
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailInboxPreview",
  props: {
    sender: { type: String, default: "" },
    subject: { type: String, default: "" },
    preheader: { type: String, default: "" },
    color: { type: String, default: null },
    time: { type: String, default: "" },
  },
  computed: {
    rows() {
      const t = (key) => this.$t("email_builder.review." + key);
      return [
        { from: t("inbox_other_1_from"), subject: t("inbox_other_1_subject"), preview: t("inbox_other_1_preview"), time: t("inbox_other_1_time") },
        {
          mine: true,
          from: this.sender,
          subject: this.subject || this.$t("email_builder.design.no_subject"),
          preview: this.preheader,
          time: this.time,
        },
        { from: t("inbox_other_2_from"), subject: t("inbox_other_2_subject"), preview: t("inbox_other_2_preview"), time: t("inbox_other_2_time") },
      ];
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-inbox-preview {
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
  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  &__list {
    flex: 1.6 1 280px;
    min-width: 0;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    overflow: hidden;
    > div {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      font-size: 12px;
      line-height: 17px;
      color: #8a9099;
      & + div {
        border-block-start: 1px solid var(--sd-modern-border);
      }
      b {
        font-weight: 400;
      }
      &.is-mine {
        background: rgba(var(--v-theme-primary), 0.04);
        color: var(--sd-modern-muted);
        .b-email-inbox-preview__from,
        .b-email-inbox-preview__time,
        b {
          font-weight: 600;
          color: rgb(var(--v-theme-on-surface));
        }
      }
    }
  }
  &__from {
    flex: none;
    width: 96px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__text {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__time {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  &__phone {
    display: flex;
    gap: 10px;
    flex: 1 1 200px;
    min-width: 0;
    padding: 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
  }
  &__avatar {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    color: #fff;
    font-size: 14px;
    font-weight: 700;
  }
  &__note {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-size: 12px;
    line-height: 17px;
    > span:first-child {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      > span {
        color: var(--sd-modern-muted);
      }
    }
    > b {
      margin-block-start: 1px;
      font-weight: 600;
    }
    > span:last-child:not(:first-child) {
      margin-block-start: 1px;
      color: var(--sd-modern-muted);
    }
  }
  &__help {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
}
</style>
