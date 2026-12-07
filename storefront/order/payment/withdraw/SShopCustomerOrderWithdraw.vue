<template>
  <div v-if="alreadyWithdrawn" class="s-order-card s-order-card--plain">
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
    <p v-else-if="deadlineText" class="s-order-muted">
      {{ $t("order_page.withdraw.until", { date: deadlineText }) }}
    </p>

    <p v-if="policyText" class="s-order-muted text-pre-wrap">
      {{ policyText }}
    </p>

    <p v-if="!supportsAutomaticRefund" class="s-order-muted">
      {{ $t("order_page.withdraw.no_auto_refund") }}
    </p>

    <v-btn
      v-else-if="canWithdraw"
      :loading="busy"
      class="s-order-btn ms-n2"
      color="error"
      prepend-icon="assignment_return"
      variant="text"
      @click="dialog = true"
    >
      {{ $t("order_page.withdraw.action") }}
    </v-btn>

    <s-order-dialog
      v-model="dialog"
      :title="$t('order_page.withdraw.confirm_title')"
      icon="assignment_return"
      max-width="520"
    >
      <p>{{ $t("order_page.withdraw.confirm_message") }}</p>

      <v-checkbox
        v-model="confirmed"
        :label="$t('order_page.withdraw.confirm_check')"
        class="s-order-withdraw__check"
        color="primary"
        hide-details
      />

      <template #actions>
        <v-btn class="s-order-btn" variant="text" @click="dialog = false">
          {{ $t("global.actions.cancel") }}
        </v-btn>
        <v-btn
          :disabled="!confirmed"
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
import CoreMixin from "@selldone/components-vue/mixin/CoreMixin.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import SOrderDialog from "../../card/SOrderDialog.vue";
import "../../card/order-card.scss";

export default defineComponent({
  name: "SShopCustomerOrderWithdraw",

  mixins: [CoreMixin, DateMixin],
  components: { SOrderDialog },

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

    canWithdraw(): boolean {
      return !!(
        this.withdrawOrder?.enabled &&
        this.withdrawOrder?.eligible &&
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

  methods: {
    submitWithdrawOrder() {
      if (!this.confirmed) return;

      const shop = (this as any).getShop?.();
      const shopName = shop?.name || (this.order as any)?.shop?.name;

      this.busy = true;
      const url =
        this.withdrawOrder?.url ||
        window.XAPI.POST_ORDER_BASKET_WITHDRAW(shopName, (this.order as any).id);

      axios
        .post(url, { confirm: true })
        .then(({ data }: Record<string, any>) => {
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
          NotificationService.showLaravelError(error);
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
