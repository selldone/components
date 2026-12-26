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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div
    :class="{
      'b-product-edit-price--modern sd-modern-form text-start': modern,
      'b-product-edit-price--workspace': workspaceMode,
      'b-product-edit-price--variant-form': variantFormMode,
    }"
  >
    <template v-if="workspaceMode">
      <section
        v-if="isMarketplace || isSubscription"
        class="sd-modern-widget b-product-edit-price__workspace-notice"
      >
        <b-product-edit-info-icon name="Info" />
        <div>
          <h2>
            {{
              $t(
                isSubscription
                  ? "add_product.pricing.modern.subscription_title"
                  : "add_product.pricing.vendor.title",
              )
            }}
          </h2>
          <p>
            {{
              $t(
                isSubscription
                  ? "add_product.pricing.modern.subscription_help"
                  : "add_product.pricing.vendor.subtitle",
              )
            }}
          </p>
          <v-btn
            v-if="isSubscription || !IS_VENDOR_PANEL"
            class="sd-modern-button sd-modern-button--inline"
            variant="text"
            color="primary"
            :to="{
              name: isSubscription
                ? 'BPageProductInventory'
                : 'BPageProductVendors',
              params: { product_id: product.id },
            }"
            >{{
              $t(
                isSubscription
                  ? "add_product.pricing.modern.manage_plans"
                  : "add_product.pricing.vendor.manage_vendors",
              )
            }}</v-btn
          >
          <p
            v-if="isMarketplace && product.vendor_id"
            v-html="
              $t(
                variant
                  ? 'add_product.pricing.vendor.vendor_variant_pricing_link'
                  : 'add_product.pricing.vendor.vendor_product_pricing_link',
              )
            "
          />
        </div>
      </section>
      <section class="sd-modern-widget b-product-edit-price__workspace-card">
        <header class="b-product-edit-price__workspace-heading">
          <b-product-edit-info-icon name="Coins" />
          <div>
            <h2>{{ $t("add_product.pricing.workspace.selling_title") }}</h2>
            <p>{{ $t(variantFormMode ? "b_product_inventory.editor.custom_pricing_help" : "add_product.pricing.workspace.selling_intro") }}</p>
          </div>
          <v-btn
            class="sd-modern-icon-button sd-modern-info-button"
            icon
            variant="text"
            :aria-label="$t('add_product.pricing.workspace.selling_about')"
            ><b-product-edit-info-icon name="Info" :size="16" /><v-tooltip
              activator="parent"
              location="top"
              :open-on-click="true"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("add_product.pricing.workspace.selling_help") }}</v-tooltip
            ></v-btn
          >
        </header>
        <div v-if="isService && !variantFormMode" class="b-product-edit-price__workspace-service">
          <h3>{{ $t("add_product.pricing.workspace.pricing_method") }}</h3>
          <v-radio-group
            :model-value="servicePriceMethod"
            :disabled="workspaceBusy"
            :inline="$vuetify.display.smAndUp"
            :aria-label="$t('add_product.pricing.workspace.pricing_method')"
            hide-details
            @update:model-value="selectServiceMethod"
          >
            <v-radio
              v-for="mode in available_pricing"
              :key="mode.code"
              :label="$t(mode.title)"
              :value="mode.code"
            />
            <v-radio
              v-if="canSetServiceDeposit"
              :label="$t('add_product.pricing.workspace.service.deposit_method')"
              value="DEPOSIT"
            />
          </v-radio-group>
          <p class="sd-modern-subtitle mt-1" aria-live="polite">
            {{ serviceFlow.description }}
          </p>
        </div>
        <div class="b-product-edit-price__workspace-layout">
          <div class="b-product-edit-price__workspace-fields">
            <div class="b-product-edit-price__workspace-grid">
              <u-currency-input
                v-if="!variantFormMode"
                v-model="currency"
                :active-currencies="shop.currencies"
                :disabled="workspaceBusy"
                :dark="$vuetify.theme?.current?.dark"
                :dense="$vuetify.display.smAndUp"
                :label="$t('add_product.pricing.currency_input')"
                :messages="$t('add_product.pricing.workspace.currency_help')"
                class="b-product-edit-price__workspace-field"
                variant="outlined"
                return-object
                @update:model-value="setValue('currency', currency.code)"
              />
              <u-price-input
                v-model="price"
                :currency="currencyObject"
                :disabled="workspaceBusy"
                :dark="$vuetify.theme?.current?.dark"
                :dense="$vuetify.display.smAndUp"
                :label="$t('add_product.pricing.workspace.base_price')"
                :messages="$t('add_product.pricing.workspace.base_help')"
                class="b-product-edit-price__workspace-field"
                variant="outlined"
                update-on-input
                required
                @update:model-value="setValue('price', price)"
              />
            </div>
            <div v-if="servicePriceMethod === 'DEPOSIT'" class="b-product-edit-price__deposit">
              <div class="b-product-edit-price__deposit-amount">
                <u-price-input
                  v-if="serviceDepositType === 'fixed'"
                  v-model="serviceDeposit"
                  :currency="currencyObject"
                  :disabled="workspaceBusy"
                  :dark="$vuetify.theme?.current?.dark"
                  :dense="$vuetify.display.smAndUp"
                  :label="$t('add_product.pricing.workspace.service.deposit_input')"
                  :error-messages="invalidDepositValue ? $t('add_product.pricing.workspace.service.invalid_deposit') : []"
                  class="b-product-edit-price__workspace-field"
                  variant="outlined"
                  :hide-details="!invalidDepositValue"
                  update-on-input
                  required
                />
                <v-text-field
                  v-else
                  v-model.number="serviceDeposit"
                  :disabled="workspaceBusy"
                  :density="$vuetify.display.smAndUp ? 'compact' : undefined"
                  :label="$t('add_product.pricing.workspace.service.deposit_percent')"
                  :error-messages="invalidDepositValue ? $t('add_product.pricing.workspace.service.invalid_percent') : []"
                  class="b-product-edit-price__workspace-field"
                  variant="outlined"
                  type="number" inputmode="decimal" min="0.01" max="99.99" step="0.01" suffix="%"
                  hide-details="auto"
                  required
                />
                <v-btn-toggle
                  v-model="serviceDepositType"
                  class="sd-modern-segmented"
                  :aria-label="$t('add_product.pricing.workspace.service.deposit_type')"
                  :disabled="workspaceBusy"
                  mandatory
                >
                  <v-btn value="fixed" type="button" :aria-label="$t('add_product.pricing.workspace.service.deposit_input')">{{ currency?.code }}</v-btn>
                  <v-btn value="percent" type="button" :aria-label="$t('add_product.pricing.workspace.service.deposit_percent')">%</v-btn>
                </v-btn-toggle>
              </div>
              <p class="sd-modern-subtitle mt-1">
                <template v-if="serviceDepositType === 'percent'">{{ $t('add_product.pricing.workspace.service.percent_help') }} </template>
                {{ $t('add_product.pricing.workspace.service.deposit_input_help') }}
              </p>
              <details class="b-product-edit-price__refunds">
                <summary>
                  <span v-if="invalidDepositRefunds" class="text-error">{{ $t('add_product.pricing.workspace.service.invalid_refund') }}</span>
                  <span v-else>{{ $t('add_product.pricing.workspace.service.refund_summary', {
                    cancel: formatSummaryNumber(serviceDepositRefunds.cancel),
                    no_show: formatSummaryNumber(serviceDepositRefunds.no_show),
                  }) }}</span>
                  <b-product-edit-info-icon name="ChevronDown" :size="16" />
                </summary>
                <div class="b-product-edit-price__workspace-grid">
                  <v-text-field
                    v-for="(rate, reason) in serviceDepositRefunds" :key="reason"
                    v-model.number="serviceDepositRefunds[reason]"
                    :disabled="workspaceBusy"
                    :density="$vuetify.display.smAndUp ? 'compact' : undefined"
                    :label="$t('add_product.pricing.workspace.service.refund_' + reason)"
                    :error-messages="invalidRefundRate(rate) ? $t('add_product.pricing.workspace.service.invalid_refund') : []"
                    :messages="refundPreview(rate)"
                    class="b-product-edit-price__workspace-field"
                    variant="outlined"
                    type="number" inputmode="numeric" min="0" max="100" step="1" suffix="%"
                    required
                  />
                </div>
                <p class="sd-modern-subtitle mt-1">{{ $t('add_product.pricing.workspace.service.refund_help') }}</p>
              </details>
            </div>
            <p class="b-product-edit-price__workspace-note">
              <template v-if="variantFormMode">
                <u-currency-icon :currency="product.currency" small flag />
                <bdi>{{ product.currency }}</bdi>
                <span>{{ $t("add_product.pricing.modern.currency_help") }}</span>
              </template>
              <template v-else>
                <b-product-edit-info-icon name="CircleDollarSign" :size="15" />{{
                  $t("add_product.pricing.workspace.amounts_help")
                }}
              </template>
            </p>
          </div>
          <aside
            class="b-product-edit-price__workspace-receipt"
            :aria-label="
              $t('add_product.pricing.workspace.calculation_preview')
            "
          >
            <p class="b-product-edit-price__workspace-receipt-label">
              {{
                $t(
                  pricing === PricingTypes.FIX.code || variant
                    ? "add_product.pricing.workspace.after_discount"
                    : "add_product.pricing.workspace.starting_after_discount",
                )
              }}
            </p>
            <u-price
              :amount="calculatePrice"
              :currency="currency"
              class="b-product-edit-price__workspace-total"
              aria-live="polite"
            />
            <p
              v-if="price_label"
              class="b-product-edit-price__workspace-price-label"
            >
              {{ price_label }}
            </p>
            <dl class="b-product-edit-price__workspace-lines">
              <div>
                <dt>{{ $t("add_product.pricing.workspace.base_price") }}</dt>
                <dd><u-price :amount="price" :currency="currency" /></dd>
              </div>
              <div v-if="commission">
                <dt>{{ $t("add_product.pricing.commission_input") }}</dt>
                <dd>+ <u-price :amount="commission" :currency="currency" /></dd>
              </div>
              <div v-if="discount">
                <dt>{{ $t("add_product.pricing.discount_input") }}</dt>
                <dd>− <u-price :amount="discount" :currency="currency" /></dd>
              </div>
              <div v-if="showCurrentUnitPrice && discount > 0" class="b-product-edit-price__workspace-current-price">
                <dt>{{ $t("add_product.pricing.workspace.current_unit_price") }}</dt>
                <dd aria-live="polite"><u-price :amount="currentUnitPrice" :currency="currency" /></dd>
              </div>
            </dl>
            <p
              v-if="discount && has_discount_period"
              class="b-product-edit-price__workspace-period-state"
            >
              <span
                class="sd-modern-status__dot"
                :class="
                  discountPeriodStatus === 'invalid'
                    ? 'sd-modern-status__dot--error'
                    : discountPeriodStatus === 'active'
                    ? 'sd-modern-status__dot--success'
                    : 'sd-modern-status__dot--warning'
                "
              />{{
                $t(
                  "add_product.pricing.workspace.period_" +
                    discountPeriodStatus,
                )
              }}
            </p>
            <p
              v-if="discount && has_discount_period"
              class="b-product-edit-price__workspace-receipt-help"
            >
              {{ $t("add_product.pricing.workspace.schedule_preview") }}
            </p>
          </aside>
        </div>
        <p
          v-if="calculatePrice < 0"
          class="sd-modern-notice b-product-edit-price__workspace-error"
          role="alert"
        >
          <b-product-edit-info-icon name="CircleAlert" :size="16" class="sd-modern-notice__icon" /><span class="sd-modern-notice__content">{{
            $t("add_product.pricing.workspace.negative_total")
          }}</span>
        </p>
        <div v-if="servicePriceMethod === 'DEPOSIT'" class="b-product-edit-price__outcome">
          <label>
            {{ $t("add_product.pricing.workspace.service.booking_outcome") }}
            <select v-model="bookingOutcome">
              <option value="confirmed">{{ $t("add_product.pricing.workspace.service.confirmed") }}</option>
              <option value="cancel">{{ $t("add_product.pricing.workspace.service.refund_cancel") }}</option>
              <option value="no_show">{{ $t("add_product.pricing.workspace.service.refund_no_show") }}</option>
            </select>
          </label>
        </div>
        <s-article-flow
          v-if="active && isService && !variantFormMode"
          :key="servicePriceMethod + bookingOutcome"
          :block="serviceFlow"
          class="b-product-edit-price__workspace-method"
          compact
        >
          <template #caption>
            <figcaption class="d-sr-only">{{ serviceFlow.title }}</figcaption>
          </template>
          <template #stage-decoration="{ boxes, size }">
            <svg
              v-if="size"
              class="b-product-edit-price__route no-inv"
              :viewBox="`0 0 ${size.w} ${size.h}`"
              aria-hidden="true"
              focusable="false"
            >
              <g
                v-for="(link, index) in serviceConnectors(boxes)"
                :key="index"
                :style="{ '--wire-delay': 0.32 + index * 1.3 + 's' }"
              >
                <path :d="link.path" />
                <path class="route-line" :d="link.path" pathLength="100" />
                <path class="route-traveler route-halo" :d="link.path" pathLength="100" />
                <path class="route-traveler" :d="link.path" pathLength="100" />
                <circle :cx="link.x" :cy="link.y" r="3.1" />
                <path class="route-tip" :d="link.tip" />
              </g>
            </svg>
          </template>
          <template #node-icon="{ node }">
            <b-service-price-step class="b-product-edit-price__step" :step="node.id" />
          </template>
          <template #node-caption="{ node }">
            <span v-if="node.caption" class="b-product-edit-price__step-note" :class="{ 'is-amount': node.isAmount }">{{ node.caption }}</span>
          </template>
        </s-article-flow>
      </section>

      <details
        class="sd-modern-widget sd-modern-disclosure b-product-edit-price__workspace-disclosure b-product-edit-price__workspace-discount-card"
        @toggle="scheduleHelp = false"
      >
        <summary class="sd-modern-disclosure__summary b-product-edit-price__digest-summary">
          <b-product-edit-info-icon name="BadgePercent" /><span
            class="b-product-edit-price__workspace-summary"
            ><span class="b-product-edit-price__digest-title"><span>{{
              $t("add_product.pricing.workspace.discount_title")
            }}</span><span v-if="discount > 0 && Number.isFinite(Number(discount_percent))" class="b-product-edit-price__discount-badge no-inv">{{ Number(discount_percent) > 0 ? formatSummaryNumber(discount_percent) + '%' : $t('global.commons.discount') }}</span></span
            ><small>{{ discountDigest }}</small></span
          >
          <button v-if="summarySchedule" type="button" class="b-product-edit-price__schedule-digest b-product-edit-price__summary-visual" :aria-label="scheduleDigestLabel" @click.stop="scheduleHelp = true" @keydown.esc="dismissScheduleHelp">
            <span>{{ scheduleDigestLabel }}</span>
            <v-progress-linear v-if="summarySchedule.percent != null" :model-value="summarySchedule.percent" :height="4" :color="summarySchedule.state === 'scheduled' ? 'warning' : summarySchedule.state === 'active' ? 'primary' : undefined" :aria-label="scheduleDigestLabel" class="b-product-edit-price__schedule-track no-inv" rounded striped />
            <span v-else class="b-product-edit-price__schedule-marker" aria-hidden="true"><span /></span>
            <v-tooltip :model-value="scheduleHelp" @update:model-value="scheduleHelp = $event" activator="parent" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
              <dl class="b-product-edit-price__schedule-help">
                <div><dt>{{ $t('add_product.pricing.start_input') }}</dt><dd>{{ scheduleDateLabel(dis_start, 'schedule_no_start') }}</dd></div>
                <div><dt>{{ $t('add_product.pricing.end_input') }}</dt><dd>{{ scheduleDateLabel(dis_end, 'schedule_no_end') }}</dd></div>
              </dl>
              <span class="b-product-edit-price__schedule-zone">{{ scheduleTimeZone }}</span>
            </v-tooltip>
          </button>
          <b-product-edit-info-icon name="ChevronDown" :size="16" />
        </summary>
        <div class="b-product-edit-price__workspace-disclosure-body">
          <div class="b-product-edit-price__workspace-subtitle">
            <p>{{ $t("add_product.pricing.workspace.discount_intro") }}</p>
            <v-btn
              class="sd-modern-icon-button sd-modern-info-button"
              icon
              variant="text"
              :aria-label="$t('add_product.pricing.workspace.discount_about')"
              ><b-product-edit-info-icon name="Info" :size="16" /><v-tooltip
                activator="parent"
                location="top"
                :open-on-click="true"
                content-class="sd-modern-tooltip text-start"
                >{{
                  $t("add_product.pricing.workspace.discount_help")
                }}</v-tooltip
              ></v-btn
            >
          </div>
          <div class="b-product-edit-price__workspace-discount">
            <u-price-input
              v-model="discount"
              :currency="currencyObject"
              :disabled="workspaceBusy"
              :dark="$vuetify.theme?.current?.dark"
              :dense="$vuetify.display.smAndUp"
              :label="$t('add_product.pricing.workspace.discount_amount')"
              class="b-product-edit-price__workspace-field"
              variant="outlined"
              hide-details
              update-on-input
              @update:model-value="setValue('discount', discount)"
            />
            <div v-if="Number.isFinite(Number(discount_percent))" class="b-product-edit-price__workspace-discount-share">
              <p>
                <strong>{{ formatSummaryNumber(discount_percent) }}%</strong>
                <span>{{ $t("add_product.pricing.workspace.equivalent_discount") }}</span>
              </p>
              <v-progress-linear
                :model-value="Math.max(0, Math.min(100, Number(discount_percent)))"
                :height="4"
                color="primary"
                rounded
                aria-hidden="true"
              />
            </div>
          </div>
          <div v-if="discount" class="b-product-edit-price__workspace-schedule">
            <div class="b-product-edit-price__workspace-schedule-heading">
              <u-smart-toggle
                v-model="has_discount_period"
                :disabled="workspaceBusy"
                accessible
                false-gray
                :true-title="$t('add_product.pricing.workspace.schedule_discount')"
                :false-title="$t('add_product.pricing.workspace.schedule_discount')"
                :true-description="$t('add_product.pricing.workspace.period_help')"
                :false-description="$t('add_product.pricing.workspace.period_help')"
              />
              <p class="b-product-edit-price__workspace-schedule-state" role="status">
                <span
                  class="sd-modern-status__dot"
                  :class="{
                    'sd-modern-status__dot--error': discountPeriodStatus === 'invalid',
                    'sd-modern-status__dot--success': discountPeriodStatus === 'active' || !has_discount_period,
                    'sd-modern-status__dot--warning': discountPeriodStatus === 'scheduled' || discountPeriodStatus === 'ended',
                  }"
                  aria-hidden="true"
                />
                {{
                  $t(!has_discount_period
                    ? "add_product.pricing.workspace.period_anytime"
                    : "add_product.pricing.workspace.period_" + discountPeriodStatus)
                }}
              </p>
            </div>
            <div v-if="has_discount_period">
              <div
                class="b-product-edit-price__workspace-grid b-product-edit-price__workspace-dates"
              >
                <u-date-input
                  ref="workspaceStartDate"
                  v-model="dis_start"
                  :disabled="workspaceBusy"
                  :dense="$vuetify.display.smAndUp"
                  :label="$t('add_product.pricing.start_input')"
                  :max="dis_end"
                  class="b-product-edit-price__workspace-field"
                  variant="outlined"
                  clearable
                  hide-details
                  return-utc
                  @update:model-value="setValue('dis_start', dis_start)"
                /><u-date-input
                  ref="workspaceEndDate"
                  v-model="dis_end"
                  :disabled="workspaceBusy || !dis_start"
                  :dense="$vuetify.display.smAndUp"
                  :label="$t('add_product.pricing.end_input')"
                  :min="dis_start"
                  class="b-product-edit-price__workspace-field"
                  variant="outlined"
                  clearable
                  hide-details
                  return-utc
                  @update:model-value="setValue('dis_end', dis_end)"
                />
              </div>
              <v-progress-linear
                v-if="summarySchedule?.percent != null"
                :model-value="summarySchedule.percent"
                :height="4"
                :color="summarySchedule.state === 'active' ? 'primary' : undefined"
                :aria-label="scheduleDigestLabel"
                class="b-product-edit-price__schedule-track"
                rounded
              />
              <p class="b-product-edit-price__workspace-date-help">
                {{ $t("add_product.pricing.workspace.local_dates") }}
              </p>
              <p
                v-if="invalidWorkspaceDates"
                class="sd-modern-notice b-product-edit-price__workspace-error"
                role="alert"
              >
                <b-product-edit-info-icon name="CircleAlert" :size="16" class="sd-modern-notice__icon" />
                <span class="sd-modern-notice__content">{{ $t("add_product.pricing.workspace.invalid_dates") }}</span>
              </p>
            </div>
          </div>
          <p v-else class="b-product-edit-price__workspace-note">
            {{ $t("add_product.pricing.workspace.add_discount_schedule") }}
          </p>
        </div>
      </details>

      <details
        class="sd-modern-widget sd-modern-disclosure b-product-edit-price__workspace-disclosure b-product-edit-price__workspace-details-card"
      >
        <summary class="sd-modern-disclosure__summary b-product-edit-price__digest-summary">
          <b-product-edit-info-icon name="Settings2" /><span
            class="b-product-edit-price__workspace-summary"
            ><span>{{ $t("add_product.pricing.workspace.details_title") }}</span
            ><small>{{ additionalDigest }}</small></span
          ><span v-if="summaryHasCommission || summaryHasLabel" class="b-product-edit-price__details-mini b-product-edit-price__summary-visual" aria-hidden="true"><b-product-edit-info-icon v-if="summaryHasCommission" name="Coins" :size="25" /><b-product-edit-info-icon v-if="summaryHasLabel" name="Tag" :size="23" /></span><b-product-edit-info-icon name="ChevronDown" :size="16" />
        </summary>
        <div class="b-product-edit-price__workspace-disclosure-body">
          <div class="b-product-edit-price__workspace-subtitle">
            <p>{{ $t("add_product.pricing.workspace.details_intro") }}</p>
            <v-btn
              class="sd-modern-icon-button sd-modern-info-button"
              icon
              variant="text"
              :aria-label="$t('add_product.pricing.workspace.details_about')"
              ><b-product-edit-info-icon name="Info" :size="16" /><v-tooltip
                activator="parent"
                location="top"
                :open-on-click="true"
                content-class="sd-modern-tooltip text-start"
                >{{
                  $t("add_product.pricing.workspace.details_help")
                }}</v-tooltip
              ></v-btn
            >
          </div>
          <div class="b-product-edit-price__workspace-grid">
            <u-price-input
              v-model="commission"
              :currency="currencyObject"
              :disabled="workspaceBusy"
              :dark="$vuetify.theme?.current?.dark"
              :dense="$vuetify.display.smAndUp"
              :label="$t('add_product.pricing.commission_input')"
              :messages="$t('add_product.pricing.workspace.commission_help')"
              class="b-product-edit-price__workspace-field"
              variant="outlined"
              clearable
              update-on-input
              @update:model-value="setValue('commission', commission)"
              @click:clear="
                commission = 0;
                setValue('commission', 0);
              "
            /><v-text-field
              v-model="price_label"
              :disabled="workspaceBusy"
              :label="$t('add_product.pricing.price_label_input')"
              :messages="$t('add_product.pricing.workspace.label_help')"
              class="b-product-edit-price__workspace-field"
              clearable
              counter="32"
              maxlength="32"
              :placeholder="$t('add_product.pricing.workspace.price_label_example')"
              :density="$vuetify.display.smAndUp ? 'compact' : undefined"
              variant="outlined"
              @update:model-value="setValue('price_label', price_label)"
              @click:clear="
                price_label = null;
                setValue('price_label', null);
              "
            />
          </div>
        </div>
      </details>

      <details
        v-if="(isPhysical || isVirtual) && !isMarketplace"
        class="sd-modern-widget sd-modern-disclosure b-product-edit-price__workspace-disclosure"
      >
        <summary class="sd-modern-disclosure__summary b-product-edit-price__digest-summary">
          <b-product-edit-info-icon name="Layers" /><span
            class="b-product-edit-price__workspace-summary"
            ><span>{{
              $t("add_product.pricing.workspace.quantity_title")
            }}</span
            ><small>{{ quantityDigest }}</small></span
          ><span class="b-product-edit-price__quantity-digest"><svg v-if="quantitySummaryPath" class="b-product-edit-price__quantity-mini b-product-edit-price__summary-visual" viewBox="0 0 64 30" aria-hidden="true" focusable="false"><path :d="quantitySummaryPath" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" /></svg><span class="b-product-edit-price__workspace-count">{{
            $t("add_product.pricing.workspace.tier_count", {
              count: extra_pricings_to_show?.length || 0,
            })
          }}</span></span
          ><b-product-edit-info-icon name="ChevronDown" :size="16" />
        </summary>
        <div class="b-product-edit-price__workspace-disclosure-body">
          <p v-if="variantFormMode && !variant?.id" class="b-product-edit-price__workspace-note">
            {{ $t("b_product_inventory.editor.create_before_tiers") }}
          </p>
          <template v-else>
          <div class="b-product-edit-price__workspace-subtitle">
            <p>{{ $t("add_product.pricing.workspace.quantity_intro") }}</p>
            <v-btn
              class="sd-modern-icon-button sd-modern-info-button"
              icon
              variant="text"
              :aria-label="$t('add_product.pricing.workspace.quantity_about')"
              ><b-product-edit-info-icon name="Info" :size="16" /><v-tooltip
                activator="parent"
                location="top"
                :open-on-click="true"
                content-class="sd-modern-tooltip text-start"
                >{{
                  $t("add_product.pricing.workspace.quantity_help")
                }}</v-tooltip
              ></v-btn
            >
          </div>
          <p
            v-if="currency?.code !== savedPriceCurrency"
            class="sd-modern-notice b-product-edit-price__workspace-error"
          >
            {{
              $t("add_product.pricing.workspace.currency_draft", {
                currency: savedPriceCurrency,
              })
            }}
          </p>
          <b-product-extra-pricing-list
            :tiers="extra_pricings_to_show"
            :base-pricing="tierBasePricing"
            :product="workspaceTierProduct"
            :shop="shop"
            :vendor="vendor"
            :vendor-product="vendorProduct"
            :disabled="workspaceBusy || show_add_extra_price"
            @activity="tierActivity = $event"
            @add="showAddExtraPrice"
            @select="showEditExtraPricing"
            @on-delete="onDeleteTier"
          >
            <b-product-extra-pricing-add
              v-if="selected_extra_price"
              ref="tierEditor"
              v-model="show_add_extra_price"
              :all-extra-pricings="extra_pricings_to_show"
              :base-pricing="tierBasePricing"
              :extra-pricing="selected_extra_price"
              :product="workspaceTierProduct"
              :shop="shop"
              :variant="tierVariant"
              :vendor="vendor"
              :vendor-product="vendorProduct"
              :disabled="workspaceBusy"
              modern
              workspace
              @activity="tierActivity = $event"
              @on-add="onSaveTier"
              @on-edit="onSaveTier"
            />
          </b-product-extra-pricing-list>
          </template>
        </div>
      </details>
      <footer v-if="!variantFormMode" class="b-product-edit-price__workspace-footer">
        <div>
          <p role="status" aria-live="polite">
            <b-product-edit-info-icon
              :name="hasUnsavedChanges ? 'Circle' : 'CircleCheck'"
              :size="15"
            />{{
              $t(
                hasUnsavedChanges
                  ? "add_product.pricing.workspace.unsaved"
                  : "add_product.pricing.workspace.saved",
              )
            }}
          </p>
          <small v-if="!isService">{{ $t("add_product.pricing.workspace.save_scope") }}</small>
        </div>
        <div class="b-product-edit-price__workspace-actions">
          <v-btn
            class="sd-modern-button sd-modern-button--inline"
            variant="text"
            :disabled="
              workspaceBusy || show_add_extra_price || !hasUnsavedChanges
            "
            @click="discardChanges"
            >{{ $t("add_product.pricing.workspace.discard") }}</v-btn
          ><v-btn
            v-if="hasButtonNext && !externalActionButtons"
            class="sd-modern-button sd-modern-button--primary"
            variant="elevated"
            color="primary"
            :loading="!!busy"
            :disabled="saveBlocked"
            aria-keyshortcuts="Control+s"
            @click="submit"
            v-ctrl.s="submit"
            ><template #prepend
              ><b-product-edit-info-icon name="Save" :size="16" /></template
            >{{ $t("global.actions.save_continue")
            }}<template #append
              ><b-product-edit-info-icon
                name="ArrowRight"
                :size="16"
                class="b-product-edit-price__workspace-direction" /></template
          ></v-btn>
        </div>
      </footer>
    </template>
    <template v-else>
      <!-- ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀ -->
      <div
        v-if="isMarketplace"
        class="my-5"
        :class="modern ? 'sd-modern-widget' : 'widget-box'"
      >
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          :add-caption="
            !IS_VENDOR_PANEL
              ? $t('add_product.pricing.vendor.manage_vendors')
              : undefined
          "
          :src="require('../../../../assets/icons/marketplace.svg')"
          :to="
            product
              ? {
                  name: 'BPageProductVendors',
                  params: { product_id: product.id },
                }
              : undefined
          "
          add-icon="price_change"
          add-text
          class="mb-2"
          :title="$t('add_product.pricing.vendor.title')"
        ></u-widget-header>

        <v-list-subheader>
          <div>
            <v-icon class="me-1">info_outline</v-icon>
            {{ $t("add_product.pricing.vendor.subtitle") }}
          </div>
        </v-list-subheader>

        <v-list-subheader
          v-if="!vendorProduct && !variant && product?.vendor_id"
        >
          <div>
            <v-icon class="me-1">info_outline</v-icon>
            <span
              v-html="
                $t('add_product.pricing.vendor.vendor_product_pricing_link')
              "
            >
            </span>
          </div>
        </v-list-subheader>

        <v-list-subheader
          v-if="!vendorProduct && variant && product?.vendor_id"
        >
          <div>
            <v-icon class="me-1">info_outline</v-icon>

            <span
              v-html="
                $t('add_product.pricing.vendor.vendor_variant_pricing_link')
              "
            >
            </span>
          </div>
        </v-list-subheader>
      </div>
      <!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

      <!-- ▀▀▀▀▀▀▀▀▀ 🎗️ Subscription ▀▀▀▀▀▀▀▀▀ -->
      <div
        v-if="isSubscription"
        class="my-5"
        :class="modern ? 'sd-modern-widget' : 'widget-box'"
      >
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          :src="
            require('@selldone/core-js/assets/product-types/subscription.svg')
          "
          :to="
            product
              ? {
                  name: 'BPageProductInventory',
                  params: { product_id: product.id },
                }
              : undefined
          "
          :add-caption="
            modern
              ? $t('add_product.pricing.modern.manage_plans')
              : 'Manage Plans'
          "
          add-icon="price_change"
          add-text
          class="mb-2"
          :title="
            modern
              ? $t('add_product.pricing.modern.subscription_title')
              : 'Subscription pricing'
          "
        ></u-widget-header>

        <v-list-subheader>
          <div>
            <v-icon class="me-1">info_outline</v-icon>
            <template v-if="modern">{{
              $t("add_product.pricing.modern.subscription_help")
            }}</template>
            <template v-else
              >This price will be shown only in the products listing. You can
              set the actual price of the product and subscription plans in the
              Product > Inventory tab.</template
            >
          </div>
        </v-list-subheader>
      </div>
      <!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

      <section
        v-if="modern && instanceMode && customObject.variant_id"
        class="b-product-edit-price__scope"
      >
        <h2>
          {{ $t("add_product.pricing.modern.scope") }}
          <v-tooltip
            location="top"
            content-class="sd-modern-tooltip text-start"
            open-on-click
          >
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon
                variant="text"
                class="sd-modern-icon-button sd-modern-info-button"
                :aria-label="$t('add_product.pricing.modern.scope_help_label')"
              >
                <v-icon size="15">info_outline</v-icon>
              </v-btn>
            </template>
            {{ $t("add_product.pricing.modern.scope_help") }}
          </v-tooltip>
        </h2>
        <div
          class="c-container -force-rounded flex-row b-product-edit-price__scope-options"
        >
          <div
            role="button"
            tabindex="0"
            class="selection-box"
            :class="{ selected: variant_pricing }"
            :aria-pressed="!!variant_pricing"
            @click="variant_pricing = true"
            @keydown.enter.prevent="variant_pricing = true"
            @keydown.space.prevent="variant_pricing = true"
          >
            <v-icon size="16">tune</v-icon>
            {{ $t("add_product.pricing.modern.this_variant") }}
          </div>
          <div
            role="button"
            tabindex="0"
            class="selection-box"
            :class="{ selected: !variant_pricing }"
            :aria-pressed="!variant_pricing"
            @click="variant_pricing = false"
            @keydown.enter.prevent="variant_pricing = false"
            @keydown.space.prevent="variant_pricing = false"
          >
            <v-icon size="16">link</v-icon>
            {{ $t("add_product.pricing.modern.shared_price") }}
          </div>
        </div>
        <p class="b-product-edit-price__scope-help">
          {{
            $t(
              variant_pricing
                ? "add_product.pricing.modern.independent_help"
                : "add_product.pricing.modern.shared_help",
            )
          }}
        </p>
      </section>

      <v-sheet
        :class="{
          '-transparent': transparent && !modern,
          'widget-hover-dark': !transparent && !modern,
          'widget-box': !modern,
          'sd-modern-widget': modern,
          light: light,
        }"
        :theme="modern ? undefined : light ? 'light' : 'dark'"
        class="price-input-form mx-auto"
      >
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          :title="
            $t(
              modern
                ? 'add_product.pricing.modern.details'
                : 'add_product.pricing.edit_price',
            )
          "
          icon="price_change"
        >
        </u-widget-header>
        <v-list-subheader :dark="!light">
          {{
            modern ? $t("add_product.pricing.modern.details_help") : subtitle
          }}
        </v-list-subheader>

        <!-- Pricing available only for services -->
        <v-col v-if="isService" cols="12">
          <v-radio-group
            v-model="pricing"
            :inline="$vuetify.display.smAndUp"
            class="justify-space-around"
            @update:model-value="setValue('pricing', pricing)"
          >
            <v-radio
              v-for="type in available_pricing"
              :key="type.code"
              :label="$t(type.title)"
              :value="type.code"
            ></v-radio>
          </v-radio-group>

          <v-row align="center" class="m-0" style="min-height: 100px">
            <v-col cols="12" sm="6">
              <v-img
                :class="{ 'invert-image': light }"
                :src="PricingTypes[pricing].image"
                class="mx-auto"
                max-width="280"
              ></v-img>
            </v-col>
            <v-col class="text-start text-subtitle-2" cols="12" sm="6">
              <v-icon size="small">info</v-icon>
              {{ $t(PricingTypes[pricing].message) }}
            </v-col>
          </v-row>
          <hr />
        </v-col>

        <div class="b-product-edit-price__body">
          <aside
            v-if="modern"
            class="b-product-edit-price__receipt"
            aria-live="polite"
          >
            <h3>
              {{
                $t(
                  pricing === PricingTypes.FIX.code || variant
                    ? "add_product.pricing.modern.after_discount"
                    : "add_product.pricing.modern.starting_after_discount",
                )
              }}
            </h3>
            <u-price
              :amount="calculatePrice"
              :currency="currency"
              :class="{ 'text-danger': calculatePrice <= 0 }"
              class="b-product-edit-price__receipt-total"
            />
            <span
              v-if="price_label"
              class="b-product-edit-price__receipt-label"
              >{{ price_label }}</span
            >
            <div class="b-product-edit-price__receipt-lines">
              <u-text-value-dashed>
                <template #label>{{
                  $t("add_product.pricing.price_input")
                }}</template>
                <u-price :amount="price" :currency="currency" />
              </u-text-value-dashed>
              <u-text-value-dashed v-if="commission">
                <template #label>{{
                  $t("add_product.pricing.commission_input")
                }}</template>
                <span
                  >+ <u-price :amount="commission" :currency="currency"
                /></span>
              </u-text-value-dashed>
              <u-text-value-dashed>
                <template #label>{{
                  $t("add_product.pricing.discount_input")
                }}</template>
                <span
                  >− <u-price :amount="discount" :currency="currency"
                /></span>
              </u-text-value-dashed>
            </div>
            <p
              v-if="calculatePrice < 0"
              class="b-product-edit-price__receipt-note"
              role="status"
            >
              <v-icon color="warning" size="16">warning_amber</v-icon>
              <span>{{ $t("add_product.pricing.modern.negative_total") }}</span>
            </p>
            <p
              v-if="has_discount_period && discount"
              class="b-product-edit-price__receipt-note"
            >
              <v-icon size="16">schedule</v-icon>
              <span>{{
                $t("add_product.pricing.modern.scheduled_preview")
              }}</span>
            </p>
          </aside>
          <div class="b-product-edit-price__fields">
            <div
              class="b-product-edit-price__base-fields"
              :class="{ 'sd-modern-form-grid': modern }"
            >
              <u-currency-input
                v-model="currency"
                :active-currencies="shop.currencies"
                :dark="!light"
                :label="$t('add_product.pricing.currency_input')"
                :messages="
                  $t(
                    modern
                      ? 'add_product.pricing.modern.currency_help'
                      : 'add_product.pricing.currency_input_messages',
                  )
                "
                class="sm-suffix price-input"
                :class="{ 'sd-modern-underlined-field': modern }"
                return-object
                @update:model-value="setValue('currency', currency.code)"
              />

              <u-price-input
                v-model="price"
                :currency="currencyObject"
                :dark="!light"
                :label="$t('add_product.pricing.price_input')"
                class="sm-suffix price-input strong-field"
                :class="{ 'sd-modern-underlined-field': modern }"
                required
                @update:model-value="setValue('price', price)"
              />
            </div>
            <div v-if="modern" class="b-product-edit-price__group-heading">
              <h3>{{ $t("add_product.pricing.modern.adjustments") }}</h3>
              <p>{{ $t("add_product.pricing.modern.adjustments_help") }}</p>
            </div>
            <v-slide-y-transition leave-absolute>
              <div
                v-if="!show_commission && !commission"
                class="price-input my-0 text-end"
              >
                <v-btn
                  class="tnt"
                  :class="{
                    'sd-modern-button sd-modern-button--inline': modern,
                  }"
                  size="small"
                  variant="text"
                  @click="show_commission = true"
                >
                  <v-icon start>add</v-icon>
                  {{
                    $t(
                      modern
                        ? "add_product.pricing.modern.add_commission"
                        : "add_product.pricing.add_commission_action",
                    )
                  }}
                </v-btn>
              </div>
            </v-slide-y-transition>
            <v-slide-y-reverse-transition hide-on-leave>
              <div v-if="show_commission || commission">
                <u-price-input
                  v-model="commission"
                  :currency="currencyObject"
                  :dark="!light"
                  :label="$t('add_product.pricing.commission_input')"
                  class="sm-suffix price-input strong-field"
                  :class="{ 'sd-modern-underlined-field': modern }"
                  clearable
                  hide-details
                  required
                  @update:model-value="setValue('commission', commission)"
                  @click:clear="
                    commission = 0;
                    setValue('commission', 0);
                    show_commission = false;
                  "
                />

                <div class="small price-input text-justify">
                  <template v-if="!modern">
                    <v-icon class="me-1" color="amber" size="small"
                      >info</v-icon
                    >
                    {{ $t("add_product.pricing.commission_message") }}
                  </template>
                  <div class="text-end">
                    <v-btn
                      :color="light ? 'primary' : 'amber'"
                      :to="{ name: 'BPageShopFinanceTax' }"
                      class="mt-1"
                      :class="{
                        'sd-modern-button sd-modern-button--inline': modern,
                      }"
                      size="small"
                      variant="text"
                    >
                      <v-icon start>gavel</v-icon>
                      {{ $t("shop_tax.tax_setting") }}
                    </v-btn>
                  </div>
                </div>
              </div>
            </v-slide-y-reverse-transition>

            <u-price-input
              v-model="discount"
              :currency="currencyObject"
              :dark="!light"
              :label="$t('add_product.pricing.discount_input')"
              :messages="`${$t(
                'add_product.pricing.discount_input_message',
              )}: ${discount_percent}%`"
              class="sm-suffix price-input strong-field"
              :class="{ 'sd-modern-underlined-field': modern }"
              @update:model-value="setValue('discount', discount)"
            />

            <div
              v-if="!modern"
              class="text-center line-height-normal d-flex align-center"
            >
              <div
                class="flex-grow-1 mx-3"
                style="border-bottom: dashed thin #fff"
              ></div>
              <span class="d-block">
                {{
                  pricing === PricingTypes.FIX.code ||
                  variant /*Pricing type is just for products*/
                    ? $t("global.commons.final_price")
                    : $t("global.commons.starting_price")
                }}
              </span>
              <div
                class="flex-grow-1 mx-3"
                style="border-bottom: dashed thin #fff"
              ></div>
            </div>

            <div
              :class="
                modern ? 'b-product-edit-price__label' : 'text-center my-3'
              "
            >
              <template v-if="!modern">
                <u-price
                  :amount="calculatePrice"
                  :class="{ 'text-danger': calculatePrice <= 0 }"
                  :currency="currency"
                  x-large
                >
                </u-price>
                <span v-if="price_label" class="ms-2">{{ price_label }}</span>
              </template>

              <v-slide-y-transition leave-absolute>
                <div
                  v-if="!show_price_label && !price_label"
                  class="price-input my-0 text-end"
                >
                  <v-btn
                    class="tnt"
                    :class="{
                      'sd-modern-button sd-modern-button--inline': modern,
                    }"
                    size="small"
                    variant="text"
                    @click="show_price_label = true"
                  >
                    <v-icon start>add</v-icon>
                    {{ $t("add_product.pricing.add_price_label_action") }}
                  </v-btn>
                </div>
              </v-slide-y-transition>

              <v-slide-y-reverse-transition hide-on-leave>
                <div v-if="show_price_label || price_label">
                  <v-text-field
                    v-model="price_label"
                    :label="$t('add_product.pricing.price_label_input')"
                    :messages="
                      $t(
                        modern
                          ? 'add_product.pricing.modern.price_label_hint'
                          : 'add_product.pricing.price_label_message',
                      )
                    "
                    class="price-input"
                    :class="{ 'sd-modern-underlined-field': modern }"
                    clearable
                    counter="32"
                    maxlength="32"
                    placeholder="($1.5/Fl Oz)"
                    variant="underlined"
                    @update:model-value="setValue('price_label', price_label)"
                    @click:clear="
                      price_label = null;
                      setValue('price_label', null);
                      show_price_label = false;
                    "
                  />
                </div>
              </v-slide-y-reverse-transition>
            </div>

            <v-expand-transition>
              <div v-if="discount">
                <v-expansion-panels
                  :dark="!light"
                  :model-value="has_discount_period ? 0 : null"
                  class="mt-5"
                  style="border-radius: 18px; overflow: hidden"
                  @update:model-value="
                    (val) => (has_discount_period = val === 0)
                  "
                >
                  <v-expansion-panel
                    :style="{
                      'background-color': modern
                        ? 'var(--sd-modern-inset)'
                        : light
                          ? '#eee'
                          : '#1e1e1ea8',
                    }"
                    elevation="0"
                  >
                    <v-expansion-panel-title color="transparent">
                      <v-icon class="flex-grow-0 me-2"
                        >{{
                          has_discount_period
                            ? "check_circle"
                            : "panorama_fish_eye"
                        }}
                      </v-icon>
                      <span class="flex-grow-1">{{
                        $t("add_product.pricing.has_discount_period_input")
                      }}</span>
                    </v-expansion-panel-title>
                    <v-expansion-panel-text color="transparent">
                      <p class="text-start">
                        <v-icon>arrow_drop_down</v-icon>
                        {{ $t("add_product.pricing.discount_timespan") }}
                      </p>

                      <div
                        class="b-product-edit-price__date-fields"
                        :class="{ 'sd-modern-form-grid': modern }"
                      >
                        <u-date-input
                          v-model="dis_start"
                          :label="$t('add_product.pricing.start_input')"
                          :max="dis_end"
                          :placeholder="
                            $t('add_product.pricing.start_input_placeholder')
                          "
                          class="mt-2"
                          :class="{ 'sd-modern-underlined-field': modern }"
                          clearable
                          :color="modern ? 'primary' : '#C2185B'"
                          prepend-inner-icon="play_arrow"
                          return-utc
                          @update:model-value="setValue('dis_start', dis_start)"
                        />
                        <u-date-input
                          v-model="dis_end"
                          :disabled="!dis_start"
                          :label="$t('add_product.pricing.end_input')"
                          :min="dis_start"
                          :placeholder="
                            $t('add_product.pricing.end_input_placeholder')
                          "
                          class="mt-2"
                          :class="{ 'sd-modern-underlined-field': modern }"
                          clearable
                          :color="modern ? 'primary' : '#C2185B'"
                          prepend-inner-icon="stop"
                          return-utc
                          @update:model-value="setValue('dis_end', dis_end)"
                        />
                      </div>
                      <u-time-progress-bar
                        :class="{ 'text-white': !light }"
                        :created-time="created_at"
                        :end-time="dis_end"
                        :start-time="dis_start"
                        class="my-2"
                      />
                    </v-expansion-panel-text>
                  </v-expansion-panel>
                </v-expansion-panels>
              </div>
            </v-expand-transition>
          </div>
        </div>
      </v-sheet>

      <!-- ▀▀▀▀▀▀▀▀▀ 🌸 Add/Edit extra pricing 🌸 ▀▀▀▀▀▀▀▀▀ -->
      <section
        v-if="(isPhysical || isVirtual) && !isMarketplace && product"
        class="sd-modern-widget b-product-edit-price__quantity text-start"
      >
        <div class="b-product-edit-price__quantity-heading">
          <div>
            <h2>
              <b-product-edit-info-icon name="Layers" :size="20" />
              {{ $t("add_product.pricing.workspace.quantity_title") }}
            </h2>
            <p>{{ $t("add_product.pricing.modern.quantity_help") }}</p>
          </div>
        </div>
        <b-product-extra-pricing-list
          :tiers="extra_pricings_to_show"
          :base-pricing="tierBasePricing"
          :product="workspaceTierProduct"
          :shop="shop"
          :vendor="vendor"
          :vendor-product="vendorProduct"
          :disabled="workspaceBusy || busy_update || show_add_extra_price"
          @activity="tierActivity = $event"
          @add="showAddExtraPrice"
          @select="showEditExtraPricing"
          @on-delete="onDeleteTier"
        >
          <b-product-extra-pricing-add
            v-if="selected_extra_price"
            ref="tierEditor"
            v-model="show_add_extra_price"
            :all-extra-pricings="extra_pricings_to_show"
            :base-pricing="tierBasePricing"
            :extra-pricing="selected_extra_price"
            :product="workspaceTierProduct"
            :shop="shop"
            :variant="tierVariant"
            :vendor="vendor"
            :vendor-product="vendorProduct"
            :disabled="workspaceBusy || busy_update"
            modern
            workspace
            @activity="tierActivity = $event"
            @on-add="onSaveTier"
            @on-edit="onSaveTier"
          />
        </b-product-extra-pricing-list>
      </section>

      <!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

      <s-widget-buttons
        v-if="hasButtonNext && !externalActionButtons"
        auto-fixed-position
        class="mb-5 mt-12"
        :class="{ 'sd-modern-form-actions': modern }"
      >
        <v-btn
          :class="{
            disabled: calculatePrice < 0,
            'sd-modern-button sd-modern-button--primary': modern,
          }"
          :loading="busy"
          color="primary"
          size="x-large"
          variant="elevated"
          @click="$emit('next')"
          v-ctrl.s="
            () => {
              $emit('next');
            }
          "
        >
          {{ $t("global.actions.save_continue") }}

          <v-icon end>
            {{ $t("icons.arrow_end") }}
          </v-icon>
        </v-btn>
      </s-widget-buttons>

      <!-- ----------------- Instance Mode ----------------- -->

      <template v-if="instanceMode">
        <div
          v-if="!modern && customObject.variant_id"
          class="my-5"
          :class="modern ? 'sd-modern-widget' : 'widget-box'"
        >
          <v-list-subheader class="text-start"
            >{{ $t("add_product.pricing.variant_pricing_message") }}
          </v-list-subheader>

          <div class="c-container -force-rounded flex-row">
            <div
              :class="{ selected: variant_pricing }"
              class="selection-box"
              role="button"
              tabindex="0"
              :aria-pressed="!!variant_pricing"
              @click="variant_pricing = true"
              @keydown.enter.prevent="variant_pricing = true"
              @keydown.space.prevent="variant_pricing = true"
            >
              {{ $t("add_product.pricing.independent_price") }}
            </div>

            <div
              :class="{ selected: !variant_pricing }"
              class="selection-box"
              role="button"
              tabindex="0"
              :aria-pressed="!variant_pricing"
              @click="variant_pricing = false"
              @keydown.enter.prevent="variant_pricing = false"
              @keydown.space.prevent="variant_pricing = false"
            >
              {{ $t("add_product.pricing.same_price") }}
            </div>
          </div>
        </div>

        <s-widget-buttons
          v-if="!externalActionButtons"
          :class="{ 'sd-modern-form-actions': modern }"
        >
          <v-btn
            :class="{ 'sd-modern-button sd-modern-button--primary': modern }"
            :loading="busy_update"
            color="primary"
            size="x-large"
            variant="elevated"
            @click="setProductPrice()"
            v-ctrl.s="
              () => {
                setProductPrice();
              }
            "
          >
            <v-icon start>save</v-icon>
            {{ $t("global.actions.save") }}
          </v-btn>
        </s-widget-buttons>
      </template>
    </template>
  </div>
</template>

<script lang="ts">
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import UCurrencyInput from "../../../../ui/currency/input/UCurrencyInput.vue";
import UDateInput from "../../../../ui/date/input/UDateInput.vue";
import UTimeProgressBar from "../../../../ui/time/progress-bar/UTimeProgressBar.vue";
import { PricingTypes } from "@selldone/core-js/enums/product/PricingTypes";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BProductExtraPricingAdd from "../../../product/extra-pricings/add/BProductExtraPricingAdd.vue";
import UCurrencyIcon from "../../../../ui/currency/icon/UCurrencyIcon.vue";
import BProductExtraPricingList from "../../../product/extra-pricings/BProductExtraPricingList.vue";
import { PriceHelper } from "@selldone/core-js/helper/price/PriceHelper";
import SWidgetButtons from "../../../../ui/widget/buttons/SWidgetButtons.vue";
import UTextValueDashed from "../../../../ui/text/value-dashed/UTextValueDashed.vue";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BProductEditInfoIcon from "../info/BProductEditInfoIcon.vue";
import USmartToggle from "../../../../ui/smart/toggle/USmartToggle.vue";
import SArticleFlow from "../../../../article/add-on/flowchart/SArticleFlow.vue";
import BServicePriceStep from "./BServicePriceStep.vue";

export default {
  name: "BProductEditPrice",
  mixins: [CurrencyMixin],
  components: {
    SArticleFlow,
    BServicePriceStep,
    UCurrencyIcon,
    BProductEditInfoIcon,
    USmartToggle,
    UTextValueDashed,
    SWidgetButtons,
    BProductExtraPricingList,
    BProductExtraPricingAdd,
    UTimeProgressBar,
    UDateInput,
    UCurrencyInput,
    UPriceInput,
  },
  emits: ["update:instance", "next", "tier-activity"],
  props: {
    modern: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    shop: {
      required: true,
      type: Object,
    },

    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },

    vendorProduct: {
      /*🟢 Add extra pricing to product<->vendor in the Product > Vendors tab🟢*/ required: false,
    },

    product: {
      required: false,
      type: Object,
    },

    variant: {
      // Used just in extra pricing! maybe we used it in other places
      required: false,
      type: Object,
    },

    customObject: {
      required: false,
      type: Object,
    },
    hasButtonNext: {
      required: false,
      type: Boolean,
      default: false,
    },
    transparent: {
      type: Boolean,
      default: false,
    },
    light: {
      type: Boolean,
      default: false,
    },

    externalActionButtons: {
      type: Boolean,
      default: false,
    },

    busy: {},

    //-----------Instance Product Price Update---------- (+++)
    instanceMode: {
      type: Boolean,
      default: false,
    },
    instanceOriginalProduct: {},
    instanceObject: {},
    instanceProductId: {},
    instanceVariantId: {}, // Inventory management mode
    instanceVariantPricing: {}, // Set for variant pricing (Independent from product)

    //---------------------------------------------------

    // ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀
    isMarketplace: {
      // Marketplace pricing in vendor tab!
      type: Boolean,
      default: false,
    },
  },

  data: () => ({
    summaryNow: Date.now(),
    summaryMounted: false,
    summaryTimer: null,
    scheduleHelp: false,
    savedSnapshot: "",
    tierActivity: false,
    PricingTypes: PricingTypes,
    pricing: PricingTypes.FIX.code,
    serviceDepositEnabled: false,
    serviceDeposit: null,
    serviceDepositType: "fixed",
    serviceDepositRefunds: { cancel: 100, no_show: 100 },
    bookingOutcome: "confirmed",
    savedServiceDeposit: null,

    price: 0,
    currency: null,
    commission: 0,
    discount: 0,

    dis_start: "",
    dis_end: "",
    created_at: "",

    price_label: null,

    has_discount_period: false,

    show_commission: false,
    show_price_label: false,

    //-----------Instance Product Price Update---------- (+++)
    variant_pricing: false,
    busy_update: false,
    //---------------------------------------------------

    type: ProductType.PHYSICAL.code,

    //---------------------------------------------------
    show_add_extra_price: false,
    selected_extra_price: null,

    random: 0, //Fix update issue!
  }),

  computed: {
    workspaceMode() {
      return this.modern && !this.instanceMode;
    },
    variantFormMode() {
      return this.workspaceMode && !!this.customObject;
    },
    workspaceBusy() {
      return !!this.busy || this.tierActivity || !!this.$refs.tierEditor?.busy;
    },
    tierEditorActive() {
      return this.show_add_extra_price || this.tierActivity;
    },
    hasUnsavedChanges() {
      return (
        this.workspaceMode && (this.serviceDepositChanged || this.savedSnapshot !== this.captureSnapshot())
      );
    },
    invalidWorkspaceDates() {
      return (
        this.has_discount_period &&
        !!this.dis_start &&
        !!this.dis_end &&
        new Date(this.dis_end) < new Date(this.dis_start)
      );
    },
    saveBlocked() {
      return (
        this.workspaceBusy || this.busy_update || this.show_add_extra_price ||
        (this.workspaceMode && (!this.active || this.calculatePrice < 0 || this.invalidWorkspaceDates || this.invalidServiceDeposit))
      );
    },
    savedPriceCurrency() {
      return this.savedSnapshot
        ? JSON.parse(this.savedSnapshot).currency
        : this.CURRENT_ITEM.currency;
    },
    workspaceTierProduct() {
      return { ...this.product, currency: this.tierBasePricing?.currency || this.product?.currency };
    },
    tierBasePricing() {
      if (this.vendorProduct) return this.vendorProduct;
      if (this.workspaceMode)
        return this.savedSnapshot ? JSON.parse(this.savedSnapshot) : this.CURRENT_ITEM;
      if (this.instanceVariantId && this.instanceVariantPricing)
        return this.variant || this.instanceObject || this.product;
      return this.instanceOriginalProduct || this.product;
    },
    tierVariant() {
      return this.variant?.id ? this.variant : this.instanceVariantId ? { id: this.instanceVariantId } : null;
    },
    discountPeriodStatus() {
      return this.summarySchedule?.state || 'unset';
    },
    summarySchedule() {
      if (!(this.discount > 0) || !this.has_discount_period) return null;
      const start = this.summaryTimestamp(this.dis_start), end = this.summaryTimestamp(this.dis_end);
      const created = this.summaryTimestamp(this.CURRENT_ITEM?.created_at);
      const invalid = (!!this.dis_start && start == null) || (!!this.dis_end && end == null) || (start != null && end != null && end < start);
      const state = invalid ? 'invalid' : end != null && end < this.summaryNow ? 'ended' : start != null && start > this.summaryNow ? 'scheduled' : start != null || end != null ? 'active' : 'unset';
      const target = state === 'scheduled' ? start : state === 'active' ? end : null;
      const origin = state === 'scheduled' ? created : start ?? created;
      const boundary = state === 'ended' ? end : target;
      const percent = !invalid && origin != null && boundary != null && boundary > origin && this.summaryNow >= origin
        ? Math.max(0, Math.min(100, ((this.summaryNow - origin) / (boundary - origin)) * 100)) : null;
      return { start, end, state, target, percent };
    },
    summaryClockEnabled() {
      return !!(this.summaryMounted && this.workspaceMode && this.active && this.summarySchedule && this.summarySchedule.state !== 'invalid' &&
        (this.summarySchedule.start > this.summaryNow || (this.summarySchedule.end != null && this.summarySchedule.end >= this.summaryNow)));
    },
    scheduleDigestLabel() {
      const schedule = this.summarySchedule;
      if (!schedule) return '';
      if (schedule.target == null) return this.$t('add_product.pricing.workspace.period_' + schedule.state);
      const seconds = Math.max(0, Math.ceil((schedule.target - this.summaryNow) / 1000));
      const [unit, scale] = seconds >= 86400 ? ['days', 86400] : seconds >= 3600 ? ['hours', 3600] : seconds >= 60 ? ['minutes', 60] : ['seconds', 1];
      const time = this.$t('add_product.pricing.workspace.schedule_' + unit, { count: this.formatSummaryNumber(Math.ceil(seconds / scale)) });
      return this.$t('add_product.pricing.workspace.' + (schedule.state === 'scheduled' ? 'schedule_starts_in' : 'schedule_ends_in'), { time });
    },
    scheduleTimeZone() {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    },
    quantitySummaryPath() {
      const tiers = (this.extra_pricings_to_show || []).map(item => ({ min: Number(item.min), net: Number(item.price || 0) + Number(item.commission || 0) - Number(item.discount || 0) }))
        .filter(item => Number.isFinite(item.min) && Number.isFinite(item.net)).sort((a, b) => a.min - b.min);
      if (!tiers.length) return '';
      const low = Math.min(...tiers.map(item => item.net)), high = Math.max(...tiers.map(item => item.net));
      const min = tiers[0].min, max = tiers[tiers.length - 1].min;
      const y = item => high === low ? 15 : 4 + ((high - item.net) / (high - low)) * 22;
      let path = `M3 ${y(tiers[0]).toFixed(2)}`;
      for (const item of tiers.slice(1)) path += ` H${(3 + ((item.min - min) / (max - min || 1)) * 52).toFixed(2)} V${y(item).toFixed(2)}`;
      return path + ' H61';
    },
    discountDigest() {
      if (!this.discount)
        return this.$t("add_product.pricing.workspace.no_discount");
      return `${this.formatWorkspaceAmount(this.discount)} · ${this.$t(this.has_discount_period ? "add_product.pricing.workspace.period_" + this.discountPeriodStatus : "add_product.pricing.workspace.no_date_limit")}`;
    },
    summaryHasCommission() {
      return Number.isFinite(Number(this.commission)) && Number(this.commission) !== 0;
    },
    summaryHasLabel() {
      return !!String(this.price_label || '').trim();
    },
    additionalDigest() {
      return `${this.summaryHasCommission ? this.$t("add_product.pricing.commission_input") + " " + this.formatWorkspaceAmount(this.commission) : this.$t("add_product.pricing.workspace.no_commission")} · ${this.summaryHasLabel ? this.price_label : this.$t("add_product.pricing.workspace.no_label")}`;
    },
    quantityDigest() {
      const tiers = this.extra_pricings_to_show || [];
      if (!tiers.length)
        return this.$t("add_product.pricing.workspace.no_tiers");
      const lowest = Math.min(
        ...tiers.map(
          (item) =>
            Number(item.price || 0) +
            Number(item.commission || 0) -
            Number(item.discount || 0),
        ),
      );
      return this.$t("add_product.pricing.workspace.tier_digest", {
        count: Math.min(...tiers.map((item) => item.min)),
        amount: this.formatWorkspaceAmount(lowest, this.savedPriceCurrency),
      });
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    CURRENT_ITEM() {
      return this.customObject ? this.customObject : this.product;
    },

    isVirtual() {
      return this.type === ProductType.VIRTUAL.code;
    },
    isPhysical() {
      return this.type === ProductType.PHYSICAL.code;
    },

    isFile() {
      return this.type === ProductType.FILE.code;
    },
    isService() {
      return this.type === ProductType.SERVICE.code;
    },
    isSubscription() {
      return (
        this.product && this.product.type === ProductType.SUBSCRIPTION.code
      );
    },

    available_pricing() {
      if (this.isService)
        return [
          PricingTypes.FIX,
          PricingTypes.AGREEMENT,
          PricingTypes.ESTIMATION,
        ];

      return [PricingTypes.FIX];
    },
    canSetServiceDeposit() {
      return this.workspaceMode && this.isService && !this.variantFormMode &&
        !this.isMarketplace && !this.IS_VENDOR_PANEL && !this.product.parent_id && !this.product.reselling &&
        !this.product.vendor_id && !this.product.connect_id;
    },
    servicePriceMethod() {
      return this.canSetServiceDeposit && this.serviceDepositEnabled ? "DEPOSIT" : this.pricing;
    },
    serviceDepositPayload() {
      if (this.servicePriceMethod !== "DEPOSIT") return { service_deposit: null };
      return {
        service_deposit: this.serviceDeposit,
        service_deposit_type: this.serviceDepositType,
        service_deposit_cancel_refund: this.serviceDepositRefunds.cancel,
        service_deposit_no_show_refund: this.serviceDepositRefunds.no_show,
      };
    },
    serviceDepositChanged() {
      return this.canSetServiceDeposit && Object.entries(this.serviceDepositPayload)
        .some(([key, value]) => value !== this.savedServiceDeposit?.[key]);
    },
    invalidDepositValue() {
      if (this.servicePriceMethod !== "DEPOSIT") return false;
      const value = this.serviceDeposit;
      if (!Number.isFinite(value) || value <= 0 || this.currentUnitPrice === null) return true;
      if (this.serviceDepositType === "percent") {
        if (value >= 100 || Number(value.toFixed(2)) !== value) return true;
        const amount = this.percentAmount(this.calculatePrice, value);
        return amount <= 0 || amount >= this.calculatePrice;
      }
      return value >= this.calculatePrice || Number(value.toFixed(this.currency.floats)) !== value;
    },
    invalidDepositRefunds() {
      return this.servicePriceMethod === "DEPOSIT" && Object.values(this.serviceDepositRefunds).some(this.invalidRefundRate);
    },
    invalidServiceDeposit() {
      return this.invalidDepositValue || this.invalidDepositRefunds;
    },
    serviceDepositAmount() {
      if (this.servicePriceMethod !== "DEPOSIT" || this.invalidDepositValue) return null;
      return this.serviceDepositType === "percent"
        ? this.percentAmount(this.currentUnitPrice, this.serviceDeposit) : this.serviceDeposit;
    },
    serviceFlow() {
      const text = (key, values = {}) => this.$t("add_product.pricing.workspace.service." + key, values);
      // An invalid draft has no amount. Never show it as a zero payment or refund.
      const step = (id: string, amount?: number | null, label = text(id)) => ({
        id, label, icon: "",
        description: text(id === "refund" ? "refund_help_step" : id + "_help"),
        isAmount: amount != null,
        caption: amount === undefined
          ? text(id + "_caption")
          : amount === null ? "" : this.formatWorkspaceAmount(amount),
        outcome: null,
      });
      const method = this.servicePriceMethod;
      let nodes;
      if (method === "DEPOSIT") {
        const deposit = this.serviceDepositAmount;
        nodes = [step("deposit", deposit)];
        if (this.bookingOutcome === "confirmed") {
          nodes.push(step("confirm"), step("balance", deposit == null ? null : this.currentUnitPrice - deposit));
        } else {
          const rate = this.serviceDepositRefunds[this.bookingOutcome];
          const label = this.invalidRefundRate(rate) || !rate
            ? text("refund")
            : text("refund_rate", { rate: this.formatSummaryNumber(rate) });
          nodes.push(step(this.bookingOutcome), step("refund", this.depositRefundAmount(rate), label));
        }
      } else if (method === PricingTypes.FIX.code) {
        nodes = [step("order"), step("full", this.currentUnitPrice), step("provide")];
      } else {
        nodes = [step("request"), step(method === PricingTypes.AGREEMENT.code ? "agree" : "estimate"), step("bills")];
      }
      return {
        type: "flow",
        title: this.$t("add_product.pricing.workspace.pricing_method"),
        description: text(method),
        animated: true,
        nodes,
        edges: nodes.slice(1).map((node, i) => ({ from: nodes[i].id, to: node.id, label: "" })),
      };
    },

    currencyObject() {
      return this.currency;
    },

    previewAmounts() {
      // Older drafts can carry numeric strings. Give the price helper numeric workspace amounts.
      const amount = value => this.workspaceMode ? Number(value ?? 0) : value;
      return {
        price: amount(this.price),
        currency: this.currency?.code,
        commission: amount(this.commission),
        discount: amount(this.discount),
      };
    },
    calculatePrice() {
      return this.previewPriceForDiscount(this.previewAmounts.discount);
    },
    currentUnitPrice() {
      if (!this.workspaceMode || this.isMarketplace || this.isSubscription ||
          (!this.variantFormMode && this.pricing !== PricingTypes.FIX.code)) return null;

      const amounts = [this.price, this.commission ?? 0, this.discount ?? 0];
      if (!this.currency?.code || String(this.price ?? "").trim() === "" ||
          amounts.some(value => !Number.isFinite(Number(value)) || Number(value) < 0)) return null;
      if (this.invalidWorkspaceDates || this.discountPeriodStatus === "invalid") return null;

      const configured = this.calculatePrice;
      if (typeof configured !== "number" || !Number.isFinite(configured) || configured < 0) return null;
      if (this.discountPeriodStatus !== "scheduled" && this.discountPeriodStatus !== "ended") return configured;

      const withoutDiscount = this.previewPriceForDiscount(0);
      return typeof withoutDiscount === "number" && Number.isFinite(withoutDiscount) && withoutDiscount >= 0
        ? withoutDiscount
        : null;
    },
    showCurrentUnitPrice() {
      return this.currentUnitPrice !== null;
    },
    discount_percent() {
      try {
        return PriceHelper.discountProductPercent(
          this.shop,
          this.previewAmounts,
          null,
        );
      } catch (e) {
        console.error("Discount", e);
        return "🚨";
      }
    },

    currencies() {
      let out = [];
      for (let key in Currency) {
        let item = Currency[key];
        if (item.enable) out.push(item);
      }
      return out;
    },

    // 🌸 Extra pricing 🌸
    extra_pricings() {
      const random = this.random; //Fix update issue!
      return (
        this.product ? this.product : this.customObject
      ).extra_pricings?.sortByKey("min", true);
    },
    extra_pricings_to_show() {
      // A new variant has no tier scope until the parent has created it.
      if (this.variantFormMode && !this.variant?.id) return [];
      const variant_id = this.instanceVariantId
        ? this.instanceVariantId /*Inventory management mode*/
        : this.variant?.id; // For a variant
      const vendor_id = this.vendor?.id; // In vendor panel
      return this.extra_pricings
        ?.filter((x) =>
          variant_id ? x.variant_id === variant_id : !x.variant_id,
        ) // Just for current variant! null: added for variant
        .filter((x) => (vendor_id ? x.vendor_id === vendor_id : !x.vendor_id)); // Just for current vendor - null: added by marketplace owner in the product pricing page
    },

    subtitle() {
      return this.isMarketplace
        ? this.$t("add_product.pricing.subtitle.marketplace")
        : this.isSubscription
          ? this.$t("add_product.pricing.subtitle.subscription")
          : this.isService
            ? this.$t("add_product.pricing.subtitle.service")
            : this.isFile
              ? this.$t("add_product.pricing.subtitle.file")
              : this.$t("add_product.pricing.subtitle.default");
    },
  },

  watch: {
    tierEditorActive(value) {
      this.$emit("tier-activity", value);
    },
    summaryClockEnabled(enabled) {
      clearInterval(this.summaryTimer);
      this.summaryTimer = null;
      if (enabled) this.summaryTimer = setInterval(() => { this.summaryNow = Date.now(); }, 1000);
    },
    active(value) {
      if (this.workspaceMode) this.summaryNow = Date.now();
      if (!value) this.scheduleHelp = false;
      if (this.workspaceMode && !value && !this.workspaceBusy)
        this.show_add_extra_price = false;
    },
    "product.id"() {
      this.scheduleHelp = false;
      if (this.workspaceMode) {
        this.show_add_extra_price = false;
        this.selected_extra_price = null;
        this.markSaved();
      }
    },
    variant_pricing(val) {
      if (!val) this.setSameAsProduct();
    },

    discount(value) {
      if (!(value > 0)) this.scheduleHelp = false;
      this.refreshSummaryTime();
    },
    dis_start: "refreshSummaryTime",
    dis_end: "refreshSummaryTime",
    has_discount_period(value) {
      if (!value) this.scheduleHelp = false;
      this.refreshSummaryTime();
      if (this.workspaceMode && this.workspaceBusy) return;
      if (!value) {
        this.dis_start = null;
        this.dis_end = null;

        this.setValue("dis_start", null);
        this.setValue("dis_end", null);
      }
    },
  },
  mounted() {
    this.summaryNow = Date.now();
    this.summaryMounted = true;
  },
  beforeUnmount() {
    if (this.tierEditorActive) this.$emit("tier-activity", false);
    this.summaryMounted = false;
    clearInterval(this.summaryTimer);
    this.summaryTimer = null;
  },
  created() {
    this.type = this.customObject?.type
      ? this.customObject.type
      : this.product.type;

    this.pricing = this.customObject
      ? this.customObject.pricing
      : this.product.pricing;

    this.price = this.customObject
      ? this.customObject.price
      : this.product.price;
    this.currency = this.GetCurrency(this.CURRENT_ITEM.currency);
    if (!this.currency) this.currency = this.GetUserSelectedCurrency(); // Only for BUG situation!

    this.commission = this.customObject
      ? this.customObject.commission
      : this.product.commission;
    this.discount = this.customObject
      ? this.customObject.discount
      : this.product.discount;

    // Convert UTC to local time for picker!
    this.dis_start = this.customObject
      ? this.customObject.dis_start
      : this.product.dis_start;
    this.dis_end = this.customObject
      ? this.customObject.dis_end
      : this.product.dis_end;

    this.created_at = this.customObject
      ? this.customObject.created_at
      : this.product.created_at;

    this.has_discount_period = this.dis_start != null || this.dis_end != null;

    this.price_label = this.customObject
      ? this.customObject.price_label
      : this.product.price_label;

    //-----------Instance Product Price Update---------- (+++)
    if (this.instanceMode) {
      this.variant_pricing = this.instanceVariantPricing;
    }
    if (this.workspaceMode) this.markSaved();
  },

  methods: {
    // Use the renderer’s measured anchors so wrapping and RTL keep the direction of travel.
    serviceConnectors(boxes) {
      const links = [];
      for (const edge of this.serviceFlow.edges) {
        const from = boxes[edge.from], to = boxes[edge.to];
        if (!from?.anchor || !to?.anchor) return [];
        const a = from.anchor, b = to.anchor;
        // The illustration's platform sits at 60% of the anchor height.
        if (to.y >= from.y + from.h - 1) {
          const x = a.x + a.w / 2, y = a.y + a.h;
          const endX = b.x + b.w / 2, endY = b.y - 4;
          const middle = (y + endY) / 2;
          const run = Math.min(16, (endY - y) * 0.2);
          links.push({
            x, y,
            path: `M${x} ${y} v${run} C${x} ${middle} ${endX} ${middle} ${endX} ${endY - run} V${endY}`,
            tip: `M${endX - 4} ${endY - 5} l4 5 4 -5`,
          });
        } else {
          const dir = b.x > a.x ? 1 : -1;
          const x = dir > 0 ? a.x + a.w : a.x, y = a.y + a.h * 0.6;
          const endX = dir > 0 ? b.x - 4 : b.x + b.w + 4, endY = b.y + b.h * 0.6;
          const middle = (x + endX) / 2;
          const run = dir * Math.min(16, Math.abs(endX - x) * 0.2);
          links.push({
            x, y,
            path: `M${x} ${y} h${run} C${middle} ${y} ${middle} ${endY} ${endX - run} ${endY} H${endX}`,
            tip: `M${endX - dir * 5} ${endY - 4} l${dir * 5} 4 ${-dir * 5} 4`,
          });
        }
      }
      return links;
    },
    percentAmount(amount, rate) {
      // Calculate in minor units so half a cent rounds up, e.g. 50% of $9.95.
      const factor = 10 ** this.currency.floats;
      const units = Math.round(amount * factor);
      return Math.round(units * Math.round(rate * 100) / 10000) / factor;
    },
    invalidRefundRate(rate) {
      return !Number.isInteger(rate) || rate < 0 || rate > 100;
    },
    depositRefundAmount(rate) {
      if (this.invalidRefundRate(rate) || this.serviceDepositAmount === null) return null;
      return this.percentAmount(this.serviceDepositAmount, rate);
    },
    refundPreview(rate) {
      const amount = this.depositRefundAmount(rate);
      if (amount === null) return "";
      return this.$t("add_product.pricing.workspace.service.refund_preview", {
        amount: this.formatWorkspaceAmount(amount),
      });
    },
    selectServiceMethod(method) {
      if (this.workspaceBusy || !method) return;
      // A deposit splits a fixed price. It is never a separate pricing code on the product.
      const deposit = method === "DEPOSIT";
      if (deposit && !this.canSetServiceDeposit) return;
      this.bookingOutcome = "confirmed";
      this.serviceDepositEnabled = deposit;
      if (deposit && this.serviceDeposit == null) this.serviceDeposit = 0;
      this.pricing = deposit ? PricingTypes.FIX.code : method;
      this.setValue("pricing", this.pricing);
    },
    previewPriceForDiscount(discount) {
      try {
        return PriceHelper.priceProductByCurrency(
          this.shop,
          { ...this.previewAmounts, discount },
          null,
          this.currency?.code,
        );
      } catch (e) {
        console.error("Price", e);
        return "🚨";
      }
    },
    refreshSummaryTime() {
      if (this.workspaceMode) this.summaryNow = Date.now();
    },
    dismissScheduleHelp(event) {
      if (!this.scheduleHelp) return;
      event.preventDefault();
      event.stopPropagation();
      this.scheduleHelp = false;
    },
    formatSummaryNumber(value) {
      return Number(value).toLocaleString(this.$vuetify?.locale?.isRtl ? 'fa-IR' : 'en-US');
    },
    summaryTimestamp(value) {
      const time = DateConverter.convertToLocalTime(value)?.getTime();
      return Number.isFinite(time) ? time : null;
    },
    scheduleDateLabel(value, emptyKey) {
      if (!value) return this.$t('add_product.pricing.workspace.' + emptyKey);
      const time = this.summaryTimestamp(value);
      return time == null ? this.$t('add_product.pricing.workspace.period_invalid') : DateConverter.GetLocalTimeString(new Date(time));
    },
    captureSnapshot() {
      return JSON.stringify({
        pricing: this.pricing,
        price: this.price,
        currency: this.currency?.code,
        commission: this.commission,
        discount: this.discount,
        dis_start: this.dis_start,
        dis_end: this.dis_end,
        price_label: this.price_label,
      });
    },
    applyWorkspaceTuple(item) {
      this.pricing = item.pricing || PricingTypes.FIX.code;
      this.price = item.price;
      this.currency =
        this.GetCurrency(item.currency) || this.GetUserSelectedCurrency();
      this.commission = item.commission;
      this.discount = item.discount;
      this.dis_start = item.dis_start;
      this.dis_end = item.dis_end;
      this.price_label = item.price_label;
      this.has_discount_period = item.dis_start != null || item.dis_end != null;
    },
    restoreServiceDeposit(values) {
      this.bookingOutcome = "confirmed";
      this.serviceDepositEnabled = values?.service_deposit != null;
      this.serviceDeposit = values?.service_deposit ?? null;
      this.serviceDepositType = values?.service_deposit_type ?? "fixed";
      this.serviceDepositRefunds = {
        cancel: values?.service_deposit_cancel_refund ?? 100,
        no_show: values?.service_deposit_no_show_refund ?? 100,
      };
    },
    markSaved() {
      if (!this.workspaceMode) return;
      this.applyWorkspaceTuple(this.CURRENT_ITEM);
      this.restoreServiceDeposit(this.canSetServiceDeposit && this.pricing === PricingTypes.FIX.code ? this.product.outputs : null);
      this.savedServiceDeposit = this.serviceDepositPayload;
      this.savedSnapshot = this.captureSnapshot();
    },
    discardChanges() {
      if (
        !this.workspaceMode ||
        this.workspaceBusy ||
        this.show_add_extra_price ||
        !this.savedSnapshot
      )
        return;
      const saved = JSON.parse(this.savedSnapshot);
      Object.assign(this.CURRENT_ITEM, saved);
      this.applyWorkspaceTuple(saved);
      this.restoreServiceDeposit(this.savedServiceDeposit);
    },
    prepareSave() {
      return (
        !this.saveBlocked &&
        !this.$refs.workspaceStartDate?.dialog &&
        !this.$refs.workspaceEndDate?.dialog
      );
    },
    submit() {
      if (this.prepareSave()) this.$emit("next");
    },
    formatWorkspaceAmount(value, code = this.currency?.code) {
      const currency = Currency[code];
      return `${Number(value || 0).toLocaleString(this.$vuetify?.locale?.isRtl ? "fa-IR" : "en-US", { minimumFractionDigits: currency?.floats || 0, maximumFractionDigits: currency?.floats || 0 })} ${code || ""}`;
    },
    setValue(key, value) {
      if (this.variantFormMode && key === "currency" && value !== this.product.currency) {
        this.currency = this.GetCurrency(this.product.currency);
        return;
      }
      if (this.workspaceMode && this.workspaceBusy) {
        this.applyWorkspaceTuple(this.CURRENT_ITEM);
        return;
      }
      //   console.log('setValue',key,value)
      if (this.customObject) this.customObject[key] = value;
      else this.product[key] = value;
    },

    setSameAsProduct() {
      if (!this.instanceMode) return;

      this.price = this.instanceOriginalProduct.price;
      this.currency = Currency[this.instanceOriginalProduct.currency];
      this.commission = this.instanceOriginalProduct.commission;
      this.discount = this.instanceOriginalProduct.discount;
      this.dis_start = this.instanceOriginalProduct.dis_start;
      this.dis_end = this.instanceOriginalProduct.dis_end;
      this.has_discount_period = !!(this.dis_start || this.dis_end);
      this.price_label = this.instanceOriginalProduct.price_label;

      // console.log('setSameAsProduct',this.instanceOriginalProduct)
    },

    /**
     * Important: Do not change the method name! It's used externally.
     */
    setProductPrice() {
      if (!this.instanceMode || this.saveBlocked) return;

      this.busy_update = true;

      let pricing = null;
      if (this.instanceVariantId) {
        pricing = this.variant_pricing; // Set for variant pricing (Independent from product)
      } else {
        pricing = this.pricing;
      }

      const params = {
        price: this.price,
        currency: this.currency.code,
        commission: this.commission,
        discount: this.discount,
        dis_start: this.dis_start,
        dis_end: this.dis_end,
        price_label: this.price_label,

        pricing: pricing,
      };

      return axios
        .put(
          window.API.PUT_EDIT_PRODUCT_PRICE(
            this.shop.id,
            this.instanceProductId,
            this.instanceVariantId,
          ),
          params,
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.$emit("update:instance", params);
            NotificationService.showSuccessAlert(
              null,
              "The product price updated.",
            );

            //----------------------------------------------

            // Update instance object:
            this.instanceObject.pricing = params.pricing;
            this.instanceObject.price = params.price;
            this.instanceObject.currency = params.currency;
            this.instanceObject.commission = params.commission;
            this.instanceObject.discount = params.discount;
            this.instanceObject.dis_start = params.dis_start;
            this.instanceObject.dis_end = params.dis_end;
            this.instanceObject.price_label = params.price_label;

            // Update for product:
            if (this.instanceObject.product) {
              Object.assign(this.instanceOriginalProduct, data.product);
            }

            // Update for variant:
            if (this.instanceObject.product.variant) {
              Object.assign(this.instanceObject.variant, data.variant);
            }

            //----------------------------------------------
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_update = false;
        });
    },

    //━━━━━━━━━━━━━━━━━━━━━ 🌸 extra pricing 🌸 ━━━━━━━━━━━━━━━━━━━━━
    showAddExtraPrice() {
      if (this.variantFormMode && !this.variant?.id) return;
      if (
        this.workspaceBusy || this.busy_update || this.show_add_extra_price ||
        (this.extra_pricings_to_show?.length || 0) >= 10
      )
        return;
      const max_minimum_quantity = this.extra_pricings_to_show?.maxByKey("min");
      this.selected_extra_price = {
        min: (max_minimum_quantity?.min ? max_minimum_quantity.min : 1) * 10,
        price: this.CURRENT_ITEM.price,
        commission: this.CURRENT_ITEM.commission,
        discount: this.CURRENT_ITEM.discount,
        dis_start: this.CURRENT_ITEM.dis_start,
        dis_end: this.CURRENT_ITEM.dis_end,
      };
      this.show_add_extra_price = true;
    },
    showEditExtraPricing(extra_price) {
      if (this.variantFormMode && !this.variant?.id) return;
      if (this.workspaceBusy || this.busy_update || this.show_add_extra_price) return;
      this.selected_extra_price = extra_price;
      this.show_add_extra_price = true;
    },

    onSaveTier(tier) {
      this.product.extra_pricings ??= [];
      this.AddOrUpdateItemByID(this.product.extra_pricings, tier);
      this.forceupdate();
    },

    onDeleteTier(id) {
      this.DeleteItemByID(this.product.extra_pricings, id);
      this.forceupdate();
    },

    forceupdate() {
      this.random = Math.random();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-edit-price__schedule-help {
  display: grid; gap: 10px; margin: 0; font-size: 13px; line-height: 21px;
  dt { margin: 0 0 2px; color: rgba(var(--v-theme-on-surface), .66); font-size: 12px; line-height: 19px; }
  dd { margin: 0; overflow-wrap: anywhere; }
}
.b-product-edit-price__schedule-zone { display: block; margin-block-start: 8px; color: rgba(var(--v-theme-on-surface), .66); font-size: 12px; line-height: 19px; }
.b-product-edit-price--modern :deep(.v-list-subheader__text) {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

.price-input-form {
  color: white;
  font-weight: 400;
  background-image: linear-gradient(-60deg, #00796b 0%, #009688 100%);

  border-style: solid;
  padding: 8px;
  border-radius: 24px;
  border-width: 0px;
  border-color: #5271c4;

  &.-transparent {
    background: transparent;
  }

  &.light {
    color: #222;
  }
}

.discount-date-picker {
  transition: 0.3s all ease-out;
  background-color: white;
  border-radius: 24px;
  margin-top: 12px;
  padding: 8px;
}

.price-input {
  max-width: 420px;
  margin: 12px auto;
}

.b-product-edit-price--modern {
  width: 100%;
  max-width: 760px;
  margin-inline: auto;
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;

  .sd-modern-widget {
    width: 100%;
    max-width: 100%;
    padding: 20px;
    border-radius: 18px;
  }

  .price-input-form {
    color: inherit;
    background-color: rgb(var(--v-theme-surface)) !important;
    background-image: none;
  }

  .price-input {
    max-width: 100%;
    margin: 0;
  }

  h2,
  h3 {
    font-weight: 500;
  }
  h2 {
    font-size: 16px;
    line-height: 24px;
  }
  h3 {
    font-size: 13px;
    line-height: 20px;
  }
  p {
    margin: 0;
  }

  :deep(.sd-modern-form-header h2) {
    font-size: 16px !important;
    font-weight: 500;
    line-height: 24px;
  }
  :deep(.sd-modern-form-header .--icon) {
    font-size: 20px !important;
  }
  :deep(.v-list-subheader) {
    min-height: 0;
    height: auto;
    padding: 0;
    margin-block-end: 16px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
  }
  :deep(.sd-modern-underlined-field .v-field__input),
  :deep(.sd-modern-underlined-field .v-field__input > input),
  :deep(.sd-modern-underlined-field .v-select__selection-text) {
    font-family: inherit;
    font-size: 16px !important;
    font-weight: 400 !important;
    line-height: 24px;
  }
  :deep(.sd-modern-underlined-field .v-field-label) {
    font-size: 13px !important;
    font-weight: 400 !important;
    line-height: 20px;
  }
  :deep(.sd-modern-underlined-field .v-messages__message) {
    line-height: 19px;
  }

  .b-product-edit-price__scope {
    margin-block-end: 20px;
  }
  .b-product-edit-price__scope > h2 {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-edit-price__scope p,
  .b-product-edit-price__group-heading p,
  .b-product-edit-price__quantity p {
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
  }
  .b-product-edit-price__scope-options {
    width: fit-content;
    max-width: 100%;
    gap: 4px;
    padding: 5px;
    margin: 8px 0;
    overflow: visible;
  }
  .b-product-edit-price__scope-options .selection-box {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 36px;
    padding: 8px 16px;
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    color: inherit;
    background: transparent;
    border-radius: 24px !important;
    box-shadow: none;
  }
  .b-product-edit-price__scope-options .selection-box.selected {
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
  }
  .selection-box:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }

  .b-product-edit-price__body {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(165px, 0.9fr);
    gap: 24px;
    align-items: start;
  }
  .b-product-edit-price__receipt {
    grid-column: 2;
    grid-row: 1;
    min-width: 0;
  }
  .b-product-edit-price__fields {
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
  }
  .b-product-edit-price__base-fields,
  .b-product-edit-price__date-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
  }
  .b-product-edit-price__receipt h3 {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 19px;
  }
  .b-product-edit-price__receipt-total {
    display: block;
    margin-block: 6px 12px;
    font-size: 28px;
    font-weight: 500;
    line-height: 36px;
  }
  .b-product-edit-price__receipt-label {
    display: block;
    overflow-wrap: anywhere;
  }
  .b-product-edit-price__receipt-lines {
    font-size: 12px;
    line-height: 19px;
  }
  .b-product-edit-price__receipt-note {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin-block-start: 12px;
    font-size: 12px;
    line-height: 19px;
  }
  .b-product-edit-price__receipt-note .v-icon {
    margin-block-start: 2px;
  }
  .b-product-edit-price__group-heading {
    margin-block: 20px 8px;
  }
  .b-product-edit-price__fields > .price-input {
    margin-block-start: 12px;
  }
  .b-product-edit-price__fields .small {
    font-size: 12px;
    line-height: 19px;
  }
  .b-product-edit-price__label {
    margin-block-start: 12px;
  }
  :deep(.v-expansion-panel-title) {
    min-height: 44px;
    padding: 12px;
    font-size: 13px;
    line-height: 20px;
  }
  :deep(.v-expansion-panel-text__wrapper) {
    padding: 0 12px 12px;
  }
  .b-product-edit-price__date-fields {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  @media (max-width: 600px) {
    .sd-modern-widget {
      padding: 18px;
    }
    .b-product-edit-price__body {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
    }
    .b-product-edit-price__receipt,
    .b-product-edit-price__fields {
      grid-column: 1;
      grid-row: auto;
    }
    .b-product-edit-price__base-fields {
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
    }
  }
  @media (max-width: 799px), (pointer: coarse) {
    .b-product-edit-price__scope-options .selection-box {
      min-height: 44px;
    }
  }
}
.b-product-edit-price__quantity {
  margin-block-start: 20px;
}
.b-product-edit-price__quantity-heading {
  margin-block-end: 14px;
  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 16px;
  }
  p {
    margin: 4px 0 0;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .68));
    font-size: 13px;
  }
}
.b-product-edit-price--modern.b-product-edit-price--workspace {
  max-width: 760px;
  width: 100%;
  margin-inline: auto;
  font-size: 13px;
  line-height: 20px;
  .sd-modern-widget {
    padding: 23px;
    border-radius: 16px;
    margin-block: 0 16px;
  }
  .b-product-edit-price__workspace-heading {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-block-end: 18px;
  }
  .b-product-edit-price__workspace-heading > svg {
    color: var(--sd-modern-muted);
    margin-block-start: 3px;
  }
  .b-product-edit-price__workspace-heading > div {
    flex: 1;
    min-width: 0;
  }
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    line-height: 24px;
  }
  .b-product-edit-price__workspace-heading p,
  .b-product-edit-price__workspace-subtitle p {
    margin: 5px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
  }
  .b-product-edit-price__workspace-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(208px, 1fr);
    align-items: start;
    gap: 18px;
  }
  .b-product-edit-price__workspace-fields {
    min-width: 0;

    > .b-product-edit-price__workspace-grid {
      // Keep each outline at its native height when help text wraps.
      align-items: start;
    }
  }
  .b-product-edit-price__workspace-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  .b-product-edit-price__workspace-grid > * {
    min-width: 0;
  }
  .b-product-edit-price__workspace-field {
    :deep(.v-field) {
      border-radius: 8px;
    }
    :deep(.v-field__input),
    :deep(.v-text-field__suffix) {
      font-size: 14px;
    }
    :deep(.v-messages),
    :deep(.v-counter) {
      font-size: 12px;
      line-height: 18px;
    }
  }
  .b-product-edit-price__deposit {
    margin-block-start: 18px;
    .sd-modern-subtitle { font-size: 12px; line-height: 18px; margin-block-end: 0; }
  }
  .b-product-edit-price__deposit-amount {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 10px;
    .sd-modern-segmented { margin-block-start: 2px; }
    .sd-modern-segmented > .v-btn { min-width: 44px; }
  }
  .b-product-edit-price__refunds {
    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      min-height: 44px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      &::-webkit-details-marker { display: none; }
      svg { flex: none; }
    }
    &[open] summary svg { transform: rotate(180deg); }
    .b-product-edit-price__workspace-grid { align-items: start; padding-block-start: 6px; }
  }
  .b-product-edit-price__workspace-note {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin: 14px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
    svg {
      margin-block-start: 2px;
    }
  }
  .b-product-edit-price__workspace-receipt {
    min-width: 0;
    padding: 13px 15px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: var(--sd-modern-inset);
  }
  .b-product-edit-price__workspace-receipt-label {
    margin: 0;
    font-size: 12px;
    line-height: 19px;
    color: var(--sd-modern-muted);
  }
  .b-product-edit-price__workspace-total {
    display: block;
    margin-block: 6px 0;
    font-size: 29px;
    font-weight: 500;
    line-height: 38px;
    letter-spacing: -0.8px;
    overflow-wrap: anywhere;
  }
  .b-product-edit-price__workspace-total :deep(.small) {
    font-size: inherit !important;
    line-height: inherit;
  }
  .b-product-edit-price__workspace-price-label {
    margin: 4px 0 0;
    font-size: 12px;
    line-height: 19px;
    overflow-wrap: anywhere;
  }
  .b-product-edit-price__workspace-lines {
    display: grid;
    gap: 6px;
    margin: 12px 0 0;
    div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 3px 12px;
      font-size: 12px;
      line-height: 19px;
    }
    dt {
      color: var(--sd-modern-muted);
    }
    dd {
      margin: 0;
      min-width: 0;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }
    .b-product-edit-price__workspace-current-price {
      padding-block-start: 8px;
      margin-block-start: 2px;
      border-block-start: 1px solid var(--sd-modern-border);

      dt, dd {
        color: inherit;
        font-weight: 600;
      }
    }
  }
  .b-product-edit-price__workspace-period-state {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 10px 0 0;
    font-size: 11px;
    line-height: 18px;
  }
  .b-product-edit-price__workspace-receipt-help {
    margin: 5px 0 0;
    font-size: 11px;
    line-height: 18px;
    color: var(--sd-modern-muted);
  }
  .b-product-edit-price__workspace-disclosure {
    padding: 0;
  }
  .sd-modern-disclosure__summary {
    box-sizing: border-box;
    min-height: 84px;
    padding: 19px 23px;
    gap: 12px;
  }
  .sd-modern-disclosure__summary > svg {
    flex-shrink: 0;
    color: var(--sd-modern-muted);
  }
  .b-product-edit-price__workspace-summary {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    gap: 4px;
  }
  .b-product-edit-price__workspace-summary > span {
    font-size: 14px;
    font-weight: 500;
    line-height: 21px;
  }
  .b-product-edit-price__workspace-summary > small {
    font-size: 12px;
    line-height: 18px;
    color: var(--sd-modern-muted);
    overflow-wrap: anywhere;
  }
  .b-product-edit-price__digest-summary {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) auto 16px;
    align-items: center;
    > svg:first-child { align-self: start; margin-block-start: 3px; }
    > svg:last-child { grid-column: 4; grid-row: 1; }
  }
  .b-product-edit-price__workspace-summary > .b-product-edit-price__digest-title { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
  .b-product-edit-price__discount-badge {
    display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 3px;
    color: rgb(var(--v-theme-on-surface)); background: var(--sd-modern-inset);
    font-size: 12px; font-weight: 500; line-height: 18px; white-space: nowrap;
  }
  .b-product-edit-price__schedule-digest {
    display: flex; flex-direction: column; justify-content: center; gap: 6px;
    width: 138px; min-width: 0; padding: 6px 0; background: transparent; border: 0;
    color: var(--sd-modern-muted); font: inherit; font-size: 11px; line-height: 18px; text-align: start;
    cursor: pointer;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 4px; border-radius: 3px; }
  }
  .b-product-edit-price__schedule-track { flex: none; width: 100%; }
  .b-product-edit-price__schedule-marker {
    display: block; position: relative; width: 100%; height: 4px; border-radius: 3px; background: var(--sd-modern-inset);
    > span { position: absolute; inset-inline-end: 0; inset-block: -1px; width: 2px; border-radius: 1px; background: var(--sd-modern-muted); }
  }
  .b-product-edit-price__details-mini { display: flex; align-items: center; gap: 6px; color: var(--sd-modern-muted); }
  .b-product-edit-price__quantity-digest { display: flex; align-items: center; gap: 9px; }
  .b-product-edit-price__quantity-mini { display: block; flex-shrink: 0; width: 64px; height: 30px; color: var(--sd-modern-muted); }
  details[open] > summary .b-product-edit-price__summary-visual { display: none; }
  @media (max-width: 600px) {
    .b-product-edit-price__digest-summary { grid-template-columns: 20px minmax(0, 1fr) 16px; gap: 8px 12px; > svg:last-child { grid-column: 3; } }
    .b-product-edit-price__summary-visual, .b-product-edit-price__quantity-digest { grid-column: 2; grid-row: 2; }
    .b-product-edit-price__schedule-digest { width: min(180px, 100%); min-height: 44px; padding-block: 0; }
    .b-product-edit-price__details-mini { min-height: 25px; }
    .b-product-edit-price__quantity-digest { justify-content: space-between; }
  }
  @media (pointer: coarse) { .b-product-edit-price__schedule-digest { min-height: 44px; } }
  @media (prefers-reduced-motion: reduce) { .b-product-edit-price__schedule-track :deep(.v-progress-linear__determinate) { transition: none; } }
  details[open] > summary {
    min-height: 69px;
    padding-block-end: 12px;
    .b-product-edit-price__workspace-summary > span {
      font-size: 16px;
      line-height: 24px;
    }
    .b-product-edit-price__workspace-summary > small {
      display: none;
    }
    > svg:last-child {
      transform: rotate(180deg);
    }
  }
  .b-product-edit-price__workspace-disclosure-body {
    box-sizing: border-box;
    padding: 0 23px 23px;
  }
  .b-product-edit-price__workspace-subtitle {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-block-end: 20px;
    p {
      flex: 1;
      min-width: 0;
      margin: 0;
    }
  }
  .b-product-edit-price__workspace-discount-card,
  .b-product-edit-price__workspace-details-card {
    .b-product-edit-price__workspace-subtitle {
      margin-block-end: 14px;
    }
  }
  .b-product-edit-price__workspace-discount {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }
  .b-product-edit-price__workspace-discount-share {
    display: grid;
    gap: 5px;
    min-width: 0;

    p {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 3px 8px;
      margin: 0;
    }
    strong {
      font-size: 17px;
      font-weight: 500;
      line-height: 24px;
    }
    span {
      font-size: 11px;
      line-height: 18px;
      color: var(--sd-modern-muted);
    }
  }
  .b-product-edit-price__workspace-schedule {
    margin-block-start: 16px;
    padding-block-start: 10px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  .b-product-edit-price__workspace-schedule-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .b-product-edit-price__workspace-schedule-state {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 12px;
    line-height: 18px;
  }
  .b-product-edit-price__workspace-dates {
    margin-block: 12px;
  }
  .b-product-edit-price__workspace-date-help {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 19px;
    color: var(--sd-modern-muted);
  }
  .b-product-edit-price__workspace-error {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-block: 17px 0;
    font-size: 13px;
    line-height: 21px;
    > svg {
      flex-shrink: 0;
      margin-block-start: 2px;
    }
  }
  .b-product-edit-price__workspace-count {
    font-size: 11px;
    line-height: 18px;
    white-space: nowrap;
    color: var(--sd-modern-muted);
  }
  .b-product-edit-price__workspace-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding-block: 4px 9px;
    > div:first-child {
      min-width: 0;
    }
    p {
      display: flex;
      align-items: center;
      gap: 7px;
      margin: 0;
      font-size: 12px;
      line-height: 19px;
    }
    small {
      display: block;
      margin-block-start: 3px;
      font-size: 11px;
      line-height: 18px;
      color: var(--sd-modern-muted);
    }
  }
  .b-product-edit-price__workspace-actions {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-shrink: 0;
    > .v-btn {
      white-space: nowrap;
    }
  }
  .b-product-edit-price__workspace-notice {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    > svg {
      color: var(--sd-modern-muted);
      flex-shrink: 0;
      margin-block-start: 3px;
    }
    > div {
      flex: 1;
      min-width: 0;
    }
    h2 {
      font-size: 14px;
      line-height: 21px;
    }
    p {
      margin: 5px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 19px;
    }
  }
  .b-product-edit-price__workspace-service {
    margin-block-end: 26px;
    h3 {
      margin: 0 0 10px;
      font-size: 12px;
      font-weight: 500;
      line-height: 19px;
    }
    :deep(.v-label) {
      font-size: 13px;
      line-height: 20px;
    }
  }
  .b-product-edit-price__outcome {
    margin-block-start: 20px;
    label {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px 12px;
      color: var(--sd-modern-muted);
      font-size: 13px;
    }
    select {
      appearance: auto;
      max-width: 100%;
      min-height: 34px;
      padding: 4px 9px;
      border: 1px solid rgba(var(--v-theme-on-surface), .14);
      border-radius: 8px;
      color: rgb(var(--v-theme-on-surface));
      background: rgb(var(--v-theme-surface));
      @media (pointer: coarse) { min-height: 44px; }
    }
  }
  .b-product-edit-price__workspace-method {
    --route-blue: #0964e2;
    --route-light: #b6d2fb;
    --route-amount: #0656c5;
    --route-offset: 34px;
    margin-block-start: 22px;
    .v-theme--dark & {
      --route-blue: #74afff;
      --route-light: #3f669c;
      --route-amount: #94c0ff;
    }
    :deep(.api-doc-content__flow) {
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
    }
    :deep(.api-doc-content__stage) {
      grid-auto-rows: 1fr;
      padding: 0 0 var(--route-offset);
      --doc-flow-compact-gap: clamp(34px, 6%, 66px);
    }
    :deep(.api-doc-content__wires),
    :deep(.api-doc-content__legend),
    :deep(.api-doc-content__index) { display: none; }
    .b-product-edit-price__route {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: var(--route-light);
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
      pointer-events: none;
      circle, .route-line, .route-tip, .route-traveler { stroke: var(--route-blue); }
      circle { fill: rgb(var(--v-theme-surface)); }
      .route-traveler {
        opacity: 0;
        stroke-width: 6;
        stroke-dasharray: .01 110;
      }
      .route-halo {
        stroke: var(--route-light);
        stroke-width: 12;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :deep(.api-doc-content__flow--play) {
        .route-line {
          stroke-dasharray: 100;
          animation: service-payment-draw .98s ease-in-out var(--wire-delay) both;
        }
        .route-traveler {
          animation: service-payment-travel .98s ease-in-out var(--wire-delay) both;
        }
        .route-tip {
          animation: service-payment-tip .98s ease-out var(--wire-delay) both;
        }
        .is-amount {
          animation: service-payment-amount .42s ease-out var(--step-delay) both;
        }
      }
    }
    @keyframes service-payment-draw {
      from { stroke-dashoffset: 100; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes service-payment-tip {
      0%, 77% { stroke: var(--route-light); }
      100% { stroke: var(--route-blue); }
    }
    @keyframes service-payment-amount {
      from { transform: translateY(3px); opacity: .6; }
      to { transform: none; opacity: 1; }
    }
    @keyframes service-payment-travel {
      0% { opacity: 0; stroke-dashoffset: 0; }
      9%, 91% { opacity: 1; }
      100% { opacity: 0; stroke-dashoffset: -100; }
    }
    :deep(.api-doc-content__tile) {
      --step-delay: 0s;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: 88px auto auto;
      align-content: center;
      justify-items: center;
      align-self: stretch;
      min-height: 136px;
      padding: 0;
      gap: 0;
      background: transparent;
      border: 0;
      box-shadow: none;
      animation: none;
    }
    :deep(.api-doc-content__tile:nth-of-type(2)) {
      --step-delay: 1.3s;
      --step-edge: var(--route-blue);
    }
    :deep(.api-doc-content__tile:nth-of-type(3)) { --step-delay: 2.6s; }
    :deep(.api-doc-content__stage--compact .api-doc-content__tile:not(:nth-of-type(2))) {
      top: var(--route-offset);
    }
    :deep(.api-doc-content__tile-head) { display: contents; }
    :deep(.api-doc-content__tile-head strong) {
      display: block;
      overflow: visible;
      white-space: normal;
      overflow-wrap: anywhere;
      margin-block-start: 6px;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      letter-spacing: -.22px;
      text-wrap: balance;
    }
    .b-product-edit-price__step-note {
      margin-block-start: 2px;
      min-width: 0;
      overflow-wrap: anywhere;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 18px;
      font-weight: 400;
      font-variant-numeric: tabular-nums;
      unicode-bidi: isolate;
      &.is-amount { color: var(--route-amount); font-weight: 600; }
    }
    :deep(.api-doc-content__stage--compact-column) {
      --route-offset: clamp(20px, 8vw, 34px);
      padding: 0;
      padding-inline-start: var(--route-offset);
      row-gap: 36px !important;
      .api-doc-content__tile {
        grid-template-columns: 70px minmax(0, 1fr);
        grid-template-rows: auto auto;
        min-height: 82px;
        padding: 8px 6px;
        column-gap: 8px;
        text-align: start;
        justify-items: start;
        &:not(:nth-of-type(2)) { inset-inline-start: calc(-1 * var(--route-offset)); }
      }
      .b-product-edit-price__step {
        grid-row: 1 / 3;
        align-self: center;
        width: 70px;
        height: auto;
      }
      .api-doc-content__tile-head strong {
        align-self: end;
        margin: 0;
      }
      .b-product-edit-price__step-note { align-self: start; }
    }
  }
  :deep(.sd-modern-button .v-btn__content) {
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }
  &:dir(rtl) .b-product-edit-price__workspace-direction {
    transform: scaleX(-1);
  }
  @media (max-width: 880px) and (min-width: 721px) {
    .b-product-edit-price__workspace-layout {
      grid-template-columns: minmax(0, 1fr) minmax(185px, .75fr);
      gap: 16px;
    }
    .b-product-edit-price__workspace-fields
      .b-product-edit-price__workspace-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 19px;
    }
    .b-product-edit-price__workspace-footer {
      flex-wrap: wrap;
    }
    .b-product-edit-price__workspace-actions {
      margin-inline-start: auto;
    }
  }
  @media (max-width: 720px) {
    .sd-modern-widget {
      padding-inline: 19px;
    }
    .b-product-edit-price__workspace-disclosure {
      padding: 0;
    }
    .sd-modern-disclosure__summary {
      padding-inline: 19px;
    }
    .b-product-edit-price__workspace-disclosure-body {
      padding-inline: 19px;
    }
  }
  @media (max-width: 600px) {
    .b-product-edit-price__workspace-card {
      padding-block: 23px;
    }
    .b-product-edit-price__workspace-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
    }
    .b-product-edit-price__workspace-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
    }
    .b-product-edit-price__workspace-receipt {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(112px, 1fr);
      gap: 0 14px;
    }
    .b-product-edit-price__workspace-receipt-label,
    .b-product-edit-price__workspace-total,
    .b-product-edit-price__workspace-price-label {
      grid-column: 1;
    }
    .b-product-edit-price__workspace-lines {
      grid-column: 2;
      grid-row: 1 / 4;
      align-content: start;
      margin: 0;
      gap: 9px;
    }
    .b-product-edit-price__workspace-period-state,
    .b-product-edit-price__workspace-receipt-help {
      grid-column: 1 / -1;
    }
    .b-product-edit-price__workspace-footer {
      flex-wrap: wrap;
      > div:first-child {
        flex-basis: 100%;
      }
    }
    .b-product-edit-price__workspace-actions {
      flex: 1 1 100%;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .b-product-edit-price__workspace-field {
      :deep(.v-field__input),
      :deep(.v-text-field__suffix) {
        font-size: 16px;
      }
    }
  }
  @media (max-width: 360px) {
    .sd-modern-widget {
      padding-inline: 15px;
    }
    .b-product-edit-price__workspace-disclosure {
      padding: 0;
    }
    .sd-modern-disclosure__summary {
      padding-inline: 15px;
      gap: 9px;
    }
    .b-product-edit-price__workspace-disclosure-body {
      padding-inline: 15px;
    }
    .b-product-edit-price__workspace-receipt {
      grid-template-columns: minmax(0, 1fr);
    }
    .b-product-edit-price__workspace-discount {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .b-product-edit-price__workspace-lines {
      grid-column: 1;
      grid-row: auto;
      margin-block-start: 16px;
    }
    .b-product-edit-price__workspace-actions > .sd-modern-button--primary {
      width: 100%;
    }
  }
}
.b-product-edit-price--modern.b-product-edit-price--workspace.b-product-edit-price--variant-form {
  max-width: none;

  .b-product-edit-price__workspace-fields > .b-product-edit-price__workspace-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .b-product-edit-price__workspace-note {
    flex-wrap: wrap;
  }
}

</style>
