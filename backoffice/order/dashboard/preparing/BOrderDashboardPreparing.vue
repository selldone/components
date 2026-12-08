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
    :class="
      modern
        ? [
            'sd-modern-widget b-order-preparation-modern',
            { 'b-order-preparation-modern--compact': compactShipping },
            { 'b-order-preparation-modern--vendor': modernVendorPanel },
            { 'b-order-preparation-modern--merchant': modernMerchantLayout },
          ]
        : {
            '-activated': in_this_step,
            'widget shadow my-3 mx-1 mx-md-3': true,
          }
    "
    class="text-start"
  >
    <u-widget-header
      :class="{
        'sd-modern-form-header b-order-preparation-modern__header': modern,
      }"
      :title="modern ? undefined : $t('process_center.preparing.title')"
    >
      <template #icon>
        <b-order-processing-icon
          name="preparation"
          :size="modernVendorPanel ? 20 : 22"
          :class="modernVendorPanel ? 'b-order-preparation-modern__vendor-heading-icon' : 'me-2'"
        />
      </template>
      <template v-if="modern" #title>
        {{ $t('process_center.preparing.title') }}
        <b-order-step-status :status="preparationStepStatus" />
      </template>
      <template v-if="modernVendorPanel && show_inputs && checked && !vendorPackageWarning" #actions>
        <button type="button" class="b-order-preparation-modern__vendor-toggle" :aria-expanded="vendorPackageExpanded" @click="vendor_package_expanded = !vendorPackageExpanded"><b-vendor-order-icon :name="!vendorPackageExpanded && isActive && !is_ready_action_disabled ? 'pencil' : 'chevron-down'" :size="15" :class="{ 'rotate-180': vendorPackageExpanded }" />{{ $t(vendorPackageExpanded ? 'vendor_fulfillment.hide_preparation' : isActive && !is_ready_action_disabled ? 'vendor_fulfillment.edit_package' : 'vendor_fulfillment.show_preparation') }}</button>
      </template>
      <template
        v-if="
          modern && !modernVendorPanel &&
          basket.delivery_state === PhysicalOrderStates.CheckQueue.code
        "
        #append-actions
      >
        <span class="b-order-preparation-modern__stage">{{
          $t("process_center.modern.preparation_pending")
        }}</span>
      </template>
    </u-widget-header>

    <p
      v-if="modern"
      class="sd-modern-subtitle b-order-preparation-modern__subtitle"
    >
      <span>{{
        $t(
          isModernFulfillment
            ? "process_center.modern.fulfillment_preparation_subtitle"
            : compactShipping
            ? "process_center.modern.subscription_preparation_subtitle"
            : "process_center.modern.preparation_subtitle",
        )
      }}</span>
      <v-tooltip
        location="top"
        content-class="sd-modern-tooltip text-start"
        :open-on-click="true"
        :open-on-focus="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            :icon="modernVendorPanel ? true : 'info_outline'"
            variant="text"
            class="sd-modern-icon-button sd-modern-info-button b-order-preparation-modern__help"
            :aria-label="$t('process_center.modern.preparation_help')"
          >
            <b-vendor-order-icon v-if="modernVendorPanel" name="info" :size="14" />
            <v-icon v-else-if="modernMerchantLayout" size="14" aria-hidden="true">info_outline</v-icon>
          </v-btn>
        </template>
        {{ $tm("process_center.preparing.checklist").join(" ") }}
      </v-tooltip>
    </p>
    <v-list-subheader v-else class="px-0">
      <span v-html="$t('process_center.preparing.message')"></span>
    </v-list-subheader>

    <div
      class="text-start"
      :class="{ 'b-order-preparation-modern__body': modern }"
    >
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Action ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <v-btn
        v-if="!modernVendorPanel || (isActive && vendorPackageExpanded)"
        :class="{
          disabled: !isActive,
          'sd-modern-button b-order-preparation-modern__action': modern,
          'sd-modern-button--x-large':
            modern && in_this_step && !is_ready_action_disabled,
          'sd-modern-button--primary': modernVendorPanel && in_this_step && !is_ready_action_disabled,
        }"
        :disabled="is_ready_action_disabled"
        :color="
          modern
            ? in_this_step && !is_ready_action_disabled
              ? 'primary'
              : undefined
            : in_this_step
              ? 'primary'
              : '#000'
        "
        :loading="busy"
        :size="
          (
            modern
              ? in_this_step && !is_ready_action_disabled
              : in_this_step || changed
          )
            ? 'x-large'
            : undefined
        "
        :variant="
          modern
            ? in_this_step && !is_ready_action_disabled
              ? 'flat'
              : 'outlined'
            : !in_this_step && !changed
              ? 'outlined'
              : 'elevated'
        "
        class="tnt"
        rounded
        @click="preparingOrder"
      >
        <b-vendor-order-icon v-if="modernVendorPanel" :name="checked ? 'save' : 'package-check'" :size="in_this_step && !is_ready_action_disabled ? 20 : 16" class="me-2" />
        <v-icon v-else-if="modern" start>{{
          compactShipping && checked ? "save" : "inventory"
        }}</v-icon>
        <v-icon v-else-if="changed" start>assignment_turned_in</v-icon>

        <v-icon v-else-if="checked" start>check</v-icon>
        <v-icon v-else-if="in_this_step" :class="{ 'blink-me': !modern }" start
          >fiber_manual_record
        </v-icon>

        {{
          $t(
            modern
              ? (compactShipping || modernVendorPanel) && checked
                ? "process_center.basket_list.apply_change_action"
                : "process_center.modern.ready_action"
              : "process_center.preparing.action",
          )
        }}
      </v-btn>
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Help ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <ul v-if="!modern" class="tips mt-4 text-muted">
        <li
          v-for="item in $tm('process_center.preparing.checklist')"
          :key="item"
        >
          {{ item }}
        </li>
      </ul>
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Select Type ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Vendor panel: locked before confirmation, summary once ready ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <p v-if="vendorLocked && show_inputs" class="sd-modern-notice sd-modern-notice--compact b-order-preparation-modern__vendor-note">
        <v-icon size="16" aria-hidden="true">lock</v-icon>
        <span class="sd-modern-notice__content">{{ $t('vendor_fulfillment.preparation_locked') }}</span>
      </p>
      <dl v-else-if="modernVendorPanel && show_inputs && checked && !vendorPackageExpanded" class="b-order-preparation-modern__summary">
        <div v-if="has_shipping_services">
          <dt>{{ $t('process_center.preparing.delivery_type') }}</dt>
          <dd><img v-if="selectedTransportation" :src="selectedTransportation.image" width="20" height="20" alt="" />{{ selectedTransportation?.title || '—' }}</dd>
        </div>
        <div>
          <dt>{{ $t('process_center.preparing.packing_weight') }}</dt>
          <dd><bdi dir="ltr">{{ weight ? `${weight} ${mass_unit}` : '—' }}</bdi></dd>
        </div>
        <div>
          <dt>{{ $t('process_center.preparing.packing_size') }}</dt>
          <dd><bdi dir="ltr">{{ has_box_size ? `${width} × ${length} × ${height} ${size_unit}` : '—' }}</bdi></dd>
        </div>
        <div v-if="has_shipping_services && shop_transportation">
          <dt>{{ $t('process_center.modern.preparation_carrier_limits') }}</dt>
          <dd><b-vendor-order-icon name="check" :size="15" />{{ $t('vendor_fulfillment.within_limits') }}</dd>
        </div>
      </dl>

      <v-row
        v-if="show_inputs"
        v-show="!modernVendorPanel || (vendorPackageExpanded && !vendorLocked)"
        :class="{ 'b-order-preparation-modern__grid': modern }"
        no-gutters
      >
          <v-col
            v-if="has_shipping_services"
            :class="{ 'b-order-preparation-modern__method': modern }"
            style="padding: 0"
            cols="12"
          >
            <!-- Delivery Type -->

            <h3 v-if="modernMerchantLayout" class="b-order-preparation-modern__section-title">
              {{ $t("process_center.preparing.delivery_type") }}
            </h3>
            <p v-else class="mt-2 small text-muted">
              <b-vendor-order-icon v-if="modernVendorPanel" name="truck" :size="16" class="me-1" /><v-icon v-else size="small">{{
                modern ? "local_shipping" : "fa:fas fa-shipping-fast"
              }}</v-icon>
              {{ $t("process_center.preparing.delivery_type") }}
            </p>

            <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃ Select Type ▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
            <template v-if="modernMerchantLayout && !compactShipping && !isModernFulfillment">
              <div
                v-if="selectedTransportation || (!is_ready_action_disabled && transportation_items.length)"
                class="b-order-preparation-modern__carrier"
              >
                <v-avatar v-if="selectedTransportation" size="36" rounded="lg" class="b-order-preparation-modern__carrier-icon">
                  <img :src="selectedTransportation.image" width="24" height="24" alt="" />
                </v-avatar>
                <div v-if="selectedTransportation" class="b-order-preparation-modern__carrier-name">
                  <strong>{{ selectedTransportation.title }}</strong>
                  <p v-if="selectedTransportation.desc">{{ selectedTransportation.desc }}</p>
                </div>
                <v-menu
                  v-if="!is_ready_action_disabled && transportation_items.length"
                  content-class="sd-modern-select-menu text-start"
                  location="bottom end"
                  max-height="420"
                  max-width="420"
                >
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      aria-haspopup="listbox"
                      :aria-label="selectedTransportation
                        ? `${$t('process_center.modern.preparation_change_shipping')} · ${$t('process_center.preparing.delivery_type')}`
                        : undefined"
                      append-icon="expand_more"
                      class="b-order-preparation-modern__change"
                      color="primary"
                      min-height="44"
                      variant="text"
                    >{{ $t(selectedTransportation
                        ? "process_center.modern.preparation_change_shipping"
                        : "process_center.modern.preparation_choose_shipping") }}</v-btn>
                  </template>
                  <v-list
                    :aria-label="$t('process_center.preparing.delivery_type')"
                    density="compact"
                    role="listbox"
                  >
                    <v-list-item
                      v-for="item in transportation_items"
                      :key="item.value"
                      :active="transportation === item.value"
                      :aria-selected="transportation === item.value"
                      :title="item.title"
                      :subtitle="item.desc"
                      :value="item.value"
                      class="b-order-preparation-modern__method-option"
                      role="option"
                      @click="transportation = item.value"
                    >
                      <template #prepend>
                        <v-avatar size="24" rounded="0" class="me-2">
                          <img :src="item.image" width="24" height="24" alt="" />
                        </v-avatar>
                      </template>
                    </v-list-item>
                  </v-list>
                </v-menu>
              </div>
              <div v-else class="sd-modern-subtitle">
                {{ $t(transportation_items.length
                  ? "process_center.modern.preparation_no_shipping_selected"
                  : "process_center.modern.preparation_no_shipping_methods") }}
              </div>
            </template>
            <v-select
              v-else-if="modern && compactShipping"
              v-model="transportation"
              :items="transportation_items"
              :disabled="is_ready_action_disabled"
              :aria-label="$t('process_center.preparing.delivery_type')"
              :placeholder="
                $t('process_center.modern.subscription_shipping_placeholder')
              "
              :menu-props="{
                contentClass: 'sd-modern-select-menu text-start',
                maxHeight: 420,
              }"
              class="sd-modern-underlined-field b-order-preparation-modern__compact-method"
              item-title="title"
              item-value="value"
              variant="underlined"
              clearable
              hide-details
              single-line
            >
              <template #selection="{ internalItem: item }">
                <img
                  :src="item.raw.image"
                  width="20"
                  height="20"
                  alt=""
                  class="me-2"
                />
                <span>{{ item.raw.title }}</span>
              </template>
              <template #item="{ internalItem: item, props }">
                <v-list-item
                  v-bind="props"
                  class="text-start b-order-preparation-modern__method-option"
                >
                  <template #prepend>
                    <v-avatar size="24" rounded="0" class="me-2"
                      ><img :src="item.raw.image" width="24" height="24" alt=""
                    /></v-avatar>
                  </template>
                  <template #subtitle>
                    <span
                      class="b-order-preparation-modern__option-description"
                      >{{ item.raw.desc }}</span
                    >
                    <span
                      v-if="transportationLimits(item.raw).length"
                      class="b-order-preparation-modern__option-limits"
                      >{{ transportationLimits(item.raw).map(({ label, value }) => `${$t(label)}: ${value}`).join(" · ") }}</span
                    >
                    <span class="b-order-preparation-modern__option-services">
                      <s-dense-images-circles
                        v-if="
                          Array.isArray(item.raw.info?.service_ids) &&
                          item.raw.info.service_ids.length
                        "
                        :images="
                          item.raw.info.service_ids.map((k) =>
                            DeliveryServiceHelper.GetDeliveryServiceIconById(k),
                          )
                        "
                        :limit="20"
                        :size="24"
                        color="#673AB7"
                      ></s-dense-images-circles>
                      <u-dense-circles-users
                        v-if="
                          Array.isArray(item.raw.info?.user_ids) &&
                          item.raw.info.user_ids.length
                        "
                        :ids="item.raw.info.user_ids"
                        :limit="20"
                        :size="24"
                        color="#FFA000"
                      ></u-dense-circles-users>
                    </span>
                  </template>
                </v-list-item>
              </template>
            </v-select>
            <u-smart-select
              v-else
              v-model="transportation"
              :items="transportation_items"
              :readonly="!isActive || ((modernVendorPanel || isModernFulfillment) && is_ready_action_disabled)"
              :accessible="modernMerchantLayout"
              border
              :class="
                modern ? 'b-order-preparation-modern__method-select' : 'my-5'
              "
              item-description="desc"
              item-image="image"
              item-text="title"
              item-value="value"
              rounded
            >
              <template v-slot:append-title="{ item }">
                <span
                  v-if="!modernMerchantLayout || item.value !== transportation"
                  :class="{
                    'b-order-preparation-modern__method-limits': modern,
                  }"
                >
                  <v-chip
                    v-if="item.transportation?.distance"
                    class="ma-1"
                    label
                    size="x-small"
                    variant="plain"
                  >
                    {{ $t("global.commons.distance") }}:
                    {{ item.transportation.distance }} {{ distance_unit }}
                  </v-chip>
                  <v-chip
                    v-if="item.transportation?.max_weight"
                    class="ma-1"
                    label
                    size="x-small"
                    variant="plain"
                  >
                    {{ $t("global.commons.weight") }}:
                    {{ item.transportation.max_weight }} {{ mass_unit }}
                  </v-chip>

                  <v-chip
                    v-if="item.transportation?.max_w"
                    class="ma-1"
                    label
                    size="x-small"
                    variant="plain"
                  >
                    {{ $t("global.commons.width") }}:
                    {{ item.transportation.max_w }} {{ size_unit }}
                  </v-chip>
                  <v-chip
                    v-if="item.transportation?.max_l"
                    class="ma-1"
                    label
                    size="x-small"
                    variant="plain"
                  >
                    {{ $t("global.commons.length") }}:
                    {{ item.transportation.max_l }} {{ size_unit }}
                  </v-chip>
                  <v-chip
                    v-if="item.transportation?.max_h"
                    class="ma-1"
                    label
                    size="x-small"
                    variant="plain"
                  >
                    {{ $t("global.commons.height") }}:
                    {{ item.transportation.max_h }} {{ size_unit }}
                  </v-chip>
                </span>
              </template>

              <template v-slot:description="{ item }">
                <div
                  v-if="!modernMerchantLayout || item.value !== transportation"
                  :class="
                    modern
                      ? 'b-order-preparation-modern__method-services'
                      : 'd-flex align-center'
                  "
                >
                  <!-- Services -->

                  <div
                    v-if="
                      item.info &&
                      item.info.service_ids &&
                      Array.isArray(item.info.service_ids)
                    "
                    class="flex-grow-1"
                  >
                    <s-dense-images-circles
                      :images="
                        item.info.service_ids.map((k) =>
                          DeliveryServiceHelper.GetDeliveryServiceIconById(k),
                        )
                      "
                      :limit="20"
                      :size="modern ? 24 : 32"
                      color="#673AB7"
                      circle-color="#fff"
                      title="Active services"
                    ></s-dense-images-circles>
                  </div>

                  <!-- Couriers -->

                  <div
                    v-if="
                      item.info &&
                      item.info.user_ids &&
                      Array.isArray(item.info.user_ids)
                    "
                    class="flex-grow-1"
                  >
                    <u-dense-circles-users
                      :ids="item.info.user_ids"
                      :limit="20"
                      :size="modern ? 24 : 32"
                      color="#FFA000"
                      circle-color="#fff"
                      title="Active couriers"
                    ></u-dense-circles-users>
                  </div>
                </div>
              </template>
            </u-smart-select>
            <template v-if="modernMerchantLayout">
              <div v-if="selectedTransportationLimits.length" class="b-order-preparation-modern__carrier-limits">
                <h4>{{ $t("process_center.modern.preparation_carrier_limits") }}</h4>
                <dl>
                  <div v-for="limit in selectedTransportationLimits" :key="limit.label">
                    <dt>
                      {{ $t(limit.label) }}
                      <small v-if="limit.dimensions">
                        {{ $t("add_product.shipping_modern.width_short") }} ×
                        {{ $t("add_product.shipping_modern.length_short") }} ×
                        {{ $t("add_product.shipping_modern.height_short") }}
                      </small>
                    </dt>
                    <dd><bdi>{{ limit.value }}</bdi></dd>
                  </div>
                </dl>
              </div>
              <div v-if="selectedTransportation?.info" class="b-order-preparation-modern__method-services">
                <s-dense-images-circles
                  v-if="Array.isArray(selectedTransportation.info.service_ids) && selectedTransportation.info.service_ids.length"
                  :images="selectedTransportation.info.service_ids.map((id) => DeliveryServiceHelper.GetDeliveryServiceIconById(id))"
                  :limit="20"
                  :size="24"
                  :title="$t('global.commons.delivery_services')"
                  color="#673AB7"
                />
                <u-dense-circles-users
                  v-if="Array.isArray(selectedTransportation.info.user_ids) && selectedTransportation.info.user_ids.length"
                  :ids="selectedTransportation.info.user_ids"
                  :limit="20"
                  :size="24"
                  :title="$t('vendor_add.shipping.couriers')"
                  color="#FFA000"
                />
              </div>
              <v-alert
                v-if="distance_warning"
                class="sd-modern-notice sd-modern-notice--compact b-order-preparation-modern__warning"
                density="compact"
                icon="warning_amber"
                :icon-size="18"
                variant="flat"
              >
                {{ $t("process_center.preparing.distance_warning") }}
                <bdi>{{ $t("global.commons.max") }} {{ shop_transportation?.distance }} {{ distance_unit }}</bdi>
              </v-alert>
            </template>
            <b-process-center-print-label-button v-if="showPrintPackageLabel" :basket="basket">
              <template #activator="{ props }">
                <v-btn v-bind="props" color="primary" variant="text" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-preparation-modern__print-label">
                  <v-icon start size="16" aria-hidden="true">fa:fas fa-receipt</v-icon>
                  {{ $t('process_center.modern.preparation_print_package_label') }}
                </v-btn>
              </template>
            </b-process-center-print-label-button>
          </v-col>
          <div
            :class="{
              'b-order-preparation-modern__column': modern,
              'b-order-preparation-modern__package': modernMerchantLayout,
            }"
            :style="modern ? undefined : 'display: contents'"
          >
          <h3 v-if="modernMerchantLayout" class="b-order-preparation-modern__section-title">
            {{ $t(compactShipping
              ? "process_center.modern.subscription_package_title"
              : "process_center.modern.preparation_package_title") }}
          </h3>
          <div
            v-if="
              modern && !isRolePanel && (!IS_VENDOR_PANEL || CAN_ADD_SHIPPING)
            "
            class="b-order-preparation-modern__package-picker"
          >
            <div
              v-if="compactShipping"
              class="b-order-preparation-modern__package-heading"
            >
              <h3 v-if="!modernMerchantLayout" class="sd-modern-list-header">
                {{ $t("process_center.modern.subscription_package_title") }}
              </h3>
              <p>
                {{ $t("process_center.modern.subscription_package_subtitle") }}
              </p>
            </div>
            <b-box-input
              v-model="box_id"
              :modern="modern && (compactShipping || modernVendorPanel || modernMerchantLayout)"
              :disabled="compactShipping || modernVendorPanel || isModernFulfillment || modernMerchantLayout ? is_ready_action_disabled : undefined"
              :dimension-unit="size_unit"
              :weight-unit="mass_unit"
              :hide-details="modernMerchantLayout ? 'auto' : undefined"
              :label="$t('process_center.modern.load_package_measurements')"
              class="sd-modern-underlined-field b-order-preparation-modern__box-input"
              @update:model-value="loadPackageMeasurements"
            ></b-box-input>
          </div>
          <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Weight ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

          <v-col
            :class="
              modern
                ? 'b-order-preparation-modern__weight'
                : 'border-end-grater-md pa-2'
            "
            cols="12"
            md="4"
          >
            <p v-if="!modern" class="mt-2 small text-muted">
              <v-icon size="small"> fa:fas fa-weight-hanging</v-icon>
              {{ $t("process_center.preparing.packing_weight") }}
            </p>

            <u-number-input
              v-model="weight"
              :decimal="3"
              :label="
                $t(
                  modern
                    ? 'process_center.preparing.packing_weight'
                    : 'product_extra_physical.weight',
                )
              "
              :messages="
                modern
                  ? undefined
                  : `Total items weight: ${total_items_weight} ${mass_unit}`
              "
              :min="total_items_weight"
              :hide-details="modernMerchantLayout"
              :text-center="!modernMerchantLayout"
              :readonly="
                !isActive ||
                (modern && (compactShipping || modernVendorPanel || isModernFulfillment || modernMerchantLayout) && is_ready_action_disabled)
              "
              :suffix="mass_unit"
              :class="
                modern
                  ? 'sd-modern-underlined-field b-order-preparation-modern__input b-order-preparation-modern__weight-field'
                  : 'my-3 max-w-250 mx-auto'
              "
            />
            <p v-if="modern" class="b-order-preparation-modern__weight-help">
              {{
                $t("process_center.preparing.items_weight_calculation", {
                  weight: total_items_weight,
                  unit: mass_unit,
                })
              }}
              · {{ $t("process_center.modern.include_packaging_weight") }}
            </p>

            <div
              v-if="has_shipping_services && (!modernMerchantLayout || weight_warning || volume_warning)"
              :class="modern ? 'b-order-preparation-modern__warnings' : 'mt-5'"
            >
              <v-alert
                v-if="!modernMerchantLayout"
                :model-value="distance_warning"
                :class="
                  modern
                    ? 'sd-modern-notice sd-modern-notice--compact b-order-preparation-modern__warning'
                    : 'small mb-2'
                "
                :color="modern ? undefined : '#F57C00'"
                density="compact"
                :variant="modern ? 'flat' : 'tonal'"
              >
                <template v-if="modern" #prepend>
                  <b-vendor-order-icon v-if="modernVendorPanel" name="navigation" :size="18" aria-hidden="true" />
                  <v-icon v-else size="18" aria-hidden="true">explore</v-icon>
                </template>
                <v-icon v-if="!modern" start>fa:fas fa-compass</v-icon>
                {{ $t("process_center.preparing.distance_warning") }}
                <v-chip
                  class="ma-1"
                  color="#E64A19"
                  label
                  size="x-small"
                  variant="flat"
                  >Max: {{ shop_transportation?.distance }} {{ distance_unit }}
                </v-chip>
              </v-alert>
              <v-alert
                :model-value="weight_warning"
                :class="
                  modern
                    ? 'sd-modern-notice sd-modern-notice--compact b-order-preparation-modern__warning'
                    : 'small mb-2'
                "
                :color="modern ? undefined : '#F57C00'"
                density="compact"
                :variant="modern ? 'flat' : 'tonal'"
              >
                <template v-if="modern" #prepend>
                  <b-vendor-order-icon v-if="modernVendorPanel" name="weight" :size="18" aria-hidden="true" />
                  <v-icon v-else size="18" aria-hidden="true">scale</v-icon>
                </template>
                <v-icon v-if="!modern" start>fa:fas fa-weight-hanging</v-icon>
                {{ $t("process_center.preparing.weight_warning") }}
                <v-chip
                  class="ma-1"
                  color="#E64A19"
                  label
                  size="x-small"
                  variant="flat"
                  >Max: {{ shop_transportation?.max_weight }} {{ mass_unit }}
                </v-chip>
              </v-alert>
              <v-alert
                :model-value="volume_warning"
                :class="
                  modern
                    ? 'sd-modern-notice sd-modern-notice--compact b-order-preparation-modern__warning'
                    : 'small mb-2'
                "
                :color="modern ? undefined : '#F57C00'"
                density="compact"
                :variant="modern ? 'flat' : 'tonal'"
              >
                <template v-if="modern" #prepend>
                  <b-vendor-order-icon v-if="modernVendorPanel" name="ruler" :size="18" aria-hidden="true" />
                  <v-icon v-else size="18" aria-hidden="true">straighten</v-icon>
                </template>
                <v-icon v-if="!modern" start>fa:fas fa-ruler-combined</v-icon>

                {{ $t("process_center.preparing.volume_warning") }}
                <v-chip
                  class="ma-1"
                  color="#E64A19"
                  label
                  size="x-small"
                  variant="flat"
                  >Max w: {{ shop_transportation?.max_w }} {{ size_unit }}
                </v-chip>
                <v-chip
                  class="ma-1"
                  color="#E64A19"
                  label
                  size="x-small"
                  variant="flat"
                  >Max l: {{ shop_transportation?.max_l }} {{ size_unit }}
                </v-chip>
                <v-chip
                  class="ma-1"
                  color="#E64A19"
                  label
                  size="x-small"
                  variant="flat"
                  >Max h: {{ shop_transportation?.max_h }} {{ size_unit }}
                </v-chip>
              </v-alert>
            </div>
          </v-col>
        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Size ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
          <v-col
            :class="
              modern
                ? 'b-order-preparation-modern__dimensions'
                : 'border-end-grater-md pa-2'
            "
            cols="12"
            md="4"
          >
            <p v-if="!modern" class="mt-2 small text-muted">
              <v-icon size="small"> fa:fas fa-box</v-icon>
              {{ $t("process_center.preparing.packing_size") }}
            </p>

            <u-number-input
              v-model="width"
              :label="$t('product_extra_physical.width')"
              :min="0"
              :hide-details="modernMerchantLayout"
              :text-center="!modernMerchantLayout"
              :readonly="
                !isActive ||
                (modern && (compactShipping || modernVendorPanel || isModernFulfillment || modernMerchantLayout) && is_ready_action_disabled)
              "
              :step="10"
              :suffix="size_unit"
              :class="
                modern
                  ? 'sd-modern-underlined-field b-order-preparation-modern__input b-order-preparation-modern__width-field'
                  : 'my-3 max-w-250 mx-auto'
              "
            />

            <u-number-input
              v-model="length"
              :label="$t('product_extra_physical.length')"
              :min="0"
              :hide-details="modernMerchantLayout"
              :text-center="!modernMerchantLayout"
              :readonly="
                !isActive ||
                (modern && (compactShipping || modernVendorPanel || isModernFulfillment || modernMerchantLayout) && is_ready_action_disabled)
              "
              :step="10"
              :suffix="size_unit"
              :class="
                modern
                  ? 'sd-modern-underlined-field b-order-preparation-modern__input b-order-preparation-modern__length-field'
                  : 'my-3 max-w-250 mx-auto'
              "
            />

            <u-number-input
              v-model="height"
              :label="$t('product_extra_physical.height')"
              :min="0"
              :hide-details="modernMerchantLayout"
              :text-center="!modernMerchantLayout"
              :readonly="
                !isActive ||
                (modern && (compactShipping || modernVendorPanel || isModernFulfillment || modernMerchantLayout) && is_ready_action_disabled)
              "
              :step="10"
              :suffix="size_unit"
              :class="
                modern
                  ? 'sd-modern-underlined-field b-order-preparation-modern__input b-order-preparation-modern__height-field'
                  : 'my-3 max-w-250 mx-auto'
              "
            />
          </v-col>
          <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ 3D Box ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

          <v-col
            :class="
              modern
                ? 'b-order-preparation-modern__box position-relative'
                : 'pa-2 position-relative'
            "
            cols="12"
            md="4"
          >
            <b-box-input
              v-if="
                !modern &&
                !isRolePanel &&
                (!IS_VENDOR_PANEL || CAN_ADD_SHIPPING)
              "
              v-model="box_id"
              @update:model-value="
                (v) => {
                  if (v) {
                    width = v.width;
                    length = v.length;
                    height = v.height;
                    weight = v.weight;
                  }
                }
              "
              :class="
                modern
                  ? 'sd-modern-underlined-field b-order-preparation-modern__box-input'
                  : 'my-3 mx-auto'
              "
            ></b-box-input>

            <div
              v-if="modernMerchantLayout || modernVendorPanel"
              class="b-order-preparation-modern__preview"
              role="img"
              :aria-label="has_box_size
                ? $t('add_product.shipping_modern.preview_accessibility', { width, length, height, unit: size_unit })
                : $t('add_product.shipping_modern.preview_empty')"
            >
              <u-cube
                v-if="has_box_size"
                :x="width"
                :y="length"
                :z="height"
                :size="96"
                cardboard
                aria-hidden="true"
              />
              <u-cube
                v-else
                modern
                :x="width"
                :y="length"
                :z="height"
                aria-hidden="true"
                class="b-order-preparation-modern__preview-outline"
              />
            </div>
            <u-cube
              v-else-if="has_box_size"
              :x="width"
              :y="length"
              :z="height"
              :size="modern ? 140 : 200"
              :class="{ 'b-order-preparation-modern__preview': modern }"
            />
            <p
              v-else
              :class="
                modern
                  ? 'b-order-preparation-modern__box-empty'
                  : 'position-absolute center-absolute text-muted m-0 text-uppercase'
              "
            >
              {{ $t("global.commons.no_data") }}!
            </p>
          </v-col>
        </div>
      </v-row>
      <div
        v-else
        :class="
          modern
            ? 'sd-modern-notice b-order-preparation-modern__unavailable'
            : 'pa-3 my-12 typo-body text-muted text-center'
        "
      >
        {{
          $t(
            modern
              ? "process_center.modern.preparation_unavailable"
              : "process_center.preparing.not_available_message",
          )
        }}
      </div>
      <p
        v-if="modern && compactShipping"
        class="b-order-preparation-modern__guidance"
      >
        {{ $t("process_center.modern.subscription_preparation_guidance") }}
      </p>
    </div>
  </div>
