<template>
  <!-- A folded service at a glance: how far it is, what is next and what follows. -->
  <div class="b-order-service-overview">
    <div class="b-order-service-overview__share">
      <span v-if="steps" class="b-order-service-overview__track" aria-hidden="true">
        <i v-for="step in steps" :key="step.key" :data-state="step.state"><b-order-processing-icon :name="step.state === 'done' ? 'check' : step.icon" :size="12" :class="{ 'service-turn': step.state !== 'done' }" /></i>
      </span>
      <b-order-service-meter v-else :values="work.tasks.map((task) => task.progress)" />
      <span class="service-muted">{{ caption }}</span>
    </div>
    <div class="b-order-service-overview__next" :class="{ 'b-order-service-overview__next--late': current?.state === 'late' }">
      <strong><bdi>{{ next }}</bdi></strong>
      <span v-if="then" class="service-muted" :title="then"><bdi>{{ then }}</bdi></span>
    </div>
  </div>
</template>

<script lang="ts">
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BOrderServiceMeter from "../service/BOrderServiceMeter.vue";
import { factLine, rentalJourney, serviceFormat } from "../service/service-order";

export default {
  name: "BOrderServiceOverview",
  components: { BOrderProcessingIcon, BOrderServiceMeter },
  props: {
    /** One row of `serviceWork`. */
    work: { type: Object, required: true },
    currency: { type: String, required: true },
    now: { type: Number, required: true },
    vendor: { type: Boolean, default: false },
  },
  computed: {
    steps() {
      const { item, rental } = this.work;
      return rental && rentalJourney({ item, rental, currency: this.currency, vendor: this.vendor, now: this.now }, serviceFormat(this.getCurrentLanguage().full_locale, this.now), this.$t);
    },
    /** The step in hand, or the last one that was done. */
    current() {
      return this.steps && (this.steps.find((step) => ["now", "late"].includes(step.state)) ?? this.steps.findLast((step) => step.state === "done"));
    },
    left() {
      return this.work.tasks.filter((task) => task.progress < 100).map((task) => task.title);
    },
    caption() {
      const { rental, tasks, done } = this.work;
      if (rental) return this.$t("order_service." + (rental.returned ? "rental.returned" : rental.picked ? "rental.with_customer" : "finish.not_picked_up"));
      return this.$t("order_service.progress.tasks_done", { done: this.$n(done), total: this.$n(tasks.length) }, tasks.length);
    },
    next() {
      if (this.current) return this.current.title;
      return this.left.length ? this.$t("order_service.progress.next", { task: this.left[0] }) : this.$t("order_service.progress.no_task_left");
    },
    then() {
      if (this.current) return factLine(this.current.lines);
      if (this.left.length > 1) return this.$t("order_service.progress.then", { tasks: factLine(this.left.slice(1)) });
      return this.left.length ? this.$t("order_service.progress.last_task") : "";
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-service-overview {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 6px 24px;
  min-width: 0;

  &__share {
    max-width: 132px;
    > :first-child { display: flex; align-items: center; height: 20px; }
    > .service-muted { display: block; white-space: nowrap; }
  }
  &__next {
    display: grid;
    align-content: start;
    min-width: 0;
    > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    strong { font-size: 13px; font-weight: 500; line-height: 20px; }
  }
  &__next--late > * { color: var(--service-bad) !important; }

  // Pickup, return and deposit as three small marks on one line.
  &__track {
    gap: 8px;
    i {
      --mark: rgb(var(--v-theme-surface));
      --line: rgba(var(--v-theme-on-surface), 0.14);
      position: relative;
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--mark);
      color: rgb(var(--v-theme-surface));
      // The line to the next mark.
      &:not(:last-child) { margin-inline-end: 28px; &::after { content: ""; position: absolute; inset-inline-start: calc(100% + 4px); width: 28px; height: 2px; background: var(--line); } }
      &[data-state="done"] {
        --mark: var(--service-ok);
        --line: color-mix(in srgb, rgb(var(--v-theme-success)) 55%, rgb(var(--v-theme-surface)));
        &:has(+ [data-state="wait"]) { --line: rgba(var(--v-theme-on-surface), 0.14); }
        &:has(+ [data-state="late"]) { --line: color-mix(in srgb, rgb(var(--v-theme-error)) 45%, rgb(var(--v-theme-surface))); }
      }
      &[data-state="now"] { --mark: rgb(var(--v-theme-on-surface)); }
      &[data-state="late"] { --mark: var(--service-bad); }
      &[data-state="wait"] { color: var(--sd-modern-muted); box-shadow: inset 0 0 0 1.5px rgba(var(--v-theme-on-surface), 0.24); }
    }
  }

  @container service-card (max-width: 760px) { grid-template-columns: minmax(0, 1fr); }
}
</style>
