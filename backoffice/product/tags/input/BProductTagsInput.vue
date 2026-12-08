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
  <div>
    <component
      :is="modern ? 'details' : 'div'"
      :class="dialog ? 'b-product-tags-input--dialog' : modern ? 'b-product-tags-input--modern b-product-edit-features__panel sd-modern-widget sd-modern-disclosure' : 'widget-box mb-5'"
    >
      <summary v-if="modern" class="sd-modern-disclosure__summary b-product-edit-features__summary">
        <b-product-edit-info-icon name="Tags" />
        <span class="b-product-edit-features__summary-copy">
          <span class="b-product-edit-features__summary-title">{{ $t('add_product.features_modern.tags_title') }}</span>
          <span class="b-product-edit-features__digest">{{ tags?.length ? tags.join(', ') : $t('add_product.features_modern.tags_empty') }}</span>
        </span>
        <span class="b-product-edit-features__count">{{ tags?.length || 0 }}</span>
        <b-product-edit-info-icon name="ChevronDown" class="b-product-edit-features__chevron" :size="16" />
      </summary>
      <div :class="{ 'b-product-edit-features__panel-content': modern }">
      <u-widget-header
        v-if="!refined"
        icon="label"
        :title="$t('product_tags.title')"
      ></u-widget-header>

      <p v-if="modern" class="b-product-edit-features__intro">{{ $t('add_product.features_modern.tags_intro') }}</p>

      <ul v-if="!refined" class="small text-muted ps-5 pa-2">
        <li v-for="(tip, index) in $tm('product_tags.tips')" :key="index" v-html="tip"></li>
      </ul>

      <!-- The tags dialog reports saving in its footer instead. -->
      <u-loading-progress v-if="busy && !dialog"></u-loading-progress>
      <!-- ▂▂▂▂▂▂▂▂▂▂▂▂▂ Tags ▂▂▂▂▂▂▂▂▂▂▂▂▂ -->
      <v-combobox
        v-model="tags"
        :class="{ 'sd-modern-underlined-field': refined }"
        :items="cache_items"
        :label="refined ? $t('add_product.features_modern.tags_title') : undefined"
        :hide-details="dialog ? true : modern ? 'auto' : false"
        :persistent-placeholder="dialog"
        chips
        clearable
        closable-chips
        multiple
        :placeholder="$t(dialog ? 'product_tags.dialog.placeholder' : 'product_tags.inputs.tags.placeholder')"
        variant="underlined"
        @update:model-value="markChanged"
      >
        <template v-slot:chip="{ props, internalItem: item }">
          <v-chip
            v-if="refined"
            v-bind="props"
            class="b-product-tags-input__chip"
            variant="outlined"
            size="default"
            :close-label="$t('global.actions.delete') + ' · ' + item.raw"
          >
            <span class="b-product-tags-input__chip-text">{{ item.raw }}</span>
            <template #close><b-product-edit-info-icon name="X" :size="14" /></template>
          </v-chip>
          <u-chip-tag v-else :tag="item.raw" v-bind="props"></u-chip-tag>
        </template>
      </v-combobox>
      <template v-if="dialog">
        <p class="b-product-tags-input__hint">{{ $t('product_tags.dialog.hint') }}</p>
        <!-- Recently used tags across products (local cache), one tap to add. -->
        <div v-if="recent_tags.length" class="b-product-tags-input__recent" role="group" :aria-label="$t('product_tags.dialog.recent')">
          <span class="b-product-tags-input__recent-label" aria-hidden="true">{{ $t('product_tags.dialog.recent') }}</span>
          <button
            v-for="tag in recent_tags"
            :key="tag"
            type="button"
            class="b-product-tags-input__recent-tag"
            :aria-label="$t('product_tags.dialog.add_recent', { tag })"
            @click="addTag(tag)"
          >
            <v-icon size="14" aria-hidden="true">add</v-icon><bdi>{{ tag }}</bdi>
          </button>
        </div>
      </template>
      <details v-if="modern" class="b-product-tags-input__help">
        <summary>{{ $t('add_product.features_modern.tags_help') }}</summary>
        <ul>
          <li v-for="(tip, index) in $tm('product_tags.tips')" :key="index" v-html="tip"></li>
        </ul>
      </details>
      </div>
    </component>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { debounce } from "lodash-es";
import { BackofficeLocalStorages } from "@selldone/core-js/helper/local-storage/BackofficeLocalStorages";
import UChipTag from "@selldone/components-vue/ui/chip/tag/UChipTag.vue";
import BProductEditInfoIcon from "../../edit/info/BProductEditInfoIcon.vue";

