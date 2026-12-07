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
  <!-- A button in the email: caption typed in place; link, style and tracking live in the inspector. -->
  <!-- The email leaves out a button without text or link; the editor keeps it, marked. -->
  <span v-if="action && (editable || !omitted)" class="b-email-canvas-button">
    <span :style="buttonStyle" class="b-email-canvas-button__face" :class="{ 'is-omitted': omitted }">
      <b-email-inline-text
        :model-value="action.text || ''"
        tag="span"
        plain
        :editable="editable"
        :maxlength="255"
        :placeholder="$t('email_builder.design.placeholder.button')"
        @update:model-value="(v) => (action.text = v)"
      />
    </span>
    <span v-if="editable && unlinked" class="b-email-canvas-button__warn">
      <v-icon size="13" aria-hidden="true">link_off</v-icon>{{ $t("email_builder.design.button_no_link") }}
    </span>
    <span
      v-if="trackMode"
      class="b-email-canvas-button__track"
      :class="{ 'is-on': tracked }"
      >{{
        $t(
          tracked
            ? "email_builder.design.tracked"
            : "email_builder.design.not_tracked",
        )
      }}</span
    >
  </span>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailInlineText from "./BEmailInlineText.vue";
import { emailButtonStyle } from "../EmailCanvasStyle.ts";
import { emailPlainText } from "../EmailInlineHtml.ts";

export default defineComponent({
  name: "BEmailCanvasButton",
  components: { BEmailInlineText },
  props: {
    action: { type: Object, default: null },
    theme: { type: Object, required: true },
    dark: { type: Boolean, default: false },
    editable: { type: Boolean, default: false },
    trackMode: { type: Boolean, default: false },
    // Product buttons get their link from the product.
    derived: { type: Boolean, default: false },
  },
  computed: {
    // Same link rule as the server (EmailBuilderStyle::href).
    unlinked() {
      return !this.derived && !/^(https?:\/\/\S+|mailto:\S+|tel:\S+)$/i.test(String(this.action?.href || "").trim());
    },
    omitted() {
      return this.unlinked || !emailPlainText(this.action?.text).trim();
    },
    buttonStyle() {
      return emailButtonStyle(this.action, this.theme, this.dark);
    },
    tracked() {
      return !!this.action?.tracking && (this.derived || !!this.action?.href);
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-canvas-button {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  vertical-align: middle;

  &__face {
    box-sizing: border-box;
    max-width: 100%;
  }
  // Left out of the sent email until it has text and a link.
  &__face.is-omitted {
    opacity: 0.55;
    outline: 1px dashed currentColor;
    outline-offset: 3px;
  }

  &__warn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    background: #fff4e5;
    border: 1px solid #f0c27b;
    font: 500 11px/1 Inter, system-ui, sans-serif;
    color: #7a4a00;
    letter-spacing: 0;
    text-transform: none;
  }

  &__track {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    background: #fff;
    border: 1px solid rgba(22, 24, 29, 0.22);
    box-shadow: 0 1px 3px rgba(22, 24, 29, 0.1);
    font: 500 11px/1 Inter, system-ui, sans-serif;
    color: #16181d;
    letter-spacing: 0;
    text-transform: none;
    &::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #e8a317;
    }
    &.is-on::before {
      background: #2e9e5b;
    }
  }
}
</style>
