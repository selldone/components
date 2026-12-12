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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div
    class="b-transportation-service-orders s-table-loading text-start"
    :class="{
      'b-transportation-service-orders--modern': modern,
      'b-transportation-service-orders--service': modern && service,
    }"
    :aria-busy="busy_fetch || busy_info_order"
  >
    <u-loading-progress v-if="busy_info_order && !busy_fetch" />
    <!-- ━━━━━━━━━━━━━━━━━━━━ Shipping method › Shipments (modern, not scoped to one service or courier) ━━━━━━━━━━━━━━━━━━━━ -->
    <template v-if="shipmentsLayout">
      <div
        v-if="!canReadOrders"
        class="sd-modern-notice b-shipments__notice"
        role="status"
      >
        <v-icon aria-hidden="true">lock_outline</v-icon>
        <span class="sd-modern-notice__content">{{
          $t("transportation_orders.access_required")
        }}</span>
      </div>
      <template v-else>
        <!-- Status summary: each count is also the status filter. -->
        <div
          v-if="statusSegments"
          class="b-shipments__strip"
          role="group"
          :aria-label="$t('transportation_orders.status_summary')"
        >
          <button
            v-for="segment in statusSegments"
            :key="segment.key"
            type="button"
            class="b-shipments__segment"
            :class="{ 'b-shipments__segment--active': statusFilter === segment.key }"
            :aria-pressed="statusFilter === segment.key"
            @click="setStatusFilter(segment.key)"
          >
            <span class="b-shipments__segment-label">
              <span class="sd-modern-status__dot" :class="segment.dot" aria-hidden="true"></span>
              {{ segment.title }}
            </span>
            <span class="b-shipments__segment-count">{{ $n(segment.count) }}</span>
            <span class="b-shipments__segment-note">{{ segment.note }}</span>
          </button>
        </div>

        <section
          class="sd-modern-widget b-shipments__widget"
          :aria-label="$t('transportation_orders.shipments_title')"
        >
          <div class="b-shipments__toolbar">
            <label class="b-shipments__select">
              <span class="b-shipments__caption">{{ $t("global.commons.status") }}</span>
              <select :value="statusFilter" @change="setStatusFilter($event.target.value)">
                <option value="all">{{ $t("transportation_orders.filters.all") }}</option>
                <option v-for="code in SHIPMENT_STATUSES" :key="code" :value="code">
                  {{ $t(`global.commons.${code.toLowerCase()}`) }}
                </option>
              </select>
            </label>
            <v-menu v-model="handoffMenu" location="bottom start">
              <template #activator="{ props }">
                <button
                  v-bind="props"
                  type="button"
                  class="b-shipments__select b-shipments__menu-button"
                >
                  <span class="b-shipments__caption">{{ $t("transportation_orders.handoff") }}</span>
                  <span class="b-shipments__menu-value">{{ handoffLabel }}</span>
                  <v-icon size="16" aria-hidden="true">expand_more</v-icon>
                </button>
              </template>
              <v-list class="sd-modern-menu b-shipments__handoff-menu text-start" density="compact">
                <template v-for="choice in handoffChoices" :key="choice.key">
                  <v-list-subheader v-if="choice.header">{{ choice.title }}</v-list-subheader>
                  <v-list-item
                    v-else
                    :active="handoffFilter === choice.key"
                    @click="setHandoffFilter(choice.key)"
                  >
                    <template #prepend>
                      <v-avatar v-if="choice.image" size="24" :rounded="choice.rounded" class="me-3">
                        <v-img :src="choice.image" />
                      </v-avatar>
                      <span v-else class="b-shipments__option-icon me-3" aria-hidden="true">
                        <v-icon size="16">{{ choice.icon }}</v-icon>
                      </span>
                    </template>
                    <v-list-item-title>{{ choice.title }}</v-list-item-title>
                    <template v-if="choice.mode" #append>
                      <span class="sd-modern-status sd-modern-status--plain b-shipments__muted">
                        <span class="sd-modern-status__dot" :class="choice.mode.dot" aria-hidden="true"></span>
                        {{ choice.mode.title }}
                      </span>
                    </template>
                  </v-list-item>
                </template>
              </v-list>
            </v-menu>
            <span class="b-shipments__grow"></span>
            <label class="b-shipments__search">
              <v-icon size="18" aria-hidden="true">search</v-icon>
              <input
                v-model="searchInput"
                type="search"
                maxlength="64"
                :placeholder="$t('transportation_orders.search')"
                :aria-label="$t('transportation_orders.search_label')"
              />
            </label>
            <label class="b-shipments__select">
              <span class="b-shipments__caption">{{ $t("transportation_orders.sort") }}</span>
              <select
                :id="sortControlId"
                :value="selectedSort"
                :disabled="busy_fetch"
                @change="setSort($event.target.value)"
              >
                <option v-for="choice in sortChoices" :key="choice.key" :value="choice.key">
                  {{ choice.title }}
                </option>
              </select>
            </label>
            <v-tooltip location="top" content-class="sd-modern-tooltip" open-on-focus>
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  icon
                  variant="text"
                  class="sd-modern-icon-button"
                  :disabled="busy_fetch"
                  :aria-label="reverseSortLabel"
                  @click="reverseSort()"
                >
                  <v-icon aria-hidden="true">swap_vert</v-icon>
                </v-btn>
              </template>
              {{ reverseSortLabel }}
            </v-tooltip>
          </div>

          <div v-if="activeFilters.length" class="b-shipments__chips">
            <span class="b-shipments__muted">{{ $t("transportation_orders.filters.filtered_by") }}</span>
            <span v-for="chip in activeFilters" :key="chip.key" class="b-shipments__chip">
              <bdi>{{ chip.title }}</bdi>
              <button
                type="button"
                :aria-label="$t('transportation_orders.filters.remove', { filter: chip.title })"
                @click="chip.clear()"
              >
                <v-icon size="14" aria-hidden="true">close</v-icon>
              </button>
            </span>
            <v-btn variant="text" class="sd-modern-button sd-modern-button--inline" @click="clearFilters()">
              {{ $t("transportation_orders.filters.clear_all") }}
            </v-btn>
          </div>

          <div v-if="fetch_error" class="sd-modern-notice b-shipments__notice" role="alert">
            <v-icon aria-hidden="true">error_outline</v-icon>
            <span class="sd-modern-notice__content">{{ $t("transportation_orders.load_error") }}</span>
            <v-btn class="sd-modern-button" variant="outlined" @click="fetchOrders()">
              {{ $t("transportation_orders.retry") }}
            </v-btn>
          </div>
          <b-list-loading-state v-else-if="busy_fetch && !transportation_orders.length" kind="shipping" />
          <div
            v-else-if="transportation_orders.length > 0"
            class="b-shipments__table"
            role="table"
            :aria-label="$t('transportation_orders.shipments_title')"
            :aria-busy="busy_fetch"
          >
            <b-list-loading-state v-if="busy_fetch" kind="shipping" compact class="sd-modern-list-refresh" />
            <div class="b-shipments__row b-shipments__row--head" role="row">
              <span role="columnheader">{{ $t("global.commons.order") }}</span>
              <span role="columnheader">{{ $t("transportation_orders.recipient") }}</span>
              <span role="columnheader">{{ $t("transportation_orders.handoff") }}</span>
              <span role="columnheader">{{ $t("transportation_orders.tracking") }}</span>
              <span role="columnheader">{{ $t("transportation_orders.charge") }}</span>
              <span role="columnheader">{{ $t("transportation_orders.shipped") }}</span>
              <span role="columnheader">{{ $t("global.commons.status") }}</span>
              <span role="columnheader" class="d-sr-only">{{ $t("transportation_orders.actions") }}</span>
            </div>
            <div
              v-for="item in transportation_orders"
              :key="item.id"
              class="b-shipments__row"
              :class="{ 'b-shipments__row--open': openShipmentId === item.id }"
              role="row"
              :data-shipment="item.id"
            >
              <div class="b-shipments__cell b-shipments__order" role="cell">
                <products-dense-images-circles
                  v-if="getOrder(item).items?.length"
                  :ids="getProductsIDs(getOrder(item))"
                  :max-count="3"
                  :size="28"
                  border
                  class="b-shipments__thumbs"
                ></products-dense-images-circles>
                <span class="b-shipments__stack">
                  <button
                    type="button"
                    class="b-shipments__order-code"
                    aria-haspopup="dialog"
                    :aria-label="$t('transportation_orders.open_details', { order: orderCode(item) })"
                    @click="openDetails(item)"
                  >
                    {{ orderCode(item) }}
                  </button>
                  <span v-if="getOrder(item).items?.length" class="b-shipments__muted">{{
                    $t("transportation_orders.items_count", { count: $n(getOrder(item).items.length) }, getOrder(item).items.length)
                  }}</span>
                </span>
              </div>

              <div class="b-shipments__cell b-shipments__recipient" role="cell">
                <span
                  class="b-shipments__line b-shipments__cut"
                  :data-clip="item.id + '-name'"
                  :tabindex="clipped[item.id + '-name'] ? 0 : undefined"
                >
                  {{ recipientName(item) || "—" }}
                  <v-tooltip
                    v-if="clipped[item.id + '-name']"
                    activator="parent"
                    location="top"
                    content-class="sd-modern-tooltip"
                    open-on-focus
                  >
                    {{ recipientName(item) }}
                  </v-tooltip>
                </span>
                <span
                  v-if="destination(item).place || destination(item).country"
                  class="b-shipments__place b-shipments__muted"
                  :tabindex="destination(item).rows.length ? 0 : undefined"
                >
                  <!-- flag-icons directly: the vendor <flag> always adds a native title over the tooltip. -->
                  <span
                    v-if="destination(item).country"
                    :class="flagClass(destination(item).country)"
                    role="img"
                    :aria-label="countryName($i18n.locale, destination(item).country)"
                  ></span>
                  <span class="b-shipments__cut">{{ destination(item).place }}</span>
                  <v-tooltip
                    v-if="destination(item).rows.length"
                    activator="parent"
                    location="top"
                    content-class="sd-modern-tooltip"
                    open-on-click
                    open-on-focus
                  >
                    <strong class="sd-modern-tooltip__title">{{ $t("transportation_orders.address.title") }}</strong>
                    <dl class="sd-modern-tooltip__details b-shipments__address">
                      <div v-for="row in destination(item).rows" :key="row.key">
                        <dt>{{ $t(`transportation_orders.address.${row.key}`) }}</dt>
                        <dd><bdi>{{ row.value }}</bdi></dd>
                      </div>
                    </dl>
                  </v-tooltip>
                </span>
              </div>

              <div class="b-shipments__cell b-shipments__handoff" role="cell">
                <span class="b-shipments__cell-label">{{ $t("transportation_orders.handoff") }}</span>
                <span class="b-shipments__identity">
                  <v-avatar v-if="item.service" size="28" rounded="lg" class="b-shipments__logo">
                    <v-img :src="DeliveryServiceHelper.GetDeliveryServiceIconById(item.service.service_id)" />
                  </v-avatar>
                  <v-avatar v-else-if="item.person" size="28" class="avatar-gradient -thin -role">
                    <v-img :src="getUserAvatar(item.person.user_id)" />
                  </v-avatar>
                  <span v-else class="b-shipments__placeholder" aria-hidden="true">
                    <v-icon size="16">back_hand</v-icon>
                  </span>
                  <span class="b-shipments__stack">
                    <span
                      class="b-shipments__line b-shipments__cut"
                      :data-clip="item.id + '-handoff'"
                      :tabindex="clipped[item.id + '-handoff'] ? 0 : undefined"
                    >
                      {{ handoffName(item) }}
                      <v-tooltip
                        v-if="clipped[item.id + '-handoff']"
                        activator="parent"
                        location="top"
                        content-class="sd-modern-tooltip"
                        open-on-focus
                      >
                        {{ handoffName(item) }}
                      </v-tooltip>
                    </span>
                    <span v-if="item.service" class="sd-modern-status sd-modern-status--plain b-shipments__muted">
                      <span
                        class="sd-modern-status__dot"
                        :class="item.service.livemode ? 'sd-modern-status__dot--success' : 'sd-modern-status__dot--warning'"
                        aria-hidden="true"
                      ></span>
                      {{ $t(item.service.livemode ? "global.commons.live" : "global.commons.debug") }}
                    </span>
                    <span v-else-if="item.person" class="b-shipments__muted">{{ $t("transportation_orders.courier") }}</span>
                    <span v-else class="b-shipments__muted b-shipments__cut">{{ $t("transportation_orders.unassigned_note") }}</span>
                  </span>
                </span>
              </div>

              <div class="b-shipments__cell b-shipments__tracking" role="cell">
                <span class="b-shipments__cell-label">{{ $t("transportation_orders.tracking") }}</span>
                <template v-if="shipmentReference(item)">
                  <button
                    :key="shipmentReference(item).value"
                    v-copy="shipmentReference(item).value"
                    type="button"
                    class="b-shipments__reference b-shipments__cut"
                    :data-clip="item.id + '-ref'"
                    :aria-label="$t('global.actions.copy') + ' · ' + shipmentReference(item).value"
                  >
                    <bdi>{{ shipmentReference(item).value }}</bdi>
                    <v-tooltip
                      v-if="clipped[item.id + '-ref']"
                      activator="parent"
                      location="top"
                      content-class="sd-modern-tooltip"
                      open-on-focus
                    >
                      <bdi>{{ shipmentReference(item).value }}</bdi>
                    </v-tooltip>
                  </button>
                  <span class="b-shipments__muted">{{ $t("transportation_orders." + shipmentReference(item).kind) }}</span>
                </template>
                <span v-else class="b-shipments__muted">{{ $t("transportation_orders.no_tracking") }}</span>
              </div>

              <div class="b-shipments__cell b-shipments__charge" role="cell">
                <span class="b-shipments__cell-label">{{ $t("transportation_orders.charge") }}</span>
                <span class="b-shipments__line b-shipments__num">
                  <u-price
                    v-if="getOrder(item).delivery_price > 0"
                    :amount="getOrder(item).delivery_price"
                    :currency="getOrder(item).currency"
                  ></u-price>
                  <template v-else-if="getOrder(item).delivery_price === 0">{{ $t("global.commons.free") }}</template>
                  <template v-else-if="getOrder(item).delivery_price === -1">{{
                    $t("transportation_orders.charge_on_delivery")
                  }}</template>
                  <template v-else>—</template>
                </span>
                <span v-if="chargeNote(item)" class="b-shipments__muted b-shipments__cut">{{ chargeNote(item) }}</span>
              </div>

              <div class="b-shipments__cell b-shipments__shipped" role="cell">
                <span class="b-shipments__cell-label">{{ $t("transportation_orders.shipped") }}</span>
                <template v-if="item.send_at">
                  <!-- The row reads "3 days ago"; the exact time is one hover, focus or tap away. -->
                  <time :datetime="item.send_at" tabindex="0" class="b-shipments__line b-shipments__cut">
                    {{ getFromNowString(item.send_at) }}
                    <v-tooltip
                      activator="parent"
                      location="top"
                      content-class="sd-modern-tooltip"
                      open-on-click
                      open-on-focus
                    >
                      {{ getLocalTimeString(item.send_at) }}
                    </v-tooltip>
                  </time>
                  <span class="b-shipments__muted">{{ shortShippingDate(item.send_at) }}</span>
                </template>
                <span v-else class="b-shipments__muted">—</span>
              </div>

              <div class="b-shipments__cell b-shipments__status" role="cell">
                <v-menu v-if="item.status === 'PENDING' && canChangeStatus" location="bottom start">
                  <template #activator="{ props }">
                    <button
                      v-bind="props"
                      type="button"
                      class="b-shipments__status-button"
                      :disabled="!!busy_transportation"
                      :aria-busy="busy_transportation === item"
                      :aria-label="$t('global.actions.change_state') + ' · ' + $t('global.commons.pending')"
                    >
                      <span class="sd-modern-status__dot sd-modern-status__dot--warning" aria-hidden="true"></span>
                      {{ $t("global.commons.pending") }}
                      <v-icon size="14" aria-hidden="true">expand_more</v-icon>
                    </button>
                  </template>
                  <v-list class="sd-modern-menu text-start" density="compact">
                    <v-list-item
                      v-for="target in statusTargets"
                      :key="target.code"
                      @click="updateTransportationOrderStatus(item, target.code)"
                    >
                      <template #prepend>
                        <span class="sd-modern-status__dot me-3" :class="target.dot" aria-hidden="true"></span>
                      </template>
                      <v-list-item-title>{{ target.title }}</v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>
                <span v-else class="sd-modern-status sd-modern-status--plain b-shipments__line">
                  <span class="sd-modern-status__dot" :class="STATUS_DOT[item.status]" aria-hidden="true"></span>
                  {{ statusTitle(item.status) }}
                </span>
                <span class="b-shipments__muted b-shipments__cut">{{ statusNote(item) }}</span>
              </div>

              <div class="b-shipments__cell b-shipments__actions" role="cell">
                <v-tooltip v-if="item.label" location="top" content-class="sd-modern-tooltip" open-on-focus>
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      :href="item.label"
                      target="_blank"
                      rel="noopener noreferrer"
                      icon
                      variant="text"
                      class="sd-modern-icon-button"
                      :aria-label="$t('transportation_orders.download_label')"
                    >
                      <v-icon aria-hidden="true">download</v-icon>
                    </v-btn>
                  </template>
                  {{ $t("transportation_orders.download_label") }}
                </v-tooltip>
                <span v-else class="b-shipments__action-slot" aria-hidden="true"></span>
                <v-tooltip v-if="trackingLink(item)" location="top" content-class="sd-modern-tooltip" open-on-focus>
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      :href="trackingLink(item)"
                      target="_blank"
                      rel="noopener noreferrer"
                      icon
                      variant="text"
                      class="sd-modern-icon-button"
                      :aria-label="$t('transportation_orders.open_tracking')"
                    >
                      <v-icon aria-hidden="true">north_east</v-icon>
                    </v-btn>
                  </template>
                  {{ $t("transportation_orders.open_tracking") }}
                </v-tooltip>
                <span v-else class="b-shipments__action-slot" aria-hidden="true"></span>
                <v-tooltip location="top" content-class="sd-modern-tooltip" open-on-focus>
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      icon
                      variant="text"
                      class="sd-modern-icon-button"
                      aria-haspopup="dialog"
                      :aria-label="$t('transportation_orders.open_details', { order: orderCode(item) })"
                      @click="openDetails(item)"
                    >
                      <v-icon aria-hidden="true">view_sidebar</v-icon>
                    </v-btn>
                  </template>
                  {{ $t("transportation_orders.details") }}
                </v-tooltip>
              </div>
            </div>
          </div>
          <b-list-empty-state
            v-else-if="emptyStateLoaded"
            role="status"
            kind="shipping"
            class="b-shipments__empty"
            :title="$t(hasFilters ? 'transportation_orders.no_results_title' : 'transportation_orders.method_empty_title')"
            :description="$t(hasFilters ? 'transportation_orders.no_results' : 'transportation_orders.method_empty')"
          >
            <v-btn
              v-if="hasFilters"
              variant="outlined"
              class="sd-modern-button"
              prepend-icon="filter_alt_off"
              @click="clearFilters()"
            >
              {{ $t("transportation_orders.filters.clear") }}
            </v-btn>
          </b-list-empty-state>

          <div
            v-if="transportation_orders.length && !fetch_error"
            class="sd-modern-table-footer b-shipments__footer"
          >
            <span class="sd-modern-page-summary">
              {{
                busy_fetch
                  ? "—"
                  : $t("transportation_orders.showing", {
                      start: $n(totalItems ? (page - 1) * itemsPerPage + 1 : 0),
                      end: $n(Math.min(page * itemsPerPage, totalItems)),
                      total: $n(totalItems),
                    })
              }}
            </span>
            <v-pagination
              v-model="page"
              :length="pageCount"
              :total-visible="5"
              :disabled="busy_fetch"
              class="sd-modern-pagination"
            />
          </div>
        </section>

        <b-transportation-shipment-details
          :shipment="detailsShipment"
          :order="detailsShipment ? getOrder(detailsShipment) : {}"
          :shop="shop"
          :transportation="transportation"
          :method-name="shippingMethod || ''"
          :service-name="detailsShipment ? serviceName(detailsShipment) : ''"
          :service-level="detailsShipment ? bookedServiceLabel(detailsShipment.rate) : ''"
          :person-name="detailsShipment ? personName(detailsShipment) : ''"
          :info="detailsInfo"
          :info-busy="detailsInfoBusy"
          :can-change-status="canChangeStatus"
          :can-refresh="canReadOrders && !!detailsShipment?.uid && !!detailsShipment?.service?.id"
          :busy-status="!!detailsShipment && busy_transportation === detailsShipment"
          :has-siblings="transportation_orders.length > 1"
          @close="closeDetails()"
          @step="stepDetails"
          @status="(status) => updateTransportationOrderStatus(detailsShipment, status)"
          @refresh="getOrderInfo(detailsShipment)"
        />
      </template>
    </template>

    <template v-else>
    <b-list-loading-state v-if="busy_fetch && transportation_orders?.length" kind="shipping" compact class="sd-modern-list-refresh" />
    <div
      v-if="modern"
      class="sd-modern-list-toolbar b-transportation-service-orders__toolbar"
    >
      <span class="b-transportation-service-orders__secondary" role="status">
        <span v-if="service" class="me-3">{{
          $t("transportation_orders.service_records")
        }}</span>
        {{
          busy_fetch || fetch_error
            ? "—"
            : $t("transportation_orders.records", { count: $n(totalItems) })
        }}
      </span>
      <div class="b-transportation-service-orders__sort">
        <label :for="sortControlId">{{
          $t("transportation_orders.sort_by")
        }}</label>
        <select
          :id="sortControlId"
          :value="selectedSort"
          :disabled="busy_fetch"
          @change="setSort($event.target.value)"
        >
          <option
            v-for="choice in sortChoices"
            :key="choice.key"
            :value="choice.key"
          >
            {{ choice.title }}
          </option>
        </select>
        <v-tooltip
          location="top"
          content-class="sd-modern-tooltip text-start"
          :open-on-focus="true"
          :persistent="false"
        >
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              icon
              variant="text"
              class="sd-modern-icon-button"
              :disabled="busy_fetch"
              :aria-label="
                $t(
                  sortBy[0]?.order === 'desc'
                    ? 'transportation_orders.sort_ascending'
                    : 'transportation_orders.sort_descending',
                )
              "
              @click="reverseSort()"
            >
              <v-icon>{{
                sortBy[0]?.order === "desc" ? "arrow_downward" : "arrow_upward"
              }}</v-icon>
            </v-btn>
          </template>
          {{
            $t(
              sortBy[0]?.order === "desc"
                ? "transportation_orders.sort_ascending"
                : "transportation_orders.sort_descending",
            )
          }}
        </v-tooltip>
      </div>
    </div>
    <div
      v-if="modern && !canReadOrders"
      class="sd-modern-notice b-transportation-service-orders__error"
      role="status"
    >
      <v-icon aria-hidden="true">lock_outline</v-icon>
      <span class="sd-modern-notice__content">{{
        $t("transportation_orders.access_required")
      }}</span>
    </div>
    <div
      v-if="modern && fetch_error"
      class="sd-modern-notice b-transportation-service-orders__error"
      role="alert"
    >
      <v-icon aria-hidden="true">error_outline</v-icon>
      <span class="sd-modern-notice__content">{{
        $t("transportation_orders.load_error")
      }}</span>
      <v-btn class="sd-modern-button" variant="outlined" @click="fetchOrders()">
        {{ $t("transportation_orders.retry") }}
      </v-btn>
    </div>

    <v-data-table-server
      :aria-busy="busy_fetch"
      :mobile="modern ? $vuetify.display.width <= 900 : $vuetify.display.xs"
      :page="page"
      v-model:sort-by="sortBy"
      v-model:expanded="expanded"
      :must-sort="modern"
      :hide-default-header="modern && $vuetify.display.width <= 900"
      :header-props="{ sortByText: $t('global.commons.sort_by') }"
      :headers="headers"
      :items="transportation_orders"
      :items-length="totalItems"
      :items-per-page="itemsPerPage"
      :loading="busy_fetch"
      class="bg-transparent s-order-list-table"
      density="compact"
      hide-default-footer
      item-key="id"
      item-value="id"
      :class="{
        disabled: busy_fetch,
        'min-height-60vh': !modern,
        'sd-modern-data-table sd-modern-data-table--compact': modern,
      }"
    >
      <template v-if="!transportation_orders?.length" #loading>
        <b-list-loading-state kind="shipping" />
      </template>

      <template v-slot:item.address="{ item }">
        <div
          class="b-transportation-service-orders__receiver text-start py-1"
          :class="{ 'min-width-200': !modern }"
        >
          <div
            v-if="
              getOrder(item).customer ||
              (modern && getOrder(item).receiver_info?.name)
            "
          >
            <v-tooltip
              v-if="modern && !getOrder(item).customer?.user_id"
              location="top"
              content-class="sd-modern-tooltip text-start"
              open-on-focus
              open-on-click
            >
              <template #activator="{ props }">
                <button
                  v-bind="props"
                  type="button"
                  class="b-transportation-service-orders__recipient-help me-2"
                  :aria-label="$t('global.commons.receiver')"
                >
                  <span class="b-transportation-service-orders__recipient-icon no-inv">
                    <v-icon size="16" aria-hidden="true">face</v-icon>
                  </span>
                </button>
              </template>
              {{ $t("transportation_orders.receiver_without_account") }}
            </v-tooltip>
            <v-avatar v-else :size="24" class="avatar-gradient -thin me-2">
              <v-img
                v-if="getOrder(item).customer?.user_id"
                :src="getUserAvatar(getOrder(item).customer.user_id)"
              />
              <v-icon v-else>face</v-icon>
            </v-avatar>
            <b class="me-2">{{
              getOrder(item).customer?.name ||
              getOrder(item).receiver_info?.name
            }}</b>
          </div>

          <div class="mt-1" :class="{ 'single-line max-w-200': !modern }">
            <flag
              :iso="getOrder(item).receiver_info?.country"
              :squared="false"
              class="me-1"
            />
            <span
              :class="
                modern
                  ? 'b-transportation-service-orders__secondary'
                  : 'text-subtitle-2'
              "
              :title="
                MapHelper.GenerateFullAddressFromMapInfo(
                  getOrder(item).receiver_info,
                )
              "
              >{{
                modern
                  ? [
                      getOrder(item).receiver_info?.city,
                      getOrder(item).receiver_info?.state,
                    ]
                      .filter(Boolean)
                      .join(", ") ||
                    MapHelper.GenerateFullAddressFromMapInfo(
                      getOrder(item).receiver_info,
                    )
                  : MapHelper.GenerateFullAddressFromMapInfo(
                      getOrder(item).receiver_info,
                    )
              }}</span
            >
          </div>

          <div v-if="!modern && getOrder(item).receiver_info?.phone">
            <i class="fas fa-phone me-1"></i>
            <span class="text-subtitle-2" v-copy>{{
              getOrder(item).receiver_info.phone
            }}</span>

            <u-button-whatsapp
              class="ms-2"
              :shop="shop"
              :user="{
                phone: getOrder(item).receiver_info.phone,
                name: getOrder(item).customer?.name,
              }"
            ></u-button-whatsapp>
          </div>
          <div
            v-if="modern"
            class="b-transportation-service-orders__destination-actions"
          >
            <u-map-geo-button
              v-if="getOrder(item)?.receiver_info?.location"
              :location="getOrder(item).receiver_info.location"
              small
              text
              append-icon="north_east"
              rel="noopener noreferrer"
              class="sd-modern-button"
              :class="service ? 'sd-modern-button--compact' : 'sd-modern-button--inline'"
            />
            <span
              v-if="item.distance"
              class="b-transportation-service-orders__secondary"
              ><bdi>{{ item.distance }} Km</bdi></span
            >
          </div>
        </div>
      </template>

      <template v-slot:item.receiver_info="{ item }">
        <div class="min-width-75">
          <u-map-geo-button
            v-if="getOrder(item)?.receiver_info?.location"
            :location="getOrder(item).receiver_info.location"
            small
            class="my-1"
            :class="{ 'sd-modern-button': modern }"
            :text="modern"
            :block="!modern"
          ></u-map-geo-button>

          <div v-if="item.track">
            <v-btn
              :href="item.track"
              :color="modern ? undefined : 'primary'"
              size="small"
              target="_blank"
              :title="modern ? undefined : 'Tracking page'"
              :variant="modern ? 'outlined' : 'flat'"
              class="my-1"
              :class="{ 'sd-modern-button': modern }"
              prepend-icon="gps_fixed"
              :append-icon="modern ? 'north_east' : undefined"
              :block="!modern"
              rounded="lg"
            >
              {{
                modern
                  ? $t("transportation_orders.tracking_link")
                  : "Tracking Link"
              }}
            </v-btn>
          </div>

          <div v-if="item.distance">
            <v-chip
              size="small"
              class="my-1"
              variant="text"
              prepend-icon="ramp_left"
            >
              {{ item.distance }} Km
            </v-chip>
          </div>
        </div>
      </template>

      <template v-slot:item.basket_id="{ item }">
        <div
          v-if="modern || getOrder(item).items"
          class="d-flex align-center"
          :class="{
            'b-transportation-service-orders__order': modern,
            'b-transportation-service-orders__order--service': modern && service,
          }"
        >
          <div class="b-transportation-service-orders__order-identity">
            <products-dense-images-circles
              v-if="modern ? getOrder(item).items?.length : getOrder(item).items"
              :ids="getProductsIDs(getOrder(item))"
              :max-count="modern ? 3 : 8"
              :size="modern ? 30 : 32"
              :big-scale="modern"
              border
            ></products-dense-images-circles>
            <v-spacer v-if="!modern || !service"></v-spacer>
            <b-order-button-basket
              v-if="!modern || getOrder(item).id"
              :order="getOrder(item)"
              class="mb-1"
              :class="{ 'sd-modern-button': modern }"
              :variant="modern ? 'text' : 'flat'"
              small
            ></b-order-button-basket>
          </div>
          <v-tooltip
            v-if="modern && item.uid"
            location="top"
            content-class="sd-modern-tooltip text-start"
            open-on-focus
          >
            <template #activator="{ props }">
              <button
                v-bind="props"
                :key="item.uid"
                v-copy="item.uid"
                type="button"
                class="b-transportation-service-orders__reference"
                :aria-label="$t('transportation_orders.copy_shipment_reference', { reference: item.uid })"
              >
                <span>{{ $t("transportation_orders.shipment_reference") }}</span>
                <bdi>{{ item.uid }}</bdi>
              </button>
            </template>
            {{ $t("transportation_orders.shipment_reference_help") }}
          </v-tooltip>
          <v-btn
            v-if="modern && !service"
            :id="detailsId(item) + '-button'"
            variant="text"
            class="sd-modern-button sd-modern-button--inline"
            :aria-expanded="expanded.includes(item.id)"
            :aria-controls="
              expanded.includes(item.id) ? detailsId(item) : undefined
            "
            :prepend-icon="
              expanded.includes(item.id) ? 'expand_less' : 'expand_more'
            "
            @click="toggleDetails(item)"
          >
            {{ detailsLabel(item) }}
          </v-btn>
        </div>
      </template>

      <template #item.fulfillment="{ item }">
        <div class="b-transportation-service-orders__stack">
          <div
            v-if="item.person"
            class="b-transportation-service-orders__identity"
          >
            <v-avatar
              size="26"
              class="hover-scale force-top avatar-gradient -thin -role"
            >
              <v-img :src="getUserAvatar(item.person.user_id)" />
            </v-avatar>
            <span>{{ $t("transportation_orders.courier") }}</span>
          </div>
          <span v-else class="b-transportation-service-orders__secondary">{{
            $t("transportation_orders.not_assigned")
          }}</span>
          <div
            v-if="item.service"
            class="b-transportation-service-orders__identity"
          >
            <v-avatar size="26" class="hover-scale force-top" rounded="lg">
              <v-img
                :src="
                  DeliveryServiceHelper.GetDeliveryServiceIconById(
                    item.service.service_id,
                  )
                "
              />
            </v-avatar>
            <div>
              <span>{{
                item.rate?.provider ||
                $t("transportation_orders.delivery_service")
              }}</span>
              <span
                class="b-transportation-service-orders__secondary d-block"
                >{{
                  $t(
                    item.service.livemode
                      ? "global.commons.live"
                      : "global.commons.debug",
                  )
                }}</span
              >
            </div>
          </div>
        </div>
      </template>

      <template v-slot:item.person_id="{ item }">
        <div v-if="item.person" class="min-width-75">
          <v-avatar
            :size="38"
            class="hover-scale force-top avatar-gradient -thin -role"
          >
            <v-img :src="getUserAvatar(item.person.user_id)" />
          </v-avatar>
        </div>
      </template>

      <template v-slot:item.service_id="{ item }">
        <div v-if="item.service" class="d-flex flex-column align-center">
          <v-avatar :size="38" class="hover-scale force-top" tile>
            <v-img
              :src="
                DeliveryServiceHelper.GetDeliveryServiceIconById(
                  item.service.service_id,
                )
              "
            />
          </v-avatar>
          <span
            v-if="modern"
            class="sd-modern-status sd-modern-status--plain mt-1"
          >
            <span
              class="sd-modern-status__dot"
              :class="{ 'bg-success': item.service.livemode }"
            ></span>
            {{
              $t(
                item.service.livemode
                  ? "global.commons.live"
                  : "global.commons.debug",
              )
            }}
          </span>
          <v-chip
            v-else-if="!item.service.livemode"
            class="my-1"
            color="amber"
            size="x-small"
            variant="flat"
          >
            {{ $t("global.commons.debug") }}
          </v-chip>
          <v-chip
            v-else
            class="my-1"
            color="success"
            size="x-small"
            variant="flat"
          >
            {{ $t("global.commons.live") }}
          </v-chip>
        </div>
      </template>

      <template v-slot:item.delivery_price="{ item }">
        <div
          class="b-transportation-service-orders__price py-1 text-start"
          :class="{ 'min-width-200': !modern }"
        >
          <div
            v-if="getOrder(item)?.delivery_price > 0"
            :class="{ 'min-width-100': !modern }"
          >
            <small v-if="!modern"
              >{{ $t("global.commons.shipping_cost") }}:
            </small>
            <u-price
              :amount="getOrder(item).delivery_price"
              :currency="getOrder(item).currency"
            ></u-price>
          </div>
          <div v-else-if="getOrder(item).delivery_price === 0">
            <span
              v-if="modern"
              class="sd-modern-status sd-modern-status--plain"
            >
              {{ $t("global.commons.free") }}
            </span>
            <v-chip v-else size="x-small" color="cyan"
              >{{ $t("global.commons.free") }}
            </v-chip>
          </div>
          <div v-else-if="getOrder(item).delivery_price === -1">
            <span
              v-if="modern"
              class="sd-modern-status sd-modern-status--plain"
            >
              {{ $t("transportation_orders.shipping_paid_destination") }}
            </span>
            <v-chip v-else size="x-small" color="#E91E63"
              >{{ $t("global.commons.sod") }}
            </v-chip>
          </div>

          <div v-if="getOrder(item).tax_shipping">
            <small>{{ $t("global.commons.shipping_tax") }}: </small>
            <u-price
              :amount="getOrder(item).tax_shipping"
              :currency="getOrder(item).currency"
            ></u-price>
          </div>

          <hr v-if="!modern && (item.rate || item.amount)" class="my-1" />
          <b-transportation-service-rate
            v-if="!modern && item.rate"
            :rate="item.rate"
            class="b-transportation-service-orders__rate"
          ></b-transportation-service-rate>

          <u-price
            v-else-if="!modern && item.amount"
            :amount="item.amount"
            :currency="item.currency"
          ></u-price>
        </div>
      </template>

      <template v-slot:item.send_at="{ item }">
        <v-tooltip
          v-if="modern && item.send_at"
          location="top"
          content-class="sd-modern-tooltip text-start"
          :open-on-focus="true"
          :persistent="false"
        >
          <template #activator="{ props }">
            <button
              v-bind="props"
              type="button"
              class="b-transportation-service-orders__date-button"
              :aria-label="
                $t('global.commons.send_date') +
                ' · ' +
                getLocalTimeString(item.send_at)
              "
              @click="toggleDetails(item)"
            >
              <time :datetime="item.send_at">{{
                shortShippingDate(item.send_at)
              }}</time>
              <span
                class="b-transportation-service-orders__secondary"
                :class="{ 'd-block': !service }"
                >{{ shortShippingTime(item.send_at) }}</span
              >
            </button>
          </template>
          {{ getFromNowString(item.send_at) }} ·
          {{ getLocalTimeString(item.send_at) }}
        </v-tooltip>
        <div
          v-else-if="item.send_at"
          class="b-transportation-service-orders__date"
          :class="{ 'min-width-200': !modern }"
        >
          <small>{{ $t("global.commons.send_date") }}:</small>
          {{ getFromNowString(item.send_at) }}<br />
          <small>{{ getLocalTimeString(item.send_at) }}</small>
        </div>
        <div
          v-if="modern && service && (shippingMethod || bookedServiceLabel(item.rate))"
          class="b-transportation-service-orders__shipment-method"
        >
          <div v-if="shippingMethod">
            <span class="d-sr-only">{{ $t("transportation_orders.shipping_method") }} · </span>
            {{ shippingMethod }}
          </div>
          <div v-if="bookedServiceLabel(item.rate)">
            {{ bookedServiceLabel(item.rate) }}
          </div>
        </div>
      </template>

      <template v-slot:item.label="{ item }">
        <v-tooltip
          v-if="modern && item.label"
          location="top"
          content-class="sd-modern-tooltip text-start"
          :open-on-focus="true"
          :persistent="false"
        >
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :href="item.label"
              icon
              target="_blank"
              variant="text"
              class="sd-modern-icon-button"
              :aria-label="$t('transportation_orders.download_label')"
            >
              <v-icon>download</v-icon>
            </v-btn>
          </template>
          {{ $t("transportation_orders.download_label") }}
        </v-tooltip>
        <v-btn
          v-else-if="item.label"
          :href="item.label"
          icon
          target="_blank"
          variant="text"
        >
          <v-icon>download</v-icon>
        </v-btn>
      </template>

      <template v-slot:item.status="{ item }">
        <div
          class="b-transportation-service-orders__status"
          :class="{ 'min-width-200': !modern }"
        >
          <div class="b-transportation-service-orders__status-summary">
            <div
              v-if="item.status === 'PENDING'"
              class="d-flex align-items-center"
            >
              <v-menu v-if="!modern || canChangeStatus">
                <template v-slot:activator="{ props }">
                  <v-btn
                    :loading="busy_transportation === item"
                    class="me-2"
                    :color="modern ? undefined : 'primary'"
                    :variant="modern ? 'text' : undefined"
                    :aria-label="
                      modern
                        ? $t('global.actions.change_state') +
                          ' · ' +
                          $t('global.commons.pending')
                        : undefined
                    "
                    v-bind="props"
                    :class="{
                      'sd-modern-button sd-modern-button--inline': modern,
                      disabled: !canChangeStatus,
                    }"
                  >
                    <template v-if="modern"
                      ><span
                        class="sd-modern-status__dot sd-modern-status__dot--warning"
                      ></span
                      >{{ $t("global.commons.pending") }}</template
                    >
                    <template v-else>{{
                      $t("global.actions.change_state")
                    }}</template>

                    <v-divider v-if="!modern" class="mx-2" vertical></v-divider>
                    <v-icon size="small">expand_more</v-icon>
                  </v-btn>
                </template>
                <v-list
                  class="text-start"
                  :class="{
                    'b-transportation-service-orders__status-menu': modern,
                  }"
                >
                  <v-list-item
                    @click="updateTransportationOrderStatus(item, 'DELIVERED')"
                  >
                    <template v-slot:prepend>
                      <v-icon color="green">check</v-icon>
                    </template>
                    <v-list-item-title>
                      {{ $t("global.commons.delivered") }}
                    </v-list-item-title>
                  </v-list-item>

                  <v-list-item
                    @click="updateTransportationOrderStatus(item, 'RETURNED')"
                  >
                    <template v-slot:prepend>
                      <v-icon color="amber">keyboard_return</v-icon>
                    </template>
                    <v-list-item-title>
                      {{ $t("global.commons.returned") }}
                    </v-list-item-title>
                  </v-list-item>

                  <v-list-item
                    @click="updateTransportationOrderStatus(item, 'CANCELED')"
                  >
                    <template v-slot:prepend>
                      <v-icon color="red">close</v-icon>
                    </template>
                    <v-list-item-title>
                      {{ $t("global.commons.canceled") }}
                    </v-list-item-title>
                  </v-list-item>
                </v-list>
              </v-menu>
              <span v-else class="sd-modern-status sd-modern-status--plain">
                <span
                  class="sd-modern-status__dot sd-modern-status__dot--warning"
                ></span
                >{{ $t("global.commons.pending") }}
              </span>

              <delivery-service-fulfilled-button
                v-if="!modern && service"
                :deliveryService="service"
                :transportation-order="item"
                :has-refresh="canReadOrders"
                @refresh="getOrderInfo(item)"
              >
              </delivery-service-fulfilled-button>
            </div>

            <div
              v-else-if="item.status === 'DELIVERED'"
              :class="{ 'sd-modern-status sd-modern-status--plain': modern }"
            >
              <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--success" aria-hidden="true"></span>
              <v-icon v-else class="me-1" color="success" size="small">fiber_manual_record</v-icon>
              {{ $t("global.commons.delivered") }}

              <div v-if="!modern && item.deliver_at">
                <small>{{ $t("global.commons.deliver_date") }}:</small>
                {{ getFromNowString(item.deliver_at) }}<br />
                <small>{{ getLocalTimeString(item.deliver_at) }}</small>
              </div>
            </div>
            <div
              v-else-if="item.status === 'RETURNED'"
              :class="{ 'sd-modern-status sd-modern-status--plain': modern }"
            >
              <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--warning" aria-hidden="true"></span>
              <v-icon v-else class="me-1" color="amber" size="small">fiber_manual_record</v-icon>

              {{ $t("global.commons.returned") }}

              <div v-if="!modern && item.return_at">
                <small>{{ $t("global.commons.return_date") }}:</small>
                {{ getFromNowString(item.return_at) }}<br />
                <small>{{ getLocalTimeString(item.return_at) }}</small>
              </div>
            </div>
            <div
              v-else-if="item.status === 'CANCELED'"
              :class="{ 'sd-modern-status sd-modern-status--plain': modern }"
            >
              <span v-if="modern" class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true"></span>
              <v-icon v-else class="me-1" color="red" size="small">fiber_manual_record</v-icon>

              {{ $t("global.commons.canceled") }}
            </div>

            <div
              v-if="modern && (item.deliver_at || item.return_at)"
              class="b-transportation-service-orders__secondary"
            >
              {{
                shortShippingDate(
                  item.status === "RETURNED" ? item.return_at : item.deliver_at,
                )
              }}
            </div>
            <div
              v-if="modern && item.payment_at"
              class="b-transportation-service-orders__payment b-transportation-service-orders__secondary"
            >
              <v-icon size="14" aria-hidden="true">payments</v-icon
              >{{ $t("transportation_orders.payment_recorded") }}
            </div>
            <div v-if="!modern && item.payment_at">
              <img
                class="me-1"
                height="24"
                src="../../../../assets/icons/pos.svg"
                width="24"
              />

              {{ $t("global.commons.payment") }}

              <div>
                <small>{{ $t("global.commons.payment_date") }}:</small>
                {{ getFromNowString(item.payment_at) }}<br />
                <small>{{ getLocalTimeString(item.payment_at) }}</small>
              </div>
            </div>
          </div>
          <div
            v-if="modern"
            class="b-transportation-service-orders__row-actions"
          >
            <v-tooltip
              v-if="item.label"
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-on-focus="true"
              :persistent="false"
            >
              <template #activator="{ props }"
                ><v-btn
                  v-bind="props"
                  :href="item.label"
                  target="_blank"
                  rel="noopener noreferrer"
                  icon
                  variant="text"
                  class="sd-modern-icon-button"
                  :aria-label="$t('transportation_orders.download_label')"
                  ><v-icon>north_east</v-icon></v-btn
                ></template
              >
              {{ $t("transportation_orders.download_label") }}
            </v-tooltip>
            <v-tooltip
              v-if="service"
              location="top"
              content-class="sd-modern-tooltip text-start"
              open-on-focus
            >
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  :id="detailsId(item) + '-button'"
                  icon
                  variant="text"
                  class="sd-modern-icon-button"
                  :aria-label="detailsLabel(item)"
                  :aria-expanded="expanded.includes(item.id)"
                  :aria-controls="expanded.includes(item.id) ? detailsId(item) : undefined"
                  @click="toggleDetails(item)"
                >
                  <v-icon aria-hidden="true">{{ expanded.includes(item.id) ? 'expand_less' : 'expand_more' }}</v-icon>
                </v-btn>
              </template>
              {{ detailsLabel(item) }}
            </v-tooltip>
            <delivery-service-fulfilled-button
              v-if="item.service || service"
              :delivery-service="item.service?.url ? item.service : service || item.service"
              :transportation-order="item"
              :has-refresh="canReadOrders && !!item.uid && !!item.service?.id"
              modern
              @refresh="getOrderInfo(item)"
            />
          </div>
        </div>
      </template>

      <template v-if="modern" #expanded-row="{ columns, item }">
        <tr class="b-transportation-service-orders__details-row">
          <td :colspan="columns.length">
            <div
              :id="detailsId(item)"
              class="b-transportation-service-orders__details"
              role="region"
              :aria-labelledby="detailsId(item) + '-button'"
            >
              <section>
                <h2 class="sd-modern-eyebrow">
                  {{ $t("transportation_orders.destination_contact") }}
                </h2>
                <p v-if="getOrder(item).customer?.name || getOrder(item).receiver_info?.name">
                  {{ getOrder(item).customer?.name || getOrder(item).receiver_info?.name }}
                </p>
                <p>
                  <flag
                    :iso="getOrder(item).receiver_info?.country"
                    :squared="false"
                    class="me-1"
                  />{{
                    MapHelper.GenerateFullAddressFromMapInfo(
                      getOrder(item).receiver_info,
                    )
                  }}
                </p>
                <div
                  v-if="getOrder(item).receiver_info?.phone"
                  class="b-transportation-service-orders__phone"
                >
                  <button
                    v-copy="getOrder(item).receiver_info.phone"
                    type="button"
                    class="b-transportation-service-orders__copy"
                    :aria-label="
                      $t('global.actions.copy') +
                      ' · ' +
                      getOrder(item).receiver_info.phone
                    "
                  >
                    <v-icon size="14" class="me-1" aria-hidden="true"
                      >content_copy</v-icon
                    ><bdi>{{ getOrder(item).receiver_info.phone }}</bdi>
                  </button>
                  <u-button-whatsapp
                    :shop="shop"
                    modern
                    :user="{
                      phone: getOrder(item).receiver_info.phone,
                      name: getOrder(item).customer?.name,
                    }"
                  />
                </div>
                <div class="b-transportation-service-orders__detail-actions">
                  <u-map-geo-button
                    v-if="getOrder(item)?.receiver_info?.location"
                    :location="getOrder(item).receiver_info.location"
                    small
                    text
                    append-icon="north_east"
                    rel="noopener noreferrer"
                    class="sd-modern-button"
                  />
                  <v-btn
                    v-if="item.track"
                    :href="item.track"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    class="sd-modern-button"
                    append-icon="north_east"
                    >{{ $t("transportation_orders.tracking_link") }}</v-btn
                  >
                </div>
                <p
                  v-if="item.distance"
                  class="b-transportation-service-orders__secondary"
                >
                  {{ $t("transportation_orders.distance_warehouse") }} ·
                  <bdi>{{ item.distance }} Km</bdi>
                </p>
              </section>
              <section>
                <h2 class="sd-modern-eyebrow">
                  {{ $t("transportation_orders.fulfillment") }}
                </h2>
                <dl class="b-transportation-service-orders__facts">
                  <template v-if="item.send_at"
                    ><dt>{{ $t("global.commons.send_date") }}</dt>
                    <dd>
                      {{ getLocalTimeString(item.send_at)
                      }}<small>{{ getFromNowString(item.send_at) }}</small>
                    </dd></template
                  >
                  <template v-if="item.deliver_at"
                    ><dt>{{ $t("global.commons.deliver_date") }}</dt>
                    <dd>
                      {{ getLocalTimeString(item.deliver_at)
                      }}<small>{{ getFromNowString(item.deliver_at) }}</small>
                    </dd></template
                  >
                  <template v-if="item.return_at"
                    ><dt>{{ $t("global.commons.return_date") }}</dt>
                    <dd>
                      {{ getLocalTimeString(item.return_at)
                      }}<small>{{ getFromNowString(item.return_at) }}</small>
                    </dd></template
                  >
                  <template v-if="item.payment_at"
                    ><dt>{{ $t("global.commons.payment_date") }}</dt>
                    <dd>
                      {{ getLocalTimeString(item.payment_at)
                      }}<small>{{ getFromNowString(item.payment_at) }}</small>
                    </dd></template
                  >
                </dl>
                <div class="b-transportation-service-orders__detail-actions">
                  <v-btn
                    v-if="item.label"
                    :href="item.label"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    class="sd-modern-button"
                    prepend-icon="download"
                    append-icon="north_east"
                    >{{ $t("transportation_orders.download_label") }}</v-btn
                  >
                  <b-order-button-basket
                    v-if="getOrder(item).id"
                    :order="getOrder(item)"
                    class="sd-modern-button"
                    variant="outlined"
                    small
                  />
                </div>
                <products-dense-images-circles
                  v-if="getOrder(item).items?.length"
                  :ids="getProductsIDs(getOrder(item))"
                  border
                  big-scale
                  :size="30"
                />
              </section>
              <section>
                <h2 class="sd-modern-eyebrow">
                  {{ $t("transportation_orders.shipping_charges") }}
                </h2>
                <dl class="b-transportation-service-orders__facts">
                  <dt>{{ $t("global.commons.shipping_cost") }}</dt>
                  <dd>
                    <u-price
                      v-if="getOrder(item).delivery_price > 0"
                      :amount="getOrder(item).delivery_price"
                      :currency="getOrder(item).currency"
                    /><span v-else-if="getOrder(item).delivery_price === 0">{{
                      $t("global.commons.free")
                    }}</span
                    ><span v-else-if="getOrder(item).delivery_price === -1">{{
                      $t("transportation_orders.shipping_paid_destination")
                    }}</span>
                  </dd>
                  <template v-if="getOrder(item).tax_shipping"
                    ><dt>{{ $t("global.commons.shipping_tax") }}</dt>
                    <dd>
                      <u-price
                        :amount="getOrder(item).tax_shipping"
                        :currency="getOrder(item).currency"
                      /></dd
                  ></template>
                </dl>
                <div
                  v-if="item.rate"
                  class="b-transportation-service-orders__detail-rate"
                >
                  <p class="b-transportation-service-orders__secondary">
                    {{ $t("transportation_orders.provider_rate") }}
                  </p>
                  <b-transportation-service-rate :rate="item.rate" />
                </div>
                <div
                  v-else-if="item.amount"
                  class="b-transportation-service-orders__detail-rate"
                >
                  <p class="b-transportation-service-orders__secondary">
                    {{ $t("transportation_orders.shipment_amount") }}
                  </p>
                  <u-price :amount="item.amount" :currency="item.currency" />
                </div>
              </section>
            </div>
          </td>
        </tr>
      </template>

      <template v-if="modern" #no-data>
        <b-list-empty-state v-if="emptyStateLoaded && canReadOrders && !busy_fetch && !fetch_error" role="status" kind="shipping" class="b-transportation-service-orders__empty"
          :title="(totalItems) > 0 ? $t('dashboard_empty_state.empty_page.title') : ($t('transportation_orders.empty'))"
          :description="(totalItems) > 0 ? $t('dashboard_empty_state.empty_page.description') : (service ? $t('transportation_orders.service_empty') : $t('dashboard_empty_state.empty_period.description'))" />
      </template>
      <template v-slot:bottom>
        <div
          v-if="modern && !fetch_error"
          class="sd-modern-table-footer b-transportation-service-orders__footer"
        >
          <span class="sd-modern-page-summary">
            {{
              busy_fetch
                ? "—"
                : $t("transportation_orders.showing", {
                    start: $n(totalItems ? (page - 1) * itemsPerPage + 1 : 0),
                    end: $n(Math.min(page * itemsPerPage, totalItems)),
                    total: $n(totalItems),
                  })
            }}
          </span>
          <u-order-page-size :model-value="itemsPerPage" @update:model-value="setPageSize" />
          <v-pagination
            v-model="page"
            :length="pageCount"
            :disabled="busy_fetch"
            class="sd-modern-pagination"
          />
        </div>
        <div v-else-if="!modern" class="sd-modern-table-footer">
          <u-order-page-size :model-value="itemsPerPage" @update:model-value="setPageSize" />
          <v-pagination v-model="page" :length="pageCount" class="sd-modern-pagination" rounded />
        </div>
      </template>
    </v-data-table-server>
    </template>
  </div>
