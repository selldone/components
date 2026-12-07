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
  <!-- One email block as recipients will see it; text is typed in place when editable. -->
  <div class="b-email-block" :style="frameStyle">
    <div v-if="section.type === 'spacer'" :style="{ height: spacerHeight + 'px' }" />

    <div v-else :style="innerStyle">
      <!-- ━━━━━━━━━━ Divider ━━━━━━━━━━ -->
      <div v-if="section.type === 'divider'" :style="{ textAlign: align }">
        <span
          :style="{
            display: 'inline-block',
            width: (section.width || 100) + '%',
            borderTop: `${dividerThickness}px solid ${dividerColor}`,
            verticalAlign: 'middle',
          }"
        />
      </div>

      <!-- ━━━━━━━━━━ Text ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'text'" :style="{ textAlign: align }">
        <b-email-inline-text
          v-if="editable || section.span"
          v-model="section.span"
          tag="div"
          plain
          :editable="editable"
          :placeholder="ph('eyebrow')" class="is-optional"
          :style="eyebrowStyle"
        />
        <b-email-inline-text
          v-model="section.title"
          tag="h2"
          :editable="editable"
          :placeholder="ph('title')"
          :style="titleStyle"
        />
        <b-email-inline-text
          v-model="section.text"
          tag="div"
          multiline
          :editable="editable"
          :placeholder="ph('text')"
          :style="bodyStyle"
        />
        <div v-if="section.action" :style="buttonRow">
          <b-email-canvas-button v-bind="buttonProps(section.action)" />
        </div>
      </div>

      <!-- ━━━━━━━━━━ Image / video ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'image'" :style="{ textAlign: align }">
        <b-email-inline-text
          v-if="section.span"
          v-model="section.span"
          tag="div"
          plain
          :editable="editable"
          :placeholder="ph('eyebrow')" class="is-optional"
          :style="eyebrowStyle"
        />
        <div
          class="b-email-block__media"
          :style="{
            maxWidth: section.full_width ? '100%' : section.image_max_width || '100%',
            margin: align === 'center' ? '0 auto' : align === 'end' ? '0 0 0 auto' : '0',
          }"
        >
          <img
            v-if="safeUrl(section.image)"
            :src="section.image"
            :alt="section.alt || ''"
            :style="{ borderRadius: section.full_width ? '0' : '12px' }"
          />
          <div v-else-if="editable" class="b-email-block__empty">
            <v-icon size="26" aria-hidden="true">{{ video ? "smart_display" : "image" }}</v-icon>
            <span>{{ $t("email_builder.design.placeholder.image") }}</span>
          </div>
          <span v-if="video && safeUrl(section.image)" class="b-email-block__play" aria-hidden="true">▶</span>
        </div>
        <b-email-inline-text
          v-if="editable || section.title"
          v-model="section.title"
          tag="h2"
          :editable="editable"
          :placeholder="ph('title_optional')" class="is-optional"
          :style="[titleStyle, { marginTop: '18px' }]"
        />
        <b-email-inline-text
          v-if="editable || section.message"
          v-model="section.message"
          tag="div"
          multiline
          :editable="editable"
          :placeholder="ph('text_optional')" class="is-optional"
          :style="bodyStyle"
        />
        <div v-if="section.action" :style="buttonRow">
          <b-email-canvas-button v-bind="buttonProps(section.action)" />
        </div>
      </div>

      <!-- ━━━━━━━━━━ Button ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'button'" :style="{ textAlign: align }">
        <b-email-canvas-button v-bind="buttonProps(section.action)" />
      </div>

      <!-- ━━━━━━━━━━ Product ━━━━━━━━━━ -->
      <div
        v-else-if="section.type === 'product'"
        class="b-email-block__split"
        :class="{ 'is-reverse': section.reverse, 'is-phone': phone }"
      >
        <div class="b-email-block__tile is-large">
          <img
            v-if="section.product"
            :src="productImage(section.product, 512)"
            :alt="productTitle(section.product)"
          />
          <div v-else class="b-email-block__empty">
            <v-icon size="26" aria-hidden="true">inventory_2</v-icon>
            <span v-if="editable">{{ $t("email_builder.design.placeholder.product") }}</span>
          </div>
        </div>
        <div :style="{ textAlign: align, minWidth: 0 }">
          <b-email-inline-text
            v-if="editable || section.span"
            v-model="section.span"
            tag="div"
            plain
            :editable="editable"
            :placeholder="ph('eyebrow')" class="is-optional"
            :style="eyebrowStyle"
          />
          <b-email-inline-text
            v-model="section.title"
            tag="h2"
            :editable="editable"
            :placeholder="productTitle(section.product) || ph('product_name')"
            :style="[titleStyle, { fontSize: '22px' }]"
          />
          <p v-if="section.show_price && productPrice(section.product)" :style="priceStyle">
            {{ productPrice(section.product) }}
          </p>
          <b-email-inline-text
            v-model="section.message"
            tag="div"
            multiline
            :editable="editable"
            :placeholder="ph('product_message')"
            :style="[bodyStyle, { marginTop: '10px' }]"
          />
          <div v-if="section.action" :style="buttonRow">
            <b-email-canvas-button v-bind="buttonProps(section.action, true)" />
          </div>
        </div>
      </div>

      <!-- ━━━━━━━━━━ Products grid ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'products'" :style="{ textAlign: align }">
        <b-email-inline-text
          v-if="editable || section.title"
          v-model="section.title"
          tag="h2"
          :editable="editable"
          :placeholder="ph('title_optional')" class="is-optional"
          :style="[titleStyle, { marginBottom: '16px' }]"
        />
        <div
          class="b-email-block__grid"
          :style="{ '--cols': phone ? 1 : section.columns === 3 ? 3 : 2 }"
        >
          <div v-for="id in gridIds" :key="id" class="b-email-block__card">
            <div class="b-email-block__tile">
              <img :src="productImage(id, 256)" :alt="productTitle(id)" />
            </div>
            <p :style="cardNameStyle">{{ productTitle(id) || "…" }}</p>
            <p v-if="section.show_price !== false && productPrice(id)" :style="cardPriceStyle">
              {{ productPrice(id) }}
            </p>
            <div v-if="section.action" style="margin-top: 12px">
              <b-email-canvas-button v-bind="buttonProps(section.action, true)" />
            </div>
          </div>
          <div v-if="!gridIds.length" class="b-email-block__empty is-wide">
            <v-icon size="26" aria-hidden="true">grid_view</v-icon>
            <span v-if="editable">{{ $t("email_builder.design.placeholder.products") }}</span>
          </div>
        </div>
      </div>

      <!-- ━━━━━━━━━━ Two / three columns ━━━━━━━━━━ -->
      <div
        v-else-if="section.type === 'two-columns' || section.type === 'three-columns'"
        class="b-email-block__columns"
        :style="{ '--cols': phone ? 1 : columns.length }"
      >
        <div
          v-for="(column, i) in columns"
          :key="i"
          :style="{ textAlign: alignOf(column.align), minWidth: 0 }"
        >
          <div
            :class="
              section.image_style === 'cover' ? 'b-email-block__tile is-cover' : 'b-email-block__icon'
            "
          >
            <img v-if="safeUrl(column.image)" :src="column.image" alt="" />
            <div v-else-if="editable" class="b-email-block__empty">
              <v-icon size="22" aria-hidden="true">image</v-icon>
            </div>
          </div>
          <b-email-inline-text
            v-model="column.title"
            tag="h3"
            :editable="editable"
            :placeholder="ph('column_title')"
            :style="columnTitleStyle"
          />
          <b-email-inline-text
            v-model="column.html"
            tag="div"
            multiline
            :editable="editable"
            :placeholder="ph('column_text')"
            :style="[bodyStyle, { fontSize: '14px' }]"
          />
          <div v-if="column.action" style="margin-top: 16px">
            <b-email-canvas-button v-bind="buttonProps(column.action)" />
          </div>
        </div>
      </div>

      <!-- ━━━━━━━━━━ Coupon ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'coupon'" :style="{ textAlign: align }">
        <b-email-inline-text
          v-model="section.title"
          tag="h2"
          :editable="editable"
          :placeholder="ph('coupon_title')"
          :style="titleStyle"
        />
        <b-email-inline-text
          v-if="editable || section.message"
          v-model="section.message"
          tag="div"
          multiline
          :editable="editable"
          :placeholder="ph('text_optional')" class="is-optional"
          :style="bodyStyle"
        />
        <div class="b-email-block__coupon" :style="couponBoxStyle">
          <b-email-inline-text
            v-model="section.code"
            tag="div"
            plain
            :maxlength="40"
            :editable="editable"
            :placeholder="ph('coupon_code')"
            :style="couponCodeStyle"
          />
          <b-email-inline-text
            v-if="editable || section.expires"
            v-model="section.expires"
            tag="div"
            plain
            :maxlength="80"
            :editable="editable"
            :placeholder="ph('coupon_expires')"
            :style="[bodyStyle, { fontSize: '12px', marginTop: '8px' }]"
          />
        </div>
        <div v-if="section.action" :style="buttonRow">
          <b-email-canvas-button v-bind="buttonProps(section.action)" />
        </div>
      </div>

      <!-- ━━━━━━━━━━ Social ━━━━━━━━━━ -->
      <div v-else-if="section.type === 'social'" :style="{ textAlign: align }">
        <b-email-inline-text
          v-if="editable || section.title"
          v-model="section.title"
          tag="div"
          plain
          :editable="editable"
          :placeholder="ph('social_title')" class="is-optional"
          :style="[bodyStyle, { fontSize: '13px', margin: '0 0 10px' }]"
        />
        <div v-if="socialLinks.length" class="b-email-block__social">
          <template v-for="(link, i) in socialLinks" :key="i">
            <span v-if="section.style === 'text' && i" :style="{ color: ink.text }"> · </span>
            <span :style="section.style === 'text' ? socialTextStyle : socialPillStyle">{{
              socialLabel(link.network)
            }}</span>
          </template>
        </div>
        <p v-else-if="editable" class="b-email-block__note">
          {{
            $t(
              section.source === "custom"
                ? "email_builder.design.placeholder.social_custom"
                : "email_builder.design.placeholder.social_shop",
            )
          }}
        </p>
      </div>

      <!-- Old campaigns may carry extra buttons in `actions`; recipients still get them. -->
      <div
        v-if="legacyActions.length"
        class="b-email-block__legacy"
        :style="[buttonRow, { justifyContent: flexAlign }]"
      >
        <b-email-canvas-button
          v-for="(action, i) in legacyActions"
          :key="i"
          v-bind="buttonProps(action)"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailInlineText from "./BEmailInlineText.vue";
