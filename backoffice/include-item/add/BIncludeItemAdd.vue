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

<!--
  One editor for adding and editing an included item, in sections like the product
  editor: Item, Link, Page content and Preview, with a Section select on narrow screens.
  Sections stay mounted (v-show), so a picked image and page values survive switching.
  The image goes with the add/edit request, so the uploader only holds the file.
-->
<template>
  <v-card class="b-include-editor text-start" :aria-busy="busy">
    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Header ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <header class="b-include-editor__header">
      <div class="b-include-editor__bound b-include-editor__header-row">
        <span class="b-include-editor__mark" aria-hidden="true">
          <v-icon size="20">bento</v-icon>
        </span>
        <div class="b-include-editor__heading">
          <h2>
            {{
              $t(
                is_edit
                  ? "include_item_add.dialog_title_edit"
                  : "include_item_add.dialog_title_add",
              )
            }}
          </h2>
          <p>{{ header_subtitle }}</p>
        </div>
      </div>
    </header>

    <v-card-text ref="canvas" class="sd-modern-canvas b-include-editor__canvas">
      <div class="b-include-editor__bound b-include-editor__layout">
        <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Section rail ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
        <aside class="b-include-editor__side">
          <p class="sd-modern-eyebrow b-include-editor__rail-title">
            {{
              $t(
                is_edit
                  ? "include_item_add.dialog_title_edit"
                  : "include_item_add.dialog_title_add",
              )
            }}
          </p>
          <div class="b-include-editor__mobile-nav">
            <label :for="section_select_id">{{ t("nav.section") }}</label>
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
            class="sd-modern-section-nav b-include-editor__nav"
            :aria-label="t('nav.label')"
          >
            <template v-for="item in sections" :key="item.code">
              <div
                v-if="item.group"
                class="sd-modern-eyebrow b-include-editor__group"
              >
                {{ item.group }}
              </div>
              <hr v-if="item.rule" class="b-include-editor__rule" />
              <button
                type="button"
                class="sd-modern-section-nav__item"
                :aria-current="section === item.code ? 'location' : undefined"
                @click="section = item.code"
              >
                <v-icon size="16" aria-hidden="true">{{ item.icon }}</v-icon>
                <span class="b-include-editor__nav-label">{{
                  item.title
                }}</span>
                <span
                  v-if="item.badge"
                  class="b-include-editor__badge"
                  :class="`b-include-editor__badge--${item.badge.tone}`"
                  >{{ item.badge.text }}</span
                >
                <span
                  v-if="item.dirty"
                  class="sd-modern-status__dot sd-modern-status__dot--warning"
                  role="img"
                  :aria-label="t('unsaved')"
                ></span>
              </button>
            </template>
          </nav>

          <div
            v-if="is_edit && typeof include.products_count === 'number'"
            class="b-include-editor__foot"
          >
            <span>{{ t("used_in") }}</span>
            <span class="b-include-editor__used">
              <v-icon size="18" aria-hidden="true">inventory_2</v-icon>
              {{
                t(
                  "used_in_value",
                  { count: $n(include.products_count) },
                  include.products_count,
                )
              }}
            </span>
            <small v-if="include.products_count > 0">{{
              t("foot.save_all")
            }}</small>
          </div>
          <div v-else-if="!is_edit" class="b-include-editor__foot">
            <span>{{ t("next_title") }}</span>
            <ol class="b-include-editor__steps">
              <li>{{ t("next_products") }}</li>
              <li>{{ t("next_translate") }}</li>
            </ol>
          </div>
        </aside>

        <div class="b-include-editor__main">
          <div class="b-include-editor__section-head">
            <div>
              <v-icon size="22" aria-hidden="true">{{ current.icon }}</v-icon>
              <h3 :id="`${uid}-section`">{{ current.title }}</h3>
            </div>
            <p>{{ current.subtitle }}</p>
          </div>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Item ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <div v-show="section === 'item'" class="b-include-editor__panes">
            <section
              class="sd-modern-widget b-include-editor__card"
              :aria-labelledby="`${uid}-item`"
            >
              <h4 :id="`${uid}-item`" class="b-include-editor__card-title">
                {{ t("item_title") }}
              </h4>
              <p class="b-include-editor__card-subtitle">
                {{ t("item_subtitle") }}
              </p>

              <div class="b-include-editor__item">
                <s-image-uploader
                  :key="uploader_key"
                  class="b-include-editor__image"
                  :image="
                    include?.image ? getShopImagePath(include.image) : undefined
                  "
                  :label="t(is_edit ? 'image' : 'image_required')"
                  :choose-label="t('choose_image')"
                  :edit-label="t('replace_image')"
                  :remove-label="t('remove_image')"
                  :hint="t('image_hint')"
                  :disabled="busy"
                  max-file-size="1MB"
                  param-name="photo"
                  defer-upload
                  thumbnail
                  modern
                  @on-add-file="onImageAdded"
                  @on-remove-file="setImage(null)"
                ></s-image-uploader>

                <div class="b-include-editor__fields">
                  <v-text-field
                    v-model="include_title"
                    class="sd-modern-underlined-field"
                    :label="$t('global.commons.title') + ' *'"
                    :placeholder="t('title_placeholder')"
                    :hint="t('title_hint')"
                    :disabled="busy"
                    counter="256"
                    maxlength="256"
                    persistent-hint
                    persistent-placeholder
                    variant="underlined"
                  >
                    <template v-if="is_edit" #append-inner>
                      <b-translation-button-include
                        :include="include"
                        :shop="shop"
                        :label="$t('global.commons.title')"
                        translation-key="title"
                      ></b-translation-button-include>
                    </template>
                  </v-text-field>

                  <v-text-field
                    v-model="include_code"
                    class="sd-modern-underlined-field b-include-editor__code"
                    :label="t('code')"
                    :placeholder="t('code_placeholder')"
                    :hint="t('code_hint')"
                    :disabled="busy"
                    counter="32"
                    maxlength="32"
                    dir="ltr"
                    persistent-hint
                    persistent-placeholder
                    variant="underlined"
                    @update:model-value="code_touched = true"
                  ></v-text-field>

                  <v-text-field
                    v-model="include_description"
                    class="sd-modern-underlined-field"
                    :label="$t('global.commons.description')"
                    :placeholder="t('description_placeholder')"
                    :hint="t('description_hint')"
                    :disabled="busy"
                    counter="256"
                    maxlength="256"
                    persistent-hint
                    persistent-placeholder
                    variant="underlined"
                  >
                    <template v-if="is_edit" #append-inner>
                      <b-translation-button-include
                        :include="include"
                        :shop="shop"
                        :label="$t('global.commons.description')"
                        translation-key="description"
                      ></b-translation-button-include>
                    </template>
                  </v-text-field>

                  <p v-if="!is_edit" class="b-include-editor__note">
                    <v-icon size="16" aria-hidden="true">translate</v-icon>
                    {{ t("translate_later") }}
                  </p>
                </div>
              </div>

              <p class="b-include-editor__tip">
                <v-icon size="16" aria-hidden="true">lightbulb_outline</v-icon>
                {{ t("style_tip") }}
              </p>
            </section>

            <section
              v-if="is_edit"
              class="sd-modern-widget b-include-editor__card"
              :aria-labelledby="`${uid}-glance`"
            >
              <h4 :id="`${uid}-glance`" class="b-include-editor__card-title">
                {{ t("glance_title") }}
              </h4>
              <dl class="b-include-editor__facts">
                <template v-if="typeof include.products_count === 'number'">
                  <dt>{{ t("used_in") }}</dt>
                  <dd>
                    {{
                      t(
                        "used_in_value",
                        { count: $n(include.products_count) },
                        include.products_count,
                      )
                    }}
                  </dd>
                </template>
                <dt>{{ t("opens") }}</dt>
                <dd>{{ opens_summary }}</dd>
                <dt>{{ t("translations") }}</dt>
                <dd>
                  {{
                    translations_count
                      ? t(
                          "translations_value",
                          { count: $n(translations_count) },
                          translations_count,
                        )
                      : t("not_translated")
                  }}
                </dd>
                <template v-if="include.updated_at">
                  <dt>{{ t("updated") }}</dt>
                  <dd :title="getLocalTimeString(include.updated_at)">
                    {{ getFromNowString(include.updated_at) }}
                  </dd>
                </template>
                <dt>{{ t("id") }}</dt>
                <dd>{{ include.id }}</dd>
              </dl>
            </section>
          </div>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Link ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <div v-show="section === 'link'" class="b-include-editor__panes">
            <section
              class="sd-modern-widget b-include-editor__card"
              :aria-labelledby="`${uid}-link`"
            >
              <h4 :id="`${uid}-link`" class="b-include-editor__card-title">
                {{ t("link_title") }}
              </h4>
              <p class="b-include-editor__card-subtitle">
                {{ t("link_subtitle") }}
              </p>

              <div
                class="b-include-editor__modes"
                role="radiogroup"
                :aria-labelledby="`${uid}-link`"
              >
                <button
                  v-for="(option, index) in mode_options"
                  :key="option.code"
                  ref="modeButtons"
                  type="button"
                  role="radio"
                  class="b-include-editor__mode"
                  :class="{
                    'b-include-editor__mode--active': mode === option.value,
                  }"
                  :aria-checked="mode === option.value ? 'true' : 'false'"
                  :tabindex="mode === option.value ? 0 : -1"
                  :disabled="busy"
                  @click="mode = option.value"
                  @keydown="onModeKey($event, index)"
                >
                  <v-icon size="18" aria-hidden="true">{{
                    option.icon
                  }}</v-icon>
                  <span class="b-include-editor__mode-text">
                    <span>{{ t(`modes.${option.code}.title`) }}</span>
                    <small>{{ t(`modes.${option.code}.caption`) }}</small>
                  </span>
                </button>
              </div>

              <div v-if="mode === 'external'" class="b-include-editor__panel">
                <v-locale-provider :rtl="false">
                  <v-text-field
                    v-model="url"
                    class="sd-modern-underlined-field"
                    :label="t('url_label')"
                    :hint="t('url_hint')"
                    :disabled="busy"
                    placeholder="https://"
                    counter="256"
                    maxlength="256"
                    type="url"
                    persistent-hint
                    persistent-placeholder
                    variant="underlined"
                  ></v-text-field>
                </v-locale-provider>
              </div>

              <div
                v-else-if="mode === 'internal'"
                class="b-include-editor__panel"
              >
                <v-locale-provider :rtl="false">
                  <v-text-field
                    v-model="path"
                    class="sd-modern-underlined-field b-include-editor__address"
                    :label="t('address_label')"
                    :prefix="address_prefix"
                    :suffix="`-${include?.id || 'ID'}`"
                    :hint="t(is_edit ? 'address_hint' : 'address_hint_new')"
                    :disabled="busy"
                    counter="64"
                    maxlength="64"
                    persistent-hint
                    variant="underlined"
                    @update:model-value="path_touched = true"
                  >
                    <template v-if="store_page_url" #append-inner>
                      <v-btn
                        class="sd-modern-icon-button sd-modern-input-action"
                        :href="store_page_url"
                        :aria-label="t('open_page')"
                        icon
                        rel="noopener noreferrer"
                        target="_blank"
                        variant="text"
                      >
                        <v-icon size="16">north_east</v-icon>
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :open-on-focus="true"
                          content-class="sd-modern-tooltip text-start"
                          >{{ t("open_page") }}</v-tooltip
                        >
                      </v-btn>
                    </template>
                  </v-text-field>
                </v-locale-provider>

                <!-- The page itself is chosen and filled in Page content. -->
                <div class="b-include-editor__its-page">
                  <span class="b-include-editor__eyebrow">{{
                    t("its_page")
                  }}</span>
                  <div
                    class="b-include-editor__page-row"
                    :class="{ 'b-include-editor__page-row--empty': !page }"
                  >
                    <span class="b-include-editor__opens-image">
                      <img
                        v-if="page?.image"
                        :src="getShopImagePath(page.image)"
                        alt=""
                      />
                      <v-icon v-else size="20" aria-hidden="true">web</v-icon>
                    </span>
                    <span class="b-include-editor__opens-text">
                      <span dir="auto">{{
                        page?.title || t("preview_no_page")
                      }}</span>
                      <small>{{
                        page ? values_summary : t("its_page_hint")
                      }}</small>
                    </span>
                    <v-btn
                      class="sd-modern-button sd-modern-button--inline"
                      color="primary"
                      variant="text"
                      @click="section = 'page'"
                    >
                      {{ t("nav.page") }}
                      <v-icon class="b-include-editor__forward" end size="18"
                        >chevron_right</v-icon
                      >
                    </v-btn>
                  </div>
                </div>
              </div>

              <p v-else class="b-include-editor__none">{{ t("none_note") }}</p>
            </section>
          </div>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Page content ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <div v-show="section === 'page'" class="b-include-editor__panes">
            <template v-if="mode === 'internal'">
              <section
                class="sd-modern-widget b-include-editor__card"
                :aria-labelledby="`${uid}-page`"
              >
                <h4 :id="`${uid}-page`" class="b-include-editor__card-title">
                  {{ t("page_label") }}
                </h4>
                <p class="b-include-editor__card-subtitle">
                  {{ t("page_subtitle") }}
                </p>
                <b-page-input
                  v-model="page"
                  :shop="shop"
                  :label="t('page_label')"
                  :message="t('page_hint')"
                  :disabled="busy"
                  modern
                ></b-page-input>
              </section>

              <section
                v-if="page"
                class="sd-modern-widget b-include-editor__card"
              >
                <l-augment-form
                  ref="augmentForm"
                  v-model="augment"
                  :messages="augment_messages"
                  :loading="busy_load"
                  :disabled="busy"
                  modern
                  @upload-busy="augment_uploading = $event"
                ></l-augment-form>
              </section>
            </template>

            <section
              v-else
              class="sd-modern-widget b-include-editor__card b-include-editor__no-page"
              :aria-labelledby="`${uid}-no-page`"
            >
              <v-icon size="26" aria-hidden="true">web</v-icon>
              <h4 :id="`${uid}-no-page`" class="b-include-editor__card-title">
                {{ t("no_page.title") }}
              </h4>
              <p>{{ t(`no_page.${mode_code}`) }}</p>
              <v-btn
                class="sd-modern-button"
                variant="outlined"
                prepend-icon="web"
                :disabled="busy"
                @click="mode = 'internal'"
              >
                {{ t("no_page.action") }}
              </v-btn>
            </section>
          </div>

          <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Preview ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
          <div v-show="section === 'preview'" class="b-include-editor__panes">
            <section
              class="sd-modern-widget b-include-editor__card"
              :aria-labelledby="`${uid}-on-product`"
            >
              <h4
                :id="`${uid}-on-product`"
                class="b-include-editor__card-title"
              >
                {{ t("preview_product") }}
              </h4>
              <div class="b-include-editor__product">
                <span class="b-include-editor__product-label">{{
                  t("preview_included")
                }}</span>
                <div class="b-include-editor__chip">
                  <span class="b-include-editor__chip-image">
                    <img v-if="preview_image" :src="preview_image" alt="" />
                    <v-icon v-else size="20" aria-hidden="true">image</v-icon>
                  </span>
                  <span
                    class="b-include-editor__chip-title"
                    :class="{ 'b-include-editor__muted': !include_title }"
                    dir="auto"
                    >{{ include_title || t("preview_title_placeholder") }}</span
                  >
                </div>
              </div>
            </section>

            <section
              class="sd-modern-widget b-include-editor__card"
              :aria-labelledby="`${uid}-opens`"
            >
              <h4 :id="`${uid}-opens`" class="b-include-editor__card-title">
                {{ t("preview_opens") }}
              </h4>
              <template v-if="mode === 'internal'">
                <div class="b-include-editor__opens">
                  <span class="b-include-editor__opens-image">
                    <img
                      v-if="page?.image"
                      :src="getShopImagePath(page.image)"
                      alt=""
                    />
                    <v-icon v-else size="20" aria-hidden="true">web</v-icon>
                  </span>
                  <span class="b-include-editor__opens-text">
                    <span dir="auto">{{
                      page?.title || t("preview_no_page")
                    }}</span>
                    <small dir="ltr"
                      >/in/{{ path || "…" }}-{{ include?.id || "ID" }}</small
                    >
                  </span>
                </div>
                <a
                  v-if="store_page_url"
                  class="b-include-editor__link"
                  :href="store_page_url"
                  rel="noopener noreferrer"
                  target="_blank"
                  ><span
                    >{{ t("view_on_store")
                    }}<v-icon size="14" aria-hidden="true"
                      >north_east</v-icon
                    ></span
                  ></a
                >
              </template>
              <p
                v-else-if="mode === 'external'"
                class="b-include-editor__opens-url"
                :class="{ 'b-include-editor__muted': !url }"
                :dir="url ? 'ltr' : undefined"
              >
                {{ url || t("preview_web_empty") }}
              </p>
              <p
                v-else
                class="b-include-editor__opens-url b-include-editor__muted"
              >
                {{ t("preview_nothing") }}
              </p>
            </section>
          </div>
        </div>
      </div>
    </v-card-text>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Footer ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <footer class="b-include-editor__footer">
      <p class="b-include-editor__status" role="status" aria-live="polite">
        <span
          v-if="dirty"
          class="b-include-editor__dot"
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
        @click="is_edit ? editInclude() : addInclude()"
      >
        <v-icon start>{{ is_edit ? "save" : "add" }}</v-icon>
        {{ is_edit ? $t("global.actions.save") : t("create") }}
      </v-btn>
    </footer>
  </v-card>
