<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <div
    :class="{
      'border-warning': !modern && isRequireAction,
      'border-danger': !modern && isCanceled,
      'border-info': !modern && isProcessing,
      'border-success': !modern && isSucceeded && !isTestPayment,
      'border-lime': !modern && isCOD,
      'border-purple': !modern && isSucceeded && isTestPayment,
      '-activated': !modern && in_this_step,
      'sd-modern-widget b-order-payment--modern text-start': modern,
      'b-order-payment--pos': modern && isPOS,
      'b-order-payment--avocado': modern && isAvocado,
      'b-order-payment--hyper': modern && isHyper,
      'b-order-payment--workspace': modern && viewMode === 'workspace',
      'widget shadow my-3 mx-1 mx-md-3 overflow-hidden pb-0': !modern,
    }"
    class="b-order-payment"
    :style="modern ? undefined : { borderTop: '2px solid #dee2e6' }"
    v-bind="$attrs"
  >
    <!-- █████████████████████ Header █████████████████████ -->

    <u-widget-header
      :title="modern ? undefined : $t('process_center.payment_widget.title')"
      :class="{ 'b-order-payment__header': modern }"
    >
      <template #icon><b-order-processing-icon name="payment" class="--icon me-2" /></template>
      <template v-if="modern" v-slot:title>
        <span class="b-order-payment__title-stack">
          <span class="b-order-payment__title-line">
            <span class="sd-modern-title-text">{{ $t('process_center.payment_widget.title') }}</span>
            <b-order-step-status :status="paymentStepStatus" />
          </span>
          <span class="sd-modern-subtitle">{{ $t(isModernFulfillment ? 'process_center.modern.fulfillment_payment_subtitle' : isHyper ? 'process_center.modern.hyper_payment_subtitle' : isAvocado ? 'process_center.modern.avocado_payment_subtitle' : isPOS ? 'process_center.modern.pos_payment_subtitle' : 'process_center.modern.payment_subtitle') }}</span>
        </span>
      </template>
      <template v-slot:actions>
        <v-sheet
          :color="modern ? undefined : '#fff'"
          rounded="xl"
          :class="modern ? 'b-order-payment__header-actions' : 'pa-1 d-flex align-center justify-space-between'"
        >
          <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Main payment check button ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

          <v-btn
            v-if="!isRolePanel && gateway && payment.unique_id"
            :loading="busy_check"
            :class="modern ? 'sd-modern-button sd-modern-button--compact b-order-payment__check' : 'me-2 tnt'"
            :color="modern ? undefined : '#333'"
            size="small"
            rounded="xl"
            variant="elevated"
            @click="
              checkPaymentStatus(gateway.code, payment.unique_id, gateway.name)
            "
          >
            <v-icon start>refresh</v-icon>
            {{ $t("global.actions.check") }}
            <img
              :src="getShopImagePath(gateway.icon)"
              class="ms-2"
              height="20"
            />
            <v-tooltip v-if="modern" activator="parent" location="top" :open-on-focus="true" :persistent="false" content-class="sd-modern-tooltip text-start">
              {{ payment.dir || payment.cod
                ? $t('process_center.modern.payment_recorded_status_help')
                : $t('process_center.modern.payment_check_help', { gateway: gateway.name }) }}
            </v-tooltip>
          </v-btn>

          <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Pending payment check button ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

          <!-- COD is collected offline, so it has no provider status to refresh. -->
          <template v-for="(item, index) in transactions_pending" :key="index">
          <v-btn
            v-if="!isRolePanel && !(modern && item.cod)"
            :disabled="!item.unique_id"
            :loading="busy_check"
            :class="modern ? 'sd-modern-button sd-modern-button--compact b-order-payment__check' : 'me-2 tnt'"
            rounded="xl"
            :color="modern ? undefined : '#333'"
            size="small"
            variant="elevated"
            @click="
              checkPaymentStatus(item.gateway_code, item.unique_id, item.name)
            "
          >
            <v-icon start>refresh</v-icon>
            {{ $t("global.actions.check") }}
            <img :src="getShopImagePath(item.logo)" class="mx-1" height="20" />
            <v-tooltip v-if="modern && item.unique_id" activator="parent" location="top" :open-on-focus="true" :persistent="false" content-class="sd-modern-tooltip text-start">
              {{ item.dir || item.cod
                ? $t('process_center.modern.payment_recorded_status_help')
                : $t('process_center.modern.payment_check_help', { gateway: item.name }) }}
            </v-tooltip>
          </v-btn>
          </template>

          <span :class="{ 'b-order-payment__currency': modern }">
            <u-currency-icon :currency="order.currency" flag small />
            <bdi v-if="modern">{{ order.currency }}</bdi>
          </span>
        </v-sheet>
      </template>
    </u-widget-header>
    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Live/Debug mode ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

    <v-list-subheader v-if="!modern" class="px-0">
      <span v-if="payment" class="mx-2">
        <v-icon
          :color="payment.livemode ? 'green' : 'amber'"
          class="me-1"
          size="x-small"
          >fa:fas fa-circle</v-icon
        >
        {{
          payment.livemode
            ? $t("shop_gateway.transactions.live_mode")
            : $t("shop_gateway.transactions.test_mode")
        }}
      </span>
    </v-list-subheader>

    <!-- █████████████████████ Payment Digest Status █████████████████████ -->
    <div class="text-start mt-2" :class="{ 'b-order-payment__context': modern }">
      <div v-if="modern" class="b-order-payment__summary">
        <div>
          <span class="sd-modern-eyebrow">{{ $t(isModernFulfillment ? 'process_center.modern.fulfillment_merchandise' : 'process_center.payment_widget.total_order_price_before_tax') }}</span>
          <u-price class="b-order-payment__amount" :amount="order.price" :currency="order.currency" />
        </div>
        <div class="b-order-payment__statuses" role="status">
          <span v-if="isAvocadoQuote && order.status === 'Reserved' && !isRequireAction && !isProcessing && !isCanceled" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--warning" />{{ $t('process_center.modern.avocado_awaiting_payment') }}</span>
          <span v-if="isRequireAction" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--warning" />{{ $t('process_center.payment_widget.waiting_for_pay') }}</span>
          <span v-if="isProcessing" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot bg-info no-inv" />{{ $t('process_center.payment_widget.processing_payment') }}</span>
          <span v-if="is_require_capture" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--warning" />{{ $t('process_center.payment_widget.require_capture') }}</span>
          <span v-if="isCanceled" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--error" />{{ $t('process_center.payment_widget.processing_cancel') }}</span>
          <span v-if="isModernFulfillment && order.status === 'Canceled'" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--error" />{{ $t('global.basket_status.canceled') }}</span>
          <span v-if="isSucceeded && !is_require_capture && !paymentProgress?.refunded && (!paymentProgress || paymentProgress.basis === paymentProgress.received)" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--success" />{{ $t('process_center.payment_widget.paid') }}</span>
          <span v-if="isCOD" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot sd-modern-status__dot--warning" />{{ $t('global.commons.cod') }}</span>
          <span v-if="payment" class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot" :class="payment.livemode ? 'sd-modern-status__dot--success' : 'sd-modern-status__dot--warning'" />{{ payment.livemode ? $t('shop_gateway.transactions.live_mode') : $t('shop_gateway.transactions.test_mode') }}</span>
          <span v-if="order.subscription_id" class="sd-modern-status sd-modern-status--plain"><v-icon size="16">shopping_bag</v-icon>SN-{{ order.subscription_id }}</span>
        </div>
        <section v-if="paymentProgress" class="b-order-payment__progress" :aria-label="$t('process_center.modern.cod_progress')">
          <div class="b-order-payment__progress-heading">
            <div v-if="paymentProgress.currency && !paymentProgress.mixed && (paymentProgress.recorded.length || paymentProgress.basis !== null || paymentProgress.total === 0)" class="b-order-payment__progress-received">
              {{ $t(paymentProgress.refunded && paymentProgress.net !== null ? 'process_center.modern.progress_net' : paymentProgress.hasCredit ? 'process_center.modern.progress_recorded_applied' : 'process_center.modern.cod_progress_received') }}
              <u-price :amount="paymentProgress.refunded && paymentProgress.net !== null ? paymentProgress.net : paymentProgress.received" :currency="paymentProgress.currency" />
            </div>
            <span v-else>{{ $t('process_center.modern.cod_progress') }}</span>
            <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('process_center.modern.cod_progress')">
              <v-icon size="14" aria-hidden="true">info_outline</v-icon>
              <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">
                {{ $t(paymentProgress.notice || 'process_center.modern.progress_help') }}
              </v-tooltip>
            </v-btn>
          </div>
          <div v-if="paymentProgress.total !== null" class="b-order-payment__progress-context">
            {{ $t(paymentProgress.scope) }}
            <u-price :amount="paymentProgress.total" :currency="paymentProgress.currency" />
          </div>
          <div class="b-order-payment__progress-track" :class="{ 'b-order-payment__progress-track--neutral': paymentProgress.basis === null }">
            <v-tooltip
              v-for="(segment, index) in paymentProgressSegments"
              :key="`${index}-${segment.phase}`"
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-delay="150"
              open-on-hover
              open-on-focus
              open-on-click
              interactive
            >
              <template #activator="{ props }">
                <button
                  v-bind="props"
                  type="button"
                  class="b-order-payment__progress-segment"
                  :class="`b-order-payment__progress-segment--${segment.phase}`"
                  :style="{ flexGrow: segment.share }"
                  :aria-label="segment.label"
                />
              </template>
              <strong>{{ segment.label }}</strong>
              <div class="d-flex align-baseline flex-wrap ga-2">
                <u-price v-if="segment.amount !== null" :amount="segment.amount" :currency="segment.currency" />
                <span v-if="segment.status">{{ segment.status }}</span>
              </div>
            </v-tooltip>
          </div>
          <p v-if="paymentProgress.refunded || paymentProgress.pendingRefund" class="b-order-payment__progress-refunds">
            <span v-if="paymentProgress.refunded">
              {{ $t('process_center.modern.progress_before_refunds') }}
              <u-price :amount="paymentProgress.received" :currency="paymentProgress.currency" />
            </span>
            <span v-if="paymentProgress.refunded" class="b-order-payment__progress-refunded">
              <v-icon size="15" aria-hidden="true">undo</v-icon>
              {{ $t(paymentProgress.refundIncomplete ? 'process_center.modern.progress_refunded'
                : paymentProgress.net === 0 && (order.status === 'Canceled' || paymentProgress.basis === paymentProgress.received)
                  ? 'process_center.modern.progress_fully_refunded'
                  : 'process_center.modern.progress_partially_refunded') }}
              <u-price :amount="paymentProgress.refunded" :currency="paymentProgress.currency" />
            </span>
            <span v-if="paymentProgress.pendingRefund">
              {{ $t('process_center.modern.progress_refund_pending') }}
              <u-price :amount="paymentProgress.pendingRefund" :currency="paymentProgress.currency" />
            </span>
          </p>
          <p v-if="paymentProgress.difference !== null" class="b-order-payment__progress-context b-order-payment__progress-difference">
            {{ $t('process_center.modern.progress_difference') }}
            <u-price :amount="paymentProgress.difference" :currency="paymentProgress.currency" />
          </p>
          <p v-else-if="paymentProgress.basis === null || !paymentProgress.stages.length" class="b-order-payment__progress-context">
            {{ $t(paymentProgressNote) }}
          </p>
          <p v-if="isSubscription && next_payment_date" class="b-order-payment__progress-context">
            {{ $t('process_center.modern.subscription_next_estimate') }} · {{ getLocalTimeString(next_payment_date) }}
          </p>
          <component
            :is="order.cod_deposit || order.service_deposit || paymentProgress.mixed || paymentProgress.stages.length === 1 ? 'div' : 'details'"
            v-if="paymentProgress.stages.length"
            :key="order.id"
            class="b-order-payment__progress-details"
          >
            <summary v-if="!order.cod_deposit && !order.service_deposit && !paymentProgress.mixed && paymentProgress.stages.length > 1">{{ $t('process_center.modern.progress_details') }}</summary>
            <ul class="b-order-payment__progress-stages">
              <li v-for="(stage, index) in paymentProgress.stages" :key="index">
                <v-icon :color="stage.refunded ? 'error' : ['recorded', 'credit'].includes(stage.phase) ? 'success' : stage.phase === 'canceled' ? undefined : 'warning'" size="16" aria-hidden="true">
                  {{ stage.refunded ? 'undo' : ['recorded', 'credit'].includes(stage.phase) ? 'check_circle' : stage.phase === 'canceled' ? 'remove_circle_outline' : 'schedule' }}
                </v-icon>
                <div>
                  <span>{{ stage.name || $t(stage.label, { number: stage.number }) }}</span>
                  <strong><u-price :amount="stage.amount" :currency="stage.currency" /><bdi v-if="paymentProgress.mixed"> {{ stage.currency }}</bdi></strong>
                  <span class="b-order-payment__progress-status">{{ $t(`process_center.modern.progress_phase_${stage.phase}`) }}</span>
                  <div v-if="stage.refunded" class="b-order-payment__progress-refunded">
                    {{ $t('process_center.modern.progress_refunded') }}
                    <u-price :amount="stage.refunded" :currency="stage.currency" />
                  </div>
                  <div v-if="stage.refundPending" class="b-order-payment__progress-status">
                    {{ $t('process_center.modern.progress_refund_pending') }}
                    <u-price :amount="stage.refundPending" :currency="stage.currency" />
                  </div>
                </div>
              </li>
            </ul>
          </component>
        </section>
      </div>
      <p v-else>
        <span :class="{ 'text-muted': !isPayed }" class="h3">
          <u-price :amount="order.price" :currency="order.currency"></u-price>
        </span>
        <v-chip
          v-if="isRequireAction"
          class="mx-2"
          color="warning"
          size="small"
          variant="flat"
        >
          <v-icon start> warning</v-icon>
          {{ $t("process_center.payment_widget.waiting_for_pay") }}
        </v-chip>

        <v-chip
          v-if="isProcessing"
          class="mx-2"
          color="blue"
          size="small"
          variant="flat"
        >
          <v-icon start> loop</v-icon>
          {{ $t("process_center.payment_widget.processing_payment") }}
        </v-chip>
        <v-chip
          v-if="is_require_capture"
          class="mx-2"
          color="#673AB7"
          size="small"
          title="You hold fund but to get money you need to capture it manually."
          variant="flat"
        >
          <v-icon start> hourglass_empty</v-icon>
          {{ $t("process_center.payment_widget.require_capture") }}
        </v-chip>

        <v-chip
          v-if="isCanceled"
          class="mx-2"
          color="red"
          size="small"
          variant="flat"
        >
          <v-icon start> close</v-icon>
          {{ $t("process_center.payment_widget.processing_cancel") }}
        </v-chip>

        <v-chip
          v-if="isSucceeded"
          :color="isTestPayment ? '#9C27B0' : 'success'"
          class="mx-2"
          size="small"
          variant="flat"
        >
          <v-icon start> check</v-icon>
          {{ $t("process_center.payment_widget.paid") }}

          ●
          <b v-if="isTestPayment" class="mx-1">
            {{ $t("shop_gateway.transactions.test_mode") }}</b
          >
        </v-chip>

        <v-chip
          v-if="order.subscription_id"
          class="mx-2"
          color="#C2185B"
          size="small"
          variant="flat"
        >
          <v-icon start> shopping_bag</v-icon>

          By Subscription ● <b class="mx-1">SN-{{ order.subscription_id }}</b>
        </v-chip>
      </p>

      <dl v-if="!modern && order.cod_deposit" class="d-flex flex-wrap ga-4 my-3">
        <div>
          <dt class="sd-modern-subtitle">
            {{ $t(order.cod_deposit.paid ? 'process_center.modern.cod_advance_paid' : 'process_center.modern.cod_advance_pending') }}
          </dt>
          <dd class="ms-0 font-weight-bold">
            <u-price :amount="order.cod_deposit.amount" :currency="order.cod_deposit.currency" />
          </dd>
        </div>
        <div v-if="order.status !== 'Canceled' && !isPayed">
          <dt class="sd-modern-subtitle">{{ $t('process_center.modern.cod_balance_to_collect') }}</dt>
          <dd class="ms-0 font-weight-bold">
            <u-price :amount="order.cod_deposit.remaining" :currency="order.cod_deposit.currency" />
          </dd>
        </div>
      </dl>

      <!-- █████████████████████ User & Customer █████████████████████ -->

      <v-row :class="{ 'b-order-payment__identities': modern }">
        <v-col v-if="buyer || !customer /*Guest*/" cols="12" sm="6">
          <!-- ⬬⬬⬬⬬⬬⬬⬬ Buyer > 🥵 User ⬬⬬⬬⬬⬬⬬⬬ -->

          <div v-if="buyer" class="py-2 d-flex align-items-center" :class="{ 'b-order-payment__identity': modern }">
            <small
              class="me-3 ms-1 flex-grow-1 flex-sm-grow-0 op-0-5"
              :title="modern ? undefined : $t('process_center.modern.buyer_profile_help')"
            >
              {{ $t("global.commons.buyer") }}
              <v-btn
                v-if="modern"
                class="sd-modern-icon-button sd-modern-info-button"
                icon
                variant="text"
                :aria-label="$t('global.commons.buyer')"
                @click="buyer_help_open = true"
                @keydown.esc.stop="buyer_help_open = false"
              >
                <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                <v-tooltip
                  v-model="buyer_help_open"
                  activator="parent"
                  location="top"
                  :open-on-focus="true"
                  content-class="sd-modern-tooltip text-start"
                >{{ $t('process_center.modern.buyer_profile_help') }}</v-tooltip>
              </v-btn>
            </small>
            <component
              :is="order.customer_id && !modern ? 'router-link' : 'span'"
              :to="
                isRolePanel || IS_VENDOR_PANEL
                  ? {}
                  : {
                      name: 'BPageCustomerDashboard',
                      params: { customer_id: order.customer_id },
                    }
              "
              class="flex-grow-0"
              @click.stop
            >
              <v-avatar class="m-1 hover-scale force-top" :class="{ 'b-order-payment__avatar': modern }" size="42">
                <v-img v-if="modern && buyer.id" :src="getUserAvatar(buyer.id)" :alt="buyer.name">
                  <template #error><v-icon size="22" aria-hidden="true">person_outline</v-icon></template>
                </v-img>
                <v-icon v-else-if="modern" size="22" aria-hidden="true">person_outline</v-icon>
                <img v-else :src="getUserAvatar(buyer.id)" />
              </v-avatar>
            </component>

            <span class="ps-2">
              <p class="m-0 font-weight-bold">
                <span class="highlight-yellow">{{ buyer.name }}</span>
              </p>
              <p v-if="buyer.email" class="m-0 text-subtitle-2">
                <v-icon class="me-1" size="small">email</v-icon>
                <span v-copy class="p-0">{{ buyer.email }}</span>
              </p>
              <p v-if="buyer.phone" class="m-0 text-subtitle-2">
                <v-icon class="me-1" size="small">phone</v-icon>
                <span v-copy class="p-0">{{ buyer.phone }}</span>
              </p>
            </span>
          </div>
          <!-- ⬬⬬⬬⬬⬬⬬⬬ Buyer > 🥶 Guest ⬬⬬⬬⬬⬬⬬⬬ -->

          <div v-else-if="!customer" class="py-2 d-flex align-items-center" :class="{ 'b-order-payment__identity': modern }">
            <small class="me-3 ms-1 flex-grow-1 flex-sm-grow-0 op-0-5"
              >{{ $t("global.commons.buyer") }}
            </small>

            <v-avatar class="m-1 hover-scale force-top flex-grow-0" :class="{ 'b-order-payment__avatar': modern }" size="42">
              <img :src="require('../../../../assets/icons/user.svg')" />
            </v-avatar>

            <div class="ps-2">
              <p class="m-0 font-weight-bold">
                <span class="highlight-yellow">{{
                  $t("global.commons.guest")
                }}</span>
              </p>
              <p v-if="order.guest_email" class="m-0 text-subtitle-2">
                <v-icon class="me-1" size="small">email</v-icon>
                <span v-copy class="p-0">{{ order.guest_email }}</span>
              </p>
            </div>
          </div>
        </v-col>

        <v-col v-if="customer" cols="12" sm="6">
          <!-- ⬬⬬⬬⬬⬬⬬⬬ Buyer > 🧜 Customer ⬬⬬⬬⬬⬬⬬⬬ -->

          <div class="py-2 d-flex align-items-center" :class="{ 'b-order-payment__identity': modern }">
            <small
              class="me-3 ms-1 flex-grow-1 flex-sm-grow-0 op-0-5"
              :title="modern ? undefined : $t('process_center.modern.customer_profile_help')"
            >
              {{ $t("global.commons.customer") }}
              <v-btn
                v-if="modern"
                class="sd-modern-icon-button sd-modern-info-button"
                icon
                variant="text"
                :aria-label="$t('global.commons.customer')"
                @click="customer_help_open = true"
                @keydown.esc.stop="customer_help_open = false"
              >
                <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                <v-tooltip
                  v-model="customer_help_open"
                  activator="parent"
                  location="top"
                  :open-on-focus="true"
                  content-class="sd-modern-tooltip text-start"
                >{{ $t('process_center.modern.customer_profile_help') }}</v-tooltip>
              </v-btn>
            </small>
            <v-avatar v-if="modern" size="34" class="b-order-payment__avatar flex-grow-0">
              <v-img v-if="customer.user_id" :src="getUserAvatar(customer.user_id)" :alt="customer.name">
                <template #error><v-icon size="22" aria-hidden="true">person_outline</v-icon></template>
              </v-img>
              <v-icon v-else size="22" aria-hidden="true">person_outline</v-icon>
            </v-avatar>
            <v-btn
              v-else
              :to="
                isRolePanel || IS_VENDOR_PANEL
                  ? {}
                  : {
                      name: 'BPageCustomerDashboard',
                      params: { customer_id: order.customer_id },
                    }
              "
              icon
              size="large"
              title="Go to customer page"
              variant="text"
              @click.stop
            >
              <v-avatar size="42">
                <v-icon size="large">person_outline</v-icon>
              </v-avatar>
            </v-btn>

            <span class="ps-2">
              <p
                v-if="customer.name && (modern || !buyer || customer.name !== buyer.name)"
                class="m-0 font-weight-bold"
              >
                <span class="highlight-yellow">{{ customer.name }}</span>
              </p>
              <v-row v-if="customer.segments" no-gutters>
                <v-chip
                  v-for="segment in customer.segments"
                  :key="segment"
                  :color="segment.toColor(true)"
                  class="ma-1 px-1"
                  label
                  size="x-small"
                  variant="flat"
                  >{{ segment }}</v-chip
                >
              </v-row>

              <p v-if="customer.email" class="m-0 text-subtitle-2">
                <v-icon class="me-1" size="small">email</v-icon>
                <span v-copy class="p-0">{{ customer.email }}</span>
              </p>
              <p v-if="customer.phone" class="m-0 text-subtitle-2">
                <v-icon class="me-1" size="small">phone</v-icon>
                <span v-copy class="p-0">{{ customer.phone }}</span>
              </p>
            </span>
            <v-btn
              v-if="modern && order.customer_id && !isRolePanel && !IS_VENDOR_PANEL && !isModernFulfillment"
              :to="{ name: 'BPageCustomerDashboard', params: { customer_id: order.customer_id } }"
              target="_blank"
              rel="noopener noreferrer"
              icon
              variant="text"
              class="sd-modern-icon-button b-order-payment__profile"
              :aria-label="$t('process_center.modern.open_customer_profile')"
              @click.stop
            >
              <v-icon size="16" aria-hidden="true">north_east</v-icon>
              <v-tooltip activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.open_customer_profile') }}</v-tooltip>
            </v-btn>
          </div>
        </v-col>
      </v-row>
      <!-- █████████████████████ Custom Checkout Input Form █████████████████████ -->
      <div v-if="checkout_form?.length" class="max-w-550">
        <u-text-value-box
          v-for="_item in checkout_form?.filter(
            (x) => x.type !== 'note' /*No need to show notes!*/,
          )"
          vb75
          :label="_item.title ? _item.title : _item.name"
          :value="order_form ? order_form[_item.name] : null"
        >
          <template v-if="!_item.type || _item.type === 'text'">
            <v-icon
              v-if="order_form && order_form[_item.name]"
              class="ms-1"
              size="small"
              color="green"
              >check_circle
            </v-icon>
            <template v-else>
              <v-icon class="me-1" size="small" color="red">cancel</v-icon>
              <small class="op-0-7">{{ $t("global.commons.empty") }}</small>
            </template>
          </template>
        </u-text-value-box>
      </div>

      <!-- █████████████████████ Campaign █████████████████████ -->

      <div v-if="campaign_link" class="py-2">
        <img
          height="20"
          src="../../../../assets/icons/campaign.svg"
          width="20"
        />
        <small class="font-weight-bold me-3 ms-1"
          >{{ $t("global.commons.campaign") }} :</small
        >

        <router-link
          v-if="campaign_link.campaign"
          :to="
            isRolePanel || IS_VENDOR_PANEL
              ? {}
              : {
                  name: 'BPageCampaignDashboard',
                  params: { campaign_id: campaign_link.campaign_id },
                }
          "
          class="me-3 text-uppercase link-dash"
          >{{ campaign_link.campaign.name }}
        </router-link>
        <b-campaign-source-icon
          v-if="campaign_link && campaign_link.source"
          :title="campaign_link.source"
          :value="campaign_link.source"
          size="20"
        ></b-campaign-source-icon>
        <v-icon v-if="campaign_link && campaign_link.medium" class="mx-1"
          >{{ $t("icons.long_end") }}
        </v-icon>
        <b-campaign-medium-icon
          v-if="campaign_link && campaign_link.medium"
          :title="campaign_link.medium"
          :value="campaign_link.medium"
          size="20"
        ></b-campaign-medium-icon>
      </div>

      <div v-if="campaign" class="py-2">
        <img
          height="20"
          src="../../../../assets/icons/campaign.svg"
          width="20"
        />
        <small class="font-weight-bold me-3 ms-1"
          >{{ $t("global.commons.campaign") }} :</small
        >

        <router-link
          :to="
            isRolePanel || IS_VENDOR_PANEL
              ? {}
              : {
                  name: 'BPageCampaignDashboard',
                  params: { campaign_id: campaign.id },
                }
          "
          class="me-3 text-uppercase link-dash"
          >{{ campaign.name }}
        </router-link>
      </div>

      <!-- █████████████████████ Acquisition channel █████████████████████ -->

      <div v-if="channel" class="py-2">
        <v-icon size="20" class="op-0-5">alt_route</v-icon>
        <small class="font-weight-bold me-3 ms-1"
          >{{ $t("global.commons.acquisition_channel") }} :</small
        >

        <b-campaign-source-icon
          :value="channel"
          class="me-1"
          height="15"
          width="15"
        />
        <span class="text-subtitle-2 text-capitalize">{{ channel }}</span>
      </div>

      <!-- █████████████████████ Affiliate █████████████████████ -->

      <div v-if="affiliate" class="py-2">
        <img
          height="20"
          src="../../../../assets/icons/affiliate.svg"
          width="20"
        />
        <small class="font-weight-bold me-3 ms-1"
          >{{ $t("global.commons.affiliate") }} :</small
        >
        <v-avatar v-if="affiliate.user_id" class="hover-scale me-2" size="20">
          <v-img :src="getUserAvatar(affiliate.user_id)"></v-img>
        </v-avatar>
        <component
          :is="affiliateDashboardRoute ? 'router-link' : 'span'"
          :to="affiliateDashboardRoute || undefined"
          class="me-3 text-uppercase"
          :class="{ 'link-dash': affiliateDashboardRoute }"
          @keydown.esc.stop="affiliate_link_help_open = false"
        >
          {{ affiliate.name }}
          <v-tooltip
            v-if="modern && affiliateDashboardRoute"
            v-model="affiliate_link_help_open"
            activator="parent"
            location="top"
            open-on-focus
            content-class="sd-modern-tooltip text-start"
            :text="$t('process_center.modern.payment_affiliate_dashboard_help')"
          />
        </component>
      </div>

      <!-- █████████████████████ Tips █████████████████████ -->

      <ul v-if="!modern" class="tips mt-4">
        <li
          v-for="item in $tm('process_center.payment_widget.checklist')"
          :key="item"
        >
          {{ item }}
        </li>
      </ul>

      <!-- █████████████████████ COD Action █████████████████████ -->

      <div v-if="!modern && !isRolePanel && isCOD && !payment" class="p-2">
        <v-btn
          :class="{ disabled: cod_locked }"
          class="my-5 text-capitalize"
          color="success"
          rounded
          size="x-large"
          @click="
            accept_action = false;
            dialog_customer_pay_money_cod = true;
          "
        >
          <v-icon
            v-if="order.delivery_state === PhysicalOrderStates.ToCustomer.code"
            class="me-2 blink-me"
            size="small"
            >fiber_manual_record
          </v-icon>

          {{ $t("process_center.payment_widget.action_cod_pay") }}

          <u-currency-icon
            :currency="order.currency"
            flag
            class="ms-2"
          ></u-currency-icon>
        </v-btn>

        <p class="mt-1">
          <i class="fas fa-info-circle me-1"></i>
          {{ $t(order.cod_deposit ? 'process_center.modern.cod_balance_confirm' : 'process_center.payment_widget.cod_pay_info') }}
        </p>
      </div>

      <!-- █████████████████████ Payment summery █████████████████████ -->

      <v-row v-if="payment || splitGatewayPayments.length" class="text-subtitle-2" :class="{ 'b-order-payment__facts': modern }" no-gutters>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Date ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
        <v-col
          v-if="payment"
          :md="billing_details ? 2 : 4"
          class="p-2"
          :class="{ 'border-end-grater-md': !modern }"
          cols="6"
        >
          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.created_date") }}
          </small>
          <p :title="getFromNowString(payment.issued_at)" class="mb-1">
            {{ getLocalTimeString(payment.issued_at) }} ●
            {{ getFromNowString(payment.issued_at) }}
          </p>

          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.pay_date") }}
          </small>
          <p :title="getFromNowString(payment.payment_at)" class="mb-1">
            {{ getLocalTimeString(payment.payment_at) }} ●
            {{ getFromNowString(payment.payment_at) }}
          </p>
        </v-col>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Gateway ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <v-col v-if="splitGatewayPayments.length" class="p-2" cols="12" md="4">
          <small class="font-weight-bold">{{ $t('global.commons.gateways') }}</small>
          <ul class="b-order-payment__split-gateways">
            <li v-for="{ gateway, label, route } in splitGatewayPayments" :key="gateway.code">
              <img v-if="gateway.icon || gateway.logo" :src="getShopImagePath(gateway.icon || gateway.logo)" width="24" height="24" alt="" />
              <div>
                <component
                  :is="route ? 'router-link' : 'span'"
                  :to="route || undefined"
                  :target="route ? '_blank' : undefined"
                  :rel="route ? 'noopener noreferrer' : undefined"
                  class="b-order-payment__split-provider"
                >
                  <span>{{ gateway.name || gateway.code }}<v-icon v-if="route" size="12" class="ms-1" aria-hidden="true">north_east</v-icon></span>
                </component>
                <div class="sd-modern-subtitle">{{ $t(label) }}</div>
              </div>
            </li>
          </ul>
        </v-col>
        <v-col v-else-if="gateway" class="p-2" :class="{ 'border-end-grater-md': !modern }" cols="6" md="2">
          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.payment_gateway") }}
          </small>

          <div :class="{ 'b-order-payment__gateway-line': modern }">
            <component
              :is="gatewayDashboardRoute ? 'router-link' : 'div'"
              :to="gatewayDashboardRoute || undefined"
              :target="gatewayDashboardRoute ? '_blank' : undefined"
              :rel="gatewayDashboardRoute ? 'noopener noreferrer' : undefined"
              :aria-label="gatewayDashboardRoute ? $t('process_center.modern.open_gateway_dashboard', { gateway: gateway.name || gateway.code }) : undefined"
              class="b-order-payment__gateway-provider"
              :class="{ 'text-center': !modern }"
            >
              <img
                v-if="modern ? gateway.icon || gateway.logo : gateway.logo"
                :src="getShopImagePath(modern ? gateway.icon || gateway.logo : gateway.logo)"
                :class="{ 'mx-auto d-block': !modern }"
                :width="modern ? 24 : undefined"
                height="24"
                alt=""
              />
              <span v-if="modern" class="b-order-payment__gateway-name">
                <bdi>{{ gateway.name || gateway.code }}</bdi>
                <v-icon v-if="gatewayDashboardRoute" size="12" aria-hidden="true">north_east</v-icon>
              </span>
              <p v-else class="my-1">
                {{ gateway.name }}
                <v-icon v-if="gatewayDashboardRoute" size="12" aria-hidden="true">north_east</v-icon>
              </p>
              <v-tooltip
                v-if="gatewayDashboardRoute"
                activator="parent"
                location="top"
                :open-on-focus="true"
                content-class="sd-modern-tooltip text-start"
              >{{ $t('process_center.modern.open_gateway_dashboard', { gateway: gateway.name || gateway.code }) }}</v-tooltip>
            </component>
            <span v-if="modern" class="sd-modern-status sd-modern-status--plain b-order-payment__gateway-status" tabindex="0">
              <span class="sd-modern-status__dot" :class="gateway.enable ? 'sd-modern-status__dot--success' : 'sd-modern-status__dot--error'" aria-hidden="true" />
              {{ gateway.cod ? $t('global.commons.cod') : gateway.cash ? $t('global.commons.cash') : gateway.dir ? $t('global.commons.dir_payment') : $t('global.commons.online') }}
              <v-tooltip activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">{{ $t(gateway.enable ? 'process_center.modern.gateway_enabled' : 'process_center.modern.gateway_disabled') }}</v-tooltip>
            </span>
            <div v-else class="text-center">
              <v-chip class="mx-1" color="#fafafa" size="small" variant="flat">
                <v-icon
                  :color="gateway.enable ? 'green' : 'red'"
                  :title="
                    gateway.enable
                      ? 'Gateways service is active!'
                      : 'Gateways service is inactive!'
                  "
                  size="12"
                  start
                >
                  fa:fas fa-dot-circle
                </v-icon>
                {{
                  gateway.cod
                    ? $t("global.commons.cod")
                    : gateway.cash
                      ? $t("global.commons.cash")
                      : gateway.dir
                        ? $t("global.commons.dir_payment")
                        : $t("global.commons.online")
                }}
              </v-chip>
            </div>
          </div>
        </v-col>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Card + Payment method ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <v-col
          v-if="payment && (payment.card || (modern && !splitGatewayPayments.length))"
          class="p-2"
          :class="{ 'border-end-grater-md': !modern }"
          cols="6"
          md="2"
        >
          <template v-if="payment.card">
          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.payment_method") }}
          </small>

          <u-payment-card
            :card="payment.card"
            :currency="payment.currency"
            :method="payment.method"
          ></u-payment-card>

          <!-- ━━━━━━━━━━ 🎗️ Subscription Status ━━━━━━━━━━ -->
          <div
            v-if="isSubscribed && !modern"
            :title="
              next_payment_date
                ? `The next payment ~ ${getLocalDateString(
                    next_payment_date,
                  )} ● ${getFromNowString(next_payment_date)}.`
                : undefined
            "
            class="text-center"
          >
            <v-chip class="mt-1" color="primary" size="small">
              <v-icon size="small" start>credit_score</v-icon>
              Subscribed
            </v-chip>
            <template v-if="next_payment_date">
              <v-progress-linear
                :model-value="next_payment_remain_percent"
                class="mt-3"
                color="primary"
                height="4"
                rounded
                striped
              ></v-progress-linear>
              <small class="my-1">● the next payment</small></template
            >
          </div>

          <div v-if="isUnsubscribed && !modern" class="text-center">
            <v-chip class="mt-1" color="#ddd" size="small" variant="flat">
              <v-icon size="small" start>credit_card_off</v-icon>
              Unsubscribed
            </v-chip>
          </div>

          <!-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ -->
          </template>
          <template v-else-if="modern && isPOS">
            <small class="font-weight-bold">{{ $t('process_center.modern.recorded_payment') }}</small>
            <div class="b-order-payment__recorded-payment">
              <u-currency-icon :currency="payment.currency" flag-only small />
              <u-price :amount="payment.amount" :currency="payment.currency" />
              <bdi>{{ payment.currency }}</bdi>
            </div>
          </template>
          <div v-if="modern && !splitGatewayPayments.length" class="b-order-payment__risk">
            <u-payment-risk-indicator v-if="payment.risk !== null && payment.risk !== undefined" :risk="payment.risk" class="no-inv" small />
            <span v-else aria-hidden="true">—</span>
            <div>
              <span class="sd-modern-eyebrow b-order-payment__risk-label">
                {{ $t('process_center.payment_widget.risk') }}
                <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('process_center.payment_widget.risk')">
                  <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                  <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.payment_risk_help') }}</v-tooltip>
                </v-btn>
              </span>
              <p>{{ $t(payment.risk !== null && payment.risk !== undefined ? 'process_center.modern.risk_review' : 'process_center.modern.risk_not_recorded') }}</p>
            </div>
          </div>
        </v-col>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Risk ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <v-col v-if="splitGatewayPayments.length" class="p-2" cols="12" md="4">
          <small class="font-weight-bold b-order-payment__risk-label">
            {{ $t('process_center.payment_widget.risk') }}
            <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('process_center.payment_widget.risk')">
              <v-icon size="14" aria-hidden="true">info_outline</v-icon>
              <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.payment_risk_help') }}</v-tooltip>
            </v-btn>
          </small>
          <ul class="b-order-payment__split-risks">
            <li v-for="{ gateway, risk } in splitGatewayPayments" :key="gateway.code">
              <u-payment-risk-indicator v-if="risk !== null" :risk="risk" class="no-inv" small />
              <span v-else class="b-order-payment__risk-empty" aria-hidden="true">—</span>
              <div>
                <bdi>{{ gateway.name || gateway.code }}</bdi>
                <div v-if="risk === null" class="sd-modern-subtitle">{{ $t('process_center.modern.risk_not_recorded') }}</div>
              </div>
            </li>
          </ul>
        </v-col>
        <v-col v-else-if="payment && !modern" class="border-end-grater-md p-2" cols="6" md="2">
          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.risk") }}
          </small>
          <br />

          <div class="text-center">
            <u-payment-risk-indicator
              :risk="payment.risk"
            ></u-payment-risk-indicator>
          </div>
        </v-col>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Billing ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <v-col
          v-if="splitPaymentBilling.length || (!splitGatewayPayments.length && billing_details)"
          class="p-2 b-order-payment__billing-fact"
          :class="{ 'border-end-grater-md': !modern }"
          cols="6"
          md="2"
        >
          <small class="font-weight-bold"
            >{{ $t("process_center.payment_widget.billing_details") }}
          </small>
          <template v-if="splitPaymentBilling.length">
            <section v-for="{ gateway, billing } in splitPaymentBilling" :key="gateway.code" class="b-order-payment__split-billing">
              <h4>{{ gateway.name || gateway.code }}</h4>
              <u-payment-billing-details :billing-detail="billing" :compact-country="modern" />
            </section>
          </template>
          <u-payment-billing-details v-else :billing-detail="billing_details" :compact-country="modern" />
        </v-col>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Summery > Country + Map ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <v-col v-if="splitPaymentCountries.length" class="p-2 b-order-payment__country-fact" cols="12" md="3">
          <small class="font-weight-bold">{{ $t('process_center.modern.payment_countries') }}</small>
          <u-map-countries-heatmap v-if="splitPaymentCountries.length > 1" :country-data="splitPaymentCountryMap" class="b-order-payment__split-map" aria-hidden="true" />
          <ul class="b-order-payment__split-countries">
            <li v-for="{ country, labels } in splitPaymentCountries" :key="country">
              <flag :iso="country" :squared="false" aria-hidden="true" />
              <div>
                <bdi>{{ getCountryName(country) }}</bdi>
                <div class="b-order-payment__country-sources">{{ labels.map(label => $t(label)).join(' · ') }}</div>
              </div>
            </li>
          </ul>
        </v-col>
        <v-col v-else-if="!splitGatewayPayments.length && card" class="pa-2 text-center b-order-payment__country-fact" cols="6" md="2">
          <u-map-countries-single
            :country="card.country"
          ></u-map-countries-single>
        </v-col>
      </v-row>
      <div v-if="modern && has_payment_currency_mismatch" class="sd-modern-notice sd-modern-notice--compact b-order-payment__currency-notice" role="status">
        <v-icon size="17" aria-hidden="true">info_outline</v-icon>
        <p class="sd-modern-notice__content">{{ $t('process_center.modern.payment_currency_mismatch') }}</p>
        <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('process_center.modern.payment_currency_mismatch')">
          <v-icon size="14" aria-hidden="true">help_outline</v-icon>
          <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.payment_currency_mismatch_help', { orderCurrency: GetUserSelectedCurrencyName(order.currency, false) }) }}</v-tooltip>
        </v-btn>
      </div>
      <div v-if="modern && isAvocadoQuote" class="b-order-payment__quote-status" role="status">
        <v-icon size="17" aria-hidden="true">pending_actions</v-icon>
        <p>{{ $t('process_center.modern.avocado_payment_empty') }}</p>
      </div>
      <div v-else-if="modern" class="sd-modern-notice sd-modern-notice--compact b-order-payment__review">
        <v-icon size="17" aria-hidden="true">checklist</v-icon>
        <p class="sd-modern-notice__content">{{ $t(isModernFulfillment ? 'process_center.modern.fulfillment_payment_help' : isHyper ? 'process_center.modern.hyper_payment_review' : isAvocado ? 'process_center.modern.avocado_payment_review' : isPOS ? 'process_center.modern.pos_payment_review' : isFile ? 'process_center.modern.file_payment_review' : isVirtual ? 'process_center.modern.virtual_payment_review' : isService ? 'process_center.modern.service_payment_review' : 'process_center.modern.payment_review') }}</p>
      </div>
    </div>

    <!-- █████████████████████ COD Action > Modern █████████████████████ -->
    <!-- The customer pays offline at delivery; the seller records it here once the order is delivered. -->

    <section
      v-if="show_cod_action || show_cod_guide"
      class="b-order-payment__cod"
      :aria-labelledby="show_cod_action ? `b-order-payment-cod-${order.id}` : undefined"
    >
      <h3 v-if="show_cod_action" :id="`b-order-payment-cod-${order.id}`">
        {{ $t("process_center.modern.cod_title") }}
      </h3>
      <p v-if="show_cod_action" class="sd-modern-subtitle">
        {{ $t(order.cod_deposit ? 'process_center.modern.cod_balance_confirm' : 'process_center.modern.cod_subtitle') }}
      </p>

      <div v-if="show_cod_action" class="b-order-payment__cod-action">
        <!-- A disabled button gets no pointer events, so its explanation is anchored on this wrapper. -->
        <span class="b-order-payment__cod-trigger">
          <v-btn
            :disabled="cod_locked"
            :color="cod_locked ? undefined : 'primary'"
            :size="cod_locked ? undefined : 'x-large'"
            :variant="cod_locked ? 'outlined' : 'flat'"
            :class="{ 'sd-modern-button--x-large': !cod_locked }"
            :aria-describedby="
              cod_locked ? `b-order-payment-cod-status-${order.id}` : undefined
            "
            class="sd-modern-button"
            rounded
            @click="
              accept_action = false;
              dialog_customer_pay_money_cod = true;
            "
          >
            <v-icon start aria-hidden="true">paid</v-icon>
            {{ $t("process_center.payment_widget.action_cod_pay") }}
            <v-tooltip
              v-if="!cod_locked"
              activator="parent"
              location="top"
              :open-on-focus="true"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("process_center.modern.cod_ready_help") }}</v-tooltip
            >
          </v-btn>
          <v-tooltip
            v-if="cod_locked"
            activator="parent"
            location="top"
            :open-on-click="true"
            content-class="sd-modern-tooltip text-start"
            >{{ $t(order.cod_deposit ? 'process_center.modern.cod_locked' : 'process_center.modern.cod_locked_help') }}</v-tooltip
          >
        </span>
        <span
          v-if="cod_locked"
          :id="`b-order-payment-cod-status-${order.id}`"
          class="sd-modern-status sd-modern-status--plain"
        >
          <span
            class="sd-modern-status__dot sd-modern-status__dot--warning"
            aria-hidden="true"
          />
          {{ $t("process_center.modern.cod_locked") }}
        </span>
      </div>

      <details
        v-if="show_cod_guide"
        class="b-order-payment__cod-guide"
        @toggle="cod_guide_open = $event.target.open"
      >
        <summary>{{ $t("process_center.modern.cod_guide") }}</summary>
        <s-article-flow
          v-if="cod_guide_open"
          :block="cod_flow"
          :rail-columns="cod_flow.nodes.length"
          :legend-labels="cod_flow_legend"
          compact
          class="b-order-payment__cod-flow"
        >
          <template #caption>
            <figcaption class="sd-modern-subtitle">
              {{ $t("process_center.modern.cod_guide_hint") }}
            </figcaption>
          </template>
          <template #node-icon="{ node }">
            <span
              v-if="node.outcome?.tone === 'warning'"
              class="b-order-payment__cod-outline no-inv"
              aria-hidden="true"
            />
            <v-icon class="b-order-payment__cod-icon" size="18" aria-hidden="true">{{
              node.icon
            }}</v-icon>
          </template>
        </s-article-flow>
      </details>
    </section>

    <!-- █████████████████████ Payment detail table █████████████████████ -->

    <div
      v-if="order"
      :class="{
        'mx-n6': !modern && $vuetify.display.smAndDown,
        'rounded-xl mb-4 border': !modern && !$vuetify.display.smAndDown,
        'b-order-payment__ledger': modern,
        'mt-5 overflow-hidden': !modern,
      }"
    >
      <b-order-payment-table
        ref="table"
        :cod-enable="codEnable"
        :is-role-panel="isRolePanel"
        :order="order"
        :shop="shop"
        :modern="modern"
        :is-fulfillment="isModernFulfillment"
        :incentive-routes="incentiveRoutes"
        :shipping-method-route="shippingMethodRoute"
        :tax-details-outside-ledger="showTaxDocuments"
        :bill-display="modern && isSubscription ? 'none' : 'inline'"
        :class="{ 'b-order-payment-table--workspace': modern && viewMode === 'workspace' }"
        style="border-radius: unset"
        @fetch-order="$emit('fetch-order')"
      >
      </b-order-payment-table>
      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Footer ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

      <v-row align="center" :class="modern ? 'b-order-payment__footer' : 'border-top bg-light'" no-gutters>
        <v-col class="p-2" cols="12" sm="3">
          <p class="font-weight-bold text-muted small my-1">
            {{
              $t(isModernFulfillment ? 'process_center.modern.fulfillment_merchandise' : "process_center.payment_widget.total_order_price_before_tax")
            }}
          </p>
          <u-price :amount="order.price" :currency="order.currency"></u-price>
        </v-col>

        <v-col v-if="modern || tax" class="p-2" cols="12" sm="3">
          <p class="font-weight-bold text-muted small my-1">
            {{ $t("global.commons.tax") }}
          </p>

          <u-price v-if="!modern || tax != null || tax_shipping" :amount="modern ? (Number(tax || 0) + Number(tax_shipping || 0)) : tax" :currency="order.currency"></u-price>
          <span v-else>—</span>
        </v-col>

        <v-col v-if="modern" class="p-2" cols="12" sm="3">
          <p class="font-weight-bold text-muted small my-1">{{ $t('process_center.modern.progress_order_total') }}</p>
          <u-price v-if="paymentProgress?.payable != null" :amount="paymentProgress.payable" :currency="order.currency" />
          <span v-else>—</span>
        </v-col>

        <v-col v-if="modern" class="p-2" cols="12" sm="3">
          <p class="font-weight-bold text-muted small my-1">{{ $t('process_center.modern.progress_total_payment') }}</p>
          <u-price v-if="paymentProgress?.ledgerReceived != null" :amount="paymentProgress.ledgerReceived" :currency="order.currency" />
          <span v-else>—</span>
        </v-col>

        <v-col v-if="!modern || payment_sankey_chart_data.links.length" cols="12" sm="6" :class="{ 'b-order-payment__flow': modern }">
          <div v-if="modern" class="b-order-payment__flow-heading">
            <h3>{{ $t(isModernFulfillment || has_payment_currency_mismatch || isAvocadoQuote ? 'process_center.modern.order_composition' : 'process_center.modern.payment_flow') }}</h3>
            <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t(isModernFulfillment || has_payment_currency_mismatch || isAvocadoQuote ? 'process_center.modern.order_composition' : 'process_center.modern.payment_flow')">
              <v-icon size="14" aria-hidden="true">info_outline</v-icon>
              <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">
                {{ $t(isModernFulfillment ? 'process_center.modern.fulfillment_payment_help' : isAvocadoQuote ? 'process_center.modern.avocado_quote_flow_help' : has_payment_currency_mismatch ? 'process_center.modern.order_composition_help' : payment_sankey_data.marketplace ? 'process_center.modern.marketplace_payment_flow_help' : 'process_center.modern.payment_flow_help') }}
                <template v-if="payment_sankey_chart_data.links.some(link => link.annotation)">
                  {{ $t('process_center.modern.payment_affiliate_flow_help') }}
                </template>
              </v-tooltip>
            </v-btn>
            <span class="b-order-payment__currency"><u-currency-icon :currency="order.currency" flag small /><bdi>{{ order.currency }}</bdi></span>
          </div>
          <div
            :class="{
              'b-order-payment__sankey-scroll': modern && (payment_sankey_data.codPaymentCount || payment_sankey_data.marketplace),
              'b-order-payment__sankey-scroll--split': modern && payment_sankey_data.codPaymentCount === 2,
              'b-order-payment__sankey-scroll--marketplace': modern && payment_sankey_data.marketplace,
            }"
            :tabindex="modern && (payment_sankey_data.marketplace || (payment_sankey_data.codPaymentCount && $vuetify.display.smAndDown)) ? 0 : undefined"
            :role="modern && (payment_sankey_data.codPaymentCount || payment_sankey_data.marketplace) ? 'region' : undefined"
            :aria-label="modern && (payment_sankey_data.codPaymentCount || payment_sankey_data.marketplace) ? $t('process_center.modern.payment_flow') : undefined"
          >
            <u-chart-sankey
              :config="configurePaymentSankey"
              :generator="modern ? modern_sankey_generator : undefined"
              :data="payment_sankey_chart_data"
              :class="{ 'b-order-payment__sankey': modern, 'b-order-payment__sankey--cod-advance': modern && order.cod_deposit }"
              :style="modern ? { height: payment_sankey_chart_data.height + 'px' } : { height: '100px', fontSize: '11px' }"
            />
          </div>
          <details v-if="modern" class="b-order-payment__flow-values" :class="{ 'b-order-payment__flow-values--cod-advance': payment_sankey_data.codPaymentCount, 'b-order-payment__flow-values--marketplace': payment_sankey_data.marketplace }">
            <summary>{{ $t('process_center.modern.payment_flow_values') }} · <bdi>{{ order.currency }}</bdi></summary>
            <table class="sd-modern-table">
              <thead><tr><th scope="col">{{ $t('global.commons.title') }}</th><th scope="col">{{ $t('global.commons.amount') }}</th></tr></thead>
              <tbody>
                <template v-for="node in payment_sankey_chart_data.valueNodes || payment_sankey_chart_data.nodes" :key="node.key ?? node.name">
                  <tr v-if="node.amount != null || node.allocation">
                    <th scope="row">{{ node.fullName ?? node.name }}</th>
                    <td><bdi v-if="node.amount != null">{{ formatSankeyAmount(node.amount, node.currency) }}</bdi><span v-else>—</span></td>
                  </tr>
                </template>
              </tbody>
            </table>
          </details>
        </v-col>
      </v-row>

      <section v-if="modern && isSubscription" class="b-order-payment__recurring" :aria-label="$t('process_center.modern.subscription_recurring_title')">
        <header class="b-order-payment__recurring-heading">
          <h3><v-icon size="18" aria-hidden="true">receipt_long</v-icon>{{ $t('process_center.modern.subscription_recurring_title') }}</h3>
          <v-btn v-if="!isRolePanel && !IS_VENDOR_PANEL" :to="{ name: 'BPageOrderSubscriptionBills' }" variant="text" color="primary" class="sd-modern-button sd-modern-button--inline">
            {{ $t('process_center.modern.subscription_view_bills') }}<v-icon end size="16" aria-hidden="true">chevron_right</v-icon>
          </v-btn>
        </header>
        <b-order-payment-table
          v-if="bills?.length"
          :cod-enable="codEnable"
          :is-role-panel="isRolePanel"
          :order="order"
          :shop="shop"
          modern
          bill-display="only"
          @fetch-order="$emit('fetch-order')"
        />
        <p v-else class="sd-modern-subtitle">{{ $t('process_center.modern.subscription_no_bills') }}</p>
      </section>
    </div>
    <section
      v-if="showTaxDocuments"
      class="b-order-payment__tax-documents"
      :aria-label="$t('process_center.modern.payment_tax_documents')"
    >
      <header class="b-order-payment__tax-heading">
        <h3>
          <b-order-processing-icon name="receipt" :size="18" />
          {{ $t('process_center.modern.payment_tax_documents') }}
        </h3>
        <b-process-center-print-receipt-button v-if="showInvoice" :basket="order" :pos="isPOS">
          <template #activator="{ props }">
            <v-btn v-bind="props" color="primary" variant="text" class="b-order-payment__invoice">
              <span><v-icon icon="fa:fas fa-scroll" size="16" aria-hidden="true" />{{ $t('process_center.menu.receipt') }}</span>
              <v-tooltip
                :text="$t('process_center.modern.payment_invoice_help')"
                activator="parent" location="top" open-on-focus :persistent="false"
                content-class="sd-modern-tooltip text-start"
              />
            </v-btn>
          </template>
        </b-process-center-print-receipt-button>
      </header>

      <div v-if="showRecordedItemTax || showRecordedShippingTax || has_tax_detail" class="b-order-payment__tax-body">
        <dl v-if="showRecordedItemTax || showRecordedShippingTax" class="b-order-payment__tax-amounts">
          <div v-if="showRecordedItemTax">
            <dt>{{ $t('process_center.modern.payment_recorded_item_tax') }}</dt>
            <dd><u-price :amount="tax" :currency="order.currency" /></dd>
            <dd v-if="order.tax_included" class="sd-modern-subtitle">{{ $t('global.commons.tax_included') }}</dd>
          </div>
          <div v-if="showRecordedShippingTax">
            <dt>{{ $t('global.commons.tax_shipping') }}</dt>
            <dd><u-price :amount="tax_shipping" :currency="order.currency" /></dd>
          </div>
        </dl>

        <template v-if="has_tax_detail">
          <details
            :key="order.id"
            :open="tax_details_open"
            class="b-order-payment__tax-details"
            @toggle="tax_details_open = $event.currentTarget.open"
          >
            <summary
              :id="`b-order-payment-tax-toggle-${$.uid}`"
              :aria-controls="`b-order-payment-tax-details-${$.uid}`"
              @keydown.esc.stop="tax_details_help_open = false"
            >
              <v-icon class="b-order-payment__tax-caret" size="14" aria-hidden="true">expand_more</v-icon>
              {{ $t('process_center.modern.payment_item_tax_details') }}
            </summary>
          </details>
          <div
            :id="`b-order-payment-tax-details-${$.uid}`"
            :hidden="!tax_details_open"
            class="b-order-payment__tax-scroll"
            role="region"
            tabindex="0"
            :aria-label="$t('process_center.modern.payment_item_tax_details')"
          >
            <table v-if="tax_details_open" class="b-order-payment__tax-table" role="presentation">
              <tbody><b-order-payment-row-tax :order="order" :shop="shop" modern /></tbody>
            </table>
          </div>
          <v-tooltip
            v-model="tax_details_help_open"
            :activator="`#b-order-payment-tax-toggle-${$.uid}`"
            location="top"
            open-on-focus
            content-class="sd-modern-tooltip text-start"
            :text="$t(tax_details_open ? 'process_center.modern.payment_hide_item_tax_details' : 'process_center.modern.payment_show_item_tax_details')"
          />
        </template>
      </div>

      <b-order-credit-notes
        v-if="showCreditNotes"
        :shop-id="shop.id"
        :order-id="order.id"
        :refunded-amount="payment?.refund_amount"
        embedded
      />
    </section>
    <b-order-credit-notes
      v-else-if="showCreditNotes"
      :shop-id="shop.id"
      :order-id="order.id"
      :refunded-amount="payment?.refund_amount"
    />
  </div>

  <!-- █████████████████████████ Dialog > Confirm COD Payment █████████████████████████ -->

  <v-bottom-sheet
    v-if="!isRolePanel"
    v-model="dialog_customer_pay_money_cod"
    max-width="98vw"
    width="680"
    content-class="rounded-t-xl"
  >
    <v-card
      class="text-start"
      :class="{ 'b-order-payment-cod-dialog': modern }"
      rounded="t-xl"
    >
      <v-card-title class="d-flex align-center text-wrap">
        <v-icon class="me-2">paid</v-icon>
        {{ $t("process_center.payment_widget.pay_cod_dialog.title") }}
        <v-spacer></v-spacer>
        <u-currency-icon :currency="order.currency" flag></u-currency-icon>
      </v-card-title>

      <v-card-text class="text-start">
        <div class="mb-5">
          {{ $t(order.cod_deposit ? 'process_center.modern.cod_balance_confirm' : 'process_center.payment_widget.pay_cod_dialog.message') }}
          <p v-if="order.cod_deposit" class="font-weight-bold mt-2">
            <u-price :amount="order.cod_deposit.remaining" :currency="order.cod_deposit.currency" />
          </p>
        </div>

        <div
          v-if="!codGateways?.length && modern"
          class="sd-modern-notice"
          role="alert"
        >
          <v-icon size="18" aria-hidden="true">error_outline</v-icon>
          <div class="sd-modern-notice__content">
            <p class="ma-0">
              {{
                $t("process_center.modern.cod_no_gateway", {
                  currency: order.currency,
                })
              }}
            </p>
            <v-btn
              :to="{ name: 'BPageShopFinanceGateways' }"
              target="_blank"
              rel="noopener noreferrer"
              variant="text"
              color="primary"
              class="sd-modern-button sd-modern-button--inline mt-1"
            >
              {{ $t("process_center.modern.cod_add_gateway") }}
              <v-icon end size="16" aria-hidden="true">north_east</v-icon>
            </v-btn>
          </div>
        </div>
        <div v-else-if="!codGateways?.length">
          <div class="text-red py-2 text-h5">
            <v-icon>report_gmailerrorred</v-icon>
            We can not find any COD gateway to pay. Please add a COD gateway to
            your shop.

            <v-btn
              class="tnt ms-1"
              size="small"
              :to="{ name: 'BPageShopFinanceGateways' }"
              append-icon="launch"
              target="_blank"
              >Add Gateway
            </v-btn>
          </div>
          {{ $t("global.commons.currency") }}:
          <u-currency-icon :currency="order.currency" flag></u-currency-icon>
        </div>
        <u-smart-verify
          v-else
          v-model="accept_action"
          :true-title="$t(order.cod_deposit ? 'process_center.modern.cod_balance_verify' : 'process_center.modern.cod_verify')"
          :true-description="order.cod_deposit ? undefined : $t('process_center.modern.cod_verify_description')"
        ></u-smart-verify>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn
            :class="{ 'sd-modern-button sd-modern-button--compact': modern }"
            :size="modern ? undefined : 'x-large'"
            variant="text"
            @click="dialog_customer_pay_money_cod = false"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>

          <v-btn
            v-for="item in codGateways"
            :key="item.code"
            :class="{
              disabled: !modern && !accept_action,
              'sd-modern-button': modern,
              'sd-modern-button--x-large': modern && accept_action,
            }"
            :disabled="modern ? !accept_action : undefined"
            :loading="busy_pay"
            :color="modern ? (accept_action ? 'primary' : undefined) : 'success'"
            :height="modern ? undefined : 64"
            rounded
            :size="modern && !accept_action ? undefined : 'x-large'"
            :variant="modern ? (accept_action ? 'flat' : 'outlined') : 'elevated'"
            @click="confirmCODPaymentCompleted(item.gateway.code)"
          >
            <img
              :src="getShopImagePath(item.gateway.icon)"
              :width="24"
              alt=""
              class="mx-2"
            />

            <p class="my-0 mx-2">
              {{ item.gateway.name }}
              <br />
              <span class="small mx-2">
                {{
                  $t(
                    "process_center.payment_widget.pay_cod_dialog.confirm_action",
                  )
                }}</span
              >
            </p>
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>
</template>