</template>

<script lang="ts">
import UNumberInput from "../../../../ui/number/input/UNumberInput.vue";
import UCube from "../../../../ui/cube/UCube.vue";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { BasketHelper } from "@selldone/core-js/helper/shop/BasketHelper";
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import UDenseCirclesUsers from "../../../../ui/dense-circles/users/UDenseCirclesUsers.vue";
import SDenseImagesCircles from "../../../../ui/image/SDenseImagesCircles.vue";
import { Basket, DeliveryServiceHelper } from "@selldone/core-js";
import UWidgetHeader from "@selldone/components-vue/ui/widget/header/UWidgetHeader.vue";
import BVendorOrderIcon from "../../../process-center/list/icon/BVendorOrderIcon.vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BOrderStepStatus from "../../icon/BOrderStepStatus.vue";
import { VendorMemberTypes } from "@selldone/core-js/models/shop/vendor/vendor_member.model.ts";
import BBoxInput from "@selldone/components-vue/backoffice/box/input/BBoxInput.vue";
import BProcessCenterPrintLabelButton from "@selldone/components-vue/backoffice/process-center/print/label/BProcessCenterPrintLabelButton.vue";

export default {
  name: "BOrderDashboardPreparing",
  inject: { $shop: { default: null } },
  components: {
    BProcessCenterPrintLabelButton,
    BVendorOrderIcon,
    BOrderProcessingIcon,
    BOrderStepStatus,
    BBoxInput,
    UWidgetHeader,
    SDenseImagesCircles,
    UDenseCirclesUsers,
    USmartSelect,
    UCube,
    UNumberInput,
  },
  emits: ["confirm-preparing"],
  props: {
    modern: { type: Boolean, default: false },
    isFulfillment: { type: Boolean, default: false },
    compactShipping: { type: Boolean, default: false },
    shop: {
      require: true,
      type: Object,
    },
    vendor: {},
    basket: {
      require: true,
      type: Object,
    },
    isRolePanel: Boolean,
  },

  data: function () {
    return {
      PhysicalOrderStates: Basket.PhysicalOrderStates,
      busy: false,

      //------------------------
      transportation: null,

      weight: null,

      width: null,
      length: null,
      height: null,

      box_id: null,
      vendor_package_expanded: false,
    };
  },
  watch: {
    'basket.delivery_state'(state) {
      // The vendor edits while packing; a ready package folds into its summary.
      if (this.modernVendorPanel) this.vendor_package_expanded = state === Basket.PhysicalOrderStates.OrderConfirm.code;
    },
    /* transportation(transportation) {
      this.delivery_info.type =transportation;
    },*/

    delivery_info() {
      this.loadData();
    },
  },

  computed: {
    /** Two-group layout (shipping method | package) of the shop and vendor panels. */
    modernMerchantLayout() {
      return this.modern && !this.isRolePanel;
    },
    showPrintPackageLabel() {
      const { shop_id, basket_id } = this.$route.params;
      // The native label sheet uses the shop provided by the merchant page.
      return this.modernMerchantLayout && !this.modernVendorPanel && !this.isFulfillment && !!this.shop?.id &&
        String(this.$shop?.id) === String(this.shop.id) &&
        (shop_id == null || String(shop_id) === String(this.shop.id)) &&
        !!this.basket?.id && String(this.basket.id) === String(basket_id);
    },
    isModernFulfillment() {
      return this.modern && this.isFulfillment;
    },
    modernVendorPanel() {
      return this.modern && !!this.IS_VENDOR_PANEL;
    },
    vendorReadOnly() {
      // Vendor write permission is checked again while retaining readable package details.
      return this.modernVendorPanel && (!this.vendor || typeof this.writeVendorAccess !== 'function' || !this.writeVendorAccess(this.vendor, VendorMemberTypes.VendorMemberRegionCode.ORDERS));
    },
    vendorPackageWarning() {
      return this.has_shipping_services && (this.distance_warning || this.weight_warning || this.volume_warning);
    },
    vendorPackageExpanded() {
      return this.vendor_package_expanded || this.vendorPackageWarning;
    },
    /** Preparation opens once the vendor has confirmed the items. */
    vendorLocked() {
      return this.modernVendorPanel && !this.checked && !this.in_this_step;
    },
    DeliveryServiceHelper() {
      return DeliveryServiceHelper;
    },
    has_shipping_services() {
      return (
        !this.IS_VENDOR_PANEL /*🟢 Not Vendor Panel 🟢*/ ||
        !!this.shop.marketplace?.shipping
      ); /*Marketplace enable shipping for vendors*/
    },

    has_delivery() {
      return ShopOptionsHelper.AskShippingAddress(
        this.shop,
        this.basket.type,
      ); /*Maybe disabled by seller for physical / service orders*/
    },
    show_inputs() {
      return (
        this.has_delivery ||
        (!!this.basket.receiver_info &&
          this.basket.receiver_info.address &&
          !!this.delivery_info)
      );
    },

    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },
    /**
     * Only in marketplaces
     */
    marketplace() {
      return this.shop && this.shop.marketplace;
    },

    /**
     * For vendor panel!
     * @constructor
     */
    CAN_ADD_SHIPPING() {
      return this.marketplace?.shipping;
    },

    size_unit() {
      return ShopOptionsHelper.GetSizeUnit(this.shop);
    },

    mass_unit() {
      return ShopOptionsHelper.GetMassUnit(this.shop);
    },

    distance_unit() {
      return "km";
    },

    changed() {
      return (
        this.width !== this.delivery_info.volume.width ||
        this.length !== this.delivery_info.volume.length ||
        this.height !== this.delivery_info.volume.height ||
        this.weight !== this.delivery_info.weight ||
        this.transportation !== this.delivery_info.type
      );
    },

    checked() {
      return [
        Basket.PhysicalOrderStates.PreparingOrder.code,
        Basket.PhysicalOrderStates.SentOrder.code,
        Basket.PhysicalOrderStates.ToCustomer.code,
      ].includes(this.basket.delivery_state);
    },
    preparationStepStatus() {
      if (this.basket.reject || ![Basket.Status.Payed.code, Basket.Status.COD.code].includes(this.basket.status)) return null;
      if (this.checked) return "complete";
      if (!this.isRolePanel && !this.modernVendorPanel && !this.writeShopAccess?.("ORDERS")) return null;
      return this.in_this_step && !this.is_ready_action_disabled ? "active" : null;
    },
    in_this_step() {
      return (
        this.basket.delivery_state ===
        Basket.PhysicalOrderStates.OrderConfirm.code
      );
    },

    has_box_size() {
      return [this.width, this.length, this.height].every(
        (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      );
    },
    isActive() {
      return (
        this.basket.delivery_state ===
          Basket.PhysicalOrderStates.OrderConfirm.code ||
        this.basket.delivery_state ===
          Basket.PhysicalOrderStates.PreparingOrder.code
      );
    },
    is_ready_action_disabled() {
      return (
        this.modern &&
        (this.vendorReadOnly || this.busy ||
          !this.isActive ||
          !!this.basket.reject ||
          !(this.isModernFulfillment ? [Basket.Status.Payed.code] : [Basket.Status.Payed.code, Basket.Status.COD.code]).includes(
            this.basket.status,
          ))
      );
    },

    delivery_info() {
      return this.basket.delivery_info ? this.basket.delivery_info : {};
    },

    is_cod() {
      return this.basket.status === Basket.Status.COD.code;
    },

    distance() {
      return this.delivery_info.distance;
    },
    /*
    weight() {
      return this.delivery_info.weight;
    },*/
    /*  volume() {
      return this.delivery_info.volume;
    },*/
    /* width() {
      return this.volume?this.volume.width:0;
    },


    length() {
      return this.volume?this.volume.length:0;
    },


    height() {
      return this.volume?this.volume.height:0;
    },*/

    shop_transportation() {
      if (!this.transportation) return null;
      return this.findShopTransportation(this.transportation);
    },
    distance_warning() {
      return !!(
        this.shop_transportation &&
        this.shop_transportation.distance < this.distance
      );
    },
    volume_warning() {
      return !!(
        this.shop_transportation &&
        (this.shop_transportation.max_w < this.width ||
          this.shop_transportation.max_h < this.height ||
          this.shop_transportation.max_l < this.length)
      );
    },
    weight_warning() {
      return !!(
        this.shop_transportation &&
        this.shop_transportation.max_weight < this.weight
      );
    },

    transportations() {
      if (this.vendor) return this.vendor.transportations;
      return this.shop.transportations;
    },

    transportation_items() {
      let out = [];
      this.transportations?.forEach((t) => {
        const obj = ShopTransportations[t.type];

        out.push({
          value: t.type,
          title: t.title ? t.title : this.$t(obj.name),
          desc: this.$t(obj.description),
          image: t.logo ? this.getShopImagePath(t.logo) : obj.icon,
          info: t.info,
          transportation: t,
        });
      });

      return out;
    },

    selectedTransportation() {
      return this.transportation_items.find((item) => item.value === this.transportation);
    },

    selectedTransportationLimits() {
      const item = this.selectedTransportation;
      if (!item) return [];
      const limits = this.transportationLimits(item);
      const { max_w, max_l, max_h } = item.transportation;
      if (!max_w || !max_l || !max_h) return limits;
      return [
        ...limits.slice(0, -3),
        {
          label: "process_center.preparing.packing_size",
          value: `${max_w} × ${max_l} × ${max_h} ${this.size_unit}`,
          dimensions: true,
        },
      ];
    },

    total_items_weight() {
      return BasketHelper.GetTotalBasketItemsWeight(this.basket);
    },
  },
  methods: {
    transportationLimits(item) {
      const limits = item.transportation;
      return [
        ["global.commons.distance", limits?.distance, this.distance_unit],
        ["global.commons.weight", limits?.max_weight, this.mass_unit],
        ["global.commons.width", limits?.max_w, this.size_unit],
        ["global.commons.length", limits?.max_l, this.size_unit],
        ["global.commons.height", limits?.max_h, this.size_unit],
      ]
        .filter(([, value]) => value)
        .map(([label, value, unit]) => ({ label, value: `${value} ${unit}` }));
    },
    loadPackageMeasurements(packageInfo) {
      // Clearing or typing in the combobox keeps the current measurements.
      if (!packageInfo || typeof packageInfo !== "object") return;
      this.width = packageInfo.width;
      this.length = packageInfo.length;
      this.height = packageInfo.height;
      this.weight = packageInfo.weight;
    },
    findShopTransportation(type) {
      return this.transportations?.find((it) => it.type === type);
    },
    preparingOrder() {
      if (this.is_ready_action_disabled) return;
      this.busy = true;

      // Assign new values here:
      const delivery_info = Object.assign({}, this.delivery_info);
      delivery_info.weight = this.weight;

      delivery_info.volume = {
        width: this.width,
        length: this.length,
        height: this.height,
      };
      delivery_info.type = this.transportation;

      this.$emit("confirm-preparing", {
        delivery_info: delivery_info,
        callback: () => {
          this.busy = false;
        },
      });
    },
    loadData() {
      if (!this.delivery_info.volume) this.delivery_info.volume = {};

      this.transportation = this.delivery_info.type;

      // Check if transportation is available:
      if (
        this.transportation &&
        !this.transportations?.some((t) => t.type === this.transportation)
      )
        this.transportation = null;

      this.weight = this.delivery_info.weight;

      this.width = this.delivery_info.volume.width;
      this.length = this.delivery_info.volume.length;
      this.height = this.delivery_info.volume.height;
    },
  },
  created() {
    this.vendor_package_expanded = this.modernVendorPanel && this.in_this_step;
    this.loadData();
  },
};
</script>

