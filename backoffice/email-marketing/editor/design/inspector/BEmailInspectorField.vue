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
  <!-- One inspector setting. The field object comes from EmailBlocks.ts. -->
  <div class="b-email-field" :class="'is-' + field.kind">
    <!-- ━━━━━━━━━━ Segmented choice ━━━━━━━━━━ -->
    <template v-if="field.kind === 'segment'">
      <span class="b-email-field__label">{{ label }}</span>
      <v-btn-toggle
        :model-value="value"
        class="sd-modern-segmented b-email-field__segment"
        :aria-label="label"
        :disabled="disabled"
        mandatory
        @update:model-value="set"
      >
        <v-btn
          v-for="option in field.options"
          :key="String(option.value)"
          :value="option.value"
          :aria-label="opt(option.label)"
          >
          <v-icon v-if="option.icon" size="17" aria-hidden="true">{{ option.icon }}</v-icon>
          <span v-else>{{ opt(option.label) }}</span>
          <v-tooltip
            v-if="option.icon"
            activator="parent"
            location="top"
            content-class="sd-modern-tooltip text-start"
            >{{ opt(option.label) }}</v-tooltip
          >
        </v-btn>
      </v-btn-toggle>
    </template>

    <!-- ━━━━━━━━━━ Toggle ━━━━━━━━━━ -->
    <label v-else-if="field.kind === 'toggle'" class="b-email-field__toggle">
      <span>
        <strong>{{ label }}</strong>
        <small v-if="help">{{ help }}</small>
      </span>
      <v-switch
        :model-value="!!value"
        color="primary"
        density="compact"
        hide-details
        inset
        :disabled="disabled"
        :aria-label="label"
        @update:model-value="set"
      />
    </label>

    <!-- ━━━━━━━━━━ Colour ━━━━━━━━━━ -->
    <template v-else-if="field.kind === 'color'">
      <span class="b-email-field__label">{{ label }}</span>
      <div class="b-email-field__colors">
        <button
          v-for="swatch in swatches"
          :key="swatch"
          type="button"
          class="b-email-field__swatch"
          :style="{ background: swatch }"
          :aria-label="swatch"
          :aria-pressed="sameColor(swatch) ? 'true' : 'false'"
          :disabled="disabled"
          @click="set(swatch)"
        />
        <label class="b-email-field__swatch is-picker" :title="$t('email_builder.design.custom_color')">
          <input
            type="color"
            :value="pickerValue"
            :disabled="disabled"
            :aria-label="$t('email_builder.design.custom_color')"
            @input="(e) => set(e.target.value.toUpperCase())"
          />
          <v-icon size="15" aria-hidden="true">colorize</v-icon>
        </label>
        <input
          class="b-email-field__hex"
          :value="value || ''"
          dir="ltr"
          maxlength="9"
          :placeholder="$t('email_builder.design.none')"
          :aria-label="label"
          :disabled="disabled"
          @change="(e) => setHex(e.target.value)"
        />
        <button
          v-if="value"
          type="button"
          class="b-email-field__clear"
          :aria-label="$t('email_builder.design.clear')"
          :disabled="disabled"
          @click="set(null)"
        >
          <v-icon size="14" aria-hidden="true">close</v-icon>
        </button>
      </div>
      <small v-if="help" class="b-email-field__help">{{ help }}</small>
    </template>

    <!-- ━━━━━━━━━━ Text / long text / number ━━━━━━━━━━ -->
    <v-text-field
      v-else-if="field.kind === 'text'"
      :model-value="value || ''"
      :label="label"
      :messages="help"
      :placeholder="field.placeholder"
      :counter="field.counter"
      :maxlength="field.counter"
      :disabled="disabled"
      variant="underlined"
      class="sd-modern-underlined-field"
      @update:model-value="set"
    />
    <v-textarea
      v-else-if="field.kind === 'textarea'"
      :model-value="value || ''"
      :label="label"
      :messages="help"
      :counter="field.counter"
      :maxlength="field.counter"
      :disabled="disabled"
      rows="2"
      auto-grow
      variant="underlined"
      class="sd-modern-underlined-field"
      @update:model-value="set"
    />
    <v-text-field
      v-else-if="field.kind === 'number'"
      :model-value="numberValue"
      :label="label"
      :messages="help"
      :suffix="field.suffix"
      :min="field.min"
      :max="field.max"
      :disabled="disabled"
      type="number"
      variant="underlined"
      class="sd-modern-underlined-field"
      @change="(e) => setNumber(e.target.value)"
    />

    <!-- ━━━━━━━━━━ Font ━━━━━━━━━━ -->
    <v-combobox
      v-else-if="field.kind === 'font'"
      :model-value="value || null"
      :items="EMAIL_FONTS"
      :label="label"
      :disabled="disabled"
      variant="underlined"
      class="sd-modern-underlined-field"
      @update:model-value="setFont"
    >
      <template #item="{ props, item }">
        <v-list-item v-bind="props" :style="{ fontFamily: item.raw }" />
      </template>
    </v-combobox>

    <!-- ━━━━━━━━━━ Image ━━━━━━━━━━ -->
    <template v-else-if="field.kind === 'image'">
      <span class="b-email-field__label">{{ label }}</span>
      <s-image-uploader
        :disabled="disabled || !uploadUrl"
        :image="value"
        :label="label"
        :server="uploadUrl"
        modern
        auto-compact
        clearable
        @onClear="set(null)"
        @new-url="set"
      />
      <small v-if="!uploadUrl" class="b-email-field__help">{{
        $t("email_builder.workspace.save_before_upload")
      }}</small>
      <small v-else-if="help" class="b-email-field__help">{{ help }}</small>
    </template>

    <!-- ━━━━━━━━━━ Products ━━━━━━━━━━ -->
    <template v-else-if="field.kind === 'product' || field.kind === 'products'">
      <b-email-product-picker
        :model-value="value"
        :shop="shop"
        :multiple="field.kind === 'products'"
        :max="field.max || 6"
        :disabled="disabled"
        :products="products"
        @update:model-value="set"
        @cache="(list) => $emit('cache', list)"
      />
      <small v-if="help" class="b-email-field__help">{{ help }}</small>
    </template>

    <!-- ━━━━━━━━━━ Button ━━━━━━━━━━ -->
    <template v-else-if="field.kind === 'action'">
      <label v-if="field.optional" class="b-email-field__toggle">
        <span>
          <strong>{{ $t("email_builder.design.field.add_button") }}</strong>
        </span>
        <v-switch
          :model-value="!!value"
          color="primary"
          density="compact"
          hide-details
          inset
          :disabled="disabled"
          :aria-label="$t('email_builder.design.field.add_button')"
          @update:model-value="(on) => set(on ? { text: $t('email_builder.design.starter.button'), href: '', tracking: true } : null)"
        />
      </label>
      <template v-if="value">
        <v-text-field
          v-model="value.text"
          :label="$t('email_builder.design.field.caption')"
          :disabled="disabled"
          counter="255"
          maxlength="255"
          variant="underlined"
          class="sd-modern-underlined-field"
        />
        <v-text-field
          v-if="!field.derived"
          v-model="value.href"
          :label="$t('email_builder.design.field.link')"
          :messages="linkError || ''"
          :error="!!linkError"
          placeholder="https://"
          dir="ltr"
          counter="128"
          maxlength="128"
          :disabled="disabled"
          variant="underlined"
          class="sd-modern-underlined-field"
        />
        <small v-else class="b-email-field__help">{{ $t("email_builder.design.field.derived_link") }}</small>
        <label class="b-email-field__toggle">
          <span>
            <strong>{{ $t("email_builder.design.field.track") }}</strong>
            <small>{{ $t("email_builder.design.field.track_help") }}</small>
          </span>
          <v-switch
            v-model="value.tracking"
            color="primary"
            density="compact"
            hide-details
            inset
            :disabled="disabled"
            :aria-label="$t('email_builder.design.field.track')"
          />
        </label>
        <div class="b-email-field__pair">
          <v-btn-toggle
            :model-value="value.outline ? 'outline' : 'filled'"
            class="sd-modern-segmented"
            :aria-label="$t('email_builder.design.field.button_style')"
            :disabled="disabled"
            mandatory
            @update:model-value="(v) => (value.outline = v === 'outline')"
          >
            <v-btn value="filled">{{ $t("email_builder.design.option.filled") }}</v-btn>
            <v-btn value="outline">{{ $t("email_builder.design.option.outline") }}</v-btn>
          </v-btn-toggle>
          <v-btn-toggle
            :model-value="value.xlarge ? 'xl' : value.large ? 'l' : 'm'"
            class="sd-modern-segmented"
            :aria-label="$t('email_builder.design.field.button_size')"
            :disabled="disabled"
            mandatory
            @update:model-value="setSize"
          >
            <v-btn value="m">M</v-btn>
            <v-btn value="l">L</v-btn>
            <v-btn value="xl">XL</v-btn>
          </v-btn-toggle>
        </div>
      </template>
    </template>

    <!-- ━━━━━━━━━━ Social links ━━━━━━━━━━ -->
    <template v-else-if="field.kind === 'links'">
      <span class="b-email-field__label">{{ label }}</span>
      <div v-for="(link, i) in links" :key="i" class="b-email-field__link">
        <v-select
          v-model="link.network"
          :items="EMAIL_SOCIAL_NETWORKS.map((n) => ({ value: n, title: n === 'Twitter' ? 'X' : n }))"
          :aria-label="$t('email_builder.design.field.network')"
          :disabled="disabled"
          density="compact"
          variant="underlined"
          hide-details
        />
        <v-text-field
          v-model="link.url"
          placeholder="https://"
          dir="ltr"
          maxlength="255"
          :aria-label="$t('email_builder.design.field.link')"
          :disabled="disabled"
          density="compact"
          variant="underlined"
          hide-details
        />
        <button
          type="button"
          class="b-email-field__clear"
          :aria-label="$t('global.actions.remove')"
          :disabled="disabled"
          @click="links.splice(i, 1)"
        >
          <v-icon size="14" aria-hidden="true">close</v-icon>
        </button>
      </div>
      <v-btn
        class="sd-modern-button sd-modern-button--inline"
        variant="text"
        color="primary"
        prepend-icon="add"
        :disabled="disabled || links.length >= (field.max || 10)"
        @click="links.push({ network: 'Instagram', url: '' })"
        >{{ $t("email_builder.design.field.add_link") }}</v-btn
      >
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import WebFont from "webfontloader";
import SImageUploader from "../../../../../ui/uploader/SImageUploader.vue";
import BEmailProductPicker from "./BEmailProductPicker.vue";
import { EMAIL_FONTS, EMAIL_SOCIAL_NETWORKS, EMAIL_SWATCHES } from "../EmailBlocks.ts";
import { emailColor } from "../EmailCanvasStyle.ts";

