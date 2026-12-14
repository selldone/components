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
  <v-card flat class="b-vendor-pricing-add text-start">
    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Header ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <header class="b-vendor-pricing-add__header">
      <span class="b-vendor-pricing-add__mark" aria-hidden="true"
        ><v-icon size="20">percent</v-icon></span
      >
      <div class="b-vendor-pricing-add__heading">
        <h2>{{ t(pricing ? "editor.edit_title" : "editor.add_title") }}</h2>
        <p dir="auto">
          {{
            pricing
              ? t("editor.edit_subtitle", {
                  title: pricing.title,
                  id: pricing.id,
                  date: createdText,
                })
              : t("editor.add_subtitle")
          }}
        </p>
      </div>
      <v-btn
        type="button"
        icon
        variant="text"
        class="sd-modern-icon-button"
        :aria-label="t('editor.close')"
        :disabled="busy || busy_delete"
        @click="requestClose"
      >
        <v-icon aria-hidden="true">close</v-icon>
        <v-tooltip
          activator="parent"
          location="top"
          open-on-focus
          content-class="sd-modern-tooltip text-start"
          >{{ t("editor.close") }}</v-tooltip
        >
      </v-btn>
    </header>

    <div class="b-vendor-pricing-add__body">
      <div class="b-vendor-pricing-add__content">
        <form
          :id="formId"
          class="b-vendor-pricing-add__form"
          @submit.prevent="pricing ? editricing() : addPricing()"
        >
          <b-vendor-pricing-add-details
            v-model:title="title"
            v-model:description="description"
            :pricing="pricing"
            :shop="shop"
            :disabled="busy || busy_delete"
          />
          <b-vendor-pricing-add-rule
            v-model:commission="commission"
            v-model:vendor-price="vendor_price"
            :pricing="pricing"
            :disabled="busy || busy_delete"
          />
        </form>

        <b-vendor-pricing-add-flow :commission="commission" />

        <b-vendor-pricing-add-usage
          :pricing="pricing"
          :disabled="busy || busy_delete"
          @products="$emit('products', pricing)"
        />

        <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Separate critical action ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
        <b-vendor-pricing-add-delete
          v-if="pricing"
          v-model:open="critical_open"
          v-model:accept="accept_delete"
          :pricing="pricing"
          :disabled="busy || busy_delete"
          :loading="busy_delete"
          :can-remove="canRemoveModern"
          @remove="remove"
        />
      </div>
    </div>

    <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Pinned footer ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
    <footer class="b-vendor-pricing-add__actions">
      <div class="b-vendor-pricing-add__actions-inner">
        <span class="b-vendor-pricing-add__status" role="status">
          <template v-if="statusText"
            ><i
              v-if="statusDot"
              class="b-vendor-pricing-add__status-dot"
              aria-hidden="true"
            ></i
            >{{ statusText }}</template
          >
        </span>
        <v-btn
          type="button"
          class="sd-modern-button sd-modern-button--small"
          variant="text"
          prepend-icon="close"
          :disabled="busy || busy_delete"
          @click="requestClose"
          >{{ t("editor.close") }}</v-btn
        >
        <v-btn
          type="submit"
          :form="formId"
          class="sd-modern-button sd-modern-button--small sd-modern-button--primary"
          color="primary"
          variant="flat"
          :prepend-icon="pricing ? 'save' : 'add'"
          :disabled="!canSubmitModern"
          :loading="busy"
          >{{ t(pricing ? "editor.save" : "editor.create") }}</v-btn
        >
      </div>
    </footer>
  </v-card>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { useId } from "vue";

import BVendorPricingAddDelete from "./BVendorPricingAddDelete.vue";
import BVendorPricingAddDetails from "./BVendorPricingAddDetails.vue";
import BVendorPricingAddFlow from "./BVendorPricingAddFlow.vue";
import BVendorPricingAddRule from "./BVendorPricingAddRule.vue";
import BVendorPricingAddUsage from "./BVendorPricingAddUsage.vue";
import {
  PricingCopy,
  validCommission,
  validTitle,
} from "./vendorPricingAdd.ts";