import BEmailCanvasButton from "./BEmailCanvasButton.vue";
import { emailAlign, emailColor, emailInk, emailSectionPadding } from "../EmailCanvasStyle.ts";
import { emailImageIsVideo } from "../EmailBlocks.ts";

export default defineComponent({
  name: "BEmailCanvasSection",
  components: {
    BEmailInlineText,
    BEmailCanvasButton
  },
  props: {
    section: { type: Object, required: true },
    theme: { type: Object, required: true },
    editable: { type: Boolean, default: false },
    trackMode: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
    // id → {title, price, currency} for product and products blocks
    products: { type: Object, default: () => ({}) },
    // The shop's active social links (Settings › Social networks)
    shopSocials: { type: Array, default: () => [] },
  },
  computed: {
    dark() {
      return !!this.section.dark;
    },
    ink() {
      return emailInk(this.theme, this.dark);
    },
    align() {
      return emailAlign(this.section.align);
    },
    flexAlign() {
      return { start: "flex-start", center: "center", end: "flex-end" }[this.align];
    },
    video() {
      return emailImageIsVideo(this.section);
    },
    frameStyle() {
      const bg = emailColor(this.section.bg_color, null);
      return {
        backgroundColor: bg && bg !== "transparent" ? bg : null,
        backgroundImage: this.safeUrl(this.section.bg_image) ? `url('${this.section.bg_image}')` : null,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    },
    innerStyle() {
      const full = this.section.type === "image" && this.section.full_width;
      const padding = emailSectionPadding(this.section, this.phone);
      return {
        padding: full ? padding.replace(/ \d+px$/, " 0") : padding,
        fontFamily: this.theme.fontText,
        color: this.ink.text,
      };
    },
    spacerHeight() {
      const n = Number(this.section.height);
      return Number.isFinite(n) ? Math.min(120, Math.max(8, n)) : 32;
    },
    dividerColor() {
      return emailColor(this.section.color, "#E3E5E9");
    },
    dividerThickness() {
      const n = Number(this.section.thickness);
      return Number.isFinite(n) ? Math.min(4, Math.max(1, n)) : 1;
    },
    eyebrowStyle() {
      return {
        margin: "0 0 10px",
        font: `600 11px/1.4 ${this.theme.fontText}`,
        letterSpacing: "1.4px",
        textTransform: "uppercase",
        color: this.ink.eyebrow,
      };
    },
    titleStyle() {
      return {
        margin: "0 0 10px",
        font: `700 24px/1.25 ${this.theme.fontTitle}`,
        color: this.ink.title,
      };
    },
    columnTitleStyle() {
      return {
        margin: "14px 0 6px",
        font: `700 18px/1.3 ${this.theme.fontTitle}`,
        color: this.ink.title,
      };
    },
    bodyStyle() {
      return {
        margin: "0",
        font: `400 15px/1.6 ${this.theme.fontText}`,
        color: this.ink.text,
      };
    },
    priceStyle() {
      return { margin: "6px 0 0", font: `600 16px/1.4 ${this.theme.fontText}`, color: this.ink.title };
    },
    cardNameStyle() {
      return { margin: "10px 0 0", font: `600 15px/1.35 ${this.theme.fontTitle}`, color: this.ink.title };
    },
    cardPriceStyle() {
      return { margin: "4px 0 0", font: `400 14px/1.4 ${this.theme.fontText}`, color: this.ink.text };
    },
    buttonRow() {
      return { marginTop: "20px" };
    },
    couponBoxStyle() {
      return {
        border: `2px dashed ${this.dark ? "rgba(255,255,255,.6)" : this.theme.color1}`,
      };
    },
    couponCodeStyle() {
      return {
        font: "700 24px/1.2 SFMono-Regular, Menlo, Consolas, monospace",
        letterSpacing: "3px",
        color: this.ink.title,
      };
    },
    socialPillStyle() {
      return {
        display: "inline-block",
        margin: "4px",
        padding: "6px 14px",
        border: `1px solid ${this.ink.line}`,
        borderRadius: "999px",
        font: `500 13px/1.3 ${this.theme.fontText}`,
        color: this.ink.title,
      };
    },
    socialTextStyle() {
      return { font: `500 13px/1.6 ${this.theme.fontText}`, color: this.dark ? "#FFFFFF" : this.theme.color1 };
    },
    socialLinks() {
      if (this.section.source === "custom")
        return (this.section.links || []).filter((link) => link?.network && this.safeUrl(link.url));
      return (this.shopSocials || []).filter((link: any) => link?.active !== false && link?.url);
    },
    columns() {
      return ["s1", "s2", "s3"]
        .slice(0, this.section.type === "three-columns" ? 3 : 2)
        .map((key) => this.section[key])
        .filter(Boolean);
    },
    legacyActions() {
      return Array.isArray(this.section.actions) ? this.section.actions.filter(Boolean) : [];
    },
    gridIds() {
      return (this.section.products || []).filter(Boolean).slice(0, 6);
    },
  },
  methods: {
    ph(key) {
      return this.$t(`email_builder.design.placeholder.${key}`);
    },
    alignOf(value) {
      return emailAlign(value);
    },
    safeUrl(url) {
      return typeof url === "string" && /^(https?:)?\/\//i.test(url.trim());
    },
    buttonProps(action, derived = false) {
      return {
        action,
        theme: this.theme,
        dark: this.dark,
        editable: this.editable,
        trackMode: this.trackMode,
        derived,
      };
    },
    productImage(id, size) {
      return window.CDN?.GET_PRODUCT_IMAGE?.(id, size) || "";
    },
    productTitle(id) {
      return id ? this.products[id]?.title || "" : "";
    },
    productPrice(id) {
      const product = id && this.products[id];
      if (!product || product.price === null || product.price === undefined) return "";
      try {
        return new Intl.NumberFormat(this.$i18n?.locale || undefined, {
          style: "currency",
          currency: product.currency || "USD",
        }).format(Number(product.price));
      } catch (e) {
        return `${product.price} ${product.currency || ""}`.trim();
      }
    },
    socialLabel(network) {
      return network === "Twitter" ? "X" : network;
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-block {
  position: relative;
  text-align: start;

  &__media {
    position: relative;
    img {
      display: block;
      width: 100%;
      height: auto;
    }
  }

  &__play {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 64px;
    height: 64px;
    margin: -32px 0 0 -32px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font: 400 24px/64px Arial, sans-serif;
    text-align: center;
    text-indent: 4px;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 140px;
    padding: 16px;
    border: 1.5px dashed rgba(22, 24, 29, 0.2);
    border-radius: 12px;
    background: rgba(22, 24, 29, 0.03);
    color: #6b7079;
    font: 400 12px/1.4 Inter, system-ui, sans-serif;
    text-align: center;
    &.is-wide {
      grid-column: 1 / -1;
    }
  }

  &__note {
    margin: 0;
    color: #6b7079;
    font: 400 12px/1.5 Inter, system-ui, sans-serif;
  }

  &__split {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    align-items: center;
    &.is-reverse > :first-child {
      order: 2;
    }
    &.is-phone {
      grid-template-columns: minmax(0, 1fr);
      &.is-reverse > :first-child {
        order: 0;
      }
    }
  }

  &__tile {
    display: grid;
    place-items: center;
    border-radius: 12px;
    background: #f4f4f5;
    overflow: hidden;
    aspect-ratio: 1 / 1;
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    &.is-large {
      border-radius: 14px;
      padding: 18px;
      img {
        object-fit: contain;
      }
    }
    &.is-cover {
      aspect-ratio: auto;
      background: none;
      img {
        height: auto;
        border-radius: 12px;
      }
      .b-email-block__empty {
        width: 100%;
        min-height: 96px;
      }
    }
  }

  &__icon {
    img,
    .b-email-block__empty {
      display: inline-flex;
      width: 60px;
      height: 60px;
      min-height: 0;
      padding: 0;
      object-fit: contain;
    }
  }

  &__grid,
  &__columns {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  }
  &__grid {
    gap: 16px;
  }
  &__columns {
    gap: 22px;
  }

  &__card {
    min-width: 0;
  }

  &__coupon {
    display: inline-block;
    margin-top: 16px;
    padding: 18px 20px;
    border-radius: 12px;
    max-width: 100%;
    box-sizing: border-box;
  }

  &__social {
    margin: -4px;
  }

  &__legacy {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
}
</style>
