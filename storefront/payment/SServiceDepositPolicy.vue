<template>
  <div
    v-if="deposit?.deposit_amount != null && deposit.cancel_refund != null && deposit.no_show_refund != null"
    class="s-service-deposit-policy text-start"
  >
    <p v-if="deposit.refund_reason" class="font-weight-medium" role="status">
      {{ $t(deposit.refund_reason === "no_show" ? "order_page.service.no_show" : "order_page.withdraw.withdrawn") }}
    </p>
    <dl>
      <dt class="font-weight-medium">{{ $t("basket_page.service_deposit") }}</dt>
      <dd><u-price :amount="deposit.deposit_amount" :currency="deposit.currency" /></dd>
      <template v-if="deposit.refund_reason">
        <dt>{{ $t("global.commons.refund") }}</dt>
        <dd>
          <u-price
            :amount="deposit.refund_reason === 'no_show' ? deposit.no_show_refund : deposit.cancel_refund"
            :currency="deposit.currency"
          />
        </dd>
      </template>
      <template v-else>
        <dt>{{ $t("basket_page.service_cancel_refund") }}</dt>
        <dd><u-price :amount="deposit.cancel_refund" :currency="deposit.currency" /></dd>
        <dt>{{ $t("basket_page.service_no_show_refund") }}</dt>
        <dd><u-price :amount="deposit.no_show_refund" :currency="deposit.currency" /></dd>
      </template>
    </dl>
    <p>{{ $t("basket_page.service_other_refund") }}</p>
  </div>
</template>

<script setup lang="ts">
import UPrice from "@selldone/components-vue/ui/price/UPrice.vue";

defineProps<{
  deposit: {
    currency?: string;
    deposit_amount?: number;
    cancel_refund?: number;
    no_show_refund?: number;
    refund_reason?: "customer_cancel" | "no_show";
  };
}>();
</script>

<style scoped>
.s-service-deposit-policy {
  margin-block: 12px;
  font-size: 13px;
  line-height: 1.5;
}
.s-service-deposit-policy dl {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 12px;
}
.s-service-deposit-policy dd {
  margin: 0;
  text-align: end;
}
.s-service-deposit-policy p {
  margin: 4px 0 0;
}
</style>
