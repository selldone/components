<template>
  <div v-if="alreadyWithdrawn && !order.service_deposit?.refund_reason" class="s-order-card s-order-card--plain">
    <span class="s-order-status s-order-status--red">
      {{ $t("order_page.withdraw.withdrawn") }}
    </span>
  </div>
  <div v-else-if="visible" class="s-order-card s-order-card--plain">
    <h2 class="s-order-withdraw__title">
      {{ $t("order_page.withdraw.title") }}
    </h2>

    <!-- One line about the period: still open, or already over -->
    <p v-if="expired" class="s-order-muted">
      {{
        deadlineText
          ? $t("order_page.withdraw.expired_on", { date: deadlineText })
          : $t("order_page.withdraw.expired")
      }}
    </p>
    <p v-else-if="deadlineText && canWithdraw" class="s-order-muted">
      {{ $t("order_page.withdraw.until", { date: deadlineText }) }}
    </p>

    <p v-if="policyText" class="s-order-muted text-pre-wrap">
      {{ policyText }}
    </p>

    <p v-if="!supportsAutomaticRefund && !expired" class="s-order-muted">
      {{ $t("order_page.withdraw.no_auto_refund") }}
    </p>

    <v-btn
      v-else-if="canWithdraw"
      :loading="busy"
      class="s-order-btn ms-n2"
      color="error"
      prepend-icon="assignment_return"
      variant="text"
      @click="confirmed = false; dialog = true"
    >
      {{ $t("order_page.withdraw.action") }}
    </v-btn>

    <s-order-dialog
      v-model="dialog"
      :title="$t('order_page.withdraw.confirm_title')"
      icon="assignment_return"
      max-width="520"
    >
      <p v-if="serviceRefund != null" class="d-flex flex-wrap justify-space-between ga-2">
        {{ $t("global.commons.refund") }}
        <u-price :amount="serviceRefund" :currency="order.currency" />
      </p>
      <p v-else>{{ $t("order_page.withdraw.confirm_message") }}</p>

      <v-checkbox
        v-model="confirmed"
        :label="$t(serviceRefund != null ? 'order_page.withdraw.action' : 'order_page.withdraw.confirm_check')"
        class="s-order-withdraw__check"
        color="primary"
        hide-details
      />

      <template #actions>
        <v-btn class="s-order-btn" variant="text" @click="dialog = false">
          {{ $t("global.actions.cancel") }}
        </v-btn>
        <v-btn
          :disabled="!confirmed || !canWithdraw"
          :loading="busy"
          class="s-order-btn"
          color="error"
          variant="flat"
          @click="submitWithdrawOrder"
        >
          {{ $t("order_page.withdraw.confirm_action") }}
        </v-btn>
      </template>
    </s-order-dialog>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import axios from "axios";
import { StorefrontLocalStorages } from "@selldone/core-js/helper/local-storage/StorefrontLocalStorages";
import UPrice from "@selldone/components-vue/ui/price/UPrice.vue";
import CoreMixin from "@selldone/components-vue/mixin/CoreMixin.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import SOrderDialog from "../../card/SOrderDialog.vue";
import "../../card/order-card.scss";

export default defineComponent({
  name: "SShopCustomerOrderWithdraw",

  mixins: [CoreMixin, DateMixin],
  components: { SOrderDialog, UPrice },

  props: {
    order: {
      required: true,
      type: Object,
    },
    payment: {
      default: null,
      type: Object,
    },
  },

  emits: ["request:refresh"],

  data() {
    return {
      busy: false,
      confirmed: false,
      dialog: false,
    };
  },

  computed: {
    withdrawOrder(): Record<string, any> | null {
      return (this.order as any)?.withdraw_order || null;
    },

    visible(): boolean {
      if (this.order.service_deposit?.deposit_amount != null && (this.alreadyWithdrawn || this.serviceRefund == null)) return false;
      return !!(
        this.withdrawOrder &&
        (this.withdrawOrder.enabled || this.policyText || this.alreadyWithdrawn)
      );
    },

    alreadyWithdrawn(): boolean {
      return !!(this.order as any)?.withdraw || !!this.withdrawOrder?.already_withdrawn;
    },

    policyText(): string | null {
      return this.withdrawOrder?.policy_text || null;
    },

    supportsAutomaticRefund(): boolean {
      return !!this.withdrawOrder?.payment_supports_auto_refund;
    },

    expired(): boolean {
      return !!this.withdrawOrder?.expired;
    },

    serviceRefund(): number | undefined {
      return this.withdrawOrder?.service_refund;
    },

    canWithdraw(): boolean {
      return !!(
        this.withdrawOrder?.enabled &&
        this.withdrawOrder?.eligible &&
        (this.order.service_deposit?.deposit_amount == null || Number.isFinite(this.serviceRefund)) &&
        this.supportsAutomaticRefund &&
        !this.expired &&
        !this.alreadyWithdrawn
      );
    },

    deadlineText(): string | null {
      const deadline = this.withdrawOrder?.deadline_at;
      if (!deadline) return null;
      return (this as any).getLocalTimeStringSmall(deadline);
    },
  },

  watch: {
    serviceRefund() {
      this.confirmed = false;
    },
    "order.id"() {
      this.dialog = false;
      this.confirmed = false;
    },
  },

  methods: {
    submitWithdrawOrder() {
      if (!this.confirmed || !this.canWithdraw || this.busy) return;

      const shop = (this as any).getShop?.();
      const shopName = shop?.name || (this.order as any)?.shop?.name;

      if (!shopName) return;
      const orderId = this.order.id;
      const url = window.XAPI.POST_ORDER_BASKET_WITHDRAW(shopName, orderId);
      this.busy = true;

      axios
        .post(url, {
          confirm: true,
          code: this.USER() ? undefined : StorefrontLocalStorages.GetShopHistoryGuestCodeOfOrder(orderId),
          ...(this.serviceRefund != null && { service_refund_check: this.serviceRefund }),
        })
        .then(({ data }: Record<string, any>) => {
          if (this.order.id !== orderId) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          const { basket, payment, message } = data;
          if (basket) Object.assign(this.order as any, basket);
          if (payment && (this.order as any).payment) {
            Object.assign((this.order as any).payment, payment);
          }

          this.dialog = false;
          this.confirmed = false;
          NotificationService.showSuccessAlert(
            null,
            message || this.$t("order_page.withdraw.submitted"),
          );
          this.$emit("request:refresh");
        })
        .catch((error: unknown) => {
          if (this.order.id !== orderId) return;
          NotificationService.showLaravelError(error);
          if (this.serviceRefund != null && axios.isAxiosError(error) && error.response?.status === 422) {
            this.confirmed = false;
            this.dialog = false;
            this.$emit("request:refresh");
          }
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
});
</script>

<style lang="scss" scoped>
.s-order-withdraw__title {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
}
.s-order-withdraw__check {
  margin-block-start: 8px;
  margin-inline-start: -8px;
}
</style>
