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
  <!-- Search the shop's products; pick one (Product block) or up to `max` (Products grid). -->
  <div class="b-email-picker">
    <ol v-if="multiple && selectedIds.length" class="b-email-picker__chosen">
      <li v-for="(id, i) in selectedIds" :key="id">
        <img :src="image(id)" alt="" />
        <span>{{ products[id]?.title || "#" + id }}</span>
        <button
          type="button"
          :disabled="disabled || i === 0"
          :aria-label="$t('email_builder.design.move_up')"
          @click="move(i, i - 1)"
        >
          <v-icon size="15" aria-hidden="true">arrow_upward</v-icon>
        </button>
        <button
          type="button"
          :disabled="disabled"
          :aria-label="$t('global.actions.remove')"
          @click="toggle(id)"
        >
          <v-icon size="15" aria-hidden="true">close</v-icon>
        </button>
      </li>
    </ol>

    <label class="b-email-picker__search">
      <v-icon size="16" aria-hidden="true">search</v-icon>
      <input
        v-model="search"
        type="search"
        :disabled="disabled"
        :placeholder="$t('email_builder.design.search_products')"
        :aria-label="$t('email_builder.design.search_products')"
      />
      <v-progress-circular v-if="busy" size="14" width="2" indeterminate />
    </label>

    <div
      class="b-email-picker__list"
      :role="multiple ? 'group' : 'radiogroup'"
      :aria-label="$t('email_builder.design.field.product')"
    >
      <button
        v-for="product in rows"
        :key="product.id"
        type="button"
        class="b-email-picker__row"
        :class="{ 'is-on': isSelected(product.id) }"
        :role="multiple ? 'checkbox' : 'radio'"
        :aria-checked="isSelected(product.id) ? 'true' : 'false'"
        :disabled="disabled || (multiple && !isSelected(product.id) && selectedIds.length >= max)"
        @click="toggle(product.id)"
      >
        <img :src="image(product.id)" alt="" />
        <span>
          <strong>{{ product.title }}</strong>
          <small>{{ detail(product) }}</small>
        </span>
        <v-icon v-if="isSelected(product.id)" size="18" color="primary" aria-hidden="true">check</v-icon>
      </button>
      <p v-if="!busy && !rows.length" class="b-email-picker__empty">
        {{ $t(search ? "email_builder.design.no_products_found" : "email_builder.design.no_products") }}
      </p>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailProductPicker",
  props: {
    modelValue: { default: null },
    shop: { type: Object, required: true },
    multiple: { type: Boolean, default: false },
    max: { type: Number, default: 6 },
    disabled: { type: Boolean, default: false },
    // Shared id → product cache of the designer.
    products: { type: Object, default: () => ({}) },
  },
  emits: ["update:modelValue", "cache"],
  data() {
    return {
      search: "",
      results: [] as any[],
      busy: false,
      timer: 0 as any,
      seq: 0,
    };
  },
  computed: {
    selectedIds(): number[] {
      if (this.multiple) return (Array.isArray(this.modelValue) ? this.modelValue : []).filter(Boolean);
      return this.modelValue ? [this.modelValue] : [];
    },
    rows() {
      return this.results;
    },
  },
  watch: {
    search() {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.fetch(), 300);
    },
  },
  created() {
    this.fetch();
  },
  beforeUnmount() {
    clearTimeout(this.timer);
  },
  methods: {
    image(id) {
      return window.CDN?.GET_PRODUCT_IMAGE?.(id, 128) || "";
    },
    isSelected(id) {
      return this.selectedIds.some((x) => String(x) === String(id));
    },
    detail(product) {
      const parts = [];
      if (product.price !== undefined && product.price !== null) {
        try {
          parts.push(
            new Intl.NumberFormat(this.$i18n?.locale || undefined, {
              style: "currency",
              currency: product.currency || "USD",
            }).format(Number(product.price)),
          );
        } catch (e) {
          parts.push(`${product.price} ${product.currency || ""}`.trim());
        }
      }
      if (product.quantity !== undefined && product.quantity !== null)
        parts.push(this.$t("email_builder.design.in_stock", { count: this.$n(Number(product.quantity)) }));
      return parts.join(" · ");
    },
    toggle(id) {
      if (this.disabled) return;
      if (!this.multiple) return this.$emit("update:modelValue", this.isSelected(id) ? null : id);
      const ids = [...this.selectedIds];
      const i = ids.findIndex((x) => String(x) === String(id));
      if (i >= 0) ids.splice(i, 1);
      else if (ids.length < this.max) ids.push(id);
      this.$emit("update:modelValue", ids);
    },
    move(from, to) {
      const ids = [...this.selectedIds];
      const [id] = ids.splice(from, 1);
      ids.splice(to, 0, id);
      this.$emit("update:modelValue", ids);
    },
    async fetch() {
      if (!this.shop?.id) return;
      const seq = ++this.seq;
      this.busy = true;
      try {
        const { data } = await axios.get(window.API.GET_ALL_MY_PRODUCTS(this.shop.id), {
          params: {
            offset: 0,
            limit: 8,
            search: this.search || null,
            products_only: true,
            dir: "*",
          },
        });
        if (seq !== this.seq) return;
        if (data.error) throw data.error_msg;
        this.results = data.products || [];
        this.$emit("cache", this.results);
      } catch (e) {
        if (seq === this.seq) this.results = [];
      } finally {
        if (seq === this.seq) this.busy = false;
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-picker {
  &__search {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 38px;
    border-bottom: 1px solid var(--sd-modern-border-strong, rgba(22, 24, 29, 0.22));
    color: var(--sd-modern-muted);
    input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: 0;
      background: transparent;
      font: 400 13px/20px inherit;
      color: rgb(var(--v-theme-on-surface));
    }
  }

  &__list {
    display: flex;
    flex-direction: column;
    margin-top: 6px;
    max-height: 290px;
    overflow-y: auto;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 6px 8px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    text-align: start;
    font: inherit;
    cursor: pointer;
    img {
      width: 40px;
      height: 40px;
      border-radius: 9px;
      object-fit: cover;
      background: rgba(var(--v-theme-on-surface), 0.05);
      flex: none;
    }
    > span {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    strong {
      font-size: 13px;
      line-height: 18px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    small {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
    }
    &:hover:not(:disabled),
    &:focus-visible {
      background: rgba(var(--v-theme-on-surface), 0.04);
    }
    &.is-on {
      background: rgba(var(--v-theme-primary), 0.09);
    }
    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  &__chosen {
    list-style: none;
    margin: 0 0 10px;
    padding: 0;
    li {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      & + li {
        border-top: 1px solid var(--sd-modern-border);
      }
      img {
        width: 28px;
        height: 28px;
        border-radius: 7px;
        object-fit: cover;
      }
      span {
        flex: 1;
        min-width: 0;
        font-size: 13px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      button {
        display: inline-grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        color: inherit;
        cursor: pointer;
        &:hover:not(:disabled) {
          background: rgba(var(--v-theme-on-surface), 0.06);
        }
        &:disabled {
          opacity: 0.3;
          cursor: default;
        }
      }
    }
  }

  &__empty {
    margin: 10px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
}
</style>
