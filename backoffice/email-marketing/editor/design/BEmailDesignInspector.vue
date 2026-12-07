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
  <!-- Design tab right panel: the selected part's settings, else the whole email's style. -->
  <aside class="sd-modern-widget b-email-design-inspector text-start" :aria-label="title">
    <header class="b-email-design-inspector__head">
      <div>
        <h2>{{ title }}</h2>
        <p>{{ subtitle }}</p>
      </div>
      <v-btn
        v-if="target || closable"
        class="sd-modern-icon-button"
        icon
        variant="text"
        :aria-label="$t('email_builder.design.close_options')"
        @click="$emit('close')"
        ><v-icon size="16" aria-hidden="true">close</v-icon
        ><v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{
          $t("email_builder.design.close_options")
        }}</v-tooltip></v-btn
      >
    </header>

    <section v-for="group in groups" :key="group.title" class="b-email-design-inspector__group">
      <h3>{{ $t(`email_builder.design.group.${group.title}`) }}</h3>
      <b-email-inspector-field
        v-for="field in visibleFields(group)"
        :key="group.title + field.key + field.label"
        :field="field"
        :shop="shop"
        :upload-url="uploadUrl"
        :disabled="disabled"
        :brand="[structure.color_1, structure.color_2]"
        :products="products"
        @cache="(list) => $emit('cache', list)"
      />
    </section>
  </aside>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BEmailInspectorField from "./inspector/BEmailInspectorField.vue";
import {
  emailBlockKey,
  emailFooterGroups,
  emailHeaderGroups,
  emailSectionGroups,
  emailStyleGroups,
} from "./EmailBlocks.ts";

export default defineComponent({
  name: "BEmailDesignInspector",
  components: { BEmailInspectorField },
  props: {
    // 'header' | 'footer' | a section object | null (email style)
    target: { default: null },
    structure: { type: Object, required: true },
    shop: { type: Object, required: true },
    email: { type: Object, default: null },
    disabled: { type: Boolean, default: false },
    // The side drawer always offers Close, also for the email style.
    closable: { type: Boolean, default: false },
    products: { type: Object, default: () => ({}) },
  },
  emits: ["close", "cache"],
  computed: {
    uploadUrl() {
      return this.email?.id ? window.API.POST_UPLOAD_IMAGE_EMAIL(this.shop.id, this.email.id) : "";
    },
    sectionIndex() {
      return typeof this.target === "object" && this.target
        ? (this.structure.sections || []).indexOf(this.target)
        : -1;
    },
    title() {
      if (this.target === "header") return this.$t("email_builder.design.header_title");
      if (this.target === "footer") return this.$t("email_builder.design.footer_title");
      if (this.target)
        return this.$t("email_builder.design.section_title", {
          type: this.$t(`email_builder.design.block.${emailBlockKey(this.target)}`),
        });
      return this.$t("email_builder.design.email_style");
    },
    subtitle() {
      if (this.sectionIndex >= 0)
        return this.$t("email_builder.design.section_position", {
          n: this.$n(this.sectionIndex + 1),
          total: this.$n(this.structure.sections.length),
        });
      if (this.target) return this.$t("email_builder.design.type_in_email");
      return this.$t("email_builder.design.email_style_help");
    },
    groups() {
      if (this.target === "header" && this.structure.header) return emailHeaderGroups(this.structure.header);
      if (this.target === "footer" && this.structure.footer) return emailFooterGroups(this.structure.footer);
      if (this.target && typeof this.target === "object") return emailSectionGroups(this.target);
      return emailStyleGroups(this.structure);
    },
  },
  methods: {
    visibleFields(group) {
      return group.fields.filter((field) => !field.when || field.when());
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-design-inspector {
  padding: 16px 16px 18px;
  font-size: 13px;
  line-height: 20px;

  &__head {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    > div {
      flex: 1;
      min-width: 0;
    }
    h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 24px;
    }
    p {
      margin: 2px 0 0;
      font-size: 13px;
      line-height: 19px;
      color: var(--sd-modern-muted);
    }
  }

  &__group {
    h3 {
      margin: 18px 0 2px;
      font-size: 10px;
      font-weight: 400;
      line-height: 15px;
      letter-spacing: 0.65px;
      text-transform: uppercase;
      color: var(--sd-modern-muted);
    }
  }
}
</style>
