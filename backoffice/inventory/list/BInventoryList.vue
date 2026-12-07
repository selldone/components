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
    v-bind="$attrs"
    class="b-inventory-list s-table-loading text-start"
    :class="{ 'b-inventory-list--modern': modern, 'b-inventory-list--wholesale': wholesaleLayout, 'b-inventory-list--stock': stockLayout }"
    :aria-busy="busy_fetch"
    @dragover="dragover"
  >
    <b-list-loading-state v-if="busy_fetch && items?.length" kind="product" compact class="sd-modern-list-refresh" />

    <!---------------------------- Filter ----------------------->

    <!-- ▀▀▀▀▀▀▀▀▀ 📦 Stock layout toolbar (Logistic › Inventory, POS) ▀▀▀▀▀▀▀▀▀ -->
    <div v-if="stockLayout" class="sd-modern-list-toolbar b-inventory-list__stock-toolbar">
      <h2 class="b-inventory-list__heading">
        {{ stockFilter ? $t(`inventory_list.stock.level_title.${stockFilter}`) : $t('inventory_list.stock.all_products') }}
        <span class="b-inventory-list__count">{{ fetch_error || (busy_fetch && !items.length) ? '—' : $t('inventory_list.stock.product_count', { count: totalItems }, totalItems) }}</span>
      </h2>
      <template v-if="bulkActions">
        <v-btn class="sd-modern-button sd-modern-button--compact sd-modern-button--quiet" variant="text" @click="showBulkPrice">
          <b-inventory-list-icon name="wand-sparkles" />{{ $t('inventory_list.bulk_price_short') }}
        </v-btn>
        <v-btn class="sd-modern-button sd-modern-button--compact sd-modern-button--quiet" variant="text" @click="showBulkDiscount">
          <b-inventory-list-icon name="tag" />{{ $t('inventory_list.bulk_discount_short') }}
        </v-btn>
      </template>
      <b-inventory-filter v-model="filters" :shop="shop" class="b-inventory-list__filter" modern dense variant="plain" @change="onFilterChange" />
      <v-select
        v-model="variant_mode"
        :items="variantModeItems"
        class="b-inventory-list__variant-mode"
        variant="plain"
        density="compact"
        hide-details
        single-line
        :prefix="$t('inventory_list.stock.variants') + ':'"
        :aria-label="$t('inventory_list.stock.variants')"
        :menu-props="{ contentClass: 'sd-modern-select-menu text-start' }"
      />
      <button
        v-if="stockFilter"
        type="button"
        class="b-inventory-list__chip"
        :aria-label="$t('inventory_list.stock.clear_level', { level: $t(`inventory_list.stock.level_title.${stockFilter}`) })"
        @click="$emit('update:stockFilter', null)"
      >
        <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + levelTone(stockFilter)" aria-hidden="true"></span>
        {{ $t(`inventory_list.stock.level_title.${stockFilter}`) }}
        <v-icon size="14" aria-hidden="true">close</v-icon>
      </button>
      <v-spacer />
      <s-storefront-search-box
        ref="inventory_search"
        dense
        :dark="$vuetify.theme.current.dark"
        :label="$t('inventory_list.search_input')"
        :placeholder="$t('inventory_list.stock.search')"
        is-admin
        persistent-placeholder
        background-color="transparent"
        block
        class="b-inventory-list__search"
        expand-input
        variant="plain"
        single-line
        @onClear="onClear()"
        @onSearch="(event) => onSearch(event)"
      >
        <template #prepend-inner><b-inventory-list-icon name="search" /></template>
        <template #append-inner>
          <v-btn class="b-inventory-list__scan" icon variant="text" :aria-label="$t('inventory_list.scan_product')" @click.stop="$refs.inventory_search.showQRScanner()">
            <b-inventory-list-icon name="scan-line" />
            <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('inventory_list.scan_product') }}</v-tooltip>
          </v-btn>
        </template>
      </s-storefront-search-box>
    </div>

    <v-row v-else no-gutters :class="{ 'b-inventory-list__toolbar': modern, 'sd-modern-list-toolbar': wholesaleLayout }">
      <v-btn :icon="!modern" :class="{ 'sd-modern-button sd-modern-button--compact sd-modern-button--quiet': modern }" variant="text" @click="showBulkPrice">
        <v-icon v-if="wholesaleLayout" start size="18" aria-hidden="true">auto_fix_high</v-icon>
        <b-inventory-list-icon v-else-if="modern" name="wand-sparkles" />
        <v-icon v-else size="small">auto_fix_high</v-icon>
        <template v-if="modern">{{ $t('inventory_list.bulk_price_short') }}</template>

        <v-tooltip
          v-if="!modern"
          :text="$t('inventory_list.bulk_price')"
          activator="parent"
          :location="modern ? 'top' : 'bottom'"
          :content-class="modern ? 'sd-modern-tooltip' : undefined"
        ></v-tooltip>
      </v-btn>

      <v-btn :icon="!modern" :class="{ 'sd-modern-button sd-modern-button--compact sd-modern-button--quiet': modern }" variant="text" @click="showBulkDiscount">
        <v-icon v-if="wholesaleLayout" start size="18" aria-hidden="true">local_offer</v-icon>
        <b-inventory-list-icon v-else-if="modern" name="tag" />
        <v-icon v-else size="small">local_offer</v-icon>
        <template v-if="modern">{{ $t('inventory_list.bulk_discount_short') }}</template>
        <v-tooltip
          v-if="!modern"
          :text="$t('inventory_list.bulk_discount')"
          activator="parent"
          :location="modern ? 'top' : 'bottom'"
          :content-class="modern ? 'sd-modern-tooltip' : undefined"
        ></v-tooltip>
      </v-btn>

      <v-divider v-if="!wholesaleLayout" class="my-0 mx-2" vertical></v-divider>

      <v-select v-if="wholesaleLayout" v-model="group_mode" :items="groupItems" class="b-inventory-list__group-select" variant="plain" hide-details single-line :aria-label="$t('inventory_list.grouped')" :menu-props="{contentClass:'sd-modern-select-menu text-start'}" />
      <v-btn v-else :icon="!modern" :class="{ 'sd-modern-button sd-modern-button--compact sd-modern-button--quiet': modern }" variant="text" @click="toggleGroup()">
        <b-inventory-list-icon v-if="modern" name="layers-2" />
        <v-icon v-else
          >{{
            group_mode === "auto"
              ? "flash_auto"
              : group_mode
                ? "view_stream"
                : "view_day"
          }}
        </v-icon>
        <template v-if="modern">{{ $t(group_mode === 'auto' ? 'inventory_list.group_auto' : group_mode ? 'inventory_list.grouped' : 'inventory_list.expanded') }}</template>

        <v-tooltip
          v-if="!modern"
          :text="
            group_mode === 'auto'
              ? 'Auto group items'
              : group_mode
                ? 'Group'
                : 'Expanded'
          "
          activator="parent"
          location="bottom"
        ></v-tooltip>
      </v-btn>

      <v-spacer></v-spacer>

      <b-inventory-filter
        v-model="filters"
        :shop="shop"
        :class="modern ? 'b-inventory-list__filter' : 'min-width-200'"
        :modern="modern"
        :dense="modern"
        variant="plain"
        @change="onFilterChange"
      >
      </b-inventory-filter>
      <s-storefront-search-box
        ref="inventory_search"
        :dense="modern"
        :dark="modern && $vuetify.theme.current.dark"
        :label="$t('inventory_list.search_input')"
        :placeholder="modern ? $t('inventory_list.search_inventory') : undefined"
        is-admin
        persistent-placeholder
        background-color="transparent"
        block
        :class="modern ? 'b-inventory-list__search' : 'search-inline mx-2 max-width-field min-width-250 flex-grow-1'"
        expand-input
        variant="plain"
        @onClear="onClear()"
        @onSearch="(event) => onSearch(event)"
        single-line
      >
        <template v-if="modern" v-slot:prepend-inner>
          <v-icon v-if="wholesaleLayout" size="18" aria-hidden="true">search</v-icon>
          <b-inventory-list-icon v-else name="search" />
        </template>
        <template v-if="modern" v-slot:append-inner>
          <v-btn
            class="b-inventory-list__scan"
            :class="{ 'sd-modern-icon-button': wholesaleLayout }"
            icon
            variant="text"
            :aria-label="$t('inventory_list.scan_product')"
            @click.stop="$refs.inventory_search.showQRScanner()"
          >
            <v-icon v-if="wholesaleLayout" size="16" aria-hidden="true">qr_code_scanner</v-icon>
            <b-inventory-list-icon v-else name="scan-line" />
            <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('inventory_list.scan_product') }}</v-tooltip>
          </v-btn>
        </template>
      </s-storefront-search-box>
      <v-select v-if="wholesaleLayout" v-model="flatSort" :items="sortItems" class="b-inventory-list__flat-sort" variant="plain" hide-details single-line :aria-label="$t('global.commons.sort_by')" :menu-props="{contentClass:'sd-modern-select-menu text-start'}" />
      <v-tooltip v-if="wholesaleLayout" location="top" content-class="sd-modern-tooltip text-start">
        <template #activator="{props}"><v-btn v-bind="props" icon variant="text" class="sd-modern-icon-button b-inventory-list__reverse" :aria-label="$t('inventory_list.modern.reverse_sort')" @click="reverseSort"><v-icon size="16" aria-hidden="true">{{ sortBy[0]?.order === 'desc' ? 'south' : 'north' }}</v-icon></v-btn></template>
        {{ $t('inventory_list.modern.reverse_sort') }}
      </v-tooltip>
    </v-row>
    <div v-if="wholesaleLayout" class="b-inventory-list__scope">
      <span>{{ $t('inventory_list.modern.display_currency', { currency: displayCurrency().code }) }}</span>
      <v-tooltip location="top" content-class="sd-modern-tooltip text-start" open-on-click :persistent="false">
        <template #activator="{props}"><v-btn v-bind="props" icon variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('inventory_list.modern.display_currency_help')"><v-icon size="13">info_outline</v-icon></v-btn></template>
        {{ $t('inventory_list.modern.display_currency_help') }}
      </v-tooltip>
      <v-tooltip location="top" content-class="sd-modern-tooltip text-start" open-on-click :persistent="false">
        <template #activator="{props}"><v-btn v-bind="props" icon variant="text" class="sd-modern-icon-button sd-modern-info-button" :aria-label="$t('inventory_list.modern.bulk_scope_help')"><v-icon size="13">info_outline</v-icon></v-btn></template>
        {{ $t('inventory_list.modern.bulk_scope_help') }}
      </v-tooltip>
      <v-btn :to="{name:'InventoryImporter'}" class="sd-modern-button sd-modern-button--inline b-inventory-list__import" variant="text"><v-icon start size="16">upload_file</v-icon>{{ $t('inventory_list.modern.import_file') }}</v-btn>
    </div>

    <!---------------------------- List ----------------------->
    <!-- ▀▀▀▀▀▀▀▀▀ 📦 Stock layout: products with their variants under them ▀▀▀▀▀▀▀▀▀ -->
    <div v-if="stockLayout" class="b-inventory-list__grid" role="table" :aria-label="$t('inventory_list.stock.list_label')">
      <div class="b-inventory-list__row b-inventory-list__row--head" role="row">
        <span
          v-for="column in stockColumns"
          :key="column.key"
          role="columnheader"
          :class="['b-inventory-list__cell', 'b-inventory-list__c-' + column.key]"
          :aria-sort="column.sort ? columnSort(column.sort) : undefined"
        >
          <button v-if="column.sort" type="button" class="b-inventory-list__sort" :aria-label="$t('inventory_list.stock.sort', { column: $t(column.label) })" @click="toggleStockSort(column.sort)">
            {{ $t(column.label) }}
            <b-inventory-list-icon v-if="sortBy[0]?.key === column.sort" :name="sortBy[0].order === 'asc' ? 'arrow-up' : 'arrow-down'" class="b-inventory-list__sort-icon" />
            <b-inventory-list-icon v-else name="arrow-up-down" class="b-inventory-list__sort-icon -idle" />
          </button>
          <span v-else :class="{ 'd-sr-only': column.key === 'actions' }">{{ $t(column.label) }}</span>
        </span>
      </div>

      <div v-if="fetch_error && !busy_fetch && !items.length" class="sd-modern-empty-state" role="alert">
        <v-icon size="28">cloud_off</v-icon>
        <h3>{{ $t('inventory_list.modern.load_error') }}</h3>
        <p>{{ $t('inventory_list.modern.load_error_help') }}</p>
        <v-btn class="sd-modern-button" variant="text" @click="onRefresh">{{ $t('global.actions.retry') }}</v-btn>
      </div>
      <b-list-loading-state v-else-if="!items.length && (busy_fetch || !emptyStateLoaded)" kind="product" />
      <template v-else-if="!items.length">
        <b-list-empty-state v-if="search" kind="product" :title="$t('inventory_list.stock.no_results.title', { search })" :description="$t('inventory_list.stock.no_results.description')">
          <v-btn class="sd-modern-button" variant="outlined" @click="clearSearch">{{ $t('inventory_list.stock.no_results.clear') }}</v-btn>
        </b-list-empty-state>
        <b-list-empty-state v-else-if="stockFilter" kind="product" :title="$t(`inventory_list.stock.no_level.${stockFilter}`)" :description="$t('inventory_list.stock.no_level.description')">
          <v-btn class="sd-modern-button" variant="outlined" @click="$emit('update:stockFilter', null)">{{ $t('inventory_list.stock.no_level.show_all') }}</v-btn>
        </b-list-empty-state>
        <b-list-empty-state
          v-else-if="filters.length || totalItems > 0"
          kind="product"
          :title="$t(totalItems > 0 ? 'dashboard_empty_state.empty_page.title' : 'dashboard_empty_state.no_results.title')"
          :description="$t(totalItems > 0 ? 'dashboard_empty_state.empty_page.description' : 'dashboard_empty_state.no_results.description')"
        />
        <b-list-empty-state v-else kind="product" class="b-inventory-list__empty" :title="$t('inventory_list.stock.empty.title')" :description="$t('inventory_list.stock.empty.description')">
          <ol class="b-inventory-list__steps">
            <li v-for="(step, index) in ['add', 'import']" :key="step">
              <span class="b-inventory-list__step-number" aria-hidden="true">{{ index + 1 }}</span>
              <span>
                <strong>{{ $t(`inventory_list.stock.empty.step_${step}`) }}</strong>
                <span>{{ $t(`inventory_list.stock.empty.step_${step}_note`) }}</span>
              </span>
            </li>
          </ol>
          <v-btn :to="{ name: 'BPageShopProductsList' }" class="sd-modern-button sd-modern-button--primary" color="primary" variant="elevated">
            <v-icon start size="18" aria-hidden="true">add</v-icon>{{ $t('inventory_list.stock.empty.add') }}
          </v-btn>
          <v-btn :to="{ name: 'InventoryImporter' }" class="sd-modern-button" variant="outlined">
            <v-icon start size="17" aria-hidden="true">upload</v-icon>{{ $t('inventory_list.stock.empty.import') }}
          </v-btn>
        </b-list-empty-state>
      </template>

      <template v-else>
        <div v-for="group in stockGroups" :key="group.key" class="b-inventory-list__group" role="rowgroup">
          <!-- Product with variants: one header row, its variants below. -->
          <div v-if="group.variants && variant_mode === 'under'" class="b-inventory-list__row b-inventory-list__row--product" role="row" :data-key="'P-' + group.key">
            <div class="b-inventory-list__cell b-inventory-list__c-product" role="cell">
              <router-link class="b-inventory-list__thumb" :to="{ name: 'BPageProductDashboard', params: { product_id: group.product.id } }" :aria-label="`${$t('inventory_list.open_product')} · ${group.product.title}`">
                <v-img :src="getShopImagePath(group.product.icon, IMAGE_SIZE_SMALL) || getProductTypeImage(group.product.type)" alt="" cover />
              </router-link>
              <span class="b-inventory-list__identity">
                <span class="b-inventory-list__name" :title="group.product.title">{{ group.product.title }}</span>
                <span class="b-inventory-list__meta">
                  <span class="b-inventory-list__code"><bdi v-copy>P-{{ group.product.id }}</bdi> · {{ $t('inventory_list.stock.variant_count', { count: group.rows.length }, group.rows.length) }}<template v-if="group.product.title_en"> · <span class="b-inventory-list__sub" :title="group.product.title_en">{{ group.product.title_en }}</span></template></span>
                  <button v-if="group.partial" type="button" class="b-inventory-list__show-all" @click="expanded_products[group.key] = true">
                    {{ $t('inventory_list.stock.show_all', { count: group.rows.length }) }}
                  </button>
                </span>
              </span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-ids" :class="{ '-empty': !group.product.sku && !group.product.mpn }" role="cell">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.ids') }}</span>
              <span v-if="group.product.sku" v-copy class="b-inventory-list__identifier" dir="ltr">{{ group.product.sku }}</span>
              <span v-if="group.product.mpn" v-copy class="b-inventory-list__identifier b-inventory-list__muted" dir="ltr">{{ group.product.mpn }}</span>
              <span v-if="!group.product.sku && !group.product.mpn" class="b-inventory-list__muted">—</span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-status" role="cell">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.status') }}</span>
              <span class="b-inventory-list__status"><span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + statusTone(group.product)"></span>{{ statusLabel(group.product) }}</span>
              <span v-if="group.product.original" class="b-inventory-list__original"><v-icon size="13" color="success" class="no-inv" aria-hidden="true">check</v-icon>{{ $t('inventory_list.table.original') }}</span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-stock" :class="{ '-empty': !stockFilter }" role="cell">
              <template v-if="stockFilter">
                <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.stock') }}</span>
                <span class="b-inventory-list__level"><span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + levelTone(stockFilter)"></span>{{ $t(`inventory_list.stock.matching.${stockFilter}`, { count: group.matching, total: group.rows.length }) }}</span>
              </template>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-price" role="cell">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.price') }}</span>
              <span class="b-inventory-list__muted b-inventory-list__range" dir="ltr">
                <u-price :amount="group.price.min" />
                <template v-if="group.price.max !== group.price.min"> – <u-price :amount="group.price.max" /></template>
              </span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-update -empty" role="cell">
              <span class="b-inventory-list__muted">{{ $t('inventory_list.stock.set_per_variant') }}</span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-actions" role="cell">
              <b-inventory-list-actions v-if="!IS_VENDOR_PANEL" :shop="shop" :product="group.product" />
            </div>
          </div>

          <!-- One stock count per row: a variant, or a product without variants. -->
          <div
            v-for="item in group.visible"
            :key="item.key"
            class="b-inventory-list__row"
            :class="{ 'b-inventory-list__row--variant': item.variant && variant_mode === 'under' }"
            role="row"
            :data-key="item.key"
          >
            <div class="b-inventory-list__cell b-inventory-list__c-product" role="cell">
              <template v-if="item.variant && variant_mode === 'under'">
                <span class="b-inventory-list__branch" aria-hidden="true"></span>
                <span class="b-inventory-list__meta b-inventory-list__meta--variant">
                  <variant-item-view-micro :product-variant="item.variant" class="b-inventory-list__variant" />
                  <span class="b-inventory-list__code"><bdi v-copy>V-{{ item.variant.id }}</bdi></span>
                </span>
              </template>
              <template v-else>
                <router-link class="b-inventory-list__thumb" :to="{ name: 'BPageProductDashboard', params: { product_id: item.id } }" :aria-label="`${$t('inventory_list.open_product')} · ${item.title}`">
                  <v-img :src="getShopImagePath(item.icon, IMAGE_SIZE_SMALL) || getProductTypeImage(item.type)" alt="" cover />
                </router-link>
                <span class="b-inventory-list__identity">
                  <span class="b-inventory-list__name" :title="item.title">{{ item.title }}</span>
                  <span class="b-inventory-list__meta">
                    <variant-item-view-micro v-if="item.variant" :product-variant="item.variant" class="b-inventory-list__variant" />
                    <span class="b-inventory-list__code"><bdi v-copy>{{ item.code }}</bdi><template v-if="item.title_en"> · <span class="b-inventory-list__sub" :title="item.title_en">{{ item.title_en }}</span></template></span>
                  </span>
                </span>
              </template>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-ids" :class="{ '-empty': !item.sku && !item.mpn }" role="cell">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.ids') }}</span>
              <span v-if="item.sku" v-copy class="b-inventory-list__identifier" dir="ltr">{{ item.sku }}</span>
              <span v-if="item.mpn" v-copy class="b-inventory-list__identifier b-inventory-list__muted" dir="ltr">{{ item.mpn }}</span>
              <span v-if="!item.sku && !item.mpn" class="b-inventory-list__muted">—</span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-status" :class="{ '-empty': item.variant && variant_mode === 'under' && !item.disabled }" role="cell">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.status') }}</span>
              <span v-if="item.disabled" class="b-inventory-list__status"><span class="sd-modern-status__dot sd-modern-status__dot--error"></span>{{ $t('inventory_list.stock.variant_off') }}</span>
              <template v-if="!(item.variant && variant_mode === 'under')">
                <span class="b-inventory-list__status"><span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + statusTone(item.product)"></span>{{ statusLabel(item.product) }}</span>
                <span v-if="item.original" class="b-inventory-list__original"><v-icon size="13" color="success" class="no-inv" aria-hidden="true">check</v-icon>{{ $t('inventory_list.table.original') }}</span>
              </template>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-stock" role="cell" data-column="quantity">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.stock') }}</span>
              <template v-if="isCounted(item)">
                <span class="b-inventory-list__quantity" dir="ltr">
                  {{ item.quantity }}<template v-if="isChanged(item)"><span class="b-inventory-list__muted"> → </span><span class="b-inventory-list__target">{{ stockTarget(item) }}</span></template>
                </span>
                <span v-if="item.disabled" class="b-inventory-list__level b-inventory-list__muted">{{ $t('inventory_list.stock.not_for_sale') }}</span>
                <span v-else-if="['out', 'low'].includes(stockLevel(item))" class="b-inventory-list__level"><span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + levelTone(stockLevel(item))"></span>{{ $t(`inventory_list.stock.${stockLevel(item)}`) }}</span>
              </template>
              <template v-else>
                <span class="b-inventory-list__quantity">{{ $t('inventory_list.stock.unlimited') }}</span>
                <span class="b-inventory-list__level b-inventory-list__muted">{{ $t('inventory_list.stock.unlimited_note') }}</span>
              </template>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-price" role="cell" data-column="price">
              <span class="b-inventory-list__caption" aria-hidden="true">{{ $t('inventory_list.stock.columns.price') }}</span>
              <button
                type="button"
                class="b-inventory-list__price-button"
                :class="{ '-focus': show_price_dialog && selected_item === item }"
                :aria-label="$t('inventory_list.stock.edit_price', { title: item.title })"
                @click="showEditPrice(item)"
              >
                <u-price-invalid v-if="isNaN(CalcPriceProductCurrentCurrency(shop, item, item.variant))" :currency="item.currency" />
                <u-price v-else :amount="CalcPriceProductCurrentCurrency(shop, item, item.variant)" />
                <v-icon size="13" aria-hidden="true">edit</v-icon>
              </button>
              <span v-if="priceTags(item).length" class="b-inventory-list__tags">
                <span v-if="CalcPriceProductCurrentCurrency(shop, item, item.variant) < 0" class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true"></span>{{ priceTags(item).join(' · ') }}
              </span>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-update" role="cell" data-column="change">
              <!-- ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀ -->
              <router-link v-if="is_marketplace" class="b-inventory-list__note-link" :to="{ name: IS_VENDOR_PANEL ? 'Vendor_ProductPage_Vendors' : 'BPageProductVendors', params: { product_id: item.id } }">
                {{ $t('inventory_list.stock.vendors_tab') }}<v-icon size="13" aria-hidden="true">{{ $t('icons.chevron_next') }}</v-icon>
              </router-link>
              <div v-else-if="canEditStock(item)" class="b-inventory-list__editor">
                <div class="b-inventory-list__editor-controls">
                  <span class="b-inventory-list__mode" role="group" :aria-label="$t('inventory_list.stock.mode', { title: item.title })">
                    <button type="button" :aria-pressed="item.add === true" :disabled="!!stock_busy[item.key] || busy_fetch" @click="setStockMode(item, true)">{{ $t('global.actions.add') }}</button>
                    <button type="button" :aria-pressed="item.add === false" :disabled="!!stock_busy[item.key] || busy_fetch" @click="setStockMode(item, false)">{{ $t('global.actions.set') }}</button>
                  </span>
                  <input
                    v-model.number="item.number"
                    type="number"
                    inputmode="numeric"
                    step="1"
                    :min="item.add ? -1000 : 0"
                    class="b-inventory-list__number"
                    :class="{ '-invalid': !validStock(item), '-changed': isChanged(item) }"
                    :aria-label="$t(item.add ? 'inventory_list.stock.units_to_add' : 'inventory_list.stock.new_stock', { title: item.title })"
                    :aria-invalid="!validStock(item)"
                    :disabled="!!stock_busy[item.key] || busy_fetch"
                    @input="onStockInput(item)"
                    @keydown.enter.prevent="updateProductQuantity(item)"
                  />
                  <v-btn
                    class="b-inventory-list__save sd-modern-button sd-modern-button--compact"
                    :color="isChanged(item) ? 'primary' : undefined"
                    :variant="isChanged(item) ? 'elevated' : 'tonal'"
                    :disabled="!isChanged(item) || !!stock_busy[item.key] || busy_fetch"
                    :loading="!!stock_busy[item.key]"
                    rounded="lg"
                    @click.stop="updateProductQuantity(item)"
                  >
                    {{ $t(stock_errors[item.key] ? 'global.actions.retry' : 'global.actions.save') }}
                  </v-btn>
                </div>
                <span v-if="stock_errors[item.key]" class="b-inventory-list__feedback -error" role="status"><v-icon size="13" color="error" class="no-inv" aria-hidden="true">error_outline</v-icon>{{ $t('inventory_list.stock.save_error') }}</span>
                <span v-else-if="!validStock(item)" class="b-inventory-list__feedback -error" role="status"><v-icon size="13" color="error" class="no-inv" aria-hidden="true">error_outline</v-icon>{{ $t('inventory_list.stock.invalid') }}</span>
                <span v-else-if="stock_saved[item.key] && !isChanged(item)" class="b-inventory-list__feedback -success" role="status"><v-icon size="13" color="success" class="no-inv" aria-hidden="true">check</v-icon>{{ $t('inventory_list.stock.saved') }}</span>
              </div>
              <span v-else-if="item.product?.parent_id" class="b-inventory-list__muted">{{ $t('inventory_list.stock.from_wholesaler') }}</span>
              <router-link v-else-if="item.type === ProductType.VIRTUAL.code" class="b-inventory-list__note-link" :to="{ name: 'BPageProductInventory', params: { product_id: item.id } }">
                {{ $t('inventory_list.stock.set_on_product') }}<v-icon size="13" aria-hidden="true">{{ $t('icons.chevron_next') }}</v-icon>
              </router-link>
            </div>
            <div class="b-inventory-list__cell b-inventory-list__c-actions" :class="{ '-empty': item.variant && variant_mode === 'under' }" role="cell">
              <b-inventory-list-actions v-if="!IS_VENDOR_PANEL && !(item.variant && variant_mode === 'under')" :shop="shop" :product="item.product" />
            </div>
          </div>
        </div>
      </template>

      <footer v-if="items.length" class="sd-modern-table-footer b-inventory-list__pager">
        <span class="b-inventory-list__muted">{{ $t('inventory_list.stock.page', { page, pages: Math.max(pageCount, 1), per: itemsPerPage }) }}</span>
        <v-pagination v-if="pageCount > 1" :model-value="page" :length="pageCount" class="sd-modern-pagination" :total-visible="5" rounded @update:model-value="goToPage" />
      </footer>
    </div>

    <v-data-table-server
      v-else
      :aria-busy="busy_fetch"
      :mobile="isMobile"
      :hide-default-header="wholesaleLayout && isMobile"
      :disable-sort="wholesaleLayout"
      :loading="busy_fetch"
      v-model:options="options"
      v-model:page="page"
      v-model:sort-by="sortBy"
      :group-by="is_grouped ? [{ key: 'group' }] : undefined"
      :header-props="{ sortByText: $t('global.commons.sort_by') }"
      :headers="headers"
      :items="items"
      :items-length="totalItems"
      :items-per-page="itemsPerPage"
      :loading-text="$t('global.commons.waiting_load_data')"
      :row-props="modern && is_grouped ? { class: 'b-inventory-list__child' } : undefined"
      :row-propsCC="
        (_data) => {
          return {
            class:
              'row-hover -no-pointer ' +
              (open_group === _data.item.group ||
              groups_count === 1 ||
              !is_grouped
                ? `open fadeIn`
                : 'close'),
          };
        }
      "
      class="bg-transparent"
      :class="modern ? 'sd-modern-data-table sd-modern-data-table--compact b-inventory-list__table' : 'min-height-80vh'"
      density="compact"
      hide-default-footer
      item-value="key"
    >
      <template v-if="!items?.length" #loading>
        <b-list-loading-state kind="product" />
      </template>

      <template v-if="modern && !wholesaleLayout" v-slot:header.sku="{ toggleSort, isSorted }">
        <span class="b-inventory-list__sort-pair">
          <button v-for="key in ['sku', 'mpn']" :key="key" type="button" class="b-inventory-list__sort"
            :aria-label="`${$t('global.commons.sort_by')} ${$t(`inventory_list.table.${key}`)}`"
            :aria-pressed="isSorted({ key })" @click.stop="toggleSort({ key })" @keydown.stop>
            {{ $t(`inventory_list.table.${key}`) }}
            <b-inventory-list-icon v-if="isSorted({ key })" :name="sortBy.find(sort => sort.key === key)?.order === 'asc' ? 'arrow-up' : 'arrow-down'" class="b-inventory-list__sort-icon" />
          </button>
        </span>
      </template>
      <template v-if="modern && !wholesaleLayout" v-slot:header.status="{ toggleSort, isSorted }">
        <span class="b-inventory-list__sort-pair">
          <button v-for="key in ['status', 'original']" :key="key" type="button" class="b-inventory-list__sort"
            :aria-label="`${$t('global.commons.sort_by')} ${$t(`inventory_list.table.${key}`)}`"
            :aria-pressed="isSorted({ key })" @click.stop="toggleSort({ key })" @keydown.stop>
            {{ $t(`inventory_list.table.${key}`) }}
            <b-inventory-list-icon v-if="isSorted({ key })" :name="sortBy.find(sort => sort.key === key)?.order === 'asc' ? 'arrow-up' : 'arrow-down'" class="b-inventory-list__sort-icon" />
          </button>
        </span>
      </template>
      <template v-if="modern" v-slot:item.data-table-group>
        <span class="b-inventory-list__branch" aria-hidden="true"></span>
      </template>
      <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ Empty View ▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->
      <template v-slot:no-data>
        <div v-if="fetch_error && !busy_fetch" class="sd-modern-empty-state" role="alert">
          <v-icon size="28">cloud_off</v-icon>
          <h3>{{ $t('inventory_list.modern.load_error') }}</h3>
          <p>{{ $t('inventory_list.modern.load_error_help') }}</p>
          <v-btn class="sd-modern-button" variant="text" @click="onRefresh">{{ $t('global.actions.retry') }}</v-btn>
        </div>
        <b-list-empty-state v-else-if="emptyStateLoaded && modern && !busy_fetch" kind="product"
          :title="(totalItems) > 0 ? $t('dashboard_empty_state.empty_page.title') : ($t(search || filters.length ? 'dashboard_empty_state.no_results.title' : 'dashboard_empty_state.product.title'))"
          :description="(totalItems) > 0 ? $t('dashboard_empty_state.empty_page.description') : (search || filters.length ? $t('dashboard_empty_state.no_results.description') : $t('inventory_list.subtitle'))" />
        <div v-else-if="!busy_fetch && !search" class="py-5 usn text-center fadeIn">
          <img
            :src="require('../../../assets/guides/inventory-empty.png')"
            class="m-3 op-0-3"
            style="max-height: 400px; object-fit: contain"
            width="85%"
          />
          <h2 class="text-h4 font-weight-thin">
            Manage all products in the inventory here...
          </h2>
        </div>
        <div v-else class="text-center px-3 py-5 text-muted">
          <v-icon class="me-1">sentiment_dissatisfied</v-icon>
          {{ $t("global.commons.no_data") }}
        </div>
      </template>
      <!--  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

      <!-- ===================================== Start Group ================================== -->

      <template
        v-slot:group-header="{ item, columns, toggleGroup, isGroupOpen }"
      >
        <b-inventory-list-group-header
          :columns="columns"
          :isGroupOpen="isGroupOpen"
          :isMobile="isMobile"
          :modern="modern"
          :item="item"
          :toggleGroup="toggleGroup"
        ></b-inventory-list-group-header>
      </template>

      <!-- ===================================== End Group ================================== -->

      <template v-slot:item.icon="{ item }">
        <div :class="modern ? 'b-inventory-list__image' : 'py-2'">
          <router-link
            :to="{
              name: 'BPageProductDashboard',
              params: { product_id: item.id },
            }"
          >
            <u-avatar-folder
              :size="modern ? 38 : undefined"
              is-gray
              :src="getShopImagePath(item.icon, IMAGE_SIZE_SMALL)"
              :side-image="getProductTypeImage(item.type)"
              :elevated="!modern"
            >
            </u-avatar-folder>

            <v-tooltip activator="parent" :location="modern ? 'top' : 'bottom'" :content-class="modern ? 'sd-modern-tooltip' : undefined"
              >Open product admin page.
            </v-tooltip>
          </router-link>
        </div>
      </template>

      <template v-slot:item.title="{ item }">
        <div v-if="modern" class="b-inventory-list__product">
          <router-link :to="{ name: 'BPageProductDashboard', params: { product_id: item.id } }" :aria-label="item.title" class="b-inventory-list__product-link">
            <v-avatar :size="wholesaleLayout ? 38 : isMobile ? 40 : 44" rounded="lg" class="b-inventory-list__avatar hover-scale-small">
              <v-img :src="getShopImagePath(item.icon, IMAGE_SIZE_SMALL) || getProductTypeImage(item.type)" :alt="item.title" cover>
                <template v-slot:error><v-img :src="getProductTypeImage(item.type)" :alt="item.title" /></template>
              </v-img>
            </v-avatar>
            <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('inventory_list.open_product') }}</v-tooltip>
          </router-link>
          <div class="b-inventory-list__product-copy">
            <router-link v-if="wholesaleLayout" class="b-inventory-list__product-name" :to="{name:'BPageProductDashboard',params:{product_id:item.id}}">{{ item.title }}</router-link>
            <div v-else class="b-inventory-list__product-name">{{ item.title }}</div>
            <div v-if="item.title_en" class="b-inventory-list__secondary">{{ item.title_en }}</div>
            <button v-if="wholesaleLayout" v-copy type="button" class="b-inventory-list__copy b-inventory-list__secondary" :aria-label="$t('global.actions.copy') + ' ' + item.code" @click.stop><bdi>{{ item.code }}</bdi></button>
            <variant-item-view-micro v-if="item.variant" :product-variant="item.variant" />
          </div>
        </div>
        <template v-else-if="$vuetify.display.xs">
          <div
            class="d-flex align-center pt-2 justify-space-between"
            style="min-width: 60vw"
          >
            <variant-item-view-micro
              v-if="item.variant"
              :product-variant="item.variant"
              class="flex-grow-0"
            />

            <product-status-view
              :product="item"
              class="mx-2"
            ></product-status-view>

            <u-avatar-folder
              is-gray
              :src="getShopImagePath(item.icon, IMAGE_SIZE_SMALL)"
              :side-image="getProductTypeImage(item.type)"
              class="flex-grow-0"
            >
            </u-avatar-folder>
          </div>
        </template>
        <template v-else>
          <div class="min-width-200 max-w-300 py-1">
            <div class="font-weight-bold single-line">{{ item.title }}</div>
            <div class="small single-line">{{ item.title_en }}</div>
            <variant-item-view-micro
              v-if="item.variant"
              :product-variant="item.variant"
            />
          </div>
        </template>
      </template>

      <template v-slot:item.id="{ item }">
        <div v-copy :class="modern ? 'b-inventory-list__identifier' : 'min-width-100 text-subtitle-2 py-2'" dir="ltr">
          {{ item.code }}
        </div>
      </template>

      <template v-slot:item.sku="{ item }">
        <div v-if="modern" class="b-inventory-list__identifiers" dir="ltr">
          <button v-if="wholesaleLayout && item.sku" v-copy type="button" class="b-inventory-list__copy b-inventory-list__identifier" @click.stop><bdi>{{ item.sku }}</bdi></button>
          <span v-else-if="item.sku" v-copy class="b-inventory-list__identifier">{{ item.sku }}</span>
          <span v-else class="b-inventory-list__secondary">—</span>
          <button v-if="wholesaleLayout && item.mpn" v-copy type="button" class="b-inventory-list__copy b-inventory-list__identifier b-inventory-list__secondary" @click.stop><bdi>{{ item.mpn }}</bdi></button>
          <span v-else-if="item.mpn" v-copy class="b-inventory-list__identifier b-inventory-list__secondary">{{ item.mpn }}</span>
        </div>
        <div v-else>
          <span v-copy :class="modern ? 'b-inventory-list__identifier' : 'min-width-50 text-subtitle-2 py-2'" dir="ltr">{{
            item.sku
          }}</span>
        </div>
      </template>

      <template v-slot:item.mpn="{ item }">
        <div>
          <span v-copy :class="modern ? 'b-inventory-list__identifier' : 'min-width-50 text-subtitle-2 py-2'" dir="ltr">
            {{ item.mpn }}</span
          >
        </div>
      </template>

      <template v-slot:item.original="{ item }">
        <v-icon v-if="item.original" color="success" :size="modern ? 15 : undefined" :aria-label="$t('inventory_list.table.original')"> check</v-icon>
      </template>

      <template v-slot:item.status="{ item }">
        <div v-if="modern" class="b-inventory-list__status-stack">
        <span class="b-inventory-list__status">
          <span class="sd-modern-status__dot" :class="'sd-modern-status__dot--' + statusTone(item)"></span>
          {{ $t(item.disabled ? 'inventory_list.table.close_state' : ProductStatus[item.status].name) }}
        </span>
        <span v-if="item.original" class="b-inventory-list__original">
          <v-icon size="13" color="success" class="no-inv" aria-hidden="true">check</v-icon>
          {{ $t('inventory_list.table.original') }}
        </span>
        </div>
        <product-status-view
          v-else-if="!item.disabled"
          :product="item"
        ></product-status-view>
        <v-icon v-else title="Variant is disabled!">close</v-icon>
      </template>

      <template v-slot:item.quantity="{ item }">
        <div
          v-if="
            item.type === ProductType.PHYSICAL.code ||
            item.type === ProductType.VIRTUAL.code
          "
          :class="modern ? 'b-inventory-list__stock' : 'min-width-150 font-weight-black'"
          dir="ltr"
        >
          {{ item.quantity }}
          <span
            v-if="isChanged(item)"
          >
            <i class="fas fa-caret-right mx-2" />
            <span class="highlight-value">{{
              stockTarget(item)
            }}</span>
          </span>
        </div>
        <div v-else>
          <small>{{ modern ? $t('global.commons.infinite') : 'Infinite' }}</small>
        </div>
      </template>

      <template v-slot:item.price="{ item }">
        <component
          :is="modern ? 'button' : 'div'"
          :type="modern ? 'button' : undefined"
          :aria-label="modern ? `${$t('global.actions.edit')} ${$t('global.commons.price')} · ${item.title}` : undefined"
          :class="modern ? ['b-inventory-list__price', { '-focus': show_price_dialog && selected_item === item }] : ['editable center-flex rounded-lg ma-1 price-btn px-5', { '-focus': show_price_dialog && selected_item === item }]"
          :style="modern ? undefined : { height: $vuetify.display.xs ? '42px' : '65px' }"
          @click="showEditPrice(item)"
        >
          <v-icon
            v-if="item && item.variant && item.variant.pricing"
            :title="$t('add_product.pricing.independent_price')"
            class="me-2"
            size="small"
            >local_offer
          </v-icon>
          <u-price-invalid
            v-if="
              isNaN(CalcPriceProductCurrentCurrency(shop, item, item.variant))
            "
            :currency="item.currency"
          ></u-price-invalid>
          <u-price
            v-else
            :amount="CalcPriceProductCurrentCurrency(shop, item, item.variant)"
            :medium="!modern"
          ></u-price>
          <v-icon v-if="modern" size="12" class="ms-1">edit</v-icon>
        </component>
        <extra-pricing-levels
          v-if="!is_marketplace && item.product?.extra_pricings?.length"
          :extra-pricings="itemQuantityTiers(item)"
          :inventory-quantity="item.type === ProductType.PHYSICAL.code || item.type === ProductType.VIRTUAL.code ? item.quantity : null"
          :product="item.product"
          height="12px"
        />
      </template>

      <template v-slot:item.change="{ item }">
        <!-- ▀▀▀▀▀▀▀▀▀ 🟣 Marketplace 🟣 ▀▀▀▀▀▀▀▀▀ -->
        <div v-if="is_marketplace" class="small pa-1">
          <v-icon class="me-1">info_outline</v-icon>
          Change inventory in the
          <b>
            <router-link
              :to="{
                name: IS_VENDOR_PANEL
                  ? 'Vendor_ProductPage_Vendors'
                  : 'BPageProductVendors',
                params: item ? { product_id: item.id } : undefined,
              }"
              >Vendors
            </router-link>
          </b>
          tab.
        </div>
        <!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

        <div v-else-if="canEditStock(item)" :class="modern ? 'b-inventory-list__quantity-editor' : 'p-2'">
          <u-number-input
            v-model="item.number"
            @update:model-value="delete stock_errors[item.key]"
            :disabled="!!stock_busy[item.key] || busy_fetch"
            :min="item.add ? -1000 : 0"
            :background-color="modern ? 'transparent' : '#fafafa'"
            :class="modern ? 'b-inventory-list__quantity-field' : 'max-width-field inline-block vertical-align-middle center-input strong-field min-width-300'"
            :aria-label="modern ? `${$t('global.commons.quantity')} · ${item.title}` : undefined"
            :dark="modern && $vuetify.theme.current.dark"
            flat
            hide-details
            no-padding
            rounded="lg"
            :variant="modern ? 'plain' : 'solo-filled'"
            :dense="modern || $vuetify.display.xs"
          >
            <template v-slot:prepend-inner>
              <v-btn-toggle
                v-model="item.add"
                @update:model-value="delete stock_errors[item.key]"
                :disabled="!!stock_busy[item.key] || busy_fetch"
                :class="modern ? 'b-inventory-list__quantity-mode' : 'vertical-align-middle pa-1 bg-white'"
                density="compact"
                mandatory
                rounded="lg"
                :base-color="modern ? undefined : '#efefef'"
                :style="modern ? undefined : { height: $vuetify.display.xs ? '42px' : '52px' }"
                :selected-class="modern ? 'b-inventory-list__quantity-mode-selected' : isChanged(item) ? 'elevation-1' : undefined"
                :role="modern ? 'group' : undefined"
                :aria-label="modern ? `${$t('inventory_list.table.edit')} · ${item.title}` : undefined"
              >
                <v-btn :value="true" :disabled="!!stock_busy[item.key] || busy_fetch" :aria-pressed="modern ? item.add === true : undefined" :variant="modern ? 'text' : undefined" :selected-class="modern ? undefined : 'green-flat'" size="small">
                  {{ $t("global.actions.add") }}
                </v-btn>
                <v-btn :value="false" :disabled="!!stock_busy[item.key] || busy_fetch" :aria-pressed="modern ? item.add === false : undefined" :variant="modern ? 'text' : undefined" :selected-class="modern ? undefined : 'blue-flat'" size="small">
                  {{ $t("global.actions.set") }}
                </v-btn>
              </v-btn-toggle>
            </template>

            <template v-slot:append-inner>
              <v-btn
                :class="[modern ? 'b-inventory-list__save sd-modern-button sd-modern-button--compact' : 'ms-2 me-n1 vertical-align-middle tnt', {
                  disabled: item.add
                    ? item.number === 0
                    : item.number === item.quantity,
                }]"
                :disabled="!isChanged(item) || !!stock_busy[item.key] || busy_fetch"
                :color="modern ? (isChanged(item) ? 'primary' : undefined) : isChanged(item) ? '#000' : '#999'"
                :loading="!!stock_busy[item.key]"
                :variant="modern ? (isChanged(item) ? 'elevated' : 'text') : isChanged(item) ? 'elevated' : 'plain'"
                rounded="lg"
                :min-height="modern ? (isMobile ? 44 : 32) : $vuetify.display.xs ? 36 : 52"
                @click.stop="updateProductQuantity(item)"
              >
                <v-icon v-if="wholesaleLayout" start size="14" aria-hidden="true">save</v-icon>
                {{ $t(stock_errors[item.key] ? 'global.actions.retry' : 'global.actions.save') }}
              </v-btn>
            </template>
          </u-number-input>
          <div v-if="modern" class="b-inventory-list__stock-feedback" role="status">
            <template v-if="stock_errors[item.key]"><v-icon size="13" color="error" class="no-inv">error_outline</v-icon>{{ $t('inventory_list.modern.quantity_save_error') }}</template>
            <template v-else-if="!validStock(item)"><v-icon size="13" color="error" class="no-inv">error_outline</v-icon>{{ $t('inventory_list.modern.quantity_invalid') }}</template>
          </div>
        </div>
        <div v-else>
          <small>{{ $t("inventory_list.cant_set_here") }}</small>
        </div>
      </template>

      <template v-slot:bottom>
        <div :class="{ 'sd-modern-table-footer b-inventory-list__footer': modern }">
          <span v-if="wholesaleLayout" class="b-inventory-list__secondary">{{ $t('inventory_list.modern.product_count', {count: busy_fetch || fetch_error ? '—' : totalItems}) }} · {{ $t('inventory_list.modern.row_count', {count: busy_fetch || fetch_error ? '—' : items.length}) }}</span>
          <span v-else-if="modern" class="b-inventory-list__secondary">{{ $t('global.commons.total') }}: {{ totalItems }}</span>
          <v-pagination v-model="page" :length="pageCount" :class="{ 'sd-modern-pagination': modern }" :total-visible="modern ? 5 : undefined" rounded />
        </div>
      </template>
    </v-data-table-server>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Drop Zone ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <div
      v-if="show_valid_drop || show_error_drop"
      :class="{ '-invalid-file': show_error_drop }"
      class="drop-container"
      @dragleave="dragleave"
      @drop="drop"
    >
      <div class="center-absolute p-3 text-center">
        <div>
          <v-icon class="m-2" color="#fff" size="64">topic</v-icon>
        </div>
        {{ $t(stockLayout ? "inventory_list.stock.drop" : "admin_shop.products.drop_import_message") }}
      </div>
    </div>
  </div>

  <!-- ██████████████████████ Dialog > Price ██████████████████████ -->
  <v-dialog
    v-model="show_price_dialog"
    fullscreen
    scrollable
    :persistent="editing_price_tier || (wholesaleLayout && busy_save_price)"
    transition="dialog-bottom-transition"
  >
    <v-card v-if="item_clone && show_price_dialog_pre" class="text-start" :class="{ 'sd-modern-canvas b-inventory-list__price-dialog': modern, 'b-inventory-list__price-dialog--wholesale': wholesaleLayout }">
      <v-card-title class="d-flex align-center">
        <u-avatar-folder
          :class="{ 'me-2': !wholesaleLayout }"
          :size="wholesaleLayout ? 38 : 48"
          :elevated="!wholesaleLayout"
          side-icon="shelves"
          placeholder-icon="inventory"
          :src="getShopImagePath(selected_item.icon, IMAGE_SIZE_SMALL)"
          is-gray
          :border-size="wholesaleLayout ? 0 : 8"
        >
        </u-avatar-folder>

        <div v-if="wholesaleLayout" class="b-inventory-list__price-identity">
          <h2>{{ $t('add_product.pricing.modern.dialog_title') }}</h2>
          <div class="b-inventory-list__price-context">
            <span>{{ selected_item?.product?.title }}</span>
            <span aria-hidden="true">·</span>
            <bdi>{{ selected_item.code }}</bdi>
            <variant-item-view-micro
              v-if="selected_item.variant"
              :product-variant="selected_item.variant"
            />
          </div>
        </div>
        <div v-else class="flex-grow-1 overflow-hidden">
          {{ selected_item?.product?.title }}

          <div class="small single-line">
            {{ selected_item?.product?.title_en?.limitWords(12) }}
          </div>
        </div>

        <v-btn
          class="ms-2"
          :class="{ 'sd-modern-icon-button': modern }"
          :aria-label="$t('global.actions.close')"
          :disabled="editing_price_tier || (wholesaleLayout && busy_save_price)"
          icon
          @click="show_price_dialog = false"
          variant="text"
        >
          <v-icon>close</v-icon>
          <v-tooltip v-if="modern" activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('global.actions.close') }}</v-tooltip>
        </v-btn>
      </v-card-title>

      <v-card-text class="thin-scroll">
        <b-product-edit-price
          ref="price_edit"
          :customObject="item_clone"
          :product="instanceProduct"
          :variant="selected_item?.variant"
          :instance-object="selected_item"
          :instance-original-product="instanceProduct"
          :instance-product-id="selected_item.id"
          :instance-variant-id="selected_item.variant_id"
          :instance-variant-pricing="variant_pricing"
          :is-marketplace="is_marketplace"
          :shop="shop"
          :modern="wholesaleLayout"
          :class="{ 'mt-4': !wholesaleLayout, 'sd-modern-form': modern }"
          external-action-buttons
          instance-mode
          light
          transparent
          @update:instance="onUpdatePrice"
          @tier-activity="editing_price_tier = $event"
        >
        </b-product-edit-price>
        <div v-if="wholesaleLayout" class="b-inventory-list__price-consequence"><v-icon size="18" color="warning" class="no-inv" aria-hidden="true">info_outline</v-icon><span>{{ $t('inventory_list.modern.reseller_price_consequence') }}</span></div>
      </v-card-text>
      <v-card-actions :class="{ 'sd-modern-form-actions': modern }">
        <div v-if="wholesaleLayout" class="b-inventory-list__price-actions">
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            :disabled="editing_price_tier || busy_save_price"
            @click="show_price_dialog = false"
          >
            {{ $t('global.actions.cancel') }}
          </v-btn>
          <v-btn
            class="sd-modern-button sd-modern-button--primary"
            color="primary"
            variant="elevated"
            :loading="busy_save_price"
            :disabled="editing_price_tier || busy_save_price"
            @click="savePrice"
          >
            <v-icon start size="18" aria-hidden="true">save</v-icon>
            {{ $t('global.actions.save') }}
          </v-btn>
        </div>
        <div v-else class="widget-buttons">
          <v-btn
            :size="modern ? undefined : 'x-large'"
            :class="{ 'sd-modern-button': modern }"
            :disabled="editing_price_tier"
            variant="text"
            @click="show_price_dialog = false"
          >
            <v-icon start>close</v-icon>

            {{ $t("global.actions.close") }}
          </v-btn>

          <v-btn
            :loading="busy_save_price"
            :disabled="editing_price_tier"
            color="primary"
            :size="modern ? undefined : 'x-large'"
            :class="{ 'sd-modern-button': modern }"
            variant="elevated"
            @click="savePrice"
          >
            <v-icon start>save</v-icon>
            {{ $t("global.actions.save") }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- ====================== Dialog > Bulk price action ====================== -->
  <b-inventory-bulk-price
    v-model="show_bulk_price"
    :shop="shop"
    :modern="modern"
    @update="onRefresh"
  >
  </b-inventory-bulk-price>
  <!-- ====================== Dialog > Bulk discount action ====================== -->
  <b-inventory-bulk-discount
    v-model="show_bulk_discount"
    :shop="shop"
    :modern="modern"
    @update="onRefresh"
  >
  </b-inventory-bulk-discount>
</template>

<script lang="ts">
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import UNumberInput from "../../../ui/number/input/UNumberInput.vue";
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import BProductEditPrice from "../../product/edit/price/BProductEditPrice.vue";
import ExtraPricingLevels from "../../extra-pricing/ExtraPricingLevels.vue";
import ProductStatusView from "../../../storefront/product/status/ProductStatusView.vue";
import { BusinessModel } from "@selldone/core-js/enums/shop/BusinessModel";
import { ProductStatus } from "@selldone/core-js/enums/product/ProductStatus";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BInventoryFilter from "../../inventory/filter/BInventoryFilter.vue";
import BInventoryListIcon from "./icon/BInventoryListIcon.vue";
import SStorefrontSearchBox from "../../../storefront/search/SStorefrontSearchBox.vue";
import { TemporaryDataHelper } from "../../../utils/temporary-data/TemporaryDataHelper";
import BInventoryBulkPrice from "../../inventory/bulk/price/BInventoryBulkPrice.vue";
import BInventoryBulkDiscount from "../../inventory/bulk/discount/BInventoryBulkDiscount.vue";
import BInventoryListGroupHeader from "../../inventory/list/group-header/BInventoryListGroupHeader.vue";
import BInventoryListActions from "./actions/BInventoryListActions.vue";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import UPriceInvalid from "@selldone/components-vue/ui/price/invalid/UPriceInvalid.vue";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import { CurrencyHelper } from "@selldone/core-js/helper/currency/CurrencyHelper";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

/** Highest quantity that is still "low stock"; matches the products API `stock=low` level. */
const LOW_STOCK_MAX = 5;

export default {
  name: "BInventoryList",
  mixins: [ProductMixin ],
  emits: ["summary", "update:stockFilter"],
  components: {
    BInventoryListActions,
    BListLoadingState,
    BListEmptyState,
    BInventoryListIcon,
    UPriceInvalid,
    UAvatarFolder,
    BInventoryListGroupHeader,
    BInventoryBulkDiscount,
    BInventoryBulkPrice,
    SStorefrontSearchBox,
    BInventoryFilter,
    ProductStatusView,
    BProductEditPrice,
    ExtraPricingLevels,
    VariantItemViewMicro,
    UNumberInput,
  },
  props: {
    shop: {
      required: true,
      type: Object,
    },
    onlyDropshipping: {
      default: false,
      type: Boolean,
    },
    modern: Boolean,
    // Stock layout (modern, not wholesale): the page may move bulk tools to its own header.
    bulkActions: { type: Boolean, default: true },
    // Stock level shown by the stock layout: out | low | in (products API `stock`).
    stockFilter: { type: String, default: null },
    // Request the whole-store stock summary and emit it as `summary`.
    stockSummary: Boolean,
  },
  data: function () {
    return {
      ProductType: ProductType,

      ProductStatus: ProductStatus,

      tab: "list",

      busy_fetch: false,
    emptyStateLoaded: false,
      fetch_error: false,
      fetch_id: 0,
      lifecycle_id: 0,
      stock_busy: {},
      stock_errors: {},

      products: [],

      items: [],
      filters: [],

      // ===== Product Filter =====
      filter_bundle: { count: 100 },
      search_type: null,
      search: null,

      // Pagination:
      page: 1,
      itemsPerPage: 10,
      totalItems: 0,
      options: {},
      sortBy: [{ key: null, order: "desc" }],

      open_group: [],
      //-----------------------------------------
      item_clone: null,
      show_price_dialog: false,
      show_price_dialog_pre: false,

      busy_set_price: false,
      variant_pricing: false,
      selected_item: null,
      instanceProduct: null,

      busy_save_price: false,
      editing_price_tier: false,

      //--------------------------

      show_valid_drop: false,
      show_error_drop: false,

      //--------------------------

      group_mode: "auto", // false    true    auto

      show_bulk_price: false,
      show_bulk_discount: false,

      //-------------------------- Stock layout --------------------------
      variant_mode: "under", // under: variants below their product | rows: one row each
      expanded_products: {}, // product id → show every variant while a stock level is listed
      stock_saved: {},
      summary_stale: true,
    };
  },

  computed: {
    wholesaleLayout() {
      return this.modern && this.onlyDropshipping;
    },
    // Logistic › Inventory and POS Inventory: products with their variants under them.
    stockLayout() {
      return this.modern && !this.onlyDropshipping;
    },
    variantModeItems() {
      return [
        { title: this.$t("inventory_list.stock.variants_under"), value: "under" },
        { title: this.$t("inventory_list.stock.variants_rows"), value: "rows" },
      ];
    },
    stockColumns() {
      return [
        { key: "product", label: "inventory_list.stock.columns.product", sort: "title" },
        { key: "ids", label: "inventory_list.stock.columns.ids", sort: "sku" },
        { key: "status", label: "inventory_list.stock.columns.status", sort: "status" },
        { key: "stock", label: "inventory_list.stock.columns.stock", sort: "quantity" },
        { key: "price", label: "inventory_list.stock.columns.price", sort: "price" },
        { key: "update", label: "inventory_list.stock.columns.update" },
        { key: "actions", label: "inventory_list.stock.columns.actions" },
      ];
    },
    /**
     * Rows grouped by product, in server order. While a stock level is listed,
     * a product with variants shows only its variants at that level until
     * "Show all" is picked; every variant was loaded, so nothing is refetched.
     */
    stockGroups() {
      const groups = new Map();
      for (const item of this.items) {
        if (!groups.has(item.product_id)) groups.set(item.product_id, { key: item.product_id, product: item.product, rows: [] });
        groups.get(item.product_id).rows.push(item);
      }
      return [...groups.values()].map((group) => {
        const variants = !!group.product?.product_variants?.length;
        const matching = this.stockFilter ? group.rows.filter((row) => this.stockLevel(row) === this.stockFilter) : group.rows;
        const filtered = variants && !!this.stockFilter && !this.expanded_products[group.key];
        const prices = group.rows
          .filter((row) => !row.disabled)
          .map((row) => this.CalcPriceProductCurrentCurrency(this.shop, row, row.variant))
          .filter((price) => Number.isFinite(price));
        return {
          ...group,
          variants,
          matching: matching.length,
          visible: filtered ? matching : group.rows,
          partial: filtered && matching.length < group.rows.length,
          price: { min: prices.length ? Math.min(...prices) : NaN, max: prices.length ? Math.max(...prices) : NaN },
        };
      });
    },
    groupItems() {
      return [
        {title:this.$t('inventory_list.group_auto'), value:'auto'},
        {title:this.$t('inventory_list.grouped'), value:true},
        {title:this.$t('inventory_list.expanded'), value:false},
      ];
    },
    flatSort: {
      get() { return this.sortBy[0]?.key ?? null; },
      set(key) { this.sortBy = [{key, order:this.sortBy[0]?.order || 'desc'}]; },
    },
    sortItems() {
      return [{title:this.$t('inventory_list.modern.sort_default'),value:null},
        ...['title','id','sku','mpn','status','original','quantity','price'].map(key=>({title:this.$t(key === 'price' ? 'global.commons.price' : 'inventory_list.table.' + ({title:'product',id:'code',quantity:'in_stock'}[key] || key)),value:key}))];
    },
    isMobile() {
      return this.wholesaleLayout ? this.$vuetify.display.width <= 800 : this.modern
        ? this.$vuetify.display.width < 1200
        : this.$vuetify.display.xs;
    },
    pageCount() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },

    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    is_marketplace() {
      return this.shop.model === BusinessModel.MARKETPLACE.code;
    },

    is_grouped() {
      if (this.group_mode === "auto") {
        return this.products.length > 30;
      }

      return this.group_mode; // true or false
    },

    pages() {
      if (this.pagination.rowsPerPage == null || this.items == null) return 0;

      return Math.ceil(this.items.length / this.pagination.rowsPerPage);
    },

    headers() {
      if (this.modern) {
        let columns = [
          { title: this.$t('inventory_list.table.product'), value: 'title', align: 'start', sortable: true },
          { title: this.$t('inventory_list.table.code'), value: 'id', align: 'start', sortable: true },
          { title: `${this.$t('inventory_list.table.sku')} / ${this.$t('inventory_list.table.mpn')}`, value: 'sku', align: 'start', sortable: true },
          { title: `${this.$t('inventory_list.table.status')} / ${this.$t('inventory_list.table.original')}`, value: 'status', align: 'start', sortable: true },
          { title: this.$t('inventory_list.table.in_stock'), value: 'quantity', align: 'end', sortable: true },
          { title: this.$t('global.commons.price'), value: 'price', align: 'end', sortable: true },
          { title: this.$t('inventory_list.table.edit'), value: 'change', align: 'end', sortable: false },
        ];
        // Keep native mobile sorting for the secondary values without repeating their body cells.
        if (this.wholesaleLayout) {
          const widths = {title:'28%',sku:'12%',status:'12%',quantity:'8%',price:'12%',change:'28%'};
          columns = columns.filter(column=>column.value !== 'id').map(column=>({...column,width:widths[column.value],sortable:false}));
        }
        if (this.isMobile && !this.wholesaleLayout) columns.splice(columns.length - 1, 0,
          { title: this.$t('inventory_list.table.mpn'), value: 'mpn', sortable: true, cellProps: { class: 'b-inventory-list__merged-cell' } },
          { title: this.$t('inventory_list.table.original'), value: 'original', sortable: true, cellProps: { class: 'b-inventory-list__merged-cell' } },
        );
        if (this.is_grouped) columns.unshift({ title: '', key: 'data-table-group', value: 'data-table-group', width: 44, sortable: false, cellProps: { class: 'b-inventory-list__branch-cell' } });
        return columns;
      }
      if (this.isMobile) {
        return [
          {
            title: "",
            align: "start",
            sortable: true,
            value: "title",
          },
          {
            title: this.$t("inventory_list.table.code"),
            value: "id",
            sortable: true,
          },
          {
            title: this.$t("inventory_list.table.sku"),
            align: "center",
            value: "sku",
            sortable: true,
          },
          {
            title: this.$t("inventory_list.table.mpn"),
            align: "center",
            value: "mpn",
            sortable: true,
          },

          {
            title: this.$t("inventory_list.table.in_stock"),
            align: this.modern ? "end" : "center",
            value: "quantity",
            sortable: true,
          },
          {
            title: this.$t("global.commons.price"),
            align: this.modern ? "end" : "center",
            sortable: true,
            value: "price",
          },
          {
            title: "",
            align: "center",
            value: "change",
            sortable: false,
          },
        ];
      }

      return [
        {
          title: this.$t("inventory_list.table.image"),
          align: "start",
          sortable: false,
          value: "icon",
        },
        {
          title: this.$t("inventory_list.table.product"),
          align: "start",
          sortable: true,
          value: "title",
        },
        {
          title: this.$t("inventory_list.table.code"),
          align: "start",
          value: "id",
          sortable: true,
        },
        {
          title: this.$t("inventory_list.table.sku"),
          align: "start",
          value: "sku",
          sortable: true,
        },
        {
          title: this.$t("inventory_list.table.mpn"),
          align: "start",
          value: "mpn",
          sortable: true,
        },

        {
          title: this.$t("inventory_list.table.original"),
          align: "center",
          value: "original",
          sortable: true,
        },

        {
          title: this.$t("inventory_list.table.status"),
          align: "center",
          value: "status",
          sortable: true,
        },
        {
          title: this.$t("inventory_list.table.in_stock"),
          align: this.modern ? "end" : "center",
          value: "quantity",
          sortable: true,
        },
        {
          title: this.$t("global.commons.price"),
          align: this.modern ? "end" : "center",
          sortable: true,
          value: "price",
        },
        {
          title: this.$t("inventory_list.table.edit"),
          align: this.modern ? "end" : "center",
          value: "change",
          sortable: false,
        },
      ];
    },

    //--------------------------------------------------------------

    groups_count() {
      return this.items.countUnique("group");
    },
  },

  watch: {
    'shop.id'() {
      this.lifecycle_id++;
      this.fetch_id++;
      this.products = [];
      this.items = [];
      this.totalItems = 0;
      this.stock_busy = {};
      this.stock_errors = {};
      this.selected_item = null;
      this.show_price_dialog = false;
      this.show_bulk_price = false;
      this.show_bulk_discount = false;
      this.stock_saved = {};
      this.expanded_products = {};
      this.summary_stale = true;
      this.page = 1;
      this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === 'desc');
    },
    stockFilter() {
      if (!this.stockLayout) return;
      this.expanded_products = {};
      this.page = 1;
      this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },
    // Pagination:
    options: {
      handler() {
        const { sortBy, page, itemsPerPage } = this.options;
        this.fetchData(page, sortBy[0]?.key, sortBy[0]?.order === "desc");
      },
      deep: true,
    },

    products() {
      if (!this.products) return [];
      const previous = new Map(this.items.map(item=>[item.key,item]));
      let out = [];
      this.products.forEach((product) => {
        let product_variants = product.product_variants;
        if (!product_variants || !product_variants.length) {
          out.push({
            group: product.id,

            product: product,

            key: product.id,

            id: product.id,
            code: `P-${product.id}`,

            number: 0,
            product_id: product.id,
            title: product.title,
            quantity: product.quantity,
            type: product.type,
            title_en: product.title_en,
            icon: product.icon,
            add: true,
            original: product.original,
            status: product.status,

            sku: product.sku,
            mpn: product.mpn,

            pricing: product.pricing,

            price: product.price,
            commission: product.commission,
            discount: product.discount,
            currency: product.currency,
            dis_start: product.dis_start,
            dis_end: product.dis_end,

            calc_price: this.CalcPriceProductCurrentCurrency(
              this.shop,
              product,
              null,
            ),

            extra_pricings: product.extra_pricings, // Extra pricings (all extra pricings then filtered in price editor by variant)
          });
        } else {
          product_variants.forEach((variant) => {
            out.push({
              group: product.id,

              product: product,
              variant: variant,

              key: product.id + "-" + variant.id,

              id: product.id,
              variant_id: variant.id,
              code: `P-${product.id}/V-${variant.id}`,
              number: 0,
              product_id: product.id,
              title: product.title,
              quantity: variant.quantity,
              type: product.type,
              title_en: product.title_en,
              icon: variant.image ? variant.image : product.icon,
              add: true,
              original: product.original,
              status: product.status,
              disabled: variant.enable === false,

              sku: variant.sku,
              mpn: variant.mpn,

              pricing: variant.pricing,

              price: variant.pricing ? variant.price : product.price,
              commission: variant.pricing
                ? variant.commission
                : product.commission,
              discount: variant.pricing ? variant.discount : product.discount,
              currency: variant.pricing ? variant.currency : product.currency,
              dis_start: variant.pricing
                ? variant.dis_start
                : product.dis_start,
              dis_end: variant.pricing ? variant.dis_end : product.dis_end,

              calc_price: this.CalcPriceProductCurrentCurrency(
                this.shop,
                product,
                variant,
              ),

              extra_pricings: product.extra_pricings, // Extra pricings (all extra pricings then filtered in price editor by variant)
            });
          });
        }
      });
      // Preserve edits in other rows when one saved row refreshes the server list.
      this.items = out.map(item=>{
        const draft = previous.get(item.key);
        return draft ? {...item, number:draft.number, add:draft.add} : item;
      });
    },
  },
  created() {},
  mounted() {
    // The stock layout has no data table to request the first page.
    if (this.stockLayout) this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
  },
  beforeUnmount() {
    this.fetch_id++;
    this.lifecycle_id++;
  },
  methods: {
    itemQuantityTiers(item) {
      const variantId = item.variant?.pricing ? item.variant.id : null;
      return item.product.extra_pricings.filter(
        (tier) =>
          !tier.vendor_id &&
          !tier.product_vendor_id &&
          (variantId != null ? tier.variant_id === variantId : !tier.variant_id),
      );
    },
    displayCurrency() {
      return CurrencyHelper.GetUserSelectedCurrency(this.$localstorage_base_path());
    },
    reverseSort() {
      this.sortBy = [{key:this.flatSort,order:this.sortBy[0]?.order === 'desc' ? 'asc' : 'desc'}];
    },
    statusTone(item) {
      if(item.disabled || ['Close','Rejected'].includes(item.status)) return 'error';
      if(item.status === 'Pending') return 'warning';
      return item.status === 'Open' ? 'success' : 'neutral';
    },
    canEditStock(item) {
      return item.type === ProductType.PHYSICAL.code && !item.product?.parent_id && !this.is_marketplace;
    },
    //―――――――――――――――――― 📦 Stock layout ――――――――――――――――――
    isCounted(item) {
      return item.type === ProductType.PHYSICAL.code || item.type === ProductType.VIRTUAL.code;
    },
    /** out | low | in for a counted, enabled row; null otherwise. */
    stockLevel(item) {
      const quantity = Number(item.quantity);
      if (!this.isCounted(item) || item.disabled || item.quantity === null || item.quantity === undefined || !Number.isFinite(quantity)) return null;
      return quantity <= 0 ? "out" : quantity <= LOW_STOCK_MAX ? "low" : "in";
    },
    levelTone(level) {
      return { out: "error", low: "warning", in: "success" }[level] || "neutral";
    },
    statusLabel(product) {
      return this.$t(ProductStatus[product?.status]?.name || "inventory_list.table.close_state");
    },
    priceTags(item) {
      const tiers = this.is_marketplace || !item.product?.extra_pricings?.length ? 0 : this.itemQuantityTiers(item).length;
      return [
        item.variant?.pricing && this.$t("inventory_list.stock.own_price"),
        tiers && this.$t("inventory_list.stock.tiers", { count: tiers }, tiers),
        this.CalcPriceProductCurrentCurrency(this.shop, item, item.variant) < 0 && this.$t("inventory_list.stock.below_zero"),
      ].filter(Boolean);
    },
    /** Add starts from zero; Set starts from the current stock, so an untouched Set never saves 0. */
    setStockMode(item, add) {
      if (item.add === add) return;
      item.add = add;
      item.number = add ? 0 : Number(item.quantity) || 0;
      this.onStockInput(item);
    },
    onStockInput(item) {
      delete this.stock_errors[item.key];
      delete this.stock_saved[item.key];
    },
    columnSort(key) {
      if (this.sortBy[0]?.key !== key) return "none";
      return this.sortBy[0].order === "asc" ? "ascending" : "descending";
    },
    /** Each click: descending, ascending, then back to the default order. */
    toggleStockSort(key) {
      const current = this.sortBy[0];
      this.sortBy = [current?.key !== key ? { key, order: "desc" } : current.order === "desc" ? { key, order: "asc" } : { key: null, order: "desc" }];
      this.goToPage(1);
    },
    goToPage(page) {
      this.page = page;
      this.fetchData(page, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },
    clearSearch() {
      const box = this.$refs.inventory_search;
      if (box) {
        box.model = null;
        box.search = null;
      }
      this.onClear();
    },
    stockTarget(item) {
      return item.add ? Number(item.quantity) + Number(item.number) : Number(item.number);
    },
    validStock(item) {
      return item.number !== null && String(item.number).trim() !== '' && Number.isInteger(Number(item.number)) && (item.add ? Number(item.number) >= -1000 : Number(item.number) >= 0) && this.stockTarget(item) >= 0;
    },
    onSearch(event) {
      this.search_type = event.search_type;
      this.search = event.search;
      this.page = 1;
      this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },

    onClear() {
      this.search_type = null;
      this.search = null;
      this.page = 1;
      this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },

    onRefresh() {
      return this.fetchData(this.page, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },
    //================================= Product Filter ===================================

    updateProductQuantity(item) {
      if (!this.shop?.id || this.stock_busy[item.key] || !this.isChanged(item)) return;
      const shopId = this.shop.id;
      const lifecycleId = this.lifecycle_id;
      const key = item.key;
      const quantity = this.stockTarget(item);
      const isCurrent = () => this.shop?.id === shopId && this.lifecycle_id === lifecycleId;
      this.stock_busy[key] = true;
      delete this.stock_errors[key];

      return axios
        .post(
          window.API.POST_PRODUCT_QUANTITY(
            shopId,
            item.product_id,
            item.variant ? item.variant.id : null,
          ),
          {
            quantity: quantity,
          },
        )
        .then((response) => {
          if (!isCurrent()) return;
          if (!response.data.error) {
            NotificationService.showSuccessAlert(
              null,
              this.$t("inventory_list.notifications.save_success"),
            );
            const current = this.items.find(row => row.key === key);
            if (current) {
              current.quantity = response.data.quantity;
              current.number = current.add ? 0 : response.data.quantity;
              if (current.variant) current.variant.quantity = response.data.quantity;
              else current.product.quantity = response.data.quantity;
            }
            this.stock_saved[key] = true;
            this.summary_stale = true;
            // Refresh aggregate stock and server ordering without dropping other row drafts.
            this.onRefresh();
          } else {
            this.stock_errors[key] = true;
            NotificationService.showErrorAlert(null, response.data.error_msg);
          }
        })
        .catch((error) => {
          if (!isCurrent()) return;
          this.stock_errors[key] = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (isCurrent()) delete this.stock_busy[key];
        });
    },
    onFilterChange() {
      this.page = 1;
      this.fetchData(1, this.sortBy[0]?.key, this.sortBy[0]?.order === "desc");
    },

    fetchData(page = 1, sortBy = null, sortDesc = true) {
      this.emptyStateLoaded = false;
      const shopId = this.shop?.id;
      const fetchId = ++this.fetch_id;
      if (!shopId) {
        this.busy_fetch = false;
        return;
      }
      const isCurrent = () => this.shop?.id === shopId && this.fetch_id === fetchId;
      this.busy_fetch = true;
      this.fetch_error = false;

      // 📦 Stock layout extras: stock level filter and the whole-store summary.
      const stockParams = {};
      if (this.stockLayout && this.stockFilter) stockParams.stock = this.stockFilter;
      if (this.stockLayout && this.stockSummary && this.summary_stale) stockParams.inventory_summary = true;

      return axios
        .get(window.API.GET_ALL_MY_PRODUCTS(shopId), {
          params: {
            ...stockParams,
            statuses: this.filters?.filter((x) => !!ProductStatus[x]),
            types: this.filters?.filter((x) => !!ProductType[x]),

            ////  type:ProductType.PHYSICAL.code,
            offset: (page - 1) * this.itemsPerPage,
            limit: this.itemsPerPage,
            sortBy: sortBy,
            sortDesc: sortDesc,

            // sort: null,
            // available: this.filter_bundle.only_available,
            dir: "*",
            /* dir:
                                                              !this.search &&
                                                              this.filter_bundle.dir &&
                                                              this.filter_bundle.dir.length
                                                                  ? this.filter_bundle.dir
                                                                  : "*",*/
            products_only: true,
            need_full_variants: true, // Return full variants data
            optimized: true, // Dont send pricing & rating values!

            // count: this.filter_bundle.count,// Not used any more!

            search_type: this.search_type,
            search: this.search,

            with_parent: true,
            with_total: true, // Need for pagination

            only_dropshipping: this.onlyDropshipping, // Only drop shipping items (Wholesaler Inventory)

            with_extra_pricings: true, // We need extra pricings here to edit price!
          },
        })
        .then(({ data }) => {
          if (!isCurrent()) return;
          if (data.error) {
            this.products = [];
            this.fetch_error = true;
            if (stockParams.inventory_summary) this.$emit("summary", null);
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.products = data.products;
          this.emptyStateLoaded = Array.isArray(data.products);
          this.totalItems = data.total;
          if (stockParams.inventory_summary) {
            this.summary_stale = !data.inventory_summary;
            this.$emit("summary", data.inventory_summary || null);
          }
        })
        .catch((error) => {
          if (!isCurrent()) return;
          this.products = [];
          this.fetch_error = true;
          if (stockParams.inventory_summary) this.$emit("summary", null);
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (isCurrent()) this.busy_fetch = false;
        });
    },

    showEditPrice(item) {
      this.instanceProduct = item.product;
      this.selected_item = item;

      this.item_clone = Object.assign({}, item); // Create clone for update temporary values

      this.variant_pricing = item.variant && item.variant.pricing; // Variant pricing mode

      this.busy_save_price = false;
      this.editing_price_tier = false;
      this.show_price_dialog_pre = false;
      const lifecycleId = this.lifecycle_id;
      this.$nextTick(() => {
        if (this.lifecycle_id !== lifecycleId) return;
        this.show_price_dialog_pre = true;
        this.show_price_dialog = true;
      });
    },

    async savePrice() {
      if (this.busy_save_price || this.editing_price_tier || !this.$refs.price_edit) return;
      const lifecycleId = this.lifecycle_id;
      this.busy_save_price = true;
      try {
        await this.$refs.price_edit.setProductPrice();
      } finally {
        if (this.lifecycle_id === lifecycleId) this.busy_save_price = false;
      }
    },

    onUpdatePrice() {
      this.onRefresh();
      this.show_price_dialog = false;
      this.busy_save_price = false;
    },

    //-------------------------------------
    dragleave(event) {
      this.show_valid_drop = false;
      this.show_error_drop = false;
    },
    dragover(event) {
      event.preventDefault();

      // CSV File:
      if (
        Object.values(event.dataTransfer.items).some((i) => {
          return i.type.includes("application/vnd") || i.type.includes("csv"); // text/csv
        })
      ) {
        this.show_valid_drop = true;
      } else {
        this.show_error_drop = true;
      }

      // Default file drop:
    },

    drop(event) {
      event.preventDefault();

      if (!this.show_valid_drop) {
        this.show_valid_drop = false;
        this.show_error_drop = false;
        return;
      }

      this.show_valid_drop = false;
      this.show_error_drop = false;

      const files = event.dataTransfer.files;

      // CSV files:

      if (files.length) {
        const file = files[0];

        // 🔹Save the temporary data:
        TemporaryDataHelper.Set(this, { file: file, converted_file: false });

        // Go to inventory import page:
        this.$router.push({
          name: "InventoryImporter",
          //  params: {file: file,},
        });
      }
    },

    //-------------------------------------

    toggleGroup() {
      this.group_mode =
        this.group_mode === true
          ? false
          : this.group_mode === false
            ? "auto"
            : true;
    },

    showBulkPrice() {
      this.show_bulk_price = true;
    },

    showBulkDiscount() {
      this.show_bulk_discount = true;
    },

    isChanged(item) {
      return this.canEditStock(item) && this.validStock(item) && this.stockTarget(item) !== Number(item.quantity);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-inventory-list__price-dialog {
  > .v-card-title { padding: 18px 24px; font-size: 18px; font-weight: 600; line-height: 1.4; background: rgb(var(--v-theme-surface)); border-block-end: 1px solid var(--sd-modern-border); }
  > .v-card-text { padding: 24px; }
  > .v-card-actions { padding: 12px 24px; background: rgb(var(--v-theme-surface)); border-block-start: 1px solid var(--sd-modern-border); }
}

.b-inventory-list--modern {
  min-width: 0;
  font-size: 12px;

  .b-inventory-list__toolbar {
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 14px 18px;
    border-block-end: 1px solid var(--sd-modern-border);

    > .v-divider { height: 20px; align-self: center; }
    > .v-spacer { min-width: 6px; }

    > .sd-modern-button {
      color: var(--sd-modern-muted);
      padding-inline: 9px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;

      :deep(> .v-btn__content) { gap: 7px; font: inherit; letter-spacing: 0; }
    }
  }

  .b-inventory-list__filter { flex: 0 1 190px; min-width: 150px; }
  .b-inventory-list__search { flex: 0 1 225px; min-width: 180px; }

  .b-inventory-list__filter,
  .b-inventory-list__search {
    :deep(.v-field__input) { min-height: 34px; padding-block: 0; font-size: 12px; line-height: 1.45; }
    :deep(.v-field__prepend-inner),
    :deep(.v-field__append-inner) { padding-block-start: 5px; }
    :deep(.v-label) { font-size: 12px; line-height: 1.45; }
    :deep(.v-chip) { font-size: 11px; }
    :deep(.v-field__prepend-inner) { align-items: center; padding-block: 0; margin-inline-end: 8px; color: var(--sd-modern-muted); }
    :deep(.v-field__append-inner) { align-items: center; padding-block: 0; }
  }

  .b-inventory-list__scan { min-width: 32px; width: 32px; height: 32px; color: var(--sd-modern-muted); }
  .b-inventory-list__filter :deep(.v-field__input > input) { height: 34px; min-height: 34px; }
  .b-inventory-list__sort-pair { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
  .b-inventory-list__sort-pair > button + button::before { content: '/'; margin-inline-end: 5px; color: var(--sd-modern-muted); }
  .b-inventory-list__sort { display: inline-flex; align-items: center; gap: 3px; padding: 0; color: inherit; font: inherit; background: transparent; border: 0; }
  .b-inventory-list__sort[aria-pressed='true'] { color: rgb(var(--v-theme-primary)); }
  .b-inventory-list__sort-icon { width: 12px; height: 12px; }
  .b-inventory-list__sort:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 4px; border-radius: 2px; }

  .b-inventory-list__table {
    min-height: 300px;

    :deep(.v-table__wrapper > table > tbody > tr > td) { font-size: 12px; }
    :deep(.v-table__wrapper > table > thead > tr > th) { padding-inline: 10px; }
    :deep(.v-table__wrapper > table > tbody > tr > td:first-child),
    :deep(.v-table__wrapper > table > thead > tr > th:first-child) { padding-inline-start: 18px; }
    :deep(.v-table__wrapper > table > tbody > tr > td:last-child),
    :deep(.v-table__wrapper > table > thead > tr > th:last-child) { padding-inline-end: 18px; }
    :deep(.v-data-table__td-value) { min-width: 0; }
  }

  .b-inventory-list__image { padding-block: 0; }
  .b-inventory-list__product { display: flex; align-items: center; gap: 10px; min-width: 180px; max-width: 250px; }
  .b-inventory-list__product-link { flex: 0 0 auto; }
  .b-inventory-list__avatar { background: rgba(var(--v-theme-on-surface), 0.035); border-radius: 10px !important; }
  .b-inventory-list__product-copy { flex: 1; min-width: 0; }
  .b-inventory-list__product-name { font-size: 12px; font-weight: 500; line-height: 1.45; white-space: normal; overflow-wrap: anywhere; }
  .b-inventory-list__secondary { font-size: 11px; font-weight: 400; line-height: 1.45; color: var(--sd-modern-muted); }
  .b-inventory-list__identifier { font-size: 11px; font-weight: 400; line-height: 1.45; overflow-wrap: anywhere; }
  .b-inventory-list__identifiers { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
  .b-inventory-list__identifiers > .b-inventory-list__identifier:first-child { font-size: 12px; }
  .b-inventory-list__status-stack { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
  .b-inventory-list__original { display: inline-flex; align-items: center; gap: 5px; color: var(--sd-modern-muted); font-size: 11px; font-weight: 400; line-height: 1.45; }
  .b-inventory-list__status { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 400; white-space: nowrap; }
  .b-inventory-list__status .sd-modern-status__dot { width: 5px; height: 5px; margin: 0; }
  .b-inventory-list__stock { min-width: 62px; font-size: 12px; font-weight: 400; text-align: end; font-variant-numeric: tabular-nums; }
  .b-inventory-list__stock .highlight-value { font-weight: 400; background: transparent; color: rgb(var(--v-theme-primary)); }

  .b-inventory-list__price {
    display: inline-flex;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
    width: 100%;
    min-height: 32px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 12px;
    text-align: end;
    white-space: nowrap;

    &:hover,
    &.-focus { color: rgb(var(--v-theme-primary)); }
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
    > .v-icon { color: var(--sd-modern-muted); }
    :deep(.u--price) { font-size: 12px; font-weight: 400; }
    :deep(.u--price .small) { font-size: 12px !important; font-weight: 400; }
  }

  .b-inventory-list__quantity-editor { min-width: 206px; }
  .b-inventory-list__quantity-field {
    width: 206px;
    max-width: 100%;
    margin: 0;

    :deep(.v-field) { --v-field-padding-start: 0; --v-field-padding-end: 0; padding: 0; align-items: center; }
    :deep(.v-field__field) { min-width: 34px; }
    :deep(.v-field__input) { min-height: 34px; height: 34px; padding: 0 3px; text-align: center; font-size: 12px; font-weight: 400; line-height: 1.45; }
    :deep(.v-field__prepend-inner),
    :deep(.v-field__append-inner) { padding: 0; align-self: center; }
    :deep(.v-field__append-inner) { padding-inline-start: 4px; }
  }

  .b-inventory-list__quantity-mode {
    height: 32px;
    padding: 3px;
    gap: 3px;
    background: rgba(var(--v-theme-on-surface), 0.035);
    border-radius: 8px !important;

    > .v-btn { min-width: 34px; height: 26px; padding: 0 6px; border-radius: 5px !important; font-family: inherit; font-size: 10px; font-weight: 500; letter-spacing: 0; text-indent: 0; text-transform: none; background: transparent; box-shadow: none; color: var(--sd-modern-muted); }
    > .b-inventory-list__quantity-mode-selected { background: rgb(var(--v-theme-surface)) !important; color: rgb(var(--v-theme-on-surface)); box-shadow: 0 1px 3px rgba(var(--v-theme-on-surface), 0.13); }
    > .b-inventory-list__quantity-mode-selected :deep(.v-btn__overlay) { opacity: 0; }
  }

  .b-inventory-list__save { min-width: 42px; padding-inline: 5px; font-size: 11px; }
  .b-inventory-list__save.v-btn--disabled { background: transparent !important; box-shadow: none; border-color: transparent; }
  .b-inventory-list__save.v-btn--disabled :deep(.v-btn__overlay) { opacity: 0; }

  .b-inventory-list__table :deep(td.b-inventory-list__merged-cell) { display: none; }
  .b-inventory-list__table :deep(.b-inventory-list-group--modern > td) { padding: 0 !important; padding-block: 0 !important; }
  .b-inventory-list__table :deep(td.b-inventory-list__branch-cell) { position: relative; padding: 0 !important; width: 44px; }
  .b-inventory-list__table :deep(.b-inventory-list__child > td.b-inventory-list__branch-cell::before),
  .b-inventory-list__table :deep(.b-inventory-list__child > td.b-inventory-list__branch-cell::after) {
    content: '';
    position: absolute;
    inset-inline-start: 26px;
    pointer-events: none;
  }
  .b-inventory-list__table :deep(.b-inventory-list__child > td.b-inventory-list__branch-cell::before) { inset-block: 0; border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.2); }
  .b-inventory-list__table :deep(.b-inventory-list__child > td.b-inventory-list__branch-cell::after) { inset-block-start: 50%; width: 18px; border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.2); }
  .b-inventory-list__table :deep(.b-inventory-list__child:last-child > td.b-inventory-list__branch-cell::before),
  .b-inventory-list__table :deep(.b-inventory-list__child:has(+ .b-inventory-list-group--modern) > td.b-inventory-list__branch-cell::before) { inset-block-end: 50%; }
  .b-inventory-list__table :deep(.b-inventory-list-group--modern:has(+ .b-inventory-list__child) > td) { position: relative; }
  .b-inventory-list__table :deep(.b-inventory-list-group--modern:has(+ .b-inventory-list__child) > td::after) { content: ''; position: absolute; inset-inline-start: 26px; inset-block-start: calc(50% + 12px); inset-block-end: 0; border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.2); pointer-events: none; }
  .b-inventory-list__footer { padding: 14px 18px; }
  .sd-modern-empty-state h3 { margin: 0; font-size: 14px; font-weight: 500; }
  .sd-modern-empty-state p { margin: 0; font-size: 13px; color: var(--sd-modern-muted); }

  @media (max-width: 1199px) {
    .b-inventory-list__toolbar { gap: 8px; padding: 12px 14px; }
    .b-inventory-list__toolbar > .v-spacer { flex-basis: 100%; height: 0; }
    .b-inventory-list__filter,
    .b-inventory-list__search { flex: 1 1 180px; min-width: 0; }
    .b-inventory-list__product { max-width: none; width: 100%; min-width: 0; }
    .b-inventory-list__product-name { font-size: 14px; }
    .b-inventory-list__quantity-editor { width: 100%; min-width: 0; }
    .b-inventory-list__quantity-field { width: 100%; min-width: 0; }
    .b-inventory-list__quantity-mode { height: 50px; }
    .b-inventory-list__quantity-mode > .v-btn { min-width: 44px; height: 44px; font-size: 11px; }
    .b-inventory-list__quantity-field :deep(.v-field__input) { min-height: 44px; height: 44px; font-size: 16px; }
    .b-inventory-list__save { min-height: 44px; min-width: 44px; font-size: 12px; }
    .b-inventory-list__scan { width: 44px; height: 44px; }
    .b-inventory-list__price { min-height: 44px; }
    .b-inventory-list__table :deep(.v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td) { padding-inline: 14px; grid-template-columns: minmax(60px, .45fr) minmax(0, 1.55fr); gap: 12px; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile > td:last-child) { display: block; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile > td:last-child > .v-data-table__td-title) { display: block; margin-block-end: 8px; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile > td:last-child > .v-data-table__td-value) { display: block; width: 100%; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile > td:last-child > .v-data-table__td-title:empty) { display: none; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile > td.b-inventory-list__branch-cell) { display: none; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child > td) { position: relative; padding-inline-start: 36px !important; padding-inline-end: 14px !important; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child > td::before),
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child > td:nth-child(2)::after) { content: ''; position: absolute; inset-inline-start: 22px; pointer-events: none; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child > td::before) { inset-block: 0; border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.2); }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child > td:nth-child(2)::after) { inset-block-start: 50%; width: 10px; border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.2); }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child:last-child > td::before),
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child:has(+ .b-inventory-list-group--modern) > td::before) { display: none; }
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child:last-child > td:nth-child(2)::before),
    .b-inventory-list__table :deep(.v-data-table__tr--mobile.b-inventory-list__child:has(+ .b-inventory-list-group--modern) > td:nth-child(2)::before) { display: block; inset-block-end: 50%; }
    .b-inventory-list__table :deep(.b-inventory-list-group--modern:has(+ .b-inventory-list__child) > td::after) { inset-inline-start: 22px; }
  }

  @media (pointer: coarse) {
    .b-inventory-list__quantity-mode { height: 50px; }
    .b-inventory-list__quantity-mode > .v-btn { height: 44px; min-width: 44px; }
    .b-inventory-list__save,
    .b-inventory-list__price { min-height: 44px; }
  }
}

