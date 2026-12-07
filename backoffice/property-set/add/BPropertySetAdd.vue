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

<!--
  One editor for adding and editing a property set, laid out like the product editor: a section
  rail on the left (a Section select on narrow screens) and one section at a time. General holds
  the name; Variant names, Order and Suggested values hold what customers see; Preview shows it.
  One footer saves everything. A set without an id opens in Add mode (Add, Duplicate).
-->
<template>
  <v-card class="b-property-set-editor text-start" :aria-busy="busy">
    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Header ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <header class="b-property-set-editor__header">
      <div
        class="b-property-set-editor__bound b-property-set-editor__header-row"
      >
        <span class="b-property-set-editor__mark" aria-hidden="true">
          <img
            src="../../../assets/icons/property-sets.svg"
            alt=""
            width="24"
            height="24"
          />
        </span>
        <div class="b-property-set-editor__heading">
          <h2>{{ t(is_edit ? "title_edit" : "title_add") }}</h2>
          <p>{{ header_subtitle }}</p>
        </div>
      </div>
    </header>

    <v-card-text
      ref="canvas"
      class="sd-modern-canvas b-property-set-editor__canvas"
    >
      <div class="b-property-set-editor__bound b-property-set-editor__layout">
        <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Section rail ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
        <aside class="b-property-set-editor__side">
          <p class="sd-modern-eyebrow b-property-set-editor__rail-title">
            {{ t(is_edit ? "rail_edit" : "rail_add") }}
          </p>
          <div class="b-property-set-editor__mobile-nav">
            <label :for="section_select_id">{{ t("section") }}</label>
            <select :id="section_select_id" v-model="section">
              <option
                v-for="item in sections"
                :key="item.code"
                :value="item.code"
              >
                {{ item.title }}
              </option>
            </select>
          </div>
          <nav
            class="sd-modern-section-nav b-property-set-editor__nav"
            :aria-label="t('sections_label')"
          >
            <template v-for="item in sections" :key="item.code">
              <div
                v-if="item.group"
                class="sd-modern-eyebrow b-property-set-editor__group"
              >
                {{ item.group }}
              </div>
              <button
                type="button"
                class="sd-modern-section-nav__item"
                :aria-current="section === item.code ? 'location' : undefined"
                @click="section = item.code"
              >
                <v-icon size="16" aria-hidden="true">{{ item.icon }}</v-icon>
                <span class="b-property-set-editor__nav-label">{{
                  item.title
                }}</span>
                <span
                  v-if="item.badge"
                  class="b-property-set-editor__badge"
                  :class="{
                    'b-property-set-editor__badge--accent': item.accent,
                  }"
                  >{{ item.badge }}</span
                >
                <span
                  v-if="item.missing"
                  class="sd-modern-status__dot sd-modern-status__dot--error"
                  role="img"
                  :aria-label="t('requires_name')"
                ></span>
              </button>
            </template>
          </nav>

          <div
            v-if="is_edit && typeof products_count === 'number'"
            class="b-property-set-editor__foot"
          >
            <span>{{ t("used_in") }}</span>
            <span class="b-property-set-editor__used">
              <span
                v-if="propertySet.products?.length"
                class="b-property-set-editor__thumbs"
              >
                <img
                  v-for="product in propertySet.products"
                  :key="product.id"
                  :src="getShopImagePath(product.icon, 64)"
                  :alt="product.title"
                  :title="product.title"
                  width="24"
                  height="24"
                />
              </span>
              {{
                t(
                  "used_in_value",
                  { count: $n(products_count) },
                  products_count,
                )
              }}
            </span>
            <small v-if="products_count > 0">{{ t("used_note") }}</small>
          </div>
          <div v-else-if="!is_edit" class="b-property-set-editor__foot">
            <span>{{ t("next_title") }}</span>
            <ol class="b-property-set-editor__steps">
              <li>{{ t("next_add") }}</li>
              <li>{{ t("next_assign") }}</li>
              <li>{{ t("next_show") }}</li>
            </ol>
          </div>
        </aside>

        <div class="b-property-set-editor__main">
          <div class="b-property-set-editor__section-head">
            <div>
              <v-icon size="22" aria-hidden="true">{{ current.icon }}</v-icon>
              <h3 :id="`${uid}-section`">{{ current.title }}</h3>
            </div>
            <p>{{ current.subtitle }}</p>
          </div>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ General ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <template v-if="section === 'general'">
            <section
              class="sd-modern-widget b-property-set-editor__card"
              :aria-labelledby="`${uid}-set`"
            >
              <h4 :id="`${uid}-set`" class="b-property-set-editor__card-title">
                {{ t("set_title") }}
              </h4>
              <p class="b-property-set-editor__card-subtitle">
                {{ t("set_subtitle") }}
              </p>

              <v-text-field
                v-model="title"
                class="sd-modern-underlined-field"
                :label="t('name') + ' *'"
                :placeholder="t('name_placeholder')"
                :disabled="busy"
                maxlength="255"
                hide-details="auto"
                persistent-placeholder
                variant="underlined"
              ></v-text-field>
              <div
                v-if="!title.trim() && suggestions.length"
                class="b-property-set-editor__suggestions"
              >
                <span>{{ t("suggestions") }}</span>
                <button
                  v-for="suggestion in suggestions"
                  :key="suggestion"
                  type="button"
                  class="b-property-set-editor__suggestion"
                  :disabled="busy"
                  @click="title = suggestion"
                >
                  {{ suggestion }}
                </button>
              </div>

              <v-text-field
                v-model="description"
                class="sd-modern-underlined-field b-property-set-editor__description"
                :label="t('description')"
                :placeholder="t('description_placeholder')"
                :disabled="busy"
                maxlength="255"
                hide-details="auto"
                persistent-placeholder
                variant="underlined"
              ></v-text-field>
            </section>

            <section
              v-if="is_edit"
              class="sd-modern-widget b-property-set-editor__card"
              :aria-labelledby="`${uid}-glance`"
            >
              <h4
                :id="`${uid}-glance`"
                class="b-property-set-editor__card-title"
              >
                {{ t("glance_title") }}
              </h4>
              <dl class="b-property-set-editor__facts">
                <dt>{{ t("glance_names") }}</dt>
                <dd>
                  {{ custom ? variants_summary : t("modes.store.title") }}
                </dd>
                <template v-if="propertySet.created_at">
                  <dt>{{ t("created") }}</dt>
                  <dd>{{ getLocalDateString(propertySet.created_at) }}</dd>
                </template>
                <template v-if="propertySet.updated_at">
                  <dt>{{ t("updated") }}</dt>
                  <dd>{{ getLocalTimeString(propertySet.updated_at) }}</dd>
                </template>
                <dt>{{ t("id") }}</dt>
                <dd>{{ propertySet.id }}</dd>
              </dl>
            </section>
          </template>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Variant names ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <template v-else-if="section === 'names'">
            <section
              class="sd-modern-widget b-property-set-editor__card"
              :aria-labelledby="`${uid}-modes`"
            >
              <h4
                :id="`${uid}-modes`"
                class="b-property-set-editor__card-title b-property-set-editor__card-title--spaced"
              >
                {{ t("which_names") }}
              </h4>
              <div
                class="b-property-set-editor__modes"
                role="radiogroup"
                :aria-labelledby="`${uid}-modes`"
              >
                <button
                  v-for="(option, index) in mode_options"
                  :key="option.code"
                  ref="modeButtons"
                  type="button"
                  role="radio"
                  class="b-property-set-editor__mode"
                  :class="{
                    'b-property-set-editor__mode--active':
                      custom === option.custom,
                  }"
                  :aria-checked="custom === option.custom ? 'true' : 'false'"
                  :tabindex="custom === option.custom ? 0 : -1"
                  :disabled="busy"
                  @click="custom = option.custom"
                  @keydown="onModeKey($event, index)"
                >
                  <v-icon size="18" aria-hidden="true">{{ option.icon }}</v-icon>
                  <span class="b-property-set-editor__mode-text">
                    <span>{{ t(`modes.${option.code}.title`) }}</span>
                    <small>{{ t(`modes.${option.code}.caption`) }}</small>
                  </span>
                </button>
              </div>

              <template v-if="!custom">
                <div class="b-property-set-editor__store">
                  <p>{{ t("store_intro") }}</p>
                  <ol class="b-property-set-editor__store-names">
                    <li
                      v-for="(variant, index) in store_variants"
                      :key="variant.code"
                    >
                      <span class="b-property-set-editor__store-index">{{
                        $n(index + 1)
                      }}</span>
                      <v-icon size="16" aria-hidden="true">{{
                        variant.icon
                      }}</v-icon>
                      {{ variant.name }}
                    </li>
                  </ol>
                  <a
                    v-if="theme_variants_url"
                    :href="theme_variants_url"
                    class="b-property-set-editor__link"
                    target="_blank"
                    rel="noopener"
                    :title="t('rename_store_hint')"
                    >{{ t("rename_store")
                    }}<v-icon size="15" aria-hidden="true">north_east</v-icon
                    ><span class="b-property-set-editor__sr">{{
                      t("new_tab")
                    }}</span></a
                  >
                </div>
                <p
                  v-if="clears_custom"
                  class="b-property-set-editor__warning"
                  role="status"
                >
                  <v-icon size="18" aria-hidden="true">warning_amber</v-icon>
                  {{
                    t(
                      "clear_warning",
                      { count: $n(products_count || 0) },
                      products_count || 0,
                    )
                  }}
                </p>
              </template>
            </section>

            <section
              v-if="custom"
              class="sd-modern-widget b-property-set-editor__card"
              :aria-labelledby="`${uid}-rows`"
            >
              <div class="b-property-set-editor__card-head">
                <h4 :id="`${uid}-rows`" class="b-property-set-editor__card-title">
                  {{ t("names_title") }}
                </h4>
                <a
                  href="https://fonts.google.com/icons"
                  class="b-property-set-editor__link"
                  target="_blank"
                  rel="noopener"
                  >{{ t("browse_icons")
                  }}<v-icon size="15" aria-hidden="true">north_east</v-icon
                  ><span class="b-property-set-editor__sr">{{
                    t("new_tab")
                  }}</span></a
                >
              </div>
              <ul class="b-property-set-editor__rows">
                <b-property-set-variant-row
                  v-for="(row, index) in variants"
                  :key="row.code"
                  :model-value="row"
                  :disabled="busy"
                  @update:model-value="setVariant(index, $event)"
                ></b-property-set-variant-row>
              </ul>
              <p class="b-property-set-editor__note">{{ t("names_tip") }}</p>
            </section>
          </template>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Order and values need custom names ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <section
            v-else-if="!custom && ['order', 'values'].includes(section)"
            class="sd-modern-widget b-property-set-editor__card b-property-set-editor__card--empty"
          >
            <v-icon size="26" aria-hidden="true">{{ current.icon }}</v-icon>
            <h4 class="b-property-set-editor__card-title">
              {{ t("needs_custom_title") }}
            </h4>
            <p>{{ t(`needs_custom_${section}`) }}</p>
            <v-btn
              class="sd-modern-button"
              variant="outlined"
              prepend-icon="edit_note"
              :disabled="busy"
              @click="custom = true"
            >
              {{ t("use_custom") }}
            </v-btn>
          </section>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Order ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <section
            v-else-if="section === 'order'"
            class="sd-modern-widget b-property-set-editor__card"
            :aria-labelledby="`${uid}-order`"
          >
            <div class="b-property-set-editor__card-head">
              <h4 :id="`${uid}-order`" class="b-property-set-editor__card-title">
                {{ t("order_title") }}
              </h4>
              <v-btn
                class="b-property-set-editor__text-button"
                variant="text"
                size="small"
                color="primary"
                prepend-icon="restart_alt"
                :disabled="busy || !own_order"
                @click="useStoreOrder"
              >
                {{ t("order_reset") }}
              </v-btn>
            </div>
            <u-sortable-list
              v-model="variants"
              tag="ol"
              item-key="code"
              handle=".b-property-set-editor__handle"
              ghost-class="b-property-set-editor__ghost"
              animation="200"
              class="b-property-set-editor__rows"
              :aria-label="t('rows_label')"
              :disabled="busy"
            >
              <template #item="{ index }">
                <li class="b-property-set-editor__order-row">
                  <span
                    class="b-property-set-editor__handle"
                    :title="t('row.drag')"
                    aria-hidden="true"
                  >
                    <v-icon size="20">drag_indicator</v-icon>
                  </span>
                  <span class="b-property-set-editor__order-index">{{
                    $n(index + 1)
                  }}</span>
                  <v-icon size="20" aria-hidden="true">{{
                    rows[index].icon
                  }}</v-icon>
                  <span class="b-property-set-editor__order-name">
                    <span>{{ rows[index].name }}</span>
                    <small v-if="rows[index].was">{{
                      t("instead_of", { name: rows[index].was })
                    }}</small>
                  </span>
                  <v-btn
                    v-for="move in [-1, 1]"
                    :key="move"
                    :aria-label="
                      t(move < 0 ? 'row.move_up' : 'row.move_down', {
                        name: rows[index].name,
                      })
                    "
                    :disabled="
                      busy ||
                      (move < 0 ? index === 0 : index === variants.length - 1)
                    "
                    density="comfortable"
                    icon
                    size="small"
                    variant="text"
                    @click="moveVariant(index, move)"
                  >
                    <v-icon size="20">{{
                      move < 0 ? "arrow_upward" : "arrow_downward"
                    }}</v-icon>
                    <v-tooltip
                      activator="parent"
                      location="top"
                      :open-on-focus="true"
                      content-class="sd-modern-tooltip text-start"
                      >{{ t(move < 0 ? "row.up" : "row.down") }}</v-tooltip
                    >
                  </v-btn>
                </li>
              </template>
            </u-sortable-list>
            <p class="b-property-set-editor__note">{{ t("order_tip") }}</p>
          </section>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Suggested values ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <section
            v-else-if="section === 'values'"
            class="sd-modern-widget b-property-set-editor__card"
            :aria-labelledby="`${uid}-values`"
          >
            <h4 :id="`${uid}-values`" class="b-property-set-editor__card-title">
              {{ t("values_title") }}
            </h4>
            <p class="b-property-set-editor__card-subtitle">
              {{ t("values_subtitle") }}
            </p>
            <ul class="b-property-set-editor__rows">
              <b-property-set-variant-values
                v-for="(row, index) in variants"
                :key="row.code"
                :model-value="row"
                :disabled="busy"
                @update:model-value="setVariant(index, $event)"
              ></b-property-set-variant-values>
            </ul>
          </section>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Preview ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <section
            v-else
            class="sd-modern-widget b-property-set-editor__card"
            :aria-labelledby="`${uid}-preview`"
          >
            <h4 :id="`${uid}-preview`" class="b-property-set-editor__card-title">
              {{ t("preview_card") }}
            </h4>
            <p class="b-property-set-editor__card-subtitle">
              {{ t("preview_note") }}
            </p>
            <ol class="b-property-set-editor__preview">
              <li v-for="row in preview" :key="row.code">
                <span class="b-property-set-editor__preview-row">
                  <v-icon size="20" aria-hidden="true">{{ row.icon }}</v-icon>
                  <span class="b-property-set-editor__preview-name">{{
                    row.name
                  }}</span>
                  <span v-if="row.was" class="b-property-set-editor__was"
                    ><span aria-hidden="true"></span
                    >{{ t("instead_of", { name: row.was }) }}</span
                  >
                </span>
                <span
                  v-if="row.values.length"
                  class="b-property-set-editor__options"
                >
                  <span v-for="value in row.values" :key="value">{{
                    value
                  }}</span>
                </span>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </v-card-text>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Footer ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <footer class="b-property-set-editor__footer">
      <p class="b-property-set-editor__status" role="status" aria-live="polite">
        <span
          v-if="dirty"
          class="b-property-set-editor__dot"
          aria-hidden="true"
        ></span>
        {{ footer_note }}
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :disabled="busy"
        @click="$emit('close')"
      >
        {{ $t("global.actions.close") }}
      </v-btn>
      <v-btn
        class="sd-modern-button sd-modern-button--primary"
        color="primary"
        variant="elevated"
        :loading="busy"
        :disabled="!can_submit"
        @click="is_edit ? editPropertySet() : addPropertySet()"
      >
        <v-icon start>{{ is_edit ? "save" : "add" }}</v-icon>
        {{ is_edit ? $t("global.actions.save") : t("create") }}
      </v-btn>
    </footer>
  </v-card>
