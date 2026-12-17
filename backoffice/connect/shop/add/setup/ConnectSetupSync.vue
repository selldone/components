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

<!--
  First sync choices every service shares: how much to bring in, out-of-stock
  products and, for a migration, where product images live.
-->
<template>
  <div class="b-connect-sync">
    <div v-if="locked" class="sd-modern-notice sd-modern-notice--compact">
      <connect-icon class="sd-modern-notice__icon" name="flask" :size="16" />
      <p class="sd-modern-notice__content">
        {{
          $t("shop_connect.onboarding.sync.private_notice", {
            name: connect.name,
          })
        }}
      </p>
    </div>

    <u-smart-select
      v-model="params.test"
      class="sd-modern-smart-select"
      :items="scopes"
      item-value="value"
      :item-text="(item) => item.title"
      :item-description="(item) => item.description"
      item-icon="icon"
      :disabled="disabled"
      :aria-label="$t('shop_connect.onboarding.sync.title')"
      force-show-all
      accessible
      border
    >
      <template #append-title="{ item }">
        <span v-if="item.recommended" class="sd-modern-tag ms-2">{{
          $t("shop_connect.onboarding.recommended")
        }}</span>
      </template>
    </u-smart-select>

    <v-expand-transition>
      <div v-if="!params.test" class="b-connect-sync__room">
        <h3 class="b-connect-sync__caption">
          {{ $t("shop_connect.onboarding.sync.room") }}
        </h3>
        <div class="b-connect-sync__quotas">
          <b-shop-quota-card
            v-for="quota in quotas"
            :key="quota.code"
            :quota-key="quota"
            elevation="0"
          />
        </div>
      </div>
    </v-expand-transition>

    <u-smart-toggle
      v-if="connect.read_products"
      v-model="params.import_out_of_stock_products"
      class="b-connect-sync__stock"
      :true-title="$t('shop_connect.workspace.import_stock')"
      :false-title="$t('shop_connect.workspace.import_stock')"
      :true-description="$t('shop_connect.onboarding.sync.stock_on')"
      :false-description="stockOff"
      :disabled="disabled"
      false-gray
      accessible
      border
    />

    <template v-if="migration">
      <h3 class="b-connect-sync__label">
        {{ $t("shop_connect.onboarding.sync.images") }}
      </h3>
      <u-smart-select
        v-model="params.keep_image_urls"
        class="sd-modern-smart-select"
        :items="imageChoices"
        item-value="value"
        :item-text="(item) => item.title"
        :item-description="(item) => item.description"
        item-icon="icon"
        :disabled="disabled"
        :aria-label="$t('shop_connect.onboarding.sync.images')"
        force-show-all
        accessible
        border
      >
        <template #append-title="{ item }">
          <span v-if="item.recommended" class="sd-modern-tag ms-2">{{
            $t("shop_connect.onboarding.recommended")
          }}</span>
        </template>
      </u-smart-select>
    </template>
  </div>
</template>

<script lang="ts">
import USmartSelect from "../../../../../ui/smart/select/USmartSelect.vue";
import USmartToggle from "../../../../../ui/smart/toggle/USmartToggle.vue";
import BShopQuotaCard from "../../../../shop/quota/card/BShopQuotaCard.vue";
import shopQuota from "@selldone/core-js/enums/shop/quota/ShopQuota.ts";
import ConnectIcon from "../ConnectIcon.vue";
import { isPrivate } from "../connectSetup.ts";

export default {
  name: "ConnectSetupSync",
  components: { USmartSelect, USmartToggle, BShopQuotaCard, ConnectIcon },
  props: {
    connect: { type: Object, required: true },
    /** The setup form: `test`, `keep_image_urls`, `import_out_of_stock_products`. */
    params: { type: Object, required: true },
    disabled: { type: Boolean, default: false },
  },
  computed: {
    migration() {
      return this.connect.mode === "Migration";
    },
    /** An unpublished service can only run a limited sync. */
    locked() {
      return isPrivate(this.connect);
    },
    /** What a sync brings in, in the merchant's words. */
    what() {
      const kind = this.migration
        ? "catalog"
        : this.connect.mode === "Marketplace"
          ? "listings"
          : "products";
      return this.$t(`shop_connect.onboarding.sync.what.${kind}`);
    },
    scopes() {
      const t = (key: string) =>
        this.$t(`shop_connect.onboarding.sync.${key}`, { what: this.what });
      return [
        {
          value: true,
          icon: "science",
          title: t("limited"),
          // Some suppliers treat a limited connection as a test one (no production orders).
          description: t(
            this.connect.mode === "Dropshipping"
              ? "limited_body_dropshipping"
              : "limited_body",
          ),
          recommended: true,
        },
        {
          value: false,
          icon: "all_inclusive",
          title: t("all"),
          description: t(this.locked ? "all_locked" : "all_body"),
          disabled: this.locked,
        },
      ];
    },
    imageChoices() {
      const t = (key: string) => this.$t(`shop_connect.onboarding.sync.${key}`);
      return [
        {
          value: false,
          icon: "image",
          title: t("images_copy"),
          description: t("images_copy_body"),
          recommended: true,
        },
        {
          value: true,
          icon: "link",
          title: t("images_keep"),
          description: t("images_keep_body"),
        },
      ];
    },
    /** The toggle prints its description as HTML, so the service name is escaped. */
    stockOff() {
      return this.$t("shop_connect.onboarding.sync.stock_off", {
        name: String(this.connect.name).replace(
          /[&<>"']/g,
          (char) => `&#${char.charCodeAt(0)};`,
        ),
      });
    },
    /** Plan limits a full sync counts against. */
    quotas() {
      return [
        this.connect.read_categories && shopQuota.Category,
        this.connect.read_products && shopQuota.Product,
        this.connect.read_customers && shopQuota.Customer,
      ].filter(Boolean);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-sync {
  display: grid;
  gap: 12px;
  min-width: 0;
  > .sd-modern-notice {
    font-size: 12.5px;
    line-height: 19px;
    p {
      margin: 0;
    }
  }
  &__room {
    padding: 14px 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 16px;
    background: var(--sd-modern-inset);
  }
  &__caption {
    margin: 0 0 10px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  &__quotas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 12px;
  }
  &__label {
    margin: 8px 0 -2px;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }
}
</style>