.search-inline {
  display: inline-block;
  margin-right: 16px;
}

.b-inventory-list--wholesale {
  font-size: 13px;
  line-height: 20px;

  .b-inventory-list__toolbar {
    gap: 8px;
    padding: 14px 18px;
    > .v-spacer { flex-basis: 0; }
    > .sd-modern-button { padding-inline: 8px; font-size: 13px; font-weight: 400; }
  }
  .b-inventory-list__group-select { flex: 0 1 126px; min-width: 100px; }
  .b-inventory-list__search { flex: 1 1 194px; min-width: 170px; order: 1; }
  .b-inventory-list__filter { flex: 0 1 142px; min-width: 125px; order: 2; }
  .b-inventory-list__flat-sort { flex: 0 1 125px; min-width: 110px; order: 3; }
  .b-inventory-list__reverse { order: 4; }
  .b-inventory-list__group-select,
  .b-inventory-list__flat-sort,
  .b-inventory-list__filter,
  .b-inventory-list__search {
    :deep(.v-field__input) { min-height: 36px; padding-block: 0; font-size: 13px; line-height: 20px; }
    :deep(.v-field__input > input) { min-height: 36px; height: 36px; }
    :deep(.v-field__prepend-inner),
    :deep(.v-field__append-inner) { align-items: center; padding-block: 0; }
    :deep(.v-label) { font-size: 13px; line-height: 20px; }
  }
  .b-inventory-list__scan { min-width: 32px; width: 32px; height: 32px; }
  .b-inventory-list__scope {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    padding: 10px 18px;
    border-block-end: 1px solid var(--sd-modern-border);
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 17px;
  }
  .b-inventory-list__import { margin-inline-start: auto; }
  .b-inventory-list__table {
    min-height: 0;
    :deep(.v-table__wrapper) { overflow: visible; }
    :deep(.v-table__wrapper > table) { table-layout: fixed; width: 100%; }
    :deep(.v-table__wrapper > table > tbody > tr > td) { padding: 15px 8px; font-size: 13px; line-height: 20px; }
    :deep(.v-table__wrapper > table > thead > tr > th) { padding-inline: 8px; }
    :deep(.v-table__wrapper > table > tbody > tr > td:first-child),
    :deep(.v-table__wrapper > table > thead > tr > th:first-child) { padding-inline-start: 18px; }
    :deep(.v-table__wrapper > table > tbody > tr > td:last-child),
    :deep(.v-table__wrapper > table > thead > tr > th:last-child) { padding-inline-end: 18px; }
  }
  .b-inventory-list__product { align-items: flex-start; min-width: 0; max-width: none; }
  .b-inventory-list__product-name { color: inherit; font-size: 13px; font-weight: 500; line-height: 20px; text-decoration: none; }
  a.b-inventory-list__product-name:hover { color: rgb(var(--v-theme-primary)); }
  a.b-inventory-list__product-name:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  .b-inventory-list__secondary { font-size: 11px; line-height: 17px; }
  .b-inventory-list__copy { display: block; max-width: 100%; padding: 0; border: 0; background: transparent; text-align: start; letter-spacing: normal; text-transform: none; overflow-wrap: anywhere; }
  .b-inventory-list__copy:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; border-radius: 2px; }
  .b-inventory-list__identifiers { align-items: flex-start; }
  .b-inventory-list__status { font-size: 12px; line-height: 18px; white-space: normal; text-align: start; }
  .b-inventory-list__stock { min-width: 0; font-size: 15px; font-weight: 500; line-height: 22px; }
  .b-inventory-list__stock > span { display: block; color: rgb(var(--v-theme-primary)); font-size: 11px; font-weight: 400; line-height: 17px; white-space: nowrap; }
  .b-inventory-list__stock > span > i { margin-inline: 3px !important; }
  .b-inventory-list__price {
    min-height: 36px;
    font-size: 14px;
    font-weight: 500;
    line-height: 21px;
    :deep(.u--price),
    :deep(.u--price .small) { font-size: 14px !important; font-weight: 500; }
  }
  .b-inventory-list__quantity-editor { width: 100%; min-width: 0; }
  .b-inventory-list__quantity-field {
    width: 100%;
    min-width: 0;
    :deep(.v-field__input) { min-height: 36px; height: 36px; font-size: 13px; line-height: 20px; }
  }
  .b-inventory-list__quantity-mode {
    height: 34px;
    > .v-btn { min-width: 28px; height: 28px; padding-inline: 6px; font-size: 11px; font-weight: 400; }
    > .b-inventory-list__quantity-mode-selected :deep(.v-btn__overlay) { opacity: 0 !important; }
  }
  .b-inventory-list__save { min-width: 62px; min-height: 32px; padding-inline: 6px; font-size: 12px; font-weight: 400; white-space: nowrap; }
  .b-inventory-list__save :deep(.v-btn__content) { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
  .b-inventory-list__save :deep(.v-icon--start) { margin-inline: 0; }
  .b-inventory-list__stock-feedback { display: flex; align-items: flex-start; gap: 5px; min-height: 17px; margin-block-start: 4px; color: var(--sd-modern-muted); font-size: 11px; line-height: 17px; text-align: start; }
  .b-inventory-list__stock-feedback > .v-icon { flex-shrink: 0; margin-block-start: 2px; }
  .b-inventory-list__footer { gap: 8px; padding: 14px 18px; }

  @media (max-width: 1080px) {
    .b-inventory-list__toolbar > .v-spacer { flex-basis: 100%; height: 0; }
    .b-inventory-list__search { flex-grow: 1; }
  }
  @media (max-width: 800px) {
    .b-inventory-list__toolbar { padding: 12px 14px; }
    .b-inventory-list__group-select { flex-grow: 1; }
    .b-inventory-list__search { flex-basis: 100%; }
    .b-inventory-list__filter { flex: 1 1 calc((100% - 60px) / 2); min-width: 0; }
    .b-inventory-list__flat-sort { flex: 1 1 calc((100% - 60px) / 2); min-width: 0; }
    .b-inventory-list__scope { padding-inline: 14px; }
    .b-inventory-list__table {
      :deep(.v-data-table__tr--mobile) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 15px 18px; padding: 18px 14px; border-block-end: 1px solid var(--sd-modern-border); }
      :deep(.v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td) { display: block; width: auto !important; min-height: 0; padding: 0 !important; border: 0; text-align: start !important; }
      :deep(.v-data-table__tr--mobile > td:first-child),
      :deep(.v-data-table__tr--mobile > td:last-child),
      :deep(.v-data-table__tr--mobile > td:has(.b-inventory-list__product)) { grid-column: 1 / -1; }
      :deep(.v-data-table__tr--mobile > td > .v-data-table__td-title) { display: block; margin-block-end: 5px; text-align: start; }
      :deep(.v-data-table__tr--mobile > td:first-child > .v-data-table__td-title) { display: none; }
      :deep(.v-data-table__tr--mobile > td > .v-data-table__td-value) { display: block; width: 100%; text-align: start; }
      :deep(.v-data-table__tr--mobile > td.b-inventory-list__branch-cell) { display: none; }
      :deep(.v-data-table__tr--mobile.b-inventory-list__child > td::before),
      :deep(.v-data-table__tr--mobile.b-inventory-list__child > td::after) { display: none !important; }
    }
    .b-inventory-list__stock { text-align: start; }
    .b-inventory-list__price { width: auto; justify-content: flex-start; }
    .b-inventory-list__footer { flex-wrap: wrap; padding-inline: 14px; }
  }
  @media (max-width: 799px), (pointer: coarse) {
    .b-inventory-list__quantity-mode { height: 50px; }
    .b-inventory-list__quantity-mode > .v-btn { min-width: 44px; height: 44px; }
    .b-inventory-list__save,
    .b-inventory-list__price { min-height: 44px; min-width: 44px; }
    .b-inventory-list__save { min-width: 68px; height: 44px; }
    .b-inventory-list__scan { width: 44px; height: 44px; min-width: 44px; }
    .b-inventory-list__quantity-field :deep(.v-field__input),
    .b-inventory-list__group-select :deep(.v-field__input),
    .b-inventory-list__flat-sort :deep(.v-field__input),
    .b-inventory-list__filter :deep(.v-field__input),
    .b-inventory-list__search :deep(.v-field__input) { min-height: 44px; height: 44px; font-size: 16px; }
  }
}

