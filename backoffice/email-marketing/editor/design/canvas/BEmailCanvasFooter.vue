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
  <!-- Footer and the legal row. The legal row (year, shop, Unsubscribe) is in every email. -->
  <div
    v-if="footer"
    class="b-email-foot"
    :style="{ padding: phone ? '24px 20px 0' : '30px 36px 0', fontFamily: theme.fontText }"
  >
    <p class="b-email-foot__name">
      <img :src="shopIcon" alt="" />{{ shop.title }}
    </p>
    <p class="b-email-foot__text" style="margin-top: 10px">
      {{ description }}
    </p>
    <div v-if="footer.contact !== false || footer.menu !== false" class="b-email-foot__cols">
      <div v-if="footer.contact !== false" style="flex: 2 1 200px">
        <p class="b-email-foot__heading">{{ $t("email_builder.design.footer_contact_title") }}</p>
        <p class="b-email-foot__text">
          {{ [info?.address, info?.phone].filter(Boolean).join(" · ") || "—" }}
        </p>
      </div>
      <div v-if="footer.menu !== false" style="flex: 1 1 120px">
        <p class="b-email-foot__heading">{{ $t("email_builder.design.footer_menu_title") }}</p>
        <p class="b-email-foot__text">{{ $t("email_builder.design.footer_menu_items") }}</p>
      </div>
    </div>
    <div class="b-email-foot__legal">
      <span>© {{ year }} {{ shop.title }}</span
      ><span class="is-link">{{ $t("email_builder.design.unsubscribe") }}</span>
    </div>
  </div>
  <div
    v-else
    class="b-email-foot__legal is-plain"
    :style="{ padding: phone ? '16px 20px' : '16px 36px', fontFamily: theme.fontText }"
  >
    <span>© {{ year }} {{ shop.title }}</span
    ><span class="is-link">{{ $t("email_builder.design.unsubscribe") }}</span>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailCanvasFooter",
  props: {
    footer: { type: Object, default: null },
    theme: { type: Object, required: true },
    shop: { type: Object, required: true },
    // Shop contact info: {address, phone}
    info: { type: Object, default: null },
    phone: { type: Boolean, default: false },
  },
  computed: {
    year() {
      return new Date().getFullYear();
    },
    shopIcon() {
      return window.CDN?.GET_SHOP_ICON?.(this.shop.id, 64) || "";
    },
    description() {
      return (this.footer?.description || this.shop.description || "").slice(0, 255);
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-foot {
  background: #1e1e22;
  color: rgba(255, 255, 255, 0.72);
  text-align: start;

  p {
    margin: 0;
  }

  &__name {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 600;
    font-size: 16px;
    line-height: 1.2;
    color: #fff;
    img {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #fff;
      object-fit: cover;
    }
  }

  &__text {
    font-size: 13px;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.72);
  }

  &__heading {
    font-size: 13px;
    line-height: 1.6;
    font-weight: 600;
    color: #fff;
  }

  &__cols {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 32px;
    margin-top: 16px;
  }

  &__legal {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-top: 20px;
    padding: 14px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 12px;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.64);
    .is-link {
      text-decoration: underline;
    }
    &.is-plain {
      margin: 0;
      border: 0;
      color: #6b7079;
      text-align: start;
    }
  }
}
.b-email-foot__legal.is-plain {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  line-height: 1.5;
  color: #6b7079;
  .is-link {
    text-decoration: underline;
  }
}
</style>