<script lang="ts">
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import BOrderStepStatus from "../../icon/BOrderStepStatus.vue";
import UPaymentRiskIndicator from "../../../../ui/payment/risk/indicator/UPaymentRiskIndicator.vue";
import UPaymentCard from "../../../../ui/payment/card/UPaymentCard.vue";
import UPaymentBillingDetails from "../../../../ui/payment/billing-details/UPaymentBillingDetails.vue";
import UMapCountriesSingle from "../../../../ui/map/countries/single/UMapCountriesSingle.vue";
import UMapCountriesHeatmap from "../../../../ui/map/countries/heatmap/UMapCountriesHeatmap.vue";
import ProductsDenseImagesCircles from "../../../../storefront/product/products-dense-images-circles/ProductsDenseImagesCircles.vue";
import VariantItemViewMicro from "../../../../storefront/product/variant/VariantItemViewMicro.vue";
import BCampaignSourceIcon from "../../../campaign/source/icon/BCampaignSourceIcon.vue";
import BCampaignMediumIcon from "../../../campaign/medium/icon/BCampaignMediumIcon.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import BOrderPaymentRowPending from "../../../order/payment/row/pending/BOrderPaymentRowPending.vue";
import BOrderPaymentRowGiftcard from "../../../order/payment/row/giftcard/BOrderPaymentRowGiftcard.vue";
import BOrderPaymentRowPayment from "../../../order/payment/row/payment/BOrderPaymentRowPayment.vue";
import USmartToggle from "../../../../ui/smart/toggle/USmartToggle.vue";
import USmartVerify from "../../../../ui/smart/verify/USmartVerify.vue";
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import BOrderPaymentRowTax from "../../../order/payment/row/tax/BOrderPaymentRowTax.vue";
import BAccountCard from "../../../account/card/BAccountCard.vue";
import UCurrencyIcon from "../../../../ui/currency/icon/UCurrencyIcon.vue";
import UTextValueBox from "../../../../ui/text/value-box/UTextValueBox.vue";
import { TransactionStatus } from "@selldone/core-js/enums/payment/TransactionStatus";
import BOrderPaymentTable from "../../../order/payment/table/BOrderPaymentTable.vue";
import BOrderCreditNotes from "../../../order/payment/credit-notes/BOrderCreditNotes.vue";
import BProcessCenterPrintReceiptButton from "../../../process-center/print/receipt/BProcessCenterPrintReceiptButton.vue";
import UChartSankey from "../../../../ui/chart/sankey/UChartSankey.vue";
import chartSankey from "../../../../ui/chart/sankey/core/sankey.js";
import { SANKEY_ANNOTATION_HEIGHT } from "../../../../ui/chart/sankey/svg/sankey.js";
import { orderPaymentProgress } from "./orderPaymentProgress";
import { CurrencyHelper } from "@selldone/core-js/helper/currency/CurrencyHelper";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import { Basket, Bill, ShopOptionsHelper } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import ClubMixin from "@selldone/components-vue/mixin/club/ClubMixin.ts";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import SArticleFlow from "@selldone/components-vue/article/add-on/flowchart/SArticleFlow.vue";
import type {
  ApiDocFlowBlock,
  ApiDocFlowOutcome,
} from "@selldone/components-vue/article/add-on/flowchart/flow-content";