</template>
<script lang="ts">
import UOrderPageSize from "@selldone/components-vue/ui/table/order-page-size/UOrderPageSize.vue";
import { readOrderPageSize } from "@selldone/components-vue/ui/table/order-page-size/OrderPageSize";
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import BOrderButtonBasket from "../../../order/button/basket/BOrderButtonBasket.vue";
import DeliveryServiceFulfilledButton from "../../../transportation/DeliveryServiceFulfilledButton.vue";
import UButtonWhatsapp from "../../../../ui/button/whatsapp/UButtonWhatsapp.vue";
import ProductsDenseImagesCircles from "../../../../storefront/product/products-dense-images-circles/ProductsDenseImagesCircles.vue";
import BTransportationServiceRate from "../../../transportation/service/rate/BTransportationServiceRate.vue";
import { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { VendorMemberTypes } from "@selldone/core-js/models/shop/vendor/vendor_member.model";
import UMapGeoButton from "@selldone/components-vue/ui/map/geo-button/UMapGeoButton.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import MapMixin from "@selldone/components-vue/mixin/map/MapMixin.ts";
import { DeliveryServiceHelper, MapHelper } from "@selldone/core-js/helper";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { markRaw, useId } from "vue";
import BTransportationShipmentDetails from "./BTransportationShipmentDetails.vue";
import {
  SHIPMENT_STATUSES,
  STATUS_DOT,
  addressRows,
  countryName,
  flagClass,
  isWebLink,
  shipmentReference,
} from "./shipmentDisplay.ts";

const NO_DESTINATION = { place: "", country: null, rows: [] };

export default {
  name: "BTransportationServiceOrders",
  mixins: [DateMixin, MapMixin],
  inject: { $vendor: { default: null } },
  components: {
    UOrderPageSize,
    BTransportationShipmentDetails,
    BListLoadingState,
    BListEmptyState,
    UMapGeoButton,
    BTransportationServiceRate,
    ProductsDenseImagesCircles,
    UButtonWhatsapp,
    DeliveryServiceFulfilledButton,
    BOrderButtonBasket,
  },

  props: {
    modern: Boolean,
    shop: {
      require: true,
      type: Object,
    },

    service: {
      require: false,
    },
    transportation: {
      require: true,
    },
    person: {
      require: false,
    },
  },
  setup() {
    return { sortControlId: `transportation-orders-sort-${useId()}` };
  },
  data() {
    return {
      transportation_orders: [],

      busy_fetch: false,
    emptyStateLoaded: false,
      fetch_error: false,
      fetchVersion: 0,
      ordersActive: true,

      // Pagination:
      page: 1,
      itemsPerPage: 10,
      totalItems: 0,
      options: {},
      sortBy: [{ key: this.modern ? "send_at" : null, order: "desc" }],
      expanded: [],

      //------------
      busy_transportation: null,

      busy_info_order: false,

      //―――――――― Shipments layout: filters, handoff names and the Details panel ――――――――
      statusFilter: "all",
      /** all · service · service:{id} · person · person:{id} · none */
      handoffFilter: "all",
      handoffMenu: false,
      searchInput: "",
      search: "",
      searchTimer: null,
      /** Counts by status for the current handoff and search, before the status filter. */
      statusCounts: null,
      handoffOptions: { services: [], persons: [] },
      handoffVersion: 0,
      openShipmentId: null,
      detailsInfo: null,
      detailsInfoBusy: false,
      detailsInfoVersion: 0,
      /** `data-clip` keys whose text is cut with an ellipsis right now. */
      clipped: {},
      resizer: null,
    };
  },
  computed: {
    /** The method's Shipments tab; service, courier and vendor lists keep their own table. */
    shipmentsLayout() {
      return !!(this.modern && !this.service && !this.person && !this.IS_VENDOR_PANEL);
    },
    SHIPMENT_STATUSES() {
      return SHIPMENT_STATUSES;
    },
    STATUS_DOT() {
      return STATUS_DOT;
    },
    /** Server-side filters; any change starts again from page 1. */
    filterKey() {
      return this.shipmentsLayout
        ? [this.statusFilter, this.handoffFilter, this.search].join("|")
        : "";
    },
    hasFilters() {
      return this.statusFilter !== "all" || this.handoffFilter !== "all" || !!this.search;
    },
    statusSegments() {
      const counts = this.statusCounts;
      if (!counts) return null;
      const count = (code) => Number(counts[code]) || 0;
      const total = SHIPMENT_STATUSES.reduce((sum, code) => sum + count(code), 0);
      const share = (value) =>
        total
          ? this.$t("transportation_orders.strip.share", {
              percent: this.$n(Math.round((value / total) * 100)),
            })
          : this.$t("transportation_orders.strip.none");
      return [
        {
          key: "all",
          title: this.$t("transportation_orders.strip.all"),
          count: total,
          note: this.$t("transportation_orders.strip.all_note"),
          dot: "", // currentColor: the ink dot of the whole set.
        },
        ...SHIPMENT_STATUSES.map((code) => ({
          key: code,
          title: this.statusTitle(code),
          count: count(code),
          note:
            code === "PENDING"
              ? this.$t("transportation_orders.strip.pending_note")
              : share(count(code)),
          dot: STATUS_DOT[code],
        })),
      ];
    },
    statusTargets() {
      return ["DELIVERED", "RETURNED", "CANCELED"].map((code) => ({
        code,
        dot: STATUS_DOT[code],
        title: this.statusTitle(code),
      }));
    },
    handoffChoices() {
      const { services, persons } = this.handoffOptions;
      const choices: Record<string, any>[] = [
        { key: "all", icon: "all_inclusive", title: this.$t("transportation_orders.filters.all_handoffs") },
        { key: "header-services", header: true, title: this.$t("transportation_orders.filters.services") },
        { key: "service", icon: "local_shipping", title: this.$t("transportation_orders.filters.any_service") },
        ...services.map((service) => ({
          key: `service:${service.id}`,
          title: service.delivery_service?.name || this.$t("transportation_orders.delivery_service"),
          image: DeliveryServiceHelper.GetDeliveryServiceIconById(service.delivery_service?.id ?? service.service_id),
          rounded: "lg",
          mode: {
            dot: service.livemode ? STATUS_DOT.DELIVERED : STATUS_DOT.PENDING,
            title: this.$t(service.livemode ? "global.commons.live" : "global.commons.debug"),
          },
        })),
        { key: "header-persons", header: true, title: this.$t("transportation_orders.filters.couriers") },
        { key: "person", icon: "sports_motorsports", title: this.$t("transportation_orders.filters.any_courier") },
        ...persons.map((person) => ({
          key: `person:${person.id}`,
          title: person.user?.name || this.$t("transportation_orders.courier"),
          image: this.getUserAvatar(person.user_id ?? person.user?.id),
          rounded: "circle",
        })),
        { key: "header-other", header: true, title: this.$t("transportation_orders.filters.other") },
        { key: "none", icon: "back_hand", title: this.$t("transportation_orders.unassigned") },
      ];
      return choices;
    },
    handoffLabel() {
      return (
        this.handoffChoices.find((choice) => !choice.header && choice.key === this.handoffFilter)?.title ??
        this.$t("transportation_orders.filters.all_handoffs")
      );
    },
    activeFilters() {
      const chips: Record<string, any>[] = [];
      if (this.statusFilter !== "all")
        chips.push({ key: "status", title: this.statusTitle(this.statusFilter), clear: () => this.setStatusFilter("all") });
      if (this.handoffFilter !== "all")
        chips.push({ key: "handoff", title: this.handoffLabel, clear: () => this.setHandoffFilter("all") });
      if (this.search)
        chips.push({
          key: "search",
          title: `“${this.search}”`,
          clear: () => {
            this.searchInput = "";
            this.applySearch();
          },
        });
      return chips;
    },
    reverseSortLabel() {
      return this.$t(
        this.sortBy[0]?.order === "desc"
          ? "transportation_orders.sort_ascending"
          : "transportation_orders.sort_descending",
      );
    },
    /** Destination of each row: city and state in the row, labelled address rows in its tooltip. */
    destinations() {
      const out: Record<string, any> = {};
      for (const item of this.transportation_orders) {
        const receiver = this.getOrder(item).receiver_info ?? {};
        out[item.id] = {
          place: [receiver.city, receiver.state].filter(Boolean).join(", "),
          country: receiver.country || null,
          rows: addressRows(receiver, this.$i18n.locale),
        };
      }
      return out;
    },
    handoffContextKey() {
      return [this.shipmentsLayout, this.canReadOrders, this.shop?.id, this.transportation?.id].join(":");
    },
    detailsShipment() {
      if (!this.openShipmentId) return null;
      return this.transportation_orders.find((item) => item.id === this.openShipmentId) ?? null;
    },
    MapHelper() {
      return MapHelper;
    },
    DeliveryServiceHelper() {
      return DeliveryServiceHelper;
    },
    shippingMethod() {
      if (this.transportation?.title) return this.transportation.title;
      const method = this.transportation?.type && ShopTransportations[this.transportation.type];
      return method ? this.$t(method.name) : null;
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    ShopPermissionRegions() {
      return ShopPermissionRegions;
    },
    hasVendorContext() {
      return !!(
        this.$vendor?.id &&
        String(this.$vendor.id) === String(this.$route.params.vendor_id) &&
        String(this.$vendor.shop_id) === String(this.shop?.id)
      );
    },
    canReadOrders() {
      if (!this.ordersActive || !this.shop?.id || !this.transportation?.id)
        return false;
      return this.IS_VENDOR_PANEL
        ? this.hasVendorContext &&
            this.readVendorAccess(
              this.$vendor,
              VendorMemberTypes.VendorMemberRegionCode.SHIPPING,
            )
        : this.readShopAccess(ShopPermissionRegions.LOGISTIC.code);
    },
    canChangeStatus() {
      if (!this.ordersActive || !this.shop?.id) return false;
      return this.IS_VENDOR_PANEL
        ? this.hasVendorContext &&
            (this.writeVendorAccess(
              this.$vendor,
              VendorMemberTypes.VendorMemberRegionCode.SHIPPING,
            ) ||
              this.writeVendorAccess(
                this.$vendor,
                VendorMemberTypes.VendorMemberRegionCode.ORDERS,
              ))
        : this.writeShopAccess(ShopPermissionRegions.LOGISTIC.code);
    },
    ordersContextKey() {
      return [
        this.shop?.id,
        this.IS_VENDOR_PANEL ? this.$route.params.vendor_id : "shop",
        this.IS_VENDOR_PANEL ? this.$vendor?.id : "",
        this.transportation?.id,
        this.service?.id,
        this.person?.id,
      ].join(":");
    },
    pageCount() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },
    selectedSort() {
      return this.sortBy[0]?.key || "send_at";
    },
    sortChoices() {
      return [
        { key: "basket_id", title: this.$t("global.sort.order") },
        ...(!this.service && !this.person
          ? [
              {
                key: "person_id",
                title: this.$t("transportation_orders.courier"),
              },
              {
                key: "service_id",
                title: this.$t("transportation_orders.delivery_service"),
              },
            ]
          : []),
        { key: "send_at", title: this.$t("global.commons.send_date") },
        { key: "status", title: this.$t("global.commons.status") },
      ];
    },
    headers() {
      if (this.modern) {
        return [
          {
            title: this.$t("global.sort.order"),
            align: "start",
            sortable: true,
            value: "basket_id",
            width: this.service || this.person ? "24%" : "15%",
          },
          {
            title: this.$t("transportation_orders.recipient_destination"),
            align: "start",
            sortable: false,
            value: "address",
            width: "25%",
          },
          ...(!this.service && !this.person
            ? [
                {
                  title: this.$t("transportation_orders.fulfillment"),
                  align: "start",
                  sortable: false,
                  value: "fulfillment",
                  width: "17%",
                },
              ]
            : []),
          {
            title: this.$t("transportation_orders.shipping_charge"),
            align: "start",
            sortable: false,
            value: "delivery_price",
            width: this.service || this.person ? "13%" : "15%",
          },
          {
            title: this.$t("transportation_orders.shipped"),
            align: "start",
            sortable: true,
            value: "send_at",
            width: this.service || this.person ? "17%" : "12%",
          },
          {
            title: this.$t("transportation_orders.status_actions"),
            align: "start",
            sortable: true,
            value: "status",
            width: this.service || this.person ? "21%" : "16%",
          },
        ];
      }
      return [
        {
          title: this.$t("global.commons.address"),
          align: "start",
          sortable: false,
          value: "address",
        },

        {
          title: this.$t("global.commons.location"),
          align: "center",
          sortable: false,
          value: "receiver_info",
        },

        {
          title: this.$t("global.sort.order"),
          align: "center",
          sortable: true,
          value: "basket_id",
        },
        ...(!this.service && !this.person // Not needed show these rows on service or person orders list!
          ? [
              {
                title: this.$t("global.sort.delivery_person"),
                align: "center",
                sortable: true,
                value: "person_id",
              },
              {
                title: this.$t("global.sort.delivery_service"),
                align: "center",
                sortable: true,
                value: "service_id",
              },
            ]
          : []),

        {
          title: this.$t("global.commons.shipping"),
          align: "center",
          sortable: false,
          value: "delivery_price",
        },

        {
          title: this.$t("global.sort.date"),
          align: "start",
          sortable: true,
          value: "send_at",
        },
        {
          title: this.$t("global.commons.label"),
          align: "center",
          value: "label",
          sortable: false,
        },

        {
          title: this.$t("global.commons.status"),
          align: "start",
          sortable: true,
          value: "status",
        },
      ];
    },
  },

  watch: {
    ordersContextKey() {
      this.clearOrders();
      // Handoff ids belong to one method; the filter watcher then fetches from page 1.
      if (this.shipmentsLayout && this.hasFilters) this.clearFilters();
      else if (this.page !== 1) this.page = 1;
      else this.fetchOrders();
    },
    canReadOrders(allowed) {
      if (allowed) this.fetchOrders();
      else this.clearOrders();
    },
    sortBy() {
      if (this.modern && this.page !== 1) {
        this.page = 1;
        return;
      }
      this.fetchOrders();
    },
    page() {
      this.fetchOrders();
    },
    filterKey() {
      if (this.page !== 1) this.page = 1;
      else this.fetchOrders();
    },
    searchInput() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.applySearch(), 350);
    },
    handoffContextKey: {
      immediate: true,
      handler() {
        this.fetchHandoffOptions();
      },
    },
  },

  mounted() {
    // Cut text gets a tooltip only while it is really cut, and the list's width decides that.
    if (typeof ResizeObserver !== "function") return;
    this.resizer = markRaw(new ResizeObserver(() => this.measure()));
    this.resizer.observe(this.$el);
  },
  created() {
    this.itemsPerPage = this.shipmentsLayout ? 20 : readOrderPageSize();
    this.fetchOrders();
  },
  beforeUnmount() {
    this.ordersActive = false;
    clearTimeout(this.searchTimer);
    this.resizer?.disconnect();
    this.clearOrders();
  },

  methods: {
    clearOrders() {
      this.fetchVersion++;
      this.transportation_orders = [];
      this.expanded = [];
      this.totalItems = 0;
      this.busy_fetch = false;
      this.fetch_error = false;
      this.statusCounts = null;
      this.closeDetails();
    },
    measure() {
      const clipped = {};
      for (const element of this.$el?.querySelectorAll?.("[data-clip]") ?? []) {
        if (element.scrollWidth > element.clientWidth) clipped[element.dataset.clip] = true;
      }
      this.clipped = clipped;
    },
    flagClass,
    countryName,
    shipmentReference,
    statusTitle(status) {
      return this.$t(`global.commons.${String(status).toLowerCase()}`);
    },
    setStatusFilter(status) {
      this.statusFilter = status === "all" || SHIPMENT_STATUSES.includes(status) ? status : "all";
    },
    setHandoffFilter(key) {
      this.handoffMenu = false;
      this.handoffFilter = this.handoffChoices.some((choice) => !choice.header && choice.key === key)
        ? key
        : "all";
    },
    applySearch() {
      clearTimeout(this.searchTimer);
      this.search = this.searchInput.trim().replace(/^#/, "").slice(0, 64);
    },
    clearFilters() {
      this.statusFilter = "all";
      this.handoffFilter = "all";
      this.searchInput = "";
      this.applySearch();
    },
    /** Query parameters of the active filters; defaults are left out. */
    filterParams() {
      if (!this.shipmentsLayout) return {};
      const params: Record<string, any> = {};
      if (this.statusFilter !== "all") params.statuses = [this.statusFilter];
      if (this.search) params.search = this.search;
      const [handoff, id] = this.handoffFilter.split(":");
      if (handoff === "service") {
        params.only_service = true;
        if (id) params.service_id = id;
      } else if (handoff === "person") {
        params.only_person = true;
        if (id) params.person_id = id;
      } else if (handoff === "none") params.only_unassigned = true;
      return params;
    },
    // ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Handoff names (services and couriers of this method) ⬬⬬⬬⬬⬬⬬⬬⬬⬬
    fetchHandoffOptions() {
      const version = ++this.handoffVersion;
      this.handoffOptions = { services: [], persons: [] };
      if (!this.shipmentsLayout || !this.canReadOrders) return;
      const shop = this.shop.id;
      const transportation = this.transportation.id;
      const isCurrent = () =>
        version === this.handoffVersion && this.shipmentsLayout && this.canReadOrders;
      const load = (url, key) =>
        axios
          .get(url, { params: { offset: 0, limit: 200 } })
          .then(({ data }) => {
            if (!isCurrent() || data?.error || !Array.isArray(data?.[key])) return;
            this.handoffOptions = { ...this.handoffOptions, [key]: data[key] };
          })
          .catch(() => {}); // Names only: rows still show logos, avatars and generic labels.
      load(window.API.GET_TRANSPORTATION_SERVICES(shop, transportation), "services");
      load(window.API.GET_TRANSPORTATION_PERSONS(shop, transportation), "persons");
    },
    serviceName(item) {
      const service = this.handoffOptions.services.find(
        (option) => String(option.id) === String(item.service?.id ?? item.service_id),
      );
      return service?.delivery_service?.name || this.$t("transportation_orders.delivery_service");
    },
    personName(item) {
      const person = this.handoffOptions.persons.find(
        (option) => String(option.id) === String(item.person?.id ?? item.person_id),
      );
      return person?.user?.name || this.$t("transportation_orders.courier");
    },
    handoffName(item) {
      if (item.service) return this.serviceName(item);
      if (item.person) return this.personName(item);
      return this.$t("transportation_orders.unassigned");
    },
    orderCode(item) {
      const order = this.getOrder(item);
      return order.id ? this.getBasketOrderCode(order) : `#${item.basket_id}`;
    },
    recipientName(item) {
      const order = this.getOrder(item);
      return order.customer?.name || order.receiver_info?.name || "";
    },
    destination(item) {
      return this.destinations[item.id] ?? NO_DESTINATION;
    },
    trackingLink(item) {
      return isWebLink(item.track) ? item.track.trim() : null;
    },
    chargeNote(item) {
      const price = this.getOrder(item).delivery_price;
      if (price > 0) return this.$t("transportation_orders.charge_paid");
      if (price === 0) return this.$t("transportation_orders.charge_free_note");
      if (price === -1) return this.$t("transportation_orders.charge_on_delivery_note");
      return "";
    },
    statusNote(item) {
      const at =
        item.status === "DELIVERED" ? item.deliver_at : item.status === "RETURNED" ? item.return_at : null;
      return [
        at ? this.shortShippingDate(at) : "",
        item.payment_at ? this.$t("transportation_orders.cod_collected") : "",
      ]
        .filter(Boolean)
        .join(" · ");
    },
    // ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Details panel ⬬⬬⬬⬬⬬⬬⬬⬬⬬
    openDetails(item) {
      if (!this.shipmentsLayout || !this.transportation_orders.includes(item)) return;
      this.openShipmentId = item.id;
      this.fetchDetailsInfo(item);
    },
    closeDetails() {
      this.detailsInfoVersion++;
      this.openShipmentId = null;
      this.detailsInfo = null;
      this.detailsInfoBusy = false;
    },
    stepDetails(direction) {
      const list = this.transportation_orders;
      const index = list.findIndex((item) => item.id === this.openShipmentId);
      if (index < 0 || list.length < 2) return;
      this.openDetails(list[(index + direction + list.length) % list.length]);
    },
    /** Cash on delivery state of the open shipment: the same read the courier view uses. */
    fetchDetailsInfo(item) {
      const version = ++this.detailsInfoVersion;
      this.detailsInfo = null;
      this.detailsInfoBusy = false;
      if (!this.transportation?.cod || item.payment_at || !this.isCurrentOrder(item)) return;
      const context = this.ordersContextKey;
      const isCurrent = () =>
        version === this.detailsInfoVersion &&
        context === this.ordersContextKey &&
        this.openShipmentId === item.id &&
        this.canReadOrders;
      this.detailsInfoBusy = true;
      axios
        .get(
          window.API.GET_TRANSPORTATION_ORDER_INFO_FOR_DELIVERY_PERSON(
            this.shop.id,
            item.transportation_id,
            item.id,
          ),
        )
        .then(({ data }) => {
          if (isCurrent()) this.detailsInfo = data?.error ? { unavailable: true } : data;
        })
        .catch(() => {
          if (isCurrent()) this.detailsInfo = { unavailable: true };
        })
        .finally(() => {
          if (isCurrent()) this.detailsInfoBusy = false;
        });
    },
    isCurrentOrder(item) {
      return !!(
        this.canReadOrders &&
        !this.busy_fetch &&
        !this.fetch_error &&
        this.transportation_orders.includes(item) &&
        String(item.shop_id) === String(this.shop.id) &&
        (!this.IS_VENDOR_PANEL ||
          String(item.vendor_id) === String(this.$vendor.id)) &&
        String(item.transportation_id) === String(this.transportation.id) &&
        (!this.service ||
          String(item.service_id) === String(this.service.id)) &&
        (!this.person || String(item.person_id) === String(this.person.id))
      );
    },
    setSort(key) {
      if (!this.sortChoices.some((choice) => choice.key === key)) return;
      this.sortBy = [{ key, order: this.sortBy[0]?.order || "desc" }];
    },
    reverseSort() {
      this.sortBy = [
        {
          key: this.selectedSort,
          order: this.sortBy[0]?.order === "desc" ? "asc" : "desc",
        },
      ];
    },
    detailsId(item) {
      return `${this.sortControlId}-details-${item.id}`;
    },
    detailsLabel(item) {
      return this.$t(
        this.expanded.includes(item.id)
          ? "transportation_orders.hide_details"
          : "transportation_orders.details",
      );
    },
    toggleDetails(item) {
      this.expanded = this.expanded.includes(item.id)
        ? this.expanded.filter((id) => id !== item.id)
        : [...this.expanded, item.id];
    },
    shortShippingDate(value) {
      if (!value) return "";
      return new Date(value).toLocaleDateString(this.$i18n.locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    },
    shortShippingTime(value) {
      if (!value) return "";
      return new Date(value).toLocaleTimeString(this.$i18n.locale, {
        hour: "numeric",
        minute: "2-digit",
      });
    },
    bookedServiceLabel(rate) {
      if (!rate) return "";
      const serviceLevel =
        typeof rate.servicelevel === "string"
          ? rate.servicelevel
          : rate.servicelevel?.name;
      const provider = rate.provider === this.shippingMethod ? null : rate.provider;
      return [provider, serviceLevel].filter(Boolean).join(" · ");
    },
    /**
     * Return order
     * In vendor panel it return vendor_order and in shop it return basket
     * @param item
     */
    getOrder(item) {
      const out = this.IS_VENDOR_PANEL ? item.vendor_order : item.basket;
      return out ? out : {};
    },
    //――――――――――――――――――――――― Fetch transportation orders ―――――――――――――――――――――――

    setPageSize(size) {
      this.itemsPerPage = size;
      if (this.page !== 1) this.page = 1;
      else this.fetchOrders();
    },
    fetchOrders() {
      this.emptyStateLoaded = false;
      if (!this.canReadOrders) {
        this.clearOrders();
        return;
      }
      const version = ++this.fetchVersion;
      const context = this.ordersContextKey;
      const isCurrent = () =>
        version === this.fetchVersion &&
        context === this.ordersContextKey &&
        this.canReadOrders;
      this.busy_fetch = true;
      this.fetch_error = false;
      if (this.modern) this.expanded = [];

      axios
        .get(
          this.IS_VENDOR_PANEL
            ? window.VAPI.GET_MY_VENDOR_TRANSPORTATION_ORDERS(
                this.$route.params.vendor_id,
              )
            : window.API.GET_SHOP_TRANSPORTATION_ORDERS(this.shop.id),

          {
            params: {
              transportation_id: this.transportation.id,
              service_id: this.service ? this.service.id : null,
              person_id: this.person ? this.person.id : null,

              offset: (this.page - 1) * this.itemsPerPage,
              limit: this.itemsPerPage,
              sortBy: this.sortBy[0]?.key,
              sortDesc: this.sortBy[0]?.order === "desc",
              ...this.filterParams(),
            },
          },
        )
        .then(({ data }) => {
          if (!isCurrent()) return;
          if (data.error) {
            this.fetch_error = true;
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.totalItems = data.total;
          this.transportation_orders = data.transportation_orders;
          this.emptyStateLoaded = Array.isArray(data.transportation_orders);
          if (this.shipmentsLayout) {
            this.statusCounts =
              data.status_counts && typeof data.status_counts === "object" ? data.status_counts : null;
            if (!this.transportation_orders.some((item) => item.id === this.openShipmentId))
              this.closeDetails();
            this.$nextTick(this.measure);
          }
        })
        .catch((error) => {
          if (!isCurrent()) return;
          this.fetch_error = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (isCurrent()) this.busy_fetch = false;
        });
    },

    //――――――――――――――――――――――― Update transportation status ―――――――――――――――――――――――

    updateTransportationOrderStatus(transportation_order, status) {
      const version = this.fetchVersion;
      const context = this.ordersContextKey;
      let submitted = false;
      const canSubmit = () =>
        !submitted &&
        this.canChangeStatus &&
        !this.busy_transportation &&
        this.isCurrentOrder(transportation_order) &&
        transportation_order.status === "PENDING" &&
        ["DELIVERED", "RETURNED", "CANCELED"].includes(status) &&
        version === this.fetchVersion &&
        context === this.ordersContextKey;
      if (!canSubmit()) return;
      NotificationService.openDangerAlert(
        this.modern
          ? this.$t("delivery_person.status_dialog.title", {
              status: this.$t(`global.commons.${status.toLowerCase()}`),
            })
          : status,
        this.modern
          ? this.$t("delivery_person.status_dialog.message", {
              status: this.$t(`global.commons.${status.toLowerCase()}`),
            })
          : `Are you sure to change the delivery state to ${status}?`,
        this.modern
          ? this.$t("delivery_person.status_dialog.action")
          : "Yes, Set it!",
        () => {
          if (!canSubmit()) return;
          submitted = true;
          this.busy_transportation = transportation_order;
          axios
            .post(
              this.IS_VENDOR_PANEL
                ? window.VAPI.POST_MY_VENDOR_TRANSPORTATION_ORDER_STATUS(
                    this.$route.params.vendor_id,
                    transportation_order.transportation_id,
                    transportation_order.id,
                  )
                : window.API.POST_TRANSPORTATION_ORDER_STATUS(
                    this.shop.id,
                    transportation_order.transportation_id,
                    transportation_order.id,
                  ),
              {
                status: status,
              },
            )
            .then(({ data }) => {
              if (
                version !== this.fetchVersion ||
                context !== this.ordersContextKey ||
                !this.isCurrentOrder(transportation_order)
              )
                return;
              if (data.error) {
                NotificationService.showErrorAlert(null, data.error_msg);
              } else {
                NotificationService.showSuccessAlert(
                  null,
                  this.$t("transportation_orders.notifications.success_update"),
                );
                const counts = this.statusCounts;
                if (counts && data.status && data.status !== transportation_order.status) {
                  // Keep the strip true without reloading the page the merchant is working on.
                  const before = transportation_order.status;
                  this.statusCounts = {
                    ...counts,
                    [before]: Math.max(0, (Number(counts[before]) || 0) - 1),
                    [data.status]: (Number(counts[data.status]) || 0) + 1,
                  };
                }
                transportation_order.status = data.status;
              }
            })
            .catch((error) => {
              if (
                version === this.fetchVersion &&
                context === this.ordersContextKey &&
                this.canReadOrders
              )
                NotificationService.showLaravelError(error);
            })
            .finally(() => {
              this.busy_transportation = null;
            });
        },
      );
    },

    // ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Get Order Info ⬬⬬⬬⬬⬬⬬⬬⬬⬬
    getOrderInfo(transportation_order) {
      const version = this.fetchVersion;
      const context = this.ordersContextKey;
      let submitted = false;
      // Provider tracking can synchronize the status; retain its native read permission.
      const canRefresh = () =>
        !submitted &&
        !this.busy_info_order &&
        this.isCurrentOrder(transportation_order) &&
        transportation_order.uid &&
        transportation_order.service?.id &&
        String(transportation_order.service.id) ===
          String(transportation_order.service_id) &&
        version === this.fetchVersion &&
        context === this.ordersContextKey;
      if (!canRefresh()) return;
      const refresh = () => {
        if (!canRefresh()) return;
        submitted = true;
        this.busy_info_order = true;
        axios
          .get(
            this.IS_VENDOR_PANEL
              ? window.VAPI.GET_MY_VENDOR_DELIVERY_SERVICE_ORDER_INFO(
                  this.$vendor.id,
                  this.transportation.id,
                  transportation_order.service.id,
                  transportation_order.uid,
                )
              : window.API.GET_DELIVERY_SERVICE_ORDER_INFO(
                  this.shop.id,
                  this.transportation.id,
                  transportation_order.service.id,
                  transportation_order.uid,
                ),
          )
          .then(({ data }) => {
            if (
              version !== this.fetchVersion ||
              context !== this.ordersContextKey ||
              !this.isCurrentOrder(transportation_order)
            )
              return;
            if (!data.error) {
              if (data.changed) this.fetchOrders();
            } else {
              NotificationService.showErrorAlert(null, data.error_msg);
            }
          })
          .catch((error) => {
            if (
              version === this.fetchVersion &&
              context === this.ordersContextKey &&
              this.canReadOrders
            )
              NotificationService.showLaravelError(error);
          })
          .finally(() => {
            this.busy_info_order = false;
          });
      };
      if (this.modern) {
        NotificationService.openDangerAlert(
          this.$t("transportation_orders.refresh_provider"),
          this.$t("transportation_orders.refresh_message"),
          this.$t("global.actions.refresh"),
          refresh,
        );
      } else refresh();
    },

    getProductsIDs(basket) {
      //console.log('basket',basket)
      const out = [];
      basket.items.forEach((item) => {
        if (!out.includes("" + item.product_id)) out.push("" + item.product_id);
      });

      return out;
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━━━ Shipping method › Shipments ━━━━━━━━━━━━━━━━━━━━
.b-shipments {
  &__notice {
    margin-block-end: 16px;
  }

  // Status summary: one segmented control, the active count lifted like a selected tab.
  &__strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
    margin-block-end: 16px;
    padding: 4px;
    background: rgba(var(--v-theme-on-surface), 0.05);
    border-radius: 18px;
  }

  &__segment {
    display: grid;
    gap: 2px;
    align-content: start;
    min-width: 0;
    padding: 12px 16px;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    text-align: start;
    background: transparent;
    border: 0;
    border-radius: 14px;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      box-shadow 0.15s ease;

    &:hover {
      background: rgba(var(--v-theme-surface), 0.6);
    }

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 1px;
    }

    &--active,
    &--active:hover {
      background: rgb(var(--v-theme-surface));
      box-shadow: 0 1px 3px rgba(22, 24, 29, 0.14);
    }
  }

  &__segment-label {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    font-weight: 500;
    line-height: 17px;
  }

  &__segment-count {
    font-size: 22px;
    font-weight: 600;
    line-height: 28px;
    font-variant-numeric: tabular-nums;
  }

  &__segment-note,
  &__muted {
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    font-size: 12px;
    line-height: 17px;
  }

  &__segment-note,
  &__cut {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__widget {
    position: relative;
    min-width: 0;
    padding: 0 !important;
    overflow: hidden;
  }

  // ―――――――― Toolbar ――――――――
  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding: 10px 14px;
    border-block-end: 1px solid var(--sd-modern-border);
  }

  &__grow {
    flex: 1;
  }

  &__caption {
    color: var(--sd-modern-muted);
    font-size: 10px;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }

  &__select {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 36px;
    color: rgb(var(--v-theme-on-surface));

    select {
      height: 36px;
      padding-inline: 8px 26px;
      color: inherit;
      font: inherit;
      font-size: 13px;
      background: transparent
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2364666b' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")
        no-repeat right 6px center;
      border: 0;
      border-radius: 10px;
      appearance: none;
      cursor: pointer;

      &:hover {
        background-color: rgba(var(--v-theme-on-surface), 0.05);
      }

      &:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
      }

      &:disabled {
        cursor: default;
        opacity: 0.6;
      }
    }
  }

  &__menu-button {
    gap: 8px;
    padding-inline: 10px 8px;
    font: inherit;
    font-size: 13px;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;

    &:hover,
    &[aria-expanded="true"] {
      background: rgba(var(--v-theme-on-surface), 0.05);
    }

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
    }

    .v-icon {
      color: var(--sd-modern-muted);
    }
  }

  &__menu-value {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__option-icon {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    background: rgba(var(--v-theme-on-surface), 0.05);
    border-radius: 7px;
  }

  &__search {
    display: flex;
    flex: 0 1 300px;
    align-items: center;
    gap: 8px;
    min-width: 200px;
    height: 36px;
    padding-inline: 6px;
    color: var(--sd-modern-muted);
    border-radius: 10px;

    &:focus-within {
      box-shadow: inset 0 0 0 1px var(--sd-modern-border);
    }

    input {
      flex: 1;
      min-width: 0;
      color: rgb(var(--v-theme-on-surface));
      font: inherit;
      font-size: 13px;
      background: transparent;
      border: 0;
      outline: 0;
    }
  }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border-block-end: 1px solid var(--sd-modern-border);
  }

  &__chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    height: 26px;
    padding-inline: 10px 4px;
    font-size: 12px;
    background: rgba(var(--v-theme-on-surface), 0.06);
    border-radius: 8px;

    bdi {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    button {
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      padding: 0;
      color: var(--sd-modern-muted);
      background: transparent;
      border: 0;
      border-radius: 6px;
      cursor: pointer;

      &:hover {
        background: rgba(var(--v-theme-on-surface), 0.08);
      }
    }
  }

  // ―――――――― Rows: fixed columns, compact height, never stretched by long text ――――――――
  &__table {
    position: relative;
    container-type: inline-size;
  }

  &__row {
    display: grid;
    grid-template-columns:
      minmax(150px, 1.15fr) minmax(150px, 1.35fr) minmax(140px, 1.2fr) minmax(120px, 1fr)
      minmax(96px, 0.8fr) minmax(96px, 0.8fr) minmax(112px, 0.9fr) 112px;
    column-gap: 16px;
    align-items: center;
    min-height: 68px;
    padding: 10px 18px;
    overflow-wrap: anywhere;
    border-block-end: 1px solid var(--sd-modern-border);
    transition: background-color 0.15s ease;

    &:last-child {
      border-block-end: 0;
    }

    &:not(.b-shipments__row--head):hover,
    &--open {
      background: rgba(var(--v-theme-on-surface), 0.025);
    }

    &--head {
      min-height: 0;
      padding-block: 9px;
      color: var(--sd-modern-muted);
      font-size: 10px;
      line-height: 15px;
      letter-spacing: 0.65px;
      text-transform: uppercase;
    }
  }

  &__cell {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    min-width: 0;
    font-size: 13px;
    line-height: 19px;
  }

  &__cell-label {
    display: none;
  }

  &__order {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  &__thumbs {
    flex: none;
  }

  &__stack {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }

  &__order-code {
    width: fit-content;
    max-width: 100%;
    padding: 0;
    overflow: hidden;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-weight: 600;
    text-align: start;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: transparent;
    border: 0;
    cursor: pointer;

    &:hover {
      color: rgb(var(--v-theme-primary));
    }

    &:focus-visible {
      border-radius: 4px;
      outline: 2px solid rgb(var(--v-theme-primary));
    }
  }

  &__line {
    min-width: 0;
    font-weight: 500;
  }

  &__place {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
    cursor: default;

    .fi {
      flex: none;
      border-radius: 2px;
    }

    .b-shipments__cut {
      flex: 1 1 0;
    }
  }

  &__identity {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  &__logo {
    flex: none;
    border: 1px solid var(--sd-modern-border);
  }

  &__placeholder {
    display: grid;
    flex: none;
    place-items: center;
    width: 28px;
    height: 28px;
    color: var(--sd-modern-muted);
    background: rgba(var(--v-theme-on-surface), 0.05);
    border-radius: 8px;
  }

  &__reference {
    width: fit-content;
    max-width: 100%;
    padding: 0;
    color: rgb(var(--v-theme-on-surface));
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    text-align: start;
    background: transparent;
    border: 0;
    cursor: copy;

    &:focus-visible {
      border-radius: 4px;
      outline: 2px solid rgb(var(--v-theme-primary));
    }
  }

  &__num {
    font-variant-numeric: tabular-nums;
  }

  &__status-button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    width: fit-content;
    max-width: 100%;
    min-height: 28px;
    margin-inline-start: -8px;
    padding-inline: 8px 4px;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    background: transparent;
    border: 0;
    border-radius: 8px;
    cursor: pointer;

    &:hover,
    &[aria-expanded="true"] {
      background: rgba(var(--v-theme-on-surface), 0.06);
    }

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
    }

    &:disabled {
      cursor: default;
      opacity: 0.6;
    }

    .v-icon {
      color: var(--sd-modern-muted);
    }
  }

  &__status .sd-modern-status--plain {
    font-size: 13px;
    font-weight: 500;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: 2px;
  }

  &__action-slot {
    flex: none;
    width: 36px;
  }

  &__address {
    margin: 4px 0 0;
  }

  &__empty {
    padding-block: 32px;
  }

  &__footer {
    border-block-start: 1px solid var(--sd-modern-border);
  }

  // The eight tracks need 976px, plus seven 16px gaps and 36px of row padding.
  @container (max-width: 1124px) {
    &__row {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px 16px;
      align-items: start;
      padding-block: 14px;

      &--head {
        display: none;
      }
    }

    &__action-slot {
      display: none;
    }

    &__cell-label {
      display: block;
      margin-block-end: 2px;
      color: var(--sd-modern-muted);
      font-size: 10px;
      line-height: 15px;
      letter-spacing: 0.65px;
      text-transform: uppercase;
    }
  }

  @container (max-width: 760px) {
    &__row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    &__order,
    &__recipient,
    &__actions {
      grid-column: span 2;
    }

    &__actions {
      justify-content: flex-start;
    }
  }
}

@media (max-width: 760px) {
  .b-shipments {
    &__strip {
      grid-template-columns: repeat(5, minmax(116px, 1fr));
      overflow-x: auto;
      scrollbar-width: none;
    }

    &__search {
      flex: 1 1 100%;
      order: 3;
    }

    &__grow {
      display: none;
    }
  }
}

@media (pointer: coarse) {
  .b-shipments {
    &__reference,
    &__order-code,
    &__status-button {
      min-height: 44px;
    }
  }
}

.b-transportation-service-orders__order-identity {
  display: contents;
}

.b-transportation-service-orders__status-summary {
  display: contents;
}

.b-transportation-service-orders--modern {
  min-width: 0;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;

  .sd-modern-button {
    --v-btn-height: 36px;
    min-height: 36px;
    padding: 7px 12px;
    font-size: 12px;
  }

  .b-transportation-service-orders__receiver {
    width: 100%;
    overflow-wrap: anywhere;

    b {
      font-size: 12px;
      font-weight: 500;
    }
  }

  .b-transportation-service-orders__recipient-help {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    vertical-align: middle;
    background: transparent;
    border: 0;
    border-radius: 50%;
    cursor: help;

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }

    @media (pointer: coarse) {
      width: 44px;
      height: 44px;
    }
  }

  .b-transportation-service-orders__recipient-icon {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    color: #000;
    background: #fff;
    border: 1px solid #d6d6d6;
    border-radius: 50%;
  }

  .b-transportation-service-orders__secondary,
  small {
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 1.5;
  }

  .b-transportation-service-orders__phone {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin-block-start: 4px;
  }

  .b-transportation-service-orders__copy {
    padding: 4px 0;
    color: inherit;
    font: inherit;
    background: transparent;
    border: 0;
    text-align: start;
  }

  .b-transportation-service-orders__order {
    flex-direction: column;
    align-items: flex-start !important;
    gap: 4px;
    min-width: 0;

    :deep(.circles-container) {
      max-width: 100%;
      padding: 2px 0 !important;
    }

    :deep(.sd-modern-button) {
      padding-inline: 4px;
      min-height: 28px;
      height: auto;
      max-width: 100%;
    }
  }

  .b-transportation-service-orders__order--service {
    .b-transportation-service-orders__order-identity {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-inline-size: 0;
      max-inline-size: 100%;
    }

    :deep(.v-btn__content) {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }

  .b-transportation-service-orders__reference {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 5px;
    max-width: 100%;
    padding: 0 4px;
    overflow-wrap: anywhere;
    font: inherit;
    font-size: 11px;
    line-height: 18px;
    color: var(--sd-modern-muted);
    text-align: start;
    background: transparent;
    border: 0;

    bdi {
      min-inline-size: 0;
    }
  }

  .b-transportation-service-orders__empty {
    min-height: 295px;
    padding: 34px 18px;
    align-content: center;
    gap: 10px;
    > .v-icon {
      width: 37px;
      height: 37px;
      font-size: 37px;
      margin-block-end: 6px;
    }
    h2 {
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
    p {
      max-width: 410px;
      margin-inline: auto;
      font-size: 13px;
      line-height: 21px;
    }
  }

  .b-transportation-service-orders__price {
    min-width: 0;
    max-width: 100%;
    overflow-wrap: anywhere;

    :deep(.u--price) {
      font-size: 12px;
      font-weight: 400;
    }
  }

  .b-transportation-service-orders__rate :deep(b) {
    font-size: 12px;
    font-weight: 500;
  }

  .b-transportation-service-orders__date {
    min-width: 0;
  }

  .b-transportation-service-orders__status {
    min-width: 0;
    display: grid;
    justify-items: start;
    gap: 4px;

    > div,
    .b-transportation-service-orders__status-summary > div {
      max-width: 100%;
    }

    .v-divider {
      display: none;
    }

    .sd-modern-status__dot {
      margin-inline-end: 6px;
    }
  }

  .b-transportation-service-orders__footer {
    padding: 12px 17px;
  }

  .b-transportation-service-orders__error {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin: 18px;
  }

  .b-transportation-service-orders__toolbar {
    justify-content: space-between;
    flex-wrap: wrap;
    padding: 12px 17px;
  }

  .b-transportation-service-orders__sort {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    font-size: 13px;

    label {
      color: var(--sd-modern-muted);
    }

    select {
      min-height: 36px;
      max-width: 160px;
      padding-inline: 0 8px;
      font: inherit;
      color: inherit;
      background: transparent;
      border: 0;
      appearance: auto;
    }

    option {
      background: rgb(var(--v-theme-surface));
      color: rgb(var(--v-theme-on-surface));
    }
  }

  .b-transportation-service-orders__stack {
    display: grid;
    gap: 8px;
    min-width: 0;
  }

  .b-transportation-service-orders__identity,
  .b-transportation-service-orders__payment {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .b-transportation-service-orders__destination-actions,
  .b-transportation-service-orders__row-actions,
  .b-transportation-service-orders__detail-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
    margin-block-start: 5px;
  }

  .b-transportation-service-orders__receiver > .mt-1 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .b-transportation-service-orders__date-button {
    padding: 0;
    color: inherit;
    font: inherit;
    text-align: start;
    font-variant-numeric: tabular-nums;
    background: transparent;
    border: 0;
  }

  .b-transportation-service-orders__details-row > td {
    padding: 0 !important;
  }

  .b-transportation-service-orders__details {
    display: grid;
    grid-template-columns: 1.2fr 1fr 1fr;
    gap: 22px;
    padding: 19px 17px;
    background: var(--sd-modern-inset);
    overflow-wrap: anywhere;

    > section {
      min-width: 0;
    }

    > section + section {
      border-inline-start: 1px solid var(--sd-modern-border);
      padding-inline-start: 22px;
    }

    p {
      margin-block-end: 7px;
    }

    .sd-modern-eyebrow {
      margin-block-end: 10px;
    }
  }

  .b-transportation-service-orders__facts {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr);
    gap: 8px 12px;
    margin: 0;

    dt {
      color: var(--sd-modern-muted);
      font-size: 11px;
    }

    dd {
      margin: 0;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    small {
      display: block;
    }
  }

  .b-transportation-service-orders__detail-rate {
    margin-block-start: 15px;

    :deep(b) {
      font-size: 12px;
      font-weight: 500;
    }

    :deep(.u--price) {
      font-size: 12px;
      font-weight: 400;
    }
  }

  :deep(.v-table__wrapper > table) {
    table-layout: fixed;
    width: 100%;

    > tbody > tr > td {
      padding-inline: 13px;
      vertical-align: top;
      overflow-wrap: anywhere;
    }

    > thead > tr > th {
      padding-inline: 13px;
    }
  }

  :deep(.v-data-table__tr--mobile) {
    .b-transportation-service-orders__receiver,
    .b-transportation-service-orders__price,
    .b-transportation-service-orders__order,
    .b-transportation-service-orders__date,
    .b-transportation-service-orders__status {
      min-width: 0;
      width: auto;
      max-width: 100%;
    }

    .sd-modern-button {
      max-inline-size: 100%;

      .v-btn__content {
        white-space: normal;
      }
    }
  }
}

.b-transportation-service-orders--modern.b-transportation-service-orders--service {
  .b-transportation-service-orders__date-button {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 6px;
  }

  .b-transportation-service-orders__shipment-method {
    margin-block-start: 2px;
    font-size: 11px;
    line-height: 1.4;
    overflow-wrap: anywhere;

    > div + div {
      color: var(--sd-modern-muted);
    }
  }

  .b-transportation-service-orders__status {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
    gap: 4px 8px;
  }

  .b-transportation-service-orders__status-summary {
    display: grid;
    justify-items: start;
    gap: 2px;
    min-width: 0;
  }

  .b-transportation-service-orders__row-actions {
    justify-self: end;
    justify-content: flex-end;
    margin-block-start: 0;
  }
}

@media (min-width: 901px) {
  .b-transportation-service-orders--modern.b-transportation-service-orders--service {
    :deep(.sd-modern-data-table .v-table__wrapper > table > tbody > tr:not(.v-data-table-rows-loading, .b-transportation-service-orders__details-row) > td) {
      padding-block: 4px !important;
      vertical-align: middle;
    }

    .b-transportation-service-orders__order--service {
      gap: 2px;
    }

    .b-transportation-service-orders__receiver {
      padding-block: 0 !important;

      > .mt-1 {
        margin-block-start: 1px !important;
      }
    }

    .b-transportation-service-orders__destination-actions {
      margin-block-start: 4px;
    }
  }
}

@media (min-width: 901px) and (pointer: fine) {
  .b-transportation-service-orders--modern.b-transportation-service-orders--service {
    .b-transportation-service-orders__destination-actions :deep(.sd-modern-button) {
      --v-btn-height: 24px;
      min-height: 24px;
      padding: 2px 8px;
    }
  }
}

@media (901px <= width <= 1050px) {
  .b-transportation-service-orders--modern.b-transportation-service-orders--service {
    .b-transportation-service-orders__status {
      grid-template-columns: minmax(0, 1fr);
      justify-items: stretch;
    }
  }
}

@media (max-width: 900px) {
  .b-transportation-service-orders--modern {
    :deep(.v-table__wrapper > table),
    :deep(.v-table__wrapper > table > tbody) {
      display: block;
      width: 100%;
    }

    :deep(.v-data-table__tr--mobile) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 15px 12px;
      padding: 17px 13px;
      border-block-end: 1px solid var(--sd-modern-border);

      > td {
        display: block;
        width: auto !important;
        max-width: 100%;
        padding: 0 !important;
        border: 0 !important;
        min-width: 0;
        text-align: start !important;
      }

      > td:first-child,
      > td:nth-child(2),
      > td:last-child {
        grid-column: 1 / -1;
      }

      .v-data-table__td-value {
        min-width: 0;
        width: 100%;
        margin-block-start: 6px;
        text-align: start;
      }
    }

    .b-transportation-service-orders__details-row,
    .b-transportation-service-orders__details-row > td {
      display: block;
      width: 100%;
      height: auto !important;
    }

    .b-transportation-service-orders__details {
      grid-template-columns: 1fr;
      gap: 17px;

      > section + section {
        padding-inline-start: 0;
        padding-block-start: 15px;
        border-inline-start: 0;
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }

    .b-transportation-service-orders__receiver > .mt-1 {
      display: block;
      overflow: visible;
    }

    .b-transportation-service-orders__order:not(.b-transportation-service-orders__order--service) {
      flex-direction: row;
      gap: 10px;
    }

    .b-transportation-service-orders__status {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
  }

  .b-transportation-service-orders--modern.b-transportation-service-orders--service {
    :deep(.sd-modern-data-table .v-data-table__tr--mobile) {
      gap: 11px 12px;
      padding-block: 13px;
    }

    :deep(.sd-modern-data-table .v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td) {
      height: auto;
      min-height: 0;
      padding: 0 !important;
    }

    .b-transportation-service-orders__order--service {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center !important;
      gap: 3px 8px;
    }

    .b-transportation-service-orders__receiver {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 3px 8px;

      > .mt-1 {
        margin-block-start: 0 !important;
      }
    }
  }
}

.b-transportation-service-orders__status-menu {
  :deep(.v-list-item-title) {
    font-family: inherit;
    font-size: 12px;
    font-weight: 400;
    line-height: 1.5;
  }
}

@media (max-width: 600px), (pointer: coarse) {
  .b-transportation-service-orders--modern {
    .sd-modern-button {
      --v-btn-height: 44px;
      min-height: 44px;
    }

    .b-transportation-service-orders__copy {
      min-height: 44px;
    }

    .b-transportation-service-orders__order :deep(.sd-modern-button) {
      min-height: 44px;
    }

    .b-transportation-service-orders__sort select,
    .b-transportation-service-orders__date-button {
      min-height: 44px;
    }

    .b-transportation-service-orders__sort select {
      font-size: 16px;
    }

    .b-transportation-service-orders__sort {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 44px;
      gap: 8px 12px;
      width: 100%;

      label {
        grid-column: 1 / -1;
      }

      select {
        min-width: 0;
        max-width: none;
        width: 100%;
      }
    }
  }

  .b-transportation-service-orders--modern.b-transportation-service-orders--service {
    .b-transportation-service-orders__sort {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 10px;

      select {
        flex: 1 1 auto;
        width: auto;
      }
    }

    .b-transportation-service-orders__reference {
      min-height: 44px;
    }
  }
}
</style>
