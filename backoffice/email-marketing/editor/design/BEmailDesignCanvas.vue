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
  <!-- The email as recipients get it. Click a part to edit it; drag blocks in or drag a block's label to reorder. -->
  <div
    class="b-email-canvas"
    :class="{ 'is-phone': phone, 'is-dragging': drop_index !== null }"
    :style="{ backgroundColor: theme.page }"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div
      class="b-email-canvas__doc"
      :class="{ 'is-phone': phone }"
      :style="{ maxWidth: (phone ? 375 : theme.width) + 'px', backgroundColor: theme.body }"
    >
      <!-- Phone preview opens like a mail app: sender, then subject. -->
      <div v-if="phone" class="b-email-canvas__inbox" aria-hidden="true">
        <div>
          <span class="b-email-canvas__avatar" :style="{ backgroundColor: theme.color1 }">{{
            (senderName || "?").charAt(0).toUpperCase()
          }}</span>
          <span
            ><strong>{{ senderName }}</strong
            ><small>{{ $t("email_builder.design.to_you") }}</small></span
          >
        </div>
        <p>{{ subject || $t("email_builder.design.no_subject") }}</p>
      </div>

      <!-- ━━━━━━━━━━ Header ━━━━━━━━━━ -->
      <div
        v-if="structure.header"
        class="b-email-canvas__part"
        :class="{ 'is-selected': selected === 'header' }"
        @click="select('header', $event)"
      >
        <b-email-canvas-header
          :header="structure.header"
          :theme="theme"
          :shop="shop"
          :editable="editable"
          :track-mode="trackMode"
          :phone="phone"
        />
        <button
          v-if="editable"
          type="button"
          class="b-email-canvas__edit"
          :aria-label="$t('email_builder.design.edit_header')"
          :title="$t('email_builder.design.edit_header')"
          @click.stop="$emit('select', 'header', true)"
        >
          <v-icon size="16" aria-hidden="true">edit</v-icon>
        </button>
      </div>

      <!-- ━━━━━━━━━━ Blocks ━━━━━━━━━━ -->
      <div ref="list" class="b-email-canvas__list">
        <template v-for="(section, index) in sections" :key="sectionKey(section, index)">
          <div
            v-if="editable"
            class="b-email-canvas__gap"
            :class="{ 'is-drop': drop_index === index }"
          >
            <span class="b-email-canvas__gap-line" />
            <v-menu content-class="text-start" location="bottom center">
              <template #activator="{ props }">
                <button v-bind="props" type="button" class="b-email-canvas__insert">
                  <v-icon size="14" aria-hidden="true">add</v-icon
                  >{{ $t("email_builder.design.insert_section") }}
                </button>
              </template>
              <v-list density="compact" class="text-start">
                <v-list-item
                  v-for="block in EMAIL_BLOCKS"
                  :key="block.key"
                  :prepend-icon="block.icon"
                  :title="$t(`email_builder.design.block.${block.key}`)"
                  @click="$emit('add', block.key, index)"
                />
              </v-list>
            </v-menu>
          </div>

          <div
            ref="blocks"
            class="b-email-canvas__part is-section"
            :class="{
              'is-selected': selected === section,
              'is-moving': moving_index === index,
            }"
            @click="select(section, $event)"
          >
            <div v-if="editable" class="b-email-canvas__bar">
              <span
                class="b-email-canvas__label"
                draggable="true"
                :title="$t('email_builder.design.drag_to_move')"
                @dragstart="onMoveStart($event, index)"
                @dragend="onDragEnd"
                ><v-icon size="15" aria-hidden="true">drag_indicator</v-icon
                >{{ $t(`email_builder.design.block.${blockKey(section)}`) }}</span
              >
              <span class="b-email-canvas__tools">
                <button
                  v-for="tool in tools(index)"
                  :key="tool.id"
                  type="button"
                  :disabled="tool.disabled"
                  :aria-label="tool.label"
                  :title="tool.label"
                  @click.stop="tool.run()"
                >
                  <v-icon size="16" aria-hidden="true">{{ tool.icon }}</v-icon>
                </button>
              </span>
            </div>
            <b-email-canvas-section
              :section="section"
              :theme="theme"
              :editable="editable"
              :track-mode="trackMode"
              :phone="phone"
              :products="products"
              :shop-socials="shopSocials"
            />
          </div>
        </template>

        <div
          v-if="editable && sections.length"
          class="b-email-canvas__gap is-last"
          :class="{ 'is-drop': drop_index === sections.length }"
        >
          <span class="b-email-canvas__gap-line" />
        </div>

        <div
          v-if="!sections.length"
          class="b-email-canvas__empty"
          :class="{ 'is-drop': drop_index === 0 }"
        >
          <v-icon size="26" aria-hidden="true">view_quilt</v-icon>
          <strong>{{ $t("email_builder.design.empty_title") }}</strong>
          <span>{{ $t("email_builder.design.empty_help") }}</span>
        </div>
      </div>

      <!-- ━━━━━━━━━━ Footer + legal row ━━━━━━━━━━ -->
      <div
        class="b-email-canvas__part"
        :class="{ 'is-selected': selected === 'footer' }"
        @click="hasFooter && select('footer', $event)"
      >
        <b-email-canvas-footer
          :footer="hasFooter ? structure.footer : null"
          :theme="theme"
          :shop="shop"
          :info="info"
          :phone="phone"
        />
        <button
          v-if="editable && hasFooter"
          type="button"
          class="b-email-canvas__edit"
          :aria-label="$t('email_builder.design.edit_footer')"
          :title="$t('email_builder.design.edit_footer')"
          @click.stop="$emit('select', 'footer', true)"
        >
          <v-icon size="16" aria-hidden="true">edit</v-icon>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailCanvasHeader from "./canvas/BEmailCanvasHeader.vue";