// Simple 16px outlines for the payment chart's small labels.
const PAYMENT_FLOW_ICONS = {
  tax: "M3.5 2.5h9v11l-2.25-1.6L8 13.5l-2.25-1.6L3.5 13.5zM6 6h4M6 8.75h4",
  shipping_tax: "M2.5 5.5 4 2.5h8l1.5 3v8h-11zM2.5 5.5h11M6 11.5l4-4M6 7.5h.01M10 11.5h.01",
  delivery: "M2 10.5v-6h7v6H6M9 6.5h2.5l2.5 2.5v1.5h-1.5M9 10.5h1.5M2 10.5h1.5M6 11.5a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0zm7 0a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0z",
  discount: "M2.5 8.5 8.5 2.5h5v5l-6 6zM10.75 5.25h.01",
  discount_code: "M2 4.5h12v2a1.5 1.5 0 0 0 0 3v2H2v-2a1.5 1.5 0 0 0 0-3zM6 9.5l4-3M6 6.5h.01M10 9.5h.01",
  coupon: "M2 4.5h12v2a1.5 1.5 0 0 0 0 3v2H2v-2a1.5 1.5 0 0 0 0-3zM6 8h4",
  club: "M5 2.5h6L9.5 7h-3zM11 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  lottery: "M2.5 6h11v2.5h-11zM4 8.5v5h8v-5M8 6v7.5M8 6C4 6 4 2.5 6 2.5c1.2 0 2 2 2 3.5 0-1.5.8-3.5 2-3.5 2 0 2 3.5-2 3.5",
  cross_sell: "M2.5 6H10v7.5H2.5zM6 6V2.5h7.5V10H10",
};
const AFFILIATE_PAYOUT_ICON = "M6.5 5.5 8 4a2.8 2.8 0 0 1 4 4l-1.5 1.5m-1 1L8 12a2.8 2.8 0 0 1-4-4l1.5-1.5M6 10l4-4";

