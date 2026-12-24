<template>
  <!-- Approve or decline, always inside the box of the reservations it decides. -->
  <div class="b-order-service-decision">
    <p class="service-note">
      <b-order-processing-icon name="info" :size="17" />
      <span>
        {{ $t(waiting > 1 ? "order_service.schedule.keep_many" : "order_service.schedule.keep_one") }}
        {{ services > 1 ? $t("order_service.schedule.decline_many", { count: $n(services) }) : $t("order_service.schedule.decline_one") }}
      </span>
    </p>
    <div class="b-order-service-decision__actions">
      <v-btn variant="outlined" class="sd-modern-button service-button service-button--danger" :disabled="busy" @click="$emit('decline')">
        {{ $t("order_service.schedule.decline") }}
      </v-btn>
      <v-btn variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary service-button" :loading="loading" :disabled="busy" @click="$emit('approve')">
        <template #prepend><b-order-processing-icon name="check" :size="18" /></template>
        {{ $t("order_service.schedule." + (waiting === 1 ? "approve_reservation" : waiting === 2 ? "approve_both" : "approve_all"), { count: $n(waiting) }) }}
      </v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

defineProps<{
  /** Reservations that wait for this decision. */
  waiting: number;
  /** Services in the whole order; declining cancels all of them. */
  services: number;
  busy: boolean;
  loading: boolean;
}>();
defineEmits<{ approve: []; decline: [] }>();
</script>

<style lang="scss" scoped>
.b-order-service-decision {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 24px;

  > .service-note { flex: 1 1 320px; min-width: 0; color: rgb(var(--v-theme-on-surface)); }
  &__actions { display: flex; flex-wrap: wrap; gap: 10px; }

  @container service-card (max-width: 640px) {
    > .service-note { flex-basis: 240px; }
    &__actions { flex-direction: column-reverse; width: 100%; }
  }
}
</style>
