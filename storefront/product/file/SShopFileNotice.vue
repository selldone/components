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
  <!-- Why the files can't be downloaded now. Without `paused`, the store no longer has the files. -->
  <div class="s--shop-file-notice" role="status">
    <s-shop-file-icon
      :name="paused ? 'paused' : 'gone'"
      class="s--shop-file-notice__icon"
    />
    <div class="s--shop-file-notice__text">
      <strong>{{ title }}</strong>
      <span>{{ note }}</span>
    </div>
    <slot />
  </div>
</template>

<script lang="ts">
import SShopFileIcon from "./SShopFileIcon.vue";

export default {
  name: "SShopFileNotice",
  components: { SShopFileIcon },

  props: {
    /** `downloads_paused` of the order: `resumes_at` is a UTC day, or null when no date is known. */
    paused: Object,
    /** One short line, above a list of the files. */
    brief: Boolean,
  },

  computed: {
    date() {
      if (!this.paused?.resumes_at) return null;
      const { full_locale, calendar } = this.getCurrentLanguage();
      return new Intl.DateTimeFormat(
        full_locale === "en-US" ? "en-GB" : full_locale, // 26 January
        {
          calendar: calendar?.calendar,
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        },
      )
        .format(new Date(`${this.paused.resumes_at}T12:00:00Z`))
        .replaceAll(" ", "\u00a0");
    },
    title() {
      if (!this.paused) return this.$t("order_page.files.gone");
      return this.date
        ? this.$t("order_page.files.paused_until", { date: this.date })
        : this.$t("order_page.files.paused");
    },
    note() {
      if (!this.paused) return this.$t("order_page.files.gone_note");
      if (this.brief) return this.$t("order_page.files.paused_list_note");
      return this.date
        ? this.$t("order_page.files.paused_until_note")
        : this.$t("order_page.files.paused_note");
    },
  },
};
</script>

<style lang="scss" scoped>
.s--shop-file-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding: 14px;
  border-radius: 14px;
  background-color: rgba(var(--v-theme-on-surface), 0.045);
  font-size: 14px;
  line-height: 22px;
  text-align: start;

  &__icon {
    flex: none;
    color: rgba(var(--v-theme-on-surface), 0.62);
  }
  &__text {
    flex: 1 1 220px;
    min-width: 0;

    strong {
      display: block;
      font-weight: 600;
    }
    span {
      font-size: 13px;
      line-height: 20px;
      color: rgba(var(--v-theme-on-surface), 0.62);
    }
  }
}
</style>
