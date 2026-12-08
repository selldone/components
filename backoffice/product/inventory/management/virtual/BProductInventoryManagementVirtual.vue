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
  <div :class="{ 'b-virtual-inventory text-start': modern }">
    <component
      v-if="modern"
      :is="pageHeader || 'header'"
      :class="pageHeader ? undefined : 'sd-modern-header b-virtual-inventory__heading'"
      v-bind="pageHeader ? {
        title: $t('virtual_items_list.inventory_title'),
        subtitle: $t('virtual_items_list.inventory_subtitle'),
        icon: 'switch_access_shortcut',
      } : undefined"
    >
      <template #[pageHeader?'actions':'default']>
        <div v-if="!pageHeader">
          <h1 class="sd-modern-title-text">{{ $t('virtual_items_list.inventory_title') }}</h1>
          <p class="sd-modern-subtitle">{{ $t('virtual_items_list.inventory_subtitle') }}</p>
        </div>
        <v-btn
          v-if="showAddItem && inventoryTab === '#virtual-items'"
          class="sd-modern-button sd-modern-button--primary"
          color="primary"
          variant="elevated"
          prepend-icon="add"
          @click="dialog_add = true"
        >{{ $t('virtual_items_list.add_virtual_item') }}</v-btn>
      </template>
    </component>

    <v-tabs
      v-if="modern"
      :model-value="inventoryTab"
      :aria-label="$t('virtual_items_list.inventory_title')"
      class="sd-modern-section-nav mb-3"
      hide-slider
      @update:model-value="selectInventoryTab"
    >
      <v-tab
        :id="`virtual-items-tab-${$.uid}`"
        :aria-controls="`virtual-items-panel-${$.uid}`"
        :aria-current="inventoryTab === '#virtual-items' ? 'location' : undefined"
        class="sd-modern-section-nav__item"
        value="#virtual-items"
      >{{ $t('virtual_items_list.items_title') }}</v-tab>
      <v-tab
        :id="`virtual-variants-tab-${$.uid}`"
        :aria-controls="`virtual-variants-panel-${$.uid}`"
        :aria-current="inventoryTab === '#virtual-variants' ? 'location' : undefined"
        class="sd-modern-section-nav__item"
        value="#virtual-variants"
      >{{ $t('virtual_items_list.variants_title') }}</v-tab>
    </v-tabs>

    <!-- ███████████████████ Items ███████████████████ -->

    <section
      v-show="!modern || inventoryTab === '#virtual-items'"
      :id="modern ? `virtual-items-panel-${$.uid}` : undefined"
      :role="modern ? 'tabpanel' : undefined"
      :aria-labelledby="modern ? `virtual-items-tab-${$.uid}` : undefined"
      class="s-table-loading"
      :class="modern ? 'sd-modern-widget b-virtual-inventory__widget' : 'widget-box -large mb-5 min-height-50vh'"
    >
      <header v-if="modern" class="b-virtual-inventory__section-heading">
        <div>
          <h2 class="sd-modern-title-text">{{ $t('virtual_items_list.items_title') }}</h2>
          <p class="sd-modern-subtitle">{{ $t('virtual_items_list.items_subtitle') }}</p>
        </div>
      </header>
      <u-widget-header
        v-else
        :add-caption="
          showAddItem ? $t('virtual_items_list.add_virtual_item') : undefined
        "
        :title="$t('virtual_items_list.title')"
        icon="switch_access_shortcut"
        @click:add="dialog_add = true"
      >
      </u-widget-header>

      <v-list-subheader v-if="!modern">
        {{ $t("virtual_items_list.add_virtual_item_desc") }}
      </v-list-subheader>

      <div
        v-if="showFilters"
        :class="modern ? 'sd-modern-list-toolbar b-virtual-inventory__filters' : 'c-container -force-rounded p-2 m-0 d-inline-block w-auto'"
      >
        <v-btn-toggle
          v-model="filter_list"
          density="compact"
          mandatory
          multiple
          :rounded="modern ? undefined : 'xl'"
          :selected-class="modern ? undefined : 'black-flat'"
          :class="{ 'b-virtual-inventory__status-filters': modern }"
          :aria-label="$t('virtual_items_list.table.status')"
        >
          <v-btn
            v-for="item in filter_choices"
            :key="item.value"
            :value="item.value"
            :aria-pressed="modern ? filter_list.includes(item.value) : undefined"
            :variant="modern ? 'text' : 'flat'"
          >
            <span v-if="modern" class="sd-modern-status__dot me-1" :class="item.dot" aria-hidden="true"></span>
            <v-icon v-else start>{{ item.icon }}</v-icon>
            {{ getStatusString(item.value) }}
          </v-btn>
        </v-btn-toggle>
      </div>

      <div v-if="modern && fetchError" class="sd-modern-notice b-virtual-inventory__error" role="alert">
        <v-icon color="error" aria-hidden="true">error_outline</v-icon>
        <span class="sd-modern-notice__content">{{ $t('virtual_items_list.load_error') }}</span>
        <v-btn class="sd-modern-button sd-modern-button--small" variant="text" prepend-icon="refresh" @click="refreshList(page)">
          {{ $t('b_product_dashboard.retry') }}
        </v-btn>
      </div>

      <b-list-loading-state v-if="busy_fetch && virtual_items?.length" kind="product" compact class="sd-modern-list-refresh" />
      <v-data-table-server
        :aria-busy="busy_fetch"
        :loading="busy_fetch"
        v-model:options="options"
        v-model:page="page"
        v-model:sort-by="sortBy"
        :class="{
          disabled: busy_fetch && !modern,
          'disabled-no-filter': busy_fetch && modern,
          'sd-modern-data-table b-virtual-inventory__table': modern,
        }"
        :header-props="{ sortByText: $t('global.commons.sort_by') }"
        :headers="headers"
        :items="virtual_items"
        :items-length="totalItems"
        :items-per-page="itemsPerPage"
        :mobile="modern ? $vuetify.display.width < 730 : $vuetify.display.xs"
        :row-props="() => ({ class: modern ? 'sd-modern-clickable-item' : 'row-hover' })"
        class="bg-transparent"
        density="compact"
        hide-default-footer
        item-key="id"
        @click:row="(_, r) => showDetail(r.item)"
      >
        <template v-if="!virtual_items?.length" #loading>
          <b-list-loading-state kind="product" />
        </template>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ product_id ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.product_id="{ item }">
          <component
            :is="modern ? 'button' : 'span'"
            :type="modern ? 'button' : undefined"
            :class="{ 'b-virtual-inventory__item': modern }"
            :disabled="modern && busy_fetch"
            @click.stop="showDetail(item)"
          >
            <v-avatar
              :size="modern ? 30 : 36"
              :rounded="modern ? 'lg' : undefined"
              :class="modern ? 'b-virtual-inventory__thumbnail' : 'm-2'"
              :color="modern ? undefined : 'grey-lighten-4'"
            >
              <v-img v-if="variantById.get(item.variant_id)?.image || product.icon" :src="getShopImagePath(variantById.get(item.variant_id)?.image || product.icon, 128)" alt="" />
              <v-icon v-else size="16" aria-hidden="true">card_giftcard</v-icon>
            </v-avatar>
            <bdi v-if="modern">#{{ item.id }}</bdi>
          </component>
        </template>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ variant_id ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.variant_id="{ item }">
          <div v-if="modern && item.variant_id" class="b-virtual-inventory__variant">
            <variant-item-view-micro
              v-if="variantById.has(item.variant_id) && !variantById.get(item.variant_id)?.deleted_at"
              :product-variant="variantById.get(item.variant_id)"
              class="py-0"
            />
            <span v-else class="sd-modern-status sd-modern-status--plain">
              <span class="sd-modern-status__dot sd-modern-status__dot--error" aria-hidden="true"></span>
              {{ $t('virtual_items_list.variant_deleted') }}
            </span>
            <bdi class="b-virtual-inventory__secondary">SPV-{{ item.variant_id }}</bdi>
          </div>
          <span v-else-if="modern" class="sd-modern-status sd-modern-status--plain" tabindex="0" @click.stop>
            <span class="sd-modern-status__dot sd-modern-status__dot--warning" aria-hidden="true"></span>
            {{ $t('global.commons.No_variants') }}
            <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start" open-on-focus open-on-click>
              {{ $t('virtual_items_list.variant_required') }}
            </v-tooltip>
          </span>
          <div v-else-if="item.variant_id">
            <b class="d-block small">SPV-{{ item.variant_id }}</b>
            <div>
              <variant-item-view-micro
                v-if="variantById.has(item.variant_id)"
                :product-variant="variantById.get(item.variant_id)"
                class="py-0"
              ></variant-item-view-micro>
              <small v-else class="text-muted">
                <v-icon size="small">delete_outline</v-icon>
                Variant deleted!</small
              >
            </div>
          </div>
          <v-chip v-else color="red" pill size="small" variant="flat">
            <v-icon start>warning</v-icon>
            No variant

            <v-tooltip
              activator="parent"
              content-class="text-start"
              max-width="320"
            >
              Select a variant! Customers can't purchase this item.
            </v-tooltip>
          </v-chip>
        </template>
        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ data ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.data="{ item }">
          <span v-if="modern" class="sd-modern-status sd-modern-status--plain">
            <span class="sd-modern-status__dot" :class="{ 'sd-modern-status__dot--success': hasItemData(item) }" aria-hidden="true"></span>
            {{ $t(hasItemData(item) ? 'global.commons.added' : 'global.commons.empty') }}
          </span>
          <v-icon
            v-else-if="product ? product.outputs : item.data"
            color="#388E3C"
            size="small"
          >
            {{
              Object.keys(item.data ?? {}) >= Object.keys(product.outputs ?? {})
                ? "check_circle"
                : "panorama_fish_eye"
            }}
          </v-icon>
          <span v-else>{{ $t("global.not_exist") }}</span>
        </template>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ status ▂▂▂▂▂▂▂▂▂▂▂▂ -->
        <template v-slot:item.status="{ item }">
          <span v-if="modern" class="sd-modern-status sd-modern-status--plain">
            <span class="sd-modern-status__dot" :class="filter_choices.find(({ value }) => value === item.status)?.dot" aria-hidden="true"></span>
            {{ getStatusString(item.status) }}
          </span>
          <v-chip
            v-else-if="item.status === 'Canceled'"
            color="red"
            label
            size="small"
          >
            <v-icon start>cancel</v-icon>

            {{ getStatusString(item.status) }}
          </v-chip>

          <v-chip
            v-else-if="item.status === 'Payed'"
            color="green"
            label
            size="small"
          >
            <v-icon start>check_circle</v-icon>

            {{ getStatusString(item.status) }}
          </v-chip>
          <v-chip
            v-else-if="item.status === 'Reserved'"
            color="amber"
            label
            size="small"
          >
            <v-icon start>hourglass_top</v-icon>

            {{ getStatusString(item.status) }}
          </v-chip>
          <v-chip v-else label size="small">
            {{ getStatusString(item.status) }}
          </v-chip>
        </template>
        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ order ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.order="{ item }">
          <b-order-button-basket
            v-if="item.basket"
            :order="item.basket"
            :variant="modern ? 'text' : 'flat'"
            :small="modern"
            :class="modern ? 'sd-modern-button sd-modern-button--inline b-virtual-inventory__order' : 'mx-2'"
            @click.stop
          >
          </b-order-button-basket>
          <span v-else-if="modern" class="b-virtual-inventory__secondary">—</span>
        </template>
        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ updated_at ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.updated_at="{ item }">
          <p :class="modern ? 'mb-0' : 'min-width-250 mb-1'">
            {{ getFromNowString(item.updated_at) }}
          </p>
          <span :class="modern ? 'b-virtual-inventory__secondary' : 'small'">{{ getLocalTimeString(item.updated_at) }}</span>
        </template>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ delete ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:item.delete="{ item }">
          <v-btn
            v-if="item.status !== 'Payed'"
            :loading="busy_delete === item"
            :disabled="modern && !!busy_delete && busy_delete !== item"
            :class="modern ? 'sd-modern-icon-button' : 'mx-2'"
            :color="modern ? undefined : 'red'"
            :aria-label="$t('global.actions.delete')"
            icon
            variant="text"
            @click.stop="deleteItem(item)"
          >
            <v-icon aria-hidden="true">{{ modern ? 'delete_outline' : 'close' }}</v-icon>
            <v-tooltip v-if="modern" activator="parent" location="top" content-class="sd-modern-tooltip text-start" open-on-focus>
              {{ $t('global.actions.delete') }}
            </v-tooltip>
          </v-btn>
        </template>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ no-data ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:no-data>
          <b-list-empty-state v-if="emptyStateLoaded && !busy_fetch" kind="product"
            :title="$t(totalItems > 0 ? 'dashboard_empty_state.empty_page.title' : modern && filter_list.length !== 4 ? 'dashboard_empty_state.no_results.title' : 'virtual_items_list.table.nodata')"
            :description="$t(totalItems > 0 ? 'dashboard_empty_state.empty_page.description' : filter_list.length !== 4 ? 'dashboard_empty_state.no_results.description' : 'dashboard_empty_state.context.virtual_items.description')" />
        </template>
        <!-- ▂▂▂▂▂▂▂▂▂▂▂▂ footer ▂▂▂▂▂▂▂▂▂▂▂▂ -->

        <template v-slot:bottom>
          <div :class="modern ? 'sd-modern-table-footer b-virtual-inventory__footer' : 'text-center my-5'">
            <p v-if="modern" class="sd-modern-page-summary" aria-live="polite">{{ pageSummary }}</p>
            <v-pagination v-model="page" :length="pageCount" :class="{ 'sd-modern-pagination': modern }" rounded />
          </div>
        </template>
      </v-data-table-server>

      <div v-if="is_marketplace" :class="modern ? 'sd-modern-notice b-virtual-inventory__marketplace' : 'py-5 text-muted'">
        <v-icon aria-hidden="true">support</v-icon>
        <div :class="{ 'sd-modern-notice__content': modern }">
          <h3 :class="modern ? 'b-virtual-inventory__guide-title' : 'mb-3'">{{ $t('virtual_items_list.marketplace_title') }}</h3>
          <ol>
            <li>{{ $t('virtual_items_list.marketplace_stock') }}</li>
            <li>{{ $t('virtual_items_list.marketplace_delivery') }}</li>
            <li>{{ $t('virtual_items_list.marketplace_warning') }}</li>
          </ol>
        </div>
      </div>
    </section>

    <!-- ███████████████████ Variants ███████████████████ -->

    <section
      v-show="!modern || inventoryTab === '#virtual-variants'"
      :id="modern ? `virtual-variants-panel-${$.uid}` : undefined"
      :role="modern ? 'tabpanel' : undefined"
      :aria-labelledby="modern ? `virtual-variants-tab-${$.uid}` : undefined"
      :class="modern ? 'sd-modern-widget b-virtual-inventory__widget b-virtual-inventory__variants' : 'widget-box -large mb-5'"
    >
      <header v-if="modern" class="b-virtual-inventory__section-heading">
        <div>
          <h2 class="sd-modern-title-text">{{ $t('virtual_items_list.variants_title') }}</h2>
          <p class="sd-modern-subtitle">{{ $t('virtual_items_list.variants_subtitle') }}</p>
        </div>
        <v-btn
          class="sd-modern-button sd-modern-button--primary"
          color="primary"
          variant="elevated"
          prepend-icon="add"
          @click="showEdit(null)"
        >
          {{ $t('product_admin.inventory.variants.add_variant') }}
        </v-btn>
      </header>
      <u-widget-header
        v-else
        :add-text="!hasVariants"
        add-caption="
        Add variant
        "
        icon="style"
        title="Virtual variants"
        @click:add="showEdit(null)"
      >
      </u-widget-header>

      <v-list-subheader v-if="!modern">
        <div>
          You can define variants for virtual products. Two types of variants
          are available <b>color</b> and <b>type</b>. After you adding variants
          here, you can select the variant for new virtual items.
        </div>
      </v-list-subheader>

      <div v-if="modern" class="b-virtual-inventory__variant-tools">
        <v-checkbox-btn
          :model-value="withTrashed"
          :label="$t('virtual_items_list.variants_include_deleted')"
          color="primary"
          density="compact"
          @update:model-value="$emit('update:withTrashed', $event)"
        />
      </div>

      <div v-if="hasVariants">
        <v-row v-if="!modern" no-gutters>
          <v-spacer></v-spacer>
          <u-smart-menu
            :with-trashed="withTrashed"
            has-with-trashed
            @update:withTrashed="(val) => $emit('update:withTrashed', val)"
          >
          </u-smart-menu>
        </v-row>

        <u-loading-progress v-if="busy_restore"></u-loading-progress>

        <div v-if="modern" class="sd-modern-list-header b-virtual-inventory__variant-columns" aria-hidden="true">
          <span>{{ $t('b_product_inventory.identifiers') }}</span>
          <span>{{ $t('b_product_inventory.options_title') }}</span>
          <span>{{ $t('b_product_inventory.pricing') }}</span>
          <span>{{ $t('b_product_inventory.in_stock') }}</span>
          <span>{{ $t('b_product_inventory.availability') }}</span>
          <span class="text-end">{{ $t('global.commons.actions') }}</span>
        </div>

        <b-product-variant-item
          v-for="product_variant in product_variants"
          :key="product_variant.id"
          ref="variant_items_list"
          :product="product"
          :product-variant="product_variant"
          :validate-variants="[]"
          :modern="modern"
          has-delete
          @delete="
            withTrashed
              ? undefined
              : DeleteItemByID(product_variants, product_variant.id)
          "
          @restore="
            (_variant) => AddOrUpdateItemByID(product_variants, _variant)
          "
          @select="showEdit(product_variant)"
        />
      </div>
    </section>

    <!-- ███████████████████ Dialog > Add ███████████████████ -->

    <v-bottom-sheet
      v-model="dialog_add"
      :content-class="expand ? '' : modern ? 'rounded-t-xl rounded-b-0' : 'rounded-t-xl'"
      :fullscreen="expand"
      :max-width="expand ? undefined : modern ? 580 : 840"
      :persistent="busy_import"
      scrollable
    >
      <b-product-virtual-item-add
        v-model:expand="expand"
        :class="expand ? '' : modern ? 'rounded-t-xl rounded-b-0' : 'rounded-t-xl'"
        :modern="modern"
        :product="product"
        @add="onItemAdded"
        @close="dialog_add = false"
        @refresh="refreshList()"
        @update:busy="busy_import = $event"
      />
    </v-bottom-sheet>

    <!-- ███████████████████ Dialog > Edit ███████████████████ -->

    <v-bottom-sheet
      v-model="dialog_edit"
      :fullscreen="expand"
      :content-class="modern && expand ? '' : modern ? 'rounded-t-xl rounded-b-0' : 'rounded-t-xl'"
      :max-width="modern ? (expand ? undefined : 580) : 840"
      scrollable
    >
      <b-product-virtual-item-add
        v-if="current_item"
        v-model:expand="expand"
        :modern="modern"
        :product="product"
        :virtual-item="current_item"
        :class="modern && expand ? '' : modern ? 'rounded-t-xl rounded-b-0' : 'rounded-t-xl'"
        @close="dialog_edit = false"
        @edit="onItemEdited"
      />
    </v-bottom-sheet>

    <!-- ███████████████████ Dialog > Add/Edit Variant ███████████████████ -->

    <v-dialog
      v-model="dialog"
      fullscreen
      scrollable
      transition="dialog-bottom-transition"
    >
      <b-product-variant-add
        v-if="dialog_pre"
        :modern="modern"
        :loading="busy_save"
        :product="product"
        :product-variant="current_item"
        :shop="shop"
        :vendor="vendor"
        has-color
        has-type
        @add="addOrUpdateProductVariant"
        @close="dialog = false"
        @update="addOrUpdateProductVariant"
      />
    </v-dialog>
  </div>
