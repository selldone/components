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
  <!-- Pre-flight check: everything the send job also checks, with a way to fix each item. -->
  <b-email-review-card
    icon="task_alt"
    :title="$t('email_builder.review.checks_title')"
    :subtitle="summary"
    :info="$t('email_builder.review.checks_info')"
  >
    <div class="b-email-review-checks__bar" aria-hidden="true">
      <span
        v-for="check in checks"
        :key="check.key"
        :class="'is-' + check.state"
      />
    </div>
    <ul class="b-email-review-checks__list">
      <li v-for="check in checks" :key="check.key">
        <span
          class="b-email-review-checks__icon"
          :class="'is-' + check.state"
          role="img"
          :aria-label="$t('email_builder.review.state_' + check.state)"
          ><v-icon size="15" aria-hidden="true">{{
            ICONS[check.state]
          }}</v-icon></span
        >
        <span class="b-email-review-checks__copy"
          ><strong
            >{{ check.title
            }}<span v-if="check.badge" class="b-email-review-checks__badge">{{
              check.badge
            }}</span></strong
          ><span>{{ check.detail }}</span></span
        >
        <v-btn
          v-if="check.action"
          class="sd-modern-button sd-modern-button--inline"
          variant="text"
          color="primary"
          size="small"
          :to="check.action.to"
          >{{ check.action.label }}</v-btn
        >
      </li>
    </ul>
  </b-email-review-card>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailReviewCard from "./BEmailReviewCard.vue";

export default defineComponent({
  name: "BEmailReviewChecks",
  components: { BEmailReviewCard },
  props: {
    // [{ key, state: ok|warning|error|pending, title, detail, badge?, action?: { label, to } }]
    checks: { type: Array, required: true },
  },
  data() {
    return {
      ICONS: {
        ok: "check",
        warning: "priority_high",
        error: "close",
        pending: "hourglass_empty",
      },
    };
  },
  computed: {
    summary() {
      const ready = this.checks.filter((c) => c.state === "ok").length;
      const look = this.checks.length - ready;
      return look
        ? this.$t("email_builder.review.checks_summary", { ready, look })
        : this.$t("email_builder.review.checks_all_ready", { ready });
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-review-checks {
  &__bar {
    display: flex;
    gap: 3px;
    margin: -6px 0 6px;
    > span {
      flex: 1;
      height: 5px;
      border-radius: 3px;
      background: #c9cdd4;
      &.is-ok {
        background: #2e9e5b;
      }
      &.is-warning {
        background: #e0a100;
      }
      &.is-error {
        background: #d1343c;
      }
    }
  }
  &__list {
    list-style: none;
    margin: 0;
    padding: 0;
    li {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 11px 0;
      & + li {
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }
  }
  &__icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #eef0f3;
    color: #6b7079;
    &.is-ok {
      background: #e7f5ec;
      color: #1f7a45;
    }
    &.is-warning {
      background: #fdf3dc;
      color: #8a5a00;
    }
    &.is-error {
      background: #fbe5e6;
      color: #b3242b;
    }
  }
  &__copy {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    strong {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }
    > span {
      font-size: 13px;
      line-height: 19px;
      color: var(--sd-modern-muted);
      overflow-wrap: anywhere;
    }
  }
  &__badge {
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(var(--v-theme-primary), 0.1);
    color: rgb(var(--v-theme-primary));
    font-size: 11px;
    font-weight: 500;
    line-height: 17px;
  }
}
</style>