/**
 * The Marketplace › Pricing fullscreen editor (BVendorPricingAdd with `modern`). It owns the
 * draft, the delete intent and the requests; the cards are its parts. A request's callbacks
 * act only for the record, shop and context that sent it.
 */
export default {
  name: "BVendorPricingAddModern",
  setup: () => ({ formId: `vendor-pricing-form-${useId()}` }),
  mixins: [PricingCopy],
  components: {
    BVendorPricingAddDelete,
    BVendorPricingAddDetails,
    BVendorPricingAddFlow,
    BVendorPricingAddRule,
    BVendorPricingAddUsage,
  },
  props: {
    shop: {
      required: true,
    },

    /** The plan to edit. The Pricing list adds offers_count, tiers_count and vendors_count. */
    pricing: {},
  },
  /**
   * add(pricing), update(pricing, { offers, tiers }: what the save repriced), remove(id),
   * products(pricing): open its assigned products, close.
   */
  emits: ["add", "update", "remove", "products", "close"],
  data: () => ({
    busy: false,
    busy_delete: false,
    pendingRequest: null,
    context: null,

    title: null,
    description: null,
    commission: 0,

    vendor_price: 100, // Try it: a sample vendor price, never saved.

    accept_delete: false,
    critical_open: false,
  }),
  computed: {
    validTitle() {
      return validTitle(this.title);
    },
    titleError() {
      return this.title !== null && !this.validTitle;
    },
    validCommission() {
      return validCommission(this.commission);
    },
    hasCurrentContext() {
      return (
        !!this.context &&
        this.context.pricing === (this.pricing ?? null) &&
        this.context.pricingId === this.pricing?.id &&
        this.context.shopId === this.shop.id
      );
    },
    validPricing() {
      return (
        !!this.pricing?.id &&
        (this.pricing.shop_id == null || this.pricing.shop_id == this.shop.id)
      );
    },
    /** A new plan, or an edit that changes something. */
    changed() {
      if (!this.pricing) return true;
      return (
        (this.title ?? "").trim() !== (this.pricing.title ?? "") ||
        (this.description ?? "") !== (this.pricing.description ?? "") ||
        Number(this.commission) !== Number(this.pricing.commission)
      );
    },
    commissionChanged() {
      return (
        !!this.pricing &&
        this.validCommission &&
        Number(this.commission) !== Number(this.pricing.commission)
      );
    },
    canSubmitModern() {
      return (
        this.hasCurrentContext &&
        (!this.pricing || this.validPricing) &&
        this.validTitle &&
        this.validCommission &&
        this.changed &&
        !this.busy &&
        !this.busy_delete
      );
    },
    canRemoveModern() {
      return (
        this.hasCurrentContext &&
        this.validPricing &&
        this.critical_open &&
        this.accept_delete &&
        !this.busy &&
        !this.busy_delete
      );
    },
    /** Footer status: what is unsaved, or why Save is off. */
    statusText() {
      if (this.titleError || !this.validCommission) return this.t("editor.fix");
      if (!this.pricing) return "";
      if (this.commissionChanged)
        return this.t("editor.unsaved_commission", {
          from: this.percent(this.pricing.commission),
          to: this.percent(this.commission),
        });
      return this.changed ? this.t("editor.unsaved") : "";
    },
    statusDot() {
      return (
        !!this.pricing &&
        this.changed &&
        this.validTitle &&
        this.validCommission
      );
    },
    createdText() {
      if (!this.pricing?.created_at) return "";
      try {
        return new Intl.DateTimeFormat(window.$language?.full_locale, {
          calendar: window.$language?.calendar?.calendar,
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(this.pricing.created_at));
      } catch (e) {
        return "";
      }
    },
  },

  watch: {
    pricing() {
      this.assign();
    },
    "shop.id"() {
      this.assign();
    },
  },

  created() {
    this.assign();
  },

  beforeUnmount() {
    this.pendingRequest = null;
    this.context = null;
    this.resetRemoval();
  },

  methods: {
    resetRemoval() {
      this.critical_open = false;
      this.accept_delete = false;
    },
    requestClose() {
      if (this.busy || this.busy_delete) return;
      this.resetRemoval();
      this.pendingRequest = null;
      this.$emit("close");
    },
    isCurrentRequest(request, context) {
      return (
        this.pendingRequest === request &&
        this.context === context &&
        this.hasCurrentContext
      );
    },

    //――――――――――――――――――――――― Edit Vendor ―――――――――――――――――――――――

    assign() {
      this.resetToDefault(); // 🞇 Reset to default
      // Keep the snapshot shallow so Vue preserves the originating pricing reference.
      this.context = Object.freeze({
        pricing: this.pricing ?? null,
        pricingId: this.pricing?.id,
        shopId: this.shop.id,
      });

      if (this.pricing) {
        this.title = this.pricing.title;
        this.description = this.pricing.description;
        this.commission = this.pricing.commission;
        this.accept_delete = false;
      }
    },
    payload() {
      return {
        title: this.title.trim(),
        description: this.description,
        commission: Number(this.commission),
      };
    },

    addPricing() {
      if (!this.canSubmitModern || this.pricing) return;
      return this.send(
        "busy",
        () =>
          axios.post(
            window.API.POST_SHOP_ADD_VENDOR_PRICINGS(this.shop.id),
            this.payload(),
          ),
        (data) => this.$emit("add", data.pricing),
      );
    },

    editricing() {
      if (!this.canSubmitModern || !this.validPricing) return;
      return this.send(
        "busy",
        () =>
          axios.put(
            window.API.PUT_SHOP_EDIT_VENDOR_PRICINGS(
              this.shop.id,
              this.pricing.id,
            ),
            this.payload(),
          ),
        // The counts the save repriced, for the list's saved message.
        (data) =>
          this.$emit("update", data.pricing, {
            offers: data.updated_products_count || 0,
            tiers: data.updated_extra_pricings_count || 0,
          }),
      );
    },

    remove() {
      if (!this.canRemoveModern) return;
      return this.send(
        "busy_delete",
        () =>
          axios.delete(
            window.API.DELETE_SHOP_EDIT_VENDOR_PRICINGS(
              this.shop.id,
              this.pricing.id,
            ),
          ),
        (data) => this.$emit("remove", data.id),
      );
    },

    /**
     * One write: `busy` or `busy_delete` while it runs. Every callback first checks that it is
     * still this editor's current request, so a late answer can't close or unlock a newer one.
     * A listener of the success event may replace the record; then the editor stays open.
     */
    send(busyKey, call, onSuccess) {
      const context = this.context,
        request = Symbol();
      const current = () => this.isCurrentRequest(request, context);
      this.pendingRequest = request;
      this[busyKey] = true;

      return call()
        .then(({ data }) => {
          if (!current()) return;
          if (data.error)
            return NotificationService.showErrorAlert(null, data.error_msg);
          onSuccess(data);
          if (!current()) return;
          this.resetRemoval();
          this.$emit("close");
        })
        .catch((error) => {
          if (current()) NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (!current()) return;
          this[busyKey] = false;
          this.pendingRequest = null;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// Fullscreen at every width: white header and pinned footer, one gray scrolling body.
.b-vendor-pricing-add.v-card {
  --sd-modern-icon-button-size: 36px;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  height: 100dvh;
  max-height: 100dvh;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 0 !important;
  box-shadow: none;
  overflow: hidden;
  background: var(--sd-modern-canvas-color, #f5f5f5);
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
// The variables, cards and field type below also style the parts (Details, Rule, Flow, Usage, Delete).
.b-vendor-pricing-add {
  --b-pricing-muted: rgba(var(--v-theme-on-surface), 0.66);
  --b-pricing-border: rgba(var(--v-theme-on-surface), 0.09);
  --b-pricing-inset: rgba(var(--v-theme-on-surface), 0.035);
  --b-pricing-canvas: var(--sd-modern-canvas-color, #f5f5f5);

  &__header {
    flex: none;
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 76px;
    padding: 0 28px;
    background: rgb(var(--v-theme-surface));
    border-block-end: 1px solid var(--b-pricing-border);
  }
  &__mark {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 11px;
    background: var(--b-pricing-inset);
  }
  &__heading {
    flex: 1;
    min-width: 0;
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      line-height: 25px;
    }
    p {
      margin: 1px 0 0;
      color: var(--b-pricing-muted);
      font-size: 13px;
      line-height: 19px;
      overflow-wrap: anywhere;
    }
  }
  &__body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    padding: 26px 0 30px;
  }
  &__content,
  &__actions-inner {
    width: min(1040px, calc(100% - 52px));
    margin: 0 auto;
  }
  &__form {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 14px;
    // Both cards share the row height, like the canvas.
    align-items: stretch;
  }
  // Each card is a part's root, which carries this component's scope too.
  &__widget {
    min-width: 0;
    box-sizing: border-box;
    padding: 20px 22px 22px;
    border: 1px solid var(--b-pricing-border);
    border-radius: 18px;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.025);
    &--wide {
      margin-block-start: 16px;
    }
  }
  // Card heads are inside the parts.
  :deep(.b-vendor-pricing-add__widget-head) {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-block-end: 18px;
    > .v-icon {
      flex: none;
      margin-block-start: 1px;
      color: var(--b-pricing-muted);
    }
    > div {
      flex: 1;
      min-width: 0;
    }
    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 21px;
    }
    p {
      margin: 2px 0 0;
      color: var(--b-pricing-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  // ― Fields: 12px label, 15px value, 12px help/counter line.
  :deep(.sd-modern-underlined-field .v-field-label) {
    font-size: 12px;
  }
  :deep(.sd-modern-underlined-field .v-field__input) {
    font-size: 15px !important;
    line-height: 22px !important;
  }
  :deep(.sd-modern-underlined-field .v-messages),
  :deep(.sd-modern-underlined-field .v-counter) {
    font-size: 12px;
    line-height: 17px;
    opacity: 1;
  }
  :deep(.sd-modern-underlined-field .v-input__details) {
    padding-inline: 0;
  }

  // ― Pinned footer
  &__actions {
    flex: none;
    background: rgb(var(--v-theme-surface));
    border-block-start: 1px solid var(--b-pricing-border);
    box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.04);
  }
  &__actions-inner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 0;
  }
  &__status {
    flex: 1;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    color: var(--b-pricing-muted);
    font-size: 12px;
    line-height: 17px;
  }
  &__status-dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ffb300;
  }
}

@media (max-width: 899.98px) {
  .b-vendor-pricing-add__form {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 599.98px) {
  .b-vendor-pricing-add.v-card {
    --sd-modern-icon-button-size: 44px;
  }
  .b-vendor-pricing-add__header {
    padding: 12px 16px;
  }
  .b-vendor-pricing-add__content,
  .b-vendor-pricing-add__actions-inner {
    width: calc(100% - 24px);
  }
  .b-vendor-pricing-add__body {
    padding: 16px 0 24px;
  }
  .b-vendor-pricing-add__widget {
    padding: 18px 16px 20px;
  }
  .b-vendor-pricing-add :deep(.b-vendor-pricing-add__widget-head) {
    flex-wrap: wrap;
  }
  .b-vendor-pricing-add__status {
    flex-basis: 100%;
  }
  .b-vendor-pricing-add__actions-inner {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .b-vendor-pricing-add .sd-modern-button {
    min-height: 44px;
  }
  .b-vendor-pricing-add :deep(.sd-modern-underlined-field .v-field__input) {
    font-size: 16px !important;
  }
}
</style>