import BEmailCanvasSection from "./canvas/BEmailCanvasSection.vue";
import BEmailCanvasFooter from "./canvas/BEmailCanvasFooter.vue";
import { EMAIL_BLOCKS, EMAIL_DRAG_BLOCK, emailBlockKey, emailHasFooter } from "./EmailBlocks.ts";
import { emailTheme } from "./EmailCanvasStyle.ts";

const DRAG_MOVE = "application/x-selldone-email-move";

const sectionIds = new WeakMap<object, number>();
let sectionSeq = 0;

export default defineComponent({
  name: "BEmailDesignCanvas",
  components: { BEmailCanvasHeader, BEmailCanvasSection, BEmailCanvasFooter },
  props: {
    structure: { type: Object, required: true },
    shop: { type: Object, required: true },
    editable: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
    trackMode: { type: Boolean, default: false },
    // 'header' | 'footer' | a section object | null (email style)
    selected: { default: null },
    products: { type: Object, default: () => ({}) },
    shopSocials: { type: Array, default: () => [] },
    info: { type: Object, default: null },
    senderName: { type: String, default: "" },
    subject: { type: String, default: "" },
  },
  emits: ["select", "add", "move", "duplicate", "remove", "drop-file"],
  data() {
    return {
      EMAIL_BLOCKS,
      drop_index: null as number | null,
      moving_index: null as number | null,
    };
  },
  computed: {
    sections() {
      return Array.isArray(this.structure.sections) ? this.structure.sections : [];
    },
    theme() {
      return emailTheme(this.structure);
    },
    hasFooter() {
      return emailHasFooter(this.structure);
    },
  },
  methods: {
    blockKey(section) {
      return emailBlockKey(section);
    },
    // Stable keys keep each block's inline editors while blocks move.
    sectionKey(section, index) {
      if (!section || typeof section !== "object") return "i" + index;
      if (!sectionIds.has(section)) sectionIds.set(section, ++sectionSeq);
      return "s" + sectionIds.get(section);
    },
    select(target, event: MouseEvent) {
      // Typing in a text or using the bar must not re-select.
      if ((event?.target as HTMLElement)?.closest?.("button, a, input, .b-email-inline-bar")) return;
      this.$emit("select", target, false);
    },
    tools(index) {
      const last = this.sections.length - 1;
      return [
        { id: "up", icon: "arrow_upward", label: this.$t("email_builder.design.move_up"), disabled: index === 0, run: () => this.$emit("move", index, index - 1) },
        { id: "down", icon: "arrow_downward", label: this.$t("email_builder.design.move_down"), disabled: index === last, run: () => this.$emit("move", index, index + 2) },
        { id: "edit", icon: "tune", label: this.$t("email_builder.design.edit_section"), run: () => this.$emit("select", this.sections[index], true) },
        { id: "copy", icon: "content_copy", label: this.$t("email_builder.design.duplicate_section"), run: () => this.$emit("duplicate", index) },
        { id: "delete", icon: "delete_outline", label: this.$t("email_builder.design.delete_section"), run: () => this.$emit("remove", index) },
      ];
    },

    // ━━━━━━━━━━━━━━━━━━━━ Drag and drop ━━━━━━━━━━━━━━━━━━━━
    accepts(event: DragEvent) {
      const types = [...(event.dataTransfer?.types || [])];
      if (types.includes("Files")) return "file";
      if (!this.editable) return null;
      if (types.includes(EMAIL_DRAG_BLOCK)) return "block";
      if (types.includes(DRAG_MOVE)) return "move";
      return null;
    },
    /** Gap index under the pointer: 0 = before the first block, n = after the last. */
    gapAt(clientY: number) {
      const items = (this.$refs.blocks as HTMLElement[]) || [];
      const ordered = [...items].sort(
        (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top,
      );
      for (let i = 0; i < ordered.length; i++) {
        const r = ordered[i].getBoundingClientRect();
        if (clientY < r.top + r.height / 2) return i;
      }
      return ordered.length;
    },
    onMoveStart(event: DragEvent, index: number) {
      if (!this.editable || !event.dataTransfer) return;
      event.dataTransfer.setData(DRAG_MOVE, String(index));
      event.dataTransfer.setData("text/plain", "");
      event.dataTransfer.effectAllowed = "move";
      this.moving_index = index;
    },
    onDragOver(event: DragEvent) {
      const kind = this.accepts(event);
      if (!kind) return;
      event.preventDefault();
      if (event.dataTransfer)
        event.dataTransfer.dropEffect = kind === "move" ? "move" : "copy";
      this.drop_index = kind === "file" ? null : this.gapAt(event.clientY);
    },
    onDragLeave(event: DragEvent) {
      const next = event.relatedTarget as Node | null;
      if (!next || !this.$el.contains(next)) this.drop_index = null;
    },
    onDragEnd() {
      this.moving_index = null;
      this.drop_index = null;
    },
    onDrop(event: DragEvent) {
      const kind = this.accepts(event);
      if (!kind) return;
      event.preventDefault();
      const gap = this.drop_index ?? this.sections.length;
      this.onDragEnd();
      const data = event.dataTransfer!;
      if (kind === "file") {
        const file = data.files?.[0];
        if (file) this.$emit("drop-file", file);
      } else if (kind === "block") {
        this.$emit("add", data.getData(EMAIL_DRAG_BLOCK), gap);
      } else {
        const from = Number(data.getData(DRAG_MOVE));
        if (Number.isInteger(from)) this.$emit("move", from, gap);
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-canvas {
  padding: 28px 20px 22px;
  border-radius: 0 0 17px 17px;
  transition: background-color 0.2s ease;

  &__doc {
    position: relative;
    margin: 0 auto;
    box-shadow: 0 1px 3px rgba(22, 24, 29, 0.08);
    text-align: start;
    &.is-phone {
      border: 10px solid #22252b;
      border-radius: 34px;
      overflow: hidden;
      box-shadow: 0 8px 28px rgba(22, 24, 29, 0.18);
    }
  }

  &__inbox {
    padding: 14px 18px 12px;
    border-bottom: 1px solid rgba(22, 24, 29, 0.1);
    background: #fff;
    font: 400 13px/1.4 Inter, system-ui, sans-serif;
    color: #16181d;
    > div {
      display: flex;
      align-items: center;
      gap: 10px;
      > span:last-child {
        display: flex;
        flex-direction: column;
      }
    }
    small {
      color: #5e636e;
      font-size: 12px;
    }
    p {
      margin: 10px 0 0;
      font-weight: 600;
      font-size: 15px;
    }
  }
  &__avatar {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    color: #fff;
    font-weight: 600;
  }

  &__part {
    position: relative;
    &.is-section {
      cursor: pointer;
    }
    &:hover {
      outline: 1px dashed rgba(0, 97, 224, 0.45);
      outline-offset: -1px;
    }
    &.is-selected {
      outline: 2px solid #0061e0;
      outline-offset: -2px;
      z-index: 2;
    }
    &.is-moving {
      opacity: 0.4;
    }
    &:hover > .b-email-canvas__bar,
    &.is-selected > .b-email-canvas__bar,
    &:focus-within > .b-email-canvas__bar {
      opacity: 1;
      > * {
        pointer-events: auto;
      }
    }
  }

  &__bar {
    position: absolute;
    top: -17px;
    inset-inline: 14px;
    z-index: 4;
    display: flex;
    justify-content: space-between;
    align-items: center;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.12s ease;
    > * {
      pointer-events: none;
    }
  }

  &__label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 10px 0 6px;
    border-radius: 8px;
    background: #0061e0;
    color: #fff;
    font: 500 12px/1 Inter, system-ui, sans-serif;
    cursor: grab;
    user-select: none;
    &:active {
      cursor: grabbing;
    }
    .v-icon {
      color: #fff;
      opacity: 0.85;
    }
  }

  &__tools {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border-radius: 11px;
    background: #fff;
    border: 1px solid rgba(22, 24, 29, 0.1);
    box-shadow: 0 2px 8px rgba(22, 24, 29, 0.12);
    button {
      display: inline-grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: #16181d;
      cursor: pointer;
      &:hover:not(:disabled),
      &:focus-visible {
        background: rgba(22, 24, 29, 0.06);
      }
      &:disabled {
        opacity: 0.35;
        cursor: default;
      }
    }
  }

  &__edit {
    position: absolute;
    top: 12px;
    inset-inline-end: 12px;
    z-index: 3;
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid rgba(22, 24, 29, 0.14);
    border-radius: 9px;
    background: #fff;
    color: #16181d;
    cursor: pointer;
  }

  &__gap {
    position: relative;
    height: 0;
    z-index: 3;

    .b-email-canvas__gap-line {
      position: absolute;
      inset-inline: 0;
      top: -1px;
      border-top: 2px dashed rgba(0, 97, 224, 0.45);
      opacity: 0;
    }
    .b-email-canvas__insert {
      position: absolute;
      top: -16px;
      left: 50%;
      transform: translateX(-50%);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid rgba(0, 97, 224, 0.35);
      background: #fff;
      color: #0061e0;
      font: 500 12px/1 Inter, system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(22, 24, 29, 0.1);
      white-space: nowrap;
      opacity: 0;
      transition: opacity 0.12s ease;
      &:focus-visible {
        opacity: 1;
      }
    }
    &:first-child .b-email-canvas__insert {
      top: 4px;
    }
    &:hover,
    &:focus-within {
      .b-email-canvas__gap-line,
      .b-email-canvas__insert {
        opacity: 1;
      }
    }
    &.is-drop .b-email-canvas__gap-line {
      opacity: 1;
      border-top: 3px solid #0061e0;
    }
  }

  &__part.is-section:hover + .b-email-canvas__gap .b-email-canvas__insert,
  &__gap:has(+ .b-email-canvas__part.is-section:hover) .b-email-canvas__insert {
    opacity: 1;
  }
  &__part.is-section:hover + .b-email-canvas__gap .b-email-canvas__gap-line,
  &__gap:has(+ .b-email-canvas__part.is-section:hover) .b-email-canvas__gap-line {
    opacity: 1;
  }

  &.is-dragging &__insert {
    display: none;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    margin: 24px;
    padding: 36px 20px;
    border: 2px dashed rgba(22, 24, 29, 0.18);
    border-radius: 14px;
    color: #5e636e;
    font: 400 13px/1.5 Inter, system-ui, sans-serif;
    text-align: center;
    strong {
      color: #16181d;
      font-weight: 600;
    }
    &.is-drop {
      border-color: #0061e0;
      background: rgba(0, 97, 224, 0.05);
    }
  }
}
// Empty optional fields (labels, extra text) show their placeholder only on the selected block.
.b-email-canvas__part:not(.is-selected) :deep(.b-email-inline-wrap.is-optional:not(.is-focused):has(.is-empty)) {
  display: none;
}
</style>