</template>

<script lang="ts">
import SImageUploader from "../../../ui/uploader/SImageUploader.vue";
import BPageInput from "../../page/input/BPageInput.vue";
import LAugmentForm from "@selldone/page-builder/components/augment/form/LAugmentForm.vue";
import BTranslationButtonInclude from "../../translation/button/include/BTranslationButtonInclude.vue";
import { ShopURLs } from "@selldone/core-js/helper";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

// Left-to-right mark: keeps the address prefix's last slash in place inside the right-to-left ellipsis.
const LRM = "\u200e";

// null = no link, external = a web address, internal = a store page at /in/{path}-{id}.
const MODES = [
  { value: null, code: "none", icon: "link_off" },
  { value: "external", code: "external", icon: "language" },
  { value: "internal", code: "internal", icon: "web" },
];

export default {
  name: "BIncludeItemAdd",
  mixins: [DateMixin],
  emits: ["add", "edit", "close"],
  components: {
    SImageUploader,
    BTranslationButtonInclude,
    LAugmentForm,
    BPageInput,
  },
  props: {
    // Accepted for existing callers; the editor has one design.
    modern: Boolean,
    dialogMode: Boolean,
    shop: {
      required: true,
      type: Object,
    },
    vendor: {
      /*🟢 Vendor Panel 🟢*/ required: false,
    },

    include: {
      // Edit mode
    },
  },

  data: function () {
    return {
      mode_options: MODES,

      include_title: null,
      include_code: null,
      include_image: null, // File picked in the uploader, sent as `photo`.
      image_preview: null, // Object URL of that file for the preview.
      include_description: null,

      url: null,
      path: null,
      page: null,
      augment: [], // [{key,value}]
      mode: null,

      section: "item", // item | link | page | preview

      code_touched: false,
      path_touched: false,
      uploader_key: 0,
      snapshot: null,

      busy_add: false,
      busy_edit: false,
      busy_load: false,
      augment_uploading: false,
    };
  },
  computed: {
    uid() {
      return `b-include-editor-${this.$.uid}`;
    },
    section_select_id() {
      return `${this.uid}-section-select`;
    },
    is_edit() {
      return !!this.include?.id;
    },
    // Rail items. A badge says what each section holds or still needs; the amber dot marks unsaved edits.
    mode_code() {
      return MODES.find((option) => option.value === this.mode)?.code ?? "none";
    },
    sections() {
      const { filled, total } = this.values_count;
      let page_badge = null;
      if (this.mode !== "internal")
        page_badge = { text: this.t("nav.off"), tone: "muted" };
      else if (!this.page)
        page_badge = { text: this.t("nav.choose"), tone: "warning" };
      else if (total)
        page_badge = {
          text: this.t("nav.values_count", {
            filled: this.$n(filled),
            total: this.$n(total),
          }),
          tone: "neutral",
        };
      return [
        {
          code: "item",
          icon: "image",
          title: this.t("nav.item"),
          subtitle: this.t("heads.item"),
          badge:
            !this.include_title?.trim() ||
            (!this.is_edit && !this.include_image)
              ? { text: this.t("nav.required"), tone: "warning" }
              : null,
          dirty:
            (this.is_edit && !!this.include_image) || this.changed([0, 1, 2]),
        },
        {
          code: "link",
          icon: "link",
          group: this.t("nav.when_clicked"),
          title: this.t("nav.link"),
          subtitle: this.t("heads.link"),
          badge: {
            text: this.t(`modes.${this.mode_code}.title`),
            tone: this.mode === "internal" ? "accent" : "neutral",
          },
          dirty: this.changed([3, 4, 5]),
        },
        {
          code: "page",
          icon: "web",
          title: this.t("nav.page"),
          subtitle: this.t("heads.page"),
          badge: page_badge,
          dirty: this.changed([6, 7]),
        },
        {
          code: "preview",
          icon: "visibility",
          rule: true,
          title: this.t("nav.preview"),
          subtitle: this.t("heads.preview"),
          badge: null,
          dirty: false,
        },
      ];
    },
    current() {
      return (
        this.sections.find((item) => item.code === this.section) ||
        this.sections[0]
      );
    },
    values_count() {
      const list = Array.isArray(this.augment) ? this.augment : [];
      return {
        filled: list.filter(
          (item) =>
            item.value !== null &&
            item.value !== undefined &&
            item.value !== "",
        ).length,
        total: list.length,
      };
    },
    values_summary() {
      const { filled, total } = this.values_count;
      return total
        ? this.t(
            "values_summary",
            { filled: this.$n(filled), total: this.$n(total) },
            total,
          )
        : this.t("values_none");
    },
    // At a glance: what clicking the item opens, in one line.
    opens_summary() {
      if (this.mode === "internal")
        return this.page?.title
          ? this.t("opens_page", { page: this.page.title })
          : this.t("preview_no_page");
      if (this.mode === "external") {
        if (!this.url) return this.t("modes.external.title");
        let address = this.url;
        try {
          address = new URL(this.url).host || this.url;
        } catch (e) {
          // Not a full URL yet: show it as typed.
        }
        return this.t("opens_web", { address });
      }
      return this.t("modes.none.title");
    },
    busy() {
      return this.busy_add || this.busy_edit;
    },
    store_prefix() {
      return ShopURLs.MainShopUrl(this.shop) + "/in/";
    },
    address_prefix() {
      return this.store_prefix + LRM;
    },
    // The saved page only: an unsaved address does not exist on the store yet.
    store_page_url() {
      if (!this.is_edit || !this.include.path) return null;
      return `${this.store_prefix}${this.include.path}-${this.include.id}`;
    },
    preview_image() {
      if (this.image_preview) return this.image_preview;
      return this.include?.image
        ? this.getShopImagePath(this.include.image)
        : null;
    },
    header_subtitle() {
      if (!this.is_edit) return this.t("subtitle_add");
      const count = this.include.products_count;
      return typeof count === "number"
        ? `${this.include.title} · ${this.t("used_in_value", { count: this.$n(count) }, count)}`
        : this.include.title;
    },
    translations_count() {
      const translations = this.include?.translations;
      return translations &&
        typeof translations === "object" &&
        !Array.isArray(translations)
        ? Object.keys(translations).length
        : 0;
    },
    augment_messages() {
      return {
        title: this.t("values.title"),
        subtitle: this.t("values.subtitle"),
        empty_title: this.t("values.empty_title"),
        empty_body: this.t("values.empty_body"),
        text_placeholder: this.t("values.text_placeholder"),
      };
    },
    // Comparable form state; empty page values are left out because loading a page adds its keys empty.
    state() {
      return JSON.stringify([
        this.include_title ?? "",
        this.include_code ?? "",
        this.include_description ?? "",
        this.mode,
        this.mode === "external" ? (this.url ?? "") : "",
        this.mode === "internal" ? (this.path ?? "") : "",
        this.mode === "internal" ? (this.page?.id ?? null) : null,
        this.mode === "internal" && Array.isArray(this.augment)
          ? this.augment
              .filter(
                (item) =>
                  item.value !== null &&
                  item.value !== undefined &&
                  item.value !== "",
              )
              .map((item) => [item.key, item.value])
              .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
          : [],
      ]);
    },
    dirty() {
      return (
        this.is_edit && (!!this.include_image || this.state !== this.snapshot)
      );
    },
    missing() {
      if (!this.include_title?.trim()) return "title";
      if (!this.is_edit && !this.include_image) return "image";
      if (this.mode === "internal" && !this.page) return "page";
      return null;
    },
    can_submit() {
      return (
        !this.busy &&
        !this.busy_load &&
        !this.augment_uploading &&
        !this.missing
      );
    },
    footer_note() {
      if (this.missing === "page") return this.t("requires_page");
      if (this.missing)
        return this.t(this.is_edit ? "requires_title" : "requires_image_title");
      if (!this.is_edit) return "";
      if (this.dirty) return this.t("unsaved");
      const count = this.include.products_count;
      return count > 0
        ? this.t("save_scope", { count: this.$n(count) }, count)
        : "";
    },
  },

  watch: {
    include() {
      this.init();
    },
    include_title(title) {
      if (this.is_edit) return;
      // A new item's code and address follow its title until the merchant edits them.
      if (!this.code_touched)
        this.include_code = this.slug(title, "_", 32) || null;
      if (this.mode === "internal" && !this.path_touched)
        this.path = this.slug(title, "-", 64);
    },
    mode(mode) {
      if (mode === "internal") {
        if (!this.path) this.path = this.slug(this.include_title, "-", 64);
        if (!Array.isArray(this.augment)) this.augment = [];
      }
    },
    page(page, old) {
      if (page?.id !== old?.id) this.loadArgumentStructure(page);
    },
    // A new section starts at its top, as in the product editor.
    section() {
      this.$refs.canvas?.$el?.scrollTo?.({ top: 0 });
    },
  },

  created() {
    this.init();
  },

  beforeUnmount() {
    this.setImage(null);
  },

  methods: {
    t(key, ...args) {
      return this.$t(`include_item_add.editor.${key}`, ...args);
    },
    slug(text, separator, max) {
      return Slugify.apply(text ?? "", { replacement: separator, strict: true })
        .toLowerCase()
        .slice(0, max);
    },

    init() {
      const include = this.include;
      this.include_title = include?.title ?? null;
      this.include_description = include?.description ?? null;
      this.include_code = include?.code ?? null;
      this.url = include?.url ?? null;
      this.path = include?.path ?? null;
      this.page = include?.page ?? null;
      this.augment = Array.isArray(include?.augment) ? include.augment : [];
      this.mode = this.url ? "external" : this.path ? "internal" : null;

      this.code_touched = this.path_touched = false;
      this.augment_uploading = false;
      this.section = "item";
      this.setImage(null);
      this.uploader_key++; // Drop a file still held by the previous item's uploader.
      this.snapshot = this.state;
    },

    onImageAdded({ error, file }) {
      this.setImage(!error && file?.file instanceof Blob ? file.file : null);
    },
    setImage(file) {
      if (this.image_preview) URL.revokeObjectURL(this.image_preview);
      this.include_image = file;
      this.image_preview = file ? URL.createObjectURL(file) : null;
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
      this.mode = MODES[next].value;
      this.$nextTick(() => this.$refs.modeButtons?.[next]?.focus());
    },

    // Section `indexes` of `state` that differ from the last saved copy (edit only).
    changed(indexes) {
      if (!this.is_edit || !this.snapshot) return false;
      const now = JSON.parse(this.state);
      const was = JSON.parse(this.snapshot);
      return indexes.some(
        (index) => JSON.stringify(now[index]) !== JSON.stringify(was[index]),
      );
    },

    // Page values are checked by the form itself (keys, unfinished uploads); a problem opens Page content.
    async valuesReady() {
      if (this.mode !== "internal" || !this.$refs.augmentForm) return true;
      const ready = await this.$refs.augmentForm.prepareSave();
      if (!ready) this.section = "page";
      return ready;
    },

    async addInclude() {
      if (!this.can_submit || !(await this.valuesReady())) return;
      this.busy_add = true;

      let formData = new FormData();
      if (this.include_image) formData.append("photo", this.include_image);
      if (this.include_title) formData.append("title", this.include_title);
      if (this.include_description)
        formData.append("description", this.include_description);
      if (this.include_code) formData.append("code", this.include_code);

      if (this.mode === "external") {
        if (this.url) formData.append("url", this.url);
      }

      if (this.mode === "internal") {
        if (this.path) formData.append("path", this.path);
        if (this.page) formData.append("page_id", this.page.id);
        if (this.augment)
          formData.append("augment", JSON.stringify(this.augment));
      }

      axios
        .post(window.API.POST_SHOP_INCLUDE_ADD(this.shop.id), formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        })
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }

          NotificationService.showSuccessAlert(
            null,
            this.$t("include_item_add.notifications.add.message"),
          );
          this.$emit("add", data.include);
          this.init();
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_add = false;
        });
    },

    async editInclude() {
      if (!this.can_submit || !(await this.valuesReady())) return;
      if (!this.include_code)
        this.include_code = this.slug(this.include_title, "_", 32);

      this.busy_edit = true;
      let formData = new FormData();
      if (this.include_image) formData.append("photo", this.include_image);
      if (this.include_title) formData.append("title", this.include_title);
      if (this.include_code) formData.append("code", this.include_code);

      // 🧩 Sparse edits preserve omitted fields. Send the current dialog state
      // explicitly where this form intentionally clears nullable values.
      formData.append("description", this.include_description ?? "");

      if (this.mode === "external") {
        // 🔗 External mode clears stale internal page bindings and augment data.
        formData.append("url", this.url ?? "");
        formData.append("path", "");
        formData.append("page_id", "");
        formData.append("augment", "");
      } else if (this.mode === "internal") {
        // 🔗 Internal mode clears a stale external link and replaces its own augment.
        formData.append("url", "");
        formData.append("path", this.path ?? "");
        formData.append("page_id", this.page?.id ?? "");
        formData.append("augment", JSON.stringify(this.augment ?? []));
      } else {
        // 🔗 No-link mode intentionally clears both external and internal targets.
        formData.append("url", "");
        formData.append("path", "");
        formData.append("page_id", "");
        formData.append("augment", "");
      }

      axios
        .post(
          window.API.POST_SHOP_INCLUDE_EDIT(this.shop.id, this.include.id),
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          NotificationService.showSuccessAlert(
            null,
            this.$t("include_item_add.notifications.edit.message"),
          );

          this.$emit("edit", data.include);
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_edit = false;
        });
    },

    loadArgumentStructure(page) {
      if (!page?.id) return;

      this.busy_load = true;

      window.$backoffice.page
        .getPageAugment(this.shop.id, page.id, this.augment)
        .then(({ augment }) => {
          // A slower answer for a page that is no longer selected must not replace its values.
          if (this.page?.id === page.id) this.augment = augment;
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (this.page?.id === page.id) this.busy_load = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-include-editor {
  --b-include-editor-bound: 1120px;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));

  &__bound {
    box-sizing: border-box;
    inline-size: min(var(--b-include-editor-bound), 100%);
    margin-inline: auto;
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

  &__rule {
    margin: 9px 10px;
    border: 0;
    border-block-start: 1px solid var(--sd-modern-border);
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
    white-space: nowrap;

    &--accent {
      background: rgba(var(--v-theme-primary), 0.1);
      color: rgb(var(--v-theme-primary));
    }

    &--warning {
      background: rgba(var(--v-theme-warning), 0.14);
      color: rgb(var(--v-theme-on-surface));
    }

    &--muted {
      color: var(--sd-modern-muted);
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
    gap: 8px;
    font-weight: 500;

    .v-icon {
      color: var(--sd-modern-muted);
    }
  }

  &__main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    min-width: 0;
  }

  &__panes {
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

  &__card.sd-modern-widget {
    padding: 24px;
    border-radius: 18px;
  }

  &__card-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  &__card-subtitle {
    margin: 2px 0 18px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  &__muted {
    color: var(--sd-modern-muted);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Item ━━━━━━━━━━━━━━━━━━━━━━
  &__item {
    display: grid;
    grid-template-columns: 168px minmax(0, 1fr);
    align-items: start;
    gap: 24px;
  }

  &__fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    min-width: 0;
  }

  &__code :deep(input) {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }

  &__note,
  &__tip {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;

    .v-icon {
      flex: 0 0 auto;
      margin-block-start: 2px;
    }
  }

  &__tip {
    margin-block-start: 18px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Link choice ━━━━━━━━━━━━━━━━━━━━━━
  &__modes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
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

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 1px;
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

  &__panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    margin-block-start: 18px;
    min-width: 0;
  }

  // Prefix and suffix share the input's baseline; a long store address keeps its
  // ending ("…/in/") next to the editable part. The prefix ends with an LRM so the
  // right-to-left trick keeps its last slash in place.
  &__address :deep(.v-text-field__prefix),
  &__address :deep(.v-text-field__suffix) {
    display: flex;
    align-items: center;
    align-self: stretch;
    min-height: 0;
    padding-block: 28px 8px;
    color: var(--sd-modern-muted);
    font-size: 14px;
    line-height: 24px;
  }

  &__address :deep(.v-text-field__prefix) {
    min-width: 0;
    max-inline-size: 48%;
  }

  &__address :deep(.v-text-field__prefix__text) {
    overflow: hidden;
    direction: rtl;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  // Link › Its page: a summary row that leads to Page content.
  &__its-page {
    min-width: 0;
  }

  &__page-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 12px;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;

    > .b-include-editor__opens-text {
      flex: 1 1 160px;
    }

    > .v-btn {
      margin-inline-start: auto;
    }

    &--empty {
      border-style: dashed;
    }
  }

  &__forward {
    .v-locale--is-rtl & {
      transform: scaleX(-1);
    }
  }

  // Page content without a store page link.
  &__no-page {
    display: grid;
    justify-items: start;
    gap: 6px;

    > .v-icon {
      color: var(--sd-modern-muted);
    }

    > p {
      max-width: 520px;
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }

    > .v-btn {
      margin-block-start: 8px;
    }
  }

  &__none {
    margin: 18px 0 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ Preview ━━━━━━━━━━━━━━━━━━━━━━
  &__eyebrow {
    display: block;
    margin-block: 4px 8px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }

  &__product {
    display: grid;
    justify-items: center;
    gap: 10px;
    margin-block-start: 14px;
    padding: 14px 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
  }

  &__product-label {
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  &__chip {
    display: grid;
    justify-items: center;
    gap: 6px;
    max-inline-size: 132px;
    text-align: center;
  }

  &__chip-image,
  &__opens-image {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    color: var(--sd-modern-muted);
    background: var(--sd-modern-inset);

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  &__chip-image {
    width: 64px;
    height: 64px;
    border-radius: 14px;
  }

  &__chip-title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 12px;
    line-height: 16px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__opens {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    margin-block-start: 14px;
  }

  &__opens-image {
    width: 56px;
    height: 42px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 8px;

    img {
      object-fit: cover;
    }
  }

  &__opens-text {
    display: grid;
    min-width: 0;

    span,
    small {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    span {
      font-size: 13px;
      font-weight: 500;
      line-height: 20px;
    }

    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 16px;
    }
  }

  &__opens-url {
    margin: 14px 0 0;
    overflow-wrap: anywhere;
    font-size: 13px;
    line-height: 20px;
  }

  &__link {
    display: inline-flex;
    margin-block-start: 12px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;

    > span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border-block-end: 1px solid currentColor;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━ At a glance / next steps ━━━━━━━━━━━━━━━━━━━━━━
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
      min-width: 0;
      margin: 0;
      overflow-wrap: anywhere;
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
      max(min(80px, 25vw), calc((100% - var(--b-include-editor-bound)) / 2));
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
}

// Narrow screens: a Section select replaces the rail, as in the product editor.
@media (max-width: 759px) {
  .b-include-editor {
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

      select:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: 3px;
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
  .b-include-editor {
    &__header {
      padding: 14px 16px;
    }

    &__canvas.v-card-text {
      padding: 16px 12px 22px;
    }

    &__main,
    &__panes {
      gap: 12px;
    }

    &__card.sd-modern-widget {
      padding: 18px 16px;
    }

    &__item,
    &__modes {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
