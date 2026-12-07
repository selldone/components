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
  <!-- Email header: brand gradient or photo, shop logo, title, subtitle and one button. -->
  <div class="b-email-head" :style="frameStyle">
    <div :style="{ textAlign: align }">
      <span v-if="header.show_logo" class="b-email-head__logo"
        ><img :src="shopIcon" alt=""
      /></span>
      <img
        v-if="safeUrl(header.image)"
        class="b-email-head__image"
        :src="header.image"
        alt=""
        :style="{ width: header.image_width || '50%', maxWidth: header.image_max_width || '100%' }"
      />
      <b-email-inline-text
        v-model="header.title"
        tag="h1"
        :editable="editable"
        :placeholder="$t('email_builder.design.placeholder.header_title')"
        :style="titleStyle"
      />
      <b-email-inline-text
        v-if="editable || header.sub_title"
        v-model="header.sub_title"
        tag="div"
        multiline
        :editable="editable"
        :placeholder="$t('email_builder.design.placeholder.header_subtitle')"
        :style="subStyle"
      />
      <div v-if="header.action" style="margin-top: 22px">
        <b-email-canvas-button
          :action="header.action"
          :theme="theme"
          :dark="dark"
          :editable="editable"
          :track-mode="trackMode"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailInlineText from "./BEmailInlineText.vue";
import BEmailCanvasButton from "./BEmailCanvasButton.vue";
import { emailAlign, emailInk } from "../EmailCanvasStyle.ts";

export default defineComponent({
  name: "BEmailCanvasHeader",
  components: { BEmailInlineText, BEmailCanvasButton },
  props: {
    header: { type: Object, required: true },
    theme: { type: Object, required: true },
    shop: { type: Object, required: true },
    editable: { type: Boolean, default: false },
    trackMode: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
  },
  computed: {
    // Old headers had no `dark` key and always used light text.
    dark() {
      return this.header.dark !== false;
    },
    ink() {
      return emailInk(this.theme, this.dark);
    },
    align() {
      return emailAlign(this.header.align);
    },
    shopIcon() {
      return window.CDN?.GET_SHOP_ICON?.(this.shop.id, 128) || "";
    },
    frameStyle() {
      const photo = this.safeUrl(this.header.bg_image);
      return {
        padding: this.phone ? "32px 20px" : "40px 36px",
        backgroundColor: this.theme.color1,
        backgroundImage: photo
          ? `url('${this.header.bg_image}')`
          : `linear-gradient(160deg, ${this.theme.color1} 0%, ${this.theme.color2} 100%)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        fontFamily: this.theme.fontText,
      };
    },
    titleStyle() {
      return {
        margin: this.header.show_logo ? "18px 0 0" : "0",
        font: `700 ${this.phone ? 25 : 30}px/1.2 ${this.theme.fontTitle}`,
        color: this.ink.title,
      };
    },
    subStyle() {
      return {
        margin: "12px 0 0",
        font: `400 15px/1.55 ${this.theme.fontText}`,
        color: this.dark ? "rgba(255,255,255,.88)" : this.ink.text,
      };
    },
  },
  methods: {
    safeUrl(url) {
      return typeof url === "string" && /^(https?:)?\/\//i.test(url.trim());
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-head {
  &__logo {
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #fff;
    overflow: hidden;
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
  &__image {
    display: block;
    height: auto;
    margin: 18px auto 0;
  }
}
</style>
