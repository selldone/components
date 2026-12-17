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

<!-- The catalog's search box: the same frame as the flow's text fields. -->
<template>
  <label class="b-connect-search">
    <connect-icon name="search" :size="17" />
    <input
      :value="modelValue"
      type="text"
      :placeholder="$t('shop_connect.onboarding.catalog.search')"
      :aria-label="$t('shop_connect.onboarding.catalog.search')"
      autocomplete="off"
      spellcheck="false"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <button
      v-if="modelValue"
      type="button"
      :aria-label="$t('shop_connect.onboarding.catalog.clear_search')"
      @click="$emit('update:modelValue', '')"
    >
      <connect-icon name="close" :size="15" />
    </button>
  </label>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";

export default {
  name: "ConnectCatalogSearch",
  components: { ConnectIcon },
  props: {
    modelValue: { type: String, default: "" },
  },
  emits: ["update:modelValue"],
};
</script>

<style lang="scss" scoped>
.b-connect-search {
  display: flex;
  align-items: center;
  flex: 1 1 280px;
  gap: 9px;
  box-sizing: border-box;
  max-width: 400px;
  height: 40px;
  padding-inline: 13px 5px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 12px;
  color: var(--sd-modern-muted);
  background: rgb(var(--v-theme-surface));
  &:focus-within {
    border-color: rgb(var(--v-theme-primary));
    box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
  }
  > input {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: 0;
    color: rgb(var(--v-theme-on-surface));
    background: transparent;
    font-size: 13px;
    line-height: 20px;
    &::placeholder {
      color: var(--sd-modern-muted);
    }
  }
  > button {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: inherit;
    background: transparent;
    cursor: pointer;
    &:hover {
      background: var(--sd-modern-inset);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
    }
  }
  @media (max-width: 600px) {
    max-width: none;
    height: 44px;
    // 16px keeps phones from zooming into the field.
    > input {
      font-size: 16px;
    }
  }
}
</style>
