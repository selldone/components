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
  <!-- ━━━━━━━━━━━━━━━━━━━━━━ Modern (Refined) vendor row: lives inside BOrderDashboardVendors ━━━━━━━━━━━━━━━━━━━━━━ -->
  <div v-if="modern" class="b-order-vendor" :class="{ 'b-order-vendor--open': open }">
    <button
      type="button"
      class="b-order-vendor__row sd-modern-clickable-item"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="detailsId"
      @click="open = !open"
    >
      <span class="d-sr-only">{{ $t(open ? "order_vendor.modern.hide_details" : "order_vendor.modern.show_details", { name: vendor?.name }) }}</span>
      <span class="b-order-vendor__logo" aria-hidden="true">
        <img v-if="vendor?.icon" :src="getShopImagePath(vendor.icon, 96)" alt="" class="no-inv" />
        <span v-else>{{ vendorInitial }}</span>
      </span>

      <span class="b-order-vendor__identity">
        <span class="b-order-vendor__name-line">
          <span class="b-order-vendor__name">{{ vendor?.name }}</span>
          <span v-if="vendor && !vendor.enable" class="sd-modern-status sd-modern-status--plain b-order-vendor__flag">
            <span class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true"></span>
            {{ $t("order_vendor.modern.vendor_disabled") }}
          </span>
        </span>
        <span class="b-order-vendor__muted">
          <bdi>{{ getVendorOrderCode(vendorOrder) }}</bdi> ·
          {{ $t(vendor?.access ? "order_vendor.modern.panel_yes" : "order_vendor.modern.panel_no") }}
        </span>
      </span>

      <span class="b-order-vendor__stage">
        <span class="sd-modern-status sd-modern-status--plain">
          <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + stageTone" aria-hidden="true"></span>
          {{ stageLabel }}
        </span>
        <span class="b-order-vendor__meter" :class="{ 'b-order-vendor__meter--halted': halted }" aria-hidden="true">
          <span
            v-for="(state, i) in states"
            :key="state.code"
            :class="'b-order-vendor__meter-step--' + stepKind(i)"
          ></span>
        </span>
      </span>

      <span class="b-order-vendor__thumbs" aria-hidden="true">
        <span v-for="item in items.slice(0, 3)" :key="item.id" class="b-order-vendor__thumb">
          <img :src="getProductImage(item.product_id)" alt="" class="no-inv" />
          <span class="b-order-vendor__badge" :class="{ 'b-order-vendor__badge--ok': item.check }">{{ item.count }}</span>
        </span>
        <span v-if="items.length > 3" class="b-order-vendor__muted">+{{ items.length - 3 }}</span>
      </span>

      <span class="b-order-vendor__amount">
        <u-price :amount="vendorOrder.price" :currency="vendorOrder.currency"></u-price>
        <span class="b-order-vendor__muted">
          {{ getStatusString(vendorOrder.status) }} ·
          {{ $t("order_vendor.modern.items_count", { count: itemsCount }, itemsCount) }}
        </span>
      </span>

      <span class="b-order-vendor__chevron" aria-hidden="true">
        <b-order-processing-icon name="chevron" :size="16" />
      </span>
    </button>

    <v-expand-transition>
      <div v-if="open" :id="detailsId" class="b-order-vendor__details-wrap">
        <div class="b-order-vendor__details">
          <!-- ―――――――――――――――― Rejected / canceled ―――――――――――――――― -->
          <div v-if="canceled" class="sd-modern-notice b-order-vendor__notice" role="status">
            <b-order-processing-icon name="ban" :size="18" class="b-order-vendor__notice-icon" />
            <div class="sd-modern-notice__content">
              <strong>{{ $t("order_vendor.modern.canceled_title", { date: getLocalTimeString(vendorOrder.cancel_at) }) }}</strong>
              <p>{{ vendorOrder.cancel_note || $t("order_vendor.modern.canceled_body") }}</p>
            </div>
          </div>
          <div v-else-if="rejected" class="sd-modern-notice b-order-vendor__notice" role="alert">
            <b-order-processing-icon name="alert" :size="18" class="b-order-vendor__notice-icon" />
            <div class="sd-modern-notice__content">
              <strong>{{ $t("order_vendor.modern.rejected_title", { reason: reject_reason }) }}</strong>
              <p v-if="vendorOrder.reject_note">“{{ vendorOrder.reject_note }}”</p>
              <p class="b-order-vendor__muted">
                {{ $t("order_vendor.modern.rejected_body", { date: getLocalTimeString(vendorOrder.reject_at) }) }}
              </p>
            </div>
            <div v-if="vendorOrder.reject_at" class="b-order-vendor__countdown">
              <span class="sd-modern-eyebrow">{{ $t("order_vendor.modern.cancels_in") }}</span>
              <span class="b-order-vendor__countdown-time">
                <b-order-processing-icon name="pending" :size="16" />
                <time :datetime="endOfRejectPeriod.toISOString()" dir="ltr">{{ rejectTimeLeft }}</time>
              </span>
            </div>
          </div>

          <!-- ―――――――――――――――― Stages ―――――――――――――――― -->
          <ol class="b-order-vendor__steps" :aria-label="$t('order_vendor.modern.stages_aria')">
            <li
              v-for="(state, i) in states"
              :key="state.code"
              class="b-order-vendor__step"
              :class="'b-order-vendor__step--' + stepKind(i)"
              :aria-current="stepKind(i) === 'now' || stepKind(i) === 'halt' ? 'step' : undefined"
            >
              <span class="b-order-vendor__step-mark" aria-hidden="true">
                <b-order-processing-icon v-if="stepKind(i) === 'done'" name="check" :size="12" />
              </span>
              <span class="b-order-vendor__step-text">
                <span class="b-order-vendor__step-name">{{ stepName(state, i) }}</span>
                <span v-if="stepDate(state, i)" class="b-order-vendor__step-date">{{ getLocalTimeString(stepDate(state, i)) }}</span>
              </span>
            </li>
          </ol>

          <!-- ―――――――――――――――― Items · Shipping · Vendor payment ―――――――――――――――― -->
          <div class="b-order-vendor__grid" :class="{ 'b-order-vendor__grid--two': !isPhysical }">
            <section class="b-order-vendor__col">
              <h4 class="sd-modern-eyebrow b-order-vendor__col-title">
                <b-order-processing-icon name="box" :size="14" />{{ $t("order_vendor.modern.items") }}
              </h4>
              <div v-for="item in items" :key="item.id" class="b-order-vendor__item">
                <span class="b-order-vendor__thumb b-order-vendor__thumb--lg" aria-hidden="true">
                  <img :src="getProductImage(item.product_id)" alt="" class="no-inv" />
                </span>
                <span class="b-order-vendor__value">
                  <span class="b-order-vendor__strong">{{ item.product?.title }}</span>
                  <span class="b-order-vendor__muted">
                    × {{ item.count }} ·
                    {{ $t(!item.check ? "order_vendor.modern.not_accepted" : shopManagedService ? "order_vendor.modern.accepted_by_shop" : "order_vendor.modern.accepted") }}
                  </span>
                </span>
                <!-- The line above already says accepted / not accepted; the glyph only repeats it. -->
                <b-order-processing-icon
                  :name="item.check ? 'check' : 'pending'"
                  :size="16"
                  class="b-order-vendor__item-state"
                  :class="item.check ? 'text-success' : 'text-warning'"
                />
              </div>
              <v-btn
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-vendor__inline"
                color="primary"
                variant="text"
                :aria-expanded="force_show_items ? 'true' : 'false'"
                @click="force_show_items = !force_show_items"
              >
                <b-order-processing-icon name="list" :size="14" class="b-order-vendor__inline-icon" />
                {{ $t(force_show_items ? "order_vendor.modern.item_table_hide" : "order_vendor.modern.item_table_show") }}
              </v-btn>
            </section>

            <section v-if="isPhysical" class="b-order-vendor__col">
              <h4 class="sd-modern-eyebrow b-order-vendor__col-title">
                <b-order-processing-icon name="truck" :size="14" />{{ $t("order_vendor.modern.shipping") }}
              </h4>
              <!-- Direct marketplace: the vendor ships to the customer. Collective: it sends to your warehouse and you deliver. -->
              <div class="b-order-vendor__value">
                <span class="b-order-vendor__strong">
                  {{ $t(directShipping ? "order_vendor.modern.vendor_ships" : "order_vendor.modern.you_deliver") }}<template v-if="transportation"> · {{ $t(transportation.name) }}</template>
                </span>
                <span v-if="!directShipping" class="b-order-vendor__muted">{{ $t("order_vendor.modern.to_your_warehouse") }}</span>
                <!-- Same rule as VendorOrder::getTotalCost(): only a positive charge belongs to the vendor. -->
                <span v-else-if="vendorOrder.delivery_price > 0" class="b-order-vendor__muted">
                  {{ $t("order_vendor.modern.shipping_charged") }}
                  <u-price :amount="vendorOrder.delivery_price" :currency="vendorOrder.currency"></u-price>
                </span>
                <span v-else class="b-order-vendor__muted">{{ $t("order_vendor.modern.no_shipping_charge") }}</span>
              </div>
              <div v-if="packageLine" class="b-order-vendor__value">
                <!-- Latin units: keep "6 kg · 20 × 20 × 30 cm" in reading order inside RTL text. -->
                <bdi dir="ltr" class="b-order-vendor__ltr">{{ packageLine }}</bdi>
                <span class="b-order-vendor__muted">{{ $t("order_vendor.modern.package") }}</span>
              </div>
              <div v-if="tracking_code || tracking_url" class="b-order-vendor__tracking">
                <span v-if="tracking_code" class="b-order-vendor__value">
                  <span class="b-order-vendor__code">
                    <bdi class="b-order-vendor__strong" dir="ltr">{{ tracking_code }}</bdi>
                    <v-tooltip location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
                      <template #activator="{ props }">
                        <button
                          v-bind="props"
                          type="button"
                          class="b-order-vendor__copy"
                          :aria-label="$t('order_vendor.modern.copy_tracking')"
                          @click="copyToClipboard(tracking_code)"
                        >
                          <b-order-processing-icon name="copy" :size="13" />
                        </button>
                      </template>
                      {{ $t("order_vendor.modern.copy_tracking") }}
                    </v-tooltip>
                  </span>
                  <span class="b-order-vendor__muted">{{ $t("order_vendor.modern.tracking_code") }}</span>
                </span>
                <v-tooltip v-if="tracking_url" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
                  <template #activator="{ props }">
                    <a
                      v-bind="props"
                      :href="tracking_url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="sd-modern-button sd-modern-button--inline b-order-vendor__link"
                    >
                      {{ $t("order_vendor.modern.track") }}
                      <b-order-processing-icon name="external" :size="13" />
                    </a>
                  </template>
                  {{ $t("order_vendor.modern.track_tooltip") }}
                </v-tooltip>
              </div>
              <div v-else class="b-order-vendor__value">
                <span class="b-order-vendor__muted-strong">{{ $t("order_vendor.modern.no_tracking") }}</span>
                <span class="b-order-vendor__muted">{{ $t("order_vendor.modern.no_tracking_hint") }}</span>
              </div>
            </section>

            <section class="b-order-vendor__col">
              <h4 class="sd-modern-eyebrow b-order-vendor__col-title">
                <b-order-processing-icon name="wallet" :size="14" />{{ $t("order_vendor.modern.payment") }}
              </h4>
              <div class="b-order-vendor__value">
                <!-- Signed: credit (+) or a return from the vendor's wallet (−). -->
                <span v-if="transactions?.length" class="b-order-vendor__strong b-order-vendor__signed">
                  <bdi dir="ltr">{{ walletTotal < 0 ? "−" : "+" }}</bdi><u-price :amount="Math.abs(walletTotal)" :currency="transactions[0].currency"></u-price>
                </span>
                <span v-else class="b-order-vendor__muted-strong">{{ $t("order_vendor.modern.wallet_none") }}</span>
                <span v-if="transactions?.length" class="b-order-vendor__muted">
                  {{ $t(walletTotal < 0 ? "order_vendor.modern.wallet_out" : "order_vendor.modern.wallet_in") }}
                </span>
              </div>
              <div class="b-order-vendor__value">
                <template v-if="payments?.length">
                  <span class="b-order-vendor__strong">
                    <u-price :amount="payoutTotal" :currency="payments[0].currency"></u-price>
                    {{ $t("order_vendor.modern.paid_out") }}
                  </span>
                  <span class="b-order-vendor__muted">{{ $t("order_vendor.modern.paid_out_hint") }}</span>
                </template>
                <template v-else>
                  <span class="b-order-vendor__muted-strong">{{ $t("order_vendor.modern.no_payout") }}</span>
                  <span class="b-order-vendor__muted">{{ $t("order_vendor.modern.no_payout_hint") }}</span>
                </template>
              </div>
              <v-btn
                v-if="transactions?.length || payments?.length"
                class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-vendor__inline"
                color="primary"
                variant="text"
                :aria-expanded="show_payment ? 'true' : 'false'"
                @click="show_payment = !show_payment"
              >
                <b-order-processing-icon name="wallet" :size="14" class="b-order-vendor__inline-icon" />
                {{ $t(show_payment ? "order_vendor.modern.payment_details_hide" : "order_vendor.modern.payment_details_show") }}
              </v-btn>
            </section>
          </div>

          <!-- Full item table and payment records open in place. -->
          <b-order-cart
            v-if="force_show_items"
            :items="items"
            :select-all="initial_select_all"
            :shop="shop"
            :basket="basket"
            :type="basket.type"
            class="b-order-vendor__table"
            @fetch-order="$emit('fetch-order')"
          />
          <b-order-vendor-payment-management
            v-if="show_payment"
            class="b-order-vendor__payment"
            :shop="shop"
            :vendor-order="vendorOrder"
            modern
          ></b-order-vendor-payment-management>

          <!-- ―――――――――――――――― Actions ―――――――――――――――― -->
          <div v-if="!IS_VENDOR_PANEL" class="b-order-vendor__actions">
            <v-tooltip v-if="type_obj?.vendor_order_page" location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  :to="{ name: type_obj.vendor_order_page, params: { vendor_id: vendor.id, vendor_order_id: vendorOrder.id } }"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="sd-modern-button b-order-vendor__action"
                  color="primary"
                  variant="text"
                >
                  <span class="b-order-vendor__action-media" aria-hidden="true">
                    <b-order-processing-icon name="basket" :size="15" />
                  </span>
                  {{ $t("order_vendor.modern.open_order") }}
                  <b-order-processing-icon name="external" :size="13" class="b-order-vendor__end-icon" />
                </v-btn>
              </template>
              {{ $t("order_vendor.modern.open_order_tooltip") }}
            </v-tooltip>
            <v-tooltip location="top" content-class="sd-modern-tooltip text-start" :open-on-focus="true">
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  :to="{ name: 'VPageVendorDashboard', params: { vendor_id: vendor.id } }"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="sd-modern-button b-order-vendor__action"
                  color="primary"
                  variant="text"
                >
                  <span class="b-order-vendor__action-media" aria-hidden="true">
                    <img v-if="vendor?.icon" :src="getShopImagePath(vendor.icon, 64)" alt="" class="no-inv" />
                    <span v-else>{{ vendorInitial }}</span>
                  </span>
                  {{ $t("order_vendor.modern.vendor_panel") }}
                  <b-order-processing-icon name="external" :size="13" class="b-order-vendor__end-icon" />
                </v-btn>
              </template>
              {{ $t("order_vendor.modern.vendor_panel_tooltip", { name: vendor.name }) }}
            </v-tooltip>
            <u-smart-menu :items="menuItems" :title="$t('order_vendor.modern.more')" icon="more_vert" modern></u-smart-menu>
          </div>

          <!-- ―――――――――――――――― Manual stage (marketplace owner) ―――――――――――――――― -->
          <details v-if="!canceled && !IS_VENDOR_PANEL" class="b-order-vendor__manual">
            <summary>
              <b-order-processing-icon name="steps" :size="16" class="b-order-vendor__manual-icon" />
              <span class="b-order-vendor__manual-title">{{ $t("order_vendor.modern.manual_title") }}</span>
              <span class="b-order-vendor__muted">
                {{ $t(rejected ? "order_vendor.modern.manual_current_rejected" : "order_vendor.modern.manual_current", { stage: currentStateName }) }}
              </span>
              <b-order-processing-icon name="chevron" :size="16" class="b-order-vendor__manual-icon b-order-vendor__manual-chevron" />
            </summary>
            <div class="b-order-vendor__manual-body">
              <div class="b-order-vendor__segments" role="group" :aria-label="$t('order_vendor.modern.manual_group')">
                <v-btn
                  v-for="state in states"
                  :key="state.code"
                  class="b-order-vendor__segment"
                  :class="{ 'b-order-vendor__segment--active': state.code === vendorOrder.delivery_state }"
                  :aria-pressed="state.code === vendorOrder.delivery_state ? 'true' : 'false'"
                  :loading="busy === state.code"
                  :disabled="!!busy"
                  variant="text"
                  @click="state.code !== vendorOrder.delivery_state && setDeliveryStatus(state.code)"
                >
                  <b-order-processing-icon v-if="state.code === vendorOrder.delivery_state" name="check" :size="14" class="b-order-vendor__inline-icon" />
                  {{ $t(state.name) }}
                </v-btn>
              </div>
              <p class="b-order-vendor__muted">{{ $t("order_vendor.modern.manual_help") }}</p>
            </div>
          </details>
        </div>
      </div>
    </v-expand-transition>
  </div>

  <!-- ━━━━━━━━━━━━━━━━━━━━━━ Legacy card ━━━━━━━━━━━━━━━━━━━━━━ -->
  <div
    v-else
    :class="{ '-activated': in_this_step, disabled: disabled }"
    class="widget shadow my-3 mx-1 mx-md-3"
  >
    <!-- ------------------ Title ------------------ -->

    <div class="d-flex align-center">
      <h2 class="d-flex align-center">
        <b-order-processing-icon name="vendor" class="me-1" />
        {{ $t("global.commons.vendors_panel") }}
      </h2>

      <v-chip
        v-if="canceled"
        class="mx-2"
        size="small"
        color="red"
        prepend-icon="cancel"
        variant="flat"
      >
        {{ $t("global.commons.canceled") }}

        <v-tooltip activator="parent" content-class="bg-red" location="bottom">
          The vendor has rejected the order, and its fulfillment has been fully
          canceled.
        </v-tooltip>
      </v-chip>

      <v-chip
        v-else-if="rejected"
        class="mx-2"
        size="small"
        color="red"
        prepend-icon="do_not_disturb"
        variant="flat"
      >
        {{ $t("global.commons.reject") }}

        <v-tooltip activator="parent" content-class="bg-red" location="bottom">
          The vendor has rejected the order, but it has not been fully canceled
          yet.
        </v-tooltip>
      </v-chip>

      <v-chip
        v-else-if="is_fulfilling"
        class="mx-2"
        size="small"
        variant="flat"
        color="#4CAF50"
      >
        {{ $t("global.commons.fulfilling") }}...
        <i class="fas fa-circle-notch fa-spin ms-1"></i>
      </v-chip>

      <v-spacer></v-spacer>

      <small
        :title="'Date: ' + getLocalTimeString(last_state_text)"
        class="text-capitalize"
      >
        {{ getStatusString(vendorOrder.status) }} -
        {{ getFromNowString(last_state_text) }}</small
      >
    </div>

    <!-- ------------------ Reject ------------------ -->
    <u-count-down
      v-if="vendorOrder?.reject_at && !canceled"
      :end="endOfRejectPeriod"
      class="mx-2 text-red"
    ></u-count-down>

    <div v-if="rejected" class="text-subtitle-2">
      <v-icon class="me-1">do_not_disturb</v-icon>

      {{ $t("order_vendor.order_rejected") }}:<b
        class="mx-1"
        v-if="vendorOrder.reject_at"
        >{{ getLocalDateString(vendorOrder.reject_at) }}
      </b>

      <span v-if="reject_reason">
        |
        {{ reject_reason }}
      </span>

      <div v-if="vendorOrder.reject_note">
        {{ vendorOrder.reject_note }}
      </div>
    </div>

    <!-- ------------------ Cancel ------------------ -->

    <div v-if="canceled" class="text-subtitle-2">
      <v-icon class="me-1" color="red">cancel</v-icon>

      {{ $t("order_vendor.order_canceled") }}:<b class="mx-1"
        >{{ getLocalDateString(vendorOrder.cancel_at) }}
      </b>

      <span v-if="vendorOrder.cancel_note">
        |
        {{ vendorOrder.cancel_note }}
      </span>
    </div>

    <!-- ------------------ Order Code ------------------ -->

    <p class="text-start my-2" title="Vendor order ID.">
      <v-icon class="me-1" color="#111">shopping_bag</v-icon>
      <v-icon class="me-1" color="#111">{{ $t("icons.chevron_next") }}</v-icon>
      <b>{{ getVendorOrderCode(vendorOrder) }}</b>
    </p>

    <!-- ------------------ Vendor Info ------------------ -->
    <v-row class="mb-0">
      <v-col class="text-start d-flex align-center" cols="12" md="6">
        <u-avatar-folder
          :src="getShopImagePath(vendor.icon, 128)"
          is-purple
          class="me-1"
          :size="64"
          side-icon="storefront"
          elevated
        >
        </u-avatar-folder>

        <div class="text-start flex-grow-1">
          <v-btn
            v-if="!IS_VENDOR_PANEL"
            :to="{ name: 'BPageMarketplaceVendors' }"
            class="ms-1 tnt my-1"
            append-icon="launch"
            color="#333"
            target="_blank"
            title="Go to vendors management panel."
            variant="outlined"
            size="small"
          >
            {{ $t("global.commons.vendors") }}
          </v-btn>
          <v-btn
            v-if="!IS_VENDOR_PANEL"
            :to="{
              name: 'VPageVendorDashboard',
              params: { vendor_id: vendor.id },
            }"
            class="ms-1 tnt my-1"
            prepend-icon="storefront"
            color="#333"
            target="_blank"
            title="Go to vendor panel."
            variant="outlined"
            size="small"
            append-icon="launch"
          >
            {{ vendor.name }}
          </v-btn>
          <v-btn
            v-if="!IS_VENDOR_PANEL && type_obj"
            :to="{
              name: type_obj.vendor_order_page,
              params: { vendor_id: vendor.id, vendor_order_id: vendorOrder.id },
            }"
            class="ms-1 tnt my-1"
            append-icon="launch"
            color="#333"
            target="_blank"
            title="Go to vendor order fulfillment page."
            variant="outlined"
            size="small"
          >
            <img :src="type_obj.image" width="14" height="14" class="ms-n2" />
          </v-btn>

          <div class="px-1">
            <v-chip
              v-if="vendor.enable"
              class="m-1"
              color="#fafafa"
              size="small"
              variant="flat"
            >
              <v-icon color="green" start>check</v-icon>
              {{ $t("global.commons.enable") }}
            </v-chip>
            <v-chip v-else class="m-1" color="#fafafa" size="small">
              <v-icon color="red" start>close</v-icon>
              {{ $t("global.commons.disable") }}
            </v-chip>

            <v-chip
              v-if="vendor.access"
              class="m-1"
              color="#fafafa"
              size="small"
              variant="flat"
            >
              <v-icon start>admin_panel_settings</v-icon>
              {{ $t("order_vendor.has_panel") }}
            </v-chip>
            <v-chip
              v-else
              class="m-1"
              color="#fafafa"
              size="small"
              variant="flat"
            >
              <v-icon start>person_outline</v-icon>
              {{ $t("order_vendor.has_panel") }}
            </v-chip>
          </div>
        </div>
      </v-col>
      <v-col cols="12" md="6">
        <s-order-delivery-status-stepper
          :state="vendorOrder.delivery_state"
          :states="orders_states"
          class="my-1"
          color="#000"
          dark-color="#000"
          show-caption
        />
      </v-col>
    </v-row>

    <p
      class="text-start mt-2 text-muted small single-line d-block"
      title="About the vendor."
    >
      {{ vendor.description }}
    </p>

    <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Vendor cart count ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

    <div
      class="expand-button mb-2 mt-2 px-2 widget-hover rounded position-relative pointer-pointer"
      @click="force_show_items = !force_show_items"
    >
      <span class="absolute-top-end text-muted px-2 small"
        ><v-icon
          :class="{ 'rotate-180': force_show_items }"
          class="mx-1 t-all-400"
          size="12"
          >fa:fas fa-angle-up</v-icon
        >{{ $t("fulfilment_order_widget.list_of_items") }}
      </span>

      <b-order-cart-items-circle
        class="d-flex overflow-auto pt-5 pb-2"
        :delivery-state="vendorOrder.delivery_state"
        :items="items"
      >
      </b-order-cart-items-circle>


    </div>
    <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Vendor cart Table ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

    <v-expand-transition>
      <div v-if="force_show_items">
        <b-order-cart
          :items="items"
          :select-all="initial_select_all"
          :shop="shop"
          :basket="basket"
          :type="basket.type"
          class="pb-4 mb-2"
          @fetch-order="$emit('fetch-order')"
        />
      </div>
    </v-expand-transition>

    <v-expansion-panels flat>
      <v-expansion-panel
        v-if="!canceled"
        class="bg-transparent border"
        rounded="lg"
      >
        <v-expansion-panel-title>
          <v-icon class="me-1">arrow_drop_down</v-icon>
          <div class="d-inline-flex flex-column">
            <div>
              <b> {{ $t("order_vendor.manual_action.title") }}</b>
              <v-chip
                :prepend-icon="getDeliveryStateIcon(vendorOrder.delivery_state)"
                class="ma-1"
                color="#111"
                label
                size="x-small"
                variant="flat"
                >{{ getDeliveryStateString(vendorOrder.delivery_state) }}
              </v-chip>
            </div>
            <small class="mt-1">
              {{ $t("order_vendor.manual_action.message") }}
            </small>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <v-btn-toggle
            :model-value="vendorOrder.delivery_state"
            class="widget-toggle"
            selected-class="bg-primary"
          >
            <v-btn
              v-for="item in orders_states"
              :key="item.code"
              :loading="busy === item.code"
              :value="item.code"
              rounded
              variant="flat"
              class="border"
              :class="{
                'elevation-3': vendorOrder.delivery_state === item.code,
              }"
              @click="setDeliveryStatus(item.code)"
            >
              <v-icon start>{{ item.icon }}</v-icon>
              {{ $t(item.name) }}
              <v-icon v-if="vendorOrder.delivery_state === item.code" end
                >check_circle
              </v-icon>
            </v-btn>
          </v-btn-toggle>

          <ul class="tips mt-4 text-start">
            <li
              v-for="it in $tm('order_vendor.manual_action.guides')"
              :key="it"
            >
              {{ it }}
            </li>
          </ul>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <v-expansion-panel
        v-if="vendorOrder.transactions?.length /*It should be existed always!*/"
        class="bg-transparent border"
        rounded="lg"
      >
        <v-expansion-panel-title>
          <v-icon class="me-1">arrow_drop_down</v-icon>
          <div class="d-inline-flex flex-column">
            <div>
              <b> {{ $t("order_vendor.payouts.title") }}</b>

              <v-chip
                v-for="transaction in transactions"
                :key="transaction.id"
                class="ma-1"
                color="#111"
                label
                prepend-icon="wallet"
                size="x-small"
                variant="flat"
              >
                <u-price
                  :amount="transaction.amount"
                  :currency="transaction.currency"
                ></u-price>
                <v-tooltip
                  v-if="transaction.amount > 0"
                  activator="parent"
                  location="bottom"
                >
                  {{ $t("order_vendor.payouts.charge_tooltip") }}
                </v-tooltip>
                <v-tooltip v-else activator="parent" location="bottom">
                  {{ $t("order_vendor.payouts.withdraw_tooltip") }}
                </v-tooltip>
              </v-chip>

              <v-chip
                v-for="payment in payments"
                :key="payment.id"
                class="ma-1"
                color="#111"
                label
                prepend-icon="account_balance"
                size="x-small"
                variant="flat"
              >
                <u-price
                  :amount="payment.amount"
                  :currency="payment.currency"
                ></u-price>
                <v-tooltip activator="parent" location="bottom">
                  {{ $t("order_vendor.payouts.payout_tooltip") }}
                </v-tooltip>
              </v-chip>
            </div>

            <small class="mt-1">
              {{ $t("order_vendor.payouts.message") }}
            </small>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <b-order-vendor-payment-management
            :shop="shop"
            :vendor-order="vendorOrder"
          ></b-order-vendor-payment-management>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>

    <!-- Package info -->

    <u-fade-scroll>
      <div
        v-if="
          volume && volume.width > 0 && volume.length > 0 && volume.height > 0
        "
        class="py-3 d-flex align-center"
      >
        <div class="p-3 me-2 border-end" title="Package">
          <v-icon size="18">aspect_ratio</v-icon>
        </div>

        <div class="mx-1 d-flex align-center">
          <div class="pa-1 rounded d-flex flex-column me-5 border">
            <div>
              {{ delivery_info.weight }}
              <small class="x-small">{{ mass_unit }}</small>
            </div>
            <small class="x-small min-width-50">{{
              $t("global.commons.weight")
            }}</small>
          </div>

          <div class="pa-1 rounded d-flex flex-column border me-1">
            <div>
              {{ volume.width }} <small class="x-small">{{ size_unit }}</small>
            </div>
            <small class="x-small min-width-50">{{
              $t("global.commons.width")
            }}</small>
          </div>

          <div class="pa-1 rounded d-flex flex-column border me-1">
            <div>
              {{ volume.length }} <small class="x-small">{{ size_unit }}</small>
            </div>
            <small class="x-small min-width-50">{{
              $t("global.commons.length")
            }}</small>
          </div>

          <div class="pa-1 rounded d-flex flex-column border me-1">
            <div>
              {{ volume.height }} <small class="x-small">{{ size_unit }}</small>
            </div>
            <small class="x-small min-width-50">{{
              $t("global.commons.height")
            }}</small>
          </div>
        </div>

        <u-cube
          :size="64"
          :x="volume.width"
          :y="volume.length"
          :z="volume.height"
          color="#FFC107"
          no-animation
        ></u-cube>
      </div>
    </u-fade-scroll>

    <!-- Step 3 : Shipment tracking code -->

    <div
      v-if="tracking_code || tracking_url"
      class="d-flex border-between align-center"
    >
      <div class="p-3 me-2" title="Track vendor courier">
        <v-icon size="36">location_searching</v-icon>
      </div>
      <div class="flex-grow-1 text-start">
        <p v-if="tracking_code" class="my-1">
          <span class="small me-1"
            >{{ $t("global.commons.tracking_code") }}:
          </span>
          <b v-copy>{{ tracking_code }}</b>
        </p>

        <p v-if="tracking_url" class="my-1">
          <span class="small me-1"
            >{{ $t("global.commons.tracking_url") }}:
          </span>
          <a :href="tracking_url" class="link-dash" target="_blank">{{
            tracking_url
          }}</a>
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import BOrderCart from "../../cart/BOrderCart.vue";
import SOrderDeliveryStatusStepper from "../../../../storefront/order/shipping/stepper/SOrderDeliveryStatusStepper.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import UCube from "../../../../ui/cube/UCube.vue";
import BOrderVendorPaymentManagement from "../../../order/vendor/payment/BOrderVendorPaymentManagement.vue";
import {
  Basket,
  DateConverter,
  Order,
  ShopOptionsHelper,
} from "@selldone/core-js";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import UCountDown from "@selldone/components-vue/ui/count-down/UCountDown.vue";
import UFadeScroll from "@selldone/components-vue/ui/fade-scroll/UFadeScroll.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import OrderMixin from "@selldone/components-vue/mixin/order/OrderMixin.ts";
import BOrderCartItemsCircle from "@selldone/components-vue/backoffice/order/cart/items/circle/BOrderCartItemsCircle.vue";
import USmartMenu from "@selldone/components-vue/ui/smart/menu/USmartMenu.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";

