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
  <!-- Text typed straight into the email. Rich fields get a small format bar while focused. -->
  <component
    :is="tag"
    v-if="!editable"
    class="b-email-inline"
    v-html="safeValue"
  />
  <div
    v-else
    class="b-email-inline-wrap"
    :class="{ 'is-focused': focused }"
  >
    <div
      v-if="focused && !plain"
      class="b-email-inline-bar"
      role="toolbar"
      :aria-label="$t('email_builder.design.format_bar')"
      @mousedown.prevent
    >
      <template v-if="!linking">
        <button
          v-for="cmd in commands"
          :key="cmd.id"
          type="button"
          :title="$t(`email_builder.design.format_${cmd.id}`)"
          :aria-label="$t(`email_builder.design.format_${cmd.id}`)"
          @click="run(cmd.id)"
        >
          <v-icon size="16" aria-hidden="true">{{ cmd.icon }}</v-icon>
        </button>
      </template>
      <form v-else class="b-email-inline-bar__link" @submit.prevent="applyLink">
        <input
          ref="link_input"
          v-model="link_url"
          type="url"
          dir="ltr"
          placeholder="https://"
          :aria-label="$t('email_builder.design.format_link_url')"
          @keydown.esc.prevent="linking = false"
          @mousedown.stop
        />
        <button type="submit" :aria-label="$t('global.actions.apply')">
          <v-icon size="16" aria-hidden="true">check</v-icon>
        </button>
      </form>
    </div>
    <component
      :is="tag"
      ref="field"
      class="b-email-inline is-editable"
      :class="{ 'is-empty': empty }"
      contenteditable="true"
      :data-placeholder="placeholder"
      :aria-label="placeholder"
      role="textbox"
      :aria-multiline="multiline ? 'true' : 'false'"
      spellcheck="true"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
      @paste="onPaste"
      @keydown="onKeydown"
      @drop.prevent
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { emailInlineText, emailPlainText, sanitizeEmailInlineHtml } from "../EmailInlineHtml.ts";