.b-inventory-list__price-dialog {
  > .v-card-title { font-weight: 500; line-height: 26px; }
}

.b-inventory-list__price-dialog--wholesale {
  font-size: 14px;
  line-height: 22px;

  > .v-card-title { gap: 12px; padding: 18px 24px; white-space: normal; }
  > .v-card-text { padding: 24px; }
  > .v-card-actions { padding: 16px 24px; }

  .b-inventory-list__price-identity { flex: 1; min-width: 0; }
  .b-inventory-list__price-identity h2 { margin: 0; font-size: 20px; font-weight: 500; line-height: 27px; }
  .b-inventory-list__price-context { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-block-start: 3px; color: var(--sd-modern-muted); font-size: 12px; font-weight: 400; line-height: 19px; overflow-wrap: anywhere; }
  .b-inventory-list__price-context :deep(.product-variant-card-micro) { flex-wrap: wrap; padding: 0; font-size: inherit; font-weight: inherit; }
  .b-inventory-list__price-context :deep(.card-badge-info) { color: inherit; font-size: inherit; font-weight: inherit; }
  .b-inventory-list__price-consequence { display: flex; align-items: flex-start; gap: 8px; max-width: 760px; margin: 18px auto 0; color: var(--sd-modern-muted); font-size: 13px; line-height: 20px; }
  .b-inventory-list__price-consequence > .v-icon { flex-shrink: 0; margin-block-start: 2px; }
  .b-inventory-list__price-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; width: 100%; max-width: 760px; margin-inline: auto; }
  .b-inventory-list__price-actions > .sd-modern-button { flex: 0 1 auto; margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; }
}