export default {
  name: "BOrderDashboardVendor",
  mixins: [DateMixin, OrderMixin],

  components: {
    USmartMenu,
    BOrderProcessingIcon,
    BOrderCartItemsCircle,
    UFadeScroll,
    UCountDown,
    UAvatarFolder,
    BOrderVendorPaymentManagement,
    UCube,
    SOrderDeliveryStatusStepper,
    BOrderCart,
  },
  emits: ["update-vendor-order-status", "fetch-order"],
  props: {
    shop: {
      require: true,
      type: Object,
    },
    vendorOrder: {
      require: true,
      type: Object,
    },

    basket: {
      require: true,
      type: Object,
    },

    // Modern row inside BOrderDashboardVendors (legacy keeps its own card).
    modern: {
      type: Boolean,
      default: false,
    },
    initiallyOpen: {
      type: Boolean,
      default: false,
    },
  },

  data: function () {
    return {
      force_show_items: false,
      busy: null,
      open: this.initiallyOpen,
      show_payment: false,
      now: Date.now(),
      clock: null,
    };
  },

  watch: {
    // The reject countdown ticks only while someone can see it.
    countdownVisible: {
      immediate: true,
      handler(visible) {
        clearInterval(this.clock);
        this.clock = null;
        if (!visible) return;
        this.now = Date.now();
        this.clock = setInterval(() => (this.now = Date.now()), 1000);
      },
    },
  },

  beforeUnmount() {
    clearInterval(this.clock);
  },

  computed: {
    //―――――――――――――――― Modern row ――――――――――――――――
    states() {
      return this.orders_states ? Object.values(this.orders_states) : [];
    },
    currentIndex() {
      return Math.max(
        0,
        this.states.findIndex((state) => state.code === this.vendorOrder.delivery_state),
      );
    },
    isLastStage() {
      return this.currentIndex === this.states.length - 1;
    },
    halted() {
      return !!this.rejected || this.canceled;
    },
    currentStateName() {
      const state = this.states[this.currentIndex];
      return state ? this.$t(state.name) : "";
    },
    shopManagedService() {
      return this.type === ProductType.SERVICE.code && !this.vendor?.access;
    },
    stageLabel() {
      if (this.canceled) return this.$t("order_vendor.modern.canceled");
      if (this.rejected) return this.$t("order_vendor.modern.rejected");
      if (!this.shopManagedService && this.vendorOrder.delivery_state === Basket.PhysicalOrderStates.CheckQueue.code)
        return this.$t("order_vendor.modern.waiting");
      return this.currentStateName;
    },
    stageTone() {
      if (this.halted) return "error";
      return this.isLastStage ? "success" : "warning";
    },
    isPhysical() {
      return this.type === ProductType.PHYSICAL.code;
    },
    // Same switch as Shop::marketplaceWithDirectVendorsShipping().
    directShipping() {
      return this.shop?.marketplace?.mode === "Direct";
    },
    countdownVisible() {
      return !!(this.modern && this.open && this.rejected && !this.canceled && this.vendorOrder.reject_at);
    },
    // "41:18:05" — hours keep counting past a day, as in the 48-hour rule.
    rejectTimeLeft() {
      const seconds = Math.max(0, Math.floor((this.endOfRejectPeriod.getTime() - this.now) / 1000));
      const pad = (n) => String(n).padStart(2, "0");
      return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
    },
    transportation() {
      return this.delivery_info?.type ? ShopTransportations[this.delivery_info.type] : null;
    },
    packageLine() {
      const parts = [];
      if (this.delivery_info?.weight > 0) parts.push(`${this.delivery_info.weight} ${this.mass_unit}`);
      const v = this.volume;
      if (v && v.width > 0 && v.length > 0 && v.height > 0)
        parts.push(`${v.width} × ${v.length} × ${v.height} ${this.size_unit}`);
      return parts.join(" · ");
    },
    itemsCount() {
      return this.items.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
    },
    walletTotal() {
      return (this.transactions || []).reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    },
    payoutTotal() {
      return (this.payments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    },
    vendorInitial() {
      return (this.vendor?.name || "?").trim().charAt(0).toUpperCase();
    },
    detailsId() {
      return `b-order-vendor-${this.vendorOrder.id}`;
    },
    menuItems() {
      return [
        {
          title: this.$t("order_vendor.modern.vendors_list"),
          icon: "storefront",
          to: { name: "BPageMarketplaceVendors" },
          target: "_blank",
        },
        {
          title: this.$t("global.actions.copy") + " · " + this.getVendorOrderCode(this.vendorOrder),
          icon: "content_copy",
          click: () => this.copyToClipboard(this.getVendorOrderCode(this.vendorOrder)),
        },
      ];
    },

    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    last_state_text() {
      if (this.vendorOrder.status === Basket.Status.Reserved.code)
        return this.vendorOrder.reserved_at;
      else if (this.vendorOrder.status === Basket.Status.Payed.code)
        return this.vendorOrder.payment_at;
      else if (this.vendorOrder.status === Basket.Status.Canceled.code)
        return this.vendorOrder.cancel_at;
      else if (this.vendorOrder.status === Basket.Status.COD.code)
        return this.vendorOrder.reserved_at;

      return null;
    },

    type() {
      return this.vendorOrder.type; // Equal to basket type!
    },
    type_obj() {
      return ProductType[this.type];
    },
    delivery_states() {
      return this.type_obj?.delivery_states;
    },
    is_fulfilling() {
      return [
        Order.DeliveryStateCode.OrderConfirm,
        Order.DeliveryStateCode.PreparingOrder,
      ].includes(this.vendorOrder.delivery_state);
    },

    orders_states() {
      if (this.type === ProductType.PHYSICAL.code) {
        return Basket.PhysicalOrderStates;
      } else if (this.type === ProductType.VIRTUAL.code) {
        return Basket.VirtualOrderStates;
      } else if (this.type === ProductType.FILE.code) {
        return Basket.FileOrderStates;
      } else if (this.type === ProductType.SERVICE.code) {
        return Basket.ServiceOrderStates;
      } else if (this.type === ProductType.SUBSCRIPTION.code) {
        return Basket.SubscriptionOrderStates;
      }
      return null;
    },

    vendor() {
      return this.vendorOrder.vendor;
    },

    items() {
      return this.basket.items.filter(
        (item) => item.vendor_id === this.vendor.id,
      );
    },

    disabled() {
      return this.basket.status === Basket.Status.Reserved.code;
    },

    in_this_step() {
      return false;
    },

    initial_select_all() {
      return (
        this.vendorOrder.delivery_state ===
        Basket.PhysicalOrderStates.CheckQueue.code
      );
    },

    isCheck() {
      return !!this.vendorOrder.check_at;
    },

    isPayed() {
      return this.vendorOrder.status === Basket.Status.Payed.code;
    },

    showItems() {
      if (this.force_show_items) return true;
      if (!this.vendorOrder) return false;
      return (
        this.vendorOrder.delivery_state ===
          Basket.PhysicalOrderStates.CheckQueue.code ||
        this.vendorOrder.delivery_state ===
          Basket.PhysicalOrderStates.PreparingOrder.code
      );
    },

    delivery_info() {
      return this.vendorOrder.delivery_info;
    },
    tracking_code() {
      if (!this.delivery_info) return null;
      return this.delivery_info.tracking_code;
    },
    tracking_url() {
      if (!this.delivery_info) return null;
      return this.delivery_info.tracking_url;
    },

    volume() {
      return this.delivery_info && this.delivery_info.volume;
    },

    payments() {
      return this.vendorOrder.payments;
    },

    transactions() {
      return this.vendorOrder.transactions;
    },
    size_unit() {
      return ShopOptionsHelper.GetSizeUnit(this.shop);
    },

    mass_unit() {
      return ShopOptionsHelper.GetMassUnit(this.shop);
    },
    endOfRejectPeriod() {
      let date = DateConverter.convertToLocalTime(this.vendorOrder.reject_at);
      date.setHours(date.getHours() + 48);

      return date;
    },
    rejected() {
      return this.basket && this.vendorOrder.reject;
    },
    canceled() {
      return this.vendorOrder.status === "Canceled";
    },

    reject_reason() {
      if (!this.rejected) return null;
      let obj = Order.RejectReasons[this.vendorOrder.reject];
      return obj
        ? this.$t(obj.title)
        : this.$t("global.basket_delivery_state.reject_reason_not_found");
    },
  },
  methods: {
    // done | now | halt | next — the same reading for the row meter and the stage list.
    stepKind(i) {
      if (i < this.currentIndex || (this.isLastStage && !this.halted)) return "done";
      if (i === this.currentIndex) return this.halted ? "halt" : "now";
      return "next";
    },
    stepName(state, i) {
      if (i === this.currentIndex && this.canceled) return this.$t("order_vendor.modern.canceled");
      if (i === this.currentIndex && this.rejected) return this.$t("order_vendor.modern.rejected");
      return this.$t(state.name);
    },
    // Only recorded timestamps; a manual stage change keeps the dates as they were.
    stepDate(state, i) {
      const kind = this.stepKind(i);
      if (kind === "next") return null;
      if (kind === "halt") return this.canceled ? this.vendorOrder.cancel_at : this.vendorOrder.reject_at;
      const codes = Order.DeliveryStateCode;
      return {
        [codes.CheckQueue]: this.vendorOrder.payment_at || this.vendorOrder.reserved_at,
        [codes.OrderConfirm]: this.vendorOrder.confirmed_at,
        [codes.SentOrder]: this.vendorOrder.send_at,
        [codes.ToCustomer]: this.vendorOrder.delivery_at,
      }[state.code] || null;
    },

    setDeliveryStatus(delivery_state) {
      this.busy = delivery_state;

      this.$emit("update-vendor-order-status", {
        vendor_order: this.vendorOrder,
        delivery_state: delivery_state,
        callback: () => {
          this.busy = null;
        },
      });
    },
  },
};
</script>

<style lang="scss" scoped>
// Modern vendor row + details (inside the Vendors card). Legacy card is unstyled here.
.b-order-vendor {
  container: order-vendor / inline-size;
  font-size: 13px;
  line-height: 1.5;

  &__row {
    display: grid;
    grid-template-columns: 44px minmax(0, 1.35fr) minmax(0, 1fr) minmax(64px, auto) minmax(104px, auto) 32px;
    align-items: center;
    gap: 16px;
    width: 100%;
    padding: 14px 12px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  &--open &__row {
    background: var(--sd-modern-inset);
  }

  &__logo {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    font-size: 17px;
    font-weight: 600;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }
  &__identity,
  &__stage,
  &__amount,
  &__value {
    display: grid;
    gap: 1px;
    min-width: 0;
  }
  // Shrinks to its text so an LTR value still sits at the start of an RTL column.
  &__ltr {
    justify-self: start;
  }
  &__stage {
    gap: 6px;
  }
  &__amount {
    justify-items: end;
    font-weight: 500;
    white-space: nowrap;
  }
  &__name-line {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  &__name {
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__flag {
    color: var(--sd-modern-muted);
    font-weight: 400;
  }
  &__muted {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 18px;
  }
  &__muted-strong {
    color: var(--sd-modern-muted);
  }
  &__strong {
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  // Five quiet segments: done = ink, current = primary (error when stopped), next = rule.
  &__meter {
    display: flex;
    gap: 3px;
    max-width: 150px;

    > span {
      flex: 1 1 0;
      height: 4px;
      border-radius: 2px;
      background: rgba(var(--v-theme-on-surface), 0.12);
    }
  }
  &__meter-step--done {
    background: rgb(var(--v-theme-on-surface)) !important;
  }
  &__meter-step--now {
    background: rgb(var(--v-theme-primary)) !important;
  }
  &__meter-step--halt {
    background: rgb(var(--v-theme-error)) !important;
  }
  // Stopped: reached stages fade to gray so the red stop stands out.
  &__meter--halted &__meter-step--done {
    background: rgba(var(--v-theme-on-surface), 0.4) !important;
  }

  &__thumbs {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__thumb {
    position: relative;
    flex: none;
    width: 30px;
    height: 30px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border: 1px solid var(--sd-modern-border);
      border-radius: 50%;
      background: rgb(var(--v-theme-surface));
    }
    &--lg {
      width: 32px;
      height: 32px;
    }
  }
  // 16px pill including its 2px ring; the count is centered in the 12px inside.
  &__badge {
    position: absolute;
    top: -5px;
    inset-inline-end: -7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border: 2px solid rgb(var(--v-theme-surface));
    border-radius: 9px;
    background: rgb(var(--v-theme-warning));
    color: #fff;
    font-size: 9px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;

    &--ok {
      background: rgb(var(--v-theme-success));
    }
  }

  &__chevron {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 9px;
    transition: transform 0.15s;
  }
  &--open &__chevron {
    transform: rotate(180deg);
  }

  // Height-animated wrapper stays free of spacing; the inner block carries it.
  &__details-wrap {
    display: flow-root;
  }
  &__details {
    display: grid;
    gap: 18px;
    padding: 6px 12px 22px 72px;
  }

  &__notice {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 10px 16px;
    padding: 12px 14px;

    strong {
      font-weight: 600;
    }
    p {
      margin: 0;
    }
    .sd-modern-notice__content {
      flex: 1 1 300px;
      min-width: 0;
    }
  }
  &__notice-icon {
    margin-block-start: 1px;
    color: rgb(var(--v-theme-error));
  }
  &__countdown {
    display: grid;
    justify-items: end;
    gap: 2px;
    margin-inline-start: auto;
  }
  &__countdown-time {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 18px;
    font-weight: 500;
    line-height: 24px;
    font-variant-numeric: tabular-nums;

    svg {
      color: var(--sd-modern-muted);
    }
  }

  // Stage list: horizontal with captions and recorded dates; vertical on narrow cards.
  &__steps {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__step {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;

    &::before,
    &::after {
      content: "";
      position: absolute;
      top: 11px;
      height: 1px;
      width: calc(50% - 11px);
      background: rgba(var(--v-theme-on-surface), 0.16);
    }
    &::before {
      inset-inline-start: 0;
    }
    &::after {
      inset-inline-end: 0;
    }
    &:first-child::before,
    &:last-child::after {
      display: none;
    }
    &--done::after,
    &--done::before,
    &--now::before,
    &--halt::before {
      background: rgb(var(--v-theme-on-surface));
    }
  }
  &__step-mark {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    box-sizing: border-box;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.28);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
  }
  &__step--done &__step-mark {
    border: 0;
    background: rgb(var(--v-theme-on-surface));
    color: rgb(var(--v-theme-surface));
  }
  &__step--now &__step-mark {
    border: 6px solid rgb(var(--v-theme-primary));
  }
  &__step--halt &__step-mark {
    border: 6px solid rgb(var(--v-theme-error));
  }
  &__step-text {
    display: grid;
  }
  &__step-name {
    font-size: 12px;
    line-height: 17px;
  }
  &__step--next &__step-name {
    color: var(--sd-modern-muted);
  }
  &__step--now &__step-name,
  &__step--halt &__step-name {
    font-weight: 600;
  }
  &__step-date {
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 15px;
  }

  // Items · Shipping · Vendor payment: unboxed columns with straight dividers.
  &__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-inline: -18px;

    &--two {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  &__col {
    display: grid;
    align-content: start;
    gap: 8px;
    min-width: 0;
    padding-inline: 18px;

    & + & {
      border-inline-start: 1px solid var(--sd-modern-border);
    }
  }
  &__col-title {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 2px;
  }
  &__item {
    display: flex;
    align-items: center;
    gap: 10px;

    .b-order-vendor__value {
      flex: 1 1 auto;
    }
  }
  &__item-state {
    flex: none;
  }
  &__inline-icon {
    margin-inline-end: 6px;
  }
  &__end-icon {
    margin-inline-start: 6px;
  }
  // "+$102.00": sign and amount read as one value in both directions.
  &__signed {
    display: inline-flex;
    justify-self: start;
    direction: ltr;
  }
  &__code {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    letter-spacing: 0.3px;
  }
  &__copy {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    color: var(--sd-modern-muted);

    &:hover,
    &:focus-visible {
      background: var(--sd-modern-inset);
      color: rgb(var(--v-theme-on-surface));
    }
  }
  &__tracking {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
    text-decoration: none;
  }
  &__inline {
    justify-self: start;
    margin-inline-start: -10px;
  }

  &__table {
    margin: 0;
  }
  // The payment widget sits inside this row: drop its own card frame.
  &__payment.sd-modern-widget {
    margin: 0;
    padding: 16px 0 0;
    border: 0;
    border-block-start: 1px solid var(--sd-modern-border);
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  // Two quiet text actions of one height, each led by what it opens: the basket or the vendor.
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 4px 8px;
  }
  // Height comes from sd-modern-button, so both actions always match.
  &__action.v-btn {
    min-width: 0;
    padding-inline: 8px 10px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
  }
  &__action-media {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 24px;
    height: 24px;
    margin-inline-end: 8px;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 7px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-size: 11px;
    font-weight: 600;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  // Manual stage: native disclosure, segmented stages, plain-language consequence.
  &__manual {
    border-block-start: 1px solid var(--sd-modern-border);

    summary {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      list-style: none;
      cursor: pointer;

      &::-webkit-details-marker {
        display: none;
      }
    }
    &[open] .b-order-vendor__manual-chevron {
      rotate: 180deg;
    }
  }
  &__manual-icon {
    color: var(--sd-modern-muted);
  }
  &__manual-title {
    margin-inline-end: auto;
    font-weight: 500;
  }
  &__manual-body {
    display: grid;
    gap: 10px;
    padding-block-end: 6px;

    p {
      margin: 0;
    }
  }
  &__segments {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), 0.05);
  }
  &__segment.v-btn {
    flex: 1 1 120px;
    min-height: 40px;
    border-radius: 9px;
    color: rgba(var(--v-theme-on-surface), 0.75);
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
  }
  &__segment--active.v-btn {
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.05);
    color: rgb(var(--v-theme-on-surface));
    font-weight: 500;

    :deep(.v-btn__overlay) {
      opacity: 0;
    }
  }

  // Keep semantic colors readable inside the Smart invert content window.
  .smart-invert & &__badge {
    filter: invert(1);
  }

  // ―――――――――――――――― Narrow cards ――――――――――――――――
  @container order-vendor (max-width: 760px) {
    &__row {
      grid-template-columns: 40px minmax(0, 1fr) 32px;
      gap: 10px 12px;
    }
    &__logo {
      width: 40px;
      height: 40px;
    }
    &__stage,
    &__thumbs,
    &__amount {
      grid-column: 1 / -1;
    }
    &__thumbs {
      grid-row: 3;
    }
    &__amount {
      grid-row: 3;
      justify-self: end;
    }
    &__chevron {
      grid-row: 1;
      grid-column: 3;
    }
    &__details {
      padding: 6px 4px 18px;
    }
    &__steps {
      flex-direction: column;
      gap: 10px;
    }
    &__step {
      flex-direction: row;
      text-align: start;

      &::before,
      &::after {
        display: none;
      }
    }
    &__grid,
    &__grid--two {
      grid-template-columns: minmax(0, 1fr);
      margin-inline: 0;
    }
    &__col {
      padding: 14px 0 0;

      & + & {
        border-inline-start: 0;
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }
    &__actions {
      justify-content: flex-start;
    }
    &__countdown {
      justify-items: start;
      margin-inline-start: 28px;
    }
  }

  @media (pointer: coarse) {
    &__chevron {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
