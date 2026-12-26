<!--
  - Copyright (c) 2023. Selldone® Business OS™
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
  <s-order-card
    :title="$t('order_page.payment.title')"
    class="s-order-pay"
    icon="payment"
  >
    <template #status>{{ order.currency }}</template>

    <!-- Price breakdown: label, amount and an optional note under them -->
    <v-table class="s-order-pay__table">
          <tbody>
            <!------------ Total price ------------>

            <tr class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/baskets.svg"
                  width="24"
                />
                {{ $t("order_page.payment.total_price") }}
              </td>
              <td class="text-left">
                <template v-if="awaiting_quote">{{
                  $t(quoteLabel)
                }}</template>
                <u-price
                  v-else
                  :amount="
                    order.price +
                    wallet_paid +
                    order.discount -
                    (order.delivery_price > 0 ? order.delivery_price : 0)
                  "
                  :currency="order.currency"
                ></u-price>
              </td>
              <td></td>
            </tr>

            <!------------ Items discount (Products discount) ------------>

            <tr v-if="items_discount" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/product-discount-outline.svg"
                  width="24"
                />
                {{ $t("order_page.payment.total_items_discount") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="-items_discount"
                  :currency="order.currency"
                ></u-price>
              </td>
              <td></td>
            </tr>

            <!------------ Offer ------------>

            <tr v-if="total_offers" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/offer-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.offer") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="-total_offers"
                  :currency="order.currency"
                  not-show-zero
                ></u-price>
              </td>
              <td>
                <v-chip
                  v-for="(item, index) in offer_orders"
                  :key="index"
                  class="m-1"
                  color="blue"
                  variant="flat"
                >
                  <v-avatar start>
                    <img
                      :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)"
                    />
                  </v-avatar>

                  <u-price
                    :amount="item.amount_discount"
                    :currency="order.currency"
                  ></u-price>
                </v-chip>
              </td>
            </tr>
            <!------------ Discount Code ------------>

            <tr v-if="order.discount_order" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/discount-code-outline.svg"
                  width="24"
                />
                {{ $t("order_page.payment.discount_code") }}
                <span
                  v-if="order.discount_order.discount_code?.title"
                  :title="order.discount_order.discount_code.description"
                >
                  · {{ order.discount_order.discount_code.title }}
                </span>
              </td>
              <td class="text-left">
                <u-price
                  :amount="-discount_code_amount"
                  :currency="order.discount_order.currency"
                  not-show-zero
                ></u-price>
              </td>
            </tr>

            <!------------ Coupon ------------>
            <tr v-if="order.coupon_order" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/coupon-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.coupon") }}
                <span
                  v-if="order.coupon_order.coupon?.title"
                  :title="order.coupon_order.coupon.description"
                >
                  · {{ order.coupon_order.coupon.title }}
                </span>
              </td>
              <td class="text-left">
                <u-price
                  :amount="-coupon_amount"
                  :currency="order.coupon_order.currency"
                  not-show-zero
                ></u-price>
              </td>
            </tr>

            <!------------ Customer Club ------------>
            <tr v-if="order.club_order && club" class="text-start">
              <td>
                <img
                  :src="club.icon_outline"
                  class="mx-2"
                  height="24"
                  width="24"
                />

                {{ $t("global.commons.customer_club") }}
                <span :title="order.club_order.club.description">
                  · {{ $t(club.name) }}
                </span>
              </td>
              <td class="text-left">
                <u-price
                  :amount="-club_amount"
                  :currency="order.club_order.currency"
                  not-show-zero
                ></u-price>
              </td>
            </tr>

            <!------------ Lottery ------------>
            <tr v-if="order.lottery_order" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/lottery-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.prize") }}
              </td>
              <td v-if="order.lottery_order.amount_discount" class="text-left">
                <u-price
                  :amount="-lottery_amount"
                  :currency="order.lottery_order.currency"
                ></u-price>
              </td>
              <td
                v-else-if="order.lottery_order.product"
                :title="order.lottery_order.product.title"
                class="text-center"
              >
                <div class="d-flex align-center">
                  <router-link
                    :to="{
                      name: window.$storefront.routes.PRODUCT_PAGE,
                      params: { product_id: order.lottery_order.product.id },
                    }"
                  >
                    <v-avatar class="me-2 hover-scale" size="28">
                      <img
                        :src="
                          getShopImagePath(order.lottery_order.product.icon)
                        "
                      />
                    </v-avatar>
                  </router-link>

                  <div class="flex-grow-1">
                    {{ order.lottery_order.product.title?.limitWords(4) }}
                  </div>
                </div>
              </td>
              <td v-else></td>

              <td>
                <variant-item-view-micro
                  v-if="order.lottery_order.variant"
                  :product-variant="order.lottery_order.variant"
                ></variant-item-view-micro>
              </td>
            </tr>

            <!------------ Cross Selling ------------>
            <tr v-if="total_cross_sells_discount" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/cross-sell-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.extra_discount") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="-total_cross_sells_discount"
                  :currency="order.currency"
                ></u-price>
              </td>

              <td></td>
            </tr>

            <!------------ Shipping ------------>

            <tr v-if="isPhysical && delivery_info" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/shipping-outline.svg"
                  width="24"
                />
                {{ $t("order_page.payment.delivery_fee") }}
              </td>
              <td class="text-left">
                <u-price
                  v-if="order.delivery_price >= 0"
                  :amount="order.delivery_price"
                  :currency="order.currency"
                ></u-price>

                <span v-else>{{
                  $t("order_page.payment.delivery_fee_after")
                }}</span>
              </td>
              <td />
            </tr>

            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 👛 ROW ▶ Wallet (Customer Wallet) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <s-order-payment-row-wallet
              v-if="order.wallet_transaction"
              :wallet-transaction="order.wallet_transaction"
            >
            </s-order-payment-row-wallet>

            <!------------ Subtotal: shown when tax is added on top of it ------------>

            <tr v-if="order.tax && !order.tax_included" class="text-start">
              <td>
                {{ $t("order_page.payment.total_order_price_before_tax") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="order.price"
                  :currency="order.currency"
                ></u-price>
              </td>
              <td></td>
            </tr>

            <!------------ Tax ------------>

            <tr v-if="order.tax" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/tax-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.tax") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="order.tax"
                  :currency="order.currency"
                ></u-price>
              </td>
              <td>
                <span v-if="order.tax_included">{{
                  $t("global.commons.tax_included")
                }}</span>
              </td>
            </tr>

            <!------------ Tax Shipping ------------>

            <tr v-if="order.tax_shipping" class="text-start">
              <td>
                <img
                  class="mx-2"
                  height="24"
                  src="../../../assets/icons/shipping-tax-outline.svg"
                  width="24"
                />
                {{ $t("global.commons.tax_shipping") }}
              </td>
              <td class="text-left">
                <u-price
                  :amount="order.tax_shipping"
                  :currency="order.currency"
                ></u-price>
              </td>
              <td></td>
            </tr>

          </tbody>
    </v-table>

    <div class="s-order-part s-order-pay__sum">
      <strong>{{ $t("order_page.payment.total") }}</strong>
      <span v-if="awaiting_quote">{{
        $t(quoteLabel)
      }}</span>
      <u-price
        v-else
        :amount="final_price"
        :currency="order.currency"
        class="s-order-pay__total"
      ></u-price>
    </div>

    <!-- Payment state and records: gift cards, bills, pending and settled payments -->
    <div class="s-order-inset s-order-pay__inset">
    <div class="s-order-pay__state">
      <span v-if="isRequireAction" class="s-order-status s-order-status--amber">
        {{ $t("order_page.payment.payment_waiting") }}
      </span>
      <span v-if="isProcessing" class="s-order-status s-order-status--theme">
        {{ $t("global.transaction_status.Processing") }}
      </span>
      <span v-if="isCanceled" class="s-order-status s-order-status--red">
        {{ $t("global.transaction_status.Canceled") }}
      </span>
      <span v-if="isSucceeded" class="s-order-status s-order-status--green">
        {{ $t("order_page.payment.payment_completed") }}
      </span>
      <span v-if="isTestPayment" class="s-order-muted">
        {{ $t("global.status.test") }}
      </span>
      <span v-if="order.subscription_id" class="s-order-muted">
        {{ $t("order_page.payment.by_subscription") }}
      </span>
      <time v-if="paid_at" class="s-order-muted s-order-pay__when">
        {{ getLocalTimeStringSmall(paid_at) }}
      </time>
    </div>

    <dl v-if="paid_differs" class="s-order-rows">
      <dt>
        {{ $t("order_page.payment.buyer_payment") }}
        <span v-if="order.tax">+ {{ $t("global.commons.tax") }}</span>
      </dt>
      <dd>
        <u-price :amount="total_payed" :currency="order.currency"></u-price>
      </dd>
    </dl>

    <s-service-deposit-policy
      v-if="order.service_deposit && (order.service_deposit.refund_reason || (!isOrderCanceled && !order.reject && !order.withdraw))"
      :deposit="order.service_deposit"
    />
    <dl v-if="order.service_deposit && !order.service_deposit.bill_id && !isOrderCanceled && !order.reject && !order.withdraw" class="s-order-rows">
      <template v-if="!payment">
        <dt>
          {{ $t(firstPaymentLabel) }}
          <template v-if="order.service_deposit.paid"> · {{ $t("order_page.payment.payment_completed") }}</template>
        </dt>
        <dd><u-price :amount="order.service_deposit.amount" :currency="order.currency" /></dd>
      </template>
      <dt>{{ $t("basket_page.service_balance") }}</dt>
      <dd><u-price :amount="order.service_deposit.remaining" :currency="order.currency" /></dd>
    </dl>

    <!-- Advance and cash split, until both payments are listed below as records -->
    <dl v-if="cod_deposit && !(advance_payment && payment)" class="s-order-rows">
      <dt>
        {{ $t(isOrderCanceled ? "global.payment_form.cod_advance.advance"
          : cod_deposit.paid ? "global.payment_form.cod_advance.paid"
          : "global.payment_form.cod_advance.online_now") }}
      </dt>
      <dd><u-price :amount="cod_deposit.amount" :currency="cod_deposit.currency" /></dd>
      <template v-if="!isOrderCanceled">
        <dt>{{ $t(isPayed ? "global.payment_form.cod_advance.paid_at_delivery"
          : "global.payment_form.cod_advance.at_delivery") }}</dt>
        <dd><u-price :amount="cod_deposit.remaining" :currency="cod_deposit.currency" /></dd>
      </template>
    </dl>
    <p v-if="cod_deposit && !cod_deposit.paid && !isOrderCanceled" class="s-order-muted" role="status">
      {{ $t("global.payment_form.cod_advance.pending") }}
    </p>

    <v-table class="s-order-pay__table s-order-pay__records">
          <tbody>
            <!------------ Gift cards ------------>
            <s-shop-row-customer-payment-gift-card
              v-for="giftcard in order.gift_cards"
              :key="'gif' + giftcard.number"
              :giftcard="giftcard"
            >
            </s-shop-row-customer-payment-gift-card>

            <!------------ Bills (For service or subscriptions) ------------>

            <template v-for="(bill, index) in bills" :key="'bl-' + index">
              <!-- One bill: its state, date and amount; a paid bill opens its payment records -->
              <tr
                :class="{ pp: bill.payment || bill.gift_cards?.length }"
                class="s-order-pay__bill"
                @click="
                  expanded_bill = expanded_bill === bill.id ? null : bill.id
                "
              >
                <td>
                  <span
                    :class="`s-order-status--${
                      bill.status === BillStatus.PAYED.code
                        ? 'green'
                        : bill.status === BillStatus.CANCELED.code
                          ? 'red'
                          : 'amber'
                    }`"
                    class="s-order-status"
                  >
                    {{ $t("global.commons.bill") }} {{ bill.id }}
                  </span>
                  <v-icon
                    v-if="bill.gift_cards?.length || bill.payment"
                    :class="{ 'rotate-180': expanded_bill === bill.id }"
                    size="16"
                    >expand_more
                  </v-icon>
                  <small v-if="isCashReviewPending(bill)" class="d-block" role="status">
                    {{ $t("order_page.payment.cash_review_pending") }}
                  </small>
                  <small v-else-if="order.service_deposit?.bill_id === bill.id" class="d-block">
                    {{ $t("basket_page.service_balance") }}
                  </small>
                  <small v-else-if="bill.cash_receipt_status === 'received' && bill.status === BillStatus.PAYED.code" class="d-block">
                    {{ $t("global.actions.cash_payment") }} · {{ $t("order_page.payment.payment_completed") }}
                  </small>
                  <small v-else-if="bill.cash_receipt_status === 'declined' && bill.status === BillStatus.PENDING.code" class="d-block">
                    {{ $t("global.actions.cash_payment") }} · {{ $t("global.status.rejected") }}
                  </small>
                  <small v-else-if="bill.status === BillStatus.PENDING.code && !bill.payment?.payment_at" class="d-block">
                    {{ $t("order_page.payment.not_paid_yet") }}
                  </small>
                  <small
                    v-if="bill.payment?.payment_at"
                    :title="$t('global.commons.payment_date')"
                    class="d-block"
                  >
                    {{ getLocalTimeStringSmall(bill.payment.payment_at) }}
                  </small>
                </td>
                <td class="text-left">
                  <u-price
                    :amount="bill.price"
                    :currency="bill.currency"
                  ></u-price>
                </td>

                <td
                  v-if="
                    bill.payment?.status ===
                    TransactionStatus.RequireCapture.code
                  "
                >
                  {{
                    $t(
                      "order_page.payment.payment_is_in_require_capture_message",
                    )
                  }}
                </td>
                <td
                  v-else-if="
                    !isSubscription /*Manual payment not supported for subscription!*/ &&
                    bill.status === BillStatus.PENDING.code &&
                    !isCashReviewPending(bill) && !balanceBlocked(bill)
                  "
                >
                  <v-btn
                    v-if="current_bill_waiting === bill"
                    block
                    class="s-order-btn"
                    color="primary"
                    variant="flat"
                    @click.stop="goToPaymentBill(bill)"
                  >
                    {{ $t("global.actions.pay_now") }}
                  </v-btn>
                  <template v-else-if="!isCashReviewPending(current_bill_waiting)">
                    {{ $t("order_page.payment.settle_the_earlier_bill_first") }}
                  </template>
                </td>
                <td v-else-if="order.service_deposit?.bill_id === bill.id && bill.status === BillStatus.PENDING.code &&
                  !order.service_deposit.gateways?.length && !isOrderCanceled && !order.reject && !order.withdraw">
                  {{ $t("global.actions.online_payment") }} · {{ $t("global.commons.unavailable") }}
                </td>
              </tr>

              <template v-if="expanded_bill === bill.id">
                <!------------ Bills (For service / subscriptions)  > Gift cards ------------>
                <s-shop-row-customer-payment-gift-card
                  v-for="giftcard in bill.gift_cards"
                  :key="'bl-' + index + 'gif' + giftcard.number"
                  :class="{ 'no-border-bottom-tr': bill.payment }"
                  :giftcard="giftcard"
                  class="fadeIn"
                  sub
                >
                </s-shop-row-customer-payment-gift-card>

                <!------------ Bills (For service / subscriptions)  > Payment ------------>

                <s-shop-row-customer-payment-record
                  v-if="bill.payment"
                  :key="'bl-pay' + index"
                  :payment="bill.payment"
                  class="fadeIn"
                  sub
                >
                </s-shop-row-customer-payment-record></template></template>

            <!------------ Pending Payments ------------>
            <s-shop-row-customer-pending-payment
              v-for="(transaction_pending, index) in transactions_pending"
              :key="'pp' + index"
              :transaction="transaction_pending"
              :order="order"
            >
            </s-shop-row-customer-pending-payment>

            <!------------ Payment ------------>

            <s-shop-row-customer-payment-record
              v-if="advance_payment"
              :payment="advance_payment"
              :payment-label="$t('global.payment_form.cod_advance.advance')"
              dated
            />
            <s-shop-row-customer-payment-record
              v-if="payment"
              :is-subscribed="isSubscription && order.status === 'Payed'"
              :is-unsubscribed="isSubscription && order.status === 'Canceled'"
              :payment="payment"
              :payment-label="order.service_deposit?.paid ? $t(firstPaymentLabel) + ' · ' + $t('order_page.payment.payment_completed') :
                cod_deposit ? $t('global.payment_form.cod_advance.paid_at_delivery') : undefined"
              :dated="!paid_at"
            >
            </s-shop-row-customer-payment-record>

            <!------------ Cashback ------------>
            <s-order-payment-row-cashback :order="order">
            </s-order-payment-row-cashback>
          </tbody>
    </v-table>
    </div>

    <!-- Subscription portal of the payment provider: billing history, plans and saved cards -->
    <div v-if="has_subscription_portal" class="s-order-pay__portal">
      <v-btn
        :loading="busy_portal"
        :prepend-icon="cache_portal ? 'check_circle' : 'credit_card'"
        append-icon="open_in_new"
        class="s-order-btn"
        color="primary"
        variant="text"
        @click="createMyPortalUrl()"
      >
        {{ $t("order_page.payment.portal") }}
      </v-btn>
      <p class="s-order-muted">{{ $t("order_page.payment.portal_note") }}</p>
    </div>

    <!-- Order documents and other actions of the page that shows this card -->
    <slot name="actions" />
  </s-order-card>
  <s-shop-customer-order-withdraw
    v-if="order && withdraw"
    :order="order"
    :payment="payment"
    @request:refresh="$emit('request:refresh')"
  /></template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";

import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import { GtagEcommerce } from "../../../plugins/gtag/GtagEcommerce";
import SShopRowCustomerPaymentGiftCard from "../../../storefront/order/payment/rows/SShopRowCustomerPaymentGiftCard.vue";
import SShopRowCustomerPaymentRecord from "../../../storefront/order/payment/rows/SShopRowCustomerPaymentRecord.vue";
import SShopRowCustomerPendingPayment from "../../../storefront/order/payment/rows/SShopRowCustomerPendingPayment.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import UPaymentCard from "../../../ui/payment/card/UPaymentCard.vue";
import { URLHelper } from "@selldone/core-js/helper/url/URLHelper";
import { TransactionStatus } from "@selldone/core-js/enums/payment/TransactionStatus";
import { Basket, Bill, PriceHelper } from "@selldone/core-js";
import SOrderPaymentRowWallet from "@selldone/components-vue/storefront/order/payment/rows/SOrderPaymentRowWallet.vue";
import SOrderPaymentRowCashback from "@selldone/components-vue/storefront/order/payment/rows/SOrderPaymentRowCashback.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import CoreMixin from "@selldone/components-vue/mixin/CoreMixin.ts";
import ClubMixin from "@selldone/components-vue/mixin/club/ClubMixin.ts";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";

import SShopCustomerOrderWithdraw from "./withdraw/SShopCustomerOrderWithdraw.vue";
import SServiceDepositPolicy from "@selldone/components-vue/storefront/payment/SServiceDepositPolicy.vue";
import SOrderCard from "../card/SOrderCard.vue";
export default {
  name: "SShopCustomerOrderPaymentWidget",
  mixins: [DateMixin, CoreMixin, ClubMixin, CurrencyMixin],

  components: {
    SServiceDepositPolicy,
    SOrderCard,
    SShopCustomerOrderWithdraw,
    SOrderPaymentRowCashback,
    SOrderPaymentRowWallet,
    UPaymentCard,
    SShopRowCustomerPendingPayment,
    SShopRowCustomerPaymentRecord,
    SShopRowCustomerPaymentGiftCard,
    VariantItemViewMicro,
  },
  props: {
    order: {
      require: true,
      type: Object,
    },
    /** The page shows the withdrawal block itself when this is off. */
    withdraw: {
      default: true,
      type: Boolean,
    },
  },
  emits: ["request:refresh"],

  data: function () {
    return {
      TransactionStatus: TransactionStatus,
      PhysicalOrderStates: Basket.PhysicalOrderStates,
      BillStatus: Bill.Status,

      busy_try_pay: false,

      expanded_bill: null,

      //-------------------------
      busy_portal: false,
      cache_portal: null,
    };
  },

  computed: {
    /**
     * 👛 Paid by customer wallet
     * @return {*|number}
     */
    wallet_paid() {
      return this.order.wallet_transaction
        ? this.order.wallet_transaction.amount
        : 0;
    },
    isPhysical() {
      return this.order.type === ProductType.PHYSICAL.code;
    },
    isVirtual() {
      return this.order.type === ProductType.VIRTUAL.code;
    },
    isFile() {
      return this.order.type === ProductType.FILE.code;
    },
    isService() {
      return this.order.type === ProductType.SERVICE.code;
    },
    isSubscription() {
      return this.order.type === ProductType.SUBSCRIPTION.code;
    },
    transactions_pending() {
      if (this.order.bills?.some((bill) => this.isCashReviewPending(bill))) return [];
      if (this.order.service_deposit && (this.isOrderCanceled || this.order.reject || this.order.withdraw ||
        (this.order.service_deposit.settled && !this.order.bills?.some(bill => bill.status === Bill.Status.PENDING.code)))) return [];
      const transactions = this.order.transactions_pending ?? [];
      if (!this.cod_deposit) return transactions;
      if (this.isOrderCanceled) return [];

      // The advance can be paid while the order still awaits collection of the cash balance.
      return transactions.filter((transaction) => Boolean(transaction.cod) === this.cod_deposit.paid);
    },

    cod_deposit() {
      return this.order.cod_deposit;
    },

    advance_payment() {
      const advance = this.order.cod_advance_payment;
      return this.cod_deposit?.paid && advance?.payment_at ? advance : null;
    },

    firstPaymentLabel() {
      const deposit = this.order.service_deposit;
      return deposit?.deposit_amount < deposit?.amount
        ? "global.payment_form.cod_advance.advance"
        : "basket_page.service_deposit";
    },
    isOrderCanceled() {
      return this.order.status === Basket.Status.Canceled.code;
    },

    payment() {
      return this.order.payment;
    },
    gateway() {
      if (!this.payment) return null;
      return this.payment.gateway;
    },

    isPayed() {
      return this.order.status === "Payed" && (!this.order.service_deposit || this.order.service_deposit.settled);
    },

    isRequireAction() {
      return (
        !this.isPayed &&
        this.transactions_pending.some(
          (item) => item.status === "RequireAction",
        )
      );
    },
    isProcessing() {
      return (
        !this.isPayed &&
        this.transactions_pending.some((item) => item.status === "Processing")
      );
    },
    isCanceled() {
      return (
        this.isOrderCanceled ||
        (!this.isPayed && this.transactions_pending.some((item) => item.status === "Canceled"))
      );
    },
    isSucceeded() {
      return this.isPayed;
    },

    isTestPayment() {
      return this.payment && !this.payment.livemode;
    },

    isCOD() {
      return this.codEnable && this.order.status === Basket.Status.COD.code;
    },

    delivery_info() {
      return this.order.delivery_info;
    },

    transportationTypeObject() {
      if (!this.delivery_info) return null;
      return ShopTransportations[this.delivery_info.type];
    },

    offer_orders() {
      return this.order.offer_orders;
    },
    total_offers() {
      if (!this.offer_orders) return 0;
      let sum = 0;

      this.offer_orders.forEach((item) => (sum += item.amount_discount));

      return sum;
    },

    discount_code_amount() {
      return this.order.discount_order
        ? this.order.discount_order.amount_discount
        : 0;
    },

    coupon_amount() {
      return this.order.coupon_order
        ? this.order.coupon_order.amount_discount
        : 0;
    },

    club_amount() {
      return this.order.club_order ? this.order.club_order.amount_discount : 0;
    },

    lottery_amount() {
      return this.order.lottery_order
        ? this.order.lottery_order.amount_discount
        : 0;
    },

    items_discount() {
      const out =
        this.order.discount -
        (this.total_offers +
          this.discount_code_amount +
          this.coupon_amount +
          this.club_amount +
          this.lottery_amount +
          this.total_cross_sells_discount);

      return PriceHelper.FixPrecisionForCurrency(out, this.order.currency);
    },

    /** A service request has no price until the seller sends the bill. */
    awaiting_quote() {
      return (
        this.order.type === ProductType.SERVICE.code &&
        this.order.status === Basket.Status.Reserved.code &&
        !this.order.price
      );
    },

    quoteLabel() {
      return this.order.items?.some(item => item.vendor_service_state)
        ? "global.commons.not_set"
        : "global.commons.waiting_review";
    },

    /** What the order comes to: its price plus the tax that is not already inside it. */
    final_price() {
      return (
        this.order.price +
        (this.order.tax_included ? 0 : this.order.tax || 0) +
        (this.order.tax_shipping || 0)
      );
    },

    /** Date of the paid line: the one payment of a settled order without bills or an advance. */
    paid_at() {
      return this.isPayed && !this.advance_payment && !this.bills?.length
        ? this.payment?.payment_at
        : null;
    },

    /** The paid amount is listed only when it is not the order total. */
    paid_differs() {
      const fix = (amount) =>
        PriceHelper.FixPrecisionForCurrency(amount, this.order.currency);
      return this.isPayed && fix(this.total_payed) !== fix(this.final_price);
    },

    total_payed() {
      let out = 0;

      // Payment of bills:
      if (this.bills?.length) {
        if (this.order.service_deposit?.paid) out += this.order.service_deposit.amount;
        this.bills.forEach((bill) => {
          if (bill.payment) out += bill.payment.amount;
        });
      }
      // Normal payment:
      else {
        if (this.payment) out += this.payment.amount;
        if (this.cod_deposit?.paid) out += this.cod_deposit.amount;
      }

      this.order.gift_cards?.forEach((item) => {
        out += item.amount;
      });

      return out;
    },

    bills() {
      return this.order.bills?.sortByKey("id", true);
    },

    current_bill_waiting() {
      // The service cash review holds online collection for the whole order.
      return this.bills.find((bill) => this.isCashReviewPending(bill)) ??
        this.bills.find((bill) => bill.status === Bill.Status.PENDING.code);
    },

    has_subscription_portal() {
      return this.isSubscription && this.gateway?.code?.startsWith("stripe_");
    },

    total_cross_sells_discount() {
      return this.order.items.reduce((accumulator, item) => {
        return accumulator + item.cross_dis;
      }, 0);
    },

    club() {
      return (
        this.order.club_order &&
        this.getCustomerClubLevel(this.order.club_order.club.level)
      );
    },
  },
  methods: {
    //―――――――――――――――――――――― Final Step > Go to payment bill (Service) ――――――――――――――――――――

    isCashReviewPending(bill) {
      return (
        bill?.status === Bill.Status.PENDING.code &&
        (bill.cash_review_pending === true || bill.cash_receipt_status === "pending")
      );
    },

    balanceBlocked(bill) {
      const deposit = this.order.service_deposit;
      if (!deposit || deposit.bill_id !== bill.id) return false;
      return this.isOrderCanceled || !!this.order.reject || !!this.order.withdraw ||
        !deposit.paid || deposit.settled || !deposit.gateways?.length ||
        this.transactions_pending.some(item => !item.expired && ["RequireAction", "Processing"].includes(item.status));
    },

    goToPaymentBill(bill) {
      if (bill?.status !== Bill.Status.PENDING.code || this.isCashReviewPending(bill) || this.balanceBlocked(bill) ||
        this.order.bills?.some((candidate) => this.isCashReviewPending(candidate))) return;
      this.ShowPaymentDialogBill(this.order.code, this.order, bill, () => {
        this.$emit("request:refresh"); // Refresh order info...
      });

      GtagEcommerce.MeasuringCheckoutSteps(this.order, 2, null);
    },

    //―――――――――――――――――――――― 🎗️ Subscription > Portal ――――――――――――――――――――

    createMyPortalUrl() {
      if (this.cache_portal) {
        return URLHelper.OpenInNewWindow(this.cache_portal);
      }
      this.busy_portal = true;

      axios
        .post(
          window.XAPI.POST_BASKET_CREATE_SUBSCRIPTION_PORTAL_URL(
            this.getShop().name,
            this.order.id,
          ),
        )
        .then(({ data }) => {
          if (!data.error) {
            this.cache_portal = data.url;
            URLHelper.OpenInNewWindow(data.url);
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((e) => {
          NotificationService.showLaravelError(e);
        })
        .finally(() => {
          this.busy_portal = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-order-pay {
  &__sum {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-block-start: 14px;
    padding-block-start: 14px;

    strong {
      font-size: 15px;
    }
  }
  &__sum &__total {
    font-size: 22px;
    line-height: 28px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;

    &:lang(en) {
      letter-spacing: -0.01em;
    }
  }
  &__inset {
    display: grid;
    gap: 8px;
    margin-block-start: 16px;

    &:not(:has(.s-order-status, .s-order-muted, dt, tr)) {
      display: none;
    }
  }
  &__state {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;

    &:empty {
      display: none;
    }
  }
  &__when {
    margin-inline-start: auto;
  }
  &__portal {
    margin-block-start: 8px;

    .v-btn {
      margin-inline-start: -10px;
    }
  }

  // Each table row becomes: label and amount on one line, the note under them.
  &__table {
    background-color: transparent;
    color: inherit;

    :deep(table),
    :deep(tbody) {
      display: block;
    }
    :deep(tbody > tr) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 2px 16px;
      padding-block: 4px;
    }
    :deep(tbody > tr > td) {
      display: block;
      height: auto;
      padding: 0;
      border: 0;
      font-size: 14px;
      line-height: 22px;
    }
    :deep(tbody > tr > td:first-child) {
      color: var(--order-muted);
    }
    // The amount keeps the label's line height, whatever the price's own inline parts need.
    :deep(tbody > tr > td:nth-child(2)) {
      height: 22px;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }
    :deep(tbody > tr > td:nth-child(3)),
    :deep(tbody > tr > td[colspan]) {
      grid-column: 1 / -1;
      font-size: 13px;
      line-height: 20px;
    }
    :deep(tbody > tr > td:empty) {
      display: none;
    }
    :deep(tbody > tr > td:first-child > img) {
      width: auto;
      height: 20px;
      vertical-align: -4px;
    }
  }
  // The breakdown is plain label and amount rows; only the total carries weight.
  &__table:not(.s-order-pay__records) {
    :deep(tbody > tr > td:first-child > img) {
      display: none;
    }
    :deep(.u--price) {
      font-weight: inherit;
    }
  }
  // Payment records are details of the state above them: small and quiet.
  &__records {
    :deep(tbody > tr) {
      padding-block: 3px;
    }
    :deep(tbody > tr > td) {
      font-size: 13px;
      line-height: 20px;
    }
    :deep(tbody > tr > td:first-child > img) {
      height: 18px;
    }
    :deep(tbody > tr > td:nth-child(2)) {
      height: 20px;
    }
    :deep(tbody > tr > td:nth-child(2) .u--price) {
      font-weight: 500;
    }
    :deep(tbody > tr > td:nth-child(3)) {
      color: var(--order-muted);
    }
    // Bills of a service or subscription order.
    :deep(tbody > tr.s-order-pay__bill small) {
      color: var(--order-muted);
    }
    :deep(tbody > tr.s-order-pay__bill .v-btn) {
      margin-block: 4px;
    }
    &:not(:has(tr)) {
      display: none;
    }
  }
}
</style>