</template>

<script lang="ts">
import { ProductVariants } from "@selldone/core-js/enums/product/ProductVariants.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BPropertySetVariantRow from "@selldone/components-vue/backoffice/property-set/variant-row/BPropertySetVariantRow.vue";
import BPropertySetVariantValues from "@selldone/components-vue/backoffice/property-set/variant-values/BPropertySetVariantValues.vue";
import USortableList from "@selldone/components-vue/ui/sortable/USortableList.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

const MODES = [
  { custom: false, code: "store", icon: "storefront" },
  { custom: true, code: "custom", icon: "edit_note" },
];

// Rail order; Variant names opens the "On product pages" group.
const SECTIONS = [
  { code: "general", icon: "badge" },
  { code: "names", icon: "label", group: true },
  { code: "order", icon: "format_list_numbered" },
  { code: "values", icon: "playlist_add" },
  { code: "preview", icon: "visibility" },
];

export default {
  name: "BPropertySetAdd",
  mixins: [DateMixin],
  inject: ["$shop"],
  components: {
    BPropertySetVariantRow,
    BPropertySetVariantValues,
    USortableList,
  },
  emits: ["add", "edit", "close"],
  props: {
    // Accepted for existing callers; the editor has one design.
    modern: Boolean,
    dialogMode: Boolean,
    // Edit mode when it has an id; without one its values prefill Add (Duplicate).
    propertySet: {
      type: Object,
    },
  },
  data() {
    return {
      mode_options: MODES,
      section: "general",

      title: "",
      description: "",
      custom: false,
      variants: [], // [{code, name, icon, values}] in display order, every store code once.
      snapshot: null,

      busy: false,
    };
  },

  computed: {
    uid() {
      return `b-property-set-editor-${this.$.uid}`;
    },
    section_select_id() {
      return `${this.uid}-section-select`;
    },
    is_edit() {
      return !!this.propertySet?.id;
    },
    products_count() {
      return this.propertySet?.products_count;
    },
    header_subtitle() {
      if (!this.is_edit) return this.t("subtitle_add");
      const title = this.title.trim() || this.propertySet.title;
      return typeof this.products_count === "number"
        ? `${title} · ${this.t("used_in_value", { count: this.$n(this.products_count) }, this.products_count)}`
        : title;
    },
    suggestions() {
      const samples = this.$tm("suggestions.property_set.title");
      return Array.isArray(samples) ? samples.map((s) => String(s)) : [];
    },
    // Store-wide names and icons in store order (Settings › Theme › Custom variants already applied).
    store_variants() {
      return Object.values(ProductVariants).map((variant) => ({
        code: variant.code,
        name: this.$t(variant.name),
        icon: variant.icon,
      }));
    },
    // Opens in a new tab so unsaved edits here stay.
    theme_variants_url() {
      if (!this.$shop?.id || !this.$router?.hasRoute?.("BPageShopSettingTheme"))
        return null;
      try {
        return this.$router.resolve({
          name: "BPageShopSettingTheme",
          params: { shop_id: this.$shop.id },
          hash: "#variants",
        }).href;
      } catch (e) {
        return null; // Another app's router without this page's params.
      }
    },
    // Switching a saved custom set back to store names clears what it customized.
    clears_custom() {
      return (
        this.is_edit && !this.custom && Array.isArray(this.propertySet.variants)
      );
    },
    // What each variant shows with this set, in display order.
    rows() {
      return this.variants.map((row) => {
        const store = this.store_variants.find((v) => v.code === row.code);
        const name = (row.name || "").trim();
        const icon = (row.icon || "").trim();
        return {
          code: row.code,
          name: name || store.name,
          icon: icon || store.icon,
          was: name && name !== store.name ? store.name : null,
          changed:
            (!!name && name !== store.name) || (!!icon && icon !== store.icon),
          values: row.values,
        };
      });
    },
    changed_count() {
      return this.rows.filter((row) => row.changed).length;
    },
    own_order() {
      return this.variants.some(
        (row, i) => row.code !== this.store_variants[i]?.code,
      );
    },
    values_count() {
      return this.rows.reduce((sum, row) => sum + row.values.length, 0);
    },
    variants_summary() {
      const changed = this.changed_count;
      const values = this.values_count;
      return [
        this.t(
          "changed",
          { count: this.$n(changed), total: this.$n(this.store_variants.length) },
          changed,
        ),
        this.t(this.own_order ? "own_order" : "store_order"),
        values && this.t("values", { count: this.$n(values) }, values),
      ]
        .filter(Boolean)
        .join(" · ");
    },
    // Rail items with what each section holds; Order and Suggested values count only for custom names.
    sections() {
      const badges = {
        names: this.custom
          ? this.t(
              "badge_changed",
              { count: this.$n(this.changed_count) },
              this.changed_count,
            )
          : this.t("badge_store"),
        order: this.custom && this.own_order ? this.t("badge_own") : null,
        values:
          this.custom && this.values_count ? this.$n(this.values_count) : null,
      };
      return SECTIONS.map((item) => ({
        ...item,
        group: item.group ? this.t("group_pages") : null,
        title: this.t(`sections.${item.code}.title`),
        subtitle: this.t(`sections.${item.code}.subtitle`),
        badge: badges[item.code] || null,
        accent:
          (item.code === "names" && this.custom && this.changed_count > 0) ||
          item.code === "order",
        // A missing name blocks saving; the dot leads back to General.
        missing:
          item.code === "general" &&
          this.section !== "general" &&
          !this.title.trim(),
      }));
    },
    current() {
      return (
        this.sections.find((item) => item.code === this.section) ||
        this.sections[0]
      );
    },
    // What customers see on these products' pages.
    preview() {
      if (this.custom) return this.rows;
      return this.store_variants.map((variant) => ({
        ...variant,
        was: null,
        values: [],
      }));
    },
    // Comparable form state: a store-names set ignores the rows it would not save.
    state() {
      return JSON.stringify([
        this.title.trim(),
        this.description.trim(),
        this.custom ? this.payloadVariants() : null,
      ]);
    },
    dirty() {
      return this.state !== this.snapshot;
    },
    can_submit() {
      return !this.busy && !!this.title.trim() && (!this.is_edit || this.dirty);
    },
    footer_note() {
      if (!this.title.trim())
        return this.t(this.is_edit ? "requires_name" : "requires_name_add");
      if (!this.is_edit) return this.t("ready_add");
      const count = this.products_count;
      if (this.dirty)
        return count > 0
          ? this.t("unsaved_scope", { count: this.$n(count) }, count)
          : this.t("unsaved");
      return typeof count === "number"
        ? this.t("used_in_value", { count: this.$n(count) }, count)
        : "";
    },
  },

  watch: {
    propertySet() {
      this.init();
    },
    // A new section starts at its top, as in the product editor.
    section() {
      this.$refs.canvas?.$el?.scrollTo?.({ top: 0 });
    },
  },
  created() {
    this.init();
  },
  methods: {
    t(key, ...args) {
      return this.$t(`property_set_add.editor.${key}`, ...args);
    },

    init() {
      const set = this.propertySet;
      this.section = "general";
      this.title = set?.title ?? "";
      this.description = set?.description ?? "";
      this.custom = !!set?.variants;

      // Saved rows first, in their order, then any store code they lack.
      const codes = this.store_variants.map((variant) => variant.code);
      const saved = Array.isArray(set?.variants)
        ? set.variants.filter(
            (row, i, all) =>
              codes.includes(row?.code) &&
              all.findIndex((other) => other?.code === row.code) === i,
          )
        : [];
      this.variants = [
        ...saved,
        ...codes
          .filter((code) => !saved.some((row) => row.code === code))
          .map((code) => ({ code })),
      ].map((row) => ({
        code: row.code,
        name: row.name ?? "",
        icon: row.icon ?? "",
        values: Array.isArray(row.values)
          ? row.values.filter((v) => typeof v === "string" && v.trim())
          : [],
      }));

      this.snapshot = this.state;
    },

    // Every code in display order; empty name, icon or values mean the store's.
    payloadVariants() {
      return this.variants.map((row) => ({
        code: row.code,
        name: row.name.trim() || null,
        icon: row.icon.trim() || null,
        values: row.values.length ? [...row.values] : null,
      }));
    },
    payload() {
      return {
        title: this.title.trim(),
        description: this.description.trim() || null,
        variants: this.custom ? this.payloadVariants() : null,
      };
    },

    setVariant(index, row) {
      this.variants.splice(index, 1, row);
    },
    moveVariant(index, step) {
      const to = index + step;
      if (to < 0 || to >= this.variants.length) return;
      const rows = [...this.variants];
      [rows[index], rows[to]] = [rows[to], rows[index]];
      this.variants = rows;
    },
    // Keeps each variant's names, icons and values; only the order changes.
    useStoreOrder() {
      const codes = this.store_variants.map((variant) => variant.code);
      this.variants = [...this.variants].sort(
        (a, b) => codes.indexOf(a.code) - codes.indexOf(b.code),
      );
    },

    // Arrow keys move the choice, as in a native radio group.
    onModeKey(event, index) {
      let step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
        event.key
      ];
      if (!step) return;
      event.preventDefault();
      // Left and right follow the reading direction.
      if (
        ["ArrowLeft", "ArrowRight"].includes(event.key) &&
        this.$vuetify?.locale?.isRtl
      )
        step = -step;
      const next = (index + step + MODES.length) % MODES.length;
      this.custom = MODES[next].custom;
      this.$nextTick(() => this.$refs.modeButtons?.[next]?.focus());
    },

    addPropertySet() {
      if (!this.can_submit) return;
      this.busy = true;
      axios
        .post(window.API.POST_ADD_PROPERTY_SET(this.$shop.id), this.payload())
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          NotificationService.showSuccessAlert(null, this.t("added"));
          this.$emit("add", data.property_set);
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },

    // PUT is sparse: the editor sends all three fields so a cleared description or a
    // switch back to store names (variants: null) is saved too.
    editPropertySet() {
      if (!this.can_submit) return;
      this.busy = true;
      axios
        .put(
          window.API.PUT_EDIT_PROPERTY_SET(this.$shop.id, this.propertySet.id),
          this.payload(),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          NotificationService.showSuccessAlert(null, this.t("saved"));
          this.snapshot = this.state;
          this.$emit("edit", data.property_set);
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-property-set-editor {
  --b-property-set-editor-bound: 1096px;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));

  &__bound {
    box-sizing: border-box;
    inline-size: min(var(--b-property-set-editor-bound), 100%);
    margin-inline: auto;
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Header ━━━━━━━━━━━━━━━━━━━━━━
  &__header {
    flex: 0 0 auto;
    padding: 18px 24px;
    border-block-end: 1px solid rgba(var(--v-theme-on-surface), 0.09);
  }

  &__header-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  &__mark {
    display: inline-flex;
    flex: 0 0 40px;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: rgba(var(--v-theme-on-surface), 0.05);

    img {
      width: 24px;
      height: 24px;
    }
  }

  &__heading {
    min-width: 0;

    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      line-height: 26px;
    }

    p {
      margin: 0;
      overflow: hidden;
      color: rgba(var(--v-theme-on-surface), 0.66);
      font-size: 13px;
      line-height: 20px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Layout: rail + one section ━━━━━━━━━━━━━━━━━━━━━━
  &__canvas.v-card-text {
    padding: 30px 28px 34px;
  }

  &__layout {
    display: grid;
    grid-template-columns: 208px minmax(0, 1fr);
    align-items: start;
    gap: 26px;
  }

  &__side {
    position: sticky;
    top: 0;
    min-width: 0;
  }

  &__rail-title {
    margin: 5px 10px 15px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
  }

  &__mobile-nav {
    display: none;
  }

  &__nav {
    gap: 5px;
    padding-block: 3px 0;

    > button {
      min-height: 42px;
      font-weight: 400;
    }

    > button[aria-current] {
      font-weight: 500;
    }
  }

  &__group {
    margin: 15px 10px 7px;
    font-weight: 400;
  }

  &__nav-label {
    flex: 1 1 auto;
    min-width: 0;
  }

  &__badge {
    flex: none;
    padding-inline: 7px;
    border-radius: 999px;
    background: var(--sd-modern-inset);
    color: rgba(var(--v-theme-on-surface), 0.78);
    font-size: 11px;
    font-weight: 500;
    line-height: 20px;
    font-variant-numeric: tabular-nums;

    &--accent {
      background: rgba(var(--v-theme-primary), 0.1);
      color: rgb(var(--v-theme-primary));
    }
  }

  &__foot {
    display: grid;
    gap: 8px;
    margin: 18px 10px 0;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
    font-size: 13px;
    line-height: 19px;

    > span:first-child {
      color: var(--sd-modern-muted);
      font-size: 11px;
      line-height: 16px;
    }

    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  &__used {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__thumbs {
    display: inline-flex;

    img {
      width: 24px;
      height: 24px;
      margin-inline-end: -6px;
      border-radius: 50%;
      object-fit: cover;
      background: #fff;
      box-shadow: 0 0 0 2px var(--sd-modern-canvas-color, #f4f4f5);
    }
  }

  &__steps {
    margin: 0;
    padding-inline-start: 18px;
    color: rgba(var(--v-theme-on-surface), 0.78);
    font-size: 12px;
    line-height: 18px;

    li + li {
      margin-block-start: 6px;
    }
  }

  &__main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    min-width: 0;
  }

  &__section-head {
    > div {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    h3 {
      margin: 0;
      font-size: 23px;
      font-weight: 600;
      line-height: 31px;
      letter-spacing: -0.45px;
    }

    p {
      margin: 4px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Cards ━━━━━━━━━━━━━━━━━━━━━━
  &__card.sd-modern-widget {
    padding: 24px;
    border-radius: 18px;
  }

  &__card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-block-end: 12px;

    > h4 {
      flex: 1 1 auto;
    }
  }

  &__card-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;

    &--spaced {
      margin-block-end: 14px;
    }
  }

  &__card-subtitle {
    margin: 2px 0 18px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  &__card--empty {
    display: grid;
    justify-items: start;
    gap: 6px;

    > .v-icon {
      color: var(--sd-modern-muted);
    }

    > p {
      max-width: 520px;
      margin: 0 0 8px;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }

  &__note {
    margin: 12px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ General ━━━━━━━━━━━━━━━━━━━━━━
  &__suggestions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-block-start: 10px;

    > span {
      margin-inline-end: 2px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  &__suggestion {
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--sd-modern-inset);
    font-size: 12px;
    line-height: 18px;

    &:hover:not(:disabled) {
      background: rgba(var(--v-theme-on-surface), 0.09);
    }
  }

  &__description {
    margin-block-start: 18px;
  }

  &__facts {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 10px 18px;
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 20px;

    dt {
      color: var(--sd-modern-muted);
    }

    dd {
      margin: 0;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Variant names ━━━━━━━━━━━━━━━━━━━━━━
  &__modes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    padding: 5px;
    border-radius: 14px;
    background: rgba(var(--v-theme-on-surface), 0.05);
  }

  &__mode {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 56px;
    padding: 8px 12px;
    border-radius: 10px;
    color: rgba(var(--v-theme-on-surface), 0.78);
    background: transparent;
    text-align: start;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      box-shadow 0.15s ease;

    &:hover:not(:disabled, &--active) {
      background: rgba(var(--v-theme-on-surface), 0.04);
    }

    &:disabled {
      cursor: default;
      opacity: 0.6;
    }

    &--active {
      color: rgb(var(--v-theme-on-surface));
      background: rgb(var(--v-theme-surface));
      box-shadow: var(--sd-modern-selected-shadow);
    }
  }

  &__mode-text {
    display: grid;
    min-width: 0;

    span {
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }

    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 16px;
    }
  }

  &__store {
    margin-block-start: 16px;
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--sd-modern-inset);

    p {
      margin: 0 0 10px;
      font-size: 13px;
      line-height: 20px;
    }
  }

  &__store-names {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding-block: 3px;
      padding-inline: 4px 10px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 999px;
      background: rgb(var(--v-theme-surface));
      font-size: 12px;
      line-height: 18px;
    }
  }

  &__store-index,
  &__order-index {
    display: grid;
    flex: none;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    font-size: 10px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
    text-decoration: none;

    &:hover,
    &:focus-visible {
      text-decoration: underline;
    }
  }

  &__store &__link {
    margin-block-start: 12px;
    font-size: 13px;
    line-height: 19px;
  }

  &__warning {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 20px;

    .v-icon {
      flex: 0 0 auto;
      margin-block-start: 1px;
      color: rgb(var(--v-theme-warning));
    }
  }

  &__rows {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    list-style: none;
  }

  :deep(.b-property-set-editor__ghost) {
    opacity: 0.4;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Order ━━━━━━━━━━━━━━━━━━━━━━
  &__order-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 8px 10px 8px 12px;
    background: rgb(var(--v-theme-surface));

    & + & {
      border-block-start: 1px solid var(--sd-modern-border);
    }

    > .v-icon {
      flex: none;
      color: rgba(var(--v-theme-on-surface), 0.78);
    }

    &.b-property-set-editor__ghost {
      opacity: 0.4;
    }
  }

  &__handle {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--sd-modern-muted);
    cursor: grab;
  }

  &__order-name {
    display: grid;
    flex: 1 1 auto;
    min-width: 0;

    > span {
      overflow: hidden;
      font-weight: 500;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Preview ━━━━━━━━━━━━━━━━━━━━━━
  &__preview {
    margin: 0;
    padding: 6px 0;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    list-style: none;

    li {
      display: grid;
      gap: 6px;
      min-width: 0;
      padding: 9px 16px;
    }
  }

  &__preview-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;

    .v-icon {
      flex: none;
      color: rgba(var(--v-theme-on-surface), 0.78);
    }
  }

  &__preview-name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 21px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__was {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 5px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;

    > span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgb(var(--v-theme-primary));
    }
  }

  &__options {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-inline-start: 30px;

    > span {
      padding: 3px 11px;
      border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
      border-radius: 8px;
      font-size: 12px;
      line-height: 18px;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Footer ━━━━━━━━━━━━━━━━━━━━━━
  &__footer {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px 10px;
    // Actions line up with the content above and keep clear of floating corner controls.
    padding: 12px
      max(min(80px, 25vw), calc((100% - var(--b-property-set-editor-bound)) / 2));
    border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.09);
    background: rgb(var(--v-theme-surface));
  }

  &__status {
    display: flex;
    flex: 1 1 220px;
    align-items: center;
    gap: 8px;
    min-width: 0;
    margin: 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  &__dot {
    flex: 0 0 8px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgb(var(--v-theme-warning));
  }

  button:focus-visible,
  a:focus-visible,
  select:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 1px;
  }
}

// Narrow screens: a Section select replaces the rail, as in the product editor.
@media (max-width: 759px) {
  .b-property-set-editor {
    &__canvas.v-card-text {
      padding: 20px 18px 26px;
    }

    &__layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
    }

    &__side {
      position: static;
    }

    &__rail-title,
    &__nav,
    &__foot {
      display: none;
    }

    &__mobile-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;

      label {
        color: var(--sd-modern-muted);
        font-size: 12px;
      }

      select {
        width: min(230px, 70%);
        min-height: 44px;
        padding: 8px 0;
        border-block-end: 1px solid var(--sd-modern-border);
        color: rgb(var(--v-theme-on-surface));
        background: transparent;
        appearance: auto;
        font-family: inherit;
        // 16px keeps iOS from zooming into the field.
        font-size: 16px;
      }

      option {
        color: rgb(var(--v-theme-on-surface));
        background: rgb(var(--v-theme-surface));
      }
    }

    &__section-head h3 {
      font-size: 21px;
      line-height: 29px;
    }
  }
}

@media (max-width: 599px) {
  .b-property-set-editor {
    &__header {
      padding: 14px 16px;
    }

    &__canvas.v-card-text {
      padding: 16px 12px 22px;
    }

    &__main {
      gap: 12px;
    }

    &__card.sd-modern-widget {
      padding: 18px 16px;
    }

    &__modes {
      grid-template-columns: minmax(0, 1fr);
    }

    &__order-row {
      gap: 8px;
      padding-inline: 10px 6px;
    }

    &__handle {
      display: none;
    }

    &__footer {
      padding: 12px 16px;
    }

    &__status {
      flex-basis: 100%;
    }
  }
}
</style>
