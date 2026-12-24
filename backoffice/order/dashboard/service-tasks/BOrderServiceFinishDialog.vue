<template>
  <v-dialog v-model="open" max-width="520">
    <v-card class="sd-modern-widget b-order-service-finish text-start" role="alertdialog" aria-labelledby="order-service-finish-title">
      <header>
        <h2 id="order-service-finish-title">{{ $t("order_service.finish.title") }}</h2>
        <v-btn icon variant="outlined" class="sd-modern-icon-button" :aria-label="$t('global.actions.close')" @click="open = false">
          <b-order-processing-icon name="close" :size="18" />
        </v-btn>
      </header>
      <p>{{ $t(works.length ? "order_service.finish.open_work" : "order_service.finish.all_done") }}</p>
      <ul v-if="works.length">
        <li v-for="{ work, text, late } in works" :key="work.item.id">
          <img :src="getProductImage(work.item.product_id, IMAGE_SIZE_SMALL)" alt="" class="no-inv" />
          <span>
            <strong>{{ work.item.product?.title }}</strong>
            <span :class="{ 'b-order-service-finish__late': late }">{{ text }}</span>
          </span>
        </li>
      </ul>
      <p v-if="works.some((row) => row.work.rental)" class="b-order-service-finish__note">{{ $t("order_service.finish.later") }}</p>
      <footer>
        <v-btn variant="outlined" class="sd-modern-button" @click="open = false">{{ $t("order_service.finish.keep_working") }}</v-btn>
        <v-btn variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary" @click="confirm">
          <template #prepend><b-order-processing-icon name="flag" :size="18" /></template>
          {{ $t("order_service.progress.finish") }}
        </v-btn>
      </footer>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import type { ServiceWork } from "../service/service-order";

defineProps<{
  /** Services with work left, each with what is missing. */
  works: { work: ServiceWork; text: string; late: boolean }[];
}>();
const emit = defineEmits<{ confirm: [] }>();
const open = defineModel<boolean>({ default: false });
function confirm() {
  open.value = false;
  emit("confirm");
}
</script>

<style lang="scss" scoped>
.b-order-service-finish.sd-modern-widget {
  padding: 24px;
  border-radius: 20px;
  font-family: inherit;

  header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  h2 { margin: 0; font-family: inherit; font-size: 18px; font-weight: 500; line-height: 26px; letter-spacing: 0; }
  p { margin: 4px 0 16px; color: var(--sd-modern-muted); font-size: 14px; line-height: 21px; }
  ul { margin: 0; padding: 0; border: 1px solid var(--sd-modern-border); border-radius: 12px; list-style: none; }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    & + li { border-block-start: 1px solid var(--sd-modern-border); }
    img { flex: none; width: 34px; height: 34px; object-fit: cover; border-radius: 8px; background: var(--sd-modern-inset); }
    > span { display: grid; min-width: 0; font-size: 13px; line-height: 18px; color: var(--sd-modern-muted); }
    strong { color: rgb(var(--v-theme-on-surface)); font-size: 14px; font-weight: 500; line-height: 20px; overflow-wrap: anywhere; }
  }
  li > span > span {
    display: flex;
    align-items: center;
    gap: 7px;
    &::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: rgb(var(--v-theme-warning)); }
  }
  li .b-order-service-finish__late {
    color: rgb(var(--v-theme-error));
    &::before { background: rgb(var(--v-theme-error)); }
  }
  .b-order-service-finish__note { margin-block: 14px 0; font-size: 13px; line-height: 19px; }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    margin-block-start: 20px;
    > .v-btn { min-height: 44px; font-size: 14px; }
  }
  @media (max-width: 600px) { footer { flex-direction: column-reverse; } }
}
</style>
