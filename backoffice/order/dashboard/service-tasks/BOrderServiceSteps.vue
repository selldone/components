<template>
  <!-- What the order still needs before the service can start; the current step links to the card that finishes it. -->
  <div class="b-order-service-steps">
    <h3>{{ $t("order_service.progress.before_start") }}</h3>
    <ol :style="{ '--steps': steps.length }">
      <li v-for="(step, index) in steps" :key="step.key" :class="'b-order-service-steps__' + stateOf(index)" :aria-current="index === current ? 'step' : undefined">
        <span class="b-order-service-steps__mark">
          <b-order-processing-icon v-if="step.done" name="check" :size="15" />
          <template v-else>{{ $n(index + 1) }}</template>
        </span>
        <div>
          <strong>{{ $t("order_service.progress.step." + step.key) }}</strong>
          <span class="service-muted">{{ step.text }}</span>
          <v-btn v-if="index === current && step.action" variant="text" color="primary" class="service-link" @click="step.go">
            {{ step.action }}<template #append><b-order-processing-icon :name="step.icon ?? 'chevron'" :size="16" :class="{ 'service-next': !step.icon }" /></template>
          </v-btn>
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

export type ServiceStep = { key: string; done: boolean; text: string; action?: string; icon?: string; go?: () => void };
const props = defineProps<{ steps: ServiceStep[] }>();
const current = computed(() => props.steps.findIndex((step) => !step.done));
const stateOf = (index: number) => (props.steps[index].done ? "done" : index === current.value ? "now" : "wait");
</script>

<style lang="scss" scoped>
.b-order-service-steps {
  padding: 16px 18px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 12px;
  background: var(--sd-modern-inset);

  h3 { margin: 0 0 14px; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 20px; letter-spacing: 0; }
  ol { display: grid; grid-template-columns: repeat(var(--steps), minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
  li {
    position: relative;
    min-width: 0;
    // The line to the next step.
    &:not(:last-child)::before { content: ""; position: absolute; inset-inline: 34px 8px; inset-block-start: 12px; height: 2px; background: rgba(var(--v-theme-on-surface), 0.14); }
    > div { display: grid; justify-items: start; padding-block-start: 8px; padding-inline-end: 14px; }
  }
  strong { font-size: 14px; font-weight: 500; line-height: 20px; }
  // A long service name wraps instead of leaving its step.
  .service-link { min-height: 30px; :deep(.v-btn__content) { text-align: start; white-space: normal; } }
  &__mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 26px;
    height: 26px;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.3);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    color: var(--sd-modern-muted);
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
  }
  &__done {
    &::before { background: color-mix(in srgb, rgb(var(--v-theme-success)) 45%, rgb(var(--v-theme-surface))) !important; }
    .b-order-service-steps__mark { border-color: transparent; background: color-mix(in srgb, rgb(var(--v-theme-success)) 15%, rgb(var(--v-theme-surface))); color: var(--service-ok); }
  }
  &__now .b-order-service-steps__mark { border-color: transparent; background: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); }
  &__wait strong { color: var(--sd-modern-muted); font-weight: 400; }

  @container service-card (max-width: 640px) {
    padding: 14px;
    ol { grid-template-columns: minmax(0, 1fr); gap: 14px; }
    li {
      display: flex;
      gap: 12px;
      &:not(:last-child)::before { inset-inline: 12px auto; inset-block: 30px -14px; width: 2px; height: auto; }
      > div { padding: 0; }
    }
    &__mark { flex: none; }
  }
  @media (max-width: 600px), (pointer: coarse) { .service-link { min-height: 44px; } }
}
</style>
