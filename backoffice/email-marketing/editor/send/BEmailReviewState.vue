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
  <!-- After the request: replaces the Request review bar with what happens now and what can be done. -->
  <section
    class="sd-modern-widget b-email-review-state text-start"
    :class="'is-' + state"
    :role="state === 'funds' ? 'alert' : 'status'"
    :aria-label="label"
  >
    <div class="b-email-review-state__top">
      <span class="sd-modern-status sd-modern-status--plain"
        ><span class="sd-modern-status__dot" :class="tone" aria-hidden="true" />{{
          label
        }}</span
      >
    </div>
    <h2>{{ title }}</h2>
    <p>{{ body }}</p>

    <!-- Reviewer: optional note, kept on the campaign. -->
    <v-textarea
      v-if="state === 'review'"
      v-model="note"
      class="b-email-review-state__note"
      :label="t('note_label', { name: requesterName })"
      :placeholder="t('note_placeholder')"
      :rules="[GlobalRules.counter(500)]"
      counter="500"
      maxlength="500"
      rows="2"
      auto-grow
      variant="underlined"
    />

    <blockquote v-if="state === 'rejected' && reviewNote" class="b-email-review-state__quote">
      <span aria-hidden="true">{{ initials(reviewerName) }}</span>
      <span><b>{{ reviewerName }}</b>{{ reviewNote }}</span>
    </blockquote>

    <template v-if="state === 'sending' || state === 'funds'">
      <div
        class="b-email-review-state__progress"
        role="progressbar"
        :aria-valuenow="percent"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="t('progress', { sent: $n(sent), total: $n(total) })"
      >
        <span :style="{ width: percent + '%' }" />
      </div>
      <div v-if="state === 'sending'" class="b-email-review-state__meta">
        <span v-if="startedAt">{{ t("started", { time: getLocalTimeString(startedAt) }) }}</span>
        <span>{{ t("progress", { sent: $n(sent), total: $n(total) }) }}</span>
      </div>
      <p v-else class="b-email-review-state__small">
        {{ t("funds_resume", { minutes: runMinutes, count: $n(remaining), days: waitDays }) }}
      </p>
      <p v-if="otherError" class="b-email-review-state__small is-error">{{ email.error }}</p>
    </template>

    <b-email-review-steps
      v-if="stepsCurrent !== null"
      :steps="steps"
      :current="stepsCurrent"
    />

    <p v-if="state === 'sent'" class="b-email-review-state__small">{{ t("sent_readonly") }}</p>
    <p v-if="state === 'review' && blocksOwnApproval" class="b-email-review-state__small">
      {{ t("own_approval_blocked") }}
    </p>

    <div class="b-email-review-state__actions">
      <template v-if="state === 'review'">
        <v-btn
          class="sd-modern-button sd-modern-button--primary"
          variant="flat"
          color="primary"
          prepend-icon="check"
          :disabled="busy || blocksOwnApproval || note.length > 500"
          @click="$emit('approve', note)"
          >{{ t("approve") }}</v-btn
        >
        <v-btn
          class="sd-modern-button"
          variant="outlined"
          prepend-icon="close"
          :disabled="busy || note.length > 500"
          @click="$emit('reject', note)"
          >{{ t("reject") }}</v-btn
        >
        <v-btn
          v-if="canWrite"
          class="sd-modern-button sd-modern-button--inline"
          variant="text"
          :disabled="busy"
          @click="$emit('cancel')"
          >{{ t("cancel_request") }}</v-btn
        >
      </template>
      <template v-else-if="state === 'waiting' || state === 'scheduled' || state === 'sending'">
        <v-btn
          v-if="canWrite"
          class="sd-modern-button"
          variant="outlined"
          :prepend-icon="state === 'sending' ? 'pause' : 'close'"
          :loading="busy"
          @click="$emit('cancel')"
          >{{
            t(state === "waiting" ? "cancel_request" : state === "scheduled" ? "cancel_sending" : "stop_batches")
          }}</v-btn
        >
        <span class="b-email-review-state__hint">{{
          t(state === "waiting" ? "cancel_request_help" : state === "scheduled" ? "cancel_sending_help" : "stop_batches_help", { provider })
        }}</span>
      </template>
      <template v-else-if="state === 'funds'">
        <v-btn
          v-if="hasRoute('BPageShopMarketingEmailBilling')"
          class="sd-modern-button sd-modern-button--primary"
          variant="flat"
          color="primary"
          prepend-icon="account_balance_wallet"
          :to="{ name: 'BPageShopMarketingEmailBilling' }"
          >{{ t("add_funds") }}</v-btn
        >
        <v-btn
          v-if="canWrite"
          class="sd-modern-button"
          variant="outlined"
          :loading="busy"
          @click="$emit('cancel')"
          >{{ t("stop_sending") }}</v-btn
        >
      </template>
      <template v-else-if="state === 'rejected'">
        <v-btn
          v-if="canWrite"
          class="sd-modern-button sd-modern-button--primary"
          variant="flat"
          color="primary"
          prepend-icon="edit_note"
          :loading="busy"
          @click="$emit('edit-design')"
          >{{ t("edit_design") }}</v-btn
        >
        <v-btn
          v-if="canWrite"
          class="sd-modern-button"
          variant="outlined"
          :disabled="busy"
          @click="$emit('request-again')"
          >{{ t("request_again") }}</v-btn
        >
      </template>
      <template v-else-if="state === 'sent'">
        <v-btn
          v-if="hasRoute('BPageEmailMarketingDashboard')"
          class="sd-modern-button sd-modern-button--primary"
          variant="flat"
          color="primary"
          prepend-icon="insights"
          :to="{ name: 'BPageEmailMarketingDashboard' }"
          >{{ t("view_report") }}</v-btn
        >
        <v-btn
          v-if="canWrite && hasRoute('BPageEmailMarketingSettings')"
          class="sd-modern-button"
          variant="outlined"
          prepend-icon="content_copy"
          :to="{ name: 'BPageEmailMarketingSettings' }"
          >{{ t("duplicate") }}</v-btn
        >
      </template>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import BEmailReviewSteps from "./BEmailReviewSteps.vue";

