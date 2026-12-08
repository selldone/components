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
  <div v-if="modern" class="b-product-info-refined text-start">
    <section v-if="part !== 'pricing'" class="sd-modern-widget b-product-info-refined__hero" :aria-label="$t('b_product_dashboard.overview.summary')">
      <div class="b-product-info-refined__hero-grid" :class="{ 'b-product-info-refined__hero-grid--single': !$slots.ready }">
        <div class="b-product-info-refined__hero-identity">
          <div class="b-product-info-refined__media">
            <div class="b-product-info-refined__cover">
              <img v-if="product.icon" :src="getShopImagePath(product.icon)" :alt="product.title" />
              <v-icon v-else size="40" aria-hidden="true">add_photo_alternate</v-icon>
            </div>
            <div v-if="gallery.length" class="b-product-info-refined__thumbs">
              <img v-for="image in gallery.slice(0, 3)" :key="image.id" :src="getShopImagePath(image.path, 128)" alt="" />
              <router-link
                v-if="gallery.length > 3"
                :to="{ name: IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/ ? 'Vendor_AddProduct' : 'BPageProductEdit', hash: '#images' }"
                class="b-product-info-refined__thumbs-more"
                :aria-label="$t('b_product_dashboard.overview.all_images', { count: gallery.length })"
              >+{{ gallery.length - 3 }}</router-link>
            </div>
          </div>

          <div class="b-product-info-refined__hero-details">
            <div class="b-product-info-refined__links">
              <b-product-breadcrumbs :image-size="20" :product="product" :shop="shop" prepend-icon="folder" class="b-product-info-refined__breadcrumb" />
              <div class="b-product-info-refined__utilities">
                <v-btn variant="text" color="primary" class="sd-modern-button sd-modern-button--small" prepend-icon="content_copy" @click.stop="copyToClipboard(product_link)">{{ $t('b_product_dashboard.identity.copy_link') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.copy_link.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.copy_link.body') }}</p></v-tooltip></v-btn>
                <v-btn v-if="product_external_service" :href="product.external" target="_blank" rel="noopener noreferrer" variant="text" color="primary" class="sd-modern-button sd-modern-button--small">
                  <img class="me-2" :src="product_external_service.image" height="14" :alt="$t(product_external_service.name)" />
                  {{ $t(product_external_service.actionText) }}<v-icon end size="16">north_east</v-icon>
                <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.external.title', { name: $t(product_external_service.name) }) }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.external.body', { name: $t(product_external_service.name) }) }}</p></v-tooltip></v-btn>
                <v-btn icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.public_qr')" @click="showBarcode(true, true)">
                  <v-icon>qr_code_2</v-icon>
                  <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.public_qr') }}</v-tooltip>
                </v-btn>
                <v-btn icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.embed')" @click="showEmbedCode">
                  <v-icon>code</v-icon>
                  <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.embed') }}</v-tooltip>
                </v-btn>
              </div>
            </div>

            <div>
              <h2 class="b-product-info-refined__title">{{ product.title }}</h2>
              <p v-if="product.title_en" class="b-product-info-refined__title-en">{{ product.title_en }}</p>
            </div>

            <div class="b-product-info-refined__price">
              <strong>
                <!-- Without variants the headline is what the customer pays: list price plus commission, less an active discount. -->
                <u-price v-if="!product.product_variants?.length" :amount="priceProductByCurrency(shop, product, null, product.currency, null, product.valuation)" :currency="product.currency" />
                <template v-else>
                  <u-price :amount="price_range.min" :currency="product.currency" />
                  <template v-if="price_range.min !== price_range.max"><span aria-hidden="true">–</span><u-price :amount="price_range.max" :currency="product.currency" /></template>
                </template>
              </strong>
              <span>
                {{ $t('b_product_dashboard.flow.overview.list_price') }}
                <u-price :amount="product.price" :currency="product.currency" />
                <template v-if="discount"><span aria-hidden="true">·</span>{{ $t('b_product_dashboard.overview.discount_off', { rate: numeralFormat(discount.rate, '0.[0]%') }) }}<template v-if="discount.date"> {{ $t(discount.upcoming ? 'b_product_dashboard.overview.discount_from' : 'b_product_dashboard.overview.discount_until', { date: getLocalDateString(discount.date) }) }}</template></template>
                <template v-if="product.product_variants?.length"><span aria-hidden="true">·</span>{{ $t('b_product_dashboard.overview.variants_count', { count: product.product_variants.length }) }}</template>
              </span>
            </div>

            <div class="b-product-info-refined__chips">
              <span class="sd-modern-tag"><img :src="getProductTypeImage(product.type)" height="16" alt="" />{{ getProductTypeName(product.type) }}</span>
              <span v-if="product.sku" class="sd-modern-tag">SKU <bdi v-copy="product.sku" class="b-product-info-refined__code">{{ product.sku }}</bdi></span>
              <span v-if="product.mpn" class="sd-modern-tag">MPN <bdi v-copy="product.mpn" class="b-product-info-refined__code">{{ product.mpn }}</bdi></span>
              <!-- Buyer input and order output forms; a service output may be a settings object, not a field list. -->
              <span v-if="formFields.inputs" class="sd-modern-tag"><v-icon size="15" aria-hidden="true">input</v-icon>{{ $t('b_product_dashboard.overview.inputs_count', formFields.inputs) }}</span>
              <span v-if="formFields.outputs" class="sd-modern-tag"><v-icon size="15" aria-hidden="true">output</v-icon>{{ $t('b_product_dashboard.overview.outputs_count', formFields.outputs) }}</span>
            </div>

            <div class="b-product-info-refined__tags">
              <v-icon size="16" class="b-product-info-refined__tags-icon" :aria-label="$t('product_admin.dashboard.info.product_tags')">sell</v-icon>
              <span v-if="product.map" class="sd-modern-tag">
                <flag v-if="product.map.country" :iso="product.map.country" :squared="false" class="me-1" />{{ product.map.title }}
                <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong>{{ $t('b_product_dashboard.identity.map_tag') }}</strong><div>{{ MapHelper.GenerateFullAddressFromMapInfo(product.map) }}</div></v-tooltip>
              </span>
              <span v-for="tag in product.tags" :key="tag" class="sd-modern-tag">{{ tag }}</span>
              <v-btn variant="text" color="primary" class="sd-modern-button sd-modern-button--small" @click="dialog_tags = true">{{ $t('product_admin.dashboard.info.edit_tags') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.edit_tags.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.edit_tags.body') }}</p></v-tooltip></v-btn>
            </div>
          </div>
        </div>

        <div v-if="$slots.ready" class="b-product-info-refined__hero-ready">
          <slot name="ready" />

          <div v-if="product.includes?.length" class="b-product-info-refined__ready-row">
            <v-icon size="17" aria-hidden="true">redeem</v-icon>
            <div>
              <div class="b-product-info-refined__ready-label">{{ $t('global.commons.included_in_the_product') }}</div>
              <div class="b-product-info-refined__included">
                <v-avatar v-for="include in product.includes" :key="include.id" color="transparent" rounded size="26">
                  <img :src="getShopImagePath(include.image)" :alt="include.title" />
                  <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ include.title }}</v-tooltip>
                </v-avatar>
              </div>
            </div>
            <!-- Included items are managed in the editor's General information ▸ Profiles section. -->
            <v-btn :to="{ name: IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/ ? 'Vendor_AddProduct' : 'BPageProductEdit', hash: '#general', query: { section: 'profiles' } }" variant="text" color="primary" class="sd-modern-button sd-modern-button--small" append-icon="arrow_forward">{{ $t('global.actions.edit') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.included.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.included.body') }}</p></v-tooltip></v-btn>
          </div>

          <!-- Wholesaler view: reseller stores, units they sold and the shipping area offered to them. -->
          <div v-if="product.reselling" class="b-product-info-refined__ready-row">
            <v-icon size="17" aria-hidden="true">storefront</v-icon>
            <div>
              <div class="b-product-info-refined__ready-label">{{ $t('b_product_dashboard.overview.reselling') }}</div>
              <div class="b-product-info-refined__reselling">
                <span class="sd-modern-status__dot" :class="{ 'sd-modern-status__dot--success': product.reselling_shops > 0 }" aria-hidden="true" />
                {{ $t('b_product_dashboard.overview.resold_by', product.reselling_shops || 0) }}
              </div>
              <div class="b-product-info-refined__muted">{{ $t('b_product_dashboard.overview.resold_units', product.reselling_count || 0) }}</div>
              <div v-if="shippingArea.length" class="b-product-info-refined__reselling b-product-info-refined__muted">
                {{ $t('global.commons.shipping_area') }}
                <flag v-for="country in shippingArea.slice(0, 8)" :key="country" :iso="country" :squared="false" :title="getCountryName(country)" />
                <span v-if="shippingArea.length > 8">+{{ shippingArea.length - 8 }}</span>
              </div>
            </div>
            <v-btn :to="{ name: IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/ ? 'Vendor_ProductDropShippingPage' : 'BPageProductDropshipping' }" variant="text" color="primary" class="sd-modern-button sd-modern-button--small" append-icon="arrow_forward">{{ $t('b_product_dashboard.overview.resellers') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.resellers.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.resellers.body') }}</p></v-tooltip></v-btn>
          </div>
        </div>
      </div>

      <footer class="b-product-info-refined__note-strip">
        <template v-if="note?.length">
          <v-avatar size="32"><v-img :src="getUserAvatar(note[note.length - 1].user_id)" /></v-avatar>
          <button type="button" class="b-product-info-refined__note" @click="dialog_note = true">
            <span class="b-product-info-refined__note-meta"><strong>{{ $t('b_product_dashboard.overview.team_note') }}</strong><span>{{ note[note.length - 1].user_name }} · <time>{{ getFromNowString(note[note.length - 1].date) }} · {{ getLocalDateString(note[note.length - 1].date) }}</time></span></span>
            <span class="b-product-info-refined__note-body">{{ note[note.length - 1].body }}</span>
          </button>
        </template>
        <p v-else class="b-product-info-refined__note-empty">{{ $t('b_product_dashboard.overview.no_team_note') }}</p>
        <div class="b-product-info-refined__note-actions">
          <v-btn v-if="note?.length" variant="text" color="primary" class="sd-modern-button sd-modern-button--small" @click="dialog_note = true">{{ $t('b_product_dashboard.overview.note_history', { count: note.length }) }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.note_history.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.note_history.body') }}</p></v-tooltip></v-btn>
          <v-btn variant="outlined" class="sd-modern-button sd-modern-button--small" prepend-icon="post_add" @click="dialog_note = true">{{ $t('product_admin.dashboard.info.add_note') }}<v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start"><strong class="sd-modern-tooltip__title">{{ $t('b_product_dashboard.link_help.add_note.title') }}</strong><p class="sd-modern-tooltip__body">{{ $t('b_product_dashboard.link_help.add_note.body') }}</p></v-tooltip></v-btn>
        </div>
      </footer>
    </section>

    <section
      v-if="part !== 'summary'"
      :class="[part === 'pricing' ? 'b-product-info-refined__embedded' : 'sd-modern-widget b-product-info-refined__widget', { 'b-product-info-refined__download': showDownloadPricing }]"
    >
      <header class="sd-modern-header b-product-info-refined__header">
        <b-product-overview-title :icon="showDownloadPricing ? 'file-down' : product.product_variants?.length ? 'boxes' : 'tag'">
          <h2 class="sd-modern-title-text">{{ $t(showDownloadPricing ? 'b_product_dashboard.identity.files_title' : product.product_variants?.length ? 'b_product_dashboard.identity.variants_title' : 'b_product_dashboard.identity.pricing_title') }}</h2>
          <p class="sd-modern-subtitle">
            {{ showDownloadPricing
              ? $t('b_product_dashboard.identity.files_subtitle')
              : product.product_variants?.length
                ? $t('b_product_dashboard.identity.variants_subtitle', { count: product.product_variants.length })
                : $t('b_product_dashboard.identity.pricing_subtitle') }}
          </p>
        </b-product-overview-title>
        <v-btn
          v-if="part !== 'pricing'"
          :to="{ name: IS_VENDOR_PANEL ? 'Vendor_ProductInventoryPage' : 'BPageProductInventory' }"
          variant="text"
          color="primary"
          class="sd-modern-button sd-modern-button--small"
          :append-icon="showDownloadPricing ? undefined : 'arrow_forward'"
        >
          <span v-if="showDownloadPricing" class="b-product-info-refined__download-action">
            {{ $t('product_flow.file_errors.manage_files') }}
            <arrow-right :size="16" :stroke-width="1.8" class="flip-image-rtl" aria-hidden="true" />
          </span>
          <template v-else>{{ $t('b_product_dashboard.identity.manage_inventory') }}</template>
        </v-btn>
      </header>
      <template v-if="product.product_variants?.length">
        <s-country-select v-if="add_by_dropShipping" v-model="selected_shipping_country" :filter="shipping_countries" class="max-width-field mb-3" dense hide-details item-value="alpha2" solo />
        <b-product-variants-table modern :missed-variants="missed_variants" :product="product" :profit="add_by_dropShipping" :profit-function="profitCalculate" :shipping-cost="add_by_dropShipping && parent?.shipping ? parent.shipping[selected_shipping_country] : 0" :shop="shop" @select="(variant) => $router.push({ name: IS_VENDOR_PANEL ? 'Vendor_ProductInventoryPage' : 'BPageProductInventory', query: { variant_id: variant.id } })" />
      </template>
      <template v-else-if="showDownloadPricing">
        <!-- ⬬⬬⬬⬬ Files · what a buyer downloads: totals, size by type and the largest files ⬬⬬⬬⬬ -->
        <div v-if="downloadFiles?.count" class="b-product-info-refined__download-body">
          <div class="b-product-info-refined__download-overview">
            <dl class="b-product-info-refined__download-stats">
              <div>
                <dt>{{ $t('b_product_dashboard.identity.files_stat_count') }}</dt>
                <dd>{{ numeralFormat(downloadFiles.count, '0,0') }}</dd>
              </div>
              <div>
                <dt>{{ $t('b_product_dashboard.identity.files_stat_size') }}</dt>
                <dd><bdi>{{ downloadFiles.bytes !== null ? numeralFormat(downloadFiles.bytes, '0.[0] ib') : '—' }}</bdi></dd>
              </div>
              <div>
                <dt>{{ $t('b_product_dashboard.identity.files_stat_downloads') }}</dt>
                <dd>{{ numeralFormat(downloadFiles.downloads, '0,0') }}<small>{{ $t('b_product_dashboard.identity.files_all_time') }}</small></dd>
              </div>
              <div v-if="downloadFiles.samples">
                <dt>{{ $t('b_product_dashboard.identity.files_stat_samples') }}</dt>
                <dd>{{ numeralFormat(downloadFiles.samples, '0,0') }}</dd>
              </div>
            </dl>

            <h3>{{ $t(downloadFiles.bySize ? 'b_product_dashboard.identity.files_size_by_type' : 'b_product_dashboard.identity.files_count_by_type') }}</h3>
            <!-- One whole split by type; the legend below repeats every value as text. -->
            <div class="b-product-info-refined__download-bar" role="img" :aria-label="downloadPartsLabel">
              <span v-for="part in downloadFiles.parts.filter((item) => item.value > 0)" :key="part.key" class="no-inv" :style="{ flexGrow: part.value, background: part.color }">
                <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip">{{ downloadPartText(part) }}</v-tooltip>
              </span>
            </div>
            <ul class="b-product-info-refined__download-formats" role="list">
              <li v-for="part in downloadFiles.parts" :key="part.key">
                <i class="no-inv" :style="{ background: part.color }" aria-hidden="true"></i>
                <img v-if="part.extension !== null" :src="downloadFormatIcon(part.extension)" width="20" height="20" alt="" />
                <v-icon v-else size="18" aria-hidden="true">more_horiz</v-icon>
                <span class="b-product-info-refined__download-name">
                  <bdi>{{ downloadPartName(part) }}</bdi>
                  <small>{{ $t('b_product_dashboard.identity.downloadable_file_count', part.count) }}</small>
                </span>
                <bdi v-if="downloadFiles.bySize">{{ numeralFormat(part.bytes, '0.[0] ib') }}</bdi>
                <strong>{{ numeralFormat(part.share, '0.[0]%') }}</strong>
              </li>
            </ul>
          </div>

          <div class="b-product-info-refined__download-files">
            <h3>{{ $t('b_product_dashboard.identity.files_largest') }}</h3>
            <ol class="b-product-info-refined__download-list" role="list">
              <li v-for="file in downloadFiles.largest" :key="file.key">
                <img :src="downloadFormatIcon(file.extension)" width="22" height="22" alt="" />
                <span class="b-product-info-refined__download-name">
                  <bdi :title="file.name">{{ file.name || $t('product_file.modern.unknown_format') }}</bdi>
                  <small>
                    <bdi>{{ file.size !== null ? numeralFormat(file.size, '0.[0] ib') : '—' }}</bdi>
                    <span aria-hidden="true"> · </span>{{ $t('b_product_dashboard.identity.files_downloads_count', file.downloads) }}
                  </small>
                </span>
                <span v-if="file.sample" class="sd-modern-tag">{{ $t('b_product_dashboard.identity.files_sample') }}</span>
              </li>
            </ol>
            <router-link :to="{ name: IS_VENDOR_PANEL ? 'Vendor_ProductInventoryPage' : 'BPageProductInventory' }" class="b-product-info-refined__download-more">
              {{ downloadFiles.more ? $t('b_product_dashboard.identity.files_more', downloadFiles.more) : $t('product_flow.file_errors.manage_files') }}
              <arrow-right :size="15" :stroke-width="1.8" class="flip-image-rtl" aria-hidden="true" />
            </router-link>
          </div>
        </div>
        <p v-else class="b-product-info-refined__download-body b-product-info-refined__download-empty">{{ downloadFiles ? $t('b_product_dashboard.identity.no_downloadable_files') : '—' }}</p>

        <footer class="b-product-info-refined__download-footer">
          <dl class="b-product-info-refined__download-identifiers">
            <div>
              <dt>SKU</dt>
              <dd>
                <button v-if="product.sku" :key="product.sku" v-copy="product.sku" type="button" :aria-label="`${$t('global.actions.copy')} SKU ${product.sku}`"><bdi>{{ product.sku }}</bdi></button>
                <template v-else><span aria-hidden="true">—</span><span class="b-product-info-refined__download-sr-only">{{ $t('global.commons.not_set') }}</span></template>
              </dd>
            </div>
            <div>
              <dt>MPN</dt>
              <dd>
                <button v-if="product.mpn" :key="product.mpn" v-copy="product.mpn" type="button" :aria-label="`${$t('global.actions.copy')} MPN ${product.mpn}`"><bdi>{{ product.mpn }}</bdi></button>
                <template v-else><span aria-hidden="true">—</span><span class="b-product-info-refined__download-sr-only">{{ $t('global.commons.not_set') }}</span></template>
              </dd>
            </div>
          </dl>
          <div class="b-product-info-refined__utilities">
            <v-btn :disabled="!product.sku" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.sku_barcode')" @click.stop="showBarcode(false, false)">
              <barcode :size="16" :stroke-width="1.8" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.sku_barcode') }}</v-tooltip>
            </v-btn>
            <v-btn :disabled="!product.sku" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.sku_qr')" @click.stop="showBarcode(true, false)">
              <qr-code :size="16" :stroke-width="1.8" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.sku_qr') }}</v-tooltip>
            </v-btn>
          </div>
        </footer>
      </template>
      <v-table v-else class="sd-modern-table b-product-info-refined__pricing" density="compact">
        <thead><tr><th>{{ $t('global.commons.Price') }}</th><th>{{ $t('global.commons.commission') }}</th><th>{{ $t('global.commons.Discount') }}</th><th>{{ $t('global.commons.customer_price') }}</th><th>{{ $t('global.commons.In_Stock') }}</th><th>SKU / MPN</th><th>{{ $t('global.commons.actions') }}</th></tr></thead>
        <tbody><tr>
          <td :data-label="$t('global.commons.Price')"><u-price :amount="product.price" :currency="product.currency" /></td>
          <td :data-label="$t('global.commons.commission')"><u-price :amount="product.commission" :currency="product.currency" /></td>
          <td :data-label="$t('global.commons.Discount')"><u-price :amount="product.discount" :currency="product.currency" /><u-chip-discount :percent="(100 * product.discount) / (product.price + product.commission)" class="ms-2" size="small" :start="product.dis_start" :end="product.dis_end" /><u-time-progress-bar :created-time="product.created_at" :end-time="product.dis_end" :start-time="product.dis_start" small /></td>
          <td :data-label="$t('global.commons.customer_price')"><u-price :amount="priceProductByCurrency(shop, product, null, product.currency, null, product.valuation)" :currency="product.currency" /></td>
          <td :data-label="$t('global.commons.In_Stock')"><span v-if="isPhysical || isVirtual || isService">{{ numeralFormat(product.quantity, '0.[0] a') }}</span><span v-else>—</span></td>
          <td data-label="SKU / MPN"><div v-if="product.sku">SKU: <span v-copy @click.stop>{{ product.sku }}</span></div><div v-if="product.mpn">MPN: <span v-copy @click.stop>{{ product.mpn }}</span></div></td>
          <td :data-label="$t('global.commons.actions')"><div class="b-product-info-refined__utilities">
            <v-btn :disabled="!product.sku" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.sku_barcode')" @click.stop="showBarcode(false, false)"><v-icon>fa:fas fa-barcode</v-icon><v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.sku_barcode') }}</v-tooltip></v-btn>
            <v-btn :disabled="!product.sku" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('b_product_dashboard.identity.sku_qr')" @click.stop="showBarcode(true, false)"><v-icon>fa:fas fa-qrcode</v-icon><v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('b_product_dashboard.identity.sku_qr') }}</v-tooltip></v-btn>
          </div></td>
        </tr></tbody>
      </v-table>
    </section>
  </div>
  <s-widget-box
    v-else
    :title="`<h5 class='align-items-center pb-1' title='${
      product.title
    }'>    <span class='circle ${
      product.status === ProductStatus.Open.code
        ? 'bg-success'
        : product.status === ProductStatus.Close.code
          ? 'bg-primary'
          : product.status === ProductStatus.Pending.code
            ? 'bg-warning'
            : 'bg-danger'
    } mr-sm' style='font-size: 6px;'></span> ${product.title?.limitWords(
      8,
    )}  </h5>`"
    titlePadding="150px"
  >
    <template v-slot:top-left>
      <!-- ⬬⬬⬬⬬ Embed ⬬⬬⬬⬬ -->
      <span
        caption="Embed"
        class="sub-caption inline-block -hover me-0 me-sm-3"
        title="Embed iframe code"
      >
        <v-btn icon variant="text" @click="showEmbedCode">
          <v-icon color="#111">code</v-icon>
        </v-btn>
      </span>

      <!-- ⬬⬬⬬⬬ QR CODE ⬬⬬⬬⬬ -->
      <span
        caption="Barcode"
        class="sub-caption inline-block -hover me-0"
        title="Product public link ⮕ QR Code"
      >
        <v-btn icon variant="text" @click="showBarcode(true, true)">
          <v-icon color="#111">fa:fas fa-qrcode</v-icon>
        </v-btn>
      </span>
    </template>

    <template v-slot:actions>
      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Breadcrumbs ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

      <b-product-breadcrumbs
        v-if="product?.category_id || $vuetify.display.smAndUp"
        :image-size="22"
        :product="product"
        :shop="shop"
        class="my-5 my-sm-0"
        prepend-icon="folder"
      ></b-product-breadcrumbs>

      <v-row dense class="overflow-auto hide-scroll flex-nowrap single-line">
        <v-col class="d-flex align-center">
          <v-btn
            :href="product_link"
            :title="$t('product_admin.dashboard.info.link')"
            class="me-2"
            icon
            target="_blank"
            variant="text"
          >
            <v-icon>link</v-icon>
          </v-btn>

          <b class="me-2 d-none d-sm-inline">{{ $t(shop.title) }} |</b>

          <v-btn
            @click.stop="copyToClipboard(product_link)"
            color="#000"
            class="tnt"
            size="small"
            rounded="lg"
            variant="flat"
            append-icon="content_copy"
          >
            <v-avatar class="me-2" size="14">
              <img :src="getShopImagePath(shop.icon, 96)" />
            </v-avatar>

            {{ $t("product_admin.dashboard.info.link") }}
          </v-btn>
        </v-col>
        <v-col v-if="product_external_service" class="d-flex align-center">
          <v-btn
            :href="product.external"
            class="me-2"
            icon
            target="_blank"
            variant="text"
          >
            <v-icon>link</v-icon>
          </v-btn>

          <b class="me-2 d-none d-sm-inline"
            >{{ $t(product_external_service.name) }} |</b
          >
          <v-btn
            :color="product_external_service.color"
            class="tnt"
            size="small"
            rounded="lg"
            :href="product.external"
            target="_blank"
            variant="flat"
            append-icon="open_in_new"
          >
            <img
              class="me-2"
              :src="product_external_service.image"
              height="14"
              width="auto"
            />

            {{ $t(product_external_service.actionText) }}
          </v-btn>
        </v-col>
      </v-row>
      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Messages ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

      <div class="dashed-hr my-2 mx-n5"></div>

      <v-row align="center" class="small text-muted py-2" no-gutters>
        <i class="fas fa-angle-down me-2"></i>
        {{ $t("product_admin.dashboard.info.staff_messages") }}

        <v-spacer></v-spacer>
        <v-btn
          class="tnt"
          color="primary"
          size="small"
          @click="dialog_note = true"
        >
          <v-icon class="me-1" start>post_add</v-icon>
          {{ $t("product_admin.dashboard.info.add_note") }}
        </v-btn>
      </v-row>

      <div
        v-if="note && note.length"
        class="text-start pp"
        @click="dialog_note = true"
      >
        <div class="d-flex align-center">
          <v-avatar :size="32" class="avatar-gradient -thin -staff me-2">
            <v-img :src="getUserAvatar(note[note.length - 1].user_id)" />
          </v-avatar>
          <div class="flex-grow-1" title="Sender">
            <b>{{ note[note.length - 1].user_name }}</b>
            <span class="d-block small" title="Message send time"
              >{{ getFromNowString(note[note.length - 1].date) }}
              ●
              {{ getLocalDateString(note[note.length - 1].date) }}</span
            >
          </div>
        </div>
        <div class="typo-body my-2">
          {{ note[note.length - 1].body }}
        </div>
      </div>

      <div class="dashed-hr my-2 mx-n5"></div>

      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Tags ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <v-row align="center" class="small text-muted py-2" no-gutters>
        <i class="fas fa-angle-down me-2"></i>
        {{ $t("product_admin.dashboard.info.product_tags") }}

        <v-spacer></v-spacer>
        <v-btn
          class="tnt"
          color="primary"
          size="small"
          @click="dialog_tags = true"
        >
          <v-icon class="me-1" start>label</v-icon>

          {{ $t("product_admin.dashboard.info.edit_tags") }}
        </v-btn>
      </v-row>

      <div class="text-start">
        <v-chip
          v-if="product.map"
          class="ma-1"
          color="#fafafa"
          variant="flat"
          key="-map"
        >
          <flag
            v-if="product.map.country"
            :iso="product.map.country"
            :squared="false"
            class="me-2"
          />
          {{ product.map.title }}

          <v-tooltip
            activator="parent"
            max-width="320"
            content-class="bg-black text-start"
          >
            <b>Map Tag</b>
            <div>
              {{ MapHelper.GenerateFullAddressFromMapInfo(product.map) }}
            </div>
          </v-tooltip>
        </v-chip>

        <v-chip
          v-for="item in product.tags"
          :key="item"
          :title="`Tag: ${item}`"
          class="ma-1"
          color="#fafafa"
          variant="flat"
        >
          <v-avatar
            :color="item ? item.toColor(true) : '#333'"
            class="text-white"
            start
            >{{ item?.slice(0, 1).toUpperCase() }}
          </v-avatar>
          {{ item }}
        </v-chip>
      </div>

      <div class="dashed-hr my-2 mx-n5"></div>

      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ reselling ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <v-row
        v-if="product.reselling"
        class="shadow-paper rounded-18px border-between -hide-sm mb-3 mt-5 text-center mx-2 bg-white"
        no-gutters
      >
        <div class="p-2 m-2 pe-4">
          <p class="my-2 small">{{ $t("global.commons.drop_shipping") }}</p>

          <img
            height="32"
            src="../../../../assets/icons/dropshipping.svg"
            width="32"
          />
        </div>

        <div v-if="product.shipping" class="p-2 m-2 flex-grow-1">
          <p class="my-2 small">{{ $t("global.commons.shipping_area") }}</p>
          <flag
            v-for="country in Object.keys(product.shipping)?.limit(10)"
            :key="country"
            :iso="country"
            :squared="false"
            :title="getCountryName(country)"
            class="me-2"
          />
          <span
            v-if="Object.values(product.shipping).length > 10"
            class="mx-1 text-subtitle-2"
          >
            {{ Object.values(product.shipping).length - 1 }}
            {{ $t("global.commons.more") }}
            <v-icon class="mx-1">more_horiz</v-icon>
          </span>
        </div>

        <div class="p-2 m-2 flex-grow-1">
          <p class="my-2 small">
            <v-icon class="me-1">storefront</v-icon>
            Reselling shops
          </p>
          <b>{{ product.reselling_shops }}</b>
        </div>

        <div class="p-2 m-2 flex-grow-1">
          <p class="my-2 small">
            <v-icon class="me-1">conveyor_belt</v-icon>
            Reselling count
          </p>
          <b>{{ product.reselling_count }}</b>
        </div>
      </v-row>
    </template>

    <v-row no-gutters>
      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Start variants list ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

      <v-col
        v-if="product.product_variants && product.product_variants.length"
        class="pb-3"
        cols="12"
      >
        <v-row align="center" class="small text-muted py-2" no-gutters>
          <i class="fas fa-angle-down me-2"></i>
          {{ $t("global.commons.Variants") }}
        </v-row>

        <s-country-select
          v-if="add_by_dropShipping"
          v-model="selected_shipping_country"
          :filter="shipping_countries"
          class="max-width-field m-2"
          dense
          hide-details
          item-value="alpha2"
          solo
        ></s-country-select>

        <b-product-variants-table
          :missed-variants="missed_variants"
          :product="product"
          :profit="add_by_dropShipping"
          :profit-function="profitCalculate"
          :shipping-cost="
            add_by_dropShipping && parent && parent.shipping
              ? parent.shipping[selected_shipping_country]
              : 0
          "
          :shop="shop"
          @select="
            (product_variant) => {
              $router.push({
                name: 'BPageProductInventory',
                query: { variant_id: product_variant.id },
              });
            }
          "
        >
        </b-product-variants-table>
      </v-col>
      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ End variants list ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->

      <!-- ------------------- Start No variants list ------------------- -->

      <v-col v-else class="pb-3 mb-3" cols="12">
        <v-row
          v-if="isPhysical || isVirtual"
          align="center"
          class="small text-muted py-2"
          no-gutters
        >
          <i class="fas fa-angle-down me-2"></i>
          {{ $t("global.commons.No_variants") }}
        </v-row>
        <v-table class="rounded-lg overflow-hidden" density="compact">
          <template v-slot:default>
            <thead>
              <tr>
                <th class="text-center">{{ $t("global.commons.Price") }}</th>
                <th class="text-center">{{ $t("global.commons.VAT") }}</th>
                <th class="text-center">
                  {{ $t("global.commons.Discount") }}
                </th>
                <th class="text-center">
                  {{ $t("global.commons.In_Stock") }}
                </th>
                <th class="text-left">SKU / MPN</th>
                <th></th>
              </tr>
            </thead>
            <tbody class="text-center">
              <tr>
                <td>
                  <u-price
                    :amount="product.price"
                    :currency="product.currency"
                  ></u-price>
                </td>
                <td>
                  <u-price
                    :amount="product.commission"
                    :currency="product.currency"
                  ></u-price>
                </td>

                <td>
                  <u-price
                    :amount="product.discount"
                    :currency="product.currency"
                  ></u-price>

                  <u-chip-discount
                    :percent="
                      (100 * product.discount) /
                      (product.price + product.commission)
                    "
                    class="ms-2"
                    size="small"
                    :start="product.dis_start"
                    :end="product.dis_end"
                  ></u-chip-discount>

                  <u-time-progress-bar
                    :created-time="product.created_at"
                    :end-time="product.dis_end"
                    :start-time="product.dis_start"
                    class="max-width-field mx-auto"
                    small
                  />
                </td>

                <td v-if="isPhysical || isVirtual || isService" dir="ltr">
                  {{ numeralFormat(product.quantity, "0.[0] a") }}
                </td>
                <td v-else-if="isFile" class="pt-2" dir="ltr">
                  <s-files-group :files="product.files"></s-files-group>
                </td>

                <td class="text-left">
                  <span v-if="product.sku"
                    ><small>SKU:</small> {{ product.sku }}<br
                  /></span>
                  <span v-if="product.mpn"
                    ><small>MPN:</small> {{ product.mpn }}</span
                  >
                </td>

                <td class="text-center">
                  <v-btn
                    :disabled="!product.sku"
                    :title="product.sku"
                    class="mx-1"
                    icon
                    variant="text"
                    @click.stop="showBarcode(false, false)"
                  >
                    <v-icon>fa:fas fa-barcode</v-icon>
                  </v-btn>
                  <v-btn
                    :disabled="!product.sku"
                    :title="product.sku"
                    class="mx-1"
                    icon
                    variant="text"
                    @click.stop="showBarcode(true, false)"
                  >
                    <v-icon>fa:fas fa-qrcode</v-icon>
                  </v-btn>
                </td>
              </tr>
            </tbody>
          </template>
        </v-table>
      </v-col>

      <!-- ------------------- End No variants list ------------------- -->

      <v-col class="border-end-grater-xs pa-1 text-center" cols="12" sm="4">
        <div class="d-flex align-center text-start justify-sm-center justify-start">
          <img
            :src="getProductTypeImage(product.type)"
            class="me-2 flex-grow-0"
            height="38"
          />
          <div class="flex-grow-0">
            <b>{{ getProductTypeName(product.type) }}</b>
            <small class="d-block"
              >{{ $t("product_admin.dashboard.info.type") }}
            </small>
          </div>
        </div>
      </v-col>

      <v-col class="border-end-grater-xs pa-1 text-center" cols="12" sm="4">
        <div class="d-flex align-center text-start justify-sm-center justify-start">
          <u-avatar-folder
            :size="38"
            :border-size="4"
            class="me-2 flex-grow-0"
            is-amber
            :src="
              product.category
                ? getShopImagePath(product.category.icon, 64)
                : undefined
            "
            hide-side-icon
            elevated
            placeholder-icon="home"
          >
          </u-avatar-folder>
          <div class="flex-grow-0">
            <b>
              {{
                product.category
                  ? product.category.title
                  : $t("global.commons.home")
              }}</b
            >
            <small class="d-block">{{
              $t("product_admin.dashboard.info.category")
            }}</small>
          </div>
        </div>
      </v-col>

      <v-col class="pa-1 text-center" cols="12" sm="4">
        <template v-if="product.inputs?.length || product.outputs?.length">
          <p v-if="product.inputs?.length">
            {{ $t("product_admin.dashboard.info.inputs") }}

            <i class="far fa-check-circle text-success" />
          </p>
          <p v-if="product.outputs?.length">
            {{ $t("product_admin.dashboard.info.outputs") }}

            <i class="far fa-check-circle text-success" />
          </p>

          <p class="text-muted mb-0 mt-2">
            <small>
              {{ $t("product_admin.dashboard.info.user_data_form") }}
            </small>
          </p>
        </template>
        <div v-if="product.includes?.length" class="text-start text-sm-center">
          <b class="d-block small">
            {{ $t("global.commons.included_in_the_product") }}
          </b>

          <v-avatar
            v-for="include in product.includes"
            :key="include.id"
            :title="include.title"
            class="ma-1 hover-scale"
            color="transparent"
            rounded
            size="36"
          >
            <img :src="getShopImagePath(include.image)" />
          </v-avatar>
        </div>
      </v-col>
    </v-row>

  </s-widget-box>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Dialog > QR Code ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <b-product-barcode
      v-model="show_barcode"
      :barcode2d="barcode2d"
      :link-mode="link_mode"
      :product="product"
      :shop="shop"
      :variant="null"
    >
    </b-product-barcode>

    <!-- █████████████████████ Dialog > Note Messages █████████████████████ -->

    <b-note-dialog
      v-model="dialog_note"
      :add-url="
        () =>
          IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.POST_MY_VENDOR_PRODUCT_ADD_NOTE(
                $route.params.vendor_id,
                product.id,
              )
            : window.API.POST_PRODUCT_ADD_NOTE(shop.id, product.id)
      "
      :delete-url="
        (index) =>
          IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.DELETE_MY_VENDOR_PRODUCT_NOTE(
                $route.params.vendor_id,
                product.id,
                index,
              )
            : window.API.DELETE_PRODUCT_NOTE(shop.id, product.id, index)
      "
      :icon="getShopImagePath(product.icon, 128)"
      :target="product"
      :title="product.title"
    ></b-note-dialog>

    <!-- █████████████████████ Dialog > Edit Tags █████████████████████ -->
    <b-product-tags-dialog
      v-model="dialog_tags"
      :product="product"
      :icon="product.icon ? getShopImagePath(product.icon, 128) : null"
    />

    <!-- ██████████████████████ Dialog iframe ██████████████████████ -->

    <v-dialog
      v-model="show_iframe_code"
      :fullscreen="$vuetify.display.smAndDown"
      max-width="1000"
      scrollable
      :aria-label="$t('b_product_dashboard.embed.title')"
      transition="dialog-bottom-transition"
    >
      <v-card class="sd-modern-widget b-product-embed-dialog text-start" :class="{ 'b-product-embed-dialog--fullscreen': $vuetify.display.smAndDown }" :theme="USER()?.preferences?.dark ? 'dark' : 'light'">
        <header class="b-product-embed-dialog__header">
          <div class="b-product-embed-dialog__identity">
            <v-avatar rounded="lg" size="34">
              <v-img v-if="product.icon" :src="getShopImagePath(product.icon, 128)" :alt="product.title" />
              <img v-else :src="getProductTypeImage(product.type)" alt="" />
            </v-avatar>
            <div><h2>{{ $t('b_product_dashboard.embed.title') }}</h2><p class="sd-modern-muted">{{ $t('b_product_dashboard.embed.subtitle') }}</p></div>
          </div>
          <v-btn icon variant="text" class="sd-modern-icon-button" :aria-label="$t('global.actions.close')" @click="show_iframe_code = false"><v-icon>close</v-icon><v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('global.actions.close') }}</v-tooltip></v-btn>
        </header>
        <v-card-text class="b-product-embed-dialog__body">
          <div class="b-product-embed-dialog__toolbar">
            <span class="b-product-embed-dialog__preview-label"><v-icon size="16">web_asset</v-icon>{{ $t('b_product_dashboard.embed.preview') }}</span>
            <div class="b-product-embed-dialog__sizes" role="group" :aria-label="$t('b_product_dashboard.embed.preview_width')">
              <v-btn variant="text" :aria-pressed="embed_preview === 'desktop'" prepend-icon="desktop_windows" @click="embed_preview = 'desktop'">{{ $t('b_product_dashboard.embed.desktop') }}</v-btn>
              <v-btn variant="text" :aria-pressed="embed_preview === 'mobile'" prepend-icon="smartphone" @click="embed_preview = 'mobile'">{{ $t('b_product_dashboard.embed.mobile') }}</v-btn>
            </div>
          </div>
          <div class="b-product-embed-dialog__preview-well">
            <div class="b-product-embed-dialog__preview" :class="{ 'b-product-embed-dialog__preview--mobile': embed_preview === 'mobile' }">
              <iframe :src="iframe_preview_src" :title="product.title" width="100%" height="640" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
          </div>
          <details open class="b-product-embed-dialog__code">
            <summary><span><v-icon size="16">code</v-icon>{{ $t('b_product_dashboard.embed.code') }}</span><v-icon size="16">expand_more</v-icon></summary>
            <p class="sd-modern-muted">{{ $t('b_product_dashboard.embed.help') }}</p>
            <pre dir="ltr"><code>{{ iframe_code }}</code></pre>
          </details>
        </v-card-text>
        <v-card-actions class="b-product-embed-dialog__actions">
          <v-btn variant="text" class="sd-modern-button sd-modern-button--form" @click="show_iframe_code = false">{{ $t('global.actions.close') }}</v-btn>
          <v-btn color="primary" variant="elevated" class="sd-modern-button sd-modern-button--form sd-modern-button--primary" prepend-icon="content_copy" @click="copyToClipboard(iframe_code)">{{ $t('b_product_dashboard.embed.copy') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
</template>

<script lang="ts">
import SWidgetBox from "../../../../ui/widget/box/SWidgetBox.vue";
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import UTimeProgressBar from "../../../../ui/time/progress-bar/UTimeProgressBar.vue";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import BProductVariantsTable from "../../variants/table/BProductVariantsTable.vue";
import SCountrySelect from "../../../../ui/country/select/SCountrySelect.vue";
import BNoteDialog from "../../../note/dialog/BNoteDialog.vue";
import BProductTagsDialog from "../../../product/tags/dialog/BProductTagsDialog.vue";
import SFilesGroup from "../../../../ui/file/group/SFilesGroup.vue";

import BProductBreadcrumbs from "../../../product/breadcrumbs/BProductBreadcrumbs.vue";
import { ProductStatus } from "@selldone/core-js/enums/product/ProductStatus";
import { ProductEmbedHelper } from "@selldone/core-js/helper/embed/ProductEmbedHelper";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import { MapHelper, ShopURLs } from "@selldone/core-js";
import { ProductExternal } from "@selldone/components-vue/storefront/product/external/button/ProductExternal.ts";
import UChipDiscount from "@selldone/components-vue/ui/chip/discount/UChipDiscount.vue";
import { defineAsyncComponent } from "vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import { ArrowRight, Barcode, QrCode } from "@lucide/vue";
import { FileHelper } from "@selldone/core-js/utils";

// Validated categorical order (blue, orange, aqua, yellow) and a neutral fold for the remaining types.
const FILE_TYPE_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600"];
const FILE_TYPE_OTHER_COLOR = "#8f8f8f";

export default {
  name: "BProductInfoAbstractView",
  mixins: [DateMixin, ProductMixin],

  components: {
    ArrowRight,
    Barcode,
    BProductOverviewTitle,
    QrCode,
    UChipDiscount,
    UAvatarFolder,
    BProductBreadcrumbs,
    SFilesGroup,
    BProductTagsDialog,
    BNoteDialog,
    BProductBarcode: defineAsyncComponent(
      () =>
        import(
          "@selldone/components-vue/backoffice/product/barcode/BProductBarcode.vue"
        ),
    ),

    SCountrySelect,
    BProductVariantsTable,
    UTimeProgressBar,
    SWidgetBox,
  },
  props: {
    modern: Boolean,
    // Modern overview split: "summary" (product summary card) or "pricing" (variants inside the inventory card).
    part: { type: String, default: null },
    shop: {
      required: true,
      type: Object,
    },
    product: {
      required: true,
      type: Object,
    },
    productData: {
      required: true,
      type: Array,
    },
  },

  data: () => ({
    ProductType: ProductType,

    MapHelper: MapHelper,
    ProductStatus: ProductStatus,
    selected_shipping_country: null,

    show_barcode: false,
    barcode2d: false,
    link_mode: false,

    //---------------------------
    dialog_note: false,

    dialog_tags: false,

    //---------------------------
    embed_preview: "desktop",
    show_iframe_code: false,
  }),
  computed: {
    iframe_code() {
      return ProductEmbedHelper.ProductIframe(this.shop, this.product);
    },
    iframe_preview_src() {
      const url = new URL(ProductEmbedHelper.ProductIframeUrl(this.shop, this.product));
      const locale = typeof this.$i18n.locale === "string" ? this.$i18n.locale : this.$i18n.locale?.value;
      if (locale) url.searchParams.set("lang", locale);
      url.searchParams.set("theme", this.USER()?.preferences?.dark ? "dark" : "light");
      return url.href;
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    add_by_dropShipping() {
      return !!this.product.parent_id;
    },
    parent() {
      return this.product.parent;
    },

    product_link() {
      let domain = ShopURLs.MainShopUrl(this.shop);
      return `${domain}/product/${this.product.id}`;
    },

    isVirtual() {
      return this.product && this.product.type === ProductType.VIRTUAL.code;
    },
    isPhysical() {
      return this.product && this.product.type === ProductType.PHYSICAL.code;
    },

    isFile() {
      return this.product && this.product.type === ProductType.FILE.code;
    },
    showDownloadPricing() {
      return this.isFile && !this.product.product_variants?.length;
    },
    // A product-level discount that has not ended, for the summary line; variants carry their own discounts.
    discount() {
      if (this.product.product_variants?.length) return null;
      const base = Number(this.product.price) + Number(this.product.commission ?? 0);
      const rate = Number(this.product.discount) / base;
      if (!(base > 0 && Number.isFinite(rate) && rate > 0)) return null;
      const now = Date.now();
      if (this.product.dis_end && new Date(this.product.dis_end).getTime() <= now) return null;
      const upcoming = !!this.product.dis_start && new Date(this.product.dis_start).getTime() > now;
      return { rate, upcoming, date: upcoming ? this.product.dis_start : this.product.dis_end || null };
    },
    // Completed files: totals, size (or count when a size is unknown) by type with four named types at most, and the largest files.
    downloadFiles() {
      if (!Array.isArray(this.product.files)) return null;

      const files = this.product.files
        .filter((file) => file && !file.uploading)
        .map((file) => {
          const name = typeof file.name === "string" ? file.name : "";
          const dot = name.lastIndexOf(".");
          return {
            key: file.id ?? name,
            name,
            extension: dot > 0 ? name.slice(dot + 1).toUpperCase() : "",
            size: Number.isSafeInteger(file.size) && file.size >= 0 ? file.size : null,
            downloads: Number(file.downloads) > 0 ? Number(file.downloads) : 0,
            sample: !!file.sample,
          };
        });
      const bytes = files.every((file) => file.size !== null)
        ? files.reduce((sum, file) => sum + file.size, 0)
        : null;
      const bySize = bytes !== null && bytes > 0;

      const groups = new Map<string, { extension: string; count: number; bytes: number }>();
      for (const file of files) {
        const group = groups.get(file.extension) ?? { extension: file.extension, count: 0, bytes: 0 };
        group.count++;
        group.bytes += file.size ?? 0;
        groups.set(file.extension, group);
      }
      const measure = (group) => (bySize ? group.bytes : group.count);
      const sorted = [...groups.values()].sort((a, b) => measure(b) - measure(a) || b.count - a.count);
      const total = bySize ? bytes : files.length;
      const part = (group, color, extension = group.extension) => ({
        key: extension ?? "other", extension, count: group.count, bytes: group.bytes,
        value: measure(group), share: total ? measure(group) / total : 0, color,
      });
      // Four hues in fixed order; one leftover type keeps its name in the neutral color, more fold into "Other".
      const parts = sorted.slice(0, FILE_TYPE_COLORS.length).map((group, index) => part(group, FILE_TYPE_COLORS[index]));
      const rest = sorted.slice(FILE_TYPE_COLORS.length);
      if (rest.length === 1) parts.push(part(rest[0], FILE_TYPE_OTHER_COLOR));
      else if (rest.length)
        parts.push(part(rest.reduce((sum, group) => ({ count: sum.count + group.count, bytes: sum.bytes + group.bytes }), { count: 0, bytes: 0 }), FILE_TYPE_OTHER_COLOR, null));

      const largest = [...files].sort((a, b) => (b.size ?? -1) - (a.size ?? -1)).slice(0, 5);
      return {
        count: files.length,
        bytes,
        bySize,
        downloads: files.reduce((sum, file) => sum + file.downloads, 0),
        samples: files.filter((file) => file.sample).length,
        parts,
        largest,
        more: files.length - largest.length,
      };
    },
    downloadPartsLabel() {
      const title = this.$t(this.downloadFiles?.bySize ? "b_product_dashboard.identity.files_size_by_type" : "b_product_dashboard.identity.files_count_by_type");
      return `${title}: ${(this.downloadFiles?.parts || []).map((part) => this.downloadPartText(part)).join(", ")}`;
    },
    isService() {
      return this.product && this.product.type === ProductType.SERVICE.code;
    },

    shipping_countries() {
      if (!this.parent || !this.parent.shipping) return [];
      return Object.keys(this.parent.shipping);
    },
    missed_variants() {
      if (!this.add_by_dropShipping) return null;
      return this.parent.product_variants.filter(
        (variant) =>
          !this.product.product_variants.some(
            (it) => it.parent_id === variant.id,
          ),
      );
    },

    note() {
      return this.product.note;
    },
    formFields() {
      const count = (fields) => (Array.isArray(fields) ? fields.length : 0);
      return { inputs: count(this.product.inputs), outputs: count(this.product.outputs) };
    },
    shippingArea() {
      return this.product.shipping ? Object.keys(this.product.shipping) : [];
    },
    gallery() {
      return (this.product.images || []).filter((image) => image?.path && image.path !== this.product.icon);
    },
    // Same range as the Ready to sell pricing row: variants with their own price.
    price_range() {
      let min = this.product.price;
      let max = this.product.price;
      this.product.product_variants?.forEach((variant) => {
        if (!variant.pricing) return;
        if (variant.price < min) min = variant.price;
        if (variant.price > max) max = variant.price;
      });
      return { min, max };
    },

    //-------------------------- External (Amazon, Airbnb) --------------------------

    product_external_service() {
      return ProductExternal.getServiceData(this.product.external);
    },
  },

  created() {
    this.selected_shipping_country = this.shipping_countries.length
      ? this.shipping_countries[0]
      : null;
  },
  methods: {
    downloadFormatIcon(extension: string) {
      return FileHelper.GetFileExtensionImage(extension.toLowerCase());
    },
    downloadPartName(part) {
      if (part.extension === null) return this.$t("b_product_dashboard.identity.files_other");
      return part.extension || this.$t("product_file.modern.unknown_format");
    },
    downloadPartText(part) {
      const amount = this.downloadFiles?.bySize
        ? this.numeralFormat(part.bytes, "0.[0] ib")
        : this.$t("b_product_dashboard.identity.downloadable_file_count", part.count);
      return `${this.downloadPartName(part)} · ${amount} · ${this.numeralFormat(part.share, "0.[0]%")}`;
    },
    showBarcode(barcode2d, link_mode) {
      this.barcode2d = barcode2d;
      this.show_barcode = true;
      this.link_mode = link_mode;
    },

    profitCalculate(product, variant) {
      const parent_variant = this.parent.product_variants.find(
        (it) => it.id === variant.parent_id,
      );
      if (!parent_variant) return null;

      const current_product_cost = this.priceProductByCurrency(
        this.shop,
        this.product,
        variant,
        this.product.currency,
        null,
        this.product.valuation,
      );
      const main_product_cost =
        this.priceProductByCurrency(
          this.parent.shop,
          this.parent,
          parent_variant,
          this.parent.currency,
          null,
          this.parent.valuation,
        ) - this.parent.commission; // Commission is for middle seller!

      return current_product_cost - main_product_cost;
    },

    showEmbedCode() {
      this.embed_preview = "desktop";
      this.show_iframe_code = true;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-embed-dialog.v-card {
  padding: 0;
  border-radius: 16px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;

  &.b-product-embed-dialog--fullscreen { border-radius: 0; }
  .b-product-embed-dialog__header { display: flex; flex: 0 0 auto; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 22px 24px 20px; }
  .b-product-embed-dialog__identity { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
  .b-product-embed-dialog__identity > .v-avatar { flex-shrink: 0; margin-block-start: 1px; }
  .b-product-embed-dialog__identity > div { min-width: 0; }
  h2 { margin: 0; font-size: 18px; font-weight: 500; line-height: 27px; overflow-wrap: anywhere; }
  .b-product-embed-dialog__header p { margin: 3px 0 0; font-size: 13px; line-height: 20px; }
  .b-product-embed-dialog__body { padding: 0 24px 20px; min-height: 0; }
  .b-product-embed-dialog__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-block-end: 12px; }
  .b-product-embed-dialog__preview-label { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; }
  .b-product-embed-dialog__preview-label > .v-icon { color: var(--sd-modern-muted); }
  .b-product-embed-dialog__sizes { display: inline-flex; align-items: center; gap: 3px; padding: 3px; border-radius: 8px; background: var(--sd-modern-inset); }
  .b-product-embed-dialog__sizes > .v-btn {
    min-height: 30px;
    height: auto;
    padding: 4px 9px;
    border-radius: 6px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 400;
    line-height: 20px;
    letter-spacing: 0;
    text-transform: none;
    color: var(--sd-modern-muted);
  }
  .b-product-embed-dialog__sizes > .v-btn[aria-pressed="true"] { background: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface)); box-shadow: 0 1px 4px rgba(var(--v-theme-on-surface), .08); }
  .b-product-embed-dialog__sizes :deep(.v-btn__content) { font: inherit; letter-spacing: inherit; }
  .b-product-embed-dialog__sizes :deep(.v-icon) { font-size: 15px; width: 15px; height: 15px; }
  .b-product-embed-dialog__preview-well { padding: 14px; background: var(--sd-modern-inset); border: 1px solid var(--sd-modern-border); border-radius: 12px; }
  .b-product-embed-dialog__preview { width: 100%; max-width: 100%; margin-inline: auto; overflow: hidden; border-radius: 8px; background: rgb(var(--v-theme-surface)); }
  .b-product-embed-dialog__preview--mobile { max-width: 360px; }
  .b-product-embed-dialog__preview > iframe { display: block; width: 100%; max-width: 100%; height: 640px; border: 0; }
  .b-product-embed-dialog__code { margin-block-start: 20px; }
  .b-product-embed-dialog__code > summary { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px; list-style: none; font-size: 13px; font-weight: 500; cursor: pointer; }
  .b-product-embed-dialog__code > summary::-webkit-details-marker { display: none; }
  .b-product-embed-dialog__code > summary > span { display: inline-flex; align-items: center; gap: 8px; }
  .b-product-embed-dialog__code[open] > summary > .v-icon { transform: rotate(180deg); }
  .b-product-embed-dialog__code p { max-width: 72ch; margin: 6px 0 10px; font-size: 13px; line-height: 20px; }
  .b-product-embed-dialog__code pre { margin: 0; padding: 12px 14px; border: 1px solid var(--sd-modern-border); border-radius: 8px; background: var(--sd-modern-inset); color: inherit; text-align: start; white-space: pre-wrap; overflow-wrap: anywhere; font-family: "SFMono-Regular", Consolas, monospace; font-size: 12px; line-height: 19px; }
  .b-product-embed-dialog__code code { background: transparent; padding: 0; color: inherit; font: inherit; font-family: "SFMono-Regular", Consolas, monospace !important; }
  .b-product-embed-dialog__actions { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; padding: 14px 24px 18px; border-block-start: 1px solid var(--sd-modern-border); }
}

@media (max-width: 420px) {
  .b-product-embed-dialog.v-card {
    .b-product-embed-dialog__header { padding: 16px 14px; gap: 8px; }
    .b-product-embed-dialog__identity { gap: 9px; }
    .b-product-embed-dialog__body { padding: 0 12px 16px; }
    .b-product-embed-dialog__preview-well { padding: 6px; }
    .b-product-embed-dialog__actions { padding: 12px 14px 14px; }
  }
}

@media (max-width: 600px), (pointer: coarse) {
  .b-product-embed-dialog.v-card {
    .b-product-embed-dialog__sizes > .v-btn, .b-product-embed-dialog__code > summary { min-height: 44px; }
  }
}

.b-product-info-refined {
  display: grid;
  gap: 20px;
  min-width: 0;

  &__widget.sd-modern-widget {
    padding: 22px;
    border-radius: 15px;
    font-size: 14px;
    line-height: 1.6;
  }

  &__header {
    align-items: flex-start;
    margin-block-end: 18px;
    gap: 12px;
  }

  .sd-modern-title {
    flex: 1 1 220px;
  }

  &__utilities {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 6px;
    flex-shrink: 0;
  }

  // Product summary: identity on the start side, Ready to sell beside it, latest team note below.
  &__hero.sd-modern-widget {
    padding: 0;
    overflow: hidden;
    border-radius: 15px;
    font-size: 14px;
    line-height: 1.5;
    container: product-summary / inline-size;
  }
  &__hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  }
  &__hero-grid--single { grid-template-columns: minmax(0, 1fr); }
  &__hero-identity {
    display: grid;
    grid-template-columns: 132px minmax(0, 1fr);
    gap: 20px;
    align-content: start;
    min-width: 0;
    padding: 22px;
  }
  &__cover {
    display: grid;
    place-items: center;
    width: 132px;
    height: 132px;
    border-radius: 14px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    img { width: 116px; height: 116px; object-fit: contain; }
  }
  &__thumbs {
    display: flex;
    gap: 4px;
    margin-block-start: 6px;
    img, a {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--sd-modern-border);
      object-fit: cover;
      background: rgb(var(--v-theme-surface));
    }
  }
  &__thumbs-more {
    display: grid;
    place-items: center;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 500;
    text-decoration: none;
  }
  &__hero-details {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
  &__links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 10px;
    min-width: 0;
    font-size: 12px;
    line-height: 19px;
  }
  &__title {
    margin: 0;
    font-size: 20px;
    line-height: 27px;
    font-weight: 600;
    letter-spacing: -.2px;
    overflow-wrap: anywhere;
  }
  &__title-en {
    display: -webkit-box;
    margin: 3px 0 0;
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  &__price {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
    font-variant-numeric: tabular-nums;
    strong { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 6px; font-size: 22px; line-height: 28px; font-weight: 600; }
    > span { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 4px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
    :deep(.cur-name) { font-size: 12px !important; font-weight: 400; color: var(--sd-modern-muted); }
  }
  &__chips, &__tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
    .sd-modern-tag { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; overflow-wrap: anywhere; }
  }
  // Monospace capitals run small beside the UI font, so the code is one pixel larger on the same line height.
  &__code { font-family: "SFMono-Regular", Consolas, monospace; font-size: 13px; font-weight: 500; line-height: 18px; cursor: copy; }
  // v-copy adds the shared underline hint; its bottom padding would stretch the chip and raise the code.
  &__code.animate-underline {
    padding-bottom: 0;
    &::before, &::after { bottom: -3px; }
  }
  &__tags-icon { color: var(--sd-modern-muted); }

  &__hero-ready {
    min-width: 0;
    padding: 18px 22px 8px;
    border-inline-start: 1px solid var(--sd-modern-border);
    background: color-mix(in srgb, rgb(var(--v-theme-surface)) 98%, rgb(var(--v-theme-on-surface)));
  }
  &__ready-row {
    display: grid;
    grid-template-columns: 17px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: start;
    padding: 10px 0;
    border-block-start: 1px solid var(--sd-modern-border);
    font-size: 13px;
    line-height: 20px;
    > .v-icon, > img { margin-block-start: 1px; }
  }
  &__ready-label, &__muted { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__included { display: flex; flex-wrap: wrap; gap: 4px; margin-block-start: 2px; }
  &__included .v-avatar { border: 1px solid var(--sd-modern-border); }
  &__reselling { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }

  &__note-strip {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 22px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  &__note {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    text-align: start;
    font: inherit;
    cursor: pointer;
  }
  &__note-meta { display: flex; flex-wrap: wrap; gap: 2px 8px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__note-meta strong { color: rgb(var(--v-theme-on-surface)); font-weight: 600; }
  &__note-body {
    display: -webkit-box;
    margin-block-start: 2px;
    overflow: hidden;
    overflow-wrap: anywhere;
    font-size: 13px;
    line-height: 20px;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  &__note-empty { flex: 1; margin: 6px 0 0; color: var(--sd-modern-muted); font-size: 13px; }
  &__note-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px; flex: none; }

  :deep(.b-product-info-refined__breadcrumb.s--breadcrumb-image) {
    flex: 0 1 auto;
    width: auto;
    max-width: 100%;
    min-width: 0;
  }
  :deep(.b-product-info-refined__breadcrumb > .v-breadcrumbs) {
    padding: 0;
    margin: 0;
    min-height: 32px;
    flex-wrap: wrap;
    font-size: 12px;
    line-height: 19px;
    white-space: normal;
  }
  :deep(.b-product-info-refined__breadcrumb .v-breadcrumbs-item) { padding: 0; }
  :deep(.b-product-info-refined__breadcrumb .v-breadcrumbs-divider) { padding-inline: 8px; }
  :deep(.b-product-info-refined__breadcrumb > div > .v-btn) {
    width: auto !important;
    min-width: 0;
    min-height: 32px;
    height: auto;
    justify-content: flex-start;
    padding: 6px 0;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 19px;
    letter-spacing: 0;
    text-transform: none;
  }
  :deep(.b-product-info-refined__breadcrumb .v-btn__content) { font: inherit; letter-spacing: inherit; }
  :deep(.b-product-info-refined__breadcrumb .v-icon) { font-size: 16px; width: 16px; height: 16px; }

  // Variants & pricing inside the Inventory & variants card.
  &__embedded {
    min-width: 0;
    margin-block-start: 22px;
    .b-product-info-refined__header { margin-block-end: 10px; }
    .sd-modern-title-text { font-size: 14px; font-weight: 600; line-height: 22px; }
  }
  &__pricing { font-size: 12px; }
  &__pricing :deep(td) { overflow-wrap: anywhere; }
}

@container product-summary (max-width: 820px) {
  .b-product-info-refined__hero-grid { grid-template-columns: minmax(0, 1fr); }
  .b-product-info-refined__hero-ready { border-inline-start: 0; border-block-start: 1px solid var(--sd-modern-border); }
}
@container product-summary (max-width: 520px) {
  .b-product-info-refined__hero-identity { grid-template-columns: minmax(0, 1fr); padding: 16px 12px; }
  .b-product-info-refined__hero-ready { padding: 14px 12px 6px; }
  .b-product-info-refined__note-strip { flex-wrap: wrap; padding: 12px; }
  .b-product-info-refined__note-actions { width: 100%; justify-content: flex-start; }
}

.b-product-info-refined__download {
  container: product-downloads / inline-size;

  .b-product-info-refined__header { align-items: center; }

  &-action {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding-block-end: 2px;
    border-block-end: 1px solid currentColor;
    font-size: var(--sd-modern-font-small);
    svg { flex: none; }
  }

  &-body {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-block: 1px solid var(--sd-modern-border);
  }

  &-overview, &-files {
    min-width: 0;
    padding-block: 16px;

    h3 { margin: 0; font-size: var(--sd-modern-font-small); font-weight: 650; line-height: 18px; }
  }

  &-overview { padding-inline-end: 24px; }
  &-files { display: flex; flex-direction: column; padding-inline-start: 24px; border-inline-start: 1px solid var(--sd-modern-border); }

  // Totals: small label over a medium tabular figure.
  &-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 28px;
    margin: 0 0 18px;

    dt { color: var(--sd-modern-muted); font-size: 12px; line-height: 16px; }
    dd {
      display: flex;
      align-items: baseline;
      gap: 6px;
      margin: 2px 0 0;
      font-size: 20px;
      font-weight: 650;
      line-height: 26px;
      font-variant-numeric: tabular-nums;
      small { color: var(--sd-modern-muted); font-size: 11px; font-weight: 400; }
    }
  }

  // Thin segmented bar: proportional parts with a 2px surface gap and rounded ends.
  &-bar {
    display: flex;
    gap: 2px;
    height: 8px;
    margin-block: 8px 6px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--sd-modern-inset);

    > span { flex: 0 1 0; min-width: 3px; }
  }

  &-name {
    display: flex;
    flex-direction: column;
    min-width: 0;

    bdi { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    small { color: var(--sd-modern-muted); font-size: 11px; line-height: 15px; font-variant-numeric: tabular-nums; }
  }

  &-formats, &-list {
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      display: grid;
      align-items: center;
      gap: 10px;
      min-height: 40px;
      padding-block: 5px;
      border-block-end: 1px solid var(--sd-modern-border);
      font-size: var(--sd-modern-font-small);
      line-height: 18px;
    }
    li:last-child { border-block-end: 0; }
    img { object-fit: contain; }
  }

  &-formats li {
    grid-template-columns: 8px 20px minmax(0, 1fr) auto 44px;
    > i { width: 8px; height: 8px; border-radius: 2px; }
    > bdi { color: var(--sd-modern-muted); font-variant-numeric: tabular-nums; }
    > strong { font-weight: 600; text-align: end; font-variant-numeric: tabular-nums; }
  }

  &-list { margin-block-start: 6px; }
  &-list li { grid-template-columns: 22px minmax(0, 1fr) auto; }

  &-more {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    gap: 6px;
    margin-block-start: auto;
    padding-block: 10px 0;
    color: rgb(var(--v-theme-primary));
    font-size: var(--sd-modern-font-small);
    font-weight: 500;
    text-decoration: none;
    &:hover, &:focus-visible { text-decoration: underline; }
  }

  &-empty { margin: 0; padding-block: 16px; color: var(--sd-modern-muted); }
  &-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  &-footer, &-identifiers, &-identifiers > div { display: flex; flex-wrap: wrap; align-items: center; }
  &-footer { justify-content: space-between; gap: 8px 16px; padding-block-start: 12px; }
  &-identifiers { min-width: 0; gap: 4px 22px; font-size: 12px; }
  &-identifiers > div { min-width: 0; gap: 4px 8px; }
  &-identifiers { margin: 0; }
  &-identifiers dt { color: var(--sd-modern-muted); font-weight: 600; }
  &-identifiers dd { min-width: 0; margin: 0; overflow-wrap: anywhere; }
  &-identifiers button { color: inherit; text-align: start; }
}

@media (max-width: 799px), (pointer: coarse) {
  .b-product-info-refined__download-identifiers button, .b-product-info-refined__download-more { min-height: 44px; }
}

@container product-downloads (max-width: 520px) {
  .b-product-info-refined__download .b-product-info-refined__header .sd-modern-title { flex-basis: 210px; }
  .b-product-info-refined__download-body { grid-template-columns: minmax(0, 1fr); }
  .b-product-info-refined__download-overview { padding-inline-end: 0; }
  .b-product-info-refined__download-files {
    padding-inline-start: 0;
    border-inline-start: 0;
    border-block-start: 1px solid var(--sd-modern-border);
  }
}

@media (max-width: 850px) {
  .b-product-info-refined__pricing {
    :deep(thead) { display: none; }
    :deep(tbody), :deep(tr) { display: block; }
    :deep(tr) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    :deep(td) { display: block; padding: 0; min-height: 0; border: 0; }
    :deep(td[data-label]::before) { content: attr(data-label); display: block; margin-block-end: 5px; }
  }
}

@media (max-width: 560px) {
  .b-product-info-refined {
    &__widget.sd-modern-widget { padding: 16px 12px; border-radius: 12px; }
    .sd-modern-title { flex-basis: 144px; }
  }
}
</style>
