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
  <div class="s-article-editor" :class="{ 's-article-editor--workspace': workspace, 's-article-editor--product-workspace text-start': productWorkspace, 's-article-editor--help text-start': helpEditor }">
    <!-- ――――――――――――――――――――――― Article ――――――――――――――――――――――― -->
    <div
      :id="MASTER_ID"
      :class="{ 'for-rtl': isRTL }"
      class="s--article-editor-container"
    >
      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ ✎ Edit mode ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

      <div
        v-if="!onlyView"
        v-show="edit"
        :class="{ 'position-relative': show_drop, 'px-2': !workspace }"
        class="s-article-editor__edit"
        @dragover="dragover"
      >
        <slot name="edit-before-title"></slot>
        <div class="s-article-editor__edit-title">
          <p v-if="productWorkspace && enableTitle" :id="`${EDITABLE_TITLE_ID}-label`" class="s-article-editor__title-label">
            {{ $t('add_product.description_modern.title_label') }}
          </p>
          <div
            v-if="enableTitle"
            :id="EDITABLE_TITLE_ID"
            ref="editable_title"
            :aria-labelledby="productWorkspace ? `${EDITABLE_TITLE_ID}-label` : undefined"
            :data-placeholder="$t('global.article.editor.title_placeholder')"
            class="h1 fw-semi-bold s-article-editor__title"
            style="user-select: text; min-height: 84px"
            @edit="processEditOperationTitle"
            @keydown.capture="guardMediumEditorKeydown"
            v-text="title"
          />
        </div>

        <slot name="edit-after-title"></slot>

        <div class="s-article-editor__edit-body">
          <div
            v-if="enableBody"
            :id="EDITABLE_BODY_ID"
            ref="editable_body"
            :aria-label="productWorkspace ? $t('add_product.description_modern.body_label') : undefined"
            :data-placeholder="$t('global.article.editor.body_placeholder')"
            class="can-edit-medium-insert u-article-body-edit s-article-editor__body"
            style="user-select: text; min-height: 284px"
            @edit="processEditOperationBody"
            @keydown.capture="guardMediumEditorKeydown"
            v-html="rendered_body"
          />
        </div>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬ Drop Zone ⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

        <div
          v-if="show_drop"
          class="drop-container"
          @dragleave="dragleave"
          @drop="drop"
        >
          <div class="center-absolute p-3">
            <template v-if="stagedWordImport">
              <v-icon icon="upload_file" size="32" aria-hidden="true" />
              <p>{{ $t('global.article.workspace_word.drop_hint') }}</p>
              <p>{{ $t('global.article.workspace_word.formats_hint') }}</p>
            </template>
            <template v-else>
            <div>
              <v-icon class="m-2" color="#fff" size="64"
                >fa:fas fa-file-word
              </v-icon>
            </div>
            <b>Drop Word file here!</b>
            <div>
              Supported formats:
              <v-chip class="m-1" color="amber" size="small">.docx</v-chip>
              ,
              <v-chip class="m-1" color="amber" size="small">.odt</v-chip>
            </div>
            </template>
          </div>
        </div>
      </div>

      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ 💡 Normal show ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

      <div v-show="!edit" class="review-style px-2">
        <slot name="before-title"></slot>
        <div
          v-if="enableTitle"
          :id="REVIEW_TITLE_ID"
          ref="review_title"
          :class="{ 'd-none': hideTitle }"
          class="h1 fw-semi-bold s-article-editor__title"
          style="user-select: text"
          v-html="title"
        />

        <slot name="after-title"></slot>

        <!----------------------- Help Headlines ------------------------>
        <div v-if="$slots['reader-rail-after']" class="s-article-editor__rail">
          <s-article-table-of-contents
            v-if="hasTableOfContent && show_table_of_content && $refs.review_body"
            :html="rendered_body_view"
            :target="$refs.review_body"
            :min-headings="1"
            collapsible
          ></s-article-table-of-contents>
          <slot name="reader-rail-after"></slot>
        </div>
        <s-article-table-of-contents
          v-else-if="hasTableOfContent && show_table_of_content && $refs.review_body"
          :html="rendered_body_view"
          :target="$refs.review_body"
        ></s-article-table-of-contents>

        <div
          v-if="enableBody"
          :id="REVIEW_BODY_ID"
          ref="review_body"
          class="pt-3 corrected u-article-body-view s-article-editor__body"
          style="user-select: text"
          v-html="rendered_body_view /*Scripts not loaded by vue!*/"
        />
      </div>
    </div>

    <div v-if="productWorkspace" class="s-article-editor__product-meta">
      <span>{{ $t('add_product.description_modern.words', { count: numeralFormat(productWordCount, '0,0') }) }}</span>
      <span v-if="language">{{ $t('add_product.description_modern.language_description', { language: productLanguageName }) }}</span>
    </div>

    <slot name="end" v-bind:edit="edit"></slot>

    <!-- ――――――――――――――――――――――― 💡 Mega Replacer ――――――――――――――――――――――― -->
    <a-addon-code-editor-dialog
      :master-id="MASTER_ID"
    ></a-addon-code-editor-dialog>
    <a-addon-catalog-dialog
      :master-id="MASTER_ID"
      :upload-url="uploadUrl"
    ></a-addon-catalog-dialog>
    <a-addon-comparison-dialog
      :master-id="MASTER_ID"
      :upload-url="uploadUrl"
    ></a-addon-comparison-dialog>
    <a-addon-flowchart-dialog
      v-if="flowchartAllowed"
      :model-value="flowchart_dialog"
      :definition="flowchart_definition"
      :article-type="articleType"
      :active="flowchartCanWrite && flowchartContextCurrent()"
      @update:model-value="!$event && closeFlowchart()"
      @apply="applyFlowchart"
    />
    <!-- <calculator-global-dialog></calculator-global-dialog>-->

    <!-- ――――――――――――――――――――――― 💡 Select word file (docx) ――――――――――――――――――――――― -->
    <input
      ref="file_input"
      :accept="stagedWordImport ? '.docx,.odt' : '.docx'"
      hidden="hidden"
      type="file"
      @change="onSelectWordFile"
    />
    <v-dialog
      v-if="stagedWordImport && active"
      v-model="word_import_dialog"
      :persistent="word_import_busy"
      max-width="520"
      @update:model-value="!$event && closeWordImport()"
    >
      <v-card class="s-article-word-import text-start sd-modern-widget" :aria-labelledby="`word-import-title-${suffixId}`">
        <header class="s-article-word-import__header">
          <v-icon icon="description" size="21" aria-hidden="true" />
          <div>
            <h2 :id="`word-import-title-${suffixId}`">{{ $t('global.article.workspace_word.title') }}</h2>
            <p>{{ $t('global.article.workspace_word.subtitle') }}</p>
          </div>
          <v-tooltip :text="$t('global.actions.close')" location="top" :open-on-focus="true" content-class="sd-modern-tooltip text-start">
            <template #activator="{ props }"><v-btn v-bind="props" class="sd-modern-icon-button" icon variant="text" :disabled="word_import_busy" :aria-label="$t('global.actions.close')" @click="closeWordImport"><v-icon icon="close" size="16" aria-hidden="true" /></v-btn></template>
          </v-tooltip>
        </header>
        <v-card-text class="s-article-word-import__body">
          <div class="s-article-word-import__drop" :aria-busy="word_import_busy" @dragover.prevent @drop.prevent.stop="stageWordFile($event.dataTransfer.files)">
            <v-icon icon="upload_file" size="28" aria-hidden="true" />
            <p>{{ $t('global.article.workspace_word.drop_hint') }}</p>
            <v-btn class="sd-modern-button" variant="outlined" :disabled="!canImportWord || word_import_busy" @click="chooseWordFile"><v-icon start icon="folder_open" size="16" aria-hidden="true" />{{ $t('global.article.workspace_word.select_document') }}</v-btn>
            <small>{{ $t('global.article.workspace_word.formats_hint') }}</small>
          </div>
          <p v-if="word_import_file" class="s-article-word-import__filename">{{ word_import_file.name }} <span class="text-medium-emphasis">· {{ numeralFormat(word_import_file.size, '0.[0] b') }}</span></p>
          <div class="sd-modern-notice s-article-word-import__notice">
            <v-icon icon="info_outline" size="17" aria-hidden="true" />
            <div><strong>{{ $t('global.article.workspace_word.replacement_title') }}</strong><p>{{ $t('global.article.workspace_word.replacement_hint') }}</p><p>{{ $t('global.article.workspace_word.media_hint') }}</p></div>
          </div>
          <p v-if="word_import_error" class="s-article-word-import__status" role="alert">{{ word_import_error }}</p>
          <p v-else-if="word_import_busy" class="s-article-word-import__status" role="status">{{ $t('global.article.workspace_word.converting') }}</p>
        </v-card-text>
        <v-card-actions class="s-article-word-import__actions">
          <v-btn class="sd-modern-button" variant="text" :disabled="word_import_busy" @click="closeWordImport">{{ $t('global.actions.cancel') }}</v-btn>
          <v-btn class="sd-modern-button" color="primary" variant="flat" :disabled="!canImportWord || !word_import_file || word_import_busy" :loading="word_import_busy" @click="confirmWordImport"><v-icon start icon="file_download" size="16" aria-hidden="true" />{{ $t('global.article.workspace_word.confirm') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
//---------------- Medium Editor --------------

import "@selldone/components-vue/article/add-on/code-editor/plugin/ArticleAddonCodeEditorPlugin";
import "@selldone/components-vue/article/add-on/comparison/plugin/ArticleAddonComparisonPlugin";
import "@selldone/components-vue/article/add-on/catalog/plugin/ArticleAddonCatalogPlugin";
import "@selldone/components-vue/article/add-on/canvas/plugin/ArticleAddonCanvasPlugin";

// @ts-ignore
import AAddonCodeEditor from "./add-on/code-editor/AAddonCodeEditor.vue";

import { createApp, defineComponent, h } from "vue";
import AAddonComparison from "./add-on/comparison/AAddonComparison.vue";
import AAddonCatalog from "../article/add-on/catalog/AAddonCatalog.vue";
import AAddonCanvas from "./add-on/canvas/AAddonCanvas.vue";
import AAddonCodeEditorDialog from "./add-on/code-editor/dialog/AAddonCodeEditorDialog.vue";
import AAddonCatalogDialog from "../article/add-on/catalog/dialog/AAddonCatalogDialog.vue";
import AAddonComparisonDialog from "./add-on/comparison/dialog/AAddonComparisonDialog.vue";
import SArticleTableOfContents from "./widgets/SArticleTableOfContents.vue";
import { FileFormatConverterOnline } from "@selldone/components-vue/utils/converters/FileFormatConverterOnline.ts";
import { installGlobalComponents } from "../components-mandetory";
import { debounce } from "lodash-es";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import ImageMixin from "@selldone/components-vue/mixin/image/ImageMixin.ts";
import AAddonFlowchart from "./add-on/flowchart/AAddonFlowchart.vue";
import AAddonFlowchartDialog from "./add-on/flowchart/AAddonFlowchartDialog.vue";
import { canUseArticleFlowchart, parseArticleFlowchart, parseArticleFlowchartElement, serializeArticleFlowchart, MAX_ARTICLE_FLOWCHARTS } from "./add-on/flowchart/article-flowchart";
import { articleAddonContext } from "./add-on/toolbar/article-addon-context";

function parseAddonData(data) {
  try {
    return data ? JSON.parse(decodeURIComponent(data)) ?? {} : {};
  } catch {
    // Legacy placeholders may have been saved before the block was configured.
    return {};
  }
}

const OPTIONS_TITLE = {
  buttonLabels: "fontawesome",
  toolbar: {
    buttons: [],
  },
  placeholder: {
    text: "title",
  },
  disableReturn: true,
  spellcheck: false,
};

const OPTIONS_BODY = {
  imageDragging: false,

  spellcheck: false,
  buttonLabels: "fontawesome",
  delay: 0,
  toolbar: {
    buttons: [
      "bold",
      "italic",
      "underline",
      "strikethrough",

      "anchor",
      //   "h2",
      //    "h3",

      {
        name: "h2",
        action: "append-h2",
        aria: "header 2",
        tagNames: ["h2"],
        contentDefault: "<b>H2</b>",
        classList: [],
        attrs: {},
        contentFA: '<i class="fas fa-heading"></i><sup> 2</sup>',
      },
      {
        name: "h3",
        action: "append-h3",
        aria: "header 3",
        tagNames: ["h3"],
        contentDefault: "<b>H3</b>",
        classList: [],
        attrs: {},
        contentFA: '<i class="fas fa-heading"></i><sup> 3</sup>',
      },

      "quote",
      "orderedlist",
      "unorderedlist",

      "justifyLeft",
      "justifyCenter",
      "justifyRight",
      "justifyFull",

      {
        name: "pre",
        contentDefault: "code snippet", // default text
        contentFA: '<i class="fas fa-code"></i>', // custom icon if you're using font-awesome icons
      },

      //'html',  // (parses selected html and converts into actual html elements)
      {
        name: "html",
        contentFA: '<i class="fas fa-magic"></i>', // custom icon if you're using font-awesome icons
      },

      {
        name: "h6",
        action: "append-h6",
        aria: "note",
        tagNames: ["h6"],
        contentDefault: "<h6>Note...</h6>",
        classList: ["note-list"],
        attrs: {},
        contentFA: '<i class="fas fa-sticky-note"></i>',
      },

      "removeFormat",
      //'highlighter'
      //       'table'
    ],
    diffLeft: 0,
    diffTop: -10,
  },

  paste: {
    /* This example includes the default options for paste,
                     if nothing is passed this is what it used */
    forcePlainText: false,
    cleanPastedHTML: true,

    cleanReplacements: [
      // [new RegExp(/<div>/gi), '<p>'],
      //  [new RegExp(/<\/div>/gi), '</p>'],

      [new RegExp(/<text>/gi), "<p>"],
      [new RegExp(/<\/text>/gi), "</p>"],

      [new RegExp(/<strong>/gi), "<b>"],
      [new RegExp(/<\/strong>/gi), "</b>"],
      [new RegExp(/<font>/gi), ""],
      [new RegExp(/<\/font>/gi), ""],
      [new RegExp(/<code>/gi), "<p>"],
      [new RegExp(/<\/code>/gi), "</p>"],

      [new RegExp(/<\/p>/gi), "<br></p>"], // Align not work if br not exist at the end of <p>
    ],
    cleanAttrs: ["class", "style", "dir", "color", "face", "size", "border"],
    cleanTags: [
      "meta",
      "label",
      "style",
      "script",
      "center",
      "basefont",
      "frame",
      "iframe",
      "frameset",
      "img",
      "span",
    ],
    unwrapTags: ["div", "font", "span", "strong"],
    /* cleanReplacements: [],
                   cleanAttrs: ['class', 'style', 'dir'],
                   cleanTags: ['meta'],
                   unwrapTags: []*/
  },

  extensions: {
    imageDragging: {},

    /*  "customHtml": new CustomHtml({
                                     buttonText: "---",
                                     customClass: '',
                                     htmlToInsert: "<hr>"
                                 }),*/

    // 'highlighter': new HighlighterButton()
  },
};

export default defineComponent({
  name: "SArticleEditor",
  mixins: [ImageMixin],
  emits: ["change", "update:title", "update:body", "update:images", "workspace-busy", "workspace-pending", "pending-change"],

  components: {
    SArticleTableOfContents,
    AAddonComparisonDialog,
    AAddonCatalogDialog,
    AAddonCodeEditorDialog,
    AAddonFlowchartDialog,
  },

  props: {
    workspace: { type: Boolean, default: false },
    immediateChange: { type: Boolean, default: false },
    helpEditor: { type: Boolean, default: false },
    articleType: { type: String, default: "" },
    articleContext: { type: Object, default: null },
    productWorkspace: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    language: { type: String, default: "" },
    onlyView: {
      required: false,
      default: false,
      type: Boolean,
    },

    edit: {
      required: false,
      default: false,
      type: Boolean,
    },
    title: {
      required: false,
      default: "",
      type: String,
    },
    body: {
      required: false,
      default: "",
      type: String,
    },
    enableTitle: {
      // No title mode!
      required: false,
      default: true,
      type: Boolean,
    },
    hideTitle: {
      // Has title but not show! important!
      // type: Boolean,
      default: false,
    },
    enableBody: {
      required: false,
      default: true,
      type: Boolean,
    },

    uploadUrl: {
      required: false,
      default: "",
      type: String,
    },
    wordConverterUrl: {
      required: false,
      type: String,
    },

    noMediumInsert: {
      required: false,
      default: false,
      type: Boolean,
    },

    hasTableOfContent: {
      default: false,
      type: Boolean,
    },

    suffixId: { default: "" },
  },

  data() {
    return {
      isRTL: false,
      //------------
      editable_title: null,
      editor_body: null,

      //------------

      options_title: OPTIONS_TITLE,

      options_body: OPTIONS_BODY,

      state: "no-change", //changed    saving   no-change
      product_body_revision: 0,

      //----------------------------
      show_table_of_content: false,

      //----------------------------
      show_drop: false,
      word_import_dialog: false,
      word_import_file: null,
      word_import_error: "",
      word_import_busy: false,
      word_import_request: 0,
      flowchart_dialog: false,
      flowchart_definition: null,
    };
  },

  watch: {
    onlyView() {
      this.closeFlowchart();
      if (this.stagedWordImport) this.resetWordImport();
      this.$nextTick(() => {
        this.refresh();
      });
    },

    edit() {
      if (!this.edit) this.closeFlowchart();
      if (this.stagedWordImport && !this.edit) this.resetWordImport();
      if (!this.edit) this.hideProductTools();
    },
    active(value) {
      if (!value) this.closeFlowchart();
      if (this.stagedWordImport && !value) this.resetWordImport();
      if (!value) this.hideProductTools();
    },
    workspace(value, previous) {
      if (previous && this.word_import_busy) this.$emit("workspace-busy", false);
      if (previous && this.word_import_dialog) this.$emit("workspace-pending", false);
      this.resetWordImport();
    },
    helpEditor(value, previous) { if (previous) this.resetWordImport(); },
    nativeUserId() { this.closeFlowchart(); if (this.helpEditor) this.resetWordImport(); },
    wordConverterUrl() { if (this.stagedWordImport) this.resetWordImport(); },
    suffixId() { if (this.stagedWordImport) this.resetWordImport(); },
    articleContext() { this.closeFlowchart(); if (this.helpEditor) { this.resetWordImport(); this.state = 'no-change'; } },
    articleType() { this.closeFlowchart(); },
    nativePending(value) { this.$emit('pending-change', value); },
    language() { if (this.productWorkspace || this.helpEditor) this.setDirection(); },
    word_import_busy(value) { if (this.workspace) this.$emit("workspace-busy", value); },
    word_import_dialog(value) { if (this.workspace) this.$emit("workspace-pending", value); },

    rendered_body() {
      this.processAfterChangeBody();
      if (this.productWorkspace) this.$nextTick(() => this.product_body_revision++);
    },
  },

  created() {
    // These independently mounted apps must not enter reactive article state.
    this._addonUnmounted = false;
    this._addonApps = [];
    this._flowchartGeneration = 0;
    this._flowchartContext = null;
  },

  mounted() {
    this.$nextTick(() => {
      this.refresh();
    });
  },

  updated: function () {
    this.$nextTick(function () {
      this.show_table_of_content = true;
    });
  },

  beforeUnmount() {
    this._addonUnmounted = true;
    this.closeFlowchart();
    this._flowchartPaletteBody?.removeEventListener('click', this.prepareFlowchartInsert, true);
    clearTimeout(this._addonRenderTimer);
    this.pruneAddonApps(true);
    if (this.workspace && this.word_import_busy) this.$emit("workspace-busy", false);
    if (this.workspace && this.word_import_dialog) this.$emit("workspace-pending", false);
    this.resetWordImport();
    // Purge all excess elements:

    $(
      `#${this.MASTER_ID} ` + 'select[id^="medium-editor-anchor-preview-"]',
    ).remove();
    $(`#${this.MASTER_ID} ` + 'select[id^="medium-editor-toolbar-"]').remove();
    $(`#${this.MASTER_ID} ` + ".medium-editor-toolbar").remove();
    $(`#${this.MASTER_ID} ` + ".medium-editor-anchor-preview").remove();
  },

  computed: {
    stagedWordImport() { return this.workspace || this.helpEditor; },
    nativeUserId() { return this.flowchartAllowed || this.helpEditor ? this.USER_ID() : null; },
    nativePending() { return this.flowchart_dialog || (this.helpEditor && this.word_import_dialog); },
    flowchartAllowed() { return canUseArticleFlowchart(this.articleType); },
    flowchartCanWrite() { return this.flowchartAllowed && this.active && this.edit && !this.onlyView && !this.noMediumInsert && !this.word_import_busy && !this._addonUnmounted && !!this.USER(); },
    canImportWord() {
      return this.stagedWordImport && this.active && this.edit && !this.onlyView && !!this.wordConverterUrl && !this.flowchart_dialog && (!this.helpEditor || !!this.USER());
    },
    productWordCount() {
      if (!this.productWorkspace) return 0;
      const editedBody = this.product_body_revision && this.edit ? this.$refs.editable_body?.innerHTML : null;
      const body = typeof editedBody === "string" ? editedBody : this.body;
      if (!body) return 0;
      // Inert template contents do not load images or execute article scripts.
      const fragment = document.createElement("template");
      fragment.innerHTML = body.replace(/<\/(?:p|div|li|h[1-6]|blockquote|pre)>|<br\s*\/?\s*>/gi, "$& ");
      fragment.content.querySelectorAll("script,style,.medium-insert-buttons,.medium-editor-toolbar,.medium-insert-images-toolbar,.medium-insert-embeds-toolbar,code-editor,.code-editor,images-compare,.images-compare,flip-book,.flip-book,image-overlay-canvas,.image-overlay-canvas").forEach((element) => element.remove());
      return (fragment.content.textContent || "").trim().split(/\s+/u).filter(Boolean).length;
    },
    productLanguageName() {
      return typeof this.getLanguageName === "function" ? this.getLanguageName(this.language) : this.language;
    },
    //------------------ Multiple Article In One-Page Support (Landing builder) ------------------
    MASTER_ID() {
      return `MASTER-ARTICLE-${this.suffixId}`;
    },

    EDITABLE_TITLE_ID() {
      return "editable_title" + this.suffixId;
    },
    EDITABLE_BODY_ID() {
      return "editable_body" + this.suffixId;
    },

    REVIEW_TITLE_ID() {
      return "review_title" + this.suffixId;
    },
    REVIEW_BODY_ID() {
      return "review_body" + this.suffixId;
    },

    //--------------------------------------------------------------------------------------------

    rendered_body() {
      let div = $("<div>");
      div.html(this.body);

      // Only canonical definitions reach the DOM; mounted SVG/toolbars are never source content.
      div.find('article-flowchart').each((_, element) => {
        const flow = this.flowchartAllowed && parseArticleFlowchartElement(element);
        $(element).replaceWith(flow ? serializeArticleFlowchart(flow) : '');
      });

      this.reRenderAll();

      // Solve problem of bad html format saved in database or injection :
      //――――――――――――――――――――――― Remove all invalid direct child ――――――――――――――――――――――
      div.find("> span").each(function () {
        // Remove all direct span children !
        console.error("Invalid child type! (Removed)", $(this));
        $(this).replaceWith("");
      });

      //――――――――――――――――――――――― Unwrap span (Fix style font-size) ―――――――――――――――――――――
      div.find("p > span , blockquote > span").each(function () {
        // Keep inline formatting while removing the font-size wrapper.
        $(this).replaceWith($(this).contents());
      });
      //――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――

      return div.html();
    },
    rendered_body_view() {
      // Prevent image draggable in view mode!
      let div = $("<div>");
      div.html(this.rendered_body);

      div
        .find(".medium-insert-images")
        .addClass("medium-insert-images-safe")
        .removeClass("medium-insert-images");

      div.find("*").removeAttr("contentEditable");

      return div.html();
    },
  },

  methods: {
    guardMediumEditorKeydown(event: KeyboardEvent) {
      const editsBlock =
        ["Backspace", "Delete", "Enter"].includes(event.key) ||
        (event.ctrlKey && event.key.toLowerCase() === "m");
      if (!editsBlock) return;

      const editable = event.currentTarget as HTMLElement;
      // MediumEditor reads the caret before handling a block deletion or line break.
      if (!editable.ownerDocument.getSelection()?.anchorNode) {
        event.stopImmediatePropagation();
      }
    },
    hideProductTools() {
      const body = this.$refs.editable_body;
      const insert = body ? $(body).data("plugin_mediumInsert") : null;
      insert?.hideButtons();
      insert?.hideAddons();
      for (const editor of [this.editor_body, this.editable_title])
        editor?.getExtensionByName?.("toolbar")?.hideToolbar();
    },
    showProductInsert() {
      if (!this.active || !this.edit || this.onlyView || this.noMediumInsert || this.word_import_busy || this.flowchart_dialog) return;
      const body = this.$refs.editable_body;
      const insert = body ? $(body).data("plugin_mediumInsert") : null;
      if (!insert) return;

      // Open the native palette at a trailing empty line; existing rich blocks stay intact.
      const children = Array.from(body.children).filter((element) => !element.classList.contains("medium-insert-buttons"));
      let paragraph = (this.helpEditor && body.querySelector('p.medium-insert-active')) || children[children.length - 1];
      if (paragraph?.tagName !== "P" || paragraph.textContent.trim() || paragraph.querySelector("img,video,iframe,canvas,code-editor,images-compare,flip-book,image-overlay-canvas,article-flowchart")) {
        paragraph = document.createElement("p");
        paragraph.append(document.createElement("br"));
        body.insertBefore(paragraph, body.querySelector(".medium-insert-buttons"));
      }
      insert.addButtons();
      this.prepareFlowchartInsert();
      $(body).find(".medium-insert-active").removeClass("medium-insert-active");
      $(body).find(".medium-insert-buttons").removeAttr("data-active-addon");
      $(paragraph).addClass("medium-insert-active");
      body.focus();
      insert.moveCaret($(paragraph), 0);
      insert.positionButtons();
      insert.showButtons();
      insert.hideAddons();
      insert.toggleAddons();
      $(body).find(".medium-insert-buttons-addons").stop(true, true).find("button").first().trigger("focus");
    },
    prepareFlowchartInsert() {
      if (!this.flowchartCanWrite) return;
      const body = this.$refs.editable_body, insert = body && $(body).data('plugin_mediumInsert');
      if (!insert) return;
      insert.addButtons();
      const palette = body.querySelector('.medium-insert-buttons-addons');
      if (!palette || palette.querySelector('.s-article-flowchart-insert')) return;
      const item = document.createElement('li'), button = document.createElement('button'), icon = document.createElement('span');
      button.type = 'button'; button.className = 's-article-flowchart-insert';
      icon.className = 'material-icons'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = 'account_tree';
      button.append(icon, document.createTextNode(` ${this.$t('global.article.flowchart.insert')}`));
      button.addEventListener('click', (event) => {
        event.preventDefault(); event.stopPropagation();
        if (body !== this.$refs.editable_body || !this.flowchartCanWrite) return;
        this.openFlowchart(); insert.hideAddons(); insert.hideButtons();
      });
      item.append(button); palette.append(item);
    },
    flowchartContextCurrent() {
      const context = this._flowchartContext, body = this.$refs.editable_body;
      return !!context && this.flowchartCanWrite && context.generation === this._flowchartGeneration && context.article === this.articleContext && context.type === this.articleType && context.userId === this.USER_ID() && context.body === body && !!articleAddonContext(body) && (!context.element || (body.contains(context.element) && !!articleAddonContext(context.element) && context.serialized === context.element.getAttribute('data-flow')));
    },
    openFlowchart(definition = null, element = null) {
      if (!this.flowchartCanWrite || this.flowchart_dialog) return false;
      const body = this.$refs.editable_body;
      if (!body?.isConnected || !articleAddonContext(body) || (element && (!body.contains(element) || !articleAddonContext(element)))) return false;
      const flow = definition === null ? null : parseArticleFlowchart(definition);
      if (definition !== null && !flow) return false;
      if (!element && body.querySelectorAll('article-flowchart').length >= MAX_ARTICLE_FLOWCHARTS) {
        NotificationService.showErrorAlert(null, this.$t('global.article.flowchart.limit')); return false;
      }
      this._flowchartContext = { generation: this._flowchartGeneration, article: this.articleContext, type: this.articleType, userId: this.USER_ID(), body, element, serialized: element?.getAttribute('data-flow'), paragraph: body.querySelector('p.medium-insert-active') };
      this.flowchart_definition = flow;
      this.flowchart_dialog = true;
      return true;
    },
    closeFlowchart() {
      this._flowchartGeneration++;
      this._flowchartContext = null;
      this.flowchart_dialog = false;
      this.flowchart_definition = null;
    },
    applyFlowchart(value) {
      if (!this.flowchart_dialog || !this.flowchartContextCurrent()) return false;
      const html = serializeArticleFlowchart(value);
      if (!html) return false;
      const context = this._flowchartContext, body = context.body;
      if (!context.element && body.querySelectorAll('article-flowchart').length >= MAX_ARTICLE_FLOWCHARTS) return false;
      const template = document.createElement('template'); template.innerHTML = html;
      const marker = template.content.firstElementChild;
      if (context.element) context.element.replaceWith(marker);
      else if (context.paragraph?.isConnected && body.contains(context.paragraph) && !context.paragraph.textContent.trim() && !context.paragraph.querySelector('img,iframe,video,article-flowchart')) context.paragraph.replaceWith(marker);
      else body.insertBefore(marker, body.querySelector('.medium-insert-buttons'));
      this.closeFlowchart();
      this.onEdited();
      this.reRenderAll();
      return true;
    },
    resetWordImport() {
      this.word_import_request++;
      this.word_import_dialog = false;
      this.word_import_file = null;
      this.word_import_error = "";
      this.word_import_busy = false;
      this.show_drop = false;
      if (this.$refs.file_input) this.$refs.file_input.value = "";
    },
    closeWordImport() {
      if (!this.word_import_busy) this.resetWordImport();
    },
    chooseWordFile() {
      if (!this.canImportWord || !this.word_import_dialog || this.word_import_busy) return;
      this.$refs.file_input.value = "";
      this.$refs.file_input.click();
    },
    stageWordFile(files) {
      if (!this.canImportWord || this.word_import_busy) return;
      this.word_import_dialog = true;
      this.word_import_file = null;
      this.word_import_error = "";
      const file = files?.[0];
      if (this.$refs.file_input) this.$refs.file_input.value = "";
      if (!file) return;
      if (!/\.(docx|odt)$/i.test(file.name) || file.size === 0) {
        this.word_import_error = this.$t("global.article.workspace_word.invalid_format");
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        this.word_import_error = this.$t("global.article.workspace_word.too_large");
        return;
      }
      this.word_import_file = file;
    },
    confirmWordImport() {
      if (!this.canImportWord || !this.word_import_dialog || !this.word_import_file || this.word_import_busy) return;
      const file = this.word_import_file;
      const url = this.wordConverterUrl, suffix = this.suffixId;
      const sourceArticle = this.articleContext, userId = this.helpEditor ? this.USER_ID() : null;
      const request = ++this.word_import_request;
      const current = () => request === this.word_import_request && this.canImportWord &&
        url === this.wordConverterUrl && suffix === this.suffixId && (!this.helpEditor || (sourceArticle === this.articleContext && userId === this.USER_ID()));
      let converted = false;
      this.word_import_busy = true;
      this.word_import_error = "";
      const store = this.$store;
      const fail = (data) => {
        if (!current()) return;
        const fileErrors = data?.errors?.file;
        const first = Array.isArray(fileErrors) ? fileErrors[0] : fileErrors;
        const message = typeof first === "string" && first.trim() ? first : typeof data?.error_msg === "string" ? data.error_msg : "";
        this.word_import_error = message.trim().replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 240) || this.$t("global.article.workspace_word.import_failed");
      };
      try {
        const form = new FormData();
        form.append("file", file, file.name);
        window.axios.post(url, form, {
          withCredentials: true,
          onUploadProgress: (event) => {
            const progress = event.total ? Math.floor((event.loaded / (event.total + 0.001)) * 100) : (event.progress || 1) * 100;
            store.dispatch({ type: "addUploadingFile", file_id: file.name, name: file.name, progress, color: "amber", target: null });
          },
        }).then(({ data }) => {
          if (data?.error) { fail(data); return; }
          if (!current() || typeof data?.body !== "string" || typeof data?.title !== "string") return;
          converted = true;
          // Apply converter output only after a confirmed, successful conversion.
          this.$emit("update:body", data.body);
          this.$emit("update:title", data.title);
          this.word_import_file = null;
          this.word_import_dialog = false;
          if (this.$refs.file_input) this.$refs.file_input.value = "";
          this.$nextTick(() => {
            if (!current()) return;
            this.setDirection();
            this.onEdited();
            NotificationService.showSuccessAlert(null, this.$t("global.article.workspace_word.imported"));
          });
        }).catch((error) => {
          const status = error?.response?.status;
          fail(error?.response?.data);
          if (current() && Number.isInteger(status) && status >= 100 && status <= 599)
            console.warn("Word import failed", JSON.stringify({ status }));
        }).finally(() => {
          store.dispatch({ type: "removeUploadingFile", file_id: file.name });
          if (current()) {
            this.word_import_busy = false;
            if (!converted && !this.word_import_error) this.word_import_error = this.$t("global.article.workspace_word.import_failed");
          }
        });
      } catch {
        store.dispatch({ type: "removeUploadingFile", file_id: file.name });
        if (current()) {
          this.word_import_busy = false;
          fail(undefined);
        }
      }
    },
    //――――――――――――――――――――――― Drop file (word) ―――――――――――――――――――――
    dragover(event) {
      if (!this.wordConverterUrl) return;
      if (this.stagedWordImport && !this.canImportWord) return;

      // Word File:
      if (
        this.stagedWordImport
          ? Array.from(event.dataTransfer.types || []).includes("Files")
          : Object.values(event.dataTransfer.items).some((i) =>
              i.type.includes("application/vnd"),
            )
      ) {
        this.show_drop = true;
        event.preventDefault();
      }
    },

    dragleave(event) {
      if (!this.wordConverterUrl) return;

      this.show_drop = false;
    },

    drop(event) {
      if (!this.wordConverterUrl) return;
      if (this.stagedWordImport && !this.canImportWord) return;

      this.show_drop = false;

      event.preventDefault();

      // Send word file to server to convert to html:
      this.loadWordFile(event.dataTransfer.files);
    },

    showSelectWord() {
      if (this.stagedWordImport) {
        if (!this.canImportWord || this.word_import_busy) return;
        this.resetWordImport();
        this.word_import_dialog = true;
        return;
      }
      const defaultFile = this.$refs.file_input;
      defaultFile.click();
    },
    onSelectWordFile() {
      const defaultFile = this.$refs.file_input;
      if (this.stagedWordImport) return this.stageWordFile(defaultFile.files);

      // Send word file to server to convert to html:
      this.loadWordFile(defaultFile.files);
    },
    loadWordFile(files) {
      if (this.stagedWordImport) return this.stageWordFile(files);
      if (!this.wordConverterUrl) return;

      // Word files:

      if (files.length) {
        const file = files[0];

        // 1. Check file format:
        if (
          !file.name.toLowerCase().endsWith(".docx") &&
          !file.name.toLowerCase().endsWith(".odt")
        ) {
          NotificationService.showErrorAlert(
            null,
            "Only docx and odt file format supported.!",
          );
          return;
        }

        // 2. Check file size:
        if (file.size > 8 * 1024 * 1024) {
          NotificationService.showErrorAlert(
            null,
            "Maximum file size limited to 8MB!",
          );
          return;
        }

        // 3. Online convert word to html:
        FileFormatConverterOnline.ConvertWordToHtml(
          this,
          this.wordConverterUrl,
          file,
          (data) => {
            // 4. Update title & body:
            this.$emit("update:body", "");
            this.$emit("update:title", "");

            this.$nextTick(() => {
              this.$emit("update:body", data.body);
              this.$emit("update:title", data.title);
              this.setDirection();
              this.onEdited();
              console.log("🍒 Load word completed ");
              NotificationService.showSuccessAlert(
                "Magical word converter",
                "Your file has been converted to article successfully, enjoy it!",
              );
            });
          },
        );
      }
    },
    //――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――

    processAfterChangeBody() {
      setTimeout(() => {
        console.log("🍯 Re-render body | Assign fullscreen images");
        $(
          `#${this.MASTER_ID} ` +
            ".review-style .medium-insert-images-mediumImage>figure",
        ).click(
          this.showFullscreen,
          // Deprecated:
          /* function () {
                                $(this).toggleClass("fullscreen");
                              }*/
        );
      }, 1000);
    },

    pruneAddonApps(all = false) {
      this._addonApps = (this._addonApps || []).filter(({ app, root }) => {
        if (!all && root.isConnected && root.closest(`#${this.MASTER_ID}`)) return true;
        app.unmount();
        return false;
      });
    },

    reRenderAll() {
      if (this._addonUnmounted) return;
      this.pruneAddonApps();
      console.log("🍯 Re-render all contents.");

      this.$nextTick(() => {
        if (this._addonUnmounted) return;
        //――――――――――――――――――――――― 💡 Mega Replacer ―――――――――――――――――――――――
        /**
         * Medium Insert Identifier: .code-editor
         * Replacer Type: code-editor
         * Abstracted Node name (save in database):   <code-editor>...</code-editor>
         */

        clearTimeout(this._addonRenderTimer);
        this._addonRenderTimer = setTimeout(() => {
          if (this._addonUnmounted) return;
          this.pruneAddonApps();
          let t = this;

          const i18n = this.geti18n();
          if (this.flowchartAllowed) {
            const sourceArticle = this.articleContext, sourceType = this.articleType;
            document.querySelectorAll(`#${this.MASTER_ID} article-flowchart`).forEach((element) => {
              if (element.classList.contains('a-article-flowchart')) return;
              const definition = parseArticleFlowchartElement(element);
              if (!definition) return;
              const editable = element.closest(`#${this.EDITABLE_BODY_ID}`) !== null;
              const app = createApp({ render: () => h(AAddonFlowchart, {
                definition, articleType: sourceType, editable: editable && sourceArticle === this.articleContext && this.flowchartCanWrite,
                onEdit: (flow, root) => { if (sourceArticle === this.articleContext && sourceType === this.articleType) this.openFlowchart(flow, root); },
              }) });
              app.use(window.$global_vuetify); app.use(i18n); installGlobalComponents(app);
              const container = document.createElement('div'); app.mount(container);
              const root = container.firstElementChild;
              element.replaceWith(root); this._addonApps.push({ app, root });
            });
          }
          //――――――――――――――――――――――― 💡 Mega Replacer ▶ Code Editor ▶ Render Mode ―――――――――――――――――――――――

          // Get all elements with class 'code-editor'
          const codeEditorElements = document.querySelectorAll(
            `#${this.MASTER_ID} code-editor`,
          );

          // Iterate over each element
          codeEditorElements.forEach((element) => {
            const data_json = parseAddonData(element.innerHTML);

            const editable =
              element.closest(`#${this.EDITABLE_BODY_ID}`) !== null;

            // Create a new Vue app with the AAddonCodeEditor component
            const app = createApp({
              render: () =>
                h(AAddonCodeEditor, {
                  codes: data_json,
                  editable: editable,
                  masterId: t.MASTER_ID /*Point which dialog open!*/,
                }),
            });
            // Use Vuetify and i18n instances
            app.use(window.$global_vuetify);
            app.use(i18n);
            installGlobalComponents(app);

            // Create a temporary element to mount the app
            const tempElement = document.createElement("div");
            app.mount(tempElement);
            const root = tempElement.firstElementChild;

            // Replace the original element with the new one
            element.parentNode.replaceChild(root, element);
            this._addonApps.push({ app, root });
          });

          //――――――――――――――――――――――― 💡 Mega Replacer ▶ Images Compare ▶ Render Mode ―――――――――――――――――――――――

          // Get all elements with class 'images-compare'
          const imageCompareElements = document.querySelectorAll(
            `#${this.MASTER_ID} images-compare`,
          );

          // Iterate over each element
          imageCompareElements.forEach((element) => {
            const data_json = parseAddonData(element.innerHTML);

            const editable =
              element.closest(`#${this.EDITABLE_BODY_ID}`) !== null;

            // Create a new Vue app with the AAddonComparison component
            const app = createApp({
              render: () =>
                h(AAddonComparison, {
                  images: data_json,
                  editable: editable,
                  uploadUrl: this.uploadUrl,
                  masterId: this.MASTER_ID,
                }),
            });
            // Use Vuetify and i18n instances
            app.use(window.$global_vuetify);
            app.use(i18n);
            installGlobalComponents(app);

            // Create a temporary element to mount the app
            const tempElement = document.createElement("div");
            app.mount(tempElement);
            const root = tempElement.firstElementChild;

            // Replace the original element with the new one
            element.parentNode.replaceChild(root, element);
            this._addonApps.push({ app, root });
          });

          //――――――――――――――――――――――― 💡 Mega Replacer ▶ Flip Book ▶ Render Mode ―――――――――――――――――――――――

          // Get all elements with class 'flip-book'
          const flipBookElements = document.querySelectorAll(
            `#${this.MASTER_ID} flip-book`,
          );

          // Iterate over each element
          flipBookElements.forEach((element) => {
            const data_json = parseAddonData(element.innerHTML);

            const editable =
              element.closest(`#${this.EDITABLE_BODY_ID}`) !== null;

            // Create a new Vue app with the AAddonCatalog component
            const app = createApp({
              render: () =>
                h(AAddonCatalog, {
                  pack: data_json,
                  editable: editable,
                  uploadUrl: t.uploadUrl,
                  masterId: t.MASTER_ID /*Point which dialog open!*/,
                }),
            });
            // Use Vuetify and i18n instances
            app.use(window.$global_vuetify);
            app.use(i18n);
            installGlobalComponents(app);

            // Create a temporary element to mount the app
            const tempElement = document.createElement("div");
            app.mount(tempElement);
            const root = tempElement.firstElementChild;

            // Replace the original element with the new one
            element.parentNode.replaceChild(root, element);
            this._addonApps.push({ app, root });
          });

          //――――――――――――――――――――――― 💡 Mega Replacer ▶ Image Overlay Canvas ▶ Render Mode ―――――――――――――――――――――――

          // Get all elements with class 'image-overlay-canvas'
          const imageOverlayElements = document.querySelectorAll(
            `#${this.MASTER_ID} image-overlay-canvas`,
          );

          // Iterate over each element
          imageOverlayElements.forEach((element) => {
            const data_json = parseAddonData(element.innerHTML);

            const editable =
              element.closest(`#${this.EDITABLE_BODY_ID}`) !== null;

            // Create a new Vue app with the AAddonCanvas component
            const app = createApp({
              render: () =>
                h(AAddonCanvas, {
                  pack: data_json,
                  editable: editable,
                  uploadUrl: t.uploadUrl,
                  masterId: t.MASTER_ID /*Point which dialog open!*/,
                }),
            });
            // Use Vuetify and i18n instances
            app.use(window.$global_vuetify);
            app.use(i18n);
            installGlobalComponents(app);

            // Create a temporary element to mount the app
            const tempElement = document.createElement("div");
            app.mount(tempElement);
            const root = tempElement.firstElementChild;

            // Replace the original element with the new one
            element.parentNode.replaceChild(root, element);
            this._addonApps.push({ app, root });
          });

          //――――――――――――――――――――――― 💡 Mega Replacer ▶ Embed ▶ Render Mode ―――――――――――――――――――――――

          $(`#${this.MASTER_ID} ` + "embed") // Find code editors:
            .each(function () {
              const row_dara = $(this).html();
              const data = decodeURIComponent($(this).html());

              let div = $("<div>")
                .attr("data-embed-code", $("<div />").text(row_dara).html())
                .html(data);

              $(this).replaceWith(div);
            });

          //――――――――――――――――――――――― 💡 Re insert html to run embed scripts! ( important! ) ―――――――――――――――――――――――

          $(`#${this.MASTER_ID} ` + ".medium-insert-embed").each(
            function (index, element) {
              let html = $('<div class="medium-insert-embed">');
              html.html($(this).html());

              $(this).replaceWith(html);
            },
          );

          //――――――――――――――――――――――― 💡 Add controller to videos (Maybe added by embed) ―――――――――――――――――――――――
          $(`#${this.MASTER_ID} ` + ".medium-insert-embed").each(
            function (index, element) {
              $(element).find("video").attr("controls", true);
            },
          );
          this.pruneAddonApps();
        }, 50); // important: Load with delay to work properly.
      });
    },

    //---------------------------------------------------------------------------------------------

    //---------------------------------------------------------------------------------------------

    processEditOperationTitle: function ({ event, element }) {
      if (!this.enableTitle) return;
      //   this.article.title = operation.api.origElements.innerText;
      this.onEdited();
      this.applyDirectionDebounce(
        element,
        null,
        document.getElementById(this.REVIEW_TITLE_ID),
      );
    },

    processEditOperationBody: function ({ event, element }) {
      //console.log('event',event,element)
      // this.article.body = operation.api.origElements.innerHTML;
      this.onEdited();
      this.applyDirectionDebounce(
        element,
        null,
        document.getElementById(this.REVIEW_BODY_ID),
      );

      // this.$emit('update:body',this.purifyBody())
    },

    onEdited() {
      this.pruneAddonApps();
      if (this.productWorkspace) this.product_body_revision++;
      // Resource navigation must see a changed draft before the next click.
      if (this.workspace || this.immediateChange) {
        if (this.edit) this.state = "changed";
        this.$emit("change", { title: this.title, body: this.body });
      } else this.onEditedDebounced();
    },
    onEditedDebounced: debounce(function () {
      console.log("🍒 Article Editor | Edited (debounced)");

      if (this.edit) this.state = "changed";

      this.$emit("change", {
        title: this.title,
        body: this.body,
      });
    }, 1000), // Wait for 1000ms before the last call

    setDirection() {
      this.$nextTick(() => {
        // Code that will run only after the
        // entire view has been rendered

        if (this.enableTitle)
          this.applyDirection(
            document.getElementById(this.REVIEW_TITLE_ID),
            this.title,
          );
        this.applyDirection(
          document.getElementById(this.REVIEW_BODY_ID),
          this.body,
        );

        //console.log("===== END =====");

        if (this.onlyView) return;

        if (this.enableTitle)
          this.applyDirection(
            document.getElementById(this.EDITABLE_TITLE_ID),
            this.title,
          );
        this.applyDirection(
          document.getElementById(this.EDITABLE_BODY_ID),
          this.body,
        );
      });
    },

    //――――――――――――――――――――――― Update page ―――――――――――――――――――――――

    async refresh() {
      console.log(
        "☀ Refresh editor   only view=" + this.onlyView,
        "no tools",
        this.noMediumInsert,
      );
      // Keep the workspace import state and monotonic generation across editor refreshes.
      if (!this.stagedWordImport) this.resetToDefault();

      this.setDirection();

      if (this.onlyView || this._addonUnmounted) return;

      // The legacy editor polyfills browser globals as soon as it is imported.
      const refresh = Symbol();
      this._pendingEditorRefresh = refresh;
      let MediumEditor;
      try {
        const [editor, insert] = await Promise.all([
          import("medium-editor"),
          import("./insert/SelldoneEditorInsert"),
        ]);
        if (this.onlyView || this._addonUnmounted || this._pendingEditorRefresh !== refresh) return;
        MediumEditor = editor.default;
        window.MediumInsert = insert.MediumInsert;
      } catch (error) {
        if (!this.onlyView && !this._addonUnmounted && this._pendingEditorRefresh === refresh) {
          console.error("Failed to load the article editor", error);
        }
        return;
      }

      let current_instance = this; // Must save instance for calling function in jquery (belllow)

      //console.log('EDITABLE_BODY_ID -->',"#"+this.EDITABLE_BODY_ID,document.getElementById(this.EDITABLE_BODY_ID))
      this.editor_body = new MediumEditor(
        "#" + this.EDITABLE_BODY_ID,
        this.options_body,
      );
      this.editor_body.subscribe("editableInput", (event) =>
        this.processEditOperationBody({
          event,
          element: this.$refs.editable_body,
        }),
      );

      this.editable_title = new MediumEditor(
        "#" + this.EDITABLE_TITLE_ID,
        this.options_title,
      );
      this.editable_title.subscribe("editableInput", (event) =>
        this.processEditOperationTitle({
          event,
          element: this.$refs.editable_title,
        }),
      );

      //console.log('this.$refs.editable_title',this.$refs.editable_title)

      // console.log('this.editor_body 1',this.editor_body)

      //  this.editor_body = this.$refs.editable_body.api;
      // console.log('this.editor_body 2',this.editor_body)

      //  console.log(" this.editor_body ", this.editor_body);

      this.editor_body.subscribe("request-re-render", (event, editable) => {
        // Do some work
        console.log("Article Editor | request-re-render");
        this.reRenderAll();
      });

      let csrf_token = $('meta[name="csrf-token"]').attr("content");
      //   console.log("***********************************");

      if (!this.noMediumInsert)
        $("#" + this.EDITABLE_BODY_ID).mediumInsert({
          editor: this.editor_body,
          insertLabel: this.$t("global.article.editor.insert_content"),
          addons: {
            CodeEditorAddon: {},

            ImagesCompareAddon: {},
            FlipBookAddon: {},

            ImageOverlayCanvasAddon: {},

            //  CalculatorAddon: {},

            images: {
              label: '<span class="fas fa-camera"></span> Image', // (string) A label for an image addon
              uploadScript: null, // DEPRECATED: Use fileUploadOptions instead

              preview: true, // (boolean) Show an image before it is uploaded (only in browsers that support this feature)
              captions: true, // (boolean) Enable captions
              captionPlaceholder: this.$t(
                "global.article.editor.images_caption_placeholder",
              ), // (string) Caption placeholder
              autoGrid: 3, // (integer) Min number of images that automatically form a grid

              fileUploadOptions: {
                url: this.uploadUrl,
                acceptFileTypes:
                  /(\.|\/)(gif|jpe?g|png|svg\+xml|webp)$/i /*   /(\.|\/)(gif|jpe?g|png|svg+xml|webp)$/i     */,
                /*{
                    test:function(name){
                      console.log('name',name)
                      return true
                    }
                  }*/ maxFileSize: 2 * 1024 * 1024,
                headers: {
                  "X-CSRF-TOKEN": csrf_token,
                  Authorization:
                    window.axios.defaults.headers.common["Authorization"],
                },
              },

              styles: {
                // (object) Available image styles configuration
                wide: {
                  // (object) Image style configuration. Key is used as a class name added to an image, when the style is selected (.medium-insert-images-wide)
                  label: '<span class="fas fa-align-justify"></span>', // (string) A label for a style
                  added: function ($el) {}, // (function) Callback function called after the style was selected. A parameter $el is a current active paragraph (.medium-insert-active)
                  removed: function ($el) {}, // (function) Callback function called after a different style was selected and this one was removed. A parameter $el is a current active paragraph (.medium-insert-active)
                },
                left: {
                  label: '<span class="fas fa-align-left"></span>',
                },
                right: {
                  label: '<span class="fas fa-align-right"></span>',
                },
                grid: {
                  label: '<span class="fas fa-th"></span>',
                },

                mediumImage: {
                  label: '<span class="fa fa-image"></span>',
                  added: function ($el) {
                    // Initialize slideshow
                    /* $el.cycle({
                        slides: 'figure'
                      });*/
                  },
                  removed: function ($el) {
                    // Destroy slideshow
                    //   $el.cycle('destroy');
                  },
                },
              },
              actions: {
                // (object) Actions for an optional second toolbar
                remove: {
                  // (object) Remove action configuration
                  label: '<span class="fas fa-times"></span>', // (string) Label for an action
                  clicked: ($el) => {
                    // (function) Callback function called when an action is selected
                    let $event = $.Event("keydown");

                    $event.which = 8;
                    $(document).trigger($event);
                  },
                },
              },

              messages: {
                acceptFileTypesError: this.$t(
                  "global.article.editor.accept_file_types_error",
                ),
                maxFileSizeError: this.$t(
                  "global.article.editor.max_file_size_error",
                ),
              },

              uploadCompleted: ($el, data) => {
                // console.log("***** Image uploaded ****");
                NotificationService.showSuccessAlert(
                  null,
                  this.$t(
                    "global.article.editor.notifications.image_uploaded_success",
                  ),
                );
                current_instance.onEdited();
                current_instance.findAllImages();
              },
              uploadFailed: (uploadErrors, data) => {
                NotificationService.showErrorAlert(
                  null,
                  this.$t(
                    "global.article.editor.notifications.image_uploaded_failed",
                  ),
                );
              },

              deleteMethod: "POST",
              deleteScript: null,

              fileDeleteOptions: {},
            },
            embeds: {
              label:
                '<span class="fab fa-youtube"></span> Youtube / URL / HTML', // (string) A label for an embeds addon
              placeholder: this.$t("global.article.editor.embed_placeholder"), // (string) Placeholder displayed when entering URL to embed
              oembedProxy:
                //"iframe.ly/api/oembed?api_key=5d9cb4c1e4895409be3d1f&iframe=1",
                //  "/api/iframe/preview"
                window.ARTICLE_API.GET_LINK_PREVIEW(),
              captions: true, // (boolean) Enable captions
              captionPlaceholder: this.$t(
                "global.article.editor.embed_caption_placeholder",
              ), // (string) Caption placeholder

              storeMeta: false,
              parseOnPaste: true,

              styles: {
                // (object) Available embeds styles configuration
                wide: {
                  // (object) Embed style configuration. Key is used as a class name added to an embed, when the style is selected (.medium-insert-embeds-wide)
                  label: '<span class="fas fa-align-justify"></span>', // (string) A label for a style
                  added: ($el) => {}, // (function) Callback function called after the style was selected. A parameter $el is a current active paragraph (.medium-insert-active)
                  removed: ($el) => {}, // (function) Callback function called after a different style was selected and this one was removed. A parameter $el is a current active paragraph (.medium-insert-active)
                },
                left: {
                  label: '<span class="fas fa-align-left"></span>',
                },
                right: {
                  label: '<span class="fas fa-align-right"></span>',
                },
                grid: {
                  label: '<span class="fa fa-th"></span>',
                },
              },

              actions: {
                // (object) Actions for an optional second toolbar
                remove: {
                  // (object) Remove action configuration
                  label: '<span class="fas fa-times"></span>', // (string) Label for an action
                  clicked: ($el) => {
                    // (function) Callback function called when an action is selected
                    let $event = $.Event("keydown");

                    $event.which = 8;
                    $(document).trigger($event);
                  },
                },
              },
            },
          },
        });
      this._flowchartPaletteBody?.removeEventListener('click', this.prepareFlowchartInsert, true);
      this._flowchartPaletteBody = this.flowchartAllowed ? this.$refs.editable_body : null;
      this._flowchartPaletteBody?.addEventListener('click', this.prepareFlowchartInsert, true);
      this.prepareFlowchartInsert();
    },

    findAllImages() {
      //  console.log("-----findAllImages-----");

      let images = $("#" + this.EDITABLE_BODY_ID)
        .find("img")
        .map(function (index, element) {
          return element.src;
        })
        .get();
      //console.log(images);

      this.$emit("update:images", images);
    },

    //――――――――――――――――――――――― Helper Methods ―――――――――――――――――――――――

    purifyTitle() {
      let div = document.createElement("div");

      div.innerHTML = $("#" + this.EDITABLE_TITLE_ID).text();

      let elements = div.getElementsByTagName("h1");
      while (elements[0]) elements[0].parentNode.removeChild(elements[0]);

      elements = div.getElementsByClassName("br");
      while (elements[0]) elements[0].parentNode.removeChild(elements[0]);

      return div.innerText;
    },

    purifyBody() {
      console.log("🧹 Purify body");

      let div = $("<div>");
      div.html($("#" + this.EDITABLE_BODY_ID).html());

      const flowcharts = [];
      div.find('article-flowchart').each((_, element) => {
        const definition = this.flowchartAllowed && parseArticleFlowchartElement(element);
        const html = definition && serializeArticleFlowchart(definition);
        if (!html) { $(element).remove(); return; }
        const index = flowcharts.push(html) - 1;
        $(element).replaceWith(`<replace-flowchart>${index}</replace-flowchart>`);
      });

      //――――――――――――――――――――――― 💡 Mega Replacer ▶ Code Editor ▶ Save Mode ―――――――――――――――――――――――
      /**
       * Medium Insert Identifier: .code-editor
       * Replacer Type: code-editor
       * Abstracted Node name (save in database):   <code-editor>...</code-editor>
       */

      let replacer = {};
      let embed_replacer = {};

      let replace_key = 0;
      div.find(".code-editor").each(function () {
        const parent = $(this);
        //  let text= $(this).find('.prism-editor__code').text();
        let data = $(this).attr("data");
        // console.log("data ---> ",data);

        replace_key++;
        replacer[`${replace_key}`] = data;
        const replacer_type = "code-editor";
        //  console.log("replacer_type", replacer_type);

        // console.log('text',text)
        parent.replaceWith(
          `<replace type="${replacer_type}">${replace_key}</replace>`,
        );
      });
      div.find(".images-compare").each(function () {
        //console.log('find image compare!',this)
        const parent = $(this);
        let data = $(this).attr("data");

        replace_key++;
        replacer[`${replace_key}`] = data;
        const replacer_type = "images-compare";
        // console.log("replacer_type", replacer_type);
        parent.replaceWith(
          `<replace type="${replacer_type}">${replace_key}</replace>`,
        );
      });

      div.find(".flip-book").each(function () {
        const parent = $(this);
        let data = $(this).attr("data");

        replace_key++;
        replacer[`${replace_key}`] = data;
        const replacer_type = "flip-book";
        // console.log("replacer_type", replacer_type);
        parent.replaceWith(
          `<replace type="${replacer_type}">${replace_key}</replace>`,
        );
      });
      div.find(".image-overlay-canvas").each(function () {
        const parent = $(this);
        let data = $(this).attr("data");

        replace_key++;
        replacer[`${replace_key}`] = data;
        const replacer_type = "image-overlay-canvas";
        //   console.log("replacer_type", replacer_type);
        parent.replaceWith(
          `<replace type="${replacer_type}">${replace_key}</replace>`,
        );
      });

      div.find("div[data-embed-code]").each(function () {
        const parent = $(this);
        let data = $(this).attr("data-embed-code");
        //console.log('data===>',data)
        replace_key++;
        embed_replacer[`${replace_key}`] = data;
        parent.replaceWith(`<replace-embed>${replace_key}</replace-embed>`);
      });

      div
        .find("*")
        .not(
          "a,i,ol,ul,li,img,br,p,div,b,u,h1,h2,h3,h4,h5,h6,font,figure,figcaption,pre,code,iframe,replace,replace-embed,replace-flowchart,iframe,strike,blockquote,script,span,table,tbody,thead,tr,td,th,br,style" +
            ",math,semantics,mrow,msub,mi,mo" /*Math Formula*/ +
            ",mfrac,msup,msubsup,mmultiscripts,mprescripts,msqrt,mroot,mstyle,mpadded,mphantom,menclose" /*Math Layout*/ +
            ",mo,mn,mtext,mspace,maligngroup,malignmark" /*Math Tokens*/ +
            ",mtable,mtr,mtd,mlabeledtr" /*Math Tables*/ +
            ",munder,mover,munderover" /*Math Under/Over Notation*/ +
            ",none,mprescripts" /*Other Math Elements*/ +
            ",mfenced,mrow,mstyle,ms,maction" /*More Grouping Elements*/ +
            ",annotation,annotation-xml" /*Annotations*/,
        ) // script: for embed link!
        .each(function () {
          if (!$(this).closest(".medium-insert-embed").length)
            $(this).replaceWith("");
        });
      div.find(".medium-insert-buttons-addons").each(function () {
        $(this).replaceWith("");
      });

      div.find(".medium-insert-buttons").each(function () {
        $(this).replaceWith("");
      });

      div.find("*").removeClass("medium-insert-embeds-selected");

      div.find("*").removeClass("medium-insert-active");

      div.find("*").removeClass("medium-insert-image-active");

      div.find("*").removeClass("fullscreen");

      div.find("*").filter('[class=""]').removeAttr("class");

      // Remove empty medium insert images!
      div
        .find(".medium-insert-images")
        .filter(function (index) {
          return $(this).children().length < 1;
        })
        .remove();

      // Not load image completed!
      div.find("img[src^='blob']").each(function () {
        let element = $(this);

        element.closest("div").remove();
      });

      div.find("*").each(function () {
        let element = $(this);

        let attributes = $.map(this.attributes, function (item) {
          return item.name;
        });

        // now use jQuery to remove the attributes

        $.each(attributes, function (i, item) {
          if (
            [
              "href",
              "target",
              "dir",
              "src",
              "alt",
              "class",
              "style",
              "contenteditable",
              "rel",
              "allowfullscreen",
              "webkitallowfullscreen",
              "mozallowfullscreen",
              "scrolling",
              "allow",
              "type",
              "align",
              "data-embed-code",
              "charset",
              "data-tweet-id",
              "width",
              "height",
              "xmlns",
              "display",
            ].indexOf(item) === -1
          )
            if (!$(this).closest(".medium-insert-embed").length)
              element.removeAttr(item);
        });
      });

      //――――――――――――――――――――――― 💡 Mega Replacer ▶ Replace with final save code ―――――――――――――――――――――――

      div.find("replace").each(function () {
        const replace_key = $(this).text();
        const replacer_type = $(this).attr("type");
        // console.log("replacer_type ---> ",replacer_type);

        $(this).replaceWith(
          `<${replacer_type} style="visibility: hidden">${encodeURIComponent(
            replacer[replace_key],
          )}</${replacer_type}>`,
        );
      });

      div.find("replace-embed").each(function () {
        const replace_key = $(this).text();

        let data_embed_code = embed_replacer[replace_key];

        // Convert text to html: (Not work directly insert as html!)
        let data = $.parseHTML(data_embed_code);
        let html = $(data[0].data);

        let div = $("<div>")
          .attr("data-embed-code", data_embed_code)
          .html(html);

        $(this).replaceWith(div);
      });
      div.find('replace-flowchart').each(function () {
        $(this).replaceWith(flowcharts[Number($(this).text())] || '');
      });
      //――――――――――――――――――――――― Solve image re-editable problem ―――――――――――――――――――――――
      div.find("figure").each(function () {
        //console.log('***********',$(this).children().find('img').length)
        // Child must be img && not warp by embed elements
        if (
          $(this).children().find("img").length &&
          $(this).closest(".medium-insert-images,.medium-insert-embeds")
            .length === 0
        ) {
          // Safe wrap classes!

          const code = `<div class="medium-insert-images"><figure contenteditable="false">${$(
            this,
          ).html()}</figure></div>`;

          console.error("Solve image re-editable problem ---> error ", code);

          $(this).replaceWith(code);
        }
      });

      //――――――――――――――――――――――― Auto add alt text to images ―――――――――――――――――――――――
      div.find("img").each(function () {
        let caption = "";
        const figcaptions = $(this).parent().find("figcaption");
        if (figcaptions && figcaptions.length) {
          caption = figcaptions[0].innerText;
        }
        if (!caption) {
          const nexts = $(this).closest("div").next();
          //console.log("Next ---> ",nexts);
          if (nexts.length) {
            caption = nexts[0].innerText.limitWords(12);
          }
        }

        if (caption) $(this).attr("alt", caption);
        //console.log("caption ---> ", caption);
      });

      //――――――――――――――――――――――― Remove all invalid direct child ―――――――――――――――――――――――
      div.find("> span").each(function () {
        // Remove all direct span children !
        console.error("Invalid child type! (Removed)", $(this));
        $(this).replaceWith("");
      });

      //――――――――――――――――――――――― Unwrap span (Fix style font-size) ―――――――――――――――――――――――
      div.find("p > span , blockquote > span").each(function () {
        // Keep inline formatting while removing the font-size wrapper.
        $(this).replaceWith($(this).contents());
      });

      //――――――――――――――――――――――― Final process ―――――――――――――――――――――――

      let out = div.html();
      // Remove comments:

      // eslint-disable-next-line no-useless-escape
      out = out.replace(/<\!--.*?-->/g, "");

      return out;
    },

    gist() {
      return $("#" + this.EDITABLE_BODY_ID)
        .find("p")
        .text()
        .trim()
        .substring(0, 256);
    },

    firstImage() {
      return $("#" + this.EDITABLE_BODY_ID)
        .find("img")
        .attr("src");
    },

    //―――――――――――――― Apply direction (English / Persian and...) ――――――――――――――
    applyDirectionDebounce: debounce(function (
      element,
      sample_text,
      link_element,
    ) {
      this.applyDirection(element, sample_text, link_element);
    }, 500),
    applyDirection(element, sample_text, link_element) {
      //console.log("applyDirection", element, sample_text, link_element);
      if (!element) return;
      //  if (element.innerText.length > 20 && !sample_text) return;   // Previously set direction!
      let doc = "";
      if (sample_text && !element) {
        try {
          /*doc = new DOMParser()
                              .parseFromString(sample_text, "text/xml")
                              .innerText.substring(0, 20);*/
          doc = sample_text.substring(0, 200);
        } catch (e) {
          doc = sample_text;
        }
      } else {
        doc = element.innerText.substring(0, 200);
      }
      //  console.log("element= "+element.innerText)

      //console.log("doc= "+doc)
      let isRTL = doc && this.isUnicode(doc);
      if ((this.productWorkspace || this.helpEditor) && !doc.trim()) isRTL = this.getLanguageObject?.(this.language)?.dir === 'rtl';
      this.isRTL = isRTL;

      if (element.style.direction === (isRTL ? "rtl" : "ltr")) return;

      // console.log("sample_text= " + sample_text);
      //  console.log("link_element= " + link_element);

      //console.log("isRTL= " + isRTL);
      if (isRTL) {
        element.style.direction = "rtl";
        element.style.textAlign = "right";

        if (link_element) {
          link_element.style.direction = "rtl";
          link_element.style.textAlign = "right";
        }
      } else {
        element.style.direction = "ltr";
        element.style.textAlign = "left";

        if (link_element) {
          link_element.style.direction = "ltr";
          link_element.style.textAlign = "left";
        }
      }

      //console.log("---- END ----");
    },

    isUnicode(str) {
      return /[\u0590-\u07FF\u200F\u202B\u202E\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(
        str,
      );
    },
  },
});
</script>

<style lang="scss">
@use "./article-content";

.review-style {
  .medium-insert-embeds-overlay {
    visibility: hidden;
    display: none;
  }
}

.medium-editor-placeholder-relative::after {
  left: unset !important;
}

.corrected figcaption {
  pointer-events: none !important;
}

.s--article-editor-container {
  width: 100%;

  p {
    unicode-bidi: embed !important;
  }

  /**
  Embed links
   */

  .medium-insert-embed {
    blockquote {
      font-size: 0.8rem;
      padding: 0;
      margin-bottom: 0 !important;
      border: none;

      &:before {
        content: none;
      }
    }

    a {
      border: none;

      &:hover {
        color: #3d80b4 !important;
      }
    }
  }

  // Table style
  table {
    background-color: #fafafa;
    border-spacing: 1px;
    border-collapse: collapse;
    // background: white;
    border-radius: 10px;
    overflow: hidden;
    width: 100%;
    margin: 0 auto;
    position: relative;
  }

  table * {
    position: relative;
  }

  table td,
  table th {
    padding-left: 8px;
  }

  table {
    margin: 12px 0;

    thead {
      tr {
        height: 60px;
        background: #3a3a3a;
        color: #fff;

        font-size: 0.9rem;

        td,
        th {
          text-align: start;
          padding: 8px;
        }
      }
    }
  }

  table tbody tr {
    height: 50px;
  }

  table tbody tr:last-child {
    border: 0;
  }

  .table th {
    // font-family: OpenSans-Regular;
    font-size: 18px;
    color: #fff;
    line-height: 1.2;
    font-weight: unset;
  }

  tbody tr:nth-child(even) {
    background-color: #f5f5f5;
  }

  tbody tr {
    //  font-family: OpenSans-Regular;
    font-size: 15px;
    color: #808080;
    line-height: 1.2;
    font-weight: unset;
  }

  tbody tr:hover {
    color: #555555;
    background-color: #f5f5f5;
    cursor: pointer;
  }
}

/**
      HR
      */
.s--article-editor-container {
  figure {
    img {
      max-width: 100%;
    }
  }

  // ================================================= Note =================================================

  h6 {
    // note
    padding: 0.5em 1em;
    font-size: 1.2rem;
    font-weight: normal;
    line-height: 2.2rem;
    border-left: solid cadetblue medium;
    background: #5f9ea01f;
    margin-bottom: 2rem;

    @media only screen and (max-width: 900px) {
      font-size: 1rem;
      margin-bottom: 1.5rem;
      line-height: 2rem;
    }

    @media only screen and (max-width: 600px) {
      font-size: 0.9rem;
      line-height: 1.8rem;
      margin-bottom: 1rem;
    }
  }

  // ================================================= Pre =================================================

  pre {
    padding: 0.5em 1em;
    font-size: 1rem;
    line-height: 1.4rem;
    border-left: solid #ffa000 medium;
    white-space: normal;
    // border-color: #ffe8cc;
    // border-radius: 16px;
    /*  background: -webkit-gradient(
        linear,
        left top,
        right top,
        from(#fce4ed),
        to(#ffe8cc)
      );*/

    // background: linear-gradient(to right, #fce4ed, #ffe8cc);

    a {
      border-bottom: 2.5px dotted #c2185b;
      color: #c2185b !important;

      &:hover {
        background: linear-gradient(to right, #7a0018, #e64a19);
      }
    }
  }
}

@media screen and (max-width: 600px) {
  .s--article-editor-container pre {
    font-size: 1em;
  }
}

.s--article-editor-container a {
  padding: 4px !important;
  margin: 0 2px;
  color: #19538d !important;
  font-size: 0.95em;

  &:visited {
    color: #19538d !important;
  }

  &:hover {
    text-decoration: none;
    color: #fff !important;
    border-bottom: unset;
    background: linear-gradient(to right, #0288d1, #3f51b5);
    border-radius: 3px;
  }
}

.s--article-editor-container {
  // OLD !DEPRECATED!
  .link-preview a {
    border-bottom: unset !important;

    &:hover {
      color: #3f51b5 !important;
    }
  }

  // Text link correction (for author link and ...
  .text-link-normal {
    a {
      background: unset;
      border-radius: unset;
      padding: unset;
      color: var(--theme-light) !important;
      font-size: 1em;
      font-weight: 500;

      &:hover {
        text-decoration: none !important;
        color: #0f75ac !important;
        border-radius: unset;
        background: unset;
      }
    }
  }
}

.s--article-editor-container {

  //--------------------------------------------------------------------------------
  // MEDIUM INSERT BUTTON
  //--------------------------------------------------------------------------------

  .medium-insert-buttons {
    width: 45px !important;

    .medium-insert-buttons-addons {
      //ul!

      margin: 1em !important;
      line-height: 1.2em !important;
      font-size: 1em !important;
      padding: 0 !important;

      li {
        position: relative;
        display: inline-block;
        padding: 0.2em !important;
        margin: 0;
        background: rgba(250, 251, 251, 0.1);
        color: #444;
        text-decoration: none;
        -moz-border-radius: 0.3em;
        -webkit-border-radius: 0.3em;
        border-radius: 2em;

        &:hover {
          text-decoration: none;

          background: linear-gradient(
            to right bottom,
            rgba(143, 211, 244, 0.3),
            rgba(86, 153, 213, 0.3)
          ) !important;
        }

        &:before {
          content: unset !important;
        }

        button {
          &.medium-insert-action {
            width: 220px;
            font-size: 14px;
            font-weight: 400;
            min-width: 32px;
            border: 1px solid #0061e0 !important;
            background: #0061e0;
            color: #fff !important;
            text-align: start;
            padding: 0 12px !important;
            white-space: nowrap;
            height: 42px;
            border-radius: 12px;

            span {
              margin: 0 4px;
            }
          }
        }
      }
    }
  }

  //--------------------------------------------------------------------------------
  // CLEAN UL OL STYLE
  //--------------------------------------------------------------------------------
  .component-editor-container {
    ul {
      display: block;
      margin: inherit;
      line-height: inherit;
      font-size: inherit;

      counter-reset: inherit;
      list-style: inherit;
      padding: inherit;
      margin-bottom: inherit;

      ul {
        margin: inherit;
      }

      li {
        position: inherit;
        display: inherit;
        padding: inherit;
        margin: inherit;
        background: inherit;
        color: inherit;

        &:before {
          content: none;
        }
      }
    }
  }

  .medium-editor-insert-plugin {
    .medium-insert-buttons {
      .medium-insert-buttons-addons {
        direction: ltr;
        z-index: 100;
        margin: 12px !important;
        top: 0px; //-6px;
        left: 0px; //150px;
      }

      .medium-insert-buttons-show {
        left: 16px;
        transition: all 0.4s;

        color: #fff !important;
        border: 2px solid #0061e0 !important;
        background-color: #0061e0 !important;

        width: 48px !important;
        height: 48px !important;
        border-radius: 24px !important;

        span {
          display: inline-flex;
          align-items: center;
        }

        &.medium-insert-buttons-rotate {
          //   transform: rotate(45deg) translateY(70px) translateX(-63px)  !important;
          color: #333 !important;
          border: 2px solid #333 !important;
          background-color: #fff !important;
        }

        &:hover {
          transform: scale(1.6, 1.6);

          &.medium-insert-buttons-rotate {
            transform: scale(1.6, 1.6) rotate(45deg);
          }
        }
      }
    }
  }

  .medium-editor-insert-plugin .medium-insert-buttons button {
    color: #456 !important;
    border: 1px solid #456 !important;
  }
}

/*================================================
Start Underline gradient
==================================================*/
.s--article-editor-container {
  u {
    background-image: linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%);
    background-repeat: no-repeat;
    background-size: 100% 0.2em;
    background-position: 0 88%;
    transition: background-size 0.25s ease-in;
    text-decoration: none;

    &:hover {
      background-size: 100% 88%;
    }
  }
}

/*================================================
End Underline gradient
==================================================*/

//--------------------------------------------------------------------------------
// Embed frame correction:
//--------------------------------------------------------------------------------

.medium-insert-embed {
  iframe {
    width: 100%;
    //height: inherit; // Bad show iframe embed that has height!
  }
}

// Custom embed code:
p iframe {
  margin: auto;
  display: block;
}

//--------------------------------------------------------------------------------
// RTL SUPPORT
//--------------------------------------------------------------------------------

.for-rtl {
  &.s--article-editor-container {
    h6 {
      // note
      border-right: solid cadetblue medium;
      border-left: unset;
    }

    pre {
      border-right: solid #ffa000 medium;
      border-left: unset;
    }
  }
}

.medium-insert-embeds {
  @media only screen and (max-width: 600px) {
    min-width: 100% !important;
  }

  // By embed link:
  .medium-insert-embed {
    max-width: 1200px;

    .link-preview {
      // OLD! DEPRECATED AND REPLACE WITH .s--link-preview-...
      border-radius: 16px !important;

      .v-row,
      .row {
        .section-image {
          flex: unset !important;
          //  max-width: 220px !important;
          max-height: 220px;
          overflow: hidden;

          .section-text {
            font-size: 1rem;
          }
        }
      }
    }
  }

  &.medium-insert-embeds-left,
  &.medium-insert-embeds-right {
    // NEW
    .s--link-preview-card {
      .s--link-preview-row {
        flex-direction: column;
        .s--link-preview-main-image {
          display: block;
          padding: 0 !important;
          margin: 0 !important;
          .s--link-preview-image-container {
            min-height: 160px;
          }
        }
      }
    }
  }

  &.medium-insert-embeds-left {
    // OLD !DEPRECATED!
    .link-preview {
      .v-row,
      .row {
        display: block !important;

        /* .section-image {
          flex: unset !important;
          max-width: 200px !important;
        }*/

        .section-text {
          flex: unset !important;
          max-width: unset !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
        }
      }
    }
  }

  &.medium-insert-embeds-right {
    // OLD !DEPRECATED!
    .link-preview {
      .v-row,
      .row {
        display: block !important;

        /*  .section-image {
          flex: unset !important;
          max-width: 200px !important;
        }*/

        .section-text {
          flex: unset !important;
          max-width: unset !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
        }
      }
    }
  }
  // OLD !DEPRECATED!
  .link-preview {
    margin: 12px 0 24px 0 !important;
    position: relative;

    .v-row,
    .row {
      margin: 0 !important;
    }

    .preview-title {
      line-height: 1.7em;
      font-weight: bold;
    }

    .preview-description {
      font-size: 0.9em;
      line-height: 1.7em;
    }

    .main-image {
      border-radius: 12px;
      margin: 0;

      .v-image__image {
        width: 100%;
        height: 100%;
        position: absolute;
        left: 0;
        top: 0;
        background-size: cover;
      }
    }

    .preview-provider {
      font-size: 0.8rem;
      color: #777;
      margin: 4px;
      line-height: 1em;

      img {
        height: 16px !important;
        width: auto !important;
      }
    }
  }

  .link-preview-big {
    margin: 12px 0 24px 0 !important;
    position: relative;

    .v-row {
      margin: 0 !important;
    }

    .preview-title {
      line-height: 1.7em;
      font-weight: bold;
    }

    .preview-description {
      font-size: 0.9em;
      line-height: 1.7em;
    }

    .main-image {
      border-radius: 4px;
    }

    .preview-provider {
      font-size: 0.8rem;
      color: #777;
      margin: 4px;
      line-height: 1em;
    }
  }

  a {
    background: transparent !important;
    font-weight: 500;
    padding: 6px;
    color: #333 !important;
    font-size: 0.95em;

    &:hover {
      text-decoration: none;
      color: #000;
      font-weight: 600;

      &.preview-provider {
        background: linear-gradient(to right, #fafafa, #f4f4f4) !important;
      }
    }
  }

  .embed-video-view {
    overflow: hidden;
    position: relative;
    padding-top: 61%;

    iframe {
      //  height: 480px;
      // max-width: 772px;
      border: 0;
      height: 100%;
      left: 0;
      position: absolute;
      top: 0;
      width: 100%;
    }
  }

  .medium-insert-embed {
    twitter-widget {
      margin-right: auto !important;
      margin-left: auto !important;
    }

    blockquote {
      margin-right: auto !important;
      margin-left: auto !important;
    }
  }

  .embed-raw-html {
    text-align: start;
  }
}

// End: .medium-insert-embeds

.medium-insert-images-safe,
.medium-insert-images {
  margin-top: 2rem;
  margin-bottom: 2rem;

  &.medium-insert-images-mediumImage {
    max-width: 100%;
    width: max-content;
    // max-height: 400px;
    border-radius: 14px;
    //  border: rgb(204, 214, 221) solid 1px;
    overflow: hidden;
    cursor: pointer;
    position: relative;
    box-shadow: 0 0 50px 3px rgba(68, 68, 68, 0.22) !important;
    transition: all 0.4s;
    margin: 2rem auto 2rem auto;

    figure {
      max-width: 640px;
    }

    &:after {
      transform: scale(0);
      transition: all 0.4s;
      pointer-events: none;
      position: absolute;
      top: 12px;
      right: 12px;
      color: #fff;
      font-size: 16px;
      z-index: 2;
      font-family: "Font Awesome 7 Free";
      font-weight: 900;
      content: "\f065";
      padding: 6px;
      border-radius: 50%;
      width: 28px;
      height: 28px;
      background-color: #3d80b4;
      line-height: 16px;
    }

    &:hover {
      box-shadow: 0px 3px 20px 2px rgba(68, 68, 68, 0.22) !important;

      &:after {
        transform: scale(1);
      }
    }
  }

  figcaption {
    a {
      &:visited {
        color: #333 !important;
      }

      color: #333 !important;
      border-bottom-color: #333;
      pointer-events: all !important;

      &:hover {
        color: #fff !important;
        background: linear-gradient(to right, #0288d1, #3f51b5);
      }
    }
  }
}

.auto-justify {
  @media only screen and (max-width: 900px) {
    p {
      text-align: justify;
    }
    ol {
      text-align: justify;
    }
    ul {
      text-align: justify;
    }

  }
}

// Add style hover editable for component show setting dialog:
.can-edit-medium-insert {
  .hover-open-edit-dialog {
    position: relative;

    &:hover {
      &:after {
        position: absolute;
        left: 3%;
        top: 3%;
        width: 94%;
        height: 94%;
        content: "Edit now";
        color: #57595c;
        font-size: 10px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        background-image: linear-gradient(
          to top,
          rgba(207, 217, 223, 0.85) 0%,
          rgba(226, 235, 240, 0.89) 100%
        );
        //pointer-events: none;
        cursor: pointer;
        border-radius: 24px;
      }
    }
  }

  // Prevent click on embedded custom html in edit mode!
  .embed-raw-html {
    pointer-events: none;
    user-select: none;
  }
}

</style>

<style lang="scss" scoped>
.s--article-editor-container :deep(.s-article-flowchart-insert) {
  display: inline-flex; align-items: center; gap: 8px; width: 220px; min-height: 42px;
  padding: 0 12px !important; border: 1px solid #0061e0 !important; border-radius: 12px;
  background: #0061e0; color: #fff !important; font: inherit; font-size: 14px; line-height: 22px; text-align: start;
  .material-icons { font-size: 17px; }
  &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
}
.s-article-editor--workspace {
  font-family: inherit;
  .s-article-editor__title {
    font-family: inherit;
    font-size: 27px !important; // Legacy .h1 declares its size with !important.
    font-weight: 500 !important;
    line-height: 1.35;
    letter-spacing: 0;
    min-height: 38px !important;
    margin-bottom: 26px;
  }
  .s-article-editor__body {
    font-family: inherit;
    font-size: 17px;
    font-weight: 400;
    line-height: 1.8;
    :deep(p), :deep(ol), :deep(ul), :deep(li) { font-family: inherit; font-size: inherit; line-height: inherit; }
  }
  .drop-container {
    color: rgb(var(--v-theme-on-surface));
    background: var(--sd-modern-inset);
    border: 1px solid var(--sd-modern-border);
    p { margin: 8px 0 0; font-size: 13px; line-height: 20px; }
  }
}
.s-article-editor--product-workspace {
  $content-tools: '.medium-insert-buttons *, .medium-insert-images *, .medium-insert-embeds *, .medium-insert-embed *, .code-editor *, .images-compare *, .flip-book *, .image-overlay-canvas *';
  min-width: 0;
  font-family: inherit;
  color: rgb(var(--v-theme-on-surface));

  .s-article-editor__title-label {
    margin: 0 0 8px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 18px;
  }
  .s-article-editor__title {
    min-height: 55px !important;
    margin: 0 0 22px;
    padding-block-end: 18px;
    border-block-end: 1px solid var(--sd-modern-border);
    font-size: 26px !important;
    font-weight: 500 !important;
    line-height: 36px;
    letter-spacing: -.5px;
    overflow-wrap: anywhere;
  }
  .s-article-editor__body {
    min-width: 0;
    min-height: 70px !important;
    font-size: 15px;
    font-weight: 400;
    line-height: 26px;
    overflow-wrap: anywhere;
    :deep(p) { margin-block: 0 18px; }
    // Legacy article heading rules also declare their font size with !important.
    :deep(h2) { margin-block: 24px 10px; font-family: inherit; font-size: 18px !important; font-weight: 500; line-height: 27px; }
    :deep(h3) { margin-block: 22px 9px; font-family: inherit; font-size: 16px !important; font-weight: 500; line-height: 24px; }
    :deep(ul:not(:where(#{$content-tools}))), :deep(ol:not(:where(#{$content-tools}))) {
      margin-block: 0 18px;
      padding-inline: 22px 0;
    }
    :deep(ul:not(:where(#{$content-tools}))) { list-style: disc; }
    :deep(ol:not(:where(#{$content-tools}))) { list-style: decimal; }
    :deep(li:not(:where(#{$content-tools}))) {
      display: list-item;
      margin-block: 6px 0;
      padding-inline: 3px 0;
      color: inherit;
      &:before { content: none !important; }
    }
  }
  .review-style { padding-inline: 0 !important; }
  .s-article-editor__product-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px 15px;
    margin-block-start: 22px;
    padding-block-start: 14px;
    border-block-start: 1px solid var(--sd-modern-border);
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 18px;
  }

}
.s-article-editor {
  min-width: 0;
  .s-article-editor__body { position: relative; }
  // All article contexts share the native palette; keep its inline paragraph coordinates.
  .s-article-editor__body :deep(.medium-insert-buttons) {
    position: absolute !important;
    width: 100% !important;
    // Image controls sit at the image edge and open the native file chooser directly.
    &[data-active-addon="images"] { width: auto !important; }
  }
  .s-article-editor__body :deep(.medium-insert-buttons .medium-insert-buttons-show) {
    position: relative;
    inset: auto;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    width: max-content !important;
    max-width: 100%;
    min-height: 32px;
    height: auto !important;
    padding: 4px 6px !important;
    border: 0 !important;
    border-radius: 6px !important;
    background: transparent !important;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), .65)) !important;
    font-family: inherit;
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    text-align: start;
    transform: none !important;
    transition: none;
    &:hover { background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), .05)) !important; }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    > svg { flex: 0 0 20px; width: 20px; height: 20px; }
    > span { display: block; margin: 0; line-height: inherit; white-space: normal; }
  }
  .s-article-editor__body :deep(.medium-insert-buttons[data-active-addon="images"] .medium-insert-buttons-show) {
    width: 32px !important;
    height: 32px !important;
    padding: 0 !important;
    justify-content: center;
    gap: 0;
    > span { display: none; }
  }
  .s-article-editor__body :deep(.medium-insert-buttons-addons) {
    position: relative;
    inset: 0 auto auto 0;
    width: min(100%, 340px);
    max-width: 100%;
    margin: 8px 0 !important;
    padding: 6px !important;
    border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), .12));
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-family: inherit;
    direction: inherit;
    text-align: start;
    list-style: none;
    box-sizing: border-box;
    > li {
      display: block;
      margin: 0;
      padding: 0 !important;
      border-radius: 8px;
      background: transparent !important;
      &:before { content: none !important; }
    }
  }
  .s-article-editor__body :deep(.medium-insert-buttons .medium-insert-buttons-addons > li > button) {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100% !important;
    min-height: 42px;
    height: auto;
    padding: 10px 12px !important;
    border: 0 !important;
    border-radius: 8px;
    background: transparent !important;
    color: rgb(var(--v-theme-on-surface)) !important;
    font-family: inherit;
    font-size: 13px;
    font-weight: 400;
    line-height: 21px;
    white-space: normal;
    text-align: start;
    &:hover, &:focus-visible { background: var(--sd-modern-inset, rgba(var(--v-theme-on-surface), .05)) !important; }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
    > span { flex: 0 0 18px; width: 18px; margin: 0; font-size: 16px; text-align: center; }
  }
}
@media (max-width: 600px) {
  .s-article-editor--product-workspace {
    .s-article-editor__title { min-height: 53px !important; font-size: 24px !important; line-height: 34px; letter-spacing: -.3px; }
    .s-article-editor__body { font-size: 16px; line-height: 28px; }
  }
}
@media (max-width: 600px), (pointer: coarse) {
  .s-article-editor {
    .s-article-editor__body :deep(.medium-insert-buttons .medium-insert-buttons-show) { min-height: 44px; }
    .s-article-editor__body :deep(.medium-insert-buttons[data-active-addon="images"] .medium-insert-buttons-show) { width: 44px !important; height: 44px !important; }
    .s-article-editor__body :deep(.medium-insert-buttons .medium-insert-buttons-addons > li > button) { min-height: 44px; }
  }
}
.s-article-word-import {
  &.v-card { padding: 0; border-radius: 18px; }
  font-family: inherit;
  .s-article-word-import__header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 24px 24px 0;
    > .v-icon { margin-block-start: 2px; color: var(--sd-modern-muted); }
    > div { flex: 1; min-width: 0; }
    h2 { margin: 0 0 5px; font-size: 18px; font-weight: 500; line-height: 25px; }
    p { margin: 0; color: var(--sd-modern-muted); font-size: 13px; line-height: 20px; }
  }
  .s-article-word-import__body { padding: 22px 24px; }
  .s-article-word-import__drop {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 24px 16px;
    border: 1px dashed var(--sd-modern-border);
    border-radius: 12px;
    text-align: center;
    > .v-icon { color: var(--sd-modern-muted); }
    p { margin: 0; font-size: 13px; line-height: 20px; }
    small { color: var(--sd-modern-muted); font-size: 11px; line-height: 17px; }
  }
  .s-article-word-import__filename { margin: 12px 0 0; overflow-wrap: anywhere; font-size: 13px; line-height: 20px; }
  .s-article-word-import__notice {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    margin-block-start: 18px;
    padding: 14px;
    > .v-icon { flex-shrink: 0; margin-block-start: 1px; }
    strong { font-size: 12px; font-weight: 500; line-height: 19px; }
    p { margin: 5px 0 0; color: rgb(var(--v-theme-on-surface)); font-size: 12px; line-height: 19px; }
  }
  .s-article-word-import__status { margin: 12px 0 0; font-size: 12px; line-height: 19px; color: rgb(var(--v-theme-on-surface)); }
  .s-article-word-import__actions { justify-content: flex-end; gap: 8px; padding: 16px 24px; border-block-start: 1px solid var(--sd-modern-border); }
}
@media (max-width: 600px) {
  .s-article-word-import {
    .s-article-word-import__header { padding: 20px 18px 0; }
    .s-article-word-import__body { padding: 20px 18px; }
    .s-article-word-import__actions { padding: 16px 18px; flex-wrap: wrap; }
  }
}
</style>