export default defineComponent({
  name: "BEmailReviewState",
  components: { BEmailReviewSteps },
  mixins: [DateMixin],
  props: {
    email: { type: Object, required: true },
    reviewer: { type: Object, default: null },
    canReview: { type: Boolean, default: false },
    blocksOwnApproval: { type: Boolean, default: false },
    canWrite: { type: Boolean, default: false },
    // Billing queue row of this campaign: { sends, remaining, ... }.
    queue: { type: Object, default: null },
    price: { type: Object, default: null },
    wallet: { type: Object, default: null },
    recipients: { type: Number, default: null },
    batchSize: { type: Number, default: 0 },
    runMinutes: { type: Number, default: 0 },
    waitDays: { type: Number, default: 0 },
    provider: { type: String, default: "" },
    busy: { type: Boolean, default: false },
  },
  emits: ["cancel", "approve", "reject", "edit-design", "request-again"],
  data() {
    return { note: "" };
  },
  computed: {
    lifecycle() {
      return this.email.meta?.lifecycle || {};
    },
    state() {
      const email = this.email;
      if (email.sent) return "sent";
      if (email.approve === "REJECT") return "rejected";
      if (email.approve === "ACCEPT") {
        if (this.lifecycle.waiting_funds_at && email.error) return "funds";
        if (email.sends > 0 || this.lifecycle.started_at) return "sending";
        return "scheduled";
      }
      return this.canReview ? "review" : "waiting";
    },
    tone() {
      return {
        sent: "",
        rejected: "sd-modern-status__dot--error",
        funds: "sd-modern-status__dot--error",
        sending: "sd-modern-status__dot--success",
        scheduled: "b-email-review-state__dot-primary",
        review: "sd-modern-status__dot--warning",
        waiting: "sd-modern-status__dot--warning",
      }[this.state];
    },
    label() {
      return this.t("label_" + (this.state === "review" ? "waiting" : this.state));
    },
    reviewerName() {
      if (this.email.user_id && this.reviewer && this.email.user_id !== this.reviewer.id)
        return this.t("a_teammate");
      return this.reviewer?.name || this.t("the_reviewer");
    },
    requesterName() {
      return this.lifecycle.requested_by?.name || this.t("a_teammate");
    },
    reviewNote() {
      const note = this.lifecycle.review_note;
      return typeof note === "string" && note.trim() ? note.trim() : null;
    },
    sent() {
      return this.queue?.sends ?? this.email.sends ?? 0;
    },
    remaining() {
      return this.queue?.remaining ?? Math.max(0, (this.recipients || 0) - this.sent);
    },
    total() {
      return this.sent + this.remaining;
    },
    percent() {
      return this.total ? Math.min(100, Math.round((this.sent / this.total) * 100)) : 0;
    },
    startedAt() {
      return this.lifecycle.started_at || null;
    },
    otherError() {
      return !!this.email.error && this.state === "sending";
    },
    sendLine() {
      return this.email.schedule_at
        ? this.t("step_sends_at", { date: this.getLocalTimeString(this.email.schedule_at) })
        : this.t("step_sends_soon", { minutes: this.runMinutes });
    },
    steps() {
      const name = this.reviewerName;
      if (this.state === "scheduled")
        return [this.t("step_requested"), this.t("step_approved", { name }), this.sendLine];
      return [this.t("step_requested"), this.t("step_review", { name }), this.sendLine];
    },
    stepsCurrent() {
      return { waiting: 1, scheduled: 2 }[this.state] ?? null;
    },
    fee() {
      if (!this.price || this.recipients === null) return null;
      return this.money(this.recipients * this.price.per_email);
    },
    title() {
      const name = this.reviewerName;
      switch (this.state) {
        case "waiting":
          return this.t("waiting_title", { name });
        case "review":
          return this.t("review_title", { name: this.requesterName });
        case "scheduled":
          return this.email.schedule_at
            ? this.t("scheduled_title", { date: this.getLocalTimeString(this.email.schedule_at) })
            : this.t("approved_title", { minutes: this.runMinutes });
        case "rejected":
          return this.t("rejected_title", { name });
        case "sending":
          return this.t("sending_title", { sent: this.$n(this.sent), total: this.$n(this.total), provider: this.provider });
        case "funds":
          return this.t("funds_title");
        default:
          return this.t("sent_title", {
            count: this.$n(this.email.sends || 0),
            date: this.getLocalTimeString(this.lifecycle.finished_at || this.email.updated_at),
          });
      }
    },
    body() {
      const when = (date) => (date ? this.getFromNowString(date) : "");
      switch (this.state) {
        case "waiting":
          return this.t("waiting_body", { when: when(this.lifecycle.requested_at), name: this.reviewerName });
        case "review":
          return this.t("review_body", {
            count: this.recipients === null ? "—" : this.$n(this.recipients),
            date: this.email.schedule_at ? this.getLocalTimeString(this.email.schedule_at) : this.t("when_approved"),
            fee: this.fee || "—",
          });
        case "scheduled":
          return this.t("scheduled_body", { when: when(this.lifecycle.reviewed_at), provider: this.provider });
        case "rejected":
          return this.t("rejected_body", { when: when(this.lifecycle.reviewed_at) });
        case "sending":
          return this.t("sending_body", { minutes: this.runMinutes, provider: this.provider });
        case "funds": {
          const need = this.price ? this.money(Math.min(this.remaining, this.batchSize || this.remaining) * this.price.per_email) : "—";
          return this.wallet?.access && this.wallet.free != null
            ? this.t("funds_body", { sent: this.$n(this.sent), total: this.$n(this.total), need, free: this.money(this.wallet.free) })
            : this.t("funds_body_hidden", { sent: this.$n(this.sent), total: this.$n(this.total), need });
        }
        default:
          return this.t("sent_body");
      }
    },
  },
  watch: {
    "email.id"() {
      this.note = "";
    },
  },
  methods: {
    t(key, params = {}) {
      return this.$t("email_builder.review.state." + key, params);
    },
    hasRoute(name) {
      return !!this.$router?.hasRoute?.(name);
    },
    initials(text) {
      return (text || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join("");
    },
    money(amount) {
      const currency = this.price?.currency;
      const digits = amount > 0 && amount < 0.01 ? 4 : 2;   // under one cent stays visible
      try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: digits }).format(amount);
      } catch {
        return `${Number(amount).toFixed(digits)} ${currency || ""}`.trim();
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-review-state {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 22px;
  border-inline-start: 4px solid #e0a100;
  &.is-scheduled {
    border-inline-start-color: rgb(var(--v-theme-primary));
  }
  &.is-sending {
    border-inline-start-color: #2e9e5b;
  }
  &.is-rejected,
  &.is-funds {
    border-inline-start-color: #d1343c;
  }
  &.is-sent {
    border-inline-start-color: #9aa0a8;
  }

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 25px;
  }
  > p {
    margin: -6px 0 0;
    font-size: 14px;
    line-height: 21px;
  }
  &__note {
    max-width: 560px;
  }
  &__dot-primary {
    background: rgb(var(--v-theme-primary));
  }
  &__quote {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), 0.04);
    font-size: 13px;
    line-height: 19px;
    > span:first-child {
      display: grid;
      place-items: center;
      flex: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #d9c3e8;
      color: #4a2c63;
      font-size: 11px;
      font-weight: 600;
    }
    b {
      display: block;
      font-weight: 600;
    }
  }
  &__progress {
    height: 8px;
    border-radius: 4px;
    background: rgba(var(--v-theme-on-surface), 0.08);
    overflow: hidden;
    > span {
      display: block;
      height: 100%;
      border-radius: 4px;
      background: #2e9e5b;
    }
  }
  &.is-funds &__progress > span {
    background: #d1343c;
  }
  &__meta {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
    font-variant-numeric: tabular-nums;
  }
  &__small {
    margin: 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
    &.is-error {
      color: rgb(var(--v-theme-error));
    }
  }
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding-block-start: 4px;
  }
  &__hint {
    flex: 1 1 200px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
}
</style>