export default {
  name: "BOrderDashboardPayment",
  mixins: [DateMixin, ClubMixin, CurrencyMixin],
  inject: { $shop: { default: null } },

  components: {
    UMapCountriesHeatmap,
    BOrderProcessingIcon,
    BOrderStepStatus,
    UWidgetHeader,
    SArticleFlow,
    UChartSankey,
    BOrderPaymentTable,
    BOrderCreditNotes,
    BProcessCenterPrintReceiptButton,
    UTextValueBox,
    UCurrencyIcon,
    BAccountCard,
    BOrderPaymentRowTax,
    USmartVerify,
    USmartToggle,
    BOrderPaymentRowPayment,
    BOrderPaymentRowGiftcard,
    BOrderPaymentRowPending,
    UPriceInput,
    BCampaignMediumIcon,
    BCampaignSourceIcon,
    VariantItemViewMicro,
    ProductsDenseImagesCircles,
    UMapCountriesSingle,
    UPaymentBillingDetails,
    UPaymentCard,
    UPaymentRiskIndicator,
  },
  emits: ["fetch-order"],
  props: {
    shop: {
      require: true,
      type: Object,
    },
    order: {
      require: true,
      type: Object,
    },

    codEnable: {
      require: false,
      type: Boolean,
      default: false,
    },
    isRolePanel: Boolean,
    isFulfillment: Boolean,
    modern: { type: Boolean, default: false },
    viewMode: {
      type: String,
      default: 'refined',
      validator: (value: string) => ['refined', 'workspace'].includes(value),
    },
  },

  data: function () {
    return {
      PhysicalOrderStates: Basket.PhysicalOrderStates,

      TransactionStatus: TransactionStatus,

      ProductType: ProductType,

      BillStatus: Bill.Status,

      dialog_customer_pay_money_cod: false,
      accept_action: false,
      cod_guide_open: false,
      buyer_help_open: false,
      customer_help_open: false,

      busy_check: false,

      busy_affiliate: false,

      busy_pay: false,

      expanded_bill: null,

      //---------------------------------------------
      busy_update_bill_status: null,

      //---------------------------------------------
      tax_details_open: false,
      tax_details_help_open: false,
      affiliate_link_help_open: false,
      // Keep this order's presentation settings out of other shared chart instances.
      modern_sankey_generator: chartSankey(),
    };
  },

  computed: {
    isModernFulfillment() {
      return this.modern && this.isFulfillment;
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    isMerchantOrderContext() {
      const { shop_id, basket_id } = this.$route.params;
      return (
        !this.isRolePanel &&
        !this.IS_VENDOR_PANEL &&
        !this.isFulfillment &&
        !!this.shop?.id &&
        (shop_id == null || String(this.shop.id) === String(shop_id)) &&
        !!this.order?.id &&
        String(this.order.id) === String(basket_id)
      );
    },

    incentiveRoutes() {
      return {
        discountCode: this.getMerchantResourceRoute('BPageDiscountCodeDashboard', 'discount_code_id', this.order.discount_order?.discount_code, 'INCENTIVES'),
        coupon: this.getMerchantResourceRoute('BPageCouponDashboard', 'coupon_id', this.order.coupon_order?.coupon, 'INCENTIVES'),
        club: this.getMerchantResourceRoute('BPageClubDashboard', 'club_id', this.order.club_order?.club, 'CUSTOMERS'),
      };
    },

    shippingMethodRoute() {
      const type = this.order.delivery_info?.type;
      const method = type && this.shop?.transportations?.find((method) => method.type === type);
      return this.getMerchantResourceRoute('BPageTransportationRates', 'transportation_id', method, 'LOGISTIC');
    },

    affiliateDashboardRoute() {
      if (this.modern) {
        return this.getMerchantResourceRoute('BPageAffiliateDashboard', 'affiliate_id', this.affiliate, 'MARKETING');
      }
      if (this.isRolePanel || this.IS_VENDOR_PANEL || !this.affiliate?.id) return null;
      return { name: 'BPageAffiliateDashboard', params: { affiliate_id: this.affiliate.id } };
    },

    showCreditNotes() {
      return this.isMerchantOrderContext &&
        (this.isPhysical || this.isFile || this.isVirtual || this.isService || this.isSubscription);
    },

    showInvoice() {
      return String(this.$shop?.id) === String(this.shop?.id) &&
        (this.showCreditNotes || (this.isMerchantOrderContext && this.isPOS));
    },

    showTaxDocuments() {
      return this.modern && (this.showInvoice || this.showRecordedItemTax ||
        this.showRecordedShippingTax || this.has_tax_detail);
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
    isAvocado() {
      return this.order.type === "AVO";
    },
    isAvocadoQuote() {
      return this.modern && this.isAvocado && !this.isPayed && !this.payment &&
        !this.bills?.some(bill => bill.payment) && !this.gift_cards?.length;
    },
    delivery_price_in_total() {
      if (this.modern && this.isAvocado && !this.order.delivery) return 0;
      return this.order.delivery_price > 0 ? this.order.delivery_price : 0;
    },
    isPOS() {
      return this.order.type === "POS";
    },
    isHyper() {
      return this.order.type === "HYP";
    },

    //------------------------------------------------------------------------
    checkout() {
      return ShopOptionsHelper.GetCheckout(this.shop || this.$shop);
    },

    /**
     * Select the custom checkout form
     */
    checkout_form() {
      const country = this.order.receiver_info?.country
        ? this.order.receiver_info.country
        : this.order.billing?.country;
      if (country && this.checkout[`form_${country}`]) {
        return this.checkout[`form_${country}`];
      }
      return this.checkout?.form;
    },
    order_form() {
      return this.order?.form;
    },
    //------------------------------------------------------------------------

    in_this_step() {
      const reserved = this.order.status === Basket.Status.Reserved.code;

      // console.log('===========',this.order.delivery_state ,reserved)
      if (this.isPhysical) {
        return (
          this.order.delivery_state ===
            Basket.PhysicalOrderStates.CheckQueue.code && reserved
        );
      } else if (this.isVirtual) {
        return (
          this.order.delivery_state ===
            Basket.VirtualOrderStates.CheckQueue.code && reserved
        );
      } else if (this.isFile) {
        return (
          this.order.delivery_state ===
            Basket.FileOrderStates.PreparingOrder.code && reserved
        );
      } else if (this.isService) {
        return (
          this.order.delivery_state ===
            Basket.ServiceOrderStates.CheckQueue.code &&
          reserved &&
          !this.in_service_billing_state
        );
      }

      // TODO: add POS! add Fulfilment!

      return false;
    },
    /**
     * Service pre checkout step:
     * All items must have service_item (set by seller in the service billing state)
     * @returns {boolean|*}
     */
    in_service_billing_state() {
      return this.isService && this.order.items.some((it) => !it.service_item);
    },
    can_add_pending_transaction() {
      return this.isService; // Always can edit bills (Not paid bills)
    },

    campaign_link() {
      // Basket
      return this.order.campaign_link;
    },

    campaign() {
      // POS Basket
      return this.order.campaign;
    },
    channel() {
      // POS Basket
      return this.order.channel;
    },

    buyer() {
      return this.order.buyer;
    },
    customer() {
      return this.order.customer;
    },

    isPayed() {
      return this.order.status === "Payed";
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
        !this.isPayed &&
        this.transactions_pending.some((item) => item.status === "Canceled")
      );
    },
    isSucceeded() {
      return this.isPayed && (!this.order.service_deposit || this.order.service_deposit.settled);
    },

    paymentStepStatus(): 'complete' | 'active' | null {
      if (!this.modern || !this.order.status || this.order.reject || this.order.status === Basket.Status.Canceled.code) return null;

      if (!this.isRolePanel && !this.IS_VENDOR_PANEL && !this.isFulfillment) {
        const canUpdateOrder = this.writeShopAccess?.("ORDERS");
        const billPayments = (this.order.bills ?? [])
          .filter(bill => bill.status !== 'CANCELED')
          .map(bill => bill.payment);
        const canCapture = this.writeShopAccess?.("ACCOUNTING") && [this.payment, ...billPayments].some(payment =>
          payment?.status === TransactionStatus.RequireCapture.code &&
          payment.id && payment.shop_id && payment.gateway?.code
        );
        const canReviewTransfer = canUpdateOrder && this.order.status === Basket.Status.Reserved.code &&
          this.transactions_pending?.some(attempt => attempt.dir && attempt.gateway_code &&
            attempt.status === TransactionStatus.Processing.code && attempt.billing_details?.receipt);
        const split = this.order.cod_deposit;
        const canRecordCOD = canUpdateOrder && this.show_cod_action && !this.cod_locked &&
          this.shop.shop_gateways?.length && this.codGateways.length &&
          (!split || (split.paid && split.remaining > 0));
        if (canCapture || canReviewTransfer || canRecordCOD) return 'active';
      }

      const progress = this.paymentProgress;
      return this.isSucceeded && !this.is_require_capture &&
        progress?.basis != null && progress.basis === progress.received &&
        !progress.refunded && !progress.pendingRefund && !progress.refundIncomplete
        ? 'complete' : null;
    },

    paymentProgress() {
      if (!this.modern) return null;
      const mode = this.isModernFulfillment ? 'fulfillment'
        : this.isAvocadoQuote ? 'quote'
        : this.isSubscription ? 'subscription'
        : this.isService ? 'service'
        : 'order';
      return orderPaymentProgress(this.order, mode, this.cod_cash_recorded);
    },
    paymentProgressNote() {
      const progress = this.paymentProgress;
      if (progress?.mixed) return 'process_center.modern.progress_currency_note';
      if (progress?.refundIncomplete) return 'process_center.modern.progress_refund_unknown';
      if (progress?.unavailable) return 'process_center.modern.progress_unknown';
      return progress?.notice || (progress?.total === 0
        ? 'process_center.modern.progress_none_due'
        : 'process_center.modern.progress_unknown');
    },
    paymentProgressSegments() {
      const progress = this.paymentProgress;
      if (!progress) return [];
      const difference = this.$t('process_center.modern.progress_difference');
      const { basis } = progress;
      if (basis === null) {
        return [{
          phase: 'neutral',
          label: progress.difference === null ? this.$t('process_center.modern.cod_progress') : difference,
          amount: progress.difference,
          currency: progress.currency,
          status: progress.difference === null ? this.$t(this.paymentProgressNote) : null,
          share: 1,
        }];
      }
      return progress.segments.map(({ phase, amount, stage }) => {
        let status = null;
        if (phase === 'refund') status = this.$t('process_center.modern.progress_refunded');
        else if (phase === 'recorded' && stage?.refunded) status = this.$t('process_center.modern.progress_net');
        else if (stage) status = this.$t(`process_center.modern.progress_phase_${phase}`);
        return {
          phase,
          amount,
          label: stage ? stage.name || this.$t(stage.label, { number: stage.number }) : difference,
          currency: stage?.currency ?? progress.currency,
          status,
          share: amount / basis,
        };
      });
    },

    isTestPayment() {
      return this.payment && !this.payment.livemode;
    },

    card() {
      if (!this.payment) return null;
      return this.payment.card;
    },
    payment() {
      return this.order.payment;
    },

    gateway() {
      if (!this.payment) return null;
      return this.payment.gateway;
    },

    gatewayDashboardRoute() {
      return this.getGatewayDashboardRoute(this.gateway?.code);
    },

    splitGatewayPayments() {
      if (!this.order.cod_deposit) return [];

      const advance = this.order.cod_advance_payment;
      const balance = this.order.cod_balance_payment;
      return [
        {
          gateway: advance?.gateway,
          label: "global.payment_form.cod_advance.advance",
          risk: advance?.risk,
          billing: advance?.billing_details,
          country: advance?.card?.country,
          countryLabel: "process_center.bills.card_country",
        },
        {
          gateway: balance?.gateway || this.gateway,
          label: "global.payment_form.cod_advance.at_delivery",
          risk: balance?.risk,
          billing: balance?.billing_details,
          country: balance?.handover_country,
          countryLabel: "process_center.modern.cod_handover_country",
        },
      ].filter(({ gateway }) => gateway?.code).map(({ gateway, label, risk, billing, country, countryLabel }) => ({
        gateway,
        label,
        risk: Number.isFinite(risk) && risk >= 0 ? risk : null,
        billing,
        country,
        countryLabel,
        route: this.getGatewayDashboardRoute(gateway.code),
      }));
    },

    splitPaymentBilling() {
      return this.splitGatewayPayments.filter(({ billing }) => billing);
    },

    splitPaymentCountries() {
      const labelsByCountry = new Map<string, string[]>();
      for (const { country, countryLabel } of this.splitGatewayPayments) {
        if (typeof country !== 'string' || !/^[A-Z]{2}$/.test(country)) continue;
        const labels = labelsByCountry.get(country) ?? [];
        labels.push(countryLabel);
        labelsByCountry.set(country, labels);
      }
      return Array.from(labelsByCountry, ([country, labels]) => ({ country, labels }));
    },

    splitPaymentCountryMap() {
      return Object.fromEntries(this.splitPaymentCountries.map(({ country }) => [country, 100]));
    },

    transactions_pending() {
      return this.order.transactions_pending;
    },

    billing_details() {
      if (!this.payment) return null;
      return this.payment.billing_details;
    },

    isCOD() {
      return this.codEnable && this.order.status === Basket.Status.COD.code;
    },

    show_cod_action() {
      return this.modern && !this.isRolePanel && this.isCOD && !this.payment;
    },

    show_cod_guide() {
      return this.modern && !this.isRolePanel && this.isPhysical &&
        !!(this.order.cod_deposit || this.isCOD || this.cod_cash_recorded);
    },

    cod_cash_recorded() {
      const deposit = this.order.cod_deposit;
      if (deposit) {
        const balance = this.order.cod_balance_payment;
        return balance?.status === TransactionStatus.Succeeded.code && !!balance.payment_at &&
          balance.currency === deposit.currency && balance.amount === deposit.remaining;
      }
      return !!this.payment?.gateway?.code?.startsWith("cod_") &&
        this.payment.status === TransactionStatus.Succeeded.code && Boolean(this.payment.payment_at);
    },

    /** Online COD payments are confirmed after delivery; POS orders can be confirmed at any time. */
    cod_locked() {
      return (
        !this.isPOS &&
        this.order.delivery_state !== Basket.PhysicalOrderStates.ToCustomer.code
      );
    },

    /** This order's COD steps; the shared flowchart owns layout, motion and step help. */
    cod_flow(): ApiDocFlowBlock {
      const t = (key: string) =>
        this.$t(`process_center.modern.cod_flow_${key}`);
      const advance = this.order.cod_deposit;
      const canceled = this.order.status === Basket.Status.Canceled.code;
      const canDispatch = !advance || !!advance.paid;
      const awaitingCash = this.order.status === Basket.Status.COD.code;
      const states = Basket.PhysicalOrderStates;
      const delivered = this.order.delivery_state === states.ToCustomer.code;
      const sent =
        delivered || this.order.delivery_state === states.SentOrder.code;
      const status = (done: boolean, now: boolean, label?: string): ApiDocFlowOutcome => {
        if (done) return { label: label || t("done"), tone: "success" };
        if (canceled) return { label: this.$t("global.basket_status.canceled"), tone: "error" };
        return now ? { label: label || t("now"), tone: "warning" } : { label: t("next"), tone: "neutral" };
      };
      const step = (id: string, icon: string, outcome: ApiDocFlowOutcome,
          copy: { label?: string; caption?: string; description?: string } = {}) => ({
        id,
        icon,
        label: copy.label ?? t(id),
        caption: copy.caption ?? t(`${id}_caption`),
        description: copy.description ?? t(`${id}_help`),
        outcome,
      });
      const nodes = [step("placed", "shopping_basket", status(true, false),
        advance ? { description: "" } : undefined)];
      if (advance) {
        nodes.push(step("advance", "credit_card", status(advance.paid, true,
          advance.paid ? t("advance_confirmed") : this.$t("global.payment_form.cod_advance.pending")), {
          label: this.$t("global.payment_form.cod_advance.advance"),
          caption: t("advance_caption"),
          description: advance.paid ? t("placed_advance_help") : t("advance_help"),
        }));
      }
      nodes.push(
        step("ship", "local_shipping", status(sent, canDispatch && !sent)),
        step("delivered", "done_all", status(delivered, sent), advance ? {
          label: t("delivery"),
          description: t("delivered_advance_help"),
        } : undefined),
        step("confirm", "paid", status(this.cod_cash_recorded, canDispatch && delivered && awaitingCash,
          this.cod_cash_recorded ? t("cash_recorded") : undefined), advance ? {
          label: t("record_cash"),
          description: this.$t("process_center.modern.cod_balance_confirm"),
        } : undefined),
      );
      return {
        type: "flow",
        title: this.$t("process_center.modern.cod_guide"),
        description: this.$t("process_center.modern.cod_guide_hint"),
        animated: true,
        nodes,
        edges: nodes.slice(1).map((node, index) => ({ from: nodes[index].id, to: node.id, label: "" })),
      };
    },

    cod_flow_legend() {
      const t = (key: string) =>
        this.$t(`process_center.modern.cod_flow_${key}`);
      return { data: t("moving"), success: t("done"), warning: t("now"), error: this.$t("global.basket_status.canceled") };
    },

    codGateways() {
      if (!this.order) return null;
      return this.shop.shop_gateways.filter(
        (item) =>
          item.gateway.cod && item.gateway.currency === this.order.currency,
      );
    },

    gift_cards() {
      return this.order.gift_cards;
    },

    discount_order() {
      return this.order.discount_order;
    },

    coupon_order() {
      return this.order.coupon_order;
    },

    club_order() {
      return this.order.club_order;
    },

    lottery_order() {
      return this.order.lottery_order;
    },

    club() {
      if (!this.club_order) return null;
      return this.getCustomerClubLevel(this.club_order.club.level);
    },

    has_payment_currency_mismatch() {
      const payments = [
        this.payment,
        this.order.cod_deposit?.paid ? this.order.cod_deposit : null,
        ...(this.bills || []).flatMap((bill) => [bill.payment, ...(bill.gift_cards || [])]),
      ];
      return [...payments, ...(this.gift_cards || [])].some(
        (record) => record?.currency && record.currency !== this.order.currency,
      );
    },

    total_payed() {
      // A native-currency sum cannot combine records from different currencies.
      if (this.has_payment_currency_mismatch) return null;
      let out = 0;
      const recorded = (payment) => payment && (!this.modern || !payment.status ||
        (payment.status === TransactionStatus.Succeeded.code && payment.payment_at));

      // 🟡 💶 Payment of bills:
      if (this.bills?.length) {
        this.bills.forEach((bill) => {
          if (recorded(bill.payment)) out += bill.payment.amount;
        });
      }
      // A service deposit is a separate checkout transaction even once the balance bill exists.
      if (!this.bills?.length || this.order.service_deposit) {
        if (recorded(this.payment)) out += this.payment.amount;
        if (this.order.cod_deposit?.paid) out += this.order.cod_deposit.amount;
      }

      if (this.gift_cards)
        this.gift_cards.forEach((item) => {
          out += item.amount;
        });

      return out;
    },

    marketplace_payment_vendors() {
      // The merchant order response includes these relations only for marketplace orders.
      if (!this.modern || !this.order.vendor_orders?.length) return null;

      const { currency } = this.order;
      const shares = new Map();
      const vendorLabel = this.$t('global.commons.vendor');
      const validAmount = (value) => value != null && value !== '' && Number.isFinite(Number(value));
      let includesVendorShipping = false;
      for (const order of this.order.vendor_orders) {
        const vendorId = Number(order.vendor_id ?? order.vendor?.id);
        const key = `vendor:${vendorId}`;
        const fullName = order.vendor?.name?.trim() || `${vendorLabel} #${vendorId}`;
        const shipping = Math.max(0, Number(order.delivery_price ?? 0));
        includesVendorShipping ||= shipping > 0;
        const entries = (order.transactions ?? []).filter(({ source }) => source === 'ORDER');
        let amount = null;
        if (entries.length) {
          if (entries.every(entry => entry.currency === currency && validAmount(entry.amount))) {
            const net = Number(entries.reduce((sum, entry) => sum + Number(entry.amount), 0).toFixed(8));
            if (net >= 0) amount = net;
          }
        } else if (order.currency === currency && order.status === Basket.Status.Payed.code &&
          validAmount(order.price) && Number.isFinite(shipping) && Number(order.price) >= 0) {
          // Older paid orders can still have the same item and delivery values used for wallet credit.
          amount = Number(order.price) + shipping;
        } else if (order.currency === currency && order.status === Basket.Status.Canceled.code) {
          amount = 0;
        }

        const previous = shares.get(key);
        const avatar = order.vendor?.icon;
        const icon = previous?.icon ?? (avatar ? { image: this.getShopImagePath(avatar, 96) } : undefined);
        if (previous) {
          previous.amount = previous.amount == null || amount == null ? null : previous.amount + amount;
          previous.icon = icon;
        } else {
          const characters = Array.from(fullName);
          const name = characters.length > 22 ? `${characters.slice(0, 21).join('')}…` : fullName;
          shares.set(key, { key, vendorId, name, fullName, amount, icon, allocation: true, color: '#6752a2', tooltip: '' });
        }
      }
      const vendors = [...shares.values()];
      const labelCounts = new Map();
      for (const { name } of vendors) labelCounts.set(name, (labelCounts.get(name) ?? 0) + 1);
      for (const vendor of vendors) {
        if (labelCounts.get(vendor.name) <= 1) continue;
        const suffix = ` #${vendor.vendorId}`;
        vendor.name = Array.from(vendor.name).slice(0, 22 - suffix.length).join('').trimEnd() + suffix;
        vendor.fullName += suffix;
      }
      return { vendors, includesVendorShipping };
    },

    payment_sankey_chart_data() {
      const data = this.payment_sankey_data;
      if (!this.modern) return data;

      const hasVisibleAmount = (value, currencyCode = this.order.currency) => {
        const magnitude = Math.abs(value);
        return Number.isFinite(magnitude) && magnitude > 0 &&
          (!this.GetCurrency(currencyCode) || this.FormatNumberCurrency(magnitude, currencyCode) !== this.FormatNumberCurrency(0, currencyCode));
      };
      // A sub-cent arithmetic residual can be truthy but display as zero.
      const visibleLinks = data.links.filter((link) => hasVisibleAmount(link.value));
      const label = (key) => this.$t(`global.commons.${key}`);
      const payment = label('payment');
      const you = label('you');
      const incentives = label('incentives');
      const chartNodes = [...data.nodes];
      const commission = this.order.affiliate_order;
      const commissionCurrency = commission?.affiliate?.currency;
      const commissionAmount = Number(commission?.amount);
      if (commission?.status === 'ACCEPT' && commissionCurrency && this.GetCurrency(commissionCurrency) &&
          commissionAmount > 0 && hasVisibleAmount(commissionAmount, commissionCurrency) &&
          visibleLinks.some((link) => link.target === you)) {
        const name = this.$t('process_center.modern.payment_affiliate_payout');
        chartNodes.splice(chartNodes.findIndex((node) => node.name === you) + 1, 0, {
          name, amount: commissionAmount, currency: commissionCurrency, color: '#3565a4', icon: { path: AFFILIATE_PAYOUT_ICON },
        });
        visibleLinks.push({ source: you, target: name, value: 0, annotation: true });
      }
      const connected = new Set(visibleLinks.flatMap(({ source, target }) => [source, target]));
      const colors = {
        [label("order")]: "#85828b",
        [label("items")]: this.isAvocadoQuote ? "#268754" : "#85828b",
        [label("delivery")]: this.isAvocadoQuote ? "#ba8b3f" : undefined,
        [payment]: "#3565a4",
        [you]: "#268754",
        [label("tax")]: "#ba8b3f",
        [label("shipping_tax")]: "#ba8b3f",
        [incentives]: "#a16420",
        [label("discount")]: "#147e85",
        [label("discount_code")]: "#9d3e48",
        [label("coupon")]: "#c2185b",
        [label("club")]: "#7548aa",
      };
      const icons = Object.fromEntries(Object.entries(PAYMENT_FLOW_ICONS).map(([key, path]) => [label(key), { path }]));
      // Display recorded amounts, not D3's max(inflow,outflow) or layout epsilon.
      const amounts = {
        [label("items")]: Math.max(
          0,
          this.order.price + this.order.discount -
          this.delivery_price_in_total,
        ),
        [label("payment")]: this.total_payed,
        [you]: data.links.find((link) => link.target === you)?.value,
        [label("tax")]: Math.abs(this.tax),
        [label("shipping_tax")]: Math.abs(this.tax_shipping),
        [label("delivery")]: Math.abs(this.order.delivery_price),
        [label("discount")]: Math.abs(this.items_discount),
        [label("discount_code")]: Math.abs(this.discount_code_amount),
        [label("coupon")]: Math.abs(this.coupon_amount),
        [label("club")]: Math.abs(this.club_amount),
        [label("lottery")]: Math.abs(this.lottery_amount),
        [label("cross_sell")]: Math.abs(this.total_cross_sells_discount),
        [label("offer")]: Math.abs(this.total_offers),
        [label("incentives")]:
          Math.abs(this.items_discount) + Math.abs(this.discount_code_amount) +
          Math.abs(this.coupon_amount) + Math.abs(this.club_amount) +
          Math.abs(this.lottery_amount) + Math.abs(this.total_cross_sells_discount),
      };
      const order = label("order");
      if (this.isHyper && data.nodes.some(node => node.name === order && node.amount == null)) {
        // Include every semantic root branch once, without D3's layout-only floor.
        amounts[order] = data.links
          .filter(link => link.source === order || link.target === order)
          .reduce((sum, link) => sum + amounts[link.source === order ? link.target : link.source], 0);
      }
      const valueNodes = chartNodes.filter((node) => connected.has(node.key ?? node.name) || node.allocation).map((node) => {
        const key = node.key ?? node.name;
        const amount = node.allocation ? node.amount : node.amount ?? amounts[key];
        return {
          ...node,
          color: colors[key] || node.color,
          icon: node.icon || icons[key],
          amount: node.allocation || hasVisibleAmount(amount, node.currency) ? amount : undefined,
        };
      });
      const coloredLinks = visibleLinks.map((link) => {
        const color = valueNodes.find((node) => (node.key ?? node.name) === link.target)?.color;
        return { ...link, sourceColor: color, targetColor: color };
      });
      const incentiveSource = this.has_payment_currency_mismatch && this.$vuetify.display.xs &&
        coloredLinks.some((link) => link.source === incentives)
        ? coloredLinks.find((link) => link.target === incentives)?.source
        : null;
      // Two columns keep the narrow composition legible; exact values retain the subtotal.
      const nodes = valueNodes.filter((node) => connected.has(node.key ?? node.name) &&
        (!incentiveSource || node.name !== incentives));
      const links = incentiveSource
        ? coloredLinks.filter((link) => link.target !== incentives).map((link) =>
            link.source === incentives ? { ...link, source: incentiveSource } : link,
          )
        : coloredLinks;
      const flowLinks = links.filter((link) => !link.annotation);
      const sources = new Set(flowLinks.map((link) => link.source));
      const targets = new Set(flowLinks.map((link) => link.target));
      // Unpaid orders fan in; paid orders fan out. Count the busier outer column.
      const branches = Math.max(
        data.codPaymentCount === 2 ? 3 : 1,
        nodes.filter(({ key, name }) => sources.has(key ?? name) && !targets.has(key ?? name)).length,
        nodes.filter(({ key, name }) => targets.has(key ?? name) && !sources.has(key ?? name)).length,
      );
      const annotationHeight = (links.length - flowLinks.length) * SANKEY_ANNOTATION_HEIGHT;
      const branchHeight = 112 + (branches - 1) * 32;
      const height = (data.marketplace ? branchHeight : Math.min(420, branchHeight)) +
        (this.$vuetify.display.xs ? 24 : 0) + annotationHeight;
      // Give D3 the target size before its data watcher reads the old DOM height.
      return { ...data, padding: 0, height, size: { height: height - 44 }, valueNodes, nodes, links };
    },

    payment_sankey_data() {
      if (this.isModernFulfillment) {
        // Wholesale merchandise is recorded independently from discount and shipping.
        const items = this.$t('global.commons.items');
        const fulfillment = this.$t('process_center.modern.fulfillment_flow');
        return {
          nodes: [{ name: items, amount: this.order.price, color: '#85828b' }, { name: fulfillment, amount: this.order.price, color: '#85828b' }],
          links: [{ source: items, target: fulfillment, value: this.order.price }],
        };
      }
      const total_incentives =
        Math.abs(this.items_discount) +
        Math.abs(this.discount_code_amount) +
        Math.abs(this.coupon_amount) +
        Math.abs(this.club_amount) +
        Math.abs(this.lottery_amount) +
        Math.abs(this.total_cross_sells_discount);

      let payment_to_you =
        this.total_payed -
        (this.tax > 0 ? this.tax : 0) -
        (this.tax_shipping > 0 ? this.tax_shipping : 0);
      if (payment_to_you < 0) payment_to_you = 0;

      let items_total_price =
        this.order.price +
        this.order.discount -
        this.delivery_price_in_total;
      if (items_total_price < 0) items_total_price = 0;

      const _ORDER = this.$t("global.commons.order");
      const _ITEMS = this.$t("global.commons.items");
      const _TAX = this.$t("global.commons.tax");
      const _SHIPPING_TAX = this.$t("global.commons.shipping_tax");
      const _PAYMENT = this.$t("global.commons.payment");
      const _DELIVERY = this.$t("global.commons.delivery");
      const _INCENTIVES = this.$t("global.commons.incentives");
      const _ITEMS_DISCOUNT = this.$t("global.commons.discount");
      const _DISCOUNT_CODE = this.$t("global.commons.discount_code");
      const _COUPON = this.$t("global.commons.coupon");
      const _CLUB = this.$t("global.commons.club");
      const _LOTTERY = this.$t("global.commons.lottery");
      const _CROSS_SELL = this.$t("global.commons.cross_sell");
      const _YOU = this.$t("global.commons.you");

      if (this.isAvocadoQuote) {
        // A quote explains order composition without implying a recorded payment.
        const amounts = [
          { name: _ITEMS, amount: items_total_price, color: "#268754" },
          ...(this.delivery_price_in_total ? [{ name: _DELIVERY, amount: this.delivery_price_in_total, color: "#ba8b3f" }] : []),
          ...(!this.order.tax_included && this.tax ? [{ name: _TAX, amount: this.tax, color: "#ba8b3f" }] : []),
          ...(this.tax_shipping ? [{ name: _SHIPPING_TAX, amount: this.tax_shipping, color: "#ba8b3f" }] : []),
        ];
        return {
          nodes: [{ name: _ORDER, amount: this.final_price, color: "#85828b" }, ...amounts],
          links: amounts.map(node => ({ source: _ORDER, target: node.name, value: node.amount })),
        };
      }

      if (this.has_payment_currency_mismatch) {
        // Explain recorded order amounts without inventing an FX or settlement flow.
        const source = this.order.delivery_price > 0 ? _ORDER : _ITEMS;
        const total = this.$t("process_center.modern.flow_order_total");
        const discounts = [
          [_ITEMS_DISCOUNT, this.items_discount, "#13a4be"],
          [_DISCOUNT_CODE, this.discount_code_amount, "#9b0909"],
          [_COUPON, this.coupon_amount, "#c2185b"],
          [_CLUB, this.club_amount, "#651fff"],
          [_LOTTERY, this.lottery_amount, "#651683"],
          [_CROSS_SELL, this.total_cross_sells_discount, "#cc4f0d"],
          [this.$t("global.commons.offer"), this.total_offers, "#b36f28"],
        ].filter(([, amount]) => !!amount);
        const incentives = discounts.reduce((sum, [, amount]) => sum + Math.abs(amount), 0);
        const out = {
          nodes: [
            { name: source, color: "#85828b", amount: this.order.price + this.order.discount },
            { name: total, color: "#268754", amount: this.final_price },
          ],
          links: [{ source, target: total, value: this.order.price }],
        };
        if (incentives) {
          out.nodes.push({ name: _INCENTIVES, color: "#7953b5", amount: incentives });
          out.links.push({ source, target: _INCENTIVES, value: incentives });
          discounts.forEach(([name, amount, color]) => {
            out.nodes.push({ name, color, amount: Math.abs(amount) });
            out.links.push({ source: _INCENTIVES, target: name, value: Math.abs(amount) });
          });
        }
        [
          [_TAX, this.order.tax_included ? 0 : this.tax],
          [_SHIPPING_TAX, this.tax_shipping],
        ].forEach(([name, amount]) => {
          if (!amount) return;
          out.nodes.push({ name, color: "#ba8b3f", amount });
          out.links.push({ source: name, target: total, value: amount });
        });
        return out;
      }

      if (!this.total_payed) {
        // No payment yet!
        const out = {
          nodes: [
            {
              name: _ORDER,
              color: "#999",
            },
            {
              name: _ITEMS,
              color: "#999",
            },
          ],
          links: [
            {
              source: _ITEMS,
              target: _ORDER,
              value: this.modern ? items_total_price : items_total_price + 0.001,
            },
          ],
        };
        if (this.tax) {
          out.nodes.push({ name: _TAX, color: "#999" });
          out.links.push({
            source: _TAX,
            target: _ORDER,
            value: Math.abs(this.tax),
          });
        }

        if (this.tax_shipping) {
          out.nodes.push({ name: _SHIPPING_TAX, color: "#999" });
          out.links.push({
            source: _SHIPPING_TAX,
            target: _ORDER,
            value: Math.abs(this.tax_shipping),
          });
        }

        if (this.order.delivery_price > 0) {
          out.nodes.push({ name: _DELIVERY, color: "#999" });
          out.links.push({
            source: _DELIVERY,
            target: _ORDER,
            value: Math.abs(this.order.delivery_price),
          });
        }

        if (total_incentives) {
          out.nodes.push({ name: _INCENTIVES, color: "#401594" });
          out.links.push({
            source: _INCENTIVES,
            target: _ORDER,
            value: total_incentives,
          });

          if (this.items_discount) {
            out.nodes.push({ name: _ITEMS_DISCOUNT, color: "#13a4be" });
            out.links.push({
              source: _ITEMS_DISCOUNT,
              target: _INCENTIVES,
              value: Math.abs(this.items_discount),
            });
          }

          if (this.discount_code_amount) {
            out.nodes.push({ name: _DISCOUNT_CODE, color: "#9b0909" });
            out.links.push({
              source: _DISCOUNT_CODE,
              target: _INCENTIVES,
              value: Math.abs(this.discount_code_amount),
            });
          }

          if (this.coupon_amount) {
            out.nodes.push({ name: _COUPON, color: "#C2185B" });
            out.links.push({
              source: _COUPON,
              target: _INCENTIVES,
              value: Math.abs(this.coupon_amount),
            });
          }

          if (this.club_amount) {
            out.nodes.push({ name: _CLUB, color: "#341cd2" });
            out.links.push({
              source: _CLUB,
              target: _INCENTIVES,
              value: Math.abs(this.club_amount),
            });
          }
          if (this.lottery_amount) {
            out.nodes.push({ name: _LOTTERY, color: "#651683" });

            out.links.push({
              source: _LOTTERY,
              target: _INCENTIVES,
              value: Math.abs(this.lottery_amount),
            });
          }

          if (this.total_cross_sells_discount) {
            out.nodes.push({ name: _CROSS_SELL, color: "#cc4f0d" });
            out.links.push({
              source: _CROSS_SELL,
              target: _INCENTIVES,
              value: Math.abs(this.total_cross_sells_discount),
            });
          }
        }

        return out;
      }
      // Has payment:
      const advance = this.order.cod_deposit;
      const codParts = [];
      if (advance?.paid && advance.amount > 0 && !this.bills?.length && !this.gift_cards?.length) {
        codParts.push({
          name: this.$t("global.payment_form.cod_advance.advance"),
          amount: advance.amount,
          color: "#6b62bb",
        });
        if (this.payment?.amount > 0) {
          codParts.push({
            name: this.$t("global.commons.cod"),
            amount: this.payment.amount,
            color: "#6b62bb",
          });
        }
      }
      // The advance alone has no recorded allocation for the rest of the order.
      const paidAdvanceOnly = codParts.length === 1 || (this.order.service_deposit?.paid && !this.order.service_deposit.settled);
      const marketplace = paidAdvanceOnly ? null : this.marketplace_payment_vendors;
      // Vendor wallet credits already include shipping assigned to vendors.
      const delivery = marketplace?.includesVendorShipping ? 0 : Math.max(0, Number(this.order.delivery_price ?? 0));
      const tax = marketplace ? Math.max(0, this.tax || 0) : Math.abs(this.tax);
      const shippingTax = marketplace ? Math.max(0, this.tax_shipping) : Math.abs(this.tax_shipping);

      const out = {
        codPaymentCount: codParts.length,
        marketplace: !!marketplace,
        nodes: [
          {
            name: _ORDER,
            color: "#689F38",
          },
          ...codParts,
          { name: _PAYMENT, color: "#689F38" },

          ...(paidAdvanceOnly || marketplace ? [] : [{ name: _YOU, color: "#689F38" }]),
        ],
        links: [
          ...(codParts.length ? codParts.flatMap(({ name, amount }) => [
            { source: _ORDER, target: name, value: amount },
            { source: name, target: _PAYMENT, value: amount },
          ]) : [{ source: _ORDER, target: _PAYMENT, value: this.total_payed }]),
          ...(paidAdvanceOnly || marketplace ? [] : [{ source: _PAYMENT, target: _YOU, value: payment_to_you }]),
        ],
      };

      if (marketplace) {
        const { vendors } = marketplace;
        const refunded = this.paymentProgress?.refunded ?? 0;
        const complete = vendors.every(vendor => vendor.amount != null) && !this.paymentProgress?.refundIncomplete;
        const vendorTotal = vendors.reduce((sum, vendor) => sum + (vendor.amount ?? 0), 0);
        const remainder = Number((this.total_payed - tax - shippingTax - delivery - refunded - vendorTotal).toFixed(8));
        out.nodes.push({ name: _YOU, amount: complete ? remainder : null, allocation: true }, ...vendors);
        if (complete && remainder < 0) {
          out.links.push({ source: _YOU, target: _PAYMENT, value: -remainder });
        } else if (remainder > 0) {
          const recipient = complete ? _YOU : this.$t('process_center.modern.payment_unallocated');
          if (!complete) out.nodes.push({ name: recipient, amount: remainder, color: "#85828b" });
          out.links.push({ source: _PAYMENT, target: recipient, value: remainder });
        }
        for (const vendor of vendors) {
          if (vendor.amount > 0) out.links.push({ source: _PAYMENT, target: vendor.key, value: vendor.amount, tooltip: '' });
        }
        if (refunded > 0) {
          const refund = this.$t('process_center.modern.progress_refunded');
          out.nodes.push({ name: refund, amount: refunded, color: "#9d3e48" });
          out.links.push({ source: _PAYMENT, target: refund, value: refunded });
        }
      }

      if (!paidAdvanceOnly) {
        if (tax) {
          out.nodes.push({ name: _TAX, color: "#000000" });
          out.links.push({
            source: _PAYMENT,
            target: _TAX,
            value: tax,
          });
        }
        if (shippingTax) {
          out.nodes.push({ name: _SHIPPING_TAX, color: "#000000" });
          out.links.push({
            source: _PAYMENT,
            target: _SHIPPING_TAX,
            value: shippingTax,
          });
        }

        if (delivery > 0) {
          out.nodes.push({ name: _DELIVERY, color: "#000000" });
          out.links.push({
            source: _PAYMENT,
            target: _DELIVERY,
            value: delivery,
          });
        }
      }

      if (total_incentives) {
        out.nodes.push({ name: _INCENTIVES, color: "#401594" });
        out.links.push({
          source: _ORDER,
          target: _INCENTIVES,
          value: total_incentives,
        });

        if (this.items_discount) {
          out.nodes.push({ name: _ITEMS_DISCOUNT, color: "#13a4be" });
          out.links.push({
            source: _INCENTIVES,
            target: _ITEMS_DISCOUNT,
            value: Math.abs(this.items_discount),
          });
        }

        if (this.discount_code_amount) {
          out.nodes.push({ name: _DISCOUNT_CODE, color: "#9b0909" });
          out.links.push({
            source: _INCENTIVES,
            target: _DISCOUNT_CODE,
            value: Math.abs(this.discount_code_amount),
          });
        }

        if (this.coupon_amount) {
          out.nodes.push({ name: _COUPON, color: "#C2185B" });
          out.links.push({
            source: _INCENTIVES,
            target: _COUPON,
            value: Math.abs(this.coupon_amount),
          });
        }

        if (this.club_amount) {
          out.nodes.push({ name: _CLUB, color: "#341cd2" });
          out.links.push({
            source: _INCENTIVES,
            target: _CLUB,
            value: Math.abs(this.club_amount),
          });
        }
        if (this.lottery_amount) {
          out.nodes.push({ name: _LOTTERY, color: "#651683" });

          out.links.push({
            source: _INCENTIVES,
            target: _LOTTERY,
            value: Math.abs(this.lottery_amount),
          });
        }

        if (this.total_cross_sells_discount) {
          out.nodes.push({ name: _CROSS_SELL, color: "#cc4f0d" });
          out.links.push({
            source: _INCENTIVES,
            target: _CROSS_SELL,
            value: Math.abs(this.total_cross_sells_discount),
          });
        }
      }

      return out;
    },

    delivery_info() {
      return this.order.delivery_info;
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

    affiliate() {
      if (!this.affiliate_order) return null;
      return this.affiliate_order.affiliate;
    },
    affiliate_order() {
      return this.order.affiliate_order;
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
      return (
        (this.order.discount ? this.order.discount : 0) -
        (this.total_offers +
          this.discount_code_amount +
          this.coupon_amount +
          this.club_amount +
          this.lottery_amount +
          this.total_cross_sells_discount)
      );
    },

    total_price() {
      return this.order.price;
    },

    tax() {
      return this.order.tax;
    },
    tax_shipping() {
      return this.order.tax_shipping ? this.order.tax_shipping : 0;
    },

    final_price() {
      return (
        this.total_price +
        (this.order.tax_included ? 0 : this.tax) +
        this.tax_shipping
      );
    },

    currency() {
      return Currency[this.order.currency];
    },

    bills() {
      return this.order.bills?.sortByKey("id", true);
    },

    items() {
      return this.order.items;
    },

    // ――――――――――― 🎗️ Subscription ―――――――――――
    meta() {
      return this.order.meta;
    },
    isSubscribed() {
      return (
        this.isSubscription && this.order.status === Basket.Status.Payed.code
      );
    },
    isUnsubscribed() {
      return (
        this.isSubscription && this.order.status === Basket.Status.Canceled.code
      );
    },
    subscription_period() {
      return BillingPeriod[
        this.meta?.subscription_period
          ? this.meta.subscription_period
          : this.items[0]?.subscription_price?.period
      ];
    },
    next_payment_date() {
      const payment_date =
        this.isSubscribed &&
        this.order.payment?.payment_at?.convertToLocalDate();
      if (!this.subscription_period || !payment_date) return null;

      return payment_date.addHours(this.subscription_period.hours);
    },
    next_payment_remain_percent() {
      if (!this.next_payment_date) return 0;
      if (this.next_payment_date.isBeforeToday()) return 100;
      const diff = this.next_payment_date.diffHours(new Date());
      const total_hours = this.subscription_period.hours;
      const out = (100 * (total_hours - diff)) / total_hours;
      return out > 100 ? 100 : out;
    },

    bills_count() {
      return this.order.bills_count;
    },

    //------------------- Tax -------------------
    showRecordedItemTax() {
      return this.tax !== null && this.tax !== undefined && this.tax !== "" && Number.isFinite(Number(this.tax)) &&
        (Number(this.tax) !== 0 || this.has_tax_detail);
    },

    showRecordedShippingTax() {
      const amount = Number(this.tax_shipping);
      return Number.isFinite(amount) && amount !== 0;
    },

    has_tax_detail() {
      return this.items?.some(({ tax }) => tax &&
        (tax.amount != null || tax.shipping != null || tax.error)) ?? false;
    },

    total_cross_sells_discount() {
      return this.order.items.reduce((accumulator, item) => {
        return accumulator + (item.cross_dis ? item.cross_dis : 0);
      }, 0);
    },

    //------------------- Linked account -------------------
    linked_account() {
      return (
        this.order.currency &&
        this.shop.accounts?.find((x) => x.currency === this.order.currency)
      );
    },

    is_require_capture() {
      return this.payment?.status === TransactionStatus.RequireCapture.code;
    },
  },
  watch: {
    "order.id"() {
      this.tax_details_open = false;
      this.tax_details_help_open = false;
      this.affiliate_link_help_open = false;
    },
  },
  methods: {
    /** Opens the new bill form with the amount that is left. */
    createBill() {
      this.$refs.table?.showAddPayment(this.$refs.table.bills_remains);
    },
    getMerchantResourceRoute(name, parameter, resource, region) {
      if (!this.modern || !this.isMerchantOrderContext || !resource?.id || resource.deleted_at) return null;
      // 🔏 The read permission must belong to the same shop as the order.
      if (String(this.getShop?.()?.id) !== String(this.shop.id) || !this.readShopAccess?.(region)) return null;
      return { name, params: { shop_id: this.shop.id, [parameter]: resource.id } };
    },

    getGatewayDashboardRoute(code) {
      if (!this.modern || !code || !this.isMerchantOrderContext) return null;

      // 🔏 The Backoffice permission must apply to the shop that owns this order.
      if (
        String(this.getShop?.()?.id) !== String(this.shop.id) ||
        !this.readShopAccess?.("ACCOUNTING")
      ) return null;

      // A recorded payment may outlive its shop gateway configuration.
      if (!this.shop.shop_gateways?.some(({ gateway }) => gateway?.code === code)) return null;

      return {
        name: "BPageGatewayDashboard",
        params: { shop_id: this.shop.id, gateway_code: code },
      };
    },
    configurePaymentSankey(config) {
      const sankey = config.sankey();
      sankey.sankey().nodePadding(this.modern ? 32 : 7);
      sankey.nodeDraggableY(true);
      if (!this.modern) return;
      sankey.sankey().nodeWidth(7).nodeSort(null);
      sankey.nodeKey((node) => node.key ?? node.name);
      // Signed tax adjustments still need a positive band width in the layout.
      sankey.linkValue((link) => Math.abs(link.value));
      sankey.linkAnnotation((link) => link.annotation);
      sankey.nodeIcon((node) => node.icon);
      sankey.nodeLabelSide((node, width) =>
        width < 320 && node.name === this.$t('global.commons.incentives') ? 'left' : null,
      );
      sankey.nodeValueLabel((node) =>
        node.amount == null ? null : this.formatSankeyAmount(node.amount, node.currency),
      );
    },

    formatSankeyAmount(amount, currency = this.order.currency) {
      const value = this.FormatNumberCurrency(amount, currency);
      const sign = this.GetUserSelectedCurrencyName(currency, true);
      const atEnd = this.shop?.theme?.reverse_currency ||
        CurrencyHelper.GetUserSelectedCurrencySignAtEnd(this.GetUserSelectedCurrency(), currency);
      const formatted = atEnd ? `${value} ${sign}` : `${sign}${value}`;
      return currency === this.order.currency ? formatted : `${formatted} ${currency}`;
    },

    //――――――――――――――――――――――― Check payment status ―――――――――――――――――――――――

    checkPaymentStatus(gateway_code, unique_id, gateway_name) {
      // Payment reconciliation and collection use shop APIs, outside role actions.
      if (this.isRolePanel) return;
      this.busy_check = true;

      axios
        .get(
          window.API.GET_CHECK_PAYMENT_GATEWAY(
            this.shop.id,
            gateway_code,
            unique_id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            if (data.success) {
              // If changed status request refresh order:
              if (
                (!this.payment && data.success) ||
                (this.payment &&
                  this.payment.status !== data.transaction_status)
              )
                this.$emit("fetch-order");

              NotificationService.showSuccessAlert(
                null,
                this.$t(
                  "process_center.payment_widget.notifications.pay_confirm_message",
                  {
                    payment_at: `<b>${this.getLocalTimeString(data.payment_at)}</b>`,
                    gateway_name: `<b>${gateway_name}</b>`,
                  },
                ) +
                  `<br>Last status: <b>${data.status}</b>` +
                  (data.message ? `<hr>${data.message}` : ""), // Add extra message!
              );
            } else {
              NotificationService.showWarningAlert(
                this.$t(
                  "process_center.payment_widget.notifications.pay_fail_title",
                ),
                this.$t(
                  "process_center.payment_widget.notifications.pay_fail_message",
                ) +
                  `<br>Last status: ${data.status}` +
                  (data.message ? `<hr>${data.message}` : ""), // Add extra message!
              );
            }
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_check = false;
        });
    },
    //――――――――――――――――――――――― COD > Confirm payment ―――――――――――――――――――――――

    confirmCODPaymentCompleted(gateway_code) {
      if (this.isRolePanel || (this.modern && this.isHyper)) return;
      this.busy_pay = true;

      axios
        .post(
          this.isPOS
            ? window.API.POST_CONFIRM_COD_PAYMENT_MANUALLY_FOR_POS_BASKET(
                this.$route.params.shop_id,
                this.$route.params.basket_id,
                gateway_code,
              )
            : window.API.POST_CONFIRM_COD_PAYMENT_MANUALLY_FOR_ONLINE_BASKET(
                this.$route.params.shop_id,
                this.$route.params.basket_id,
                gateway_code,
              ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("process_center.notifications.pay_cod_success"),
            );
            this.$emit("fetch-order");
            this.order.status = data.status;
            this.dialog_customer_pay_money_cod = false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_pay = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-payment__split-billing + .b-order-payment__split-billing { margin-block-start: 10px; }
.b-order-payment__split-billing h4 { margin-block: 0 3px; font-size: inherit; font-weight: 600; }
.b-order-payment__split-map { height: 62px; margin-block-end: 4px; }
.b-order-payment__split-countries { display: grid; gap: 5px; padding: 0; margin: 0; list-style: none; }
.b-order-payment__split-countries > li { display: flex; align-items: flex-start; gap: 6px; }
.b-order-payment__split-countries > li > :first-child { flex: none; }
.b-order-payment__country-sources { color: var(--sd-modern-muted); font-size: 11px; line-height: 16px; }

.b-order-payment__split-risks { display: grid; gap: 10px; padding: 0; margin: 0; list-style: none; }
.b-order-payment__split-risks > li { display: flex; align-items: flex-start; gap: 8px; min-block-size: 28px; }
.b-order-payment__split-risks > li > :deep(.v-avatar) { flex: none; }
.b-order-payment__risk-empty { flex: 0 0 28px; opacity: .65; text-align: center; }

.b-order-payment--modern {
  margin: 0 0 18px;
  padding: 20px 20px 0;
  border-radius: 16px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  overflow: visible;

  .b-order-payment__header {
    margin-block-end: 17px;
    align-items: center !important;

    :deep(h2) { align-items: flex-start !important; min-width: 0; font-family: inherit; font-size: 18px !important; font-weight: 500 !important; line-height: 24px !important; }
    :deep(.--icon) { margin-block-start: 2px; color: var(--sd-modern-muted); }
  }

  .b-order-payment__title-stack { display: flex; flex-direction: column; gap: 4px; }
  .b-order-payment__title-line { display: flex; align-items: baseline; min-inline-size: 0; }
  .b-order-payment__title-stack .sd-modern-title-text { font-size: 18px; font-weight: 500; line-height: 24px; letter-spacing: 0; }
  .b-order-payment__title-stack .sd-modern-subtitle { margin: 0; font-size: 12px; font-weight: 400; line-height: 18px; }
  .b-order-payment__header-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; background: transparent; }
  .b-order-payment__currency { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 400; color: var(--sd-modern-muted); }
  .b-order-payment__check { flex: 0 0 auto; min-width: 104px; height: 32px; min-height: 32px; padding: 4px 8px 4px 10px; border-radius: 999px; background: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); box-shadow: none; white-space: nowrap; }
  .b-order-payment__check :deep(.v-btn__content) { gap: 5px; font-size: 12px; line-height: 18px; white-space: nowrap; }
  .b-order-payment__check :deep(.v-icon) { font-size: 14px; margin: 0; }
  .b-order-payment__context { margin: 0 !important; container: payment-context / inline-size; }
  .b-order-payment__summary { display: flex; align-items: center; flex-wrap: wrap; gap: 18px; padding-block: 2px 19px; }
  .b-order-payment__summary .sd-modern-eyebrow { font-size: 10px; font-weight: 400; line-height: 15px; letter-spacing: .65px; }
  .b-order-payment__amount { display: block; margin-block-start: 3px; font-size: 24px; line-height: 31px; font-weight: 500; letter-spacing: -.5px; }
  .b-order-payment__amount :deep(.small) { font-size: 14px !important; font-weight: 500; }
  &.b-order-payment--pos .b-order-payment__amount,
  &.b-order-payment--hyper .b-order-payment__amount,
  &.b-order-payment--avocado .b-order-payment__amount { font-size: 26px; line-height: 32px; }
  .b-order-payment__quote-status { display: flex; align-items: center; gap: 8px; padding-block-end: 18px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  .b-order-payment__quote-status > p { margin: 0; }
  .b-order-payment__statuses { display: flex; flex-direction: column; gap: 4px; }
  .b-order-payment__statuses .sd-modern-status { font-size: 12px; line-height: 18px; }
  .b-order-payment__progress { flex: 0 1 360px; max-inline-size: 100%; min-inline-size: 0; margin-inline-start: auto; }
  .b-order-payment__progress-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .b-order-payment__progress-received { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 5px; color: var(--sd-modern-muted); }
  .b-order-payment__progress-received :deep(.u--price) { color: rgb(var(--v-theme-on-surface)); font-weight: 600; }
  .b-order-payment__progress-context { margin: 0 0 4px; color: var(--sd-modern-muted); font-size: 11px; }
  .b-order-payment__progress-context :deep(.u--price) { margin-inline-start: 4px; font-weight: 600; }
  .b-order-payment__progress-track { display: flex; gap: 3px; }
  .b-order-payment__progress-segment {
    display: flex;
    align-items: center;
    flex-basis: 0;
    min-inline-size: 0;
    min-block-size: 14px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
  }
  .b-order-payment__progress-segment::before {
    content: "";
    inline-size: 100%;
    block-size: 6px;
    border-radius: 4px;
    background-color: rgba(var(--v-theme-primary), .2);
  }
  .b-order-payment__progress-segment:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 1px;
  }
  .b-order-payment__progress-track > :is(.b-order-payment__progress-segment--difference, .b-order-payment__progress-segment--neutral)::before {
    background-color: rgba(var(--v-theme-on-surface), .18);
  }
  .b-order-payment__progress-track > :is(.b-order-payment__progress-segment--recorded, .b-order-payment__progress-segment--credit)::before { background-color: rgb(var(--v-theme-success)); }
  .b-order-payment__progress-track > .b-order-payment__progress-segment--credit::before {
    background-image: repeating-linear-gradient(135deg, transparent 0 3px, rgba(var(--v-theme-on-success), .55) 3px 4px);
  }
  .b-order-payment__progress-difference { margin-block-start: 4px; }
  .b-order-payment__progress-track > :is(.b-order-payment__progress-segment--authorized, .b-order-payment__progress-segment--processing)::before { background-color: rgba(var(--v-theme-warning), .55); }
  .b-order-payment__progress-track > .b-order-payment__progress-segment--refund::before {
    background-color: rgb(var(--v-theme-error));
    background-image: linear-gradient(90deg, transparent, rgba(var(--v-theme-on-error), .5), transparent);
    background-size: 28px 100%;
    background-repeat: no-repeat;
    background-position: -28px 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .b-order-payment__progress-segment--refund::before { animation: b-order-payment-refund-return .55s ease-out both; }
    .b-order-payment__progress-segment--refund:dir(rtl)::before { animation-direction: reverse; }
  }
  @keyframes b-order-payment-refund-return {
    from { background-position: calc(100% + 28px) 0; }
    to { background-position: -28px 0; }
  }
  .b-order-payment__progress-refunds { display: flex; flex-wrap: wrap; gap: 2px 12px; margin: 4px 0 0; font-size: 11px; }
  .b-order-payment__progress-refunded { color: rgb(var(--v-theme-error)); }
  .b-order-payment__progress-refunded :deep(.u--price) { font-weight: 600; }
  .b-order-payment__progress-details > summary { width: fit-content; margin-block-start: 4px; color: rgb(var(--v-theme-primary)); cursor: pointer; }
  @media (pointer: coarse) {
    .b-order-payment__progress-details > summary { min-height: 44px; padding-block: 12px; }
    .b-order-payment__progress-segment { min-block-size: 44px; }
  }
  .b-order-payment__progress-stages { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 0; margin: 7px 0 0; list-style: none; }
  .b-order-payment__progress-stages > li { display: flex; align-items: flex-start; gap: 5px; line-height: 16px; overflow-wrap: anywhere; }
  .b-order-payment__progress-stages strong { display: block; font-weight: 600; }
  .b-order-payment__progress-status { color: var(--sd-modern-muted); font-size: 11px; }
  @container payment-context (width < 620px) {
    .b-order-payment__summary:has(> .b-order-payment__progress) { gap: 8px 14px; }
    .b-order-payment__progress { flex-basis: 100%; margin-inline-start: 0; }
  }
  .b-order-payment__identities { margin: 0; padding-block: 5px; border-block: 1px solid var(--sd-modern-border); }
  .b-order-payment__identities > div { padding: 0; min-width: 0; }
  .b-order-payment__identity { display: grid !important; grid-template-columns: 34px minmax(0, 1fr) auto; column-gap: 10px; align-items: center; padding-inline-end: 16px; }
  .b-order-payment__identity > small { grid-column: 2; grid-row: 1; display: flex; align-items: center; margin: 0 !important; opacity: 1; }
  @media (min-width: 800px) and (pointer: fine) {
    .b-order-payment__identity > small .sd-modern-info-button { margin-block: -7px; }
  }
  .b-order-payment__identity > .flex-grow-0 { grid-column: 1; grid-row: 1 / 3; margin: 0 !important; }
  .b-order-payment__identity > .ps-2 { grid-column: 2; grid-row: 2; min-width: 0; padding: 0 !important; overflow-wrap: anywhere; }
  .b-order-payment__identity > .b-order-payment__profile { grid-column: 3; grid-row: 1 / 3; }
  .b-order-payment__avatar { margin: 0 !important; background: rgba(var(--v-theme-on-surface), .04); }
  .b-order-payment__avatar :deep(.v-img__error) { display: flex; align-items: center; justify-content: center; }
  .b-order-payment__identities :deep(.v-avatar) { width: 34px !important; height: 34px !important; min-width: 34px; }
  .b-order-payment__identities :deep(.highlight-yellow) { background: transparent; color: inherit; }
  .b-order-payment__identities :deep(.font-weight-bold) { font-size: 12px; line-height: 18px; font-weight: 500 !important; }
  .b-order-payment__identities :deep(.text-subtitle-2) { font-family: inherit !important; font-size: 11px !important; line-height: 17px; font-weight: 400; }
  .b-order-payment__identities :deep(small) { font-size: 10px; line-height: 15px; font-weight: 400; letter-spacing: .65px; text-transform: uppercase; color: var(--sd-modern-muted); }
  .b-order-payment__review { margin-block: 6px 9px; padding: 8px 12px; font-size: 11px; line-height: 17px; }
  .b-order-payment__cod { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding-block: 2px 6px; }
  .b-order-payment__cod > h3 { margin: 0; font-family: inherit; font-size: 13px; font-weight: 500; line-height: 20px; }
  .b-order-payment__cod > .sd-modern-subtitle { margin: 0; font-size: 12px; font-weight: 400; line-height: 18px; }
  .b-order-payment__cod-action { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 16px; margin-block-start: 10px; }
  .b-order-payment__cod-trigger { display: inline-flex; max-width: 100%; }
  .b-order-payment__cod-action > .sd-modern-status { gap: 6px; font-size: 12px; line-height: 18px; }
  .b-order-payment__cod-guide > summary { display: list-item; width: fit-content; padding-block: 3px; color: rgb(var(--v-theme-primary)); font-size: 12px; line-height: 20px; cursor: pointer; }
  @media (pointer: coarse) {
    .b-order-payment__cod-guide > summary { min-block-size: 44px; padding-block: 12px; }
  }
  .b-order-payment__cod-guide > summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; border-radius: 4px; }
  // Keep the link hue in the inverted dashboard window, with the lighter ink of modern text buttons.
  .smart-invert .s--card-window-content & .b-order-payment__cod-guide > summary { filter: invert(1); color: color-mix(in srgb, rgb(var(--v-theme-primary)) 70%, rgb(var(--v-theme-surface))); }
  .b-order-payment__cod-flow figcaption { margin: 0; font-size: 12px; line-height: 18px; }
  // Keep the full label and caption readable as the delivery steps wrap.
  .b-order-payment__cod-flow :deep(.api-doc-content__tile-head) { border-radius: inherit; }
  .b-order-payment__cod-flow :deep(.api-doc-content__tile-head strong),
  .b-order-payment__cod-flow :deep(.api-doc-content__tile-caption) { white-space: normal; overflow-wrap: anywhere; }
  // Same icon treatment as the flowchart's default tile icon (its size comes from the v-icon prop).
  .b-order-payment__cod-icon { flex: none; border-radius: 8px; color: rgb(var(--doc-flow-accent-rgb)); background: rgba(var(--doc-flow-accent-rgb), .08); }
  // Identify the current stage without changing the action control state.
  .b-order-payment__cod-outline { position: absolute; inset: -1px; border: 1px solid rgb(var(--v-theme-primary)); border-radius: inherit; pointer-events: none; }
  .b-order-payment__facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(20%, 1fr)); padding-block: 17px; row-gap: 18px; }
  .b-order-payment__facts > div { min-width: 0; max-width: none; padding: 0 12px !important; font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
  .b-order-payment__facts > div:first-child { padding-inline-start: 0 !important; }
  .b-order-payment__facts > div + div { border-inline-start: 1px solid var(--sd-modern-border); }
  .b-order-payment__facts > div > small { display: block; margin-block-end: 7px; font-size: 10px; line-height: 15px; font-weight: 400 !important; letter-spacing: .65px; text-transform: uppercase; color: var(--sd-modern-muted); }
  .b-order-payment__facts > div > small .sd-modern-info-button { margin-block: -8px; }
  .b-order-payment__facts > div > p { margin-block: 0 7px !important; font-size: 11px; line-height: 17px; text-wrap: balance; }
  .b-order-payment__facts > div > img { margin-inline: 0 !important; }
  .b-order-payment__gateway-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .b-order-payment__gateway-provider { display: inline-flex; align-items: center; gap: 6px; min-inline-size: 0; max-inline-size: 100%; }
  .b-order-payment__gateway-provider > img { flex: none; object-fit: contain; }
  .b-order-payment__gateway-name { display: inline-flex; align-items: center; gap: 4px; min-inline-size: 0; font-weight: 500; }
  .b-order-payment__gateway-name > bdi { min-inline-size: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .b-order-payment__gateway-name > .v-icon { flex: none; }
  .b-order-payment__split-gateways { display: grid; gap: 10px; padding: 0; margin: 0; list-style: none; }
  .b-order-payment__split-gateways > li { display: flex; align-items: flex-start; gap: 8px; }
  .b-order-payment__split-gateways img { flex: none; object-fit: contain; }
  .b-order-payment__split-provider { color: inherit; font-weight: 500; text-decoration: none; }
  a.b-order-payment__split-provider > span { border-block-end: 1px solid currentColor; }
  a.b-order-payment__split-provider:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  a.b-order-payment__gateway-provider { color: inherit; text-decoration: none; border-radius: 4px; }
  a.b-order-payment__gateway-provider > .b-order-payment__gateway-name { border-block-end: 1px solid currentColor; }
  a.b-order-payment__gateway-provider:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  @media (pointer: coarse) {
    a.b-order-payment__gateway-provider { min-block-size: 44px; }
  }
  .b-order-payment__facts :deep(.v-chip) { height: auto; background: transparent !important; padding: 0; font-size: 11px; line-height: 17px; }
  .b-order-payment__facts :deep(.v-chip__underlay) { display: none; }
  .b-order-payment__facts :deep(.text-center) { text-align: start !important; }
  .b-order-payment__facts :deep(.b-order-payment__facts > div > br) { display: none; }
  .b-order-payment__gateway-status { gap: 6px; font-size: 11px; line-height: 17px; }
  .b-order-payment__gateway-status .sd-modern-status__dot { flex-shrink: 0; margin: 0; }
  .b-order-payment__risk-label { font-size: 10px; font-weight: 400; line-height: 15px; letter-spacing: .65px; }
  .b-order-payment__risk { display: flex; align-items: center; gap: 8px; margin-block-start: 14px; }
  .b-order-payment__risk > :deep(.v-avatar) { flex: none; }
  .b-order-payment__risk > div { min-width: 0; }
  .b-order-payment__risk-label { display: inline-flex; align-items: center; gap: 4px; margin: 0; }
  .b-order-payment__risk-label .sd-modern-info-button { margin-block: -8px; }
  .b-order-payment__risk p { margin: 2px 0 0; font-size: 11px; font-weight: 400; line-height: 17px; color: var(--sd-modern-muted); }
  // Preserve the native map colors only; its label and flag retain their own Smart invert paths.
  .smart-invert .s--card-window-content & .b-order-payment__country-fact :deep(.vue-world-map) { filter: invert(1); }
  .b-order-payment__recorded-payment { display: flex; align-items: baseline; flex-wrap: wrap; gap: 7px; font-size: 13px; line-height: 20px; }
  .b-order-payment__recorded-payment > bdi { font-size: 11px; color: var(--sd-modern-muted); }
  .b-order-payment__currency-notice { margin-block: 0 16px; font-size: 12px; line-height: 18px; }
  .b-order-payment__ledger { margin-block-start: 2px; }
  .b-order-payment__footer { margin: 0; border-block-start: 1px solid var(--sd-modern-border); display: flex; flex-wrap: wrap; }
  .b-order-payment__footer > div:not(.b-order-payment__flow) { flex: 0 1 25%; padding: 17px 9px !important; font-size: 13px; font-weight: 400; }
  .b-order-payment__footer > div > .font-weight-bold { margin-block: 0 5px !important; font-size: 10px; line-height: 15px; font-weight: 400 !important; text-transform: uppercase; letter-spacing: .65px; color: var(--sd-modern-muted) !important; }
  .b-order-payment__footer > div:not(.b-order-payment__flow) :deep(.u--price) { font-size: 13px; font-weight: 700; }
  .b-order-payment__footer > div:not(.b-order-payment__flow) :deep(.u--price .small) { font-size: inherit !important; font-weight: inherit; }
  .b-order-payment__flow { flex: 0 0 100%; max-width: 100%; padding: 17px 0 16px; border-block-start: 1px solid var(--sd-modern-border); container-type: inline-size; }
  .b-order-payment__flow-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-block-end: 12px; }
  .b-order-payment__flow-heading h3 { margin: 0; font-family: inherit; font-size: 13px; font-weight: 500; line-height: 20px; }
  .b-order-payment__flow-heading > .b-order-payment__currency { margin-inline-start: auto; }
  .b-order-payment__sankey { padding: 15px 10px 29px; font-family: inherit; font-size: 11px; }
  .b-order-payment__recurring { padding-block: 20px; border-block-start: 1px solid var(--sd-modern-border); min-width: 0; }
  .b-order-payment__recurring-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-block-end: 12px; }
  .b-order-payment__recurring-heading h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 13px; line-height: 20px; font-weight: 500; }
  .b-order-payment__recurring-heading h3 > .v-icon { color: var(--sd-modern-muted); }
  .b-order-payment__tax-documents {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    min-width: 0;
    padding-block: 6px 10px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  .b-order-payment__tax-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; }
  .b-order-payment__tax-heading h3 { display: flex; align-items: center; gap: 7px; margin: 0; font: inherit; font-size: 14px; line-height: 20px; font-weight: 600; }
  .b-order-payment__invoice { padding-inline: 8px; }
  .b-order-payment__invoice > :deep(.v-btn__content > span) { display: inline-flex; align-items: center; gap: 5px; }
  .b-order-payment__tax-body, .b-order-payment__tax-amounts, .b-order-payment__tax-amounts > div { display: flex; align-items: baseline; flex-wrap: wrap; }
  .b-order-payment__tax-body { gap: 0 16px; }
  .b-order-payment__tax-amounts { gap: 2px 16px; margin: 0; }
  .b-order-payment__tax-amounts > div { gap: 0 6px; }
  .b-order-payment__tax-amounts dt { color: var(--sd-modern-muted); }
  .b-order-payment__tax-amounts dd { margin: 0; font-variant-numeric: tabular-nums; }
  .b-order-payment__tax-details { min-width: 0; max-width: 100%; }
  .b-order-payment__tax-details summary { display: flex; align-items: baseline; gap: 4px; width: fit-content; padding-block: 3px; cursor: pointer; color: rgb(var(--v-theme-primary)); list-style: none; }
  .b-order-payment__tax-details summary::-webkit-details-marker { display: none; }
  .b-order-payment__tax-details:not([open]) .b-order-payment__tax-caret { rotate: -90deg; }
  .v-locale--is-rtl & .b-order-payment__tax-details:not([open]) .b-order-payment__tax-caret,
  .b-order-payment__tax-details:not([open]) .b-order-payment__tax-caret:dir(rtl) { rotate: 90deg; }
  @media (prefers-reduced-motion: no-preference) {
    .b-order-payment__tax-caret { transition: rotate 150ms ease; }
  }
  @media (pointer: coarse) {
    .b-order-payment__invoice, .b-order-payment__tax-details summary { min-block-size: 44px; }
    .b-order-payment__tax-details summary { padding-block: 12px; }
  }
  .b-order-payment__tax-details summary:focus-visible,
  .b-order-payment__tax-scroll:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  .b-order-payment__tax-scroll { flex-basis: 100%; min-width: 0; overflow-x: auto; }
  .b-order-payment__tax-table { width: 100%; min-width: 540px; table-layout: fixed; border-collapse: collapse; }
  .b-order-payment__sankey-scroll { overflow-x: auto; direction: ltr; }
  .b-order-payment__sankey-scroll > .b-order-payment__sankey { min-width: 360px; }
  .b-order-payment__sankey-scroll--marketplace { max-height: 444px; overflow: auto; }
  .b-order-payment__sankey-scroll--marketplace > .b-order-payment__sankey { min-width: 300px; }
  .b-order-payment__sankey-scroll--split > .b-order-payment__sankey { min-width: 520px; }
  .b-order-payment__sankey-scroll:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  .b-order-payment__sankey :deep(svg.d2b-chart) { overflow: visible; }
  .b-order-payment__sankey :deep(text) { fill: rgb(var(--v-theme-on-surface)); font-family: inherit; font-size: 11px; font-weight: 400; }
  .b-order-payment__sankey--cod-advance :deep(text) { direction: ltr; }
  .b-order-payment__sankey :deep(.d2b-sankey-node-value) { opacity: .7; direction: ltr; unicode-bidi: isolate; }
  .b-order-payment__sankey :deep(.d2b-sankey-node-icon) { color: rgb(var(--v-theme-on-surface)); pointer-events: none; }
  .b-order-payment__sankey :deep(.d2b-sankey-node-icon--avatar) { overflow: visible; }
  .b-order-payment__sankey :deep(.d2b-sankey-node-icon--avatar > image) {
    clip-path: circle(50%);
    pointer-events: auto;
    transform-box: fill-box;
    transform-origin: center;
  }
  .b-order-payment__sankey :deep(.d2b-sankey-node--annotation > text:first-of-type) { font-weight: 500; }
  .b-order-payment__sankey :deep(.d2b-sankey-nodes rect) { stroke: none; opacity: 1; }
  .b-order-payment__sankey :deep(.d2b-sankey-link path),
  .b-order-payment__sankey :deep(.d2b-sankey-link rect) { opacity: .24; transition: opacity .15s; }
  .b-order-payment__sankey :deep(.d2b-sankey-link:hover path),
  .b-order-payment__sankey :deep(.d2b-sankey-link:hover rect) { opacity: .55; }
  .b-order-payment__sankey :deep(.d2b-sankey-link--annotation path) { opacity: .8; }
  // Counter-invert chart ink without changing the theme-aware node labels.
  .smart-invert .s--card-window-content & .b-order-payment__sankey :deep(.d2b-sankey-nodes rect),
  .smart-invert .s--card-window-content & .b-order-payment__sankey :deep(.d2b-sankey-link path),
  .smart-invert .s--card-window-content & .b-order-payment__sankey :deep(.d2b-sankey-link rect) { filter: invert(1); }
  .b-order-payment__flow-values { display: none; font-size: 11px; line-height: 17px; }
  .b-order-payment__flow-values--marketplace { display: block; }
  .b-order-payment__flow-values summary { display: list-item; min-height: 44px; padding-block: 12px; color: rgb(var(--v-theme-primary)); cursor: pointer; }
  .b-order-payment__flow-values table { width: 100%; border-collapse: collapse; }
  .b-order-payment__flow-values th, .b-order-payment__flow-values td { padding: 7px 3px; border-block-end: 1px solid var(--sd-modern-border); text-align: start; font-weight: 400; }
  .b-order-payment__flow-values--marketplace th { overflow-wrap: anywhere; }
  .b-order-payment__flow-values th:last-child, .b-order-payment__flow-values td:last-child { text-align: end; }

  @container (max-width: 295px) {
    .b-order-payment__sankey :deep(.d2b-sankey-node-value) { display: none; }
    .b-order-payment__sankey :deep(.d2b-sankey-node--annotation > .d2b-sankey-node-value),
    .b-order-payment__sankey-scroll .b-order-payment__sankey :deep(.d2b-sankey-node-value) { display: inline; }
    .b-order-payment__flow-values { display: block; }
  }

  @container (max-width: 520px) {
    .b-order-payment__flow-values--cod-advance { display: block; }
  }

  @media (prefers-reduced-motion: reduce) {
    .b-order-payment__sankey :deep(.d2b-sankey-link path),
    .b-order-payment__sankey :deep(.d2b-sankey-link rect) { transition: none; }
    .b-order-payment__sankey :deep(.d2b-sankey-node-icon--avatar > image) { --duration: 0s; }
  }
  @media (max-width: 580px) { .b-order-payment__sankey { padding-inline: 8px; } }

  @container payment-context (600px < width <= 960px) {
    .b-order-payment__facts { grid-template-columns: repeat(auto-fit, minmax(calc(100% / 3), 1fr)); }
    .b-order-payment__facts > div:nth-child(3n + 1) { padding-inline-start: 0 !important; border-inline-start: 0; }
  }
  @container payment-context (width <= 600px) {
    .b-order-payment__facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .b-order-payment__facts > div { padding-inline: 0 12px !important; }
    .b-order-payment__facts > div + div { border-inline-start: 0; }
  }
  @media (max-width: 680px) {
    padding: 17px 13px 0;
    border-radius: 13px;
    .b-order-payment__header { flex-direction: column !important; align-items: stretch !important; }
    .b-order-payment__header :deep(> div:first-child) { flex-wrap: wrap; width: 100%; }
    .b-order-payment__header :deep(h2) { flex-basis: 100%; }
    .b-order-payment__header :deep(> div:first-child > .v-spacer) { display: none; }
    .b-order-payment__header-actions { flex-basis: 100%; width: 100%; justify-content: space-between; padding-block-start: 12px; }
    .b-order-payment__check { height: 44px; min-height: 44px; }
    .b-order-payment__identities { row-gap: 12px; }
    .b-order-payment__footer > div:not(.b-order-payment__flow) { flex-basis: 50%; }
  }
  @media (pointer: coarse) { .b-order-payment__check { height: 44px; min-height: 44px; } }

  @media (min-width: 801px) {
    &.b-order-payment--workspace {
      display: grid;
      grid-template-columns: minmax(0, 1.9fr) minmax(230px, 1fr);
      column-gap: 20px;

      .b-order-payment__header { grid-column: 1 / -1; min-width: 0; }
      .b-order-payment__context { grid-column: 2; grid-row: 2; min-width: 0; padding-inline-start: 18px; border-inline-start: 1px solid var(--sd-modern-border); }
      // Keep the original table, footer and chart mounted while changing their placement.
      .b-order-payment__ledger { display: contents; }
      .b-order-payment__ledger > :deep(.b-order-payment-table--modern) { grid-column: 1; grid-row: 2; min-width: 0; align-self: start; }
      .b-order-payment__cod { grid-column: 1 / -1; grid-row: 3; margin-block-start: 8px; }
      .b-order-payment__footer { grid-column: 1 / -1; grid-row: 4; margin-block-start: 16px; }
      .b-order-payment__recurring { grid-column: 1 / -1; grid-row: 5; }
      .b-order-payment__tax-documents { grid-column: 1 / -1; grid-row: 6; }
      .b-order-payment__identities { gap: 15px; }
      .b-order-payment__identities > div { flex-basis: 100%; max-width: 100%; }
      .b-order-payment__identity { padding-inline-end: 0; }
      .b-order-payment__facts { display: flex; flex-wrap: wrap; row-gap: 16px; }
      .b-order-payment__facts > div { flex: 1 1 40%; padding: 0 !important; padding-inline-end: 10px !important; border: 0 !important; }
      .b-order-payment__facts > .b-order-payment__billing-fact,
      .b-order-payment__facts > .b-order-payment__country-fact { flex-basis: 100%; }
      .b-order-payment__country-fact > :deep(.text-center) { display: flex; align-items: center; gap: 8px; overflow-wrap: anywhere; }
      .b-order-payment__country-fact :deep(.vue-world-map) { flex: 0 0 76px; width: 76px; height: 64px !important; margin: 0 !important; }
      .b-order-payment__review { flex-wrap: nowrap; }
      .b-order-payment__review > .v-icon { flex: none; }
      .b-order-payment__review p { flex: 1; min-width: 0; }
    }
  }
}

// The sheet is teleported outside the widget, so it declares the modern tokens its notice and buttons use.
.b-order-payment-cod-dialog {
  --sd-modern-border: rgba(var(--v-theme-on-surface), 0.09);
  --sd-modern-muted: rgba(var(--v-theme-on-surface), 0.66);
  --sd-modern-inset: rgba(var(--v-theme-on-surface), 0.025);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  :deep(.v-card-title) { font-family: inherit; font-size: 18px; font-weight: 500; line-height: 24px; }
  :deep(.v-card-text) { font-size: 13px; line-height: 20px; }
  :deep(.widget-buttons) { display: flex; justify-content: flex-end; align-items: center; flex-wrap: wrap; gap: 8px; padding: 0 12px 12px; }
  // The legacy .widget-buttons rule capitalizes every word of a button label.
  :deep(.widget-buttons .v-btn) { text-transform: none; }
}
</style>
