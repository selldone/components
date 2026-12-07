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
  <!-- Approval: who reviews, and the path from request to report. -->
  <b-email-review-card
    icon="verified_user"
    :title="$t('email_builder.review.approval_title')"
    :subtitle="$t('email_builder.review.approval_help')"
  >
    <div class="b-email-approval__reviewer">
      <span class="b-email-approval__avatar" aria-hidden="true">{{
        initials
      }}</span>
      <span class="b-email-approval__who">
        <strong>{{
          reviewer?.name || $t("email_builder.review.reviewer_unknown")
        }}</strong>
        <small>{{ $t("email_builder.review.reviewer_role") }}</small>
      </span>
      <v-btn
        v-if="hasRoute('BPageShopMarketingEmailSettings')"
        class="sd-modern-button sd-modern-button--inline"
        variant="text"
        color="primary"
        size="small"
        :to="{ name: 'BPageShopMarketingEmailSettings' }"
        >{{ $t("email_builder.review.reviewer_change") }}</v-btn
      >
    </div>
    <b-email-review-steps :steps="steps" :current="current" />
    <p class="b-email-approval__note">
      {{ $t("email_builder.review.approval_lock") }}
    </p>
  </b-email-review-card>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailReviewCard from "./BEmailReviewCard.vue";
import BEmailReviewSteps from "./BEmailReviewSteps.vue";

export default defineComponent({
  name: "BEmailApprovalCard",
  components: { BEmailReviewCard, BEmailReviewSteps },
  props: {
    reviewer: { type: Object, default: null },
    steps: { type: Array, required: true },
    current: { type: Number, default: 0 },
  },
  computed: {
    initials() {
      return (this.reviewer?.name || "?")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
    },
  },
  methods: {
    hasRoute(name) {
      return !!this.$router?.hasRoute?.(name);
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-approval {
  &__reviewer {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__avatar {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #d9c3e8;
    color: #4a2c63;
    font-size: 13px;
    font-weight: 600;
  }
  &__who {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    strong {
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }
    small {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
    }
  }
  &__note {
    margin: 14px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
}
</style>
