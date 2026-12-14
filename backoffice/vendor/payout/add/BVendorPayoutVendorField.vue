<!--
  - Copyright (c) 2023. Selldone® Business OS™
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

<!-- The vendor of a new payout: logo, name and "Vendor #id", with a searchable menu. -->
<template>
  <v-menu
    v-model="menu"
    location="bottom start"
    :close-on-content-click="false"
    content-class="sd-modern-menu text-start"
    :disabled="disabled"
  >
    <template #activator="{ props }">
      <button
        v-bind="props"
        type="button"
        class="b-vendor-field"
        :class="{ 'b-vendor-field--open': menu }"
        :disabled="disabled"
        aria-haspopup="listbox"
      >
        <span class="b-vendor-field__label">{{ t("label") }}</span>
        <span class="b-vendor-field__value">
          <b-vendor-payout-mark kind="vendor" :vendor="modelValue" :size="26" />
          <span class="b-vendor-field__copy">
            <template v-if="modelValue">
              <span class="b-vendor-field__name" dir="auto">{{
                modelValue.name
              }}</span>
              <small
                >{{ t("id") }} <bdi>#{{ modelValue.id }}</bdi></small
              >
            </template>
            <span v-else class="b-vendor-field__placeholder">{{
              t("placeholder")
            }}</span>
          </span>
          <v-icon size="16" aria-hidden="true">expand_more</v-icon>
        </span>
      </button>
    </template>
    <div class="b-vendor-field__menu" role="listbox" :aria-label="t('label')">
      <label class="b-vendor-field__search">
        <v-icon size="16" aria-hidden="true">search</v-icon>
        <input
          v-model="search"
          type="search"
          :placeholder="t('find')"
          :aria-label="t('find')"
        />
      </label>
      <p v-if="error" class="b-vendor-field__note" role="alert">
        {{ t("error") }}
      </p>
      <p v-else-if="!busy && !vendors.length" class="b-vendor-field__note">
        {{ t("none") }}
      </p>
      <ul>
        <li v-for="vendor in vendors" :key="vendor.id">
          <button
            type="button"
            role="option"
            :aria-selected="String(modelValue?.id === vendor.id)"
            class="b-vendor-field__option"
            @click="pick(vendor)"
          >
            <b-vendor-payout-mark kind="vendor" :vendor="vendor" :size="24" />
            <span class="b-vendor-field__option-name" dir="auto">{{
              vendor.name
            }}</span>
            <small v-if="vendor.enable === false">{{ t("disabled") }}</small>
            <small v-else
              ><bdi>#{{ vendor.id }}</bdi></small
            >
            <v-icon
              v-if="modelValue?.id === vendor.id"
              size="15"
              color="primary"
              aria-hidden="true"
              >check</v-icon
            >
            <span v-else class="b-vendor-field__tick"></span>
          </button>
        </li>
      </ul>
      <v-progress-linear v-if="busy" indeterminate height="2" color="primary" />
    </div>
  </v-menu>
</template>

<script lang="ts">
import { throttle } from "lodash-es";
import BVendorPayoutMark from "../wallet/BVendorPayoutMark.vue";

export default {
  name: "BVendorPayoutVendorField",
  components: { BVendorPayoutMark },
  props: {
    shop: { type: Object, required: true },
    /** { id, name, icon, enable } of the picked vendor. */
    modelValue: { type: Object, default: null },
    disabled: { type: Boolean, default: false },
  },
  emits: ["update:modelValue"],
  data: () => ({
    menu: false,
    search: "",
    vendors: [],
    busy: false,
    error: false,
    request: 0,
    loaded: false,
  }),
  watch: {
    menu(open) {
      if (open && !this.loaded) this.fetch();
    },
    search: throttle(function () {
      this.fetch();
    }, window.SERACH_THROTTLE || 400),
  },
  beforeUnmount() {
    this.request++;
  },
  methods: {
    t(key: string) {
      return this.$t(`marketplace_payouts_list.dialog.vendor.${key}`);
    },
    pick(vendor) {
      this.$emit("update:modelValue", {
        id: vendor.id,
        name: vendor.name,
        icon: vendor.icon,
        enable: vendor.enable,
      });
      this.menu = false;
    },
    fetch() {
      const request = ++this.request;
      this.busy = true;
      this.error = false;
      axios
        .get(window.API.GET_SHOP_VENDORS(this.shop.id), {
          params: {
            offset: 0,
            limit: 30,
            search: this.search || undefined,
            sortBy: "name",
            sortDesc: false,
          },
        })
        .then(({ data }) => {
          if (request !== this.request) return;
          if (data.error) {
            this.error = true;
            return;
          }
          this.vendors = data.vendors || [];
          this.loaded = true;
        })
        .catch(() => {
          if (request === this.request) this.error = true;
        })
        .finally(() => {
          if (request === this.request) this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-vendor-field {
  display: block;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
  &__label {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__value {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    border-block-end: 1px solid rgba(0, 0, 0, 0.38);
    .v-icon {
      color: var(--sd-modern-muted);
    }
  }
  &--open &__value,
  &:focus-visible &__value {
    border-block-end: 2px solid rgb(var(--v-theme-primary));
  }
  &--open &__label {
    color: rgb(var(--v-theme-primary));
  }
  &:focus-visible {
    outline: none;
  }
  &__copy {
    flex: 1;
    min-width: 0;
    small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 16px;
    }
  }
  &__name {
    display: block;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 19px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__placeholder {
    color: var(--sd-modern-muted);
    font-size: 14px;
  }
  &__menu {
    // Teleported out of the page: the modern tokens of `.sd-modern-widget`.
    --sd-modern-border: rgba(var(--v-theme-on-surface), 0.09);
    --sd-modern-muted: rgba(var(--v-theme-on-surface), 0.66);
    --sd-modern-inset: rgba(var(--v-theme-on-surface), 0.025);
    width: 330px;
    max-width: calc(100vw - 24px);
    padding: 8px;
    // A plain div gets no menu surface from Vuetify: match the row menus.
    border-radius: inherit;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    box-shadow:
      0 3px 3px -2px rgba(0, 0, 0, 0.2),
      0 3px 4px 0 rgba(0, 0, 0, 0.14),
      0 1px 8px 0 rgba(0, 0, 0, 0.12);
    ul {
      max-height: 320px;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }
  }
  &__search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    margin-block-end: 6px;
    padding: 0 10px;
    border-radius: 9px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: rgb(var(--v-theme-on-surface));
      font: inherit;
      font-size: 13px;
    }
  }
  &__option {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 40px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    line-height: 19px;
    text-align: start;
    cursor: pointer;
    &:hover,
    &[aria-selected="true"] {
      background: var(--sd-modern-inset);
    }
    small {
      color: var(--sd-modern-muted);
      font-size: 12px;
    }
  }
  &__option-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__tick {
    width: 15px;
  }
  &__note {
    margin: 6px 12px;
    color: var(--sd-modern-muted);
    font-size: 12px;
  }
}
@media (pointer: coarse) {
  .b-vendor-field__option {
    min-height: 44px;
  }
}
</style>
