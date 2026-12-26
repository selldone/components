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
  <v-table v-bind="$attrs" :class="{ 'sd-modern-table b-order-payment-table--modern': modern, 'b-order-payment-table--bills': modern && billDisplay === 'only' }">
    <template v-slot:default>
      <thead v-if="billDisplay !== 'only'">
        <tr>
          <th class="text-start min-width-200">
            {{ $t("process_center.payment_widget.table.title") }}
          </th>
          <th class="text-left min-width-150">
            {{ $t("process_center.payment_widget.table.amount") }}
          </th>
          <th class="text-start min-width-200">
            {{ $t("process_center.payment_widget.table.description") }}
          </th>
          <th :class="modern ? 'text-start min-width-200' : 'text-center min-width-200'">
            {{ $t("process_center.payment_widget.table.info") }}
          </th>
        </tr>
      </thead>
      <tbody>
        <template v-if="billDisplay !== 'only'">
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Total price ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/baskets.svg"
              width="24"
              alt="Total Price"
            />
            {{ $t(isFulfillment ? 'process_center.modern.fulfillment_merchandise' : "process_center.payment_widget.total_price") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="
                isFulfillment ? order.price : order.price +
                wallet_paid +
                order.discount -
                (order.delivery_price > 0 && (!modern || !isAvocado || order.delivery) ? order.delivery_price : 0)
              "
              :currency="order.currency"
            ></u-price>
          </td>
          <td></td>
          <td></td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Items discount (Products discount) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="isFulfillment ? order.discount != null : items_discount" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/product-discount-outline.svg"
              width="24"
              alt="Items Discount"
            />
            {{ $t(isFulfillment ? 'global.commons.discount' : "process_center.payment_widget.total_items_discount") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="isFulfillment ? order.discount : -items_discount"
              :currency="order.currency"
            ></u-price>
          </td>
          <td></td>
          <td></td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Offer ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="total_offers" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/offer-outline.svg"
              width="24"
              alt="offer"
            />
            {{ $t("global.commons.offer") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="-total_offers"
              :currency="order.currency"
            ></u-price>
          </td>
          <td>
            <v-tooltip
              v-for="(item, index) in offer_orders"
              :key="index"
              color="#000"
              content-class="rounded-lg"
              location="bottom"
            >
              <template v-slot:activator="{ props }">
                <v-chip class="m-1" color="#000" v-bind="props" variant="tonal" size="small">
                  <v-avatar v-if="item.product_id" start>
                    <img
                      :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)"
                      alt="Product"
                    />
                  </v-avatar>
                  <u-price
                    :amount="item.amount_discount"
                    :currency="order.currency"
                  ></u-price>
                </v-chip>
              </template>
              <div
                v-if="item.offer"
                class="text-start position-relative pt-14 min-width-150"
              >
                <v-avatar
                  v-if="item.product_id"
                  class="absolute-top-center mt-n10"
                  color="#000"
                  size="64"
                >
                  <img
                    v-if="item.product_id"
                    :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)"
                    alt="Product"
                  />
                  <v-icon v-else>emoji_events</v-icon>
                </v-avatar>

                <p class="my-1 font-weight-bold">{{ item.offer.title }}</p>
                <p class="my-0">
                  {{ $t("global.commons.percent") }}: {{ item.offer.percent }}%
                </p>
                <p class="my-0">
                  {{ $t("global.commons.per_order") }}:
                  {{ item.offer.per_order }}
                </p>
                <p class="my-0">
                  {{ $t("global.commons.applied_count") }}: {{ item.count }}
                </p>
              </div>
            </v-tooltip>
          </td>
          <td class="text-start">
            <v-badge
              v-for="(item, index) in offer_orders"
              :key="index"
              :content="item.count"
              color="#1976D2"

            >
              <v-avatar :size="32" class="hover-scale force-top ms-1" color="#fff">
                <img
                  :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)"
                  alt="Product"
                  style="border: solid 2px #1976D2"
                />
              </v-avatar>
            </v-badge>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Discount Code ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="discount_order" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/discount-code-outline.svg"
              width="24"
              alt="Discount Code"
            />
            {{ $t("process_center.payment_widget.discount_code.title") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="-discount_order.amount_discount"
              :currency="discount_order.currency"
              not-show-zero
            ></u-price>
          </td>
          <td>
            <component
              v-if="discount_order.discount_code?.title"
              :is="incentiveRoutes.discountCode ? 'router-link' : 'span'"
              :to="incentiveRoutes.discountCode || undefined"
              :target="incentiveRoutes.discountCode ? '_blank' : undefined"
              :rel="incentiveRoutes.discountCode ? 'noopener noreferrer' : undefined"
              :aria-label="incentiveRoutes.discountCode ? $t('process_center.modern.payment_open_resource_new_tab', { name: discount_order.discount_code.title }) : undefined"
              :class="{ 'b-order-payment-table__resource-link': incentiveRoutes.discountCode }"
            >
              <span>{{ discount_order.discount_code.title }}<v-icon v-if="incentiveRoutes.discountCode" size="12" aria-hidden="true">north_east</v-icon></span>
            </component>
          </td>
          <td class="text-start">
            <div>
              <small class="me-1">
                {{
                  $t("process_center.payment_widget.discount_code.code")
                }}:</small
              >
              {{ discount_order.discount_code?.code }}
            </div>

            <div v-if="discount_order.discount_code">
              <span class="me-2"
                ><small class="me-1"
                  >{{
                    $t("process_center.payment_widget.discount_code.percent")
                  }}:</small
                >
                {{ discount_order.discount_code.percent }}%</span
              >

              <small class="me-1">
                {{
                  $t("process_center.payment_widget.discount_code.limit")
                }}:</small
              >

              <u-price
                :amount="discount_order.discount_code.limit"
                :currency="discount_order.discount_code.currency"
              ></u-price>
            </div>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Coupon ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="coupon_order" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/coupon-outline.svg"
              width="24"
              alt="Coupon"
            />
            {{ $t("process_center.payment_widget.coupon.title") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="-coupon_order.amount_discount"
              :currency="order.currency"
              not-show-zero
            ></u-price>
          </td>
          <td>
            <template v-if="coupon_order.coupon">
              <p v-if="coupon_order.coupon.title" class="my-1">
                <component
                  :is="incentiveRoutes.coupon ? 'router-link' : 'span'"
                  :to="incentiveRoutes.coupon || undefined"
                  :target="incentiveRoutes.coupon ? '_blank' : undefined"
                  :rel="incentiveRoutes.coupon ? 'noopener noreferrer' : undefined"
                  :aria-label="incentiveRoutes.coupon ? $t('process_center.modern.payment_open_resource_new_tab', { name: coupon_order.coupon.title }) : undefined"
                  :class="{ 'b-order-payment-table__resource-link': incentiveRoutes.coupon }"
                >
                  <span>{{ coupon_order.coupon.title }}<v-icon v-if="incentiveRoutes.coupon" size="12" aria-hidden="true">north_east</v-icon></span>
                </component>
              </p>
              <p class="text-muted m-0">
                {{ coupon_order.coupon.description }}
              </p>
            </template>
          </td>
          <td class="text-start">
            <div v-if="coupon_order.coupon" :class="{ 'b-order-payment-table__discount-details': modern }">
              <span :class="modern ? 'b-order-payment-table__discount-detail' : 'd-block'">
                <small class="me-1">{{ $t("process_center.payment_widget.coupon.charge") }}:</small>
                <u-price
                  :amount="coupon_order.coupon.charge"
                  :currency="coupon_order.coupon.currency"
                />
              </span>
              <span :class="{ 'b-order-payment-table__discount-detail': modern }">
                <small class="me-1">{{ $t("process_center.payment_widget.coupon.percent") }}:</small>
                {{ coupon_order.coupon.percent }}%
              </span>
              <span :class="modern ? 'b-order-payment-table__discount-detail' : 'mx-2'">
                <small class="me-1">{{ $t("process_center.payment_widget.coupon.limit") }}:</small>
                <u-price
                  :amount="coupon_order.coupon.limit"
                  :currency="coupon_order.coupon.currency"
                />
              </span>
            </div>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Club Discount ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="club_order && club" class="text-start">
          <td>
            <img :src="club.icon_outline" class="mx-2" height="24" width="24" alt="Club" />
            {{ $t("process_center.payment_widget.club.title") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="-club_order.amount_discount"
              :currency="club_order.currency"
              not-show-zero
            ></u-price>
          </td>
          <td>
            <component
              v-if="modern"
              :is="incentiveRoutes.club ? 'router-link' : 'span'"
              :to="incentiveRoutes.club || undefined"
              :target="incentiveRoutes.club ? '_blank' : undefined"
              :rel="incentiveRoutes.club ? 'noopener noreferrer' : undefined"
              :aria-label="incentiveRoutes.club ? $t('process_center.modern.payment_open_resource_new_tab', { name: $t(club.name) }) : undefined"
              class="b-order-payment-table__club-tier"
              :class="{ 'b-order-payment-table__resource-link': incentiveRoutes.club }"
            >
              <img :src="club.icon" width="20" height="20" alt="" />
              <span>{{ $t(club.name) }}<v-icon v-if="incentiveRoutes.club" size="12" aria-hidden="true">north_east</v-icon></span>
            </component>
            <template v-else>{{ $t(club.name) }}</template>
          </td>
          <td class="text-start">
            <div v-if="club_order.club" :class="{ 'b-order-payment-table__discount-details': modern }">
              <span :class="modern ? 'b-order-payment-table__discount-detail' : 'd-block'">
                <small class="me-1">{{ $t("process_center.payment_widget.club.percent") }}:</small>
                <b class="small">{{ club_order.club.percent }}%</b>
              </span>
              <span :class="modern ? 'b-order-payment-table__discount-detail' : 'd-block'">
                <small class="me-1">{{ $t("process_center.payment_widget.club.limit") }}:</small>
                <u-price
                  :amount="club_order.club.limit"
                  :currency="club_order.currency"
                  class="small font-weight-bold"
                />
              </span>
            </div>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Lottery ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="lottery_order" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/lottery-outline.svg"
              width="24"
              alt="Lottery"
            />
            {{ $t("global.commons.prize") }}
          </td>
          <td v-if="lottery_order.amount_discount" class="text-left">
            <u-price
              :amount="-lottery_order.amount_discount"
              :currency="lottery_order.currency"
            ></u-price>
          </td>
          <td v-else-if="lottery_order.product">
            <router-link
              :to="
                isRolePanel
                  ? {}
                  : {
                      name: 'BPageProductDashboard',
                      params: { product_id: lottery_order.product.id },
                    }
              "
            >
              <v-avatar class="me-2 hover-scale" size="28">
                <img :src="getShopImagePath(lottery_order.product.icon)" alt="Product" />
              </v-avatar>
            </router-link>

            {{ lottery_order.product.title?.limitWords(6) }}
          </td>
          <td v-else></td>

          <td>
            <variant-item-view-micro
              v-if="lottery_order.variant"
              :product-variant="lottery_order.variant"
            ></variant-item-view-micro>
          </td>

          <td class="text-start">
            <div v-if="lottery_order.product" class="d-flex">
              <span class="w-50"
                ><small>SKU:</small>
                {{
                  lottery_order.variant
                    ? lottery_order.variant.sku
                    : lottery_order.product.sku
                }}</span
              >
              <span class="w-50"
                ><small>MPN:</small>
                {{
                  lottery_order.variant
                    ? lottery_order.variant.mpn
                    : lottery_order.product.mpn
                }}</span
              >
            </div>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Cross Selling ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="total_cross_sells_discount" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/cross-sell-outline.svg"
              width="24"
              alt="Cross Sell"
            />
            {{ $t("global.commons.cross_sell") }}
          </td>
          <td class="text-left">
            <u-price
              :amount="-total_cross_sells_discount"
              :currency="order.currency"
            ></u-price>
          </td>

          <td></td>

          <td></td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Shipping ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr
          v-if="isFulfillment ? order.delivery_price != null : isPhysical || (isAvocado && order.delivery)"
          class="text-start"
        >
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/shipping-outline.svg"
              width="24"
              alt="Shipping"
            />
            {{ $t("process_center.payment_widget.delivery.title") }}
          </td>
          <td class="text-left">
            <span v-if="order.delivery_price >= 0">
              <u-price
                :amount="order.delivery_price"
                :currency="order.currency"
              ></u-price>
            </span>
            <span v-else>{{
              $t("process_center.payment_widget.delivery.not_paid")
            }}</span>
          </td>
          <td>
            <div v-if="shippingMeasurements.length" class="d-flex flex-wrap ga-2">
              <span v-for="measurement in shippingMeasurements" :key="measurement.label" class="d-inline-flex align-baseline ga-1">
                <small class="sd-modern-muted">{{ $t(measurement.label) }}</small>
                <bdi>{{ measurement.value }} {{ measurement.unit }}</bdi>
              </span>
            </div>
          </td>

          <td class="text-start">
            <component
              v-if="transportationTypeObject"
              :is="shippingMethodRoute ? 'router-link' : 'div'"
              :to="shippingMethodRoute || undefined"
              :target="shippingMethodRoute ? '_blank' : undefined"
              :rel="shippingMethodRoute ? 'noopener noreferrer' : undefined"
              :aria-label="shippingMethodRoute ? $t('process_center.modern.payment_open_resource_new_tab', { name: shippingMethodName }) : undefined"
              :class="{ 'b-order-payment-table__resource-link ga-2': shippingMethodRoute }"
              @keydown.esc.stop="shipping_method_help_open = false"
            >
              <img
                :src="
                  shop_transportation?.logo
                    ? getShopImagePath(shop_transportation.logo)
                    : transportationTypeObject.icon
                "
                :class="shippingMethodRoute ? 'flex-shrink-0' : 'me-1'"
                width="24"
                alt=""
              />
              <span v-if="shippingMethodRoute">
                {{ shippingMethodName }}<v-icon size="12" aria-hidden="true">north_east</v-icon>
              </span>
              <b v-else class="mx-1 small">{{ shippingMethodName }}</b>
              <v-tooltip
                v-if="shippingMethodRoute"
                v-model="shipping_method_help_open"
                activator="parent"
                location="top"
                open-on-focus
                content-class="sd-modern-tooltip text-start"
                :text="$t('process_center.modern.payment_shipping_rates_help')"
              />
            </component>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 👛 ROW ▶ Wallet (Customer Wallet) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <b-order-payment-row-wallet
          v-if="order.wallet_transaction"
          key="wallet"
          :walletTransaction="order.wallet_transaction"
        >
        </b-order-payment-row-wallet>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Tax ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr
          v-if="tax || has_tax_detail"
          class="text-start"
          @click="!taxDetailsOutsideLedger && (show_tax_detail = !show_tax_detail)"
        >
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/tax-outline.svg"
              width="24"
              alt="Tax"
            />
            {{ $t("global.commons.tax") }}
            <v-btn v-if="modern" class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('global.commons.tax')" @click.stop>
              <v-icon size="14" aria-hidden="true">info_outline</v-icon>
              <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.payment_tax_help') }}</v-tooltip>
            </v-btn>
          </td>
          <td class="text-left">
            <u-price :amount="tax" :currency="order.currency"></u-price>
          </td>
          <td>
            <span v-if="order.tax_included">{{
              $t("global.commons.tax_included")
            }}</span>
          </td>
          <td>
            <v-btn
              v-if="has_tax_detail && !taxDetailsOutsideLedger"
              class="tnt"
              :class="{ 'sd-modern-button sd-modern-button--compact sd-modern-button--inline': modern }"
              color="primary"
              variant="text"
              @click.stop="show_tax_detail = !show_tax_detail"
              :aria-expanded="show_tax_detail"
              :append-icon="
                show_tax_detail ? 'arrow_drop_up' : 'arrow_drop_down'
              "
              >{{
                show_tax_detail
                  ? $t("global.commons.hide")
                  : $t("global.commons.show_details")
              }}...
            </v-btn>
          </td>
        </tr>

        <b-order-payment-row-tax
          v-if="show_tax_detail && has_tax_detail && !taxDetailsOutsideLedger"
          :order="order"
          :shop="shop"
          class="fadeIn"
        >
        </b-order-payment-row-tax>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Tax Shipping ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="order.tax_shipping" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/shipping-tax-outline.svg"
              width="24"
              alt="Shipping Tax"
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
          <td></td>
        </tr>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Gift Cards ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <b-order-payment-row-giftcard
          v-for="item in gift_cards"
          :key="'gif' + item.number"
          :giftcard="item"
          :readonly="isRolePanel"
          :modern="modern"
        >
        </b-order-payment-row-giftcard>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Pending Payments ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <b-order-payment-row-pending
          v-for="(transaction_pending, index) in transactions_pending"
          :key="'pp' + index"
          :busyCheck="busy_check"
          :transaction="transaction_pending"
          :readonly="isRolePanel"
          :modern="modern"
          @check:payment="
            ({ gateway_code, unique_id, gateway_name }) =>
              checkPaymentStatus(gateway_code, unique_id, gateway_name)
          "
          @show-confirm-payment-dir="showConfirmPaymentDir"
        >
        </b-order-payment-row-pending>

        </template>
        <template v-if="billDisplay !== 'none'">
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Bills > More than limit items ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
        <tr v-if="modern && isSubscription ? remainingBillsCount > 0 : bills_count > 3" key="more-bills" class="text-start pen">
          <td class="py-2 font-weight-bold text-end" colspan="4">
            <router-link
              :to="
                isRolePanel
                  ? {}
                  : {
                      name: (modern && isSubscription) || isSubscribed
                        ? 'BPageOrderSubscriptionBills'
                        : 'BPageOrderServiceBills',
                    }
              "
              class="peall"
            >
              <v-icon class="me-1" color="primary">more_horiz</v-icon>

              <template v-if="modern && isSubscription">{{ $t('process_center.modern.subscription_older_bills', { count: remainingBillsCount }) }}</template>
              <template v-else>View old bills ({{ bills_count - 3 }})</template>
            </router-link>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Bills > Add Bill (Service / Subscription) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <template v-for="(bill, index) in bills" :key="'bl-' + bill.id">
          <tr
            :class="{
              'border-start-blue': !(modern && (isService || isSubscription)) && bill.status === BillStatus.PENDING.code,
              'border-start-green no-border-bottom-tr':
                !(modern && (isService || isSubscription)) && bill.status === BillStatus.PAYED.code,
              'border-start-red': !(modern && (isService || isSubscription)) && bill.status === BillStatus.CANCELED.code,
              'row-hover': bill.payment || bill.gift_cards?.length,
              'sd-modern-clickable-item b-order-payment-table__bill-row': modern && isSubscription && (bill.payment || bill.gift_cards?.length),
              'b-order-payment-table__service-bill': modern && isService,
            }"
            class="text-start"
            @click="expanded_bill = expanded_bill === bill.id ? null : bill.id"
          >
            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Payment Gateway ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <td>
              <div class="d-flex align-center" :class="modern && isService ? 'b-order-payment-table__bill-identity' : 'py-1'">
                <v-icon
                  :class="{ 'mx-2': !modern || !isService }"
                  :color="modern && isService ? undefined : 'black'"
                  :size="modern && isService ? 20 : undefined"
                >receipt_long</v-icon>
                <div class="flex-grow-1">
                  <b>{{ $t("global.commons.bill") }} {{ bill.id }}</b>
                  <small
                    v-if="bill.payment?.payment_at || (modern && isService)"
                    :title="
                      bill.payment?.payment_at
                        ? $t('global.commons.payment_date') +
                          ': ' +
                          getLocalTimeString(bill.payment.payment_at) +
                          ' ● ' +
                          getFromNowString(bill.payment.payment_at)
                        : undefined
                    "
                    :class="modern && isService ? 'b-order-payment-table__bill-caption' : 'd-block'"
                  >
                    <span
                      v-if="modern && isService"
                      class="sd-modern-status__dot"
                      :class="{
                        'sd-modern-status__dot--warning': bill.status === BillStatus.PENDING.code,
                        'sd-modern-status__dot--error': bill.status === BillStatus.CANCELED.code,
                        'sd-modern-status__dot--success': bill.status === BillStatus.PAYED.code,
                      }"
                      aria-hidden="true"
                    />
                    <span>
                      <template v-if="modern && isService">
                        <span :class="{ 'd-sr-only': bill.status === BillStatus.PAYED.code && bill.payment?.payment_at }">
                          {{ bill.status === BillStatus.PENDING.code ? $t('global.commons.not_paid') : billStatusLabel(bill) }}
                        </span>
                        <template v-if="bill.payment?.payment_at && bill.status !== BillStatus.PAYED.code"> · </template>
                      </template>
                      <template v-if="bill.payment?.payment_at">{{ getLocalDateString(bill.payment.payment_at) }}</template>
                    </span>
                  </small>
                  <small v-else class="d-block">{{ modern && isSubscription ? $t('process_center.modern.subscription_bill_not_paid') : 'Not paid yet!' }}</small>
                </div>

                <i
                  v-if="!(modern && isService) && bill.status === BillStatus.PENDING.code"
                  class="fas fa-spinner fa-spin m-1 text-blue"
                ></i>
                <img
                  v-else-if="bill.payment?.gateway?.logo"
                  :src="getShopImagePath(bill.payment?.gateway?.logo)"
                  height="20"
                  alt="Payment Gateway"
                />
              </div>
            </td>
            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Payment Amount ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <td class="text-left">
              <u-price :amount="bill.price" :currency="bill.currency"></u-price>
            </td>
            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Payment Card ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <td>
              <div v-if="bill.payment?.card" class="d-inline-block">
                <u-payment-card
                  :card="bill.payment.card"
                  :currency="bill.payment.currency"
                  :method="bill.payment.method"
                  horizontal
                ></u-payment-card>
              </div>
            </td>
            <td>
              <div class="d-flex align-center" :class="modern && isService ? 'b-order-payment-table__bill-actions' : 'py-1'">
                <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Service Only [Require Capture] ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

                <v-chip
                  v-if="
                    bill.payment?.status ===
                    TransactionStatus.RequireCapture.code
                  "
                  class="mx-2"
                  color="#673AB7"
                  size="small"
                  title="You hold fund but to get money you need to capture it manually."
                >
                  <v-icon size="small" start> hourglass_empty</v-icon>
                  {{ $t("process_center.payment_widget.require_capture") }}
                </v-chip>

                <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Service Only ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
                <template
                  v-else-if="
                    !isRolePanel && !serviceBillLocked(order, bill) && !isSubscription /*Manual payment not supported for subscription!*/ &&
                    bill.status !== BillStatus.PAYED.code
                  "
                >
                  <!-- ▃▃▃▃▃ Bill Manually Pay Actions ▃▃▃▃▃ -->

                  <v-btn-toggle
                    v-model="bill.status"
                    class="widget-toggle"
                    :class="modern && isService ? 'force-horizontal' : 'me-2'"
                    density="compact"
                    rounded
                    @update:model-value="(val) => updateBillStatus(bill, val)"
                  >
                    <v-btn
                      :loading="
                        busy_update_bill_status ===
                        bill.id + BillStatus.PENDING.code
                      "
                      :value="BillStatus.PENDING.code"
                      selected-class="blue-flat"
                    >
                      {{ $t(BillStatus.PENDING.title) }}
                    </v-btn>
                    <v-btn
                      :loading="
                        busy_update_bill_status ===
                        bill.id + BillStatus.CANCELED.code
                      "
                      :value="BillStatus.CANCELED.code"
                      selected-class="red-flat"
                    >
                      {{ $t(BillStatus.CANCELED.title) }}
                    </v-btn>
                  </v-btn-toggle>

                  <!-- ▃▃▃▃▃ Bill Menu ▃▃▃▃▃ -->
                  <v-menu class="ms-2">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon
                        v-bind="props"
                        variant="text"
                        :class="{ 'sd-modern-icon-button': modern && isService }"
                        :aria-label="modern && isService ? $t('global.commons.more_options') : undefined"
                      >
                        <v-icon>more_vert</v-icon>
                        <v-tooltip v-if="modern && isService" activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">{{ $t('global.commons.more_options') }}</v-tooltip>
                      </v-btn>
                    </template>
                    <v-list class="text-start" rounded="xl">
                      <!-- ━━━━━━━━━━━━━━━━━ Bill action > Edit ━━━━━━━━━━━━━━━━━ -->

                      <v-list-item
                        :disabled="bill.status !== BillStatus.PENDING.code"
                        prepend-icon="edit"
                        @click="showEditBill(bill)"
                      >
                        <v-list-item-title>
                          {{ $t("global.actions.edit") }}
                        </v-list-item-title>
                      </v-list-item>

                      <!-- ━━━━━━━━━━━━━━━━━ Bill action > Delete ━━━━━━━━━━━━━━━━━ -->

                      <v-list-item
                        prepend-icon="delete"
                        @click="deleteBill(bill)"
                      >
                        <v-list-item-title>
                          {{ $t("global.actions.delete") }}
                        </v-list-item-title>
                      </v-list-item>

                      <!-- ━━━━━━━━━━━━━━━━━ Bill action >  Manual Pay ━━━━━━━━━━━━━━━━━ -->
                      <v-list-item
                        v-if="bill.status === BillStatus.PENDING.code"
                        @click="showManuallyPayment(bill)"
                      >
                        <template v-slot:prepend>
                          <v-icon color="success">lens</v-icon>
                        </template>
                        <v-list-item-title>
                          {{ $t("global.actions.cash_payment") }}
                        </v-list-item-title>
                      </v-list-item>
                    </v-list>
                  </v-menu>
                </template>
                <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Subscription only ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
                <template v-if="isSubscription">
                  <span v-if="modern" class="b-order-payment-table__bill-state">
                    <span class="sd-modern-status sd-modern-status--plain"><span class="sd-modern-status__dot" :class="bill.status === BillStatus.PAYED.code ? 'sd-modern-status__dot--success' : bill.status === BillStatus.PENDING.code ? 'sd-modern-status__dot--warning' : bill.status === BillStatus.CANCELED.code ? 'sd-modern-status__dot--error' : undefined" />{{ billStatusLabel(bill) }}</span>
                    <small>{{ $t('process_center.modern.subscription_recurring_payment') }}</small>
                  </span>
                  <small v-else>● Recurring payment.</small>
                </template>

                <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Bill > Expand more button ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
                <v-spacer v-if="!modern || !isService"></v-spacer>

                <v-btn
                  v-if="modern && (isService || isSubscription) && (bill.gift_cards?.length || bill.payment)"
                  type="button"
                  icon
                  variant="text"
                  class="sd-modern-icon-button b-order-payment-table__bill-toggle"
                  :aria-label="$t('process_center.modern.subscription_bill_details')"
                  :aria-expanded="expanded_bill === bill.id"
                  @click.stop="expanded_bill = expanded_bill === bill.id ? null : bill.id"
                >
                  <v-icon :class="{ 'rotate-180': expanded_bill === bill.id }" size="18" aria-hidden="true">expand_more</v-icon>
                  <v-tooltip activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.subscription_bill_details') }}</v-tooltip>
                </v-btn>
                <v-icon
                  v-else-if="bill.gift_cards?.length || bill.payment"
                  :class="{ 'rotate-180': expanded_bill !== bill.id }"
                  >expand_more
                </v-icon>
              </div>
            </td>
          </tr>
          <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Bill > Extra Rows ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
          <template v-if="expanded_bill === bill.id">
            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Bill > Gift Cards (Service) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <b-order-payment-row-giftcard
              v-for="item in bill.gift_cards"
              :key="'gif-' + item.number"
              :class="{ 'no-border-bottom-tr': bill.payment }"
              :giftcard="item"
              :readonly="isRolePanel"
              :modern="modern"
              class="fadeIn"
              sub
            >
            </b-order-payment-row-giftcard>

            <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Bills > Payment (Service / Subscription) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

            <b-order-payment-row-payment
              v-if="bill.payment"
              :key="'pay-' + index + 'pay'"
              :payment="bill.payment"
              :readonly="isRolePanel"
              :modern="modern"
              class="fadeIn"
              has-map
              sub
              @payment-captured="$emit('fetch-order')"
            >
            </b-order-payment-row-payment>
          </template>
        </template>

        </template>
        <template v-if="billDisplay !== 'only'">

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Bills > Add Bill (Service) ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr
          v-if="can_add_pending_transaction"
          key="add-bill"
          class="text-start"
        >
          <td class="py-2" colspan="4">
            <v-btn
              :disabled="bills_remains <= 0"
              :color="modern ? 'primary' : 'success'"
              :variant="modern ? 'text' : undefined"
              :class="{ 'sd-modern-button sd-modern-button--compact sd-modern-button--inline': modern }"
              @click="showAddPayment()"
            >
              <v-icon start>add</v-icon>
              {{ $t("process_center.payment_widget.add_transaction") }}
            </v-btn>
            <div v-if="modern" class="b-order-payment-table__bill-help">
              <p>{{ $t(bills_remains <= 0 ? 'process_center.modern.service_bill_unavailable' : 'process_center.modern.service_bill_guidance') }}</p>
              <v-tooltip location="top" content-class="sd-modern-tooltip text-start" :open-on-click="true">
                <template #activator="{ props }">
                  <v-btn v-bind="props" icon="info_outline" variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('process_center.modern.service_bill_help_label')" />
                </template>
                {{ $t('process_center.modern.service_bill_help') }}
              </v-tooltip>
            </div>
            <p v-else class="mb-0 mt-1 text-subtitle-2">
              {{ $t("process_center.payment_widget.add_transactions_message") }}
            </p>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Main Payment ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <b-order-payment-row-payment
          v-if="advance_payment"
          key="cod-advance"
          :payment="advance_payment"
          :payment-label="$t('global.payment_form.cod_advance.advance')"
          :modern="modern"
          :compact-card="is_stripe_advance"
          class="border-top-medium"
          :class="{ 'b-order-payment-table__split-start': has_collected_cod_pair }"
          readonly
        >
          <template v-if="can_check_advance_payment" #payment-actions>
            <v-btn
              type="button"
              class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-payment-table__advance-check"
              color="primary"
              variant="text"
              size="small"
              :loading="busy_check"
              :disabled="busy_check"
              @click.stop="checkAdvancePaymentStatus"
            >
              <v-icon size="16" start aria-hidden="true">refresh</v-icon>
              {{ $t('shop_gateway.transactions.modern.check_status') }}
              <v-tooltip
                :text="$t('process_center.modern.payment_check_help', { gateway: advance_payment.gateway.name })"
                activator="parent" location="top" open-on-focus :persistent="false"
                content-class="sd-modern-tooltip text-start"
              />
            </v-btn>
          </template>
        </b-order-payment-row-payment>
        <b-order-payment-row-payment
          v-if="payment"
          key="pay"
          :payment="payment"
          :payment-label="order.cod_deposit ? $t('global.payment_form.cod_advance.paid_at_delivery') : undefined"
          :readonly="isRolePanel"
          :modern="modern"
          :class="{ 'border-top-medium': !advance_payment, 'b-order-payment-table__split-end': has_collected_cod_pair }"
          @payment-captured="$emit('fetch-order')"
        >
        </b-order-payment-row-payment>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Affiliate ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr
          v-if="affiliate"
          class="text-start position-relative"
          :class="{ 'b-order-payment-table__affiliate': modern }"
        >
          <td>
            <div :class="modern ? 'b-order-payment-table__affiliate-heading' : 'd-flex align-center'">
              <img
                class="mx-2"
                height="24"
                src="../../../../assets/icons/affiliate.svg"
                :alt="modern ? '' : 'Affiliate'"
              />
              <template v-if="modern">
                <div class="d-flex align-center ga-1">
                  <span>{{ $t("process_center.payment_widget.affiliate.title") }}</span>
                  <v-btn
                    class="sd-modern-icon-button sd-modern-info-button"
                    icon
                    variant="text"
                    :aria-label="$t('process_center.payment_widget.affiliate.title')"
                    @click="affiliate_help_open = true"
                    @keydown.esc.stop="affiliate_help_open = false"
                  >
                    <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                    <v-tooltip
                      v-model="affiliate_help_open"
                      activator="parent"
                      location="top"
                      open-on-focus
                      content-class="sd-modern-tooltip text-start"
                    >{{ $t("affiliate_workspace.orders.commission_notice") }}</v-tooltip>
                  </v-btn>
                </div>
                <div
                  v-if="affiliate_product_ids.length"
                  class="b-order-payment-table__affiliate-products d-flex align-center flex-wrap ga-1"
                >
                  <small class="sd-modern-muted">
                    {{ affiliate_product_ids.length }} {{ $t("global.commons.products") }}
                  </small>
                  <products-dense-images-circles
                    :ids="affiliate_product_ids"
                    :size="22"
                    style="padding-block: 0"
                  />
                </div>
              </template>
              <template v-else>
                {{ $t("process_center.payment_widget.affiliate.title") }}
                <v-spacer></v-spacer>
                <v-tooltip
                  color="#000"
                  content-class="rounded-lg"
                  location="bottom"
                  max-width="480px"
                >
                  <template v-slot:activator="{ props }">
                    <v-btn
                      class="ms-1"
                      color="primary"
                      icon
                      size="small"
                      v-bind="props"
                      variant="text"
                    >
                      <v-icon>info</v-icon>
                    </v-btn>
                  </template>

                  <div class="text-start">
                    <p class="border-bottom border-white m-0 pb-1">
                      {{ $t("process_center.payment_widget.affiliate.affiliate_message") }}
                    </p>

                    <products-dense-images-circles
                      v-if="affiliate_product_ids.length"
                      :ids="affiliate_product_ids"
                    ></products-dense-images-circles>
                    <span v-else>{{ $t("global.commons.apply_for_all_products") }}</span>
                  </div>
                </v-tooltip>
              </template>
            </div>
          </td>
          <td class="text-left">
            <u-price
              :amount="affiliate_order.amount"
              :currency="affiliate.currency"
            ></u-price>
          </td>
          <td :style="modern ? undefined : { minWidth: '300px' }">
            <template v-if="modern">
              <div class="d-flex align-center ga-2">
                <v-avatar v-if="affiliate.user_id" class="hover-scale-small" size="26">
                  <v-img :src="getUserAvatar(affiliate.user_id)" alt="" />
                </v-avatar>
                <div>
                  <strong class="font-weight-medium">{{ affiliate.name }}</strong>
                  <small v-if="affiliate.email" class="d-block sd-modern-muted">
                    <bdi>{{ affiliate.email }}</bdi>
                  </small>
                </div>
              </div>
              <div class="b-order-payment-table__affiliate-terms">
                <small v-if="affiliate.commission" class="sd-modern-muted">
                  {{ $t("global.commons.per_product") }}
                </small>
                <template v-else>
                  <span v-if="affiliate.fix != null" class="d-inline-flex align-baseline flex-wrap ga-1">
                    <small class="sd-modern-muted">{{ $t("global.commons.fix_commission") }}</small>
                    <u-price :amount="affiliate.fix" :currency="affiliate.currency" />
                  </span>
                  <span v-if="affiliate.percent != null" class="d-inline-flex align-center flex-wrap ga-1">
                    <small class="sd-modern-muted">{{ $t("global.commons.percent") }}</small>
                    <bdi>{{ affiliate.percent }}%</bdi>
                    <span
                      v-if="affiliate_rate != null"
                      class="b-order-payment-table__affiliate-rate"
                      aria-hidden="true"
                    ><span :style="{ inlineSize: `${affiliate_rate}%` }" /></span>
                  </span>
                </template>
              </div>
            </template>
            <div v-else class="d-flex">
              <v-avatar
                v-if="affiliate.user_id"
                class="float-start hover-scale-small me-1"
                size="2.6em"
              >
                <v-img :src="getUserAvatar(affiliate.user_id)" alt="Affiliate"></v-img>
              </v-avatar>

              <div class="w-50">
                <small>{{ $t("global.commons.name") }}:</small>
                {{ affiliate.name }}
                <br />
                <small>{{ $t("global.commons.email") }}:</small>
                {{ affiliate.email }}
              </div>

              <div class="ps-2">
                <template v-if="affiliate.commission">
                  <v-icon class="me-1">grain</v-icon>
                  {{ $t("global.commons.per_product") }}
                </template>
                <template v-else>
                  <small>{{ $t("global.commons.fix_commission") }}:</small>
                  {{ affiliate.fix }}
                  {{ affiliate.currency }}
                  <br />
                  <small>{{ $t("global.commons.percent_commission") }}:</small>
                  {{ affiliate.percent }}
                </template>
              </div>
            </div>
          </td>
          <td :class="modern ? 'text-start' : 'text-center'">
            <div :class="{ 'b-order-payment-table__affiliate-status': modern }">
              <span v-if="modern" class="sd-modern-status sd-modern-status--plain" role="status">
                <span
                  class="sd-modern-status__dot"
                  :class="{
                    'sd-modern-status__dot--warning': affiliate_order.status === 'PENDING',
                    'sd-modern-status__dot--success': affiliate_order.status === 'ACCEPT',
                    'sd-modern-status__dot--error': affiliate_order.status === 'REJECT',
                  }"
                  aria-hidden="true"
                />
                {{ affiliate_status_label }}
              </span>
              <v-btn-toggle
                v-if="!isRolePanel"
                :mandatory="affiliate_order.status !== 'PENDING'"
                :model-value="affiliate_order.status"
                :selected-class="modern ? undefined : 'colored-flat'"
                :class="modern ? 'sd-modern-segmented' : 'widget-toggle mt-2'"
                :variant="modern ? 'text' : undefined"
                :disabled="Boolean(busy_affiliate)"
                :aria-label="$t('affiliate_orders.table.commission_status')"
                role="group"
                :rounded="modern ? undefined : true"
                @update:model-value="updateAffiliateStatus"
              >
                <v-btn
                  :loading="busy_affiliate === 'ACCEPT'"
                  :class="modern ? 'b-order-payment-table__affiliate-accept' : 'me-1 -green'"
                  :prepend-icon="modern ? 'check' : 'check_circle'"
                  :aria-pressed="affiliate_order.status === 'ACCEPT'"
                  size="small"
                  value="ACCEPT"
                >{{ $t("global.actions.accept") }}</v-btn>
                <v-btn
                  :loading="busy_affiliate === 'REJECT'"
                  :class="modern ? 'b-order-payment-table__affiliate-reject' : 'ms-1 -red'"
                  :prepend-icon="modern ? 'close' : 'cancel'"
                  :aria-pressed="affiliate_order.status === 'REJECT'"
                  size="small"
                  value="REJECT"
                >{{ $t("global.actions.reject") }}</v-btn>
              </v-btn-toggle>
              <span v-else-if="!modern">{{ affiliate_order.status }}</span>
            </div>
          </td>
        </tr>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Cashback ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <b-order-payment-row-cashback
          v-if="payment"
          :readonly="isRolePanel"
          key="cashback"
          :order="order"
          :modern="modern"
        >
        </b-order-payment-row-cashback>

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 🛕 ROW ▶ Selldone Fee ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

        <tr v-if="wage" class="text-start">
          <td>
            <img
              class="mx-2"
              height="24"
              src="../../../../assets/icons/samin-token.svg"
              alt=""
            />
            <span class="d-inline-flex" tabindex="0">
              {{ $t("process_center.payment_widget.samin.title") }}
              <v-tooltip
                :text="$t(modern ? 'process_center.modern.payment_fee_help' : 'process_center.payment_widget.samin.description')"
                activator="parent"
                :content-class="modern ? 'sd-modern-tooltip text-start' : 'text-start'"
                :location="modern ? 'top' : 'bottom'"
                :max-width="modern ? undefined : 320"
                :open-on-click="modern ? true : undefined"
                open-on-focus
                open-on-hover
              />
            </span>
          </td>
          <td class="text-left">
            <u-price :amount="wage" :currency="order.currency"></u-price>
          </td>
          <td class="b-order-payment-table__fee-account">
            <b-account-box
              v-if="linked_account"
              :account="linked_account"
              :readonly="isRolePanel"
              :activator-color="modern ? 'on-surface' : undefined"
              compact
            />
          </td>

          <td :class="modern ? 'text-start' : 'text-center'">
            <span v-if="modern" class="b-order-payment-table__fee-rate">
              {{ numeralFormat(wage / final_price, "0.[00]%") }}
              <v-btn class="sd-modern-icon-button sd-modern-info-button" icon variant="text" :aria-label="$t('process_center.payment_widget.samin.percent')">
                <v-icon size="14" aria-hidden="true">info_outline</v-icon>
                <v-tooltip activator="parent" location="top" :open-on-focus="true" :open-on-click="true" content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.payment_fee_percent_help') }}</v-tooltip>
              </v-btn>
            </span>
            <v-chip
              v-else
              :title="
                $t('process_center.payment_widget.samin.tooltip') +
                ' : ' +
                ((100 * wage) / final_price).toFixed(2) +
                '%'
              "
              color="#fafafa"
              size="small"
              variant="flat"
            >
              <v-icon color="green" size="12" start>
                fa:fas fa-dot-circle
              </v-icon>
              {{ $t("process_center.payment_widget.samin.percent") }}
              :
              {{ numeralFormat(wage / final_price, "0.[00]%") }}
            </v-chip>
          </td>
        </tr>

        <!-- ╺╺╺╺╺╺╺╺╺ 💸 Selldone Fee Cashback · Payment Ledger Row ╺╺╺╺╺╺╺╺╺ -->
        <b-order-payment-row-fee-cashback
          v-if="order.selldone_fee_cashbacks?.length"
          :accounts="shop.accounts || []"
          :cashbacks="order.selldone_fee_cashbacks"
          :payment-stages="order.cod_deposit ? {
            advance: order.cod_advance_payment,
            balance: order.cod_balance_payment,
            currency: order.cod_deposit.currency,
            canceled: order.status === 'Canceled',
          } : null"
          :is-role-panel="isRolePanel"
          :modern="modern"
        />
        <!-- ╺╺╺╺╺╺╺╺╺ 💸 End Selldone Fee Cashback · Payment Ledger Row ╺╺╺╺╺╺╺╺╺ -->
        </template>
      </tbody>
    </template>
  </v-table>

  <!-- █████████████████████████ Dialog > Edit Bill █████████████████████████ -->

  <v-bottom-sheet
    v-if="!isRolePanel && !serviceBillLocked(order, selected_bill)"
    v-model="edit_bill_dialog"
    max-width="680"
    width="98vw"
    content-class="rounded-t-xl"
  >
    <v-card v-if="selected_bill" rounded="t-xl" class="text-start">
      <v-card-title
        >{{ $t("process_center.payment_widget.edit_bill_dialog.title") }}
      </v-card-title>

      <v-card-text class="text-start">
        <div class="mb-5">
          {{ $t("process_center.payment_widget.edit_bill_dialog.message") }}
        </div>
        <u-price-input
          v-model="bill_price"
          :decimal="currency.floats"
          :disabled="!currency"
          :label="
            $t('process_center.payment_widget.add_bill_dialog.amount_input')
          "
          :rules="[GlobalRules.required()]"
          :suffix="$t(currency.name)"
          class="price-input strong-field"
          placeholder="0.00"
          required
        >
        </u-price-input>

        <div class="widget-buttons">
          <v-btn
            :variant="
              bill_price === bills_remains + selected_bill.price
                ? 'text'
                : 'elevated'
            "
            color="primary"
            size="x-large"
            @click="
              bill_price = bills_remains + selected_bill.price;
              $forceUpdate();
            "
          >
            <v-icon start>refresh</v-icon>
            Set remains amount:
            <u-price
              :amount="bills_remains + selected_bill.price"
              :currency="order.currency"
            ></u-price>
          </v-btn>
        </div>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn
            size="x-large"
            variant="text"
            @click="edit_bill_dialog = false"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            :disabled="bill_price <= 0"
            :loading="busy_edit_bill"
            color="success"
            size="x-large"
            @click="editBillPrice()"
          >
            <v-icon start>save</v-icon>
            {{ $t("process_center.payment_widget.edit_bill_dialog.action") }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>

  <!-- █████████████████████████ Dialog > Add Bill █████████████████████████ -->

  <v-bottom-sheet
    v-if="!isRolePanel && !serviceBillLocked(order)"
    v-model="add_bill_dialog"
    max-width="680"
    width="98vw"
    content-class="rounded-t-xl"
  >
    <v-card rounded="t-xl" class="text-start">
      <v-card-title>
        <v-icon class="me-2">note_add</v-icon>
        {{ $t("process_center.payment_widget.add_bill_dialog.title") }}
      </v-card-title>

      <v-card-text class="text-start">
        <div class="mb-5">
          {{ $t("process_center.payment_widget.add_bill_dialog.message") }}
        </div>
        <u-price-input
          v-model="bill_price"
          :decimal="currency.floats"
          :disabled="!currency"
          :label="
            $t('process_center.payment_widget.add_bill_dialog.amount_input')
          "
          :rules="[GlobalRules.required()]"
          :suffix="$t(currency.name)"
          class="price-input strong-field"
          placeholder="0.00"
          required
        >
        </u-price-input>

        <div class="widget-buttons">
          <v-btn
            :variant="bill_price === bills_remains ? 'text' : 'flat'"
            color="#000"
            size="x-large"
            @click="
              bill_price = bills_remains;
              $forceUpdate();
            "
          >
            <v-icon start>restart_alt</v-icon>
            Set remains amount:
            <u-price
              :amount="bills_remains"
              :currency="order.currency"
            ></u-price>
          </v-btn>
        </div>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn size="x-large" variant="text" @click="add_bill_dialog = false">
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            :disabled="bill_price <= 0"
            :loading="busy_add_bill"
            color="primary"
            variant="elevated"
            size="x-large"
            @click="addBill()"
          >
            <v-icon start>add_box</v-icon>
            {{ $t("process_center.payment_widget.add_bill_dialog.action") }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>

  <!-- █████████████████████████ Dialog > Confirm Cash Payment (For bill only) █████████████████████████ -->

  <v-bottom-sheet
    v-if="!isRolePanel && !serviceBillLocked(order, selected_bill_to_pay)"
    v-model="dialog_pay_bill_by_cash"
    max-width="680"
    width="98vw"
    content-class="rounded-t-xl"
  >
    <v-card v-if="selected_bill_to_pay" rounded="t-xl" class="text-start">
      <v-card-title
        >{{
          $t("process_center.payment_widget.bill_cash_payment_dialog.title")
        }}
      </v-card-title>

      <v-card-text class="text-start">
        <div class="mb-5">
          {{
            $t("process_center.payment_widget.bill_cash_payment_dialog.message")
          }}
        </div>

        <u-smart-verify v-model="accept_action"></u-smart-verify>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn
            size="x-large"
            variant="text"
            @click="dialog_pay_bill_by_cash = false"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>

          <v-btn
            v-for="item in cashGateways"
            :key="item.code"
            :class="{ disabled: !accept_action }"
            :loading="busy_pay"
            color="success"
            height="64"
            rounded
            size="x-large"
            variant="elevated"
            @click="
              confirmCashPaymentForBill(selected_bill_to_pay, item.gateway.code)
            "
          >
            <img
              :src="getShopImagePath(item.gateway.icon)"
              :width="24"
              class="mx-2"
              alt="Cash Payment"
            />

            <p class="my-0 mx-2">
              {{ item.gateway.name }}
              <br />
              <span class="small mx-2">
                {{
                  $t(
                    "process_center.payment_widget.bill_cash_payment_dialog.action",
                  )
                }}
              </span>
            </p>
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-bottom-sheet>

  <!-- █████████████████████████ Dialog > Confirm DIR (Direct transfer money) Payment █████████████████████████ -->

  <v-bottom-sheet
    v-if="!isRolePanel"
    v-model="dialog_customer_pay_money_dir"
    content-class="rounded-t-xl"
    max-width="680"
    width="98vw"
  >
    <v-card class="text-start" rounded="t-xl">
      <v-card-title>
        {{ $t("process_center.payment_widget.pay_dir_dialog.title") }}
      </v-card-title>

      <v-card-text class="text-start">
        <div class="mb-5">
          {{ $t("process_center.payment_widget.pay_dir_dialog.message") }}
        </div>
        <div class="rounded-lg pa-2 border my-3">
          <v-img
            v-for="im in receipt_images"
            :key="im"
            :src="getShopImagePath(im)"
            class="pointer-zoom-in"
            height="auto"
            rounded="lg"
            width="100%"
            @click="showFullscreen"
            alt="Receipt"
          ></v-img>
        </div>
        <u-smart-verify v-model="accept_action"></u-smart-verify>
      </v-card-text>

      <v-card-actions>
        <div class="widget-buttons">
          <v-btn
            size="x-large"
            variant="text"
            @click="dialog_customer_pay_money_dir = false"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            v-for="item in dirGateways"
            :key="item.code"
            :class="{ disabled: !accept_action }"
            :loading="busy_pay"
            color="success"
            height="64"
            rounded
            size="x-large"
            variant="flat"
            @click="confirmDIRPaymentCompleted(item.gateway.code)"
          >
            <img
              :src="getShopImagePath(item.gateway.icon)"
              :width="24"
              class="mx-2"
              alt="Direct Transfer"
            />

            <p class="my-0 mx-2">
              {{ item.gateway.name }}
              <br />
              <span class="small mx-2">
                {{
                  $t(
                    "process_center.payment_widget.pay_dir_dialog.confirm_action",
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
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import UPaymentCard from "../../../../ui/payment/card/UPaymentCard.vue";
import ProductsDenseImagesCircles from "../../../../storefront/product/products-dense-images-circles/ProductsDenseImagesCircles.vue";
import VariantItemViewMicro from "../../../../storefront/product/variant/VariantItemViewMicro.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import BOrderPaymentRowPending from "../../../order/payment/row/pending/BOrderPaymentRowPending.vue";
import BOrderPaymentRowGiftcard from "../../../order/payment/row/giftcard/BOrderPaymentRowGiftcard.vue";
import BOrderPaymentRowPayment from "../../../order/payment/row/payment/BOrderPaymentRowPayment.vue";
import BillingPeriod from "@selldone/core-js/enums/subscription/BillingPeriod";
import BOrderPaymentRowTax from "../../../order/payment/row/tax/BOrderPaymentRowTax.vue";
import { TransactionStatus } from "@selldone/core-js/enums/payment/TransactionStatus";
import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import USmartVerify from "../../../../ui/smart/verify/USmartVerify.vue";
import { Basket, Bill, PriceHelper, ShopOptionsHelper } from "@selldone/core-js";
import BOrderPaymentRowWallet from "@selldone/components-vue/backoffice/order/payment/row/wallet/BOrderPaymentRowWallet.vue";
import BOrderPaymentRowCashback from "@selldone/components-vue/backoffice/order/payment/row/cashback/BOrderPaymentRowCashback.vue";
import BOrderPaymentRowFeeCashback from "@selldone/components-vue/backoffice/order/payment/row/fee-cashback/BOrderPaymentRowFeeCashback.vue";
import BAccountBox from "@selldone/components-vue/backoffice/account/box/BAccountBox.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import ClubMixin from "@selldone/components-vue/mixin/club/ClubMixin.ts";
import ImageMixin from "@selldone/components-vue/mixin/image/ImageMixin.ts";

/** Only the checkout flow can issue or collect the service balance bill. */
function serviceBillLocked(order, bill?: { id: number }) {
  const deposit = order?.service_deposit;
  return !!(deposit && (!deposit.settled || Number(bill?.id) === deposit.bill_id));
}

export default {
  name: "BOrderPaymentTable",
  mixins: [DateMixin, ClubMixin, ImageMixin],

  components: {
    BAccountBox,
    BOrderPaymentRowFeeCashback,
    BOrderPaymentRowCashback,
    BOrderPaymentRowWallet,
    USmartVerify,
    UPriceInput,
    BOrderPaymentRowTax,

    BOrderPaymentRowPayment,
    BOrderPaymentRowGiftcard,
    BOrderPaymentRowPending,

    VariantItemViewMicro,
    ProductsDenseImagesCircles,
    UPaymentCard,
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
    taxDetailsOutsideLedger: Boolean,
    modern: { type: Boolean, default: false },
    incentiveRoutes: { type: Object, default: () => ({}) },
    shippingMethodRoute: { type: Object, default: null },
    billDisplay: {
      type: String,
      default: 'inline',
      validator: (value: string) => ['inline', 'none', 'only'].includes(value),
    },
  },

  data: function () {
    return {
      TransactionStatus: TransactionStatus,

      ProductType: ProductType,

      BillStatus: Bill.Status,

      dialog_customer_pay_money_dir: false,
      accept_action: false,

      PhysicalOrderStates: Basket.PhysicalOrderStates,

      busy_check: false,

      busy_affiliate: false,
      affiliate_help_open: false,
      shipping_method_help_open: false,

      busy_pay: false,

      expanded_bill: null,

      //---------------------------------------------
      add_bill_dialog: false,
      bill_price: 0,
      busy_add_bill: false,

      //---------------------------------------------
      busy_update_bill_status: null,

      //---------------------------------------------
      edit_bill_dialog: false,
      selected_bill: null,
      busy_edit_bill: false,

      //---------------------------------------------
      dialog_pay_bill_by_cash: false,
      selected_bill_to_pay: null,

      //---------------------------------------------
      show_tax_detail: false,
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
    isAvocado() {
      return this.order.type === "AVO";
    },
    isPOS() {
      return this.order.type === "POS";
    },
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
      return !this.isRolePanel && this.isService && !serviceBillLocked(this.order);
    },

    isPayed() {
      return this.order.status === "Payed";
    },

    card() {
      if (!this.payment) return null;
      return this.payment.card;
    },
    payment() {
      return this.order.payment;
    },

    advance_payment() {
      return this.order.cod_deposit?.paid ? this.order.cod_advance_payment : null;
    },

    has_collected_cod_pair() {
      return Boolean(this.advance_payment && this.payment?.gateway?.code?.startsWith("cod_"));
    },

    is_stripe_advance() {
      return this.advance_payment?.gateway?.code?.startsWith('stripe_') === true;
    },

    can_check_advance_payment() {
      // The order response includes the check reference only for the authorized shop.
      return !this.isRolePanel && this.is_stripe_advance && Boolean(this.advance_payment.unique_id)
        && Boolean(this.shop?.id) && String(this.getShop?.()?.id) === String(this.shop.id)
        && Boolean(this.readShopAccess?.('ACCOUNTING'));
    },

    gateway() {
      if (!this.payment) return null;
      return this.payment.gateway;
    },

    transactions_pending() {
      const advance = this.advance_payment;
      return advance ? this.order.transactions_pending?.filter((transaction) =>
        transaction.gateway_code !== advance.gateway?.code || String(transaction.id) !== String(advance.id),
      ) : this.order.transactions_pending;
    },

    billing_details() {
      if (!this.payment) return null;
      return this.payment.billing_details;
    },

    dirGateways() {
      if (!this.order) return null;
      return this.shop.shop_gateways.filter(
        (item) =>
          item.gateway.dir && item.gateway.currency === this.order.currency,
      );
    },

    cashGateways() {
      if (!this.order) return null;
      return this.shop.shop_gateways.filter(
        (item) =>
          item.gateway.cash && item.gateway.currency === this.order.currency,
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

    wage() {
      /*🎗️ For auto created basket by subscriptions, we get wage on the bill payment step!*/
      if (this.order.subscription_id) return 0;

      let out = 0;

      if (this.gift_cards)
        this.gift_cards.forEach((item) => {
          out += item.wage;
        });

      // 🟡 💶 Wage of bills:
      if (this.bills?.length) {
        this.bills.forEach((bill) => {
          if (bill.payment)
            // Payment wage
            out += bill.payment.wage;

          if (bill.gift_cards)
            // Giftcard wages
            bill.gift_cards.forEach((item) => {
              out += item.wage;
            });
        });
      }

      // Include the checkout fee even after the balance bill is issued.
      if (!this.bills?.length || this.order.service_deposit) {
        if (this.payment) out += this.payment.wage;
        if (this.advance_payment) out += this.advance_payment.wage;
      }

      return out;
    },

    delivery_info() {
      return this.order.delivery_info;
    },
    shop_transportation() {
      const type = this.delivery_info?.type;
      return type ? this.shop.transportations?.find((method) => method.type === type) : null;
    },
    transportationTypeObject() {
      if (!this.delivery_info) return null;
      return ShopTransportations[this.delivery_info.type];
    },
    shippingMethodName() {
      const type = this.transportationTypeObject;
      return this.shop_transportation?.title || (type ? this.$t(type.name) : '');
    },
    shippingMeasurements() {
      if (!this.modern || !this.transportationTypeObject) return [];
      const delivery = this.delivery_info;
      return [
        { label: 'global.commons.weight', value: Number(delivery.weight), unit: ShopOptionsHelper.GetMassUnit(this.shop) },
        { label: 'global.commons.distance', value: Number(delivery.distance), unit: delivery.distance_unit || ShopOptionsHelper.GetDistanceUnit(this.shop) },
      ].filter(({ value }) => Number.isFinite(value) && value > 0);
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
    affiliate_product_ids() {
      return Object.keys(this.affiliate_order?.products ?? {});
    },
    affiliate_rate() {
      if (this.affiliate?.percent == null) return null;
      const rate = Number(this.affiliate.percent);
      return Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : null;
    },
    affiliate_status_label() {
      const { status } = this.affiliate_order;
      const labels = {
        PENDING: "affiliate_workspace.orders.pending",
        ACCEPT: "affiliate_workspace.orders.accepted",
        REJECT: "affiliate_workspace.orders.rejected",
      };
      return Object.hasOwn(labels, status) ? this.$t(labels[status]) : status;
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

    total_price() {
      return this.order.price;
    },

    tax() {
      return this.has_tax_detail ? this.items_tax_amount : this.order.tax;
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
    bills_remains() {
      /*
      SERVICE: If all items' pricing is 'FIX', then the customer was asked to pay on checkout.
       */
      const pre_paid_service_order = this.payment ? this.payment.amount : 0;

      if (!this.bills) return this.order.price - pre_paid_service_order;

      let sum = pre_paid_service_order;
      this.bills.forEach((bill) => {
        if (bill.status !== Bill.Status.CANCELED.code)
          // Only payed and pending bills!
          sum += bill.price;
      });
      return this.order.price - sum;
    },

    receipt_images() {
      return (
        this.transactions_pending &&
        this.transactions_pending.map(
          (i) => i.billing_details && i.billing_details.receipt,
        )
      );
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

    bills_count() {
      return this.order.bills_count;
    },
    remainingBillsCount() {
      return Math.max(0, (this.bills_count || 0) - (this.bills?.length || 0));
    },

    //------------------- Tax -------------------
    has_tax_detail() {
      return this.items.some(
        (i) =>
          i.tax &&
          (i.tax.amount !== undefined ||
            i.tax.shipping !== undefined ||
            i.tax.error),
      );
    },

    items_tax_amount() {
      const out = this.items.reduce((sum, item) => {
        const amount = Number(item.tax?.amount);
        return sum + (Number.isFinite(amount) ? amount : 0);
      }, 0);

      return PriceHelper.FixPrecisionForCurrency(out, this.order.currency);
    },

    total_cross_sells_discount() {
      return this.order.items.reduce((accumulator, item) => {
        return accumulator + item.cross_dis;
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
  methods: {
    billStatusLabel(bill) {
      const status = Object.values(this.BillStatus).find((item) => item.code === bill.status);
      return status ? this.$t(status.title) : bill.status || this.$t('process_center.modern.subscription_status_unknown');
    },
    //――――――――――――――――――――――― Check payment status ―――――――――――――――――――――――

    showConfirmPaymentDir() {
      if (this.isRolePanel) return;
      this.accept_action = false;
      this.dialog_customer_pay_money_dir = true;
    },

    checkAdvancePaymentStatus() {
      if (!this.can_check_advance_payment) return;
      const { gateway, unique_id } = this.advance_payment;
      return this.checkPaymentStatus(gateway.code, unique_id, gateway.name, true);
    },

    checkPaymentStatus(gateway_code, unique_id, gateway_name, refreshOrder = false) {
      // Keep role ledgers readable without granting shop payment operations.
      if (this.isRolePanel || this.busy_check) return;
      this.busy_check = true;
      const shopId = this.shop.id;
      const orderId = this.order.id;

      return axios
        .get(
          window.API.GET_CHECK_PAYMENT_GATEWAY(
            shopId,
            gateway_code,
            unique_id,
          ),
        )
        .then(({ data }) => {
          if (refreshOrder && (this.shop.id !== shopId || this.order.id !== orderId)) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            if (refreshOrder) this.$emit("fetch-order");
            if (data.success) {
              // If changed status request refresh order:
              if (
                !refreshOrder && (!this.payment || this.payment.status !== data.transaction_status)
              )
                this.$emit("fetch-order");

              NotificationService.showSuccessAlert(
                null,
                this.$t(
                  "process_center.payment_widget.notifications.pay_confirm_message",
                  {
                    payment_at: this.getLocalTimeString(data.payment_at),
                    gateway_name: gateway_name,
                  },
                ) +
                  `<br>Last status: ${data.status}` +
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

    //――――――――――――――――――――――― DIR > Confirm payment ―――――――――――――――――――――――

    confirmDIRPaymentCompleted(gateway_code) {
      if (this.isRolePanel) return;
      this.busy_pay = true;

      axios
        .post(
          window.API.POST_CONFIRM_DIR_PAYMENT_MANUALLY(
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
              this.$t("process_center.notifications.pay_dir_success"),
            );
            this.$emit("fetch-order");
            this.order.status = data.status;
            this.dialog_customer_pay_money_dir = false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_pay = false;
        });
    },

    //――――――――――――――――――――――― Update Affiliate status ―――――――――――――――――――――――

    updateAffiliateStatus(status) {
      if (this.isRolePanel || this.busy_affiliate) return;
      const affiliateOrder = this.affiliate_order;
      if (
        !this.affiliate ||
        !affiliateOrder ||
        (status !== "ACCEPT" && status !== "REJECT") ||
        affiliateOrder.status === status
      ) {
        return;
      }

      this.busy_affiliate = status;
      return axios
        .post(
          window.API.POST_UPDATE_AFFILIATE_STATUS(
            this.$route.params.shop_id,
            this.affiliate.id,
            affiliateOrder.id,
          ),
          {
            status: status,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(null, this.$t("affiliate_orders.notifications.update_success"));
            affiliateOrder.status = data.status;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_affiliate = null;
        });
    },

    //――――――――――――――――――――――― Add Payment (Service) ―――――――――――――――――――――――
    serviceBillLocked,
    showAddPayment(price = 0) {
      if (this.isRolePanel || serviceBillLocked(this.order)) return;
      this.add_bill_dialog = true;
      this.bill_price = price;
    },
    addBill() {
      if (this.isRolePanel || serviceBillLocked(this.order)) return;
      this.busy_add_bill = true;
      axios
        .post(window.API.POST_ADD_BILL(this.shop.id, this.order.id), {
          price: this.bill_price,
        })
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("process_center.notifications.new_bill_success"),
            );
            this.add_bill_dialog = false;
            this.AddOrUpdateItemByID(this.order.bills, data.bill);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_add_bill = false;
        });
    },

    editBillPrice() {
      if (this.isRolePanel || serviceBillLocked(this.order, this.selected_bill)) return;
      this.busy_edit_bill = true;
      axios
        .put(
          window.API.PUT_EDIT_BILL_PRICE(
            this.shop.id,
            this.order.id,
            this.selected_bill.id,
          ),
          {
            price: this.bill_price,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("process_center.notifications.edit_bill_success"),
            );
            this.edit_bill_dialog = false;
            this.AddOrUpdateItemByID(this.order.bills, data.bill);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_edit_bill = false;
        });
    },
    updateBillStatus(bill, status) {
      if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
      this.busy_update_bill_status = bill.id + status;
      axios
        .put(
          window.API.PUT_UPDATE_BILL_STATUS(
            this.shop.id,
            this.order.id,
            bill.id,
          ),
          {
            status: status,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t(
                "process_center.notifications.update_bill_status_success",
              ),
            );
            this.AddOrUpdateItemByID(this.order.bills, data.bill);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_update_bill_status = null;
        });
    },
    showEditBill(bill) {
      if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
      this.edit_bill_dialog = true;
      this.bill_price = bill.price;
      this.selected_bill = bill;
    },

    deleteBill(bill) {
      if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
      NotificationService.openDangerAlert(
        this.$t("process_center.delete_bill_dialog.title"),
        this.$t("process_center.delete_bill_dialog.message"),
        this.$t("process_center.delete_bill_dialog.action"),
        () => {
          if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
          axios
            .delete(
              window.API.DELETE_BILL(this.shop.id, this.order.id, bill.id),
            )
            .then(({ data }) => {
              if (data.error) {
                NotificationService.showErrorAlert(null, data.error_msg);
              } else {
                NotificationService.showSuccessAlert(null, "Bill has been deleted.");
                this.DeleteItemByID(this.order.bills, bill.id);
              }
            })
            .catch((error) => {
              NotificationService.showLaravelError(error);
            })
            .finally(() => {});
        },
      );
    },

    //――――――――――――――――――――――― Bill > Confirm payment (Cash gateways) ―――――――――――――――――――――――
    showManuallyPayment(bill) {
      if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
      this.selected_bill_to_pay = bill;
      this.accept_action = false;
      this.dialog_pay_bill_by_cash = true;
    },
    confirmCashPaymentForBill(bill, gateway_code) {
      if (this.isRolePanel || serviceBillLocked(this.order, bill)) return;
      this.busy_pay = true;
      axios
        .post(
          window.API.POST_CONFIRM_CASH_PAYMENT_FOR_BILL_MANUALLY(
            this.$route.params.shop_id,
            this.$route.params.basket_id,
            bill.id,
            gateway_code,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t(
                "process_center.notifications.set_payment_in_cash_success",
              ),
            );
            this.$emit("fetch-order");
            this.order.status = data.status;
            this.dialog_pay_bill_by_cash = false;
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
.b-order-payment-table__advance-check {
  max-inline-size: 100%;
  margin-block-start: 4px;
  text-align: start;

  :deep(.v-btn__content) { min-inline-size: 0; white-space: normal; }
}

:deep(tr:is(.b-order-payment-table__split-start, .b-order-payment-table__split-end)) {
  position: relative;
}

// Keep the marker inside a real cell so it never participates in table column sizing.
:deep(tr:is(.b-order-payment-table__split-start, .b-order-payment-table__split-end) > td:first-child::before) {
  content: "";
  position: absolute;
  inset-block: 0;
  inset-inline-start: var(--payment-rail-inset, 1px);
  inline-size: 2px;
  background-color: rgb(var(--v-theme-on-surface));
  pointer-events: none;
}

:deep(tr.b-order-payment-table__split-start > td:first-child::before) {
  inset-block-start: 7px;
  inset-block-end: var(--payment-rail-seam-gap, -1px);
  border-start-start-radius: 2px;
  border-start-end-radius: 2px;
}

:deep(tr.b-order-payment-table__split-end > td:first-child::before) {
  inset-block-start: var(--payment-rail-seam-gap, 0px);
  inset-block-end: 7px;
  border-end-start-radius: 2px;
  border-end-end-radius: 2px;
}

.b-order-payment-table--modern {
  --payment-row-padding-block: 9px;
  --payment-rail-inset: -6px;

  font-family: inherit;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));

  .b-order-payment-table__discount-details {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
  }

  .b-order-payment-table__discount-detail {
    display: inline-flex;
    align-items: baseline;
  }

  .b-order-payment-table__affiliate {
    --payment-row-padding-block: 7px;
  }

  .b-order-payment-table__affiliate-heading {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
  }

  .b-order-payment-table__affiliate-products { grid-column: 2; }

  .b-order-payment-table__affiliate-terms,
  .b-order-payment-table__affiliate-status {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px 8px;
  }

  .b-order-payment-table__affiliate-terms { margin-block-start: 3px; }

  .b-order-payment-table__affiliate-rate {
    display: inline-flex;
    inline-size: 48px;
    block-size: 4px;
    border-radius: 2px;
    background: var(--sd-modern-border);

    > span {
      border-radius: inherit;
      background: rgb(var(--v-theme-primary));
    }
  }

  .b-order-payment-table__affiliate-status {
    .b-order-payment-table__affiliate-accept { --affiliate-selection-color: var(--v-theme-success); }
    .b-order-payment-table__affiliate-reject { --affiliate-selection-color: var(--v-theme-error); }

    :deep(.v-btn.v-btn--active[aria-pressed="true"]) {
      background: color-mix(in srgb, rgb(var(--affiliate-selection-color)) 40%, rgb(var(--v-theme-surface)));
    }

    :deep(.v-btn__content) { white-space: normal; }
  }

  :deep(> .v-table__wrapper) { overflow: visible; }
  :deep(> .v-table__wrapper > table) { table-layout: fixed; width: 100%; }
  :deep(> .v-table__wrapper > table > thead > tr > th) { min-width: 0 !important; padding-inline: 9px !important; }
  :deep(> .v-table__wrapper > table > thead > tr > th:first-child) { width: 26%; }
  :deep(> .v-table__wrapper > table > thead > tr > th:nth-child(2)) { width: 15%; }
  :deep(> .v-table__wrapper > table > thead > tr > th:nth-child(3)) { width: 30%; }
  :deep(> .v-table__wrapper > table > tbody > tr > td) { min-width: 0 !important; height: auto !important; padding: var(--payment-row-padding-block) 9px !important; font-family: inherit; font-size: 12px; font-weight: 400; line-height: 18px; vertical-align: middle; overflow-wrap: anywhere; }
  :deep(> .v-table__wrapper > table > tbody > tr > td:nth-child(2)) { font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  :deep(> .v-table__wrapper > table > tbody > tr > td:nth-child(4)) { text-align: start !important; }
  :deep(.sd-modern-button--inline) { margin: 0 !important; box-shadow: none; }
  .b-order-payment-table__fee-rate { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; line-height: 18px; font-weight: 400; }
  .b-order-payment-table__club-tier {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;

    > img { flex: none; object-fit: contain; }
  }
  .b-order-payment-table__resource-link {
    display: inline-flex;
    align-items: center;
    max-inline-size: 100%;
    color: inherit;
    text-decoration: none;

    > span { display: inline-flex; align-items: baseline; gap: 4px; min-inline-size: 0; border-block-end: 1px solid currentColor; }
    :deep(.v-icon) { flex: none; }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }

    @media (max-width: 680px), (pointer: coarse) { min-block-size: 44px; }
  }
  .b-order-payment-table__fee-account > :deep(.v-btn) {
    margin-block: 0 !important;
    height: 32px !important;

    @media (max-width: 680px), (pointer: coarse) {
      min-height: 44px;
    }
  }
  .b-order-payment-table__bill-help { display: flex; align-items: center; gap: 4px; color: var(--sd-modern-muted); }
  .b-order-payment-table__bill-help p { margin: 0; font-size: 11px; line-height: 17px; }
  .b-order-payment-table__bill-state { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .b-order-payment-table__bill-toggle { margin-inline-start: 10px; }

  .b-order-payment-table__service-bill {
    --payment-row-padding-block: 6px;
    --bill-control-size: 34px;
    --sd-modern-icon-button-size: var(--bill-control-size);

    @media (max-width: 680px), (pointer: coarse) {
      --bill-control-size: 44px;
    }
  }

  .b-order-payment-table__bill-identity {
    gap: 8px;

    small { color: var(--sd-modern-muted); }
    > .v-icon { flex: none; }
  }

  .b-order-payment-table__bill-caption {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .b-order-payment-table__bill-actions {
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 6px;

    :deep(.widget-toggle) {
      flex: 0 1 auto;
      flex-wrap: nowrap;
      max-inline-size: 100%;
      min-height: 0;
      margin: 0;
      padding: 4px;
      background: var(--sd-modern-inset);
    }

    :deep(.widget-toggle > .v-btn) {
      min-width: 0;
      height: var(--bill-control-size);
      min-height: var(--bill-control-size) !important;
      padding-inline: 8px;
    }

    .b-order-payment-table__bill-toggle { margin-inline-start: 0; }
  }
  :deep(> .v-table__wrapper > table > tbody > tr > td:first-child > img),
  :deep(> .v-table__wrapper > table > tbody > tr > td:first-child > div > img) { width: 21px; height: 21px; margin-inline: 0 9px !important; }
  :deep(.v-btn:not(.sd-modern-icon-button, .sd-modern-button--x-large)) { font-family: inherit; font-size: 12px; font-weight: 500; letter-spacing: 0; text-indent: 0; }
  :deep(.v-btn__content) { font: inherit; letter-spacing: 0; }
  :deep(.v-chip) { background: transparent !important; color: inherit; font-family: inherit; font-size: 11px; font-weight: 400; }
  :deep(.v-chip__underlay) { display: none; }
  :deep(.small), :deep(small) { font-size: 11px; line-height: 17px; font-weight: 400; }
  :deep(.text-subtitle-2) { font-family: inherit !important; font-size: 12px !important; font-weight: 400; line-height: 18px; }
  :deep(.u--price) { font-size: 13px; font-weight: 400; }
  :deep(.u--price .small) { font-size: inherit !important; font-weight: 400; }
  :deep(.border-top-medium > td) { border-block-start: 1px solid rgba(var(--v-theme-on-surface), .6); }
  :deep(.sd-modern-info-button) { vertical-align: middle; }

  &.b-order-payment-table--bills {
    --payment-row-padding-block: 12px;

    :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td:first-child) { width: 33%; }
    :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td:nth-child(2)) { width: 15%; }
    :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td:nth-child(3)) { width: 27%; }
    :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td:nth-child(4)) { width: 25%; }
    :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td:first-child b) { font-size: 12px; line-height: 18px; font-weight: 500; }
    @media (max-width: 680px) {
      :deep(> .v-table__wrapper > table > tbody > tr.b-order-payment-table__bill-row > td) { width: auto !important; }
    }
  }

  @media (min-width: 801px) {
    &.b-order-payment-table--workspace {
      // The scroll container clips the outside edge, so leave a gap at the inner divider.
      --payment-rail-inset: 1px;
      --payment-rail-seam-gap: 2px;
      :deep(> .v-table__wrapper) { overflow-x: auto; }
      :deep(> .v-table__wrapper > table) { min-width: 540px; }
      :deep(> .v-table__wrapper > table > thead > tr > th),
      :deep(> .v-table__wrapper > table > tbody > tr > td) { padding-inline: 5px !important; }
      :deep(> .v-table__wrapper > table > thead > tr > th:first-child) { width: 25%; }
      :deep(> .v-table__wrapper > table > thead > tr > th:nth-child(2)) { width: 17%; }
      :deep(> .v-table__wrapper > table > thead > tr > th:nth-child(3)) { width: 26%; }
      :deep(> .v-table__wrapper > table > tbody > tr > td) { font-size: 11px; line-height: 17px; }
      :deep(> .v-table__wrapper > table > tbody > tr > td:first-child > img),
      :deep(> .v-table__wrapper > table > tbody > tr > td:first-child > div > img) { width: 16px; height: 16px; margin-inline-end: 5px !important; }
      :deep(.u--price) { font-size: 12px; }
    }
  }
  @media (min-width: 681px) {
    :deep(> .v-table__wrapper > table > thead > tr > th:first-child),
    :deep(> .v-table__wrapper > table > tbody > :is(.b-order-payment-table__bill-row, .b-order-payment-table__service-bill) > td:first-child) { padding-inline-start: 12px !important; }
    :deep(> .v-table__wrapper > table > thead > tr > th:last-child),
    :deep(> .v-table__wrapper > table > tbody > :is(.b-order-payment-table__bill-row, .b-order-payment-table__service-bill) > td:last-child) { padding-inline-end: 12px !important; }
  }
  @media (max-width: 680px) {
    --payment-rail-inset: -7px;
    :deep(> .v-table__wrapper > table > thead) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    :deep(> .v-table__wrapper > table > tbody > tr) { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 9px; padding-block: var(--payment-row-padding-block); border-block-end: 1px solid var(--sd-modern-border); }
    :deep(> .v-table__wrapper > table > tbody > :is(.b-order-payment-table__bill-row, .b-order-payment-table__service-bill)) { padding-inline: 12px; }
    :deep(> .v-table__wrapper > table > tbody > tr > td) { padding: 0 !important; border: 0 !important; min-width: 0; max-width: 100%; font-size: 12px; }
    :deep(> .v-table__wrapper > table > tbody > tr > td:first-child) { grid-column: 1; grid-row: 1; }
    :deep(> .v-table__wrapper > table > tbody > tr > td:nth-child(2)) { grid-column: 2; grid-row: 1; text-align: end !important; }
    :deep(> .v-table__wrapper > table > tbody > tr > td:nth-child(n + 3)) { grid-column: 1 / -1; padding-inline-start: 30px !important; text-align: start !important; }
    :deep(> .v-table__wrapper > table > tbody > tr > td:empty) { display: none; }
    :deep(> .v-table__wrapper > table > tbody > tr:has(> td[colspan])) { display: block; }
    :deep(> .v-table__wrapper > table > tbody > tr > td[colspan]) { display: block; width: 100%; }
    :deep(.min-width-200), :deep(.min-width-150) { min-width: 0 !important; }
    :deep(.widget-buttons) { margin: 8px 0; }
    :deep(.widget-toggle) { flex-wrap: wrap; height: auto; }
    :deep(.v-btn:not(.sd-modern-button--x-large)) { min-height: 44px; }
  }
}
</style>