<style lang="scss" scoped>
.b-order-preparation-modern {
  &.sd-modern-widget {
    padding: 20px;
    margin-block-end: 18px;
    border-radius: 16px;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
  }

  &.disabled {
    opacity: 1 !important;
  }
  &__header {
    margin-block-end: 0;
  }
  &__header :deep(h2) {
    font-family: inherit;
    font-size: 18px;
    font-weight: 500;
    line-height: 24px;
  }
  &__stage {
    align-self: center;
    margin-inline-start: auto;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 17px;
  }
  &__subtitle {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 4px 0 20px;
    font-size: 12px;
    line-height: 18px;
  }
  &__help {
    pointer-events: auto;
  }
  &__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  &__grid {
    grid-column: 1 / -1;
    grid-row: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr)) 140px;
    align-items: start;
    gap: 10px 20px;
    margin: 0;
  }
  &__column,
  &__weight,
  &__dimensions,
  &__box {
    display: contents;
  }
  &__method {
    grid-column: 1 / -1;
    grid-row: 1;
    width: auto;
    max-width: none;
    padding: 0 0 6px;
  }
  &__method > p,
  &__caption {
    margin: 0 0 8px !important;
    font-size: 11px;
    line-height: 17px;
    font-weight: 400;
    color: var(--sd-modern-muted);
  }
  &__package-picker {
    grid-column: 1 / 5;
    grid-row: 2;
    min-width: 0;
  }
  &__box-input {
    max-width: 420px;
    min-width: 0;
  }
  &__weight-field {
    grid-column: 1;
    grid-row: 3;
  }
  &__width-field {
    grid-column: 2;
    grid-row: 3;
  }
  &__length-field {
    grid-column: 3;
    grid-row: 3;
  }
  &__height-field {
    grid-column: 4;
    grid-row: 3;
  }
  &__weight-help {
    grid-column: 1 / 5;
    grid-row: 4;
    margin: -8px 0 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 17px;
  }
  &__warnings {
    grid-column: 1 / -1;
    grid-row: 5;
  }
  &__warnings:empty {
    display: none;
  }
  &__preview,
  &__box-empty {
    grid-column: 5;
    grid-row: 2 / 5;
    align-self: center;
  }
  &__box-empty {
    margin: 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    text-align: center;
  }
  &__method-select {
    margin: 0;
  }
  &__compact-method {
    margin-block-end: 8px;
  }
  &__compact-method :deep(.v-field__input) {
    display: flex;
    align-items: center;
    font-family: inherit;
    font-size: 12px;
    line-height: 18px;
  }
  &__compact-method :deep(.v-select__selection) {
    max-width: 100%;
    white-space: normal;
  }
  &__method-option {
    padding-block: 10px;
  }
  &__method-option :deep(.v-list-item-subtitle) {
    display: block;
    -webkit-line-clamp: unset;
    white-space: normal;
    overflow: visible;
  }
  &__option-description,
  &__option-limits {
    display: block;
    overflow-wrap: anywhere;
    font-size: 12px;
    line-height: 18px;
  }
  &__option-limits {
    margin-block-start: 5px;
  }
  &__option-services {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-start: 6px;
  }
  &__option-services:empty {
    display: none;
  }
  &__package-heading {
    margin-block-end: 12px;
  }
  &__package-heading > h3 {
    margin: 0;
  }
  &__package-heading > p,
  &__guidance {
    margin: 5px 0 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 17px;
  }
  &--compact &__body {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  &--compact &__action {
    grid-column: 2;
    grid-row: 2;
  }
  &--compact &__guidance {
    grid-column: 1;
    grid-row: 2;
    align-self: center;
  }
  &__method-select :deep(> .border-between-vertical) {
    border-color: var(--sd-modern-border) !important;
    border-radius: 10px !important;
  }
  &__method-select :deep(.row-hover) {
    padding: 10px 12px !important;
    color: inherit;
    background: transparent !important;
  }
  &__method-select :deep(.flex-grow-1 > b) {
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
  }
  &__method-select :deep(.small) {
    font-size: 11px;
    line-height: 17px;
  }
  &__method-limits {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin-block: 4px;
    color: var(--sd-modern-muted);
  }
  &__method-limits:empty {
    display: none;
  }
  &__method-limits :deep(.v-chip) {
    height: auto;
    margin: 0 !important;
    padding: 0;
    color: inherit;
    font-size: 11px;
    line-height: 17px;
  }
  &__method-services {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-block-start: 6px;
  }
  &__method-services > div {
    flex-grow: 0 !important;
  }
  &__input {
    margin: 0;
  }
  &__input :deep(.v-field__input),
  &__box-input :deep(.v-field__input) {
    font-family: inherit;
    font-size: 13px;
    font-weight: 400;
  }
  &__input :deep(.v-label),
  &__box-input :deep(.v-label) {
    font-family: inherit;
    font-size: 12px;
  }
  &__input :deep(.v-messages) {
    font-size: 11px;
    line-height: 17px;
  }
  &__warning {
    margin-block-end: 8px;
    padding: 10px 12px;
    color: rgb(var(--v-theme-on-surface));
    background: var(--sd-modern-inset);
    font-size: 11px;
    line-height: 17px;
  }
  &__warning :deep(.v-chip) {
    background: transparent !important;
    color: inherit !important;
  }
  &__warning :deep(.v-chip__underlay) {
    display: none;
  }
  &__action {
    grid-column: 1;
    grid-row: 2;
    justify-self: end;
    margin: 0;
  }
  // Vuetify's disabled flat overlay otherwise darkens the quiet neutral surface.
  &__action.v-btn--disabled :deep(.v-btn__overlay) {
    opacity: 0;
  }
  &__unavailable {
    grid-column: 1 / -1;
    grid-row: 1;
    margin: 0;
    padding: 12px;
    font-size: 12px;
    line-height: 18px;
  }
  @media (max-width: 700px) {
    &.sd-modern-widget {
      padding: 17px 13px;
    }
    &__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    &__package-picker {
      grid-column: 1 / -1;
    }
    &__weight-field {
      grid-column: 1;
      grid-row: 3;
    }
    &__width-field {
      grid-column: 2;
      grid-row: 3;
    }
    &__length-field {
      grid-column: 1;
      grid-row: 4;
    }
    &__height-field {
      grid-column: 2;
      grid-row: 4;
    }
    &__weight-help {
      grid-column: 1 / -1;
      grid-row: 5;
    }
    &__warnings {
      grid-row: 6;
    }
    &__preview,
    &__box-empty {
      grid-column: 1 / -1;
      grid-row: 7;
      justify-self: center;
    }
    &__input :deep(.v-field__input),
    &__box-input :deep(.v-field__input) {
      font-size: 16px;
    }
    &__stage {
      margin-inline-start: 0;
    }
    &--compact &__body {
      grid-template-columns: minmax(0, 1fr);
    }
    &--compact &__guidance {
      grid-column: 1;
      grid-row: 2;
    }
    &--compact &__action {
      grid-column: 1;
      grid-row: 3;
      width: 100%;
    }
    &__compact-method :deep(.v-field__input) {
      font-size: 16px;
      min-height: 44px;
    }
  }
}
.b-order-preparation-modern--merchant {
  container-type: inline-size;

  .b-order-preparation-modern__subtitle {
    margin-block-end: 14px;
  }

  .b-order-preparation-modern__grid {
    grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);
    align-items: stretch;
    gap: 24px;
    padding-block: 18px;
    border-block: 1px solid var(--sd-modern-border);
  }

  .b-order-preparation-modern__method {
    grid-area: auto;
    min-width: 0;
  }

  .b-order-preparation-modern__section-title {
    margin: 0;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
  }

  .b-order-preparation-modern__method > .b-order-preparation-modern__section-title {
    margin-block-end: 12px;
  }

  .b-order-preparation-modern__print-label {
    margin-block-start: 4px;
  }

  .b-order-preparation-modern__carrier {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
  }

  .b-order-preparation-modern__carrier-icon {
    background: var(--sd-modern-inset);
  }

  .b-order-preparation-modern__carrier-icon img {
    object-fit: contain;
  }

  .b-order-preparation-modern__carrier-name {
    flex: 1 1 100px;
    min-width: 0;
    overflow-wrap: anywhere;

    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
    }
  }

  .b-order-preparation-modern__change {
    max-width: 100%;
    text-transform: none;

    :deep(.v-btn__content) {
      white-space: normal;
      text-align: start;
    }
  }

  .b-order-preparation-modern__carrier-limits {
    margin-block: 14px 10px;
    font-size: 12px;

    h4 {
      margin: 0 0 3px;
      font-size: inherit;
      font-weight: 500;
    }

    dl,
    dd {
      margin: 0;
    }

    dl > div {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      padding-block: 5px;
      border-block-end: 1px solid var(--sd-modern-border);
    }

    dt {
      color: var(--sd-modern-muted);
    }

    small {
      margin-inline-start: 4px;
      font-size: 11px;
      white-space: nowrap;
    }

    dd {
      text-align: end;
      overflow-wrap: anywhere;
      font-variant-numeric: tabular-nums;
    }
  }

  .b-order-preparation-modern__method-services:empty {
    display: none;
  }

  .b-order-preparation-modern__method > .b-order-preparation-modern__warning {
    margin-block: 12px 0;
  }

  .b-order-preparation-modern__package {
    --preparation-field-label-inset: 18px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) clamp(64px, 17cqi, 104px);
    align-content: start;
    gap: 12px;
    min-width: 0;
    padding-inline-start: 24px;
    border-inline-start: 1px solid var(--sd-modern-border);
  }

  .b-order-preparation-modern__package > .b-order-preparation-modern__section-title,
  .b-order-preparation-modern__package-picker,
  .b-order-preparation-modern__weight-help,
  .b-order-preparation-modern__warnings {
    grid-column: 1 / -1;
    grid-row: auto;
  }

  .b-order-preparation-modern__box-input {
    max-width: none;
  }

  .b-order-preparation-modern__input,
  .b-order-preparation-modern__box-input {
    --sd-modern-field-height: 56px;

    :deep(.v-field--variant-underlined) {
      --v-field-padding-top: 24px;
      --v-field-padding-bottom: 6px;
      --v-input-padding-top: 0px;
    }

    :deep(.v-field--variant-underlined .v-field__input),
    :deep(.v-field--variant-underlined .v-field__append-inner) {
      padding-block: var(--v-field-padding-top) var(--v-field-padding-bottom);
    }

    :deep(.v-field--variant-underlined .v-field-label--floating) {
      inset-block-start: var(--preparation-field-label-inset);
    }
  }

  .b-order-preparation-modern__input {
    --preparation-input-size: 14px;

    :deep(.v-field__input),
    :deep(.v-text-field__suffix) {
      font-size: var(--preparation-input-size);
      line-height: 24px;
    }
  }

  .b-order-preparation-modern__weight-field :deep(.v-field__append-inner > .v-chip) {
    display: none;
  }

  @media (max-width: 680px), (pointer: coarse) {
    .b-order-preparation-modern__input {
      --preparation-input-size: 16px;
    }
  }

  .b-order-preparation-modern__weight-field { grid-area: 3 / 1; }
  .b-order-preparation-modern__width-field { grid-area: 3 / 2; }
  .b-order-preparation-modern__length-field { grid-area: 4 / 1; }
  .b-order-preparation-modern__height-field { grid-area: 4 / 2; }

  .b-order-preparation-modern__weight-help {
    grid-row: 5;
    margin: 0;
  }

  .b-order-preparation-modern__warnings {
    grid-row: 6;
  }

  .b-order-preparation-modern__preview {
    grid-area: 3 / 3 / 5;
    justify-self: stretch;
    // Center on the visible label-to-underline span of both field rows.
    margin-block-start: var(--preparation-field-label-inset);
  }

  @container (max-width: 610px) {
    .b-order-preparation-modern__grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
    }

    .b-order-preparation-modern__package {
      padding: 16px 0 0;
      border-inline-start: 0;
      border-block-start: 1px solid var(--sd-modern-border);
    }
  }

  @container (max-width: 340px) {
    .b-order-preparation-modern__action {
      width: 100%;
    }
  }

  @container (max-width: 270px) {
    .b-order-preparation-modern__package {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .b-order-preparation-modern__preview {
      grid-area: 7 / 1 / 8 / -1;
      justify-self: start;
      width: 80px;
      margin-block-start: 0;
    }
  }
}

