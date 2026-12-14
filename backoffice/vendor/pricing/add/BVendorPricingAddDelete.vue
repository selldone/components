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

<template>
  <details
    :open="open"
    class="b-vendor-pricing-add__widget b-vendor-pricing-add__critical"
    @toggle="onToggle"
  >
    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Separate critical action ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <summary>
      <v-icon
        size="19"
        class="b-vendor-pricing-add__danger-icon"
        aria-hidden="true"
        >delete</v-icon
      >
      <span
        ><b>{{ t("editor.delete") }}</b
        ><small>{{ t("editor.delete_help") }}</small></span
      >
      <v-icon size="18" class="b-vendor-pricing-add__chevron" aria-hidden="true"
        >expand_more</v-icon
      >
    </summary>
    <ul v-if="offers || tiers || vendors" class="b-vendor-pricing-add__changes">
      <li v-if="offers">
        <v-icon size="17" aria-hidden="true">apps</v-icon
        ><span>{{
          t("delete.offers", {
            offers: countText("offers", offers),
            commission: percent(pricing.commission),
          })
        }}</span>
      </li>
      <li v-if="tiers">
        <v-icon size="17" aria-hidden="true">layers</v-icon
        ><span>{{
          t("delete.tiers", { tiers: countText("tiers", tiers) })
        }}</span>
      </li>
      <li v-if="vendors">
        <v-icon size="17" aria-hidden="true">storefront</v-icon
        ><span>{{
          t("delete.vendors", { vendors: countText("vendors", vendors) })
        }}</span>
      </li>
    </ul>
    <p v-else class="b-vendor-pricing-add__unused">{{ t("delete.unused") }}</p>
    <u-smart-verify
      :model-value="accept"
      color="error"
      :true-title="verifyText"
      :disabled="disabled"
      role="checkbox"
      :tabindex="disabled ? -1 : 0"
      :aria-checked="accept"
      :aria-disabled="disabled"
      :aria-label="verifyText"
      @update:model-value="$emit('update:accept', $event)"
      @keydown.enter.prevent="toggleIntent"
      @keydown.space.prevent="toggleIntent"
    />
    <v-btn
      type="button"
      class="sd-modern-button sd-modern-button--small sd-modern-button--danger"
      variant="flat"
      prepend-icon="delete"
      :disabled="!canRemove"
      :loading="loading"
      @click="$emit('remove')"
      >{{ t("delete.action") }}</v-btn
    >
  </details>
</template>

<script lang="ts">
import USmartVerify from "../../../../ui/smart/verify/USmartVerify.vue";
import { PricingCopy } from "./vendorPricingAdd.ts";

/**
 * The editor's Delete pricing plan card: what changes, the confirmation and the delete
 * button. The editor owns the open and confirmed state and resets both.
 */
export default {
  name: "BVendorPricingAddDelete",
  mixins: [PricingCopy],
  components: { USmartVerify },
  props: {
    /** The saved plan with the list's offers_count, tiers_count and vendors_count. */
    pricing: { type: Object, required: true },
    open: Boolean,
    /** The confirmation is checked. */
    accept: Boolean,
    disabled: Boolean,
    loading: Boolean,
    canRemove: Boolean,
  },
  emits: ["update:open", "update:accept", "remove"],
  computed: {
    offers() {
      return this.pricing.offers_count || 0;
    },
    tiers() {
      return this.pricing.tiers_count || 0;
    },
    vendors() {
      return this.pricing.vendors_count || 0;
    },
    verifyText() {
      return this.offers
        ? this.t("delete.confirm", {
            offers: this.countText("offers", this.offers),
            title: this.pricing.title,
          })
        : this.t("delete.confirm_used", { title: this.pricing.title });
    },
  },
  methods: {
    /** Collapsing the card also clears the confirmation. */
    onToggle(event) {
      this.$emit("update:open", event.target.open);
      if (!event.target.open) this.$emit("update:accept", false);
    },
    toggleIntent() {
      if (this.open && !this.disabled)
        this.$emit("update:accept", !this.accept);
    },
  },
};
</script>

<style lang="scss" scoped>
// The card comes from BVendorPricingAddModern; the two classes outrank its padding.
.b-vendor-pricing-add__widget.b-vendor-pricing-add__critical {
  margin-block-start: 14px;
  padding: 16px 22px;
}
.b-vendor-pricing-add {
  &__critical {
    summary {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 38px;
      list-style: none;
      cursor: pointer;
      &::-webkit-details-marker {
        display: none;
      }
      > span {
        flex: 1;
        min-width: 0;
      }
      b {
        display: block;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
      }
      small {
        display: block;
        color: var(--b-pricing-muted);
        font-size: 12px;
        line-height: 18px;
      }
      &:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: 3px;
        border-radius: 8px;
      }
    }
    &[open] .b-vendor-pricing-add__chevron {
      transform: rotate(180deg);
    }
    > .s--smart-verify {
      margin-block: 14px;
      min-height: 44px;
    }
    > .s--smart-verify:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 3px;
    }
    > .s--smart-verify :deep(.ok > b) {
      font-size: 13px;
      line-height: 19px;
      font-weight: 400;
    }
  }
  &__danger-icon {
    flex: none;
    color: #c62828 !important;
  }
  &__chevron {
    flex: none;
    color: var(--b-pricing-muted);
  }
  &__changes {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
    li {
      display: flex;
      gap: 12px;
    }
    .v-icon {
      flex: none;
      margin-block-start: 1px;
      color: var(--b-pricing-muted);
    }
  }
  &__unused {
    margin: 16px 0 0;
  }
}

@media (max-width: 599.98px) {
  .b-vendor-pricing-add__widget.b-vendor-pricing-add__critical {
    padding: 18px 16px 20px;
  }
  .b-vendor-pricing-add__critical .sd-modern-button {
    min-height: 44px;
  }
}
</style>