export default defineComponent({
  name: "BEmailInlineText",
  props: {
    modelValue: { type: String, default: "" },
    tag: { type: String, default: "p" },
    editable: { type: Boolean, default: false },
    placeholder: { type: String, default: "" },
    // Plain text only (eyebrows, codes, captions): no markup, no format bar.
    plain: { type: Boolean, default: false },
    // Enter adds a line break; otherwise Enter just leaves the field.
    multiline: { type: Boolean, default: false },
    maxlength: { type: Number, default: 0 },
  },
  emits: ["update:modelValue", "focus"],
  data() {
    return {
      focused: false,
      empty: !emailInlineText(this.modelValue),
      linking: false,
      link_url: "",
      saved_range: null as Range | null,
      commands: [
        { id: "bold", icon: "format_bold" },
        { id: "italic", icon: "format_italic" },
        { id: "underline", icon: "format_underlined" },
        { id: "link", icon: "link" },
        { id: "clear", icon: "format_clear" },
      ],
    };
  },
  computed: {
    safeValue() {
      return this.plain
        ? this.escape(emailPlainText(this.modelValue))
        : sanitizeEmailInlineHtml(this.modelValue);
    },
  },
  watch: {
    // Outside changes (undo by discard, templates) refresh the field unless the user is typing in it.
    modelValue() {
      if (!this.focused) this.render();
    },
    editable() {
      this.$nextTick(() => this.render());
    },
  },
  mounted() {
    this.render();
  },
  methods: {
    escape(value) {
      return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    },
    render() {
      const el = this.$refs.field as HTMLElement | undefined;
      if (!el) return;
      const html = this.safeValue;
      if (el.innerHTML !== html) el.innerHTML = html;
      this.empty = !emailInlineText(html);
    },
    read(): string {
      const el = this.$refs.field as HTMLElement;
      if (!el) return "";
      let value = this.plain
        ? (el.innerText || "").replace(/\s+/g, " ").trim()
        : sanitizeEmailInlineHtml(el.innerHTML);
      if (this.plain && this.maxlength) value = value.slice(0, this.maxlength);
      if (!emailInlineText(value)) value = "";
      return value;
    },
    onInput() {
      const value = this.read();
      this.empty = !emailInlineText(value);
      if (value !== (this.modelValue || "")) this.$emit("update:modelValue", value);
    },
    onFocus() {
      this.focused = true;
      this.$emit("focus");
    },
    onBlur() {
      if (this.linking) return;
      this.focused = false;
      this.onInput();
      this.render();
    },
    onKeydown(event: KeyboardEvent) {
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (this.multiline && !this.plain) document.execCommand("insertLineBreak");
      else (event.target as HTMLElement).blur();
    },
    onPaste(event: ClipboardEvent) {
      event.preventDefault();
      const data = event.clipboardData;
      if (!data) return;
      const html = data.getData("text/html");
      if (!this.plain && html) {
        document.execCommand("insertHTML", false, sanitizeEmailInlineHtml(html));
      } else {
        const text = data.getData("text/plain").replace(/\r?\n/g, this.multiline && !this.plain ? "\n" : " ");
        if (this.multiline && !this.plain) {
          text.split("\n").forEach((line, i) => {
            if (i) document.execCommand("insertLineBreak");
            if (line) document.execCommand("insertText", false, line);
          });
        } else document.execCommand("insertText", false, text);
      }
      this.onInput();
    },
    run(id: string) {
      if (id === "link") return this.startLink();
      if (id === "clear") document.execCommand("removeFormat");
      else document.execCommand(id);
      this.onInput();
    },
    startLink() {
      const selection = window.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) return;
      this.saved_range = selection.getRangeAt(0).cloneRange();
      const anchor = (selection.anchorNode?.parentElement as HTMLElement)?.closest?.("a");
      this.link_url = anchor?.getAttribute("href") || "";
      this.linking = true;
      this.$nextTick(() => (this.$refs.link_input as HTMLInputElement)?.focus());
    },
    applyLink() {
      const field = this.$refs.field as HTMLElement;
      const url = this.link_url.trim();
      this.linking = false;
      field?.focus();
      const selection = window.getSelection();
      if (this.saved_range && selection) {
        selection.removeAllRanges();
        selection.addRange(this.saved_range);
      }
      if (!url) document.execCommand("unlink");
      else if (/^(https?:|mailto:|tel:)/i.test(url)) document.execCommand("createLink", false, url);
      this.saved_range = null;
      this.onInput();
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-inline {
  overflow-wrap: anywhere;
  &.is-editable {
    outline: none;
    border-radius: 4px;
    cursor: text;
    min-width: 2ch;
    transition: box-shadow 0.12s ease;
    &:hover {
      box-shadow: 0 0 0 1px rgba(0, 97, 224, 0.35);
    }
    &:focus {
      box-shadow: 0 0 0 2px rgba(0, 97, 224, 0.55);
    }
    &.is-empty::before {
      content: attr(data-placeholder);
      opacity: 0.42;
      pointer-events: none;
    }
  }
}

.b-email-inline-wrap {
  position: relative;
}

.b-email-inline-bar {
  position: absolute;
  bottom: calc(100% + 6px);
  inset-inline-start: 0;
  z-index: 6;
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: #16181d;
  box-shadow: 0 4px 14px rgba(22, 24, 29, 0.22);

  button {
    display: inline-grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #fff;
    cursor: pointer;
    &:hover,
    &:focus-visible {
      background: rgba(255, 255, 255, 0.16);
    }
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    input {
      width: 220px;
      height: 30px;
      padding: 0 8px;
      border: 0;
      border-radius: 7px;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      font: 400 13px/1 inherit;
      outline: none;
    }
  }
}
</style>