</template>

<script lang="ts">
import BListEmptyState from "@selldone/components-vue/backoffice/empty-state/BListEmptyState.vue";
import BListLoadingState from "@selldone/components-vue/backoffice/loading-state/BListLoadingState.vue";
import BOrderButtonBasket from "../../../../order/button/basket/BOrderButtonBasket.vue";

import { BusinessModel } from "@selldone/core-js/enums/shop/BusinessModel";
import BProductVariantAdd from "../../../../product/variants/add/BProductVariantAdd.vue";
import BProductVariantItem from "../../../../product/variants/item/BProductVariantItem.vue";
import VariantItemViewMicro from "../../../../../storefront/product/variant/VariantItemViewMicro.vue";
import USmartMenu from "../../../../../ui/smart/menu/USmartMenu.vue";
import BProductVirtualItemAdd from "../../../../product/virtual/item/add/BProductVirtualItemAdd.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import OrderMixin from "@selldone/components-vue/mixin/order/OrderMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BProductInventoryManagementVirtual",
  mixins: [DateMixin,OrderMixin ],
  components: {
    BListLoadingState,
    BListEmptyState,
    BProductVirtualItemAdd,
    USmartMenu,
    VariantItemViewMicro,
    BProductVariantItem,
    BProductVariantAdd,

    BOrderButtonBasket,
  },
  props: {
    pageHeader: Object,
    modern: Boolean,
    shop: {
      required: true,
      type: Object,
    },
    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },
    product: {
      required: true,
      type: Object,
    },
    showFilters: {
      required: false,
      type: Boolean,
      default: false,
    },
    showAddItem: {
      required: false,
      type: Boolean,
      default: false,
    },
    withTrashed: {
      default: false,
      type: Boolean,
    },
  },
  data: () => ({
    filter_list: ["Open", "Payed", "Canceled", "Reserved"],
    filter_choices: [
      { value: "Open", icon: "assignment_turned_in", dot: "b-virtual-inventory__dot--open" },
      { value: "Payed", icon: "payment", dot: "sd-modern-status__dot--success" },
      { value: "Canceled", icon: "cancel", dot: "sd-modern-status__dot--error" },
      { value: "Reserved", icon: "lock_reset", dot: "sd-modern-status__dot--warning" },
    ],

    // ----------- Filters -----------
    status_Open: false,
    status_Sold: true,
    status_Cancel: false,

    //--------------------------------
    virtual_items: [],

    current_item: null,

    busy_fetch: false,
    fetchError: false,
    emptyStateLoaded: false,
    emptyStateRequest: 0,

    // Pagination:
    page: 1,
    itemsPerPage: 10,
    totalItems: 0,
    options: {},
    sortBy: [{ key: null, order: "desc" }],

    busy_delete: null,
    busy_restore: null,

    //------------------------------
    dialog_edit: false,
    dialog_add: false,
    busy_import: false, // A bulk import is sending: the add sheet stays open.
    expand: false, // Full dialog mode
    //------------------------------
    dialog: false,
    dialog_pre: false,
    product_variants: [],
    busy_save: false,
  }),

  computed: {
    inventoryTab() {
      const { hash } = this.$route;
      return hash === "#virtual-variants" || (!hash && this.dialog)
        ? "#virtual-variants"
        : "#virtual-items";
    },
    pageCount() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },
    pageSummary() {
      if (!this.emptyStateLoaded || (this.totalItems > 0 && !this.virtual_items.length)) return "";
      if (!this.totalItems) return this.$t("virtual_items_list.count_empty");
      const offset = (this.page - 1) * this.itemsPerPage;
      return this.$t("virtual_items_list.count_range", {
        from: this.$n(offset + 1),
        to: this.$n(Math.min(offset + this.virtual_items.length, this.totalItems)),
        total: this.$n(this.totalItems),
      });
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    is_marketplace() {
      return (
        this.shop.model === BusinessModel.MARKETPLACE.code &&
        this.shop.marketplace &&
        this.shop.marketplace.enable
      );
    },

    headers() {
      return [
        {
          title: this.$t(this.modern ? "virtual_items_list.table.item" : "virtual_items_list.table.product"),
          align: this.modern ? "start" : "center",
          value: "product_id",
          sortable: false,
        },

        ...(this.hasVariants
          ? [
              {
                title: this.$t("global.commons.variant"),
                align: "start",
                value: "variant_id",
              },
            ]
          : []),
        {
          title: this.$t("virtual_items_list.table.data"),
          align: this.modern ? "start" : "center",
          value: "data",
        },

        {
          title: this.$t("virtual_items_list.table.status"),
          align: this.modern ? "start" : "center",
          value: "status",
        },

        {
          title: this.$t("virtual_items_list.table.order"),
          align: this.modern ? "start" : "center",
          sortable: false,
          value: "order",
        },

        {
          title: this.$t("virtual_items_list.table.updated_at"),
          align: "start",
          value: "updated_at",
        },
        {
          title: this.$t("virtual_items_list.table.delete"),
          align: "center",
          sortable: false,
          value: "delete",
          width: this.modern ? 72 : undefined,
        },
      ].map((header) => this.modern ? {
        ...header,
        sortable: header.sortable ?? true,
        cellProps: { class: `b-virtual-inventory__cell--${header.value}` },
      } : header);
    },

    hasVariants() {
      return this.product_variants && this.product_variants.length;
    },
    variantById() {
      return new Map(this.product_variants.map((variant) => [variant.id, variant]));
    },
  },

  watch: {
    // Pagination:
    options: {
      handler() {
        const { sortBy, page, itemsPerPage } = this.options;
        this.fetchVirtualItems(
          page,
          sortBy[0]?.key,
          sortBy[0]?.order === "desc",
        );
      },
      deep: true,
    },
    filter_list() {
      if (this.modern) {
        this.refreshList();
        return;
      }
      const { sortBy, page, itemsPerPage } = this.options;
      this.fetchVirtualItems(page, sortBy[0]?.key, sortBy[0]?.order === "desc");
    },

    "$route.hash": "ensureInventoryTabHash",
    dialog(open) {
      if (!open) this.syncSelectionQuery(null);
    },
    dialog_edit(open) {
      if (!open) this.syncSelectionQuery(null);
    },
  },

  created() {
    if (this.modern) this.sortBy = [{ key: "updated_at", order: "desc" }];
    this.product_variants = this.product.product_variants;
    if (!this.product_variants) this.product_variants = [];

    // Auto open variant by query parameter:
    if (this.$route.query.variant_id) {
      this.current_item = this.product_variants.find(
        (item) => item.id === Number(this.$route.query.variant_id),
      );
      if (this.current_item) {
        this.dialog_pre = true;
        this.dialog = true;
      }
    }
    this.ensureInventoryTabHash();
  },

  methods: {
    ensureInventoryTabHash() {
      if (this.modern && this.$route.name === "BPageProductInventory" && !this.$route.hash) {
        this.$router.replace({ query: this.$route.query, hash: this.inventoryTab });
      }
    },

    selectInventoryTab(hash) {
      if (hash !== this.$route.hash) this.$router.push({ query: this.$route.query, hash });
    },

    syncSelectionQuery(item) {
      const { query, hash } = this.$route;
      const id = item?.id;
      if (id ? this.getId(query.variant_id) === id : query.variant_id === undefined) return;
      const nextQuery = { ...query };
      if (id) nextQuery.variant_id = id;
      else delete nextQuery.variant_id;
      this.$router.replace({ query: nextQuery, hash });
    },

    hasItemData(item) {
      return Object.values(item.data ?? {}).some((value) => (
        Array.isArray(value) ? value.length > 0 : value != null && value !== ""
      ));
    },

    onItemAdded(item) {
      if (this.modern) {
        this.refreshList();
        return;
      }
      this.virtual_items.unshift(item);
      this.totalItems++;
    },

    onItemEdited(item) {
      this.UpdateItemByID(this.virtual_items, item);
      if (this.modern) this.refreshList(this.page);
    },

    deleteItem(item) {
      if (this.modern && this.busy_delete) return;
      this.busy_delete = item;

      axios
        .delete(
          window.API.DELETE_VIRTUAL_ITEM(
            this.product.shop_id,
            this.product.id,
            item.id,
          ),
        )
        .then(({ data }) => {
          if (!data.error) {
            this.DeleteItemByID(this.virtual_items, data.id);
            if (this.modern) {
              this.refreshList(this.virtual_items.length ? this.page : Math.max(1, this.page - 1));
            }
            NotificationService.showSuccessAlert(
              null,
              this.$t("virtual_items_list.notifications.delete_success"),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = null;
        });
    },

    refreshList(page = 1) {
      if (this.page !== page) {
        // The native table emits new options when its page changes.
        this.page = page;
        return;
      }
      const [sort] = this.sortBy;
      this.fetchVirtualItems(page, sort?.key, sort?.order === "desc");
    },

    fetchVirtualItems(page, sortBy, sortDesc = true) {
      const emptyRequest = ++this.emptyStateRequest;
      this.busy_fetch = true;
      this.emptyStateLoaded = false;
      this.fetchError = false;

      axios
        .get(
          window.API.GET_ALL_VIRTUAL_ITEMS(
            this.product.shop_id,
            this.product.id,
          ),
          {
            params: {
              status_filter: this.filter_list,

              offset: (page - 1) * this.itemsPerPage,
              limit: this.itemsPerPage,
              sortBy: sortBy,
              sortDesc: sortDesc,
            },
          },
        )
        .then(({ data }) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          if (!Array.isArray(data?.virtual_items)) {
            this.fetchError = true;
            return;
          }
          this.virtual_items = data.virtual_items;
          this.emptyStateLoaded = true;
          this.totalItems = data.total;
        })
        .catch((error) => {
          if (emptyRequest !== this.emptyStateRequest) return;
          this.fetchError = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (emptyRequest !== this.emptyStateRequest) return;
          this.busy_fetch = false;
        });
    },

    showDetail(item) {
      this.current_item = item;
      this.syncSelectionQuery(item);
      this.dialog_edit = true;
      this.$emit("onSelect", item);
    },

    showEdit(product_variant) {
      this.current_item = product_variant;
      this.syncSelectionQuery(product_variant);
      this.dialog_pre = false;
      this.$nextTick(() => {
        this.dialog_pre = true;
        this.dialog = true;
      });
    },

    //――――――――――――――――――――――― Variant ▶ Add ―――――――――――――――――――――――

    addOrUpdateProductVariant(variant) {
      this.busy_save = true;

      let url = null;

      if (this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/) {
        url = variant.id
          ? window.VAPI.POST_MY_VENDOR_EDIT_VARIANT(
              this.product.vendor_id,
              this.product.id,
              variant.id,
            )
          : window.API.POST_MY_VENDOR_ADD_VARIANT(
              this.product.vendor_id,
              this.product.id,
            );
      } else {
        url = variant.id
          ? window.API.POST_EDIT_VARIANT(
              this.product.shop_id,
              this.product.id,
              variant.id,
            )
          : window.API.POST_ADD_VARIANT(this.product.shop_id, this.product.id);
      }

      axios
        .post(url, variant)
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert(
              null,
              this.$t(
                "product_admin.inventory.variants.notifications.add_success",
              ),
            );
            this.product.variants = data.variants;
            this.product.quantity = data.quantity;

            // Update in local list:
            this.AddOrUpdateItemByID(
              this.product_variants,
              data.product_variant,
            );

            // Update in main product:
            if (
              !this.product.product_variants ||
              !Array.isArray(this.product.product_variants)
            ) {
              this.product.product_variants = [];
            }

            this.AddOrUpdateItemByID(
              this.product.product_variants,
              data.product_variant,
            );

            this.dialog = false;

            this.$forceUpdate(); // Update vue component!
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_save = false;
        });
    },

    //――――――――――――――――――――――― Variant ▶ Delete ―――――――――――――――――――――――

    deleteProductVariant(variant_id) {
      this.busy_delete = true;

      axios
        .delete(
          this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.DELETE_MY_VENDOR_VARIANT(
                this.product.vendor_id,
                this.product.id,
                variant_id,
              )
            : window.API.DELETE_VARIANT(
                this.product.shop_id,
                this.product.id,
                variant_id,
              ),
        )
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert(
              null,
              this.$t(
                "product_admin.inventory.variants.notifications.delete_success",
              ),
            );
            this.product.variants = data.variants;
            this.product.quantity = data.quantity;

            this.DeleteItemByID(this.product_variants, variant_id);

            this.dialog = false;

            this.$forceUpdate(); // Update vue component!
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = false;
        });
    },

    //――――――――――――――――――――――― Variant ▶ Restore ―――――――――――――――――――――――

    restoreProductVariant(variant_id) {
      this.busy_restore = variant_id;

      axios
        .post(
          this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
            ? window.VAPI.POST_MY_VENDOR_RESTORE_DELETED_VARIANT(
                this.product.vendor_id,
                this.product.id,
                variant_id,
              )
            : window.API.POST_RESTORE_DELETED_VARIANT(
                this.product.shop_id,
                this.product.id,
                variant_id,
              ),
        )
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert(
              null,
              "The product variant was restored successfully.",
            );
            this.product.variants = data.variants;
            this.product.quantity = data.quantity;

            this.AddOrUpdateItemByID(
              this.product_variants,
              data.product_variant,
            );

            this.$forceUpdate(); // Update vue component!
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_restore = null;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-virtual-inventory {
  &__heading { align-items: center; margin-block-end: 20px; }
  &__heading h1 { font-size: 23px; font-weight: 500; line-height: 30px; letter-spacing: -.45px; }

  &__widget { padding: 19px 22px 4px; }
  &__variants {
    --inventory-columns: minmax(150px, 1.35fr) minmax(125px, 1fr) minmax(175px, 1.5fr) minmax(75px, .65fr) minmax(95px, .8fr) 76px;
    padding-block-end: 12px;
  }

  &__variant-columns {
    display: grid;
    grid-template-columns: var(--inventory-columns);
    gap: 12px;
    padding: 0 12px 9px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__section-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  &__section-heading .sd-modern-subtitle { margin-block-start: 3px; }
  &__filters { margin-block-start: 13px; padding-block-end: 10px; }
  &__status-filters { block-size: auto; flex-wrap: wrap; gap: 5px; }

  &__status-filters :deep(> .v-btn) {
    min-block-size: var(--sd-modern-list-control-height);
    min-inline-size: 0;
    padding-inline: 10px;
    border: 1px solid transparent;
    border-radius: 8px !important;
    color: var(--sd-modern-muted);
    font-family: inherit;
    font-size: 13px;
    font-weight: 400;
    line-height: 20px;
    letter-spacing: 0;
    text-transform: none;
  }

  &__status-filters :deep(> .v-btn--active) { background: var(--sd-modern-inset); color: rgb(var(--v-theme-on-surface)); }
  &__status-filters :deep(> .v-btn--active .v-btn__overlay) { opacity: 0; }
  &__status-filters :deep(> .v-btn:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
  &__dot--open { background: rgb(var(--v-theme-primary)); }

  &__table.sd-modern-data-table {
    --v-table-header-height: 34px;
    --v-table-row-height: 52px;
    --sd-modern-table-font-size: 13px;
  }

  &__table :deep(.v-table__wrapper > table > thead > tr:not(.v-data-table-progress) > th),
  &__table.sd-modern-data-table.v-data-table :deep(.v-table__wrapper > table > tbody > .v-data-table__tr:not(.v-data-table__tr--mobile) > td) {
    padding-block: 6px !important;
  }

  &__item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-block-size: 32px;
    border-radius: 7px;
    color: inherit;
    font: inherit;
    font-weight: 550;
    text-align: start;
  }

  &__item:hover { color: rgb(var(--v-theme-primary)); }
  &__item:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
  &__thumbnail { background: var(--sd-modern-inset); }
  &__variant { display: grid; gap: 1px; justify-items: start; }
  &__variant :deep(.product-variant-card-micro) { flex-wrap: wrap; line-height: 1; }
  &__secondary { display: block; color: var(--sd-modern-muted); font-size: 11px; line-height: 15px; }
  &__order { color: rgb(var(--v-theme-primary)); }
  &__footer { min-block-size: 50px; padding-block: 8px; }
  &__variant-tools {
    display: grid;
    justify-items: end;
    padding-block: 9px 5px;
    color: var(--sd-modern-muted);
  }
  &__variant-tools :deep(.v-label) { font-size: 13px; }
  &__marketplace, &__error { margin-block: 12px; }
  &__guide-title { margin-block: 0 6px; font: inherit; font-weight: 600; }
  &__marketplace ol { padding-inline-start: 20px; }
  &__marketplace li + li { margin-block-start: 5px; }
}

@media (max-width: 959px) {
  .b-virtual-inventory__variant-columns { display: none; }
}

@media (max-width: 729px) {
  .b-virtual-inventory {
    &__widget { padding-inline: 12px; }

    &__table.sd-modern-data-table :deep(.v-data-table__tr--mobile) {
      grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
      gap: 6px 12px;
      padding-block: 9px;
      border-block-end: 1px solid var(--sd-modern-border);
    }

    &__table.sd-modern-data-table.v-data-table :deep(.v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td) {
      display: block;
      block-size: auto;
      min-block-size: 0;
      padding: 0 !important;
      border-block-end: 0;
      text-align: start;
    }

    &__table :deep(.v-data-table__tr--mobile .v-data-table__td-value) { text-align: start; }
    &__table :deep(:is(.b-virtual-inventory__cell--product_id, .b-virtual-inventory__cell--status, .b-virtual-inventory__cell--delete) .v-data-table__td-title) { display: none; }
    &__table :deep(.b-virtual-inventory__cell--product_id) { grid-area: 1 / 1; align-self: center; }
    &__table :deep(.b-virtual-inventory__cell--status) { grid-area: 1 / 2; align-self: center; }
    &__table :deep(.b-virtual-inventory__cell--delete) { grid-area: 1 / 3; }
    &__table :deep(.b-virtual-inventory__cell--data) { grid-area: 2 / 2 / auto / -1; }
    &__table :deep(.v-data-table__tr--mobile:not(:has(.b-virtual-inventory__cell--variant_id)) > .b-virtual-inventory__cell--data) { grid-column-start: 1; }
    &__table :deep(.b-virtual-inventory__cell--order) { grid-area: 3 / 1; }
    &__table :deep(.b-virtual-inventory__cell--updated_at) { grid-area: 3 / 2 / auto / -1; }
  }
}

@media (max-width: 460px) {
  .b-virtual-inventory__heading > .sd-modern-button { inline-size: 100%; }
}

@media (max-width: 599px), (pointer: coarse) {
  .b-virtual-inventory__status-filters :deep(> .v-btn),
  .b-virtual-inventory__item { min-block-size: 44px; }

  .b-virtual-inventory__variant-tools :deep(.v-selection-control) { --v-selection-control-size: 44px; }
}
</style>
