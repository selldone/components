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
  <!-- ███████████████████ Modern bulk: fullscreen importer ███████████████████ -->
  <v-card v-if="show_importer" class="virtual-item-importer sd-modern-canvas" rounded="0">
    <b-product-virtual-items-importer
      :product="product"
      @close="$emit('close')"
      @manual="bulk = false"
      @refresh="$emit('refresh')"
      @update:busy="$emit('update:busy', $event)"
    ></b-product-virtual-items-importer>
  </v-card>

  <v-card
    v-else
    class="text-start"
    :class="{
      'virtual-item-sheet sd-modern-widget': modern,
      'virtual-item-sheet--expanded': modern && expand,
    }"
  >
    <v-card-title :class="modern ? 'virtual-item-sheet__header' : 'd-flex align-center'">
      <v-icon v-if="!modern" class="me-2">data_object</v-icon>
      <div class="virtual-item-sheet__heading">
        <div class="d-flex align-center flex-wrap">
          <component :is="modern ? 'h2' : 'span'" :class="{ 'sd-modern-title-text': modern }">
            {{ $t(virtualItem ? (modern ? 'add_virtual_item.modern.edit_title' : 'add_virtual_item.title_edit') : modern ? 'virtual_items_list.add_virtual_item' : 'add_virtual_item.title_add') }}
            <bdi v-if="modern && virtualItem" class="virtual-item-sheet__id">#{{ virtualItem.id }}</bdi>
          </component>
          <variant-item-view-micro
            v-if="!modern && selected_variant"
            :product-variant="selected_variant"
            class="ms-2"
          ></variant-item-view-micro>
        </div>

        <p v-if="modern" class="sd-modern-subtitle">
          {{ $t("add_virtual_item.modern.subtitle") }}
        </p>
        <small v-else class="d-block">{{ $t("add_virtual_item.sub_title") }}</small>
      </div>
      <v-spacer v-if="!modern"></v-spacer>
      <v-btn
        v-if="!virtualItem"
        :aria-label="$t(expand ? 'global.data_sheet.exit_fullscreen' : 'global.data_sheet.enter_fullscreen')"
        :class="modern ? 'sd-modern-icon-button' : 'ms-1'"
        icon
        variant="text"
        @click="$emit('update:expand', !expand)"
      >
        <v-icon>{{ expand ? "close_fullscreen" : "open_in_full" }}</v-icon>
        <v-tooltip v-if="modern" activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip">
          {{ $t(expand ? 'global.data_sheet.exit_fullscreen' : 'global.data_sheet.enter_fullscreen') }}
        </v-tooltip>
      </v-btn>

      <v-btn
        :aria-label="$t('global.actions.close')"
        :class="modern ? 'sd-modern-icon-button' : 'ms-1'"
        icon
        variant="text"
        @click="$emit('close')"
      >
        <v-icon>close</v-icon>
        <v-tooltip v-if="modern" activator="parent" location="top" :open-on-focus="true" content-class="sd-modern-tooltip">
          {{ $t('global.actions.close') }}
        </v-tooltip>
      </v-btn>
    </v-card-title>

    <v-card-text :class="{ 'virtual-item-sheet__content sd-modern-form': modern }">
      <div v-if="!modern || !virtualItem" :class="{ 'text-center': !modern }">
        <v-btn-toggle
          v-model="bulk"
          :selected-class="modern ? undefined : 'black-flat'"
          :class="modern ? 'sd-modern-segmented virtual-item-sheet__mode' : 'mb-3'"
          :aria-label="modern ? $t('add_virtual_item.modern.entry_method') : undefined"
          :divided="!modern"
          mandatory
          rounded="lg"
        >
          <v-btn
            v-for="isBulk in modern ? [false, true] : [true, false]"
            :key="String(isBulk)"
            :value="isBulk"
            :stacked="!modern"
            :size="modern ? undefined : 'small'"
            :width="modern ? undefined : 260"
            :max-width="modern ? undefined : 400"
            height="auto"
            rounded="lg"
          >
            <span v-if="modern">{{ $t(isBulk ? 'add_virtual_item.modern.bulk' : 'add_virtual_item.modern.manual') }}</span>
            <span v-else-if="isBulk">
              <img
                class="me-1"
                height="20"
                src="../../../../../assets/file/excel.svg"
                width="20"
              />
              Bulk Mode</span
            >
            <span v-else>Manual Mode</span>
            <small v-if="!modern" class="tnt mt-1">
              {{ isBulk ? 'Import a CSV file with multiple virtual items.' : 'Add virtual items manually.' }}
            </small>
          </v-btn>
        </v-btn-toggle>
      </div>

      <div v-if="!modern && !virtualItem" class="widget-box mb-5" :class="{ '-x-large': expand }">
        <u-widget-header
          :add-caption="$t('add_virtual_item.edit_outputs')"
          :to="outputFormRoute"
          add-icon="edit"
          add-text
          icon="support"
          title="Guid"
        ></u-widget-header>

        <p>{{ $t("add_virtual_item.message") }}</p>

        <v-alert v-if="!outputs.length" class="mt-3 text-start">
          <v-icon class="me-1">info</v-icon>
          You did not define the data structure in the output form.
        </v-alert>
      </div>

      <div :class="{ 'widget-box mb-5': !modern, '-x-large': !modern && expand }">
        <u-widget-header
          v-if="!modern"
          :icon="bulk ? 'summarize' : 'feed'"
          :title="!bulk ? 'Manual mode' : 'Bulk mode'"
        ></u-widget-header>

        <v-list-subheader v-if="!modern">
          <div>
            <div>
              You can fill in values in the Output form on the order page. So,
              we strongly recommend filling in these values after you make sure
              payment is completed and is not a fraud.
            </div>
            <div class="text-green font-weight-bold mt-2">
              <v-icon class="me-1" color="green" size="small"
                >enhanced_encryption
              </v-icon>
              These values will be shown to the customer after payment is
              completed.
            </div>
          </div>
        </v-list-subheader>
        <v-progress-linear
          v-if="busy_send"
          :model-value="progress"
          class="absolute-top-center"
          color="green"
          height="4"
          rounded
          stream
          striped
          style="width: 80%"
        ></v-progress-linear>

        <div v-if="product.product_variants?.length" :class="{ 'virtual-item-sheet__field': modern }">
          <label v-if="modern" :for="`${fieldId}-variant`">{{ $t('global.commons.variant') }}</label>
          <b-product-variant-input
            :id="modern ? `${fieldId}-variant` : undefined"
            v-model="selected_variant"
            :label="modern ? undefined : $t('global.commons.variant')"
            :placeholder="modern ? $t('add_virtual_item.modern.no_variant') : undefined"
            :product-variants="product.product_variants"
            :class="modern ? 'virtual-item-sheet__control' : 'max-widget-width mx-auto'"
            :clearable="modern"
            :density="modern ? 'compact' : undefined"
            :hide-details="modern ? 'auto' : undefined"
            :menu-props="modern ? { contentClass: 'sd-modern-select-menu' } : undefined"
            return-object
            :variant="modern ? 'outlined' : 'solo'"
          ></b-product-variant-input>
        </div>

        <v-scroll-y-reverse-transition hide-on-leave>
          <!-- ███████████████████ Add bulk (legacy; modern bulk is the importer above) ███████████████████ -->

          <div
            v-if="bulk && !virtualItem"
            key="1"
            :class="{ disabled: busy_send }"
          >
            <section class="mb-4">
              <div class="d-flex align-items-center mb-2">
                <strong>Csv file template:</strong>
                <v-btn
                  class="ms-2"
                  size="small"
                  color="black"
                  variant="outlined"
                  prepend-icon="download"
                  @click="downloadSampleCsv"
                >
                  Download Sample
                </v-btn>
              </div>
              <!-- Every output field is a required column, notes included. -->
              <v-table class="rounded-lg overflow-hidden mt-2" density="compact">
                <thead>
                  <tr>
                    <th v-for="(out, i) in outputs" :key="i" :title="out.title" scope="col">
                      <span v-if="!out.name" class="text-red small">
                        <v-icon size="small" aria-hidden="true">warning</v-icon>
                        Field Needs Name!
                      </span>
                      <b v-copy>{{ out.name }}</b>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in 3" :key="row">
                    <td v-for="(out, i) in outputs" :key="i" class="text-muted">
                      your value
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </section>
            <b-spreadsheet-virtual-items
              v-if="!show_report && product.outputs"
              ref="spreadsheet"
              :can-select-file="!busy_send"
              @update:converting="converting_file = $event"
              :product="product"
              class="mb-3"
              @update:valid="(val) => (is_valid = val)"
            ></b-spreadsheet-virtual-items>

            <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ STEP 3 : Send dataset to the server ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

            <div v-if="show_report">
              <!-- Results -->
              <v-container class="text-center">
                <v-row>
                  <v-col cols="12" sm="4">
                    <p class="m-0 small">
                      <v-icon class="me-1" size="small">add</v-icon>
                      {{ $t("global.actions.add") }}
                    </p>
                    <h2 class="text-success text-h3">{{ result_add }}</h2>
                  </v-col>
                  <v-col cols="12" sm="4">
                    <p class="m-0 small">
                      <v-icon class="me-1" size="small"
                        >published_with_changes
                      </v-icon>
                      {{ $t("global.actions.update") }}
                    </p>
                    <h2 class="text-blue text-h3">{{ result_update }}</h2>
                  </v-col>

                  <v-col cols="12" sm="4">
                    <p class="m-0 small">
                      <v-icon class="me-1" size="small">error</v-icon>
                      {{ $t("global.commons.fail") }}
                    </p>
                    <h2 class="text-danger text-h3">{{ result_fails }}</h2>
                  </v-col>
                </v-row>
              </v-container>

              <!-- Errors list -->
              <div v-if="errors.length" class="border-between-vertical my-3">
                <div v-for="(error, i) in errors" :key="i" class="px-x py-1 small">
                  <v-icon class="me-1" color="red" size="small" aria-hidden="true">error</v-icon>
                  {{ error }}
                </div>
              </div>
            </div>
          </div>

          <!-- ███████████████████ Add manually ███████████████████ -->

          <div v-else key="2">
            <div :class="modern ? 'virtual-item-sheet__section' : 'max-width-field-large mx-auto mt-5'">
              <div v-if="modern" class="virtual-item-sheet__section-head">
                <h3>{{ $t('add_virtual_item.modern.delivery_values') }}</h3>
                <router-link v-if="!virtualItem" :to="outputFormRoute" class="virtual-item-sheet__link">
                  <span>{{ $t('add_virtual_item.edit_outputs') }}</span>
                </router-link>
              </div>
              <p v-if="modern && !virtualItem && !outputs.length" class="sd-modern-notice sd-modern-notice--compact" role="status">
                <v-icon aria-hidden="true">info_outline</v-icon>
                <span class="sd-modern-notice__content">{{ $t('add_virtual_item.modern.missing_output') }}</span>
              </p>
              <div :class="{ 'virtual-item-sheet__fields': modern }">
                <div v-for="(item, index) in editableOutputs" :key="item.name" :class="{ 'virtual-item-sheet__field': modern }">
                  <label v-if="modern" :for="`${fieldId}-output-${index}`">{{ item.title }}</label>
                  <v-text-field
                    v-if="!item.type"
                    :id="modern ? `${fieldId}-output-${index}` : undefined"
                    v-model="new_virtual_product_data[item.name]"
                    :counter="256"
                    :label="modern ? undefined : item.title"
                    :class="{ 'virtual-item-sheet__control': modern }"
                    :density="modern ? 'compact' : undefined"
                    :hide-details="modern ? 'auto' : undefined"
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                  <v-select
                    v-else
                    :id="modern ? `${fieldId}-output-${index}` : undefined"
                    v-model="new_virtual_product_data[item.name]"
                    :items="item.selects"
                    :label="modern ? undefined : item.title"
                    :class="{ 'virtual-item-sheet__control': modern }"
                    :density="modern ? 'compact' : undefined"
                    :hide-details="modern ? 'auto' : undefined"
                    :menu-props="modern ? { contentClass: 'sd-modern-select-menu' } : undefined"
                    :variant="modern ? 'outlined' : 'underlined'"
                  />
                </div>
              </div>
              <p v-if="modern" class="sd-modern-notice virtual-item-sheet__hint">
                <v-icon size="16" aria-hidden="true">info_outline</v-icon>
                <span class="sd-modern-notice__content">{{ $t('add_virtual_item.modern.order_guidance') }}</span>
              </p>
            </div>
          </div>
        </v-scroll-y-reverse-transition>
      </div>
    </v-card-text>

    <v-card-actions :class="{ 'virtual-item-sheet__actions': modern }">
      <div v-if="!virtualItem && bulk" class="widget-buttons">
        <v-btn
          v-if="!show_report"
          :disabled="!is_valid || converting_file"
          :loading="busy_send"
          color="primary"
          size="x-large"
          variant="flat"
          @click="addBulk"
        >
          {{ $t("global.actions.continue") }}
          <v-icon class="ms-1">{{ $t("icons.chevron_next") }}</v-icon>
        </v-btn>
        <v-btn
          v-else
          color="primary"
          size="x-large"
          variant="flat"
          @click="endBulk"
        >
          {{ $t("global.actions.close") }}
          <v-icon class="ms-1">{{ $t("icons.chevron_next") }}</v-icon>
        </v-btn>
      </div>

      <div v-else :class="modern ? 'virtual-item-sheet__buttons' : 'widget-buttons'">
        <v-btn
          v-if="modern"
          class="sd-modern-button sd-modern-button--form"
          variant="outlined"
          @click="$emit('close')"
        >
          {{ $t('global.actions.cancel') }}
        </v-btn>
        <v-btn
          v-if="virtualItem"
          :loading="busy"
          :class="{ 'sd-modern-button sd-modern-button--form sd-modern-button--primary': modern }"
          color="primary"
          :size="modern ? undefined : 'x-large'"
          variant="elevated"
          @click="editVirtualProduct()"
        >
          <v-icon start aria-hidden="true">save</v-icon>
          {{ $t("global.actions.save") }}
        </v-btn>

        <v-btn
          v-else
          :loading="busy"
          :class="{ 'sd-modern-button sd-modern-button--form sd-modern-button--primary': modern }"
          color="primary"
          :size="modern ? undefined : 'x-large'"
          variant="elevated"
          @click="addVirtualItem()"
        >
          <v-icon start aria-hidden="true">add</v-icon>

          {{ $t(modern ? 'virtual_items_list.add_virtual_item' : 'global.actions.add') }}
        </v-btn>
      </div>
    </v-card-actions>
  </v-card>
