<!--
  - Copyright (c) 2026. Selldone® Business OS™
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
  <!-- Campaign Design tab: blocks · the email · options of the selected part. -->
  <div class="b-email-designer" @keydown.esc="select(null)">
    <b-email-design-blocks
      class="b-email-designer__blocks"
      :shop="shop"
      :email="email"
      :disabled="!editable"
      :has-header="!!structure.header"
      :has-footer="hasFooter"
      @update:has-header="setHeader"
      @update:has-footer="setFooter"
      @add="(key) => addBlock(key)"
      @apply-template="(id) => $emit('apply-template', id)"
      @use-design="(id) => $emit('use-design', id)"
      @insert-tag="(tag) => $emit('insert-tag', tag)"
    />

    <section class="sd-modern-widget b-email-designer__stage" :aria-label="t('canvas')">
      <div class="b-email-designer__toolbar">
        <v-btn-toggle
          v-model="device"
          class="sd-modern-segmented"
          :aria-label="$t('email_builder.workspace.preview_device')"
          mandatory
          ><v-btn value="desktop" prepend-icon="desktop_windows">{{
            $t("email_builder.workspace.preview_desktop")
          }}</v-btn
          ><v-btn value="phone" prepend-icon="smartphone">{{
            $t("email_builder.workspace.preview_phone")
          }}</v-btn></v-btn-toggle
        >
        <span class="b-email-designer__width">{{
          device === "phone" ? t("width_phone") : t("width_desktop", { width: $n(width) + " px" })
        }}</span>
        <span class="b-email-designer__space" />
        <v-checkbox
          v-model="track_mode"
          class="b-email-designer__track"
          :label="t('show_tracking')"
          color="primary"
          density="compact"
          hide-details
        />
        <v-btn
          class="sd-modern-button sd-modern-button--inline"
          variant="text"
          color="primary"
          prepend-icon="palette"
          :disabled="!editable"
          @click="select(null, true)"
          >{{ t("email_style") }}</v-btn
        >
        <slot name="toolbar" />
      </div>

      <div class="b-email-designer__scroll">
        <b-email-design-canvas
          :structure="structure"
          :shop="shop"
          :editable="editable"
          :phone="device === 'phone'"
          :track-mode="track_mode"
          :selected="selected"
          :products="products"
          :shop-socials="shop.socials || []"
          :info="shop.info || {}"
          :sender-name="senderName"
          :subject="subject"
          @select="select"
          @add="addBlock"
          @move="moveBlock"
          @duplicate="duplicate"
          @remove="remove"
          @drop-file="(file) => $emit('drop-file', file)"
        />

        <!-- The send job adds each recipient's own unsubscribe link. -->
        <p class="b-email-designer__lock">
          <v-icon size="14" aria-hidden="true">lock_outline</v-icon>{{ t("unsubscribe_lock") }}
        </p>
      </div>
    </section>

    <b-email-design-inspector
      v-if="wide"
      class="b-email-designer__inspector"
      :target="selected"
      :structure="structure"
      :shop="shop"
      :email="email"
      :disabled="!editable"
      :products="products"
      @close="select(null)"
      @cache="cacheProducts"
    />

    <!-- Narrow screens: the same options slide in from the side. -->
    <v-navigation-drawer
      v-if="!wide && drawer"
      v-model="drawer"
      class="b-email-designer__drawer"
      location="end"
      :scrim="false"
      :width="Math.min(380, $vuetify.display.width)"
      temporary
    >
      <b-email-design-inspector
        :target="selected"
        :structure="structure"
        :shop="shop"
        :email="email"
        :disabled="!editable"
        :products="products"
        closable
        @close="drawer = false"
        @cache="cacheProducts"
      />
    </v-navigation-drawer>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailDesignBlocks from "./BEmailDesignBlocks.vue";
import BEmailDesignCanvas from "./BEmailDesignCanvas.vue";
import BEmailDesignInspector from "./BEmailDesignInspector.vue";
import {
  EMAIL_LIMITS,
  createEmailBlock,
  createEmailFooter,
  createEmailHeader,
  emailHasFooter,
  emailProductIds,
} from "./EmailBlocks.ts";
import { emailWidth } from "./EmailCanvasStyle.ts";