.b-order-preparation-modern--merchant,
.b-order-preparation-modern--vendor {
  .b-order-preparation-modern__preview {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
    aspect-ratio: 1;
    border-radius: 12px;
    background: var(--sd-modern-inset);

    :deep(canvas) {
      display: block;
      width: 100%;
      height: auto;
    }
  }

  .b-order-preparation-modern__preview-outline {
    :deep(svg) {
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      transform: translateY(-5%) scale(1.16);
    }

    :deep(polygon) {
      fill: none;
      stroke: var(--sd-modern-muted);
      stroke-dasharray: 4 3;
      vector-effect: non-scaling-stroke;
    }

    :deep(svg g) {
      display: none;
    }
  }
}

.b-order-preparation-modern--vendor {
  .b-order-preparation-modern__vendor-heading-icon { margin-inline-end: 10px; color: var(--sd-modern-muted); }
  .b-order-preparation-modern__vendor-toggle { display: inline-flex; align-items: center; gap: 7px; min-height: 32px; padding: 4px 0; color: var(--sd-modern-muted); font: inherit; font-size: 12px; line-height: 20px; text-align: start; }
  .b-order-preparation-modern__vendor-toggle:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 4px; border-radius: 4px; }
  .b-order-preparation-modern__vendor-note { grid-column: 1 / -1; grid-row: 1; margin: 0; }
  .b-order-preparation-modern__summary { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); grid-column: 1 / -1; grid-row: 1; gap: 14px 20px; margin: 0; padding-block-start: 14px; border-block-start: 1px solid var(--sd-modern-border); }
  .b-order-preparation-modern__summary > div { min-width: 0; }
  .b-order-preparation-modern__summary dt { color: var(--sd-modern-muted); font-size: 11px; font-weight: 500; line-height: 16px; letter-spacing: .04em; text-transform: uppercase; }
  .b-order-preparation-modern__summary dd { display: flex; align-items: center; gap: 6px; margin: 4px 0 0; font-size: 14px; font-weight: 500; line-height: 21px; overflow-wrap: anywhere; }
  .b-order-preparation-modern__summary dd img { flex: none; object-fit: contain; }
  // Marketplaces that keep shipping methods to themselves leave the vendor with the package group only.
  .b-order-preparation-modern__grid:not(:has(> .b-order-preparation-modern__method)) { grid-template-columns: minmax(0, 1fr); }
  .b-order-preparation-modern__grid:not(:has(> .b-order-preparation-modern__method)) .b-order-preparation-modern__package { padding-inline-start: 0; border-inline-start: 0; }
  .b-order-preparation-modern__warning { font-size: 13px; line-height: 21px; }
  @media (max-width: 700px) {
    &.sd-modern-widget { padding: 18px 16px; }
  }
  @media (max-width: 600px) {
    .b-order-preparation-modern__header { flex-wrap: wrap; }
    .b-order-preparation-modern__header :deep(> div:first-child) { flex-wrap: wrap; gap: 8px; width: 100%; min-width: 0; }
    .b-order-preparation-modern__vendor-toggle { flex: 1 0 100%; width: 100%; justify-content: flex-start; white-space: normal; }
    .b-order-preparation-modern__summary { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (pointer: coarse) {
    .b-order-preparation-modern__vendor-toggle { min-height: 44px; }
  }
}
</style>