export default {
  name: "BProductTagsInput",
  components: { BProductEditInfoIcon, UChipTag },
  emits: ["status"],
  props: {
    modern: { type: Boolean, default: false },
    /** Field, hint and recently used tags for BProductTagsDialog; saving is reported through `status`. */
    dialog: { type: Boolean, default: false },
    product: {
      required: true,
      type: Object,
    },
  },

  data: () => ({
    tags: [],
    busy: false,
    change: false,
    cache_items: [],
  }),

  computed: {
    refined() {
      return this.modern || this.dialog;
    },
    recent_tags() {
      return this.cache_items.filter((tag) => !this.tags?.includes(tag)).slice(0, 6);
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },
  },

  watch: {
    tags: {
      handler: function (val, oldVal) {
        this.onChange();
      },
      deep: true,
    },
  },

  methods: {
    onChange() {
      this.setTags();
    },

    markChanged() {
      this.change = true;
      this.$emit("status", "saving");
    },

    addTag(tag) {
      this.markChanged();
      this.tags = [...(this.tags || []), tag];
    },

    /** Sends a pending (debounced) change now. */
    saveNow() {
      this.onChange.flush();
    },

    setTags() {
      if (!this.change) return;
      this.change = false;

      this.busy = true;
      this.$emit("status", "saving");
      this.tags = (this.tags || [])
        .filter((i) => !!i)
        .map((i) => i.toLowerCase())
        .unique();

      (this.IS_VENDOR_PANEL /*🟢 Vendor Panel 🟢*/
        ? window.$vendor.product.tags.set(
            this.$route.params.vendor_id,
            this.product.id,
            this.tags,
          )
        : window.$backoffice.product.tags.set(
            this.product.shop_id,
            this.product.id,
            this.tags,
          )
      )

        .then(({ tags }) => {
          this.product.tags = tags;
          BackofficeLocalStorages.SetProductCachedTags(
            this.$localstorage_base_path(),
            tags,
          );

          NotificationService.showSuccessAlert(
            null,
            this.$t("product_tags.notifications.tags_updated"),
          );
          this.$emit("status", "saved");
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
          this.$emit("status", "idle");
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },

  created() {
    this.onChange = debounce(this.onChange, 1500);
    this.tags = Array.isArray(this.product.tags) ? [...this.product.tags] : [];
    this.cache_items = BackofficeLocalStorages.GetProductCachedTags(
      this.$localstorage_base_path(),
    );
    if (!this.cache_items || !Array.isArray(this.cache_items))
      this.cache_items = [];
  },

  beforeUnmount() {
    this.onChange.cancel();
    this.setTags();
  },
};
</script>

<style lang="scss" scoped>
.b-product-tags-input--modern,
.b-product-tags-input--dialog {
  :deep(.v-combobox__selection) { height: auto; min-height: 32px; align-self: flex-start; }
  @media (max-width: 600px), (pointer: coarse) {
    :deep(.v-combobox__selection) { min-height: 44px; }
  }
  .b-product-tags-input__chip {
    box-sizing: border-box;
    max-width: 100%;
    min-height: 32px;
    height: auto;
    padding-block: 0;
    padding-inline: 10px 0;
    border: 0;
    box-shadow: inset 0 0 0 1px var(--sd-modern-border);
    border-radius: 8px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-family: inherit;
    font-size: 13px;
    line-height: 20px;
    white-space: normal;
    .b-product-tags-input__chip-text { min-width: 0; overflow-wrap: anywhere; white-space: normal; }
    :deep(.v-chip__content) { flex: 1; min-width: 0; padding-block: 6px; }
    :deep(.v-chip__close) { box-sizing: border-box; flex: 0 0 32px; width: 32px; min-width: 32px; height: 32px; min-height: 32px; padding: 0; margin: 0; margin-inline: 6px 0; color: var(--sd-modern-muted); }
    :deep(.v-chip__close:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -3px; border-radius: 6px; }
    @media (max-width: 600px), (pointer: coarse) {
      min-height: 44px;
      :deep(.v-chip__close) { flex: 0 0 44px; width: 44px; min-width: 44px; height: 44px; min-height: 44px; }
    }
  }
  .b-product-tags-input__help {
    margin-top: 18px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 21px;
    > summary { width: fit-content; padding-block: 8px; cursor: pointer; }
    > summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
    ul { padding-inline-start: 20px; margin-top: 8px; }
    li + li { margin-top: 7px; }
  }
}

.b-product-tags-input--dialog {
  .b-product-tags-input__hint {
    margin: 6px 0 0;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-tags-input__recent {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
  }
  .b-product-tags-input__recent-label {
    margin-inline-end: 4px;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    font-size: 13px;
    line-height: 20px;
  }
  .b-product-tags-input__recent-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 30px;
    padding-block: 0;
    padding-inline: 7px 10px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.24);
    border-radius: 8px;
    background: transparent;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-size: 13px;
    line-height: 20px;
    cursor: pointer;
    &:hover {
      border-color: rgba(var(--v-theme-on-surface), 0.45);
      background: rgba(var(--v-theme-on-surface), 0.04);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
    @media (max-width: 600px), (pointer: coarse) {
      min-height: 44px;
    }
  }
}
</style>