</template>

<script lang="ts">
import { useId } from "vue";
import BSpreadsheetVirtualItems from "../../../../spreadsheet/virtual-items/BSpreadsheetVirtualItems.vue";
import BProductVirtualItemsImporter from "../importer/BProductVirtualItemsImporter.vue";
import { templateCsv } from "../importer/VirtualItemsImport.ts";

import BProductVariantInput from "../../../../product/variants/input/BProductVariantInput.vue";
import VariantItemViewMicro from "../../../../../storefront/product/variant/VariantItemViewMicro.vue";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BProductVirtualItemAdd",
  mixins: [],
  components: {
    VariantItemViewMicro,
    BProductVariantInput,

    BSpreadsheetVirtualItems,
    BProductVirtualItemsImporter,
  },
  emits: ["add", "close", "edit", "refresh", "update:busy", "update:expand"],
  props: {
    product: {
      required: true,
      type: Object,
    },
    virtualItem: {
      // Edit mode!
      required: false,
      type: Object,
    },

    expand: { type: Boolean },
    modern: { type: Boolean },
  },
  setup() {
    return { fieldId: useId() };
  },

  data: () => ({
    message: null,

    new_virtual_product_data: {},

    busy: false,
    bulk: false,

    //-----------------
    is_valid: false,
    converting_file: false,

    progress: 0,
    busy_send: false,

    result_success: 0,
    result_fails: 0,
    result_add: 0,
    result_update: 0,

    errors: [],

    show_report: false,

    //-----------------
    selected_variant: null,
    expand_before_bulk: null, // Sheet size to restore when the fullscreen importer closes.
  }),

  computed: {
    // Modern bulk import runs as its own fullscreen workspace.
    show_importer() {
      return this.modern && this.bulk && !this.virtualItem;
    },
    outputs() {
      return this.product.outputs ?? [];
    },
    editableOutputs() {
      return this.outputs.filter((field) => !field.type || field.type === "select");
    },
    outputFormRoute() {
      return {
        name: "BPageProductEdit",
        params: { product_id: this.product.id },
        hash: "#outputs",
      };
    },
  },

  watch: {
    virtualItem() {
      this.reAssignData();
    },
    show_importer(value) {
      if (value) {
        if (this.expand_before_bulk === null) this.expand_before_bulk = this.expand;
        this.$emit("update:expand", true);
      } else {
        this.restoreExpand();
      }
    },
  },
  created() {
    this.reAssignData();
  },
  // The sheet content unmounts after its close transition: give the host back its sheet size.
  beforeUnmount() {
    this.restoreExpand();
  },

  methods: {
    restoreExpand() {
      if (this.expand_before_bulk === null) return;
      if (this.expand !== this.expand_before_bulk) this.$emit("update:expand", this.expand_before_bulk);
      this.expand_before_bulk = null;
    },

    reAssignData() {
      if (this.virtualItem) {
        this.new_virtual_product_data = this.virtualItem.data;
        this.selected_variant = this.product.product_variants?.find(
          (v) => v.id === this.virtualItem.variant_id,
        );
      }

      if (
        !this.new_virtual_product_data ||
        Array.isArray(this.new_virtual_product_data)
      ) {
        this.new_virtual_product_data = {};
      } else if (this.virtualItem) {
        // Keep unsaved output values out of the item shown in the list.
        this.new_virtual_product_data = { ...this.new_virtual_product_data };
      }

      if (!this.selected_variant && !this.virtualItem) {
        this.selected_variant = this.product.product_variants?.[0];
      }
    },

    addVirtualItem() {
      this.busy = true;
      axios
        .post(
          window.API.POST_ADD_VIRTUAL_ITEM(
            this.product.shop_id,
            this.product.id,
          ),
          {
            variant_id: this.selected_variant ? this.selected_variant.id : null,
            data: this.new_virtual_product_data,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("add_virtual_item.notifications.add_success"),
            );
            this.$emit("add", data.virtual_item);
            Object.assign(this.product, data.product); // ⚡ Update product.

            Object.assign(this.$data, this.$options.data()); // Reset values.
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
    editVirtualProduct() {
      this.busy = true;

      axios
        .put(
          window.API.EDIT_VIRTUAL_ITEM(
            this.product.shop_id,
            this.product.id,
            this.virtualItem.id,
          ),
          {
            variant_id: this.selected_variant ? this.selected_variant.id : null,
            data: this.new_virtual_product_data,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t("add_virtual_item.notifications.edit_success"),
            );
            this.$emit("edit", data.virtual_item);
            // Close after edit. The sheet content unmounts once closed, so the next open starts fresh.
            this.$emit("close");
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },

    addBulk() {
      if (this.converting_file || this.busy_send || !this.is_valid) return;
      this.busy_send = true;
      this.progress = 0;

      const chunk = 20;

      this.$refs.spreadsheet.generateItemsJson(
        async (values, progress, is_end) => {
          if (values.length <= 1) {
            // Length 1: just header & no dataset!
            if (is_end) {
              this.show_report = true;
              this.busy_send = false;
              this.$emit("refresh"); // Force refresh list!
            }
            return;
          }

          await axios
            .post(
              window.API.POST_VIRTUAL_ITEM_BULK(
                this.product.shop_id,
                this.product.id,
              ),
              {
                variant_id: this.selected_variant
                  ? this.selected_variant.id
                  : null,
                dataset: values,
              },
            )
            .then(({ data }) => {
              if (data.error) {
                NotificationService.showErrorAlert(null, data.error_msg);
              } else {
                this.result_success += data.success_count;
                this.result_fails += data.fail_count;

                this.result_add += data.add;
                this.result_update += data.update;

                this.errors.push(...data.errors);

                Object.assign(this.product, data.product); // ⚡ Update product.
              }
            })
            .catch((error) => {
              NotificationService.showLaravelError(error);
            })

            .finally(() => {
              this.progress = progress;

              if (is_end) {
                this.show_report = true;
                this.busy_send = false;
                this.$emit("refresh"); // Force refresh list!
              }
            });
        },
        chunk,
        1000,
        () => {
          NotificationService.showErrorAlert(null, "Data set is invalid!");
          this.busy_send = false;
        },
      );
    },

    endBulk() {
      // The sheet content unmounts once closed, so the next open starts fresh.
      this.$emit("close");
    },

    downloadSampleCsv() {
      // Every column the import checks (notes included), then three sample rows.
      const blob = new Blob([templateCsv(this.outputs)], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      // Set up and trigger download
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `${this.product.title || "sample"}_template.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
  },
};
</script>

<style lang="scss" scoped>
.virtual-item-sheet.sd-modern-widget {
  --virtual-item-inset: 24px;
  padding: 0;
  border-block-end: 0;
  border-radius: 20px 20px 0 0;

  &.virtual-item-sheet--expanded {
    border-radius: 0;
  }

  .virtual-item-sheet__header {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 20px var(--virtual-item-inset) 16px;
    border-block-end: 1px solid var(--sd-modern-border);
    white-space: normal;
  }

  .virtual-item-sheet__heading {
    flex: 1;
    min-width: 0;
  }

  .sd-modern-title-text {
    font-size: 21px;
    font-weight: 650;
    line-height: 1.28;
    letter-spacing: -0.025em;
  }

  .sd-modern-subtitle {
    margin-block-start: 4px;
    font-size: var(--sd-modern-font-small);
    line-height: 1.5;
  }

  .virtual-item-sheet__id {
    color: var(--sd-modern-muted);
    font-weight: 500;
    font-size: var(--sd-modern-font-small);
    letter-spacing: 0;
    white-space: nowrap;
  }

  .virtual-item-sheet__content {
    width: min(760px, 100%);
    min-width: 0;
    margin-inline: auto;
    padding: 18px var(--virtual-item-inset) 20px;
    font-size: var(--sd-modern-font-body);
    line-height: 1.5;
  }

  .virtual-item-sheet__mode {
    width: 100%;
    margin-block-end: 18px;

    > :deep(.v-btn) {
      flex: 1 1 0;
      height: auto;
      min-height: 40px;
      font-size: var(--sd-modern-font-small);
      font-weight: 600;
      white-space: normal;
    }
  }

  .virtual-item-sheet__section-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 2px 12px;
    margin-block-end: 10px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 650;
      line-height: 1.4;
    }
  }

  .virtual-item-sheet__section {
    margin-block-start: 16px;
    padding-block-start: 15px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  .virtual-item-sheet__link {
    display: inline-flex;
    align-items: center;
    min-height: 30px;
    max-width: 100%;
    color: rgb(var(--v-theme-primary));
    font-size: var(--sd-modern-font-small);
    font-weight: 600;
    text-decoration: none;

    span {
      border-block-end: 1px solid currentColor;
    }
  }

  .virtual-item-sheet__hint {
    gap: 8px;
    margin-block: 15px 0;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: var(--sd-modern-font-small);
    line-height: 1.45;
  }

  .virtual-item-sheet__fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    > :first-child,
    > :last-child:nth-child(even) {
      grid-column: 1 / -1;
    }
  }

  .virtual-item-sheet__field {
    display: grid;
    gap: 5px;
    min-width: 0;
    align-content: start;

    > label {
      align-self: end;
      font-size: var(--sd-modern-font-small);
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  }

  // Subgrid aligns boxed controls when one of the paired labels wraps.
  .virtual-item-sheet__fields > .virtual-item-sheet__field {
    grid-template-rows: subgrid;
    grid-row: span 2;
  }

  .virtual-item-sheet__control {
    min-width: 0;

    :deep(.v-field) {
      --v-input-control-height: 44px;
      --v-input-padding-top: 0px;
      --v-field-padding-start: 12px;
      --v-field-padding-end: 12px;
      --v-field-padding-top: 0px;
      --v-field-padding-bottom: 0px;
      border-radius: 8px;
    }

    :deep(.v-field__input) {
      font-family: inherit;
      font-size: var(--sd-modern-font-body);
      line-height: 1.5;
    }

    :deep(.v-select__selection .product-variant-card-mini) {
      min-height: 0;
      padding: 0;
    }
  }

  .virtual-item-sheet__buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    width: min(760px, 100%);
    margin-inline: auto;

    > .sd-modern-button {
      min-height: 42px;
    }

    > .v-btn--variant-outlined {
      border-color: var(--sd-modern-border);
    }
  }

  .virtual-item-sheet__actions {
    padding: 12px var(--virtual-item-inset);
    border-block-start: 1px solid var(--sd-modern-border);
    background: var(--sd-modern-inset);
  }

  @media (max-width: 430px) {
    --virtual-item-inset: 15px;

    .sd-modern-title-text {
      font-size: 19px;
    }

    .virtual-item-sheet__fields {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 599px), (pointer: coarse) {
    .virtual-item-sheet__mode > :deep(.v-btn),
    .virtual-item-sheet__buttons > .sd-modern-button,
    .virtual-item-sheet__link {
      min-height: 44px;
    }
  }

  @media (pointer: coarse) {
    .virtual-item-sheet__control :deep(.v-field__input) {
      font-size: 16px;
    }
  }
}
</style>

<style lang="scss" scoped>
// Fullscreen frame for the bulk importer; the sheet scrolls inside it.
.virtual-item-importer.v-card {
  overflow-y: auto;
}
</style>