export default defineComponent({
  name: "BEmailDesigner",
  components: { BEmailDesignBlocks, BEmailDesignCanvas, BEmailDesignInspector },
  props: {
    // Edited in place; the editor saves it with the campaign.
    structure: { type: Object, required: true },
    shop: { type: Object, required: true },
    email: { type: Object, default: null },
    editable: { type: Boolean, default: false },
    senderName: { type: String, default: "" },
    subject: { type: String, default: "" },
  },
  emits: ["drop-file", "apply-template", "use-design", "insert-tag"],
  data() {
    return {
      device: "desktop",
      track_mode: false,
      // 'header' | 'footer' | a section | null (email style)
      selected: null as any,
      drawer: false,
      // id → { id, title, icon, price, currency, quantity }
      products: {} as Record<string, any>,
      products_seq: 0,
    };
  },
  computed: {
    // Wide screens keep the options beside the email.
    wide() {
      return this.$vuetify.display.width >= 1280;
    },
    width() {
      return emailWidth(this.structure.max_width);
    },
    hasFooter() {
      return emailHasFooter(this.structure);
    },
    productIdsKey() {
      return emailProductIds(this.structure).join(",");
    },
  },
  watch: {
    productIdsKey: { handler: "loadProducts", immediate: true },
    // A replaced design (template, import, reuse) drops a stale selection.
    structure() {
      this.select(null);
    },
    "structure.sections.length"() {
      if (this.selected && typeof this.selected === "object" && !this.structure.sections.includes(this.selected))
        this.select(null);
    },
    editable(editable) {
      if (!editable) this.select(null);
    },
  },
  methods: {
    t(key, params = {}) {
      return this.$t(`email_builder.design.${key}`, params);
    },
    select(target, open = false) {
      if (target === "header" && !this.structure.header) target = null;
      if (target === "footer" && !this.hasFooter) target = null;
      this.selected = target;
      if (!this.wide) this.drawer = open && this.editable;
    },
    sections() {
      if (!Array.isArray(this.structure.sections)) this.structure.sections = [];
      return this.structure.sections;
    },

    // ━━━━━━━━━━━━━━━━━━━━ Blocks ━━━━━━━━━━━━━━━━━━━━
    /** Adds at a gap (drag/drop or Insert), else after the selected block, else at the end. */
    addBlock(key: string, gap: number | null = null) {
      if (!this.editable) return;
      const list = this.sections();
      if (list.length >= EMAIL_LIMITS.sections) return;
      const block = createEmailBlock(key, (k) => this.t(k));
      if (!block) return;
      let at = gap;
      if (at === null || at === undefined) {
        const i = typeof this.selected === "object" && this.selected ? list.indexOf(this.selected) : -1;
        at = i >= 0 ? i + 1 : list.length;
      }
      list.splice(Math.max(0, Math.min(at, list.length)), 0, block);
      this.$nextTick(() => this.reveal(block));
    },
    /** Selects a new block and scrolls it into view. */
    reveal(block) {
      this.select(block, true);
      this.$nextTick(() =>
        this.$el?.querySelector?.(".b-email-canvas__part.is-selected")?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }),
      );
    },
    /** Moves a block to a gap index (0 = top, n = after the last). */
    moveBlock(from: number, gap: number) {
      if (!this.editable) return;
      const list = this.sections();
      if (from < 0 || from >= list.length) return;
      const to = gap > from ? gap - 1 : gap;
      if (to === from || to < 0 || to >= list.length) return;
      const [block] = list.splice(from, 1);
      list.splice(to, 0, block);
    },
    duplicate(index: number) {
      if (!this.editable) return;
      const list = this.sections();
      if (!list[index] || list.length >= EMAIL_LIMITS.sections) return;
      const copy = JSON.parse(JSON.stringify(list[index]));
      list.splice(index + 1, 0, copy);
      this.$nextTick(() => this.reveal(copy));
    },
    remove(index: number) {
      if (!this.editable) return;
      const list = this.sections();
      if (!list[index]) return;
      if (this.selected === list[index]) this.select(null);
      list.splice(index, 1);
    },
    setHeader(on: boolean) {
      if (!this.editable || on === !!this.structure.header) return;
      this.structure.header = on ? createEmailHeader((k) => this.t(k)) : null;
      this.$nextTick(() => this.select(on ? "header" : null, on));
    },
    setFooter(on: boolean) {
      if (!this.editable || on === this.hasFooter) return;
      this.structure.footer = on ? createEmailFooter() : null;
      this.$nextTick(() => this.select(on ? "footer" : null, on));
    },

    // ━━━━━━━━━━━━━━━━━━━━ Product names, images and prices ━━━━━━━━━━━━━━━━━━━━
    cacheProducts(list: any[]) {
      const next = { ...this.products };
      for (const product of list || []) if (product?.id) next[product.id] = { ...next[product.id], ...product };
      this.products = next;
    },
    async loadProducts() {
      const ids = emailProductIds(this.structure).filter((id) => !this.products[id]);
      if (!ids.length || !this.shop?.id) return;
      const seq = ++this.products_seq;
      try {
        const { data } = await axios.get(window.API.GET_ALL_MY_PRODUCTS_LIST_BY_PARAMS(this.shop.id), {
          params: { params: ["title", "icon", "price", "currency", "quantity"], list: ids },
        });
        if (seq === this.products_seq && !data.error) this.cacheProducts(data.products);
      } catch (e) {
        // The canvas shows a placeholder card for products it cannot read.
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-designer {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px;

  &__blocks {
    flex: 1 1 248px;
    max-width: 100%;
    min-width: 0;
  }
  &__stage.sd-modern-widget {
    flex: 1 1 560px;
    min-width: 0;
    padding: 0;
    overflow: hidden;
  }
  &__inspector {
    flex: 0 0 316px;
    min-width: 0;
  }
  @media (min-width: 1100px) {
    &__blocks {
      flex: 0 0 248px;
    }
  }
  // Wide screens: three full-height columns that scroll on their own, so the blocks
  // and the options stay beside the part being edited (the page card clips sticky).
  @media (min-width: 1280px) {
    flex-wrap: nowrap;
    align-items: stretch;
    height: calc(100vh - 88px);
    min-height: 560px;
    &__blocks,
    &__inspector {
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    &__stage.sd-modern-widget {
      display: flex;
      flex-direction: column;
    }
    &__scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    padding: 12px 14px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__width {
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
    font-variant-numeric: tabular-nums;
  }
  &__space {
    flex: 1;
  }
  &__track {
    flex: 0 0 auto;
    :deep(.v-label) {
      font-size: 13px;
      opacity: 1;
    }
  }
  &__lock {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 0;
    padding: 10px 16px 14px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
}
.b-email-designer__drawer :deep(.b-email-design-inspector) {
  border: 0;
  border-radius: 0;
  box-shadow: none;
  min-height: 100%;
}
</style>