export default defineComponent({
  name: "BEmailInspectorField",
  components: { SImageUploader, BEmailProductPicker },
  props: {
    field: { type: Object, required: true },
    shop: { type: Object, required: true },
    uploadUrl: { type: String, default: "" },
    disabled: { type: Boolean, default: false },
    // Brand colours offered next to the presets.
    brand: { type: Array, default: () => [] },
    products: { type: Object, default: () => ({}) },
  },
  emits: ["cache"],
  data() {
    return { EMAIL_FONTS, EMAIL_SOCIAL_NETWORKS };
  },
  computed: {
    value() {
      return this.field.obj?.[this.field.key];
    },
    label() {
      return this.$t(`email_builder.design.field.${this.field.label}`);
    },
    help() {
      return this.field.help ? this.$t(`email_builder.design.field.${this.field.help}`) : "";
    },
    swatches() {
      return [...new Set([...EMAIL_SWATCHES, ...(this.brand as string[]).filter(Boolean)])];
    },
    pickerValue() {
      const c = emailColor(this.value, null);
      return c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#FFFFFF";
    },
    numberValue() {
      const n = parseInt(String(this.value ?? ""), 10);
      return Number.isFinite(n) ? n : null;
    },
    links() {
      if (!Array.isArray(this.field.obj[this.field.key])) this.field.obj[this.field.key] = [];
      return this.field.obj[this.field.key];
    },
    linkError() {
      const href = (this.value?.href || "").trim();
      if (!href) return this.$t("email_builder.design.field.link_missing");
      return /^(https?:\/\/|mailto:|tel:)/i.test(href) ? "" : this.$t("email_builder.design.field.link_invalid");
    },
  },
  methods: {
    opt(key) {
      return this.$t(`email_builder.design.option.${key}`);
    },
    set(value) {
      if (this.disabled) return;
      this.field.obj[this.field.key] = value;
    },
    sameColor(swatch) {
      return String(this.value || "").toLowerCase() === swatch.toLowerCase();
    },
    setHex(raw) {
      const value = String(raw || "").trim();
      if (!value) return this.set(null);
      const hex = value.startsWith("#") ? value : "#" + value;
      if (emailColor(hex, null)) this.set(hex.toUpperCase());
    },
    setNumber(raw) {
      let n = parseInt(raw, 10);
      if (!Number.isFinite(n)) return;
      if (this.field.min !== undefined) n = Math.max(this.field.min, n);
      if (this.field.max !== undefined) n = Math.min(this.field.max, n);
      // Email width is stored as "600px"; other numbers stay numbers.
      this.set(typeof this.value === "string" || this.field.key === "max_width" ? `${n}px` : n);
    },
    setFont(font) {
      const name = typeof font === "string" ? font.trim() : "";
      if (name && !/^[\w\s-]{1,60}$/.test(name)) return;
      this.set(name || null);
      if (name && typeof WebFont !== "undefined")
        WebFont.load({ google: { families: [`${name}:wght@400,600,700`] } });
    },
    setSize(size) {
      this.value.large = size === "l";
      this.value.xlarge = size === "xl";
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-field {
  min-width: 0;
  margin-top: 12px;

  &__label {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }

  &__help {
    display: block;
    margin-top: 6px;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }

  &__segment {
    max-width: 100%;
    :deep(.v-btn) {
      min-width: 0;
      padding: 0 12px;
    }
  }

  &__toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    cursor: pointer;
    > span {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    strong {
      font-size: 13px;
      line-height: 19px;
      font-weight: 500;
    }
    small {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
    }
    :deep(.v-switch) {
      flex: none;
    }
  }

  &__colors {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__swatch {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 9px;
    border: 1px solid rgba(22, 24, 29, 0.16);
    cursor: pointer;
    &[aria-pressed="true"] {
      box-shadow:
        0 0 0 2px #fff,
        0 0 0 4px rgb(var(--v-theme-primary));
    }
    &.is-picker {
      background: conic-gradient(#f44, #fd4, #4d6, #4bf, #85f, #f4a, #f44);
      color: #fff;
      overflow: hidden;
      input {
        position: absolute;
        inset: 0;
        opacity: 0;
        cursor: pointer;
      }
    }
  }

  &__hex {
    width: 86px;
    min-height: 30px;
    padding: 0 6px;
    border: 0;
    border-bottom: 1px solid var(--sd-modern-border-strong, rgba(22, 24, 29, 0.22));
    background: transparent;
    font: 400 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
    color: inherit;
    outline: 0;
    &:focus {
      border-bottom-color: rgb(var(--v-theme-primary));
    }
  }

  &__clear {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    &:hover:not(:disabled) {
      background: rgba(var(--v-theme-on-surface), 0.06);
    }
  }

  &__pair {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
  }

  &__link {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.4fr) 28px;
    gap: 8px;
    align-items: end;
    margin-bottom: 6px;
  }
}
</style>