/* ━━━━━━━━━━━━━━━━━━━━━━ 📦 Stock layout (Logistic › Inventory, POS Inventory) ━━━━━━━━━━━━━━━━━━━━━━ */
.b-inventory-list--stock {
  container: b-inventory-stock / inline-size;
  font-size: 13px;

  .b-inventory-list__stock-toolbar {
    flex-wrap: wrap;
    gap: 8px 10px;
    margin: 0;
    padding: 10px 16px;

    > .sd-modern-button {
      color: var(--sd-modern-muted);
      font-size: 12px;
      font-weight: 500;
      :deep(> .v-btn__content) { gap: 7px; letter-spacing: 0; }
    }
  }

  .b-inventory-list__heading { display: inline-flex; align-items: baseline; gap: 8px; margin: 0 6px 0 0; font-size: 15px; font-weight: 600; line-height: 22px; letter-spacing: 0; white-space: nowrap; }
  .b-inventory-list__count { color: var(--sd-modern-muted); font-size: 13px; font-weight: 400; font-variant-numeric: tabular-nums; }
  .b-inventory-list__variant-mode {
    flex: 0 0 auto;
    min-width: 200px;
    max-width: 240px;
    :deep(.v-field__input), :deep(.v-text-field__prefix) { min-height: 34px; padding-block: 0; font-size: 12px; line-height: 1.45; }
    :deep(.v-text-field__prefix) { padding-inline-end: 4px; color: var(--sd-modern-muted); opacity: 1; }
  }
  .b-inventory-list__search { flex: 0 1 280px; min-width: 200px; }
  .b-inventory-list__chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 30px;
    padding: 0 8px 0 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 999px;
    background: var(--sd-modern-inset);
    color: inherit;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }

  .b-inventory-list__grid { min-height: 240px; }
  .b-inventory-list__row {
    display: grid;
    grid-template-columns: minmax(0, 2.6fr) minmax(0, 1.15fr) minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1fr) 222px 80px;
    gap: 0 14px;
    align-items: center;
    padding: 7px 16px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  .b-inventory-list__row:not(.b-inventory-list__row--head):hover { background: var(--sd-modern-inset); }
  .b-inventory-list__row--head { padding-block: 7px; border-block-start: 0; color: var(--sd-modern-muted); font-size: 10px; font-weight: 500; line-height: 15px; letter-spacing: 0.65px; text-transform: uppercase; }
  .b-inventory-list__row--variant { padding-block: 4px; border-block-start: 0; }
  .b-inventory-list__cell { display: flex; flex-direction: column; align-items: flex-start; gap: 0; min-width: 0; }
  .b-inventory-list__row--head .b-inventory-list__cell { flex-direction: row; align-items: center; }
  .b-inventory-list__c-stock, .b-inventory-list__c-price, .b-inventory-list__c-actions { align-items: flex-end; text-align: end; }
  .b-inventory-list__row--head :is(.b-inventory-list__c-stock, .b-inventory-list__c-price) { justify-content: flex-end; }
  .b-inventory-list__c-product { flex-direction: row; align-items: center; gap: 10px; }
  .b-inventory-list__sort-icon.-idle { opacity: 0.45; }
  .b-inventory-list__sort { display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; letter-spacing: inherit; text-transform: inherit; cursor: pointer; }

  .b-inventory-list__thumb { flex: 0 0 34px; width: 34px; height: 34px; overflow: hidden; border-radius: 8px; background: rgba(var(--v-theme-on-surface), 0.035); }
  .b-inventory-list__thumb .v-img { width: 34px; height: 34px; }
  .b-inventory-list__identity { display: flex; flex-direction: column; align-items: flex-start; gap: 0; width: 100%; min-width: 0; }
  .b-inventory-list__name { max-width: 100%; overflow: hidden; font-weight: 500; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
  // Code first, then the English title: the end of the line is what gets cut.
  .b-inventory-list__meta { display: flex; align-items: center; gap: 8px; max-width: 100%; min-width: 0; }
  .b-inventory-list__meta--variant { flex: 1 1 auto; }
  .b-inventory-list__code { min-width: 0; overflow: hidden; color: var(--sd-modern-muted); font-size: 11px; line-height: 16px; text-overflow: ellipsis; white-space: nowrap; }
  .b-inventory-list__code > bdi, .b-inventory-list__identifier { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  // Copy's underline needs only a hairline here, not its default 8px.
  .b-inventory-list__identifier.animate-underline { padding-block-end: 1px; }
  .b-inventory-list__sub { font-size: 11px; }
  .b-inventory-list__show-all { flex: none; padding: 0; border: 0; background: transparent; color: rgb(var(--v-theme-primary)); font: inherit; font-size: 11px; font-weight: 500; line-height: 16px; white-space: nowrap; cursor: pointer; }
  .b-inventory-list__branch {
    position: relative;
    flex: 0 0 34px;
    align-self: stretch;
    &::before {
      content: "";
      position: absolute;
      inset-inline-start: 16px;
      top: -4px;
      width: 12px;
      height: calc(50% + 4px);
      border-inline-start: 1px solid rgba(var(--v-theme-on-surface), 0.18);
      border-block-end: 1px solid rgba(var(--v-theme-on-surface), 0.18);
      border-end-start-radius: 6px;
    }
  }
  .b-inventory-list__variant { flex: 0 1 auto; min-width: 0; max-width: 100%; }

  .b-inventory-list__caption { display: none; color: var(--sd-modern-muted); font-size: 10px; font-weight: 500; line-height: 15px; letter-spacing: 0.65px; text-transform: uppercase; }
  .b-inventory-list__identifier { max-width: 100%; overflow: hidden; font-size: 12px; line-height: 16px; text-overflow: ellipsis; white-space: nowrap; }
  .b-inventory-list__muted { color: var(--sd-modern-muted); font-size: 12px; line-height: 16px; }
  .b-inventory-list__status, .b-inventory-list__level, .b-inventory-list__original { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 16px; white-space: nowrap; }
  .b-inventory-list__original { gap: 4px; color: var(--sd-modern-muted); }
  .b-inventory-list__quantity { font-size: 14px; font-weight: 600; line-height: 18px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .b-inventory-list__target { color: rgb(var(--v-theme-primary)); font-weight: 600; }
  .b-inventory-list__range { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; }

  .b-inventory-list__price-button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 26px;
    margin-inline-end: -8px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    .v-icon { color: var(--sd-modern-muted); }
    &:hover, &.-focus { background: rgba(var(--v-theme-on-surface), 0.05); }
  }
  .b-inventory-list__tags { display: inline-flex; align-items: center; gap: 5px; color: var(--sd-modern-muted); font-size: 11px; line-height: 14px; white-space: nowrap; }

  .b-inventory-list__editor { display: flex; flex-direction: column; gap: 2px; width: 100%; }
  .b-inventory-list__editor-controls { display: flex; align-items: center; gap: 6px; }
  .b-inventory-list__mode { display: inline-flex; flex: 0 0 auto; padding: 2px; border-radius: 10px; background: rgba(var(--v-theme-on-surface), 0.06); }
  .b-inventory-list__mode > button {
    min-height: 26px;
    padding: 0 9px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--sd-modern-muted);
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    &[aria-pressed="true"] { background: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface)); box-shadow: 0 1px 2px rgba(var(--v-theme-on-surface), 0.16); }
    &:disabled { cursor: default; opacity: 0.6; }
  }
  .b-inventory-list__number {
    flex: 1 1 auto;
    width: 100%;
    min-width: 48px;
    height: 30px;
    padding: 0 8px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    color: inherit;
    font: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    text-align: center;
    &.-changed { border-color: rgb(var(--v-theme-primary)); }
    &.-invalid { border-color: rgb(var(--v-theme-error)); }
    &:disabled { opacity: 0.6; }
  }
  // min-height 0: the older table's 44px rule below 1200px would make every row taller.
  .b-inventory-list__save { flex: 0 0 auto; min-width: 56px !important; min-height: 0; height: 30px !important; font-size: 12px; }
  // Touch screens wider than the card breakpoint keep 44px stock controls.
  @media (pointer: coarse) {
    .b-inventory-list__mode > button, .b-inventory-list__number { min-height: 44px; height: 44px; }
    .b-inventory-list__save { height: 44px !important; }
    .b-inventory-list__price-button { min-height: 44px; }
  }
  .b-inventory-list__feedback { display: inline-flex; align-items: flex-start; gap: 4px; font-size: 11px; line-height: 16px; text-align: start; }
  .b-inventory-list__feedback.-error { color: rgb(var(--v-theme-error)); }
  .b-inventory-list__feedback.-success { color: var(--sd-modern-muted); }
  .b-inventory-list__note-link { display: inline-flex; align-items: center; gap: 3px; color: rgb(var(--v-theme-primary)); font-size: 12px; line-height: 17px; text-decoration: none; }
  :is(.b-inventory-list__chip, .b-inventory-list__sort, .b-inventory-list__show-all, .b-inventory-list__price-button, .b-inventory-list__mode > button, .b-inventory-list__number, .b-inventory-list__note-link):focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }

  .b-inventory-list__c-actions { --sd-modern-icon-button-size: 30px; }
  .b-inventory-list__pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 16px; border-block-start: 1px solid var(--sd-modern-border); }

  .b-inventory-list__steps { display: grid; flex: 1 1 100%; gap: 10px; width: min(420px, 100%); margin: 0 auto 6px; padding: 0; list-style: none; text-align: start; }
  .b-inventory-list__steps > li { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border: 1px solid var(--sd-modern-border); border-radius: 14px; }
  .b-inventory-list__steps > li > span:last-child { display: grid; gap: 2px; color: var(--sd-modern-muted); font-size: 12px; line-height: 17px; }
  .b-inventory-list__steps strong { color: rgb(var(--v-theme-on-surface)); font-size: 13px; font-weight: 500; line-height: 19px; }
  .b-inventory-list__step-number { display: grid; flex: 0 0 24px; place-items: center; height: 24px; border-radius: 50%; background: rgba(var(--v-theme-on-surface), 0.06); font-size: 12px; font-weight: 600; }
  .b-inventory-list__steps > li:first-child .b-inventory-list__step-number { background: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); }

  // Phone and narrow cards: one card per row, captions shown, 44px touch targets.
  @container b-inventory-stock (max-width: 820px) {
    .b-inventory-list__stock-toolbar { padding: 12px 16px; }
    .b-inventory-list__filter, .b-inventory-list__variant-mode { flex: 1 1 160px; max-width: none; }
    .b-inventory-list__search { flex: 1 1 100%; }
    .b-inventory-list__row--head, .b-inventory-list__branch, .-empty { display: none; }
    // Name and actions, then SKU/MPN, then status | stock | price in one row, then the editor.
    .b-inventory-list__row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(92px, 1fr); align-items: start; gap: 8px 10px; padding: 12px 16px; }
    .b-inventory-list__row--variant { padding-block: 8px; border-block-start: 1px dashed var(--sd-modern-border); }
    .b-inventory-list__c-product { grid-column: 1 / 3; }
    .b-inventory-list__c-actions { grid-column: 3; grid-row: 1; }
    .b-inventory-list__c-ids { grid-column: 1 / 4; flex-flow: row wrap; column-gap: 12px; }
    .b-inventory-list__c-ids > .b-inventory-list__caption { flex-basis: 100%; }
    .b-inventory-list__c-status { grid-column: 1; }
    .b-inventory-list__c-stock { grid-column: 2; }
    .b-inventory-list__c-price { grid-column: 3; }
    // A hidden status or stock cell lets the next ones move left instead of leaving a hole.
    .b-inventory-list__c-status.-empty + .b-inventory-list__c-stock { grid-column: 1; }
    .b-inventory-list__c-status.-empty + .b-inventory-list__c-stock + .b-inventory-list__c-price,
    .b-inventory-list__c-stock.-empty + .b-inventory-list__c-price { grid-column: 2 / 4; }
    .b-inventory-list__c-update { grid-column: 1 / 4; }
    .b-inventory-list__c-stock, .b-inventory-list__c-price { align-items: flex-start; text-align: start; }
    .b-inventory-list__status, .b-inventory-list__level { white-space: normal; }
    .b-inventory-list__caption { display: block; }
    .b-inventory-list__price-button { min-height: 44px; margin-inline: -8px 0; }
    .b-inventory-list__mode > button, .b-inventory-list__number { min-height: 44px; height: 44px; }
    .b-inventory-list__save { height: 44px !important; }
    .b-inventory-list__show-all { min-height: 44px; }
    .b-inventory-list__thumb, .b-inventory-list__thumb .v-img { flex-basis: 44px; width: 44px; height: 44px; }
    .b-inventory-list__meta { flex-wrap: wrap; }
    .b-inventory-list__c-actions { --sd-modern-icon-button-size: 44px; }
  }
}

.price-btn {
  cursor: pointer;
  transition: all 0.45s;

  &.-focus,
  &:hover {
    background-color: #00796b;
    color: #fff;
  }
}

::v-deep(.row-hover) {
  &.close {
    display: none;
  }

  &.open {
  }
}

::v-deep(.is-open) {
  background: #222;
  color: #fff;
  transition: all 0.3s;
}
</style>
